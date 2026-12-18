import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFolderRecordingStore } from "../src/testRecording/store.js";

describe("folder recording store", () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "recordings-"));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    rmSync(root, { recursive: true, force: true });
  });

  it("writes a part with its modification time set to the receive time", async () => {
    const store = createFolderRecordingStore(root);
    const receivedAt = new Date("2026-12-01T10:00:00.000Z");
    await store.put("recordings/a/v/000000.jsonl", Buffer.from('{"x":1}\n'), receivedAt);
    const file = join(root, "a", "v", "000000.jsonl");
    expect(readFileSync(file, "utf8")).toBe('{"x":1}\n');
    expect(statSync(file).mtime.getTime()).toBe(receivedAt.getTime());
    expect(store.kind).toBe("folder");
  });

  it("lists every key under a prefix with its last-modified time, sorted by key", async () => {
    const store = createFolderRecordingStore(root);
    const when = new Date("2026-12-02T00:00:00.000Z");
    await store.put("recordings/b/v1/000001.jsonl", Buffer.from("{}\n"), when);
    await store.put("recordings/a/v2/000000.jsonl", Buffer.from("{}\n"), when);
    await store.put("recordings/a/v1/000000.jsonl", Buffer.from("{}\n"), when);
    const all = await store.list("recordings/");
    expect(all.map((entry) => entry.key)).toEqual([
      "recordings/a/v1/000000.jsonl",
      "recordings/a/v2/000000.jsonl",
      "recordings/b/v1/000001.jsonl"
    ]);
    expect(all[0]!.lastModified.getTime()).toBe(when.getTime());
    const onlyA = await store.list("recordings/a/");
    expect(onlyA.map((entry) => entry.key)).toEqual(["recordings/a/v1/000000.jsonl", "recordings/a/v2/000000.jsonl"]);
  });

  it("keeps parts directly under the folder and lists only .jsonl files, not the player page", async () => {
    const store = createFolderRecordingStore(root);
    await store.put("recordings/a/v/000000.jsonl", Buffer.from("{}\n"), new Date());
    mkdirSync(join(root, "player"), { recursive: true });
    writeFileSync(join(root, "player", "index.html"), "<!doctype html>");
    expect(existsSync(join(root, "a", "v", "000000.jsonl"))).toBe(true);
    expect((await store.list("recordings/")).map((entry) => entry.key)).toEqual(["recordings/a/v/000000.jsonl"]);
    await expect(store.put("elsewhere/a.jsonl", Buffer.from("{}"), new Date())).rejects.toThrow();
  });

  it("lists nothing when the folder holds no recordings", async () => {
    expect(await createFolderRecordingStore(root).list("recordings/")).toEqual([]);
  });

  it("reads a part back", async () => {
    const store = createFolderRecordingStore(root);
    await store.put("recordings/a/v/000000.jsonl", Buffer.from("line\n"), new Date());
    expect((await store.get("recordings/a/v/000000.jsonl")).toString("utf8")).toBe("line\n");
  });

  it("removes keys and ignores missing ones", async () => {
    const store = createFolderRecordingStore(root);
    await store.put("recordings/a/v/000000.jsonl", Buffer.from("{}\n"), new Date());
    await store.remove(["recordings/a/v/000000.jsonl", "recordings/a/v/000009.jsonl"]);
    expect(existsSync(join(root, "a", "v", "000000.jsonl"))).toBe(false);
    expect(await store.list("recordings/")).toEqual([]);
  });

  it("refuses a key that climbs out of the folder or starts with /", async () => {
    const store = createFolderRecordingStore(root);
    await expect(store.put("recordings/../../x.jsonl", Buffer.from("{}"), new Date())).rejects.toThrow();
    await expect(store.put("/recordings/a/v/000000.jsonl", Buffer.from("{}"), new Date())).rejects.toThrow();
  });

  it("is refused in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(() => createFolderRecordingStore(root)).toThrow("The .recordings folder store is refused in production");
  });
});
