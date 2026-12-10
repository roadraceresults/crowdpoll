/**
 * The voting deck: the polls of one tab the viewer may still vote in, one ordinary card at a time, moving on a short
 * while after each vote. First the deck by itself, on a clock the test moves; then on the home page, where
 * "Keep voting" opens it over the tab shown.
 */
import { readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll, polls } from "./helpers/poll-fixtures.js";
import { openPage, type BrowserPage, ON_TRENDING } from "./helpers/browser.js";
import { openStubbedHome, pointerEvent, type StubbedHome } from "./helpers/single-column-page.js";
import { installClock, type PageClock } from "./helpers/page-clock.js";
import { detail, type Detail } from "./helpers/mounted-card.js";
import { upsertRelation } from "../src/polls/userPolls.js";
import { castVote } from "../src/votes/votePath.js";
import type { Poll } from "../src/polls/store.js";

interface DeckCard {
  pid: string;
  element: HTMLElement;
}

interface VotingDeck {
  wouldHold(controller: object, afterPid: string | null): boolean;
  open(options: object): boolean;
  close(): void;
  hide(): void;
  resume(): void;
  isOpen(): boolean;
  isShown(): boolean;
  card(): DeckCard | null;
}

describe("the deck by itself", () => {
  let home: StubbedHome | null = null;

  afterEach(() => {
    home?.close();
    home = null;
  });

  /** Five polls in the tab's order: p1 open, p2 voted, p3 closed, p4 open, p5 open and multiple-choice. */
  function fivePolls(): Array<[string, Detail]> {
    return [
      ["p1", detail(3, { title: "One" })],
      ["p2", detail(3, { title: "Two", myChoiceIds: ["c1"] })],
      ["p3", detail(3, { title: "Three", pollState: "CLOSED" })],
      ["p4", detail(12, { title: "Four" })],
      ["p5", detail(3, { title: "Five", choiceMode: "Multiple-Choice Poll" })]
    ];
  }

  async function setUp(entries: Array<[string, Detail]> = fivePolls()) {
    let clock!: PageClock;
    home = await openStubbedHome({
      scripts: ["sharePoll.js", "discardDialog.js", "pollCard.js", "votingDeck.js"],
      phone: false,
      beforeScripts: (window) => {
        clock = installClock(window);
      }
    });
    const page = home;
    const window = page.window as unknown as { VotingDeck: VotingDeck; VoteClient: object; DeltaClient: object };
    const details = new Map(entries);
    const state = { order: entries.map(([pid]) => pid), details };
    window.DeltaClient = { toPollDetail: (held: typeof state, pid: string) => held.details.get(pid) ?? null };
    const votes: Array<[string, string[]]> = [];
    const held: Array<() => void> = [];
    const hold = { on: false };
    const send = async (pid: string, ids: string[]) => {
      votes.push([pid, ids]);
      if (hold.on) await new Promise<void>((resolve) => held.push(resolve));
      return { ok: true, outcome: { status: "recorded", nextRefreshMs: 0, myChoiceIds: ids } };
    };
    window.VoteClient = { QUEUED_NOTICE: "Your vote is queued.", canVote: () => true, submit: send, enqueue: send, pending: () => 0 };
    const gridEl = page.document.querySelector<HTMLElement>('.tab-panel[data-panel="trending"] .card-grid')!;
    const controller = { state, grid: { element: gridEl, cardOf: () => null } };
    const applied: string[] = [];
    const fullViews: string[] = [];
    let left = 0;
    let changes = 0;
    const deck = window.VotingDeck;
    const el = () => page.document.querySelector<HTMLElement>("#votingDeck");
    return {
      page,
      clock,
      deck,
      controller,
      gridEl,
      votes,
      applied,
      fullViews,
      el,
      hold,
      answer: async () => {
        held.shift()?.();
        await page.settle();
      },
      left: () => left,
      changes: () => changes,
      open: (afterPid: string | null) =>
        deck.open({
          controller,
          afterPid,
          grid: controller.grid,
          cardOpts: { isSignedIn: () => true, choiceBounds: { minChoices: 2, maxChoices: 50, choiceLabelMax: 35 } },
          onVoted: (pid: string, outcome: { myChoiceIds: string[] }) => {
            applied.push(pid);
            details.set(pid, { ...details.get(pid)!, myChoiceIds: outcome.myChoiceIds });
          },
          onChange: () => changes++,
          onFullView: (pid: string) => fullViews.push(pid),
          onLeave: () => left++
        }),
      title: () => el()!.querySelector(".deck-card .card-front .poll-title")?.textContent ?? null,
      cards: () => Array.from(el()!.querySelectorAll<HTMLElement>(".deck-card > .card-viewport")),
      bars: () => Array.from(el()!.querySelectorAll<HTMLElement>(".deck-card .results-list > .result-row")),
      skip: () => el()!.querySelector<HTMLButtonElement>(".deck-skip")!,
      fullView: () => el()!.querySelector<HTMLButtonElement>(".deck-full-view")!,
      end: () => el()!.querySelector<HTMLElement>(".deck-end")!,
      snackbarActions: () => Array.from(page.document.querySelectorAll<HTMLButtonElement>(".m3-snackbar.is-shown .m3-snackbar-action")),
      click: async (element: HTMLElement) => {
        element.click();
        await page.settle();
      }
    };
  }

  it("would hold the open, unvoted polls other than the one named, and none when there is no other", async () => {
    const view = await setUp();
    expect(view.deck.wouldHold(view.controller, "p1")).toBe(true);
    expect(view.deck.wouldHold(view.controller, null)).toBe(true);
    view.page.close();
    home = null;

    const alone = await setUp([
      ["p1", detail(3, { title: "One" })],
      ["p2", detail(3, { title: "Two", myChoiceIds: ["c1"] })],
      ["p3", detail(3, { title: "Three", pollState: "CLOSED" })],
      ["p6", detail(3, { title: "Six", canVote: false, voteBlockedReason: "Voting is limited to invitees." })],
      ["p7", detail(3, { title: "Seven", pollState: "INITIALIZED" })]
    ]);
    expect(alone.deck.wouldHold(alone.controller, "p1")).toBe(false);
    expect(alone.deck.wouldHold(alone.controller, null)).toBe(true);
    expect(alone.open("p1")).toBe(false);
    expect(alone.el()).toBeNull();
    expect(alone.gridEl.hidden).toBe(false);
  });

  it("takes the grid's place with one card, starting after the poll named and wrapping round", async () => {
    const view = await setUp();
    expect(view.open("p4")).toBe(true);
    expect(view.deck.isOpen()).toBe(true);
    expect(view.gridEl.hidden).toBe(true);
    expect(view.gridEl.nextElementSibling).toBe(view.el());
    expect(view.cards()).toHaveLength(1);
    // After p4 comes p5; wrapping round, p1; the voted p2 and the closed p3 are left out, and p4 itself.
    expect(view.title()).toBe("Five");
    await view.click(view.skip());
    expect(view.title()).toBe("One");
    expect(view.cards()).toHaveLength(1);
    await view.click(view.skip());
    expect(view.cards()).toHaveLength(0);
    expect(view.end().hidden).toBe(false);
  });

  it("shows an ordinary card with every choice and the Voting Instructions button, and no Share, Follow, Live Results or Show all", async () => {
    const view = await setUp();
    view.open("p3");
    expect(view.title()).toBe("Four");
    const card = view.cards()[0]!;
    expect(card.classList.contains("is-deck")).toBe(true);
    expect(view.bars()).toHaveLength(12);
    expect(card.querySelector(".more-row")).toBeNull();
    expect(card.querySelector(".card-front .instruction-help-btn")).not.toBeNull();
    for (const selector of [".share-btn", ".bookmark-btn", ".live-link"]) {
      const shown = Array.from(card.querySelectorAll<HTMLElement>(".card-front " + selector)).filter((button) => !button.hidden);
      expect(shown, selector).toEqual([]);
    }
  });

  it("moves on 3000 ms after a vote, and not before", async () => {
    const view = await setUp();
    view.open(null);
    expect(view.title()).toBe("One");
    expect(view.skip().textContent).toBe("Skip");
    await view.click(view.bars()[1]!);
    expect(view.votes).toEqual([["p1", ["c2"]]]);
    expect(view.applied).toEqual(["p1"]);
    expect(view.skip().textContent).toBe("Next");
    // The message of a vote cast in the deck offers Undo, never Keep voting.
    expect(view.snackbarActions().map((button) => button.textContent)).toEqual(["Undo"]);
    await view.clock.advance(2999);
    expect(view.title()).toBe("One");
    await view.clock.advance(1);
    expect(view.title()).toBe("Four");
    expect(view.skip().textContent).toBe("Skip");
  });

  it("starts the wait over on activity over the card, and not for a pointer that only rests", async () => {
    const view = await setUp();
    view.open(null);
    await view.click(view.bars()[0]!);
    await view.clock.advance(2000);
    view.cards()[0]!.dispatchEvent(pointerEvent(view.page.window, "pointermove"));
    await view.clock.advance(2999);
    expect(view.title()).toBe("One");
    await view.clock.advance(1);
    expect(view.title()).toBe("Four");

    // No event at all, as with a pointer left where it was: the next vote's wait is the plain 3000 ms.
    await view.click(view.bars()[0]!);
    await view.clock.advance(3000);
    expect(view.title()).toBe("Five");
  });

  for (const type of ["pointerdown", "touchstart", "keydown"]) {
    it(`starts the wait over on ${type}`, async () => {
      const view = await setUp();
      view.open(null);
      await view.click(view.bars()[0]!);
      await view.clock.advance(2500);
      view.cards()[0]!.dispatchEvent(new view.page.window.Event(type, { bubbles: true }));
      await view.clock.advance(2999);
      expect(view.title()).toBe("One");
      await view.clock.advance(1);
      expect(view.title()).toBe("Four");
    });
  }

  it("waits while the Voting Instructions are open, and starts over when they close", async () => {
    const view = await setUp();
    view.open(null);
    await view.click(view.bars()[0]!);
    const help = view.cards()[0]!.querySelector<HTMLElement>(".card-front .instruction-help-btn")!;
    await view.click(help);
    expect(view.cards()[0]!.querySelector(".voting-instruction-float:not([hidden])")).not.toBeNull();
    await view.clock.advance(10_000);
    expect(view.title()).toBe("One");
    await view.click(help);
    expect(view.cards()[0]!.querySelector(".voting-instruction-float:not([hidden])")).toBeNull();
    await view.clock.advance(2999);
    expect(view.title()).toBe("One");
    await view.clock.advance(1);
    expect(view.title()).toBe("Four");
  });

  it("stays on the poll after Undo, until the voter votes again or presses Skip", async () => {
    const view = await setUp();
    view.open(null);
    await view.click(view.bars()[0]!);
    const undo = view.snackbarActions().find((button) => button.textContent === "Undo")!;
    await view.click(undo);
    expect(view.votes).toEqual([["p1", ["c1"]], ["p1", []]]);
    await view.clock.advance(10_000);
    expect(view.title()).toBe("One");
    expect(view.skip().textContent).toBe("Skip");
    await view.click(view.bars()[2]!);
    await view.clock.advance(3000);
    expect(view.title()).toBe("Four");
  });

  it("does not move on when a tap removes the vote", async () => {
    const view = await setUp();
    view.open(null);
    await view.click(view.bars()[0]!);
    await view.clock.advance(1000);
    await view.click(view.bars().find((row) => row.classList.contains("is-mine"))!);
    expect(view.votes.at(-1)).toEqual(["p1", []]);
    await view.clock.advance(10_000);
    expect(view.title()).toBe("One");
  });

  it("moves on at once from Skip and from Next, casting no vote, and does not show a skipped poll again", async () => {
    const view = await setUp();
    view.open(null);
    await view.click(view.skip());
    expect(view.title()).toBe("Four");
    expect(view.votes).toEqual([]);
    await view.click(view.bars()[0]!);
    expect(view.skip().textContent).toBe("Next");
    await view.click(view.skip());
    expect(view.title()).toBe("Five");
    expect(view.votes).toEqual([["p4", ["c1"]]]);
    await view.click(view.skip());
    // The end: the skipped p1 is not offered again.
    expect(view.cards()).toHaveLength(0);
    await view.clock.advance(10_000);
    expect(view.cards()).toHaveLength(0);
  });

  it("applies a vote whose answer comes after the deck has moved on, without moving on again for it", async () => {
    const view = await setUp();
    view.open(null);
    view.hold.on = true;
    await view.click(view.bars()[0]!);
    await view.click(view.skip());
    expect(view.title()).toBe("Four");
    expect(view.applied).toEqual([]);
    await view.answer();
    expect(view.applied).toEqual(["p1"]);
    await view.clock.advance(10_000);
    expect(view.title()).toBe("Four");
    expect(view.skip().textContent).toBe("Skip");
  });

  it("ends with its one sentence and a Back button that asks to leave", async () => {
    const view = await setUp();
    view.open("p4");
    await view.click(view.skip());
    await view.click(view.skip());
    expect(view.end().hidden).toBe(false);
    expect(view.end().querySelector(".deck-end-text")!.textContent).toBe("No more polls to vote on here.");
    expect(view.el()!.querySelector<HTMLElement>(".deck-actions")!.hidden).toBe(true);
    const back = view.end().querySelector<HTMLButtonElement>(".deck-back")!;
    expect(back.textContent).toBe("Back");
    await view.click(back);
    expect(view.left()).toBe(1);
  });

  it("hands Full view its poll and, hidden for it, drops the wait; shown again it is on the same poll", async () => {
    const view = await setUp();
    view.open(null);
    await view.click(view.bars()[0]!);
    await view.click(view.fullView());
    expect(view.fullViews).toEqual(["p1"]);
    view.deck.hide();
    expect(view.deck.isOpen()).toBe(true);
    expect(view.deck.isShown()).toBe(false);
    expect(view.el()!.hidden).toBe(true);
    await view.clock.advance(10_000);
    view.deck.resume();
    expect(view.deck.isShown()).toBe(true);
    expect(view.el()!.hidden).toBe(false);
    expect(view.gridEl.hidden).toBe(true);
    expect(view.title()).toBe("One");
    expect(view.skip().textContent).toBe("Next");
    await view.clock.advance(10_000);
    expect(view.title()).toBe("One");
  });

  it("puts the grid back when closed, and tells the page each time its card changes", async () => {
    const view = await setUp();
    view.open(null);
    expect(view.changes()).toBe(1);
    await view.click(view.skip());
    expect(view.changes()).toBe(2);
    view.deck.close();
    expect(view.deck.isOpen()).toBe(false);
    expect(view.el()).toBeNull();
    expect(view.gridEl.hidden).toBe(false);
  });

  it("shows no count of polls left, no countdown and no streak", async () => {
    const view = await setUp();
    view.open(null);
    const outside = () => {
      const copy = view.el()!.cloneNode(true) as HTMLElement;
      copy.querySelector(".deck-card")!.remove();
      return copy.textContent!.replace(/\s+/g, " ").trim();
    };
    expect(outside()).toBe("Skip Full view No more polls to vote on here. Back");
    await view.click(view.bars()[0]!);
    expect(outside()).toBe("Next Full view No more polls to vote on here. Back");
    expect(view.el()!.textContent).not.toMatch(/\d+\s+(polls?|more|left|to go)|of\s+\d+|streak/i);
  });
});

describe("Keep voting on the home page", () => {
  let ctx: TestContext;
  let page: BrowserPage | null = null;
  let users = 0;

  beforeAll(async () => {
    ctx = await startTestContext({ ENV_MIN_VOTE_REFRESH_INTERVAL: "1", ENV_MIN_MANUAL_REFRESH_INTERVAL: "1" });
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
    const email = `deck${users++}@example.com`;
    const forged = await forgeSession(ctx, email);
    return { ...forged, email };
  }

  async function seed(viewer: { email: string }, title: string, overrides: Partial<Poll> = {}): Promise<Poll> {
    const poll = makePoll({
      _id: randomUUID(),
      title,
      pollVisibility: "Private Poll",
      pollSharingMode: "Anyone With The Link",
      voteMutability: "Dynamic-Vote Poll",
      choices: [
        { id: "c1", label: `${title} one`, position: 0 },
        { id: "c2", label: `${title} two`, position: 1 }
      ],
      ...overrides
    });
    await polls(ctx).insertOne(poll);
    await upsertRelation(ctx.db, viewer.email, poll._id, "linked");
    return poll;
  }

  async function voteFor(viewer: { email: string }, poll: Poll, choiceIds: string[]) {
    await castVote(ctx, { sessionId: `seed-${viewer.email}`, email: viewer.email, userName: "", ip: `10.9.0.${users}`, pid: poll._id, choiceIds });
    await ctx.consumer.runOnce();
    for (const key of await ctx.cache.scan("floor:*")) await ctx.cache.del(key);
  }

  /** Five polls shared with the viewer: two they voted in, one closed, and two they may still vote in. */
  async function seedFive(viewer: { email: string }) {
    const voted1 = await seed(viewer, "Voted one");
    const closed = await seed(viewer, "Closed", { pollState: "CLOSED" });
    const open1 = await seed(viewer, "Open one");
    const voted2 = await seed(viewer, "Voted two");
    const open2 = await seed(viewer, "Open two", { voteMutability: "Final-Vote Poll" });
    await voteFor(viewer, voted1, ["c1"]);
    await voteFor(viewer, voted2, ["c2"]);
    return { voted1, closed, open1, voted2, open2 };
  }

  async function openShared(cookie: string, query = ""): Promise<BrowserPage> {
    const opened = await openPage(ctx, "index.html", {
      cookie,
      url: query ? `http://localhost/?tab=shared-with-you${query}` : ON_TRENDING,
      beforeScripts: (window) => {
        Object.defineProperty(window, "scrollY", { value: 0, writable: true, configurable: true });
        window.scrollTo = (() => {}) as typeof window.scrollTo;
      }
    });
    if (!query) await opened.click('.tab[data-tab="shared-with-you"]');
    await opened.settle(50);
    return opened;
  }

  const panel = (p: BrowserPage) => p.document.querySelector('.tab-panel[data-panel="shared-with-you"]')!;
  const grid = (p: BrowserPage) => panel(p).querySelector<HTMLElement>(".card-grid")!;
  const deckEl = (p: BrowserPage) => p.document.querySelector<HTMLElement>("#votingDeck");
  const deckTitle = (p: BrowserPage) => deckEl(p)?.querySelector(".deck-card .card-front .poll-title")?.textContent ?? null;
  const maximizedView = (p: BrowserPage) => panel(p).querySelector<HTMLElement>(".maximized-card-grid");
  const historyState = (p: BrowserPage) => (p.window.history.state ?? {}) as { votingDeck?: boolean; maximizedPid?: string };
  const snackbarActions = (p: BrowserPage) => Array.from(p.document.querySelectorAll<HTMLButtonElement>(".m3-snackbar.is-shown .m3-snackbar-action"));
  const hints = (p: BrowserPage) => Array.from(p.document.querySelectorAll<HTMLElement>(".first-vote-hint"));
  const dialogAction = (p: BrowserPage, label: string) =>
    Array.from(p.document.querySelectorAll<HTMLButtonElement>(".modal .modal-action")).find((button) => button.textContent === label) ?? null;

  function gridCard(p: BrowserPage, title: string): HTMLElement {
    const card = Array.from(grid(p).querySelectorAll<HTMLElement>(".card-viewport")).find((viewport) => viewport.querySelector(".card-front .poll-title")!.textContent === title);
    if (!card) throw new Error(`No card titled ${title}`);
    return card;
  }

  const bars = (card: Element) => Array.from(card.querySelectorAll<HTMLElement>(".results-list > .result-row"));

  async function press(p: BrowserPage, element: HTMLElement | null | undefined) {
    if (!element) throw new Error("Nothing to press");
    element.click();
    await p.settle(30);
  }

  async function back(p: BrowserPage) {
    p.window.history.back();
    await p.settle(60);
  }

  /** Votes on "Open one" from its grid card and presses the message's Keep voting. */
  async function voteThenKeepVoting(p: BrowserPage) {
    await press(p, bars(gridCard(p, "Open one"))[0]);
    const keep = snackbarActions(p).find((button) => button.textContent === "Keep voting");
    await press(p, keep);
  }

  it("offers Keep voting in a vote's message, and opens the deck on the tab's next poll as one step of history", async () => {
    const viewer = await person();
    await seedFive(viewer);
    page = await openShared(viewer.cookie);
    const steps = page.window.history.length;
    await press(page, bars(gridCard(page, "Open one"))[0]);
    expect(snackbarActions(page).map((button) => button.textContent)).toEqual(["Undo", "Keep voting"]);
    await press(page, snackbarActions(page)[1]);

    expect(deckEl(page)).not.toBeNull();
    expect(grid(page).hidden).toBe(true);
    expect(deckEl(page)!.querySelectorAll(".card-viewport")).toHaveLength(1);
    // Only "Open two" is left to vote in: the voted and the closed polls are not offered.
    expect(deckTitle(page)).toBe("Open two");
    expect(historyState(page).votingDeck).toBe(true);
    expect(page.window.history.length).toBe(steps + 1);
    expect(page.window.location.search).toBe("?tab=shared-with-you");
    // The tab bar stays in use.
    expect(page.document.querySelector<HTMLElement>(".tab-bar")!.hidden).toBe(false);
  });

  it("offers no Keep voting when no other poll could be voted in", async () => {
    const viewer = await person();
    await seed(viewer, "Closed", { pollState: "CLOSED" });
    await seed(viewer, "Open one");
    page = await openShared(viewer.cookie);
    await press(page, bars(gridCard(page, "Open one"))[1]);
    expect(snackbarActions(page).map((button) => button.textContent)).toEqual(["Undo"]);
    await press(page, gridCard(page, "Open one").querySelector<HTMLElement>(".card-front .maximize-btn"));
    expect(maximizedView(page)!.querySelector<HTMLElement>(".maximized-keep-voting")!.hidden).toBe(true);
  });

  it("closes on the browser's Back, showing the grid with the votes cast in the deck", async () => {
    const viewer = await person();
    const { open2 } = await seedFive(viewer);
    page = await openShared(viewer.cookie);
    await voteThenKeepVoting(page);
    // "Open two" is a Final-Vote poll: its bar opens the ballot on the deck's card, and Cast records the vote.
    const deckCard = deckEl(page)!.querySelector<HTMLElement>(".card-viewport")!;
    await press(page, bars(deckCard)[1]);
    await press(page, deckCard.querySelector<HTMLElement>(".submit-vote-btn"));
    expect(page.requests.filter((r) => r.method === "POST" && r.url === `/api/polls/${open2._id}/vote`)).toHaveLength(1);

    await back(page);
    expect(deckEl(page)).toBeNull();
    expect(grid(page).hidden).toBe(false);
    expect(historyState(page).votingDeck).toBeUndefined();
    const mine = Array.from(gridCard(page, "Open two").querySelectorAll(".results-list > .result-row.is-mine > .result-label")).map((label) => label.textContent);
    expect(mine).toEqual(["Open two two"]);
  });

  it("closes on Escape", async () => {
    const viewer = await person();
    await seedFive(viewer);
    page = await openShared(viewer.cookie);
    await voteThenKeepVoting(page);
    page.document.body.dispatchEvent(new page.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await page.settle(60);
    expect(deckEl(page)).toBeNull();
    expect(grid(page).hidden).toBe(false);
    expect(historyState(page).votingDeck).toBeUndefined();
  });

  it("asks before leaving a ballot with an uncast selection, staying until the voter answers", async () => {
    const viewer = await person();
    await seedFive(viewer);
    page = await openShared(viewer.cookie);
    await voteThenKeepVoting(page);
    const deckCard = deckEl(page)!.querySelector<HTMLElement>(".card-viewport")!;
    await press(page, bars(deckCard)[0]);
    expect(deckCard.querySelectorAll(".voting-list > .vote-row.is-selected")).toHaveLength(1);

    await back(page);
    expect(page.document.querySelector(".modal[role=alertdialog]")).not.toBeNull();
    expect(deckEl(page)).not.toBeNull();
    await press(page, dialogAction(page, "Discard vote"));
    await page.settle(60);
    expect(deckEl(page)).toBeNull();
    expect(grid(page).hidden).toBe(false);
    expect(page.requests.filter((r) => r.method === "POST" && /\/vote$/.test(r.url))).toHaveLength(1);
  });

  it("opens Full view on the deck's poll and comes back to the deck on the same poll", async () => {
    const viewer = await person();
    const { open2 } = await seedFive(viewer);
    page = await openShared(viewer.cookie);
    await voteThenKeepVoting(page);
    await press(page, deckEl(page)!.querySelector<HTMLElement>(".deck-full-view"));

    expect(deckEl(page)!.hidden).toBe(true);
    expect(maximizedView(page)!.hidden).toBe(false);
    expect(maximizedView(page)!.querySelector(".card-front .poll-title")!.textContent).toBe("Open two");
    expect(historyState(page)).toMatchObject({ votingDeck: true, maximizedPid: open2._id });
    // The deck is open behind it, so this view offers no Keep voting.
    expect(maximizedView(page)!.querySelector<HTMLElement>(".maximized-keep-voting")!.hidden).toBe(true);

    await back(page);
    expect(maximizedView(page)!.hidden).toBe(true);
    expect(deckEl(page)!.hidden).toBe(false);
    expect(grid(page).hidden).toBe(true);
    expect(deckTitle(page)).toBe("Open two");
    expect(historyState(page).votingDeck).toBe(true);
    expect(historyState(page).maximizedPid).toBeUndefined();

    await back(page);
    expect(deckEl(page)).toBeNull();
    expect(grid(page).hidden).toBe(false);
  });

  it("shows Keep voting in the maximized view by the same rule, and opens the deck from it in that view's place", async () => {
    const viewer = await person();
    await seedFive(viewer);
    page = await openShared(viewer.cookie);
    await press(page, gridCard(page, "Voted one").querySelector<HTMLElement>(".card-front .maximize-btn"));
    const steps = page.window.history.length;
    const keep = maximizedView(page)!.querySelector<HTMLButtonElement>(".maximized-keep-voting")!;
    expect(keep.hidden).toBe(false);
    expect(keep.textContent).toBe("Keep voting");
    await press(page, keep);

    expect(maximizedView(page)!.hidden).toBe(true);
    expect(deckEl(page)).not.toBeNull();
    expect(grid(page).hidden).toBe(true);
    expect(["Open one", "Open two"]).toContain(deckTitle(page));
    // The deck takes the maximized view's step: Back leads to the grid.
    expect(page.window.history.length).toBe(steps);
    expect(historyState(page)).toMatchObject({ votingDeck: true });
    expect(historyState(page).maximizedPid).toBeUndefined();
    await back(page);
    expect(deckEl(page)).toBeNull();
    expect(maximizedView(page)!.hidden).toBe(true);
    expect(grid(page).hidden).toBe(false);
  });

  it("closes from a press on the tab it is open on", async () => {
    const viewer = await person();
    await seedFive(viewer);
    page = await openShared(viewer.cookie);
    await voteThenKeepVoting(page);
    await page.click('.tab[data-tab="shared-with-you"]');
    await page.settle(60);
    expect(deckEl(page)).toBeNull();
    expect(grid(page).hidden).toBe(false);
    expect(historyState(page).votingDeck).toBeUndefined();
  });

  it("leaves the deck when another tab is chosen", async () => {
    const viewer = await person();
    await seedFive(viewer);
    page = await openShared(viewer.cookie);
    await voteThenKeepVoting(page);
    await page.click('.tab[data-tab="your-votes"]');
    await page.settle(60);
    expect(deckEl(page)).toBeNull();
    expect(grid(page).hidden).toBe(false);
    expect(historyState(page).votingDeck).toBeUndefined();
    expect(page.window.location.search).toBe("?tab=your-votes");
  });

  it("takes the polls of the tab a linked poll's view sits over", async () => {
    const viewer = await person();
    await seedFive(viewer);
    // A poll the viewer follows a link to: it is not in the tab's list, and is shown maximized over that tab.
    const linked = makePoll({
      _id: randomUUID(),
      title: "Linked",
      pollVisibility: "Private Poll",
      pollSharingMode: "Anyone With The Link",
      voteMutability: "Dynamic-Vote Poll"
    });
    await polls(ctx).insertOne(linked);
    page = await openShared(viewer.cookie, `&open=${linked._id}`);
    expect(maximizedView(page)!.hidden).toBe(false);
    expect(maximizedView(page)!.querySelector(".card-front .poll-title")!.textContent).toBe("Linked");
    const keep = maximizedView(page)!.querySelector<HTMLButtonElement>(".maximized-keep-voting")!;
    expect(keep.hidden).toBe(false);
    await press(page, keep);
    expect(deckEl(page)).not.toBeNull();
    const offered = [deckTitle(page)];
    await press(page, deckEl(page)!.querySelector<HTMLElement>(".deck-skip"));
    offered.push(deckTitle(page));
    expect(offered.sort()).toEqual(["Open one", "Open two"]);
  });

  it("moves the first-vote hint to the deck's card while the deck is open, and back when it closes without a vote", async () => {
    const viewer = await person();
    await seed(viewer, "Closed", { pollState: "CLOSED" });
    await seed(viewer, "Open one");
    await seed(viewer, "Open two");
    page = await openShared(viewer.cookie);
    expect(hints(page)).toHaveLength(1);
    const first = hints(page)[0]!.closest(".card-viewport")!;
    expect(grid(page).contains(first)).toBe(true);

    await press(page, gridCard(page, "Closed").querySelector<HTMLElement>(".card-front .maximize-btn"));
    // The closed poll shown maximized cannot be voted in, so no card carries the hint.
    expect(hints(page)).toHaveLength(0);
    await press(page, maximizedView(page)!.querySelector<HTMLElement>(".maximized-keep-voting"));
    expect(hints(page)).toHaveLength(1);
    expect(deckEl(page)!.contains(hints(page)[0]!)).toBe(true);
    await press(page, deckEl(page)!.querySelector<HTMLElement>(".deck-skip"));
    expect(hints(page)).toHaveLength(1);
    expect(deckEl(page)!.contains(hints(page)[0]!)).toBe(true);

    await back(page);
    expect(deckEl(page)).toBeNull();
    expect(hints(page)).toHaveLength(1);
    expect(hints(page)[0]!.closest(".card-viewport")).toBe(first);
  });
});

describe("Keep voting in the maximized view, outside the phone layout", () => {
  it("has a row of its own above the card, where the button keeps its own height", () => {
    const css = readFileSync("src/public/voting-deck-m3.css", "utf8");
    const wide = css.slice(css.indexOf("@media not all and (max-width:640px){"));
    const rule = wide.slice(wide.indexOf(".maximized-actions:has(> .maximized-keep-voting:not([hidden])){")).split("}")[0]!;
    expect(rule).toContain("display:flex;");
    expect(rule).toContain("flex:0 0 100%;");
    expect(rule).toContain("align-items:center;");
    expect(rule).toContain("justify-content:flex-end;");
  });
});

describe("the deck's parts that are hidden", () => {
  it("stay hidden: the rule that hides them outranks the rules that lay them out", () => {
    const css = readFileSync("src/public/voting-deck-m3.css", "utf8");
    expect(css).toContain(".voting-deck > :is(.deck-card, .deck-actions, .deck-end)[hidden]{ display:none; }");
    // A selector of two classes or fewer would lose to `.voting-deck .deck-end{ display:flex }` further down the sheet.
    expect(css).not.toContain(".voting-deck > [hidden]{");
  });
});

describe("the deck's Skip and Full view", () => {
  it("come before the card, in the page and so in the tab order, where a long card cannot push them out of view", () => {
    const html = readFileSync("src/public/index.html", "utf8");
    const template = html.slice(html.indexOf('<template id="votingDeckTemplate">'));
    const deck = template.slice(0, template.indexOf("</template>"));
    const at = (text: string) => deck.indexOf(text);
    expect(at('class="deck-actions"')).toBeGreaterThan(-1);
    expect(at('class="deck-actions"')).toBeLessThan(at('class="deck-card"'));
    expect(at('class="deck-skip"')).toBeLessThan(at('class="deck-full-view"'));
    expect(at('class="deck-card"')).toBeLessThan(at('class="deck-end"'));
  });
});
