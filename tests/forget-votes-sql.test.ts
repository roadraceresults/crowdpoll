/** `devScripts/forget-votes.sql`: one address's votes are removed and the polls' counters follow; others' stay. */
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import request from "supertest";
import { sql } from "kysely";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll, polls } from "./helpers/poll-fixtures.js";
import { castVote } from "../src/votes/votePath.js";

let ctx: TestContext;

beforeAll(async () => {
  ctx = await startTestContext({ ENV_MIN_VOTE_REFRESH_INTERVAL: "1" });
});

afterAll(async () => {
  await ctx.stop();
});

async function vote(email: string, pid: string, choiceIds: string[]) {
  await castVote(ctx, { sessionId: `s-${email}`, email, userName: "", ip: "10.7.0.1", pid, choiceIds });
  await ctx.consumer.runOnce();
  for (const key of await ctx.cache.scan("floor:*")) await ctx.cache.del(key);
}

describe("devScripts/forget-votes.sql", () => {
  it("removes the address's votes, history and voted relation, recounts its polls, and leaves other voters alone", async () => {
    const tester = await forgeSession(ctx, "forget-tester@example.com");
    await forgeSession(ctx, "forget-other@example.com");
    const shared = makePoll({ _id: randomUUID(), voteMutability: "Final-Vote Poll" });
    const alone = makePoll({ _id: randomUUID(), voteMutability: "Dynamic-Vote Poll" });
    await polls(ctx).insertOne(shared);
    await polls(ctx).insertOne(alone);
    await vote("forget-tester@example.com", shared._id, ["c1"]);
    await vote("forget-other@example.com", shared._id, ["c2"]);
    await vote("forget-tester@example.com", alone._id, ["c2"]);
    expect((await request(ctx.app).get("/api/me").set("Cookie", tester.cookie)).body.everVoted).toBe(true);

    const script = readFileSync(path.resolve("devScripts/forget-votes.sql"), "utf8");
    expect(script.split("'you@example.com'")).toHaveLength(2);
    await sql.raw(script.replace("'you@example.com'", "'forget-tester@example.com'")).execute(ctx.db);

    const votes = await ctx.db.selectFrom("votes").select(["poll_id", "email"]).where("poll_id", "in", [shared._id, alone._id]).execute();
    expect(votes).toEqual([{ poll_id: shared._id, email: "forget-other@example.com" }]);
    const history = await ctx.db.selectFrom("vote_history").select("email").where("poll_id", "in", [shared._id, alone._id]).execute();
    expect(history.map((row) => row.email)).toEqual(["forget-other@example.com"]);
    const relations = await ctx.db.selectFrom("user_polls").select("email").where("relation", "=", "voted").where("poll_id", "in", [shared._id, alone._id]).execute();
    expect(relations.map((row) => row.email)).toEqual(["forget-other@example.com"]);

    const counters = await ctx.db.selectFrom("polls").select(["id", "vote_count", "choice_counts"]).where("id", "in", [shared._id, alone._id]).execute();
    expect(counters.find((row) => row.id === shared._id)).toMatchObject({ vote_count: 1, choice_counts: { c2: 1 } });
    expect(counters.find((row) => row.id === alone._id)).toMatchObject({ vote_count: 0, choice_counts: {} });
    expect((await request(ctx.app).get("/api/me").set("Cookie", tester.cookie)).body.everVoted).toBe(false);
  });
});
