/**
 * Removing a vote from the card: on a Dynamic-Vote poll a voter who holds a vote
 * un-sets every choice, the button reads "Remove this vote" ("Remove these votes" for a vote of two or more choices), and one click removes the
 * vote on the card at once (specs/20261112-173151-REMOVE-VOTE/contracts/ui-contracts.md).
 * Where a bar casts the vote (a single-choice Dynamic-Vote poll) the voter's own bar removes it, with no ballot.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll, polls } from "./helpers/poll-fixtures.js";
import { openPage, type BrowserPage, ON_TRENDING } from "./helpers/browser.js";
import { upsertRelation } from "../src/polls/userPolls.js";
import { castVote } from "../src/votes/votePath.js";
import type { Poll } from "../src/polls/store.js";

let ctx: TestContext;
let page: BrowserPage | null = null;
let users = 0;

const SCRIPTS = ["app.js", "sharePoll.js", "discardDialog.js", "pollCard.js", "voteClient.js", "deltaClient.js", "votingDeck.js", "tabs.js", "trending.js", "newest.js", "searchTab.js", "liveResults.js"];
const HOLD_MS = 300;

beforeAll(async () => {
  ctx = await startTestContext({ ENV_MIN_VOTE_REFRESH_INTERVAL: String(HOLD_MS), ENV_MIN_MANUAL_REFRESH_INTERVAL: "1" });
});

afterAll(async () => {
  page?.close();
  await ctx.stop();
});

beforeEach(async () => {
  page?.close();
  page = null;
  await polls(ctx).deleteMany({});
  for (const key of await ctx.cache.scan("floor:*")) await ctx.cache.del(key);
});

async function person() {
  const email = `remover${users++}@example.com`;
  const forged = await forgeSession(ctx, email);
  return { ...forged, email };
}

async function seed(viewer: { email: string }, overrides: Partial<Poll> = {}): Promise<Poll> {
  const poll = makePoll({
    _id: randomUUID(),
    title: "Lunch",
    pollVisibility: "Private Poll",
    pollSharingMode: "Anyone With The Link",
    voteMutability: "Dynamic-Vote Poll",
    choices: [
      { id: "c1", label: "Pizza", position: 0 },
      { id: "c2", label: "Sushi", position: 1 }
    ],
    ...overrides
  });
  await polls(ctx).insertOne(poll);
  await upsertRelation(ctx.db, viewer.email, poll._id, "linked");
  return poll;
}

async function voteFor(viewer: { email: string }, poll: Poll, choiceIds: string[]) {
  await castVote(ctx, { sessionId: `seed-${viewer.email}`, email: viewer.email, userName: "", ip: `10.6.0.${users}`, pid: poll._id, choiceIds });
  await ctx.consumer.runOnce();
  for (const key of await ctx.cache.scan("floor:*")) await ctx.cache.del(key);
}

async function openShared(cookie: string): Promise<BrowserPage> {
  const opened = await openPage(ctx, "index.html", { cookie, url: ON_TRENDING, scripts: SCRIPTS });
  await opened.click('.tab[data-tab="shared-with-you"]');
  await opened.settle(50);
  return opened;
}

const card = (p: BrowserPage) => p.document.querySelector('.tab-panel[data-panel="shared-with-you"] .card-viewport') as HTMLElement;
const firstBar = (p: BrowserPage) => card(p).querySelector(".card-front .results-list > .result-row") as HTMLElement;
const submitBtn = (p: BrowserPage) => card(p).querySelector(".submit-vote-btn") as HTMLButtonElement;
const submitLabel = (p: BrowserPage) => submitBtn(p).querySelector(".btn-vote-label")!.textContent;
const flipped = (p: BrowserPage) => card(p).querySelector(".card-flip")!.classList.contains("is-flipped");
const rows = (p: BrowserPage) => Array.from(card(p).querySelectorAll(".voting-list .vote-row")) as HTMLElement[];
const rowOf = (p: BrowserPage, label: string) => rows(p).find((row) => row.textContent?.trim() === label)!;
const selectedLabels = (p: BrowserPage) => rows(p).filter((row) => row.classList.contains("is-selected")).map((row) => row.textContent?.trim());
const totals = (p: BrowserPage) => card(p).querySelector(".card-front .poll-totals")!.textContent;
const notice = (p: BrowserPage) => card(p).querySelector(".card-front .poll-vote-notice") as HTMLElement;
const votedLine = (p: BrowserPage) => card(p).querySelector(".poll-voted") as HTMLElement;

const barOf = (p: BrowserPage, label: string) =>
  (Array.from(card(p).querySelectorAll(".card-front .results-list > .result-row")) as HTMLElement[]).find((row) => row.querySelector(".result-label")!.textContent === label)!;
const snackbarText = (p: BrowserPage) => p.document.querySelector(".m3-snackbar.is-shown .m3-snackbar-text")?.textContent ?? null;
const snackbarActions = (p: BrowserPage) => Array.from(p.document.querySelectorAll(".m3-snackbar.is-shown .m3-snackbar-action")).map((button) => button.textContent);
const votePosts = (p: BrowserPage) => p.requests.filter((r) => r.method === "POST" && r.url.endsWith("/vote")) as (BrowserPage["requests"][number] & { status?: number })[];
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Waits, a few milliseconds at a time, until the server has answered `count` votes; a settle would outlast the vote floor. */
async function votesAnswered(p: BrowserPage, count: number) {
  for (let waited = 0; waited < 2000 && votePosts(p).filter((r) => r.status !== undefined).length < count; waited += 5) await pause(5);
  await pause(5);
}
const MULTIPLE = { choiceMode: "Multiple-Choice Poll" } as const;

async function flip(p: BrowserPage) {
  firstBar(p).click();
  await p.settle();
}

describe("the voter's own bar on a single-choice Dynamic-Vote poll", () => {
  it("removes the vote on one click: no ballot, the lower count, no You voted, and a message that offers Undo", async () => {
    const voter = await person();
    const poll = await seed(voter);
    await voteFor(voter, poll, ["c1"]);
    page = await openShared(voter.cookie);
    expect(totals(page)).toBe("1 vote");
    expect(votedLine(page).hidden).toBe(false);
    expect(barOf(page, "Pizza").classList.contains("is-mine")).toBe(true);
    expect(barOf(page, "Pizza").getAttribute("aria-label")).toBe("Your vote: Pizza. Press to remove.");
    expect(barOf(page, "Sushi").getAttribute("aria-label")).toBe("Vote: Sushi");

    barOf(page, "Pizza").click();
    // The bar loses its mark at once; the count is the server's and follows its answer.
    expect(barOf(page, "Pizza").classList.contains("is-mine")).toBe(false);
    expect(flipped(page)).toBe(false);
    await page.settle(100);

    expect(flipped(page)).toBe(false);
    expect(votePosts(page).map((r) => r.body)).toEqual([{ choiceIds: [] }]);
    expect(barOf(page, "Pizza").classList.contains("is-mine")).toBe(false);
    expect(card(page).querySelectorAll(".card-front .result-row.is-mine").length).toBe(0);
    expect(barOf(page, "Pizza").getAttribute("aria-label")).toBe("Vote: Pizza");
    expect(snackbarText(page)).toBe("Your vote was removed.");
    expect(snackbarActions(page)).toEqual(["Undo"]);
    expect(notice(page).hidden).toBe(true);
    expect(notice(page).textContent).not.toBe("Your vote was removed.");
    expect(Array.from(card(page).querySelectorAll(".card-front .actions > *:not([hidden])")).map((el) => el.className)).toEqual(["live-link"]);
    expect(votedLine(page).hidden).toBe(true);
    expect(totals(page)).toBe("0 votes");
    const front = card(page).querySelector(".card-front")!.textContent!.replace(/\s+/g, " ");
    expect(front).toContain("Pizza0%");

    await ctx.consumer.runOnce();
    const row = await ctx.db.selectFrom("votes").select("choice_ids").where("poll_id", "=", poll._id).executeTakeFirstOrThrow();
    expect(row.choice_ids).toEqual([]);
  });

  it("takes a vote made inside the vote floor after a removal, and sends it once the floor has passed", async () => {
    const voter = await person();
    const poll = await seed(voter);
    await voteFor(voter, poll, ["c1"]);
    page = await openShared(voter.cookie);
    barOf(page, "Pizza").click();
    await votesAnswered(page, 1);
    expect(totals(page)).toBe("0 votes");
    expect(votePosts(page)).toHaveLength(1);

    barOf(page, "Sushi").click();
    await pause(HOLD_MS / 6);
    // Marked at once and not refused; the vote waits in the page for the floor.
    expect(barOf(page, "Sushi").classList.contains("is-mine")).toBe(true);
    expect(flipped(page)).toBe(false);
    expect(notice(page).hidden).toBe(true);
    expect(votePosts(page)).toHaveLength(1);
    expect(totals(page)).toBe("0 votes");

    await page.settle(HOLD_MS);
    // One request for each vote, each accepted: the second left the page only after the server's floor.
    expect(votePosts(page).map((r) => r.body)).toEqual([{ choiceIds: [] }, { choiceIds: ["c2"] }]);
    expect(votePosts(page).map((r) => r.status)).toEqual([200, 200]);
    expect(totals(page)).toBe("1 vote");
    expect(barOf(page, "Sushi").classList.contains("is-mine")).toBe(true);
    expect(votedLine(page).hidden).toBe(false);
    expect(snackbarText(page)).toBe('You voted for "Sushi"');
    expect(snackbarActions(page)).toEqual(["Undo"]);

    await ctx.consumer.runOnce();
    const row = await ctx.db.selectFrom("votes").select("choice_ids").where("poll_id", "=", poll._id).executeTakeFirstOrThrow();
    expect(row.choice_ids).toEqual(["c2"]);
  });
});

describe("the ballot of a voter who holds a vote on a Dynamic-Vote poll", () => {
  it("reads Remove this vote while the selection is empty, Cast this vote while it holds a choice", async () => {
    const voter = await person();
    const poll = await seed(voter, MULTIPLE);
    await voteFor(voter, poll, ["c1"]);
    page = await openShared(voter.cookie);
    await flip(page);
    expect(flipped(page)).toBe(true);
    expect(selectedLabels(page)).toEqual(["Pizza"]);
    expect(submitLabel(page)).toBe("Cast this vote");
    expect(submitBtn(page).disabled).toBe(true);

    rowOf(page, "Pizza").click();
    expect(selectedLabels(page)).toEqual([]);
    expect(submitBtn(page).disabled).toBe(false);
    expect(submitLabel(page)).toBe("Remove this vote");

    rowOf(page, "Sushi").click();
    expect(submitLabel(page)).toBe("Cast this vote");
    expect(submitBtn(page).disabled).toBe(false);

    rowOf(page, "Sushi").click();
    expect(submitLabel(page)).toBe("Remove this vote");
    expect(submitBtn(page).disabled).toBe(false);
  });

  it("removes the vote on one click: the card flips to its results with the lower count, no You voted, the message in the snackbar, and no hold on the bars", async () => {
    const voter = await person();
    const poll = await seed(voter, MULTIPLE);
    await voteFor(voter, poll, ["c1"]);
    page = await openShared(voter.cookie);
    // A multiple-choice poll counts voters.
    expect(totals(page)).toBe("1 voter");
    expect(votedLine(page).hidden).toBe(false);
    await flip(page);
    rowOf(page, "Pizza").click();
    expect(submitLabel(page)).toBe("Remove this vote");
    submitBtn(page).click();
    await page.settle(100);

    expect(flipped(page)).toBe(false);
    // The snackbar says it, with Undo; the card's own notice line does not.
    expect(snackbarText(page)).toBe("Your vote was removed.");
    expect(snackbarActions(page)).toEqual(["Undo"]);
    expect(notice(page).hidden).toBe(true);
    expect(notice(page).textContent).not.toBe("Your vote was removed.");
    expect(notice(page).closest(".card-foot-end")).not.toBeNull();
    expect(Array.from(card(page).querySelectorAll(".card-front .actions > *:not([hidden])")).map((el) => el.className)).toEqual(["live-link"]);
    expect(votedLine(page).hidden).toBe(true);
    expect(totals(page)).toBe("0 voters");
    const front = card(page).querySelector(".card-front")!.textContent!.replace(/\s+/g, " ");
    expect(front).toContain("Pizza0%");

    // A bar opens the ballot again at once, inside the vote floor.
    await flip(page);
    expect(flipped(page)).toBe(true);
    expect(selectedLabels(page)).toEqual(["Pizza"]);
    expect(submitBtn(page).disabled).toBe(false);
    expect(submitLabel(page)).toBe("Cast this vote");

    await ctx.consumer.runOnce();
    const row = await ctx.db.selectFrom("votes").select("choice_ids").where("poll_id", "=", poll._id).executeTakeFirstOrThrow();
    expect(row.choice_ids).toEqual([]);
  });
  it("on a multiple-choice poll still submits while one of two choices is set, and removes only when both are un-set", async () => {
    const voter = await person();
    const poll = await seed(voter, { choiceMode: "Multiple-Choice Poll" });
    await voteFor(voter, poll, ["c1", "c2"]);
    page = await openShared(voter.cookie);
    await flip(page);
    expect(selectedLabels(page).sort()).toEqual(["Pizza", "Sushi"]);
    expect(submitLabel(page)).toBe("Cast these votes");
    rowOf(page, "Pizza").click();
    expect(submitLabel(page)).toBe("Cast this vote");
    expect(submitBtn(page).disabled).toBe(false);
    rowOf(page, "Pizza").click();
    expect(submitLabel(page)).toBe("Cast these votes");
    rowOf(page, "Pizza").click();
    rowOf(page, "Sushi").click();
    expect(submitLabel(page)).toBe("Remove these votes");
    expect(submitBtn(page).disabled).toBe(false);
  });
});

describe("the ballot where there is nothing to remove", () => {
  it("reads Cast this vote for a viewer who never voted, and is disabled once nothing is selected", async () => {
    const viewer = await person();
    await seed(viewer, MULTIPLE);
    page = await openShared(viewer.cookie);
    await flip(page);
    expect(selectedLabels(page)).toEqual(["Pizza"]);
    expect(submitBtn(page).disabled).toBe(false);
    expect(submitLabel(page)).toBe("Cast this vote");
    rowOf(page, "Pizza").click();
    expect(submitBtn(page).disabled).toBe(true);
    expect(submitLabel(page)).toBe("Cast this vote");
    rowOf(page, "Pizza").click();
    expect(submitBtn(page).disabled).toBe(false);
    expect(submitLabel(page)).toBe("Cast this vote");
  });

  it("never reads Remove this vote on a Final-Vote poll, even for a voter who holds a vote", async () => {
    const voter = await person();
    const poll = await seed(voter, { voteMutability: "Final-Vote Poll" });
    await voteFor(voter, poll, ["c1"]);
    page = await openShared(voter.cookie);
    await flip(page);
    expect(selectedLabels(page)).toEqual(["Pizza"]);
    expect(submitLabel(page)).toBe("Cast this vote");
    rowOf(page, "Pizza").click();
    expect(selectedLabels(page)).toEqual([]);
    expect(submitBtn(page).disabled).toBe(true);
    expect(submitLabel(page)).toBe("Cast this vote");
    expect(Array.from(submitBtn(page).querySelectorAll(".btn-vote-sizer")).map((el) => el.textContent)).toEqual(["Cast this vote", ""]);
  });
});

describe("a removal refused because the poll is being edited", () => {
  it("flips the card to the front with the editing message, keeps the empty selection, and offers Remove this vote once the poll reopens", async () => {
    const voter = await person();
    const poll = await seed(voter, MULTIPLE);
    await voteFor(voter, poll, ["c1"]);
    page = await openShared(voter.cookie);
    await flip(page);
    rowOf(page, "Pizza").click();
    expect(submitLabel(page)).toBe("Remove this vote");
    // The route serves a poll under edit as it was before the edit, so the answer is
    // staged here: the card's handling of it is what this test pins.
    const client = page.window.VoteClient as { enqueue: (pid: string, ids: string[]) => Promise<unknown> };
    const realEnqueue = client.enqueue;
    let sent: string[] | null = null;
    client.enqueue = async (_pid: string, ids: string[]) => {
      sent = ids;
      return { ok: false, code: "POLL_EDITING", error: "This poll is momentarily unavailable for voting. Please try again shortly." };
    };
    submitBtn(page).click();
    await page.settle(100);
    client.enqueue = realEnqueue;
    expect(sent).toEqual([]);

    expect(flipped(page)).toBe(false);
    const editingMessage = card(page).querySelector(".card-front .poll-editing-message") as HTMLElement;
    expect(editingMessage.hidden).toBe(false);
    expect(editingMessage.textContent).not.toBe("");
    expect(notice(page).hidden).toBe(true);
    expect(totals(page)).toBe("1 voter");

    // The creator publishes the edit: the changed poll reaches the card on the next refresh.
    await polls(ctx).updateOne({ _id: poll._id }, { $set: { subtitle: "Edited" } });
    await page.click("#refreshBtn");
    await page.settle(100);
    expect(editingMessage.hidden).toBe(true);
    // A bar adds its choice to the selection the ballot holds: to the kept empty one here, not to the recorded Pizza.
    barOf(page, "Sushi").click();
    await page.settle();
    expect(flipped(page)).toBe(true);
    expect(selectedLabels(page)).toEqual(["Sushi"]);
    rowOf(page, "Sushi").click();
    expect(selectedLabels(page)).toEqual([]);
    expect(submitBtn(page).disabled).toBe(false);
    expect(submitLabel(page)).toBe("Remove this vote");
  });
});
