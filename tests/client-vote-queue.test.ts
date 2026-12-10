/**
 * The page's vote queue (`VoteClient.enqueue`): votes are sent one at a time, each after the vote floor the last
 * answer set, in the order made, and a later vote for a poll still waiting takes the earlier one's place.
 */
import { afterEach, describe, expect, it } from "vitest";
import { openStubbedHome, type StubbedHome } from "./helpers/single-column-page.js";
import { installClock, type PageClock } from "./helpers/page-clock.js";

interface Result {
  ok: boolean;
  replaced?: boolean;
  status?: number;
  error?: string;
  outcome?: { myChoiceIds: string[] };
}

interface VoteClient {
  enqueue(pid: string, choiceIds: string[]): Promise<Result>;
  pending(): number;
  canVote(): boolean;
}

interface Answer {
  status: number;
  body: object;
}

const FLOOR_MS = 2000;
let home: StubbedHome | null = null;

afterEach(() => {
  home?.close();
  home = null;
});

async function open(answers: Answer[] = []) {
  const sent: Array<{ pid: string; choiceIds: string[]; at: number }> = [];
  const held: Array<() => void> = [];
  let holdAnswers = false;
  let clock!: PageClock;
  home = await openStubbedHome({
    scripts: ["voteClient.js"],
    phone: false,
    beforeScripts: (window) => {
      clock = installClock(window);
    }
  });
  home.window.fetch = (async (url: string, init: { body: string }) => {
    const pid = /\/api\/polls\/([^/]+)\/vote$/.exec(url)![1]!;
    const choiceIds = (JSON.parse(init.body) as { choiceIds: string[] }).choiceIds;
    sent.push({ pid, choiceIds, at: clock.now() });
    if (holdAnswers) await new Promise<void>((resolve) => held.push(resolve));
    const answer = answers.shift() ?? { status: 200, body: { status: "recorded", myChoiceIds: choiceIds, nextRefreshMs: FLOOR_MS } };
    return { status: answer.status, ok: answer.status === 200, json: async () => answer.body };
  }) as unknown as typeof fetch;
  const client = (home.window as unknown as { VoteClient: VoteClient }).VoteClient;
  return {
    client,
    clock,
    sent,
    holdAnswers: () => {
      holdAnswers = true;
    },
    answerOne: async () => {
      held.shift()!();
      await clock.advance(0);
    }
  };
}

describe("the page's vote queue", () => {
  it("sends a vote at once when the vote floor allows it", async () => {
    const { client, clock, sent } = await open();
    const first = client.enqueue("p1", ["a"]);
    await clock.advance(0);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ pid: "p1", choiceIds: ["a"] });
    expect((await first).ok).toBe(true);
    expect(client.pending()).toBe(0);
  });

  it("holds a second vote until the floor the first answer set has passed, then sends it without a refusal", async () => {
    const { client, clock, sent } = await open();
    const started = clock.now();
    await client.enqueue("p1", ["a"]);
    expect(client.canVote()).toBe(false);
    const second = client.enqueue("p2", ["b"]);
    await clock.advance(FLOOR_MS - 1);
    expect(sent).toHaveLength(1);
    expect(client.pending()).toBe(1);
    await clock.advance(1);
    expect(sent).toHaveLength(2);
    expect(sent[1]).toMatchObject({ pid: "p2", choiceIds: ["b"], at: started + FLOOR_MS });
    expect(await second).toMatchObject({ ok: true, outcome: { myChoiceIds: ["b"] } });
    expect(client.pending()).toBe(0);
  });

  it("sends only the later of two votes waiting for the same poll; the earlier one resolves as replaced", async () => {
    const { client, clock, sent } = await open();
    await client.enqueue("p1", ["a"]);
    const earlier = client.enqueue("p2", ["b"]);
    const later = client.enqueue("p2", ["c"]);
    expect(await earlier).toEqual({ ok: false, replaced: true });
    expect(client.pending()).toBe(1);
    await clock.advance(FLOOR_MS);
    expect(sent.map((vote) => vote.choiceIds)).toEqual([["a"], ["c"]]);
    expect((await later).ok).toBe(true);
  });

  it("sends votes for different polls in the order made, one in flight at a time", async () => {
    const { client, clock, sent, holdAnswers, answerOne } = await open();
    holdAnswers();
    const results = [client.enqueue("p1", ["a"]), client.enqueue("p2", ["b"]), client.enqueue("p3", ["c"])];
    await clock.advance(0);
    expect(sent.map((vote) => vote.pid)).toEqual(["p1"]);
    expect(client.pending()).toBe(3);
    await clock.advance(10 * FLOOR_MS);
    expect(sent.map((vote) => vote.pid)).toEqual(["p1"]);

    await answerOne();
    expect(client.pending()).toBe(2);
    await clock.advance(FLOOR_MS);
    expect(sent.map((vote) => vote.pid)).toEqual(["p1", "p2"]);
    await answerOne();
    await clock.advance(FLOOR_MS);
    expect(sent.map((vote) => vote.pid)).toEqual(["p1", "p2", "p3"]);
    await answerOne();
    expect((await Promise.all(results)).map((result) => result.ok)).toEqual([true, true, true]);
    expect(client.pending()).toBe(0);
  });

  it("keeps the single retry of a vote refused for load", async () => {
    const { client, clock, sent } = await open([{ status: 429, body: { retryAfterMs: 500 } }]);
    const vote = client.enqueue("p1", ["a"]);
    await clock.advance(499);
    expect(sent).toHaveLength(1);
    expect(client.pending()).toBe(1);
    await clock.advance(1);
    expect(sent).toHaveLength(2);
    expect((await vote).ok).toBe(true);
  });

  it("answers a definitive refusal with its error and goes on to the next vote", async () => {
    const { client, clock, sent } = await open([{ status: 409, body: { error: "Voting has closed." } }]);
    const refused = client.enqueue("p1", ["a"]);
    const next = client.enqueue("p2", ["b"]);
    await clock.advance(0);
    expect(await refused).toMatchObject({ ok: false, status: 409, error: "Voting has closed." });
    expect(sent.map((vote) => vote.pid)).toEqual(["p1", "p2"]);
    expect((await next).ok).toBe(true);
  });
});
