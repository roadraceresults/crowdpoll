/**
 * `everVoted` on `GET /api/me`: whether the account has ever cast a vote, a vote it later removed included. The home
 * page shows a first-time voter how to vote from it.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import request from "supertest";
import { sql } from "kysely";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll, polls } from "./helpers/poll-fixtures.js";

let ctx: TestContext;
let accounts = 0;

beforeAll(async () => {
  ctx = await startTestContext({ ENV_MIN_VOTE_REFRESH_INTERVAL: "1" });
});

afterAll(async () => {
  await ctx.stop();
});

const account = () => forgeSession(ctx, `evervoted${accounts++}@example.com`);
const me = (cookie: string) => request(ctx.app).get("/api/me").set("Cookie", cookie);

async function openPoll() {
  const poll = makePoll({
    _id: randomUUID(),
    title: "Lunch",
    voteMutability: "Dynamic-Vote Poll",
    choices: [
      { id: "c1", label: "Pizza", position: 0 },
      { id: "c2", label: "Sushi", position: 1 }
    ]
  });
  await polls(ctx).insertOne(poll);
  return poll;
}

async function vote(cookie: string, pid: string, choiceIds: string[]) {
  const res = await request(ctx.app).post(`/api/polls/${pid}/vote`).set("Cookie", cookie).send({ choiceIds });
  expect(res.status).toBe(200);
  await ctx.consumer.runOnce();
  await new Promise((resolve) => setTimeout(resolve, 5));
}

describe("everVoted on GET /api/me", () => {
  it("is false for an account that has never voted", async () => {
    const { cookie } = await account();
    const res = await me(cookie);
    expect(res.status).toBe(200);
    expect(res.body.everVoted).toBe(false);
  });

  it("is true once a vote has been written, and stays true after that vote is removed", async () => {
    const { cookie } = await account();
    const poll = await openPoll();
    await vote(cookie, poll._id, ["c1"]);
    expect((await me(cookie)).body.everVoted).toBe(true);

    await vote(cookie, poll._id, []);
    const row = await ctx.db.selectFrom("votes").select("choice_ids").where("poll_id", "=", poll._id).executeTakeFirstOrThrow();
    expect(row.choice_ids).toEqual([]);
    expect((await me(cookie)).body.everVoted).toBe(true);
  });

  it("is one account's own: another account's vote does not set it", async () => {
    const voter = await account();
    const other = await account();
    const poll = await openPoll();
    await vote(voter.cookie, poll._id, ["c2"]);
    expect((await me(other.cookie)).body.everVoted).toBe(false);
  });

  it("leaves a guest's body null", async () => {
    const res = await request(ctx.app).get("/api/me");
    expect(res.status).toBe(200);
    expect(res.body).toBeNull();
  });

  it("is answered from an index on the votes' email", async () => {
    const found = await sql<{ indexdef: string }>`select indexdef from pg_indexes where tablename = 'votes' and indexname = 'votes_email'`.execute(ctx.db);
    expect(found.rows).toHaveLength(1);
    expect(found.rows[0]!.indexdef).toContain("(email)");
  });
});
