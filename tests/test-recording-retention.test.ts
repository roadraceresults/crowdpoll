import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { createFolderRecordingStore, type RecordingStore } from "../src/testRecording/store.js";
import { removeAccountRecordings, removeOldAndOrphaned } from "../src/testRecording/retention.js";
import { buildSweepSchedules, SWEEP_LOCKS } from "../src/polls/sweeps.js";

const DAY = 24 * 3_600_000;
const NOW = new Date("2026-12-18T12:00:00.000Z");
const VISIT = "0b7f3c52-6d0e-4a59-9f43-0c1c2f1d9e10";

let ctx: TestContext;
let root: string;
let folder: RecordingStore;
let known: string;

const key = (account: string, seq = 0) => `recordings/${account}/${VISIT}/${String(seq).padStart(6, "0")}.jsonl`;
const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY);
const keys = async (store: RecordingStore) => (await store.list("recordings/")).map((o) => o.key).sort();
const asSpaces = (store: RecordingStore): RecordingStore => ({ ...store, kind: "spaces", put: store.put, get: store.get, list: store.list, remove: store.remove });

beforeAll(async () => {
  ctx = await startTestContext();
  known = (await forgeSession(ctx, "kept-tester@example.org")).userId;
});
afterAll(async () => {
  await ctx.stop();
});
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "recording-retention-"));
  folder = createFolderRecordingStore(root);
});
afterEach(() => {
  vi.restoreAllMocks();
  rmSync(root, { recursive: true, force: true });
});

describe("removeOldAndOrphaned (R14)", () => {
  it.each(["folder", "spaces"] as const)("removes a part older than 90 days and keeps one from 89 days ago (%s)", async (kind) => {
    const store = kind === "spaces" ? asSpaces(folder) : folder;
    await store.put(key(known, 0), Buffer.from("{}\n"), daysAgo(91));
    await store.put(key(known, 1), Buffer.from("{}\n"), daysAgo(89));
    expect(await removeOldAndOrphaned(ctx, store, NOW)).toBe(1);
    expect(await keys(store)).toEqual([key(known, 1)]);
  });

  it("removes every part of an account that no longer exists, on Spaces", async () => {
    const store = asSpaces(folder);
    await store.put(key("gone-account", 0), Buffer.from("{}\n"), daysAgo(1));
    await store.put(key("gone-account", 1), Buffer.from("{}\n"), daysAgo(1));
    await store.put(key(known, 0), Buffer.from("{}\n"), daysAgo(1));
    const log = vi.spyOn(console, "log");
    expect(await removeOldAndOrphaned(ctx, store, NOW)).toBe(2);
    expect(await keys(store)).toEqual([key(known, 0)]);
    const lines = log.mock.calls.map((c) => c.map(String).join(" "));
    expect(lines).toContain("[test-recording] Removed 0 old and 2 orphaned recording object(s)");
    expect(lines.join("\n")).not.toContain("gone-account");
  });

  it("keeps a recent part of an unknown account in the local folder (a download from production)", async () => {
    await folder.put(key("production-account", 0), Buffer.from("{}\n"), daysAgo(3));
    expect(await removeOldAndOrphaned(ctx, folder, NOW)).toBe(0);
    expect(await keys(folder)).toEqual([key("production-account", 0)]);
  });
});

describe("removeAccountRecordings", () => {
  it("removes only that account's prefix", async () => {
    await folder.put(key("leaving", 0), Buffer.from("{}\n"), NOW);
    await folder.put(key("leaving", 1), Buffer.from("{}\n"), NOW);
    await folder.put(key("leaving-not", 0), Buffer.from("{}\n"), NOW);
    expect(await removeAccountRecordings(folder, "leaving")).toBe(2);
    expect(await keys(folder)).toEqual([key("leaving-not", 0)]);
  });
});

describe("the retention sweep is scheduled whenever a store exists", () => {
  it("is daily on lock 14 with a store, and absent without one", () => {
    expect(SWEEP_LOCKS.recordingRetention).toBe(14);
    const withStore = buildSweepSchedules(ctx.config, { ...ctx, recordingStore: folder }).find((s) => s.name === "recordingRetentionSweep");
    expect(withStore).toMatchObject({ intervalMs: DAY, lockId: 14 });
    expect(buildSweepSchedules(ctx.config, { ...ctx, recordingStore: null }).map((s) => s.name)).not.toContain("recordingRetentionSweep");
  });

  it("keeps the store and the sweep while the switch is off, with no route", async () => {
    const off = await startTestContext({ ENV_VERBOSE_TEST_LOGGING: "false" }, { recordingStore: folder, assetManifest: {} });
    try {
      expect(off.recordingStore).toBe(folder);
      expect(off.testRecording.active).toBe(false);
      expect(buildSweepSchedules(off.config, off).map((s) => s.name)).toContain("recordingRetentionSweep");
      const who = await forgeSession(off, "off-tester@example.org");
      expect((await request(off.app).post("/api/test-recordings").set("Cookie", who.cookie).send("x")).status).toBe(404);
    } finally {
      await off.stop();
    }
  });
});
