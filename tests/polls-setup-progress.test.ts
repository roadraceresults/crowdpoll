/**
 * A poll's set-up progress on the server: which steps its creator has left with the primary button, what happens to a
 * poll that was created and never saved, and what must be complete before it can go live.
 */
import * as choiceModeUnset from "../src/db/migrations/029-choice-mode-unset.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll, polls } from "./helpers/poll-fixtures.js";
import { staleEditUpdateSweep, trendingSweep } from "../src/polls/sweeps.js";

const ADMIN = "setup-progress-admin@example.com";
const HEARTBEAT_MS = 10_000;

let ctx: TestContext;
let cookie: string;

beforeAll(async () => {
  ctx = await startTestContext({ ENV_ADMINS: ADMIN });
  cookie = (await forgeSession(ctx, ADMIN)).cookie;
});

afterAll(async () => {
  await ctx.stop();
});

const api = (pid: string, tail = "") => `/api/admin/polls/${pid}${tail}`;

async function createPoll(): Promise<string> {
  const res = await request(ctx.app).post("/api/admin/polls").set("Cookie", cookie);
  expect(res.status).toBe(201);
  return res.body.pid as string;
}

async function openSession(pid: string, clientGuid: string) {
  const res = await request(ctx.app).post(api(pid, "/edit-session")).set("Cookie", cookie).send({ clientGuid });
  expect(res.body.granted).toBe(true);
}

const release = (pid: string, clientGuid: string) =>
  request(ctx.app).delete(api(pid, "/edit-session")).set("Cookie", cookie).send({ clientGuid });

async function stepsStored(pid: string): Promise<number[] | null | undefined> {
  const row = await ctx.db.selectFrom("polls").select("setup_steps_seen").where("id", "=", pid).executeTakeFirst();
  return row ? row.setup_steps_seen : undefined;
}

async function makeStale(pid: string, now: Date) {
  await polls(ctx).updateOne({ _id: pid }, { $set: { pollEditUpdateHeartbeatTimestamp: new Date(now.getTime() - HEARTBEAT_MS * 2 - 1) } });
}

describe("discard", () => {
  it("records a new poll as never saved", async () => {
    const pid = await createPoll();
    expect(await stepsStored(pid)).toBeNull();
  });

  it("deletes a never-saved poll when its edit session is released", async () => {
    const pid = await createPoll();
    await openSession(pid, "tab-a");
    const res = await release(pid, "tab-a");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ released: true, discarded: true });
    expect(await polls(ctx).findOne({ _id: pid })).toBeNull();
    expect((await request(ctx.app).get(api(pid)).set("Cookie", cookie)).status).toBe(404);
  });

  it("deletes a never-saved poll whose session went stale", async () => {
    const pid = await createPoll();
    await openSession(pid, "tab-a");
    const now = new Date();
    await makeStale(pid, now);
    expect(await staleEditUpdateSweep(ctx, HEARTBEAT_MS, now)).toBe(1);
    expect(await polls(ctx).findOne({ _id: pid })).toBeNull();
  });

  it("restores, and keeps, a poll that existed before set-up progress was recorded", async () => {
    const poll = makePoll({ pollState: "INITIALIZED" });
    await polls(ctx).insertOne(poll);
    expect(await stepsStored(poll._id)).toEqual([]);
    await openSession(poll._id, "tab-a");
    const res = await release(poll._id, "tab-a");
    expect(res.body).toEqual({ released: true, pollState: "INITIALIZED" });
    expect((await polls(ctx).findOne({ _id: poll._id }))!.pollState).toBe("INITIALIZED");

    await openSession(poll._id, "tab-b");
    const now = new Date();
    await makeStale(poll._id, now);
    expect(await staleEditUpdateSweep(ctx, HEARTBEAT_MS, now)).toBe(1);
    const after = (await polls(ctx).findOne({ _id: poll._id }))!;
    expect(after.pollState).toBe("INITIALIZED");
    expect(after.pollEditUpdateClientGUID).toBeNull();
  });

  it("keeps a poll that was saved once, when a later edit is cancelled", async () => {
    const pid = await createPoll();
    await openSession(pid, "tab-a");
    const saved = await request(ctx.app).post(api(pid, "/save")).set("Cookie", cookie).send({ clientGuid: "tab-a", title: "Saved once" });
    expect(saved.status).toBe(200);
    expect(await stepsStored(pid)).toEqual([]);

    await openSession(pid, "tab-b");
    const res = await release(pid, "tab-b");
    expect(res.body).toEqual({ released: true, pollState: "INITIALIZED" });
    expect((await polls(ctx).findOne({ _id: pid }))!.title).toBe("Saved once");
  });

  it("keeps a poll whose Go Live was turned back for a missing title", async () => {
    const pid = await createPoll();
    await openSession(pid, "tab-a");
    const res = await request(ctx.app).post(api(pid, "/publish")).set("Cookie", cookie).send({ clientGuid: "tab-a" });
    expect(res.status).toBe(200);
    expect(await stepsStored(pid)).toEqual([]);
    await openSession(pid, "tab-b");
    expect((await release(pid, "tab-b")).body.discarded).toBeUndefined();
    expect(await polls(ctx).findOne({ _id: pid })).not.toBeNull();
  });

  it("gives a copy the steps its original had confirmed, less When where the schedule was cleared", async () => {
    const copyOf = async (overrides: Parameters<typeof makePoll>[0]) => {
      const source = makePoll(overrides);
      await polls(ctx).insertOne(source);
      const copied = await request(ctx.app).post(api(source._id, "/duplicate")).set("Cookie", cookie);
      expect(copied.status).toBeLessThan(300);
      return stepsStored(copied.body.pid as string);
    };
    // A draft's own steps; a live poll passed all five, whatever it stores.
    expect(await copyOf({ pollState: "INITIALIZED", title: "Draft to copy", setupStepsSeen: [1, 3] })).toEqual([1, 3]);
    expect(await copyOf({ pollState: "INITIALIZED", title: "Unconfirmed to copy", setupStepsSeen: [] })).toEqual([]);
    expect(await copyOf({ pollState: "OPEN", title: "Live to copy", setupStepsSeen: [] })).toEqual([1, 2, 3, 4, 5]);
    // The copy has no start and no end, so When is confirmed again.
    expect(await copyOf({ pollState: "OPEN", title: "Scheduled to copy", endAt: new Date(Date.now() + 86_400_000) })).toEqual([1, 2, 3, 4]);
  });

  it("gives a copied poll a list, so it is never discarded", async () => {
    const source = makePoll({ pollState: "OPEN", title: "To copy" });
    await polls(ctx).insertOne(source);
    const copied = await request(ctx.app).post(api(source._id, "/duplicate")).set("Cookie", cookie);
    expect(copied.status).toBeLessThan(300);
    const pid = copied.body.pid as string;
    expect(await stepsStored(pid)).not.toBeNull();
    await openSession(pid, "tab-a");
    expect((await release(pid, "tab-a")).body).toEqual({ released: true, pollState: "INITIALIZED" });
    expect(await polls(ctx).findOne({ _id: pid })).not.toBeNull();
  });

  it("answers a release from a tab that does not hold the session with 409, and deletes nothing", async () => {
    const pid = await createPoll();
    await openSession(pid, "tab-a");
    const res = await release(pid, "tab-other");
    expect(res.status).toBe(409);
    expect(await polls(ctx).findOne({ _id: pid })).not.toBeNull();
  });
});

describe("save and publish", () => {
  const ALL = [1, 2, 3, 4, 5];
  const READY = { title: "Lunch on Friday", labels: ["Pizza", "Salad"], choiceMode: "Single-Choice Poll" };
  const send = (pid: string, tail: string, body: Record<string, unknown>) => request(ctx.app).post(api(pid, tail)).set("Cookie", cookie).send(body);

  it("saves a step and keeps the edit session when asked to", async () => {
    const pid = await createPoll();
    await openSession(pid, "tab-a");
    const res = await send(pid, "/save", { clientGuid: "tab-a", keepSession: true, stepsSeen: [1], title: "Kept open" });
    expect(res.status).toBe(200);
    expect(res.body.message).toBeUndefined();
    expect(res.body.title).toBe("Kept open");
    expect(res.body.pollState).toBe("EDITING");
    expect(res.body.setupStepsSeen).toEqual([1]);
    const stored = (await polls(ctx).findOne({ _id: pid }))!;
    expect(stored.pollState).toBe("EDITING");
    expect(stored.pollEditUpdateClientGUID).toBe("tab-a");
    expect(stored.pollStateBeforeEditUpdate).toBe("INITIALIZED");
    expect(stored.title).toBe("Kept open");
    expect((await request(ctx.app).post(api(pid, "/edit-session/heartbeat")).set("Cookie", cookie).send({ clientGuid: "tab-a" })).body).toEqual({ alive: true });
  });

  it("merges the steps sent into the steps stored, and drops anything that is not a step", async () => {
    const pid = await createPoll();
    await openSession(pid, "tab-a");
    await send(pid, "/save", { clientGuid: "tab-a", keepSession: true, stepsSeen: [2, 1] });
    expect(await stepsStored(pid)).toEqual([1, 2]);
    await send(pid, "/save", { clientGuid: "tab-a", keepSession: true, stepsSeen: [3, 3, 0, 6, 7, -1, 2.5, "4", null] });
    expect(await stepsStored(pid)).toEqual([1, 2, 3]);
    await send(pid, "/save", { clientGuid: "tab-a", keepSession: true, stepsSeen: "all" });
    expect(await stepsStored(pid)).toEqual([1, 2, 3]);
  });

  it("releases the session, with no message, without keepSession", async () => {
    const pid = await createPoll();
    await openSession(pid, "tab-a");
    const res = await send(pid, "/save", { clientGuid: "tab-a", stepsSeen: [1, 2], title: "Close Editor" });
    expect(res.status).toBe(200);
    expect(res.body.message).toBeUndefined();
    expect(res.body.setupStepsSeen).toEqual([1, 2]);
    const stored = (await polls(ctx).findOne({ _id: pid }))!;
    expect(stored.pollState).toBe("INITIALIZED");
    expect(stored.pollEditUpdateClientGUID).toBeNull();
  });

  it("refuses a kept save from a tab that does not hold the session", async () => {
    const pid = await createPoll();
    await openSession(pid, "tab-a");
    const res = await send(pid, "/save", { clientGuid: "tab-other", keepSession: true, stepsSeen: [1], title: "Not mine" });
    expect(res.status).toBe(409);
    expect((await polls(ctx).findOne({ _id: pid }))!.title).not.toBe("Not mine");
  });

  it("refuses to publish a never-published poll until every step was seen, naming the missing steps and writing nothing", async () => {
    const pid = await createPoll();
    await openSession(pid, "tab-a");
    await send(pid, "/save", { clientGuid: "tab-a", keepSession: true, stepsSeen: [1, 2, 3], ...READY });
    const res = await send(pid, "/publish", { clientGuid: "tab-a", title: "Changed on the way" });
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: "setup-incomplete", message: "Finish every step before going live.", missing: [4, 5] });
    const stored = (await polls(ctx).findOne({ _id: pid }))!;
    expect(stored.title).toBe("Lunch on Friday");
    expect(stored.pollState).toBe("EDITING");
    expect(await stepsStored(pid)).toEqual([1, 2, 3]);
  });

  it("publishes once the stored and the sent steps together are all five", async () => {
    const pid = await createPoll();
    await openSession(pid, "tab-a");
    await send(pid, "/save", { clientGuid: "tab-a", keepSession: true, stepsSeen: [1, 2, 3, 4], ...READY });
    const res = await send(pid, "/publish", { clientGuid: "tab-a", stepsSeen: [5] });
    expect(res.status).toBe(200);
    expect(await stepsStored(pid)).toEqual(ALL);
    expect((await polls(ctx).findOne({ _id: pid }))!.pollState).not.toBe("INITIALIZED");
  });

  it("refuses to publish while nobody chose how many choices a voter may select, though every step was passed", async () => {
    const pid = await createPoll();
    await openSession(pid, "tab-a");
    const { choiceMode, ...rest } = READY;
    await send(pid, "/save", { clientGuid: "tab-a", keepSession: true, stepsSeen: ALL, ...rest });
    const refused = await send(pid, "/publish", { clientGuid: "tab-a" });
    expect(refused.status).toBe(409);
    expect(refused.body).toMatchObject({ error: "setup-incomplete", missing: [4] });
    expect((await polls(ctx).findOne({ _id: pid }))!.choiceMode).toBe("");
    const res = await send(pid, "/publish", { clientGuid: "tab-a", choiceMode });
    expect(res.status).toBe(200);
  });

  it("empties the old default of polls being set up that have not passed How, and of no other (migration 029)", async () => {
    const draft = makePoll({ pollState: "INITIALIZED", setupStepsSeen: [1, 2, 3] });
    const passed = makePoll({ pollState: "INITIALIZED", setupStepsSeen: [1, 2, 3, 4] });
    const several = makePoll({ pollState: "INITIALIZED", setupStepsSeen: [], choiceMode: "Multiple-Choice Poll" });
    const live = makePoll({ pollState: "OPEN" });
    const liveEdited = makePoll({ pollState: "EDITING", pollStateBeforeEditUpdate: "OPEN" });
    await polls(ctx).insertMany([draft, passed, several, live, liveEdited]);
    await choiceModeUnset.up(ctx.db);
    const modes = [];
    for (const poll of [draft, passed, several, live, liveEdited]) modes.push((await polls(ctx).findOne({ _id: poll._id }))!.choiceMode);
    expect(modes).toEqual(["", "Single-Choice Poll", "Multiple-Choice Poll", "Single-Choice Poll", "Single-Choice Poll"]);
  });

  it("does not ask a poll that has already gone live for its steps", async () => {
    const poll = makePoll({ pollState: "OPEN", title: "Live already" });
    await polls(ctx).insertOne(poll);
    await openSession(poll._id, "tab-a");
    const res = await send(poll._id, "/publish", { clientGuid: "tab-a", subtitle: "Edited" });
    expect(res.status).toBe(200);
    expect(await stepsStored(poll._id)).toEqual([]);
  });

  it("carries the steps on the admin detail and the admin list row, empty for a poll never saved", async () => {
    const pid = await createPoll();
    const detail = await request(ctx.app).get(api(pid)).set("Cookie", cookie);
    expect(detail.body.setupStepsSeen).toEqual([]);
    await openSession(pid, "tab-a");
    await send(pid, "/save", { clientGuid: "tab-a", stepsSeen: [1, 2] });
    expect((await request(ctx.app).get(api(pid)).set("Cookie", cookie)).body.setupStepsSeen).toEqual([1, 2]);
    const list = await request(ctx.app).get("/api/admin/polls").set("Cookie", cookie);
    const row = (list.body.polls as Array<{ pid: string; setupStepsSeen?: number[] }>).find((p) => p.pid === pid)!;
    expect(row.setupStepsSeen).toEqual([1, 2]);
  });

  it("keeps the steps out of every voter-facing payload", async () => {
    const poll = makePoll({ pollState: "OPEN", title: "Seen by voters", setupStepsSeen: ALL });
    await polls(ctx).insertOne(poll);
    await trendingSweep(ctx, ctx.config, ctx.trendingPublisher);
    const cards = await request(ctx.app).get("/api/trending/cards");
    expect(cards.body.cards[poll._id].title).toBe("Seen by voters");
    expect(JSON.stringify(cards.body)).not.toMatch(/setupStepsSeen|setup_steps_seen/);
    const own = await request(ctx.app).get(`/api/me/polls/${poll._id}`).set("Cookie", cookie);
    expect(JSON.stringify(own.body)).not.toMatch(/setupStepsSeen|setup_steps_seen/);
    for (const tab of ["newest", "trending", "your-polls"]) {
      const res = await request(ctx.app).get(`/api/me/polls?tab=${tab}`).set("Cookie", cookie);
      expect(JSON.stringify(res.body), tab).not.toMatch(/setupStepsSeen|setup_steps_seen/);
    }
  });
});
