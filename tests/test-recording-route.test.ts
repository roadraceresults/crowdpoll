import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { forgeSession, startTestContext, withoutAgreement, type TestContext } from "./helpers/setup.js";
import { createFolderRecordingStore, type RecordingStore } from "../src/testRecording/store.js";
import { emailDigest } from "../src/testRecording/activation.js";
import { logStoreFailures } from "../src/testRecording/router.js";
import { recordingStoreFor, testRecordingLine } from "../src/server.js";

const TESTER = "tester@example.org";
const LATE = "late.tester@example.org";
const BUSY = "busy@example.org";
const MANIFEST = { "/testRecorder.js": "aaaa/testRecorder.js", "/rrwebRecord.js": "bbbb/rrwebRecord.js" };
const VISIT = "0b7f3c52-6d0e-4a59-9f43-0c1c2f1d9e10";

const header = (seq: number, visit = VISIT) => JSON.stringify({ visit, seq });
const context = (extra: Record<string, unknown> = {}) =>
  JSON.stringify({ type: "context", account: "", emailDigest: "", visit: VISIT, startedAt: "2026-12-18T10:00:00.000Z", page: "/", ...extra });
const event = (n: number) => JSON.stringify({ type: 3, timestamp: 1_000 + n, data: { source: 2 } });
const batch = (lines: string[]) => `${lines.join("\n")}\n`;

let root: string;
let store: RecordingStore;
let ctx: TestContext;
let tester: { cookie: string; userId: string };
let other: { cookie: string; userId: string };

const send = (cookie: string | null, body: string, type = "application/x-ndjson") => {
  const req = request(ctx.app).post("/api/test-recordings").set("Content-Type", type);
  return (cookie ? req.set("Cookie", cookie) : req).send(body);
};

beforeAll(async () => {
  root = mkdtempSync(join(tmpdir(), "recording-route-"));
  store = createFolderRecordingStore(root);
  ctx = await startTestContext(
    { ENV_VERBOSE_TEST_LOGGING: "true", ENV_TEST_LOGGING_EMAILS: [TESTER, LATE, BUSY].join(", ") },
    { recordingStore: store, assetManifest: MANIFEST }
  );
  tester = await forgeSession(ctx, TESTER);
  other = await forgeSession(ctx, "not-a-tester@example.org");
});

afterAll(async () => {
  await ctx.stop();
  rmSync(root, { recursive: true, force: true });
});

afterEach(() => vi.restoreAllMocks());

describe("GET /api/me (A1)", () => {
  it("tells a tester where rrweb is", async () => {
    const res = await request(ctx.app).get("/api/me").set("Cookie", tester.cookie);
    expect(res.status).toBe(200);
    expect(res.body.testRecording).toEqual({ rrwebUrl: ctx.assetUrl("/rrwebRecord.js") });
    expect(res.body.testRecording.rrwebUrl).toBe("/assets/bbbb/rrwebRecord.js");
  });

  it("tells nobody else", async () => {
    const res = await request(ctx.app).get("/api/me").set("Cookie", other.cookie);
    expect(res.status).toBe(200);
    expect(res.body).not.toHaveProperty("testRecording");
    const guest = await request(ctx.app).get("/api/me");
    expect(guest.body).toBeNull();
  });
});

describe("POST /api/test-recordings (A2)", () => {
  it("refuses a guest with 401 and a non-tester with 404", async () => {
    expect((await send(null, batch([header(0), context()]))).status).toBe(401);
    const refused = await send(other.cookie, batch([header(0), context()]));
    expect(refused.status).toBe(404);
    expect(refused.body).toEqual({ error: "Not found" });
  });

  it.each([
    ["no header line", batch([])],
    ["a malformed header", batch([JSON.stringify({ visit: "nope", seq: 0 }), context()])],
    ["a negative sequence", batch([JSON.stringify({ visit: VISIT, seq: -1 }), event(1)])],
    ["no event lines", batch([header(3)])],
    ["an event line that is not JSON", batch([header(3), "{not json"])],
    ["seq 0 without the context line first", batch([header(0), event(1)])]
  ])("answers 400 for %s", async (_label, body) => {
    const res = await send(tester.cookie, body);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Bad batch" });
  });

  it("answers 413 for a body over 2 MB", async () => {
    const big = batch([header(5), JSON.stringify({ type: 3, data: "x".repeat(2 * 1024 * 1024) })]);
    expect((await send(tester.cookie, big)).status).toBe(413);
  });

  it("stores the event lines of batch 0 with the server's account and digest", async () => {
    const res = await send(tester.cookie, batch([header(0), context({ account: "someone-else", emailDigest: "0000000000000000" }), event(1), event(2)]));
    expect(res.status).toBe(204);
    const stored = (await store.get(`recordings/${tester.userId}/${VISIT}/000000.jsonl`)).toString("utf8");
    const lines = stored.trim().split("\n").map((line) => JSON.parse(line));
    expect(lines).toHaveLength(3);
    expect(lines[0]).toMatchObject({ type: "context", account: tester.userId, emailDigest: emailDigest(TESTER), visit: VISIT });
    expect(lines[1]).toEqual(JSON.parse(event(1)));
    expect(stored).not.toContain('"seq"');
  });

  it("stores a later batch under its sequence number", async () => {
    expect((await send(tester.cookie, batch([header(7), event(9)]))).status).toBe(204);
    const keys = (await store.list(`recordings/${tester.userId}/`)).map((entry) => entry.key);
    expect(keys).toContain(`recordings/${tester.userId}/${VISIT}/000007.jsonl`);
  });

  it("stores a batch sent as text/plain (a page-hide beacon) like any other", async () => {
    const res = await send(tester.cookie, batch([header(8), event(10)]), "text/plain;charset=UTF-8");
    expect(res.status).toBe(204);
    expect((await store.get(`recordings/${tester.userId}/${VISIT}/000008.jsonl`)).toString("utf8")).toBe(`${event(10)}\n`);
  });

  it("accepts a tester who has not accepted the Terms yet", async () => {
    const late = await forgeSession(ctx, LATE);
    await withoutAgreement(ctx, late.userId);
    expect((await request(ctx.app).get("/api/me/polls").set("Cookie", late.cookie)).status).toBe(403);
    expect((await send(late.cookie, batch([header(1), event(1)]))).status).toBe(204);
  });

  it("still answers 204 when the store fails, and logs a count once a minute", async () => {
    const failing: RecordingStore = { ...store, put: () => Promise.reject(new Error("store down")) };
    const failingCtx = await startTestContext(
      { ENV_VERBOSE_TEST_LOGGING: "true", ENV_TEST_LOGGING_EMAILS: TESTER },
      { recordingStore: failing, assetManifest: MANIFEST }
    );
    try {
      const who = await forgeSession(failingCtx, TESTER);
      logStoreFailures();
      const log = vi.spyOn(console, "log");
      const error = vi.spyOn(console, "error");
      const res = await request(failingCtx.app)
        .post("/api/test-recordings")
        .set("Content-Type", "application/x-ndjson")
        .set("Cookie", who.cookie)
        .send(batch([header(0), context(), event(1)]));
      expect(res.status).toBe(204);
      logStoreFailures();
      const lines = [...log.mock.calls, ...error.mock.calls].map((call) => call.map(String).join(" "));
      expect(lines).toContain("[test-recording] Could not store 1 batch(es) in the last minute");
      expect(lines.join("\n")).not.toContain(TESTER);
      expect(lines.join("\n")).not.toContain('"type":"context"');
    } finally {
      await failingCtx.stop();
    }
  });

  it("answers 429 to the 61st batch within a minute", async () => {
    const busy = await forgeSession(ctx, BUSY);
    let last = 0;
    for (let seq = 100; seq < 161; seq++) {
      last = (await send(busy.cookie, batch([header(seq, "1b7f3c52-6d0e-4a59-9f43-0c1c2f1d9e11"), event(seq)]))).status;
    }
    expect(last).toBe(429);
  });

  it("writes nothing about a batch to the log", async () => {
    const log = vi.spyOn(console, "log");
    const warn = vi.spyOn(console, "warn");
    const error = vi.spyOn(console, "error");
    await send(tester.cookie, batch([header(20), JSON.stringify({ type: 3, data: { text: "secret words" } })]));
    await send(tester.cookie, batch([header(21), "{broken"]));
    const lines = [...log.mock.calls, ...warn.mock.calls, ...error.mock.calls].map((call) => call.map(String).join(" ")).join("\n");
    expect(lines).not.toContain("secret words");
    expect(lines).not.toContain("{broken");
    expect(lines).not.toContain(TESTER);
  });
});

describe("recording is off unless the switch and the build agree (R5, US3)", () => {
  const post = (target: TestContext, cookie: string) =>
    request(target.app).post("/api/test-recordings").set("Content-Type", "application/x-ndjson").set("Cookie", cookie).send(batch([header(0), context(), event(1)]));

  it.each([
    ["the switch on and a build without the recorder", { ENV_VERBOSE_TEST_LOGGING: "true" }, {}],
    ["the switch off and a recording build", { ENV_VERBOSE_TEST_LOGGING: "false" }, MANIFEST]
  ])("mounts no route and adds no field with %s", async (_label, env, manifest) => {
    const target = await startTestContext({ ...env, ENV_TEST_LOGGING_EMAILS: TESTER }, { recordingStore: store, assetManifest: manifest });
    try {
      const who = await forgeSession(target, TESTER);
      const res = await post(target, who.cookie);
      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: "Not found" });
      const me = await request(target.app).get("/api/me").set("Cookie", who.cookie);
      expect(me.body).not.toHaveProperty("testRecording");
    } finally {
      await target.stop();
    }
  });

  it("logs exactly one start-up line for each state", async () => {
    const mismatch = await startTestContext({ ENV_VERBOSE_TEST_LOGGING: "true", ENV_TEST_LOGGING_EMAILS: TESTER }, { recordingStore: store, assetManifest: {} });
    const offWithFolder = await startTestContext({}, { recordingStore: store, assetManifest: MANIFEST });
    const offWithout = await startTestContext({}, { recordingStore: null, assetManifest: {} });
    try {
      expect(testRecordingLine(mismatch)).toBe("[test-recording] ENV_VERBOSE_TEST_LOGGING is true but this build has no recorder; recording is off");
      expect(testRecordingLine(offWithFolder)).toBe("[test-recording] Recording off; store: folder .recordings");
      expect(testRecordingLine(offWithout)).toBe("[test-recording] Recording off; store: none");
      expect(testRecordingLine(ctx)).toBe("[test-recording] Recording available for 3 tester(s); store: folder .recordings");
    } finally {
      await Promise.all([mismatch.stop(), offWithFolder.stop(), offWithout.stop()]);
    }
  });

  it("keeps a store while the switch is off, for retention and deletion (R8)", () => {
    const empty = mkdtempSync(join(tmpdir(), "recording-none-"));
    try {
      const off = { ...ctx.config, testRecording: { enabled: false, testerKeys: new Set<string>() } };
      expect(recordingStoreFor(off, join(empty, "missing"))).toBeNull();
      expect(recordingStoreFor(off, root)?.kind).toBe("folder");
      expect(recordingStoreFor({ ...off, testRecording: { enabled: true, testerKeys: new Set() } }, join(empty, "missing"))?.kind).toBe("folder");
    } finally {
      rmSync(empty, { recursive: true, force: true });
    }
  });

  it("serves no recording to anyone (FR-024)", async () => {
    expect((await request(ctx.app).get("/api/test-recordings").set("Cookie", tester.cookie)).status).toBe(404);
    expect((await request(ctx.app).get(`/recordings/${tester.userId}/${VISIT}/000000.jsonl`).set("Cookie", tester.cookie)).status).toBe(404);
    expect((await request(ctx.app).get("/.recordings/").set("Cookie", tester.cookie)).status).toBe(404);
  });
});
