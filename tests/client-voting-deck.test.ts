/**
 * The voting deck: the polls of one tab the viewer may still vote in, as a stack of cards. A vote sends the
 * top card away a short while after it; a press on a card underneath passes the top one over. First the deck by
 * itself, on a clock the test moves; then on the home page, where "Keep voting" opens it over the tab shown.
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
  refresh(pid?: string): void;
  isOpen(): boolean;
  isShown(): boolean;
  card(): DeckCard | null;
  deckCardWidth(columnWidth: number, columns: number): number;
}

type ScrollCall = { top: number; behavior: string };

/*
  The deck's own settings, read from its script: a value retuned there needs no change here. The tests assume a stack
  of four cards or more.
*/
const deckScript = readFileSync("src/public/votingDeck.js", "utf8");
const setting = (name: string) => Number(new RegExp("const " + name + " = (\\d+);").exec(deckScript)![1]);
const ADVANCE = setting("ADVANCE_MS");
const SPIN = setting("SPIN_MS");
const FLIP = setting("FLIP_MS");
const FADE = setting("REDUCED_FADE_MS");
const INSET = setting("SINGLE_COLUMN_INSET_PX");
const GAP = setting("SCROLL_GAP_PX");
/** How many polls wait under the top card of a full stack. */
const UNDER = setting("STACK_SIZE") - 1;
/** The polls shown waiting, of those that wait in this order. */
const shownOf = <T>(waiting: T[]): T[] => waiting.slice(0, UNDER);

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

  /** Six polls the viewer may vote in, each with one tap; q4 has twelve choices. */
  function sixPolls(): Array<[string, Detail]> {
    return [
      ["q1", detail(3, { title: "One" })],
      ["q2", detail(3, { title: "Two" })],
      ["q3", detail(3, { title: "Three" })],
      ["q4", detail(12, { title: "Four" })],
      ["q5", detail(3, { title: "Five" })],
      ["q6", detail(3, { title: "Six" })]
    ];
  }

  /** That many polls the viewer may vote in, q1 "Poll 1" onwards. */
  function pollsInARow(count: number): Array<[string, Detail]> {
    return Array.from({ length: count }, (_, at) => ["q" + (at + 1), detail(3, { title: "Poll " + (at + 1) })] as [string, Detail]);
  }

  async function setUp(entries: Array<[string, Detail]> = sixPolls(), options: { reducedMotion?: boolean } = {}) {
    let clock!: PageClock;
    const ruler = { width: 0, columns: 0 };
    const layout = { stackTop: 0, chrome: 0 };
    const resizes: Array<() => void> = [];
    const scrolls: ScrollCall[] = [];
    home = await openStubbedHome({
      scripts: ["sharePoll.js", "discardDialog.js", "pollCard.js", "votingDeck.js"],
      phone: false,
      reducedMotion: options.reducedMotion ?? false,
      beforeScripts: (window) => {
        clock = installClock(window);
        // jsdom lays nothing out: the ruler's column, the stack's place and the fixed header's height are given here.
        const rect = window.Element.prototype.getBoundingClientRect;
        window.Element.prototype.getBoundingClientRect = function (this: Element) {
          const box = rect.call(this);
          const plain = { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height };
          if (this.parentElement?.classList.contains("deck-ruler")) return { ...plain, width: ruler.width } as DOMRect;
          if (this.classList.contains("deck-stack")) return { ...plain, top: layout.stackTop } as DOMRect;
          return box;
        };
        const computed = window.getComputedStyle.bind(window);
        window.getComputedStyle = ((element: Element, pseudo?: string | null) => {
          const style = computed(element, pseudo);
          if (element.classList.contains("deck-ruler")) {
            return { gridTemplateColumns: Array.from({ length: ruler.columns }, () => ruler.width + "px").join(" "), getPropertyValue: () => "" };
          }
          if (element !== window.document.documentElement) return style;
          return new Proxy(style, {
            get(target, key) {
              if (key === "getPropertyValue") return (name: string) => (name === "--fixed-chrome-height" ? layout.chrome + "px" : target.getPropertyValue(name));
              const value = Reflect.get(target, key);
              return typeof value === "function" ? value.bind(target) : value;
            }
          });
        }) as typeof window.getComputedStyle;
        (window as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
          constructor(private readonly run: () => void) {}
          observe() {
            resizes.push(this.run);
          }
          disconnect() {
            const at = resizes.indexOf(this.run);
            if (at !== -1) resizes.splice(at, 1);
          }
        };
        Object.defineProperty(window, "scrollY", { value: 0, writable: true, configurable: true });
        window.scrollTo = ((to: ScrollCall) => scrolls.push(to)) as unknown as typeof window.scrollTo;
      }
    });
    const page = home;
    const window = page.window as unknown as {
      VotingDeck: VotingDeck;
      VoteClient: object;
      DeltaClient: object;
      SharePoll: { snackbar(message: string, options?: { duration?: number }): void; dismiss(root: Element): void };
    };
    const details = new Map(entries);
    const state = { order: entries.map(([pid]) => pid), details };
    window.DeltaClient = { toPollDetail: (held: typeof state, pid: string) => held.details.get(pid) ?? null };
    const votes: Array<[string, string[]]> = [];
    const held: Array<() => void> = [];
    const hold = { on: false };
    const refuse = { on: false };
    const send = async (pid: string, ids: string[]) => {
      votes.push([pid, ids]);
      if (hold.on) await new Promise<void>((resolve) => held.push(resolve));
      if (refuse.on) return { ok: false, status: 409, error: "Voting has closed." };
      return { ok: true, outcome: { status: "recorded", nextRefreshMs: 0, myChoiceIds: ids } };
    };
    window.VoteClient = { QUEUED_NOTICE: "Your vote is queued.", canVote: () => true, submit: send, enqueue: send, pending: () => 0 };
    const messageDurations: Array<number | undefined> = [];
    const showMessage = window.SharePoll.snackbar;
    window.SharePoll.snackbar = (message, messageOptions) => {
      messageDurations.push(messageOptions?.duration);
      showMessage(message, messageOptions);
    };
    const dismissed: Element[] = [];
    const dismiss = window.SharePoll.dismiss;
    window.SharePoll.dismiss = (root) => {
      dismissed.push(root);
      dismiss(root);
    };
    const gridEl = page.document.querySelector<HTMLElement>('.tab-panel[data-panel="trending"] .card-grid')!;
    const controller = { state, grid: { element: gridEl, cardOf: () => null } };
    const applied: string[] = [];
    const fullViews: string[] = [];
    let left = 0;
    let changes = 0;
    const deck = window.VotingDeck;
    const el = () => page.document.querySelector<HTMLElement>("#votingDeck");
    const under = () => Array.from(el()!.querySelectorAll<HTMLButtonElement>(".deck-stack > button.deck-under"));
    return {
      page,
      clock,
      deck,
      controller,
      details,
      gridEl,
      votes,
      applied,
      fullViews,
      ruler,
      layout,
      scrolls,
      messageDurations,
      dismissed,
      el,
      hold,
      refuse,
      under,
      answer: async () => {
        held.shift()?.();
        await page.settle();
      },
      resize: () => resizes.slice().forEach((run) => run()),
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
      stack: () => el()!.querySelector<HTMLElement>(".deck-stack")!,
      holder: () => el()!.querySelector<HTMLElement>(".deck-stack > .deck-card")!,
      cards: () => Array.from(el()!.querySelectorAll<HTMLElement>(".deck-card > .card-viewport")),
      bars: () => Array.from(el()!.querySelectorAll<HTMLElement>(".deck-card .results-list > .result-row")),
      underPids: () => under().map((button) => button.dataset.pid),
      underOf: (pid: string) => under().find((button) => button.dataset.pid === pid)!,
      leaving: () => ["is-leaving-spin", "is-leaving-flip"].filter((name) => el()!.querySelector(".deck-card")!.classList.contains(name)),
      snackbarShown: () => page.document.querySelector(".m3-snackbar.is-shown") !== null,
      snackbarActions: () => Array.from(page.document.querySelectorAll<HTMLButtonElement>(".m3-snackbar.is-shown .m3-snackbar-action")),
      dialogAction: (label: string) =>
        Array.from(page.document.querySelectorAll<HTMLButtonElement>(".modal .modal-action")).find((button) => button.textContent === label) ?? null,
      click: async (element: HTMLElement | null | undefined) => {
        if (!element) throw new Error("Nothing to click");
        element.click();
        await page.settle();
      }
    };
  }

  it("would hold the open, unvoted polls other than the one named, and none when there is no other", async () => {
    const view = await setUp(fivePolls());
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

  // ---- The stack ----

  it("takes the grid's place with one card on the first poll and a button for each poll waiting behind it, as many as the stack shows", async () => {
    const view = await setUp();
    expect(view.open(null)).toBe(true);
    expect(view.deck.isOpen()).toBe(true);
    expect(view.gridEl.hidden).toBe(true);
    expect(view.gridEl.nextElementSibling).toBe(view.el());
    expect(view.el()!.querySelectorAll(".deck-stack > .deck-card")).toHaveLength(1);
    expect(view.cards()).toHaveLength(1);
    expect(view.title()).toBe("One");
    expect(view.deck.card()!.pid).toBe("q1");

    expect(view.underPids()).toEqual(shownOf(["q2", "q3", "q4", "q5", "q6"]));
    for (const [button, title] of view.under().map((b, i) => [b, ["Two", "Three", "Four", "Five", "Six"][i]!] as const)) {
      expect(button.type).toBe("button");
      expect(button.getAttribute("aria-label")).toBe("Skip to: " + title);
      const titles = button.querySelectorAll(".deck-under-title");
      expect(titles).toHaveLength(1);
      expect(titles[0]!.textContent).toBe(title);
      expect(button.textContent).toBe(title);
    }
    expect(view.stack().style.getPropertyValue("--deck-under-count")).toBe(String(view.under().length));
    for (const gone of [".deck-actions", ".deck-skip", ".deck-full-view", ".deck-end", ".deck-back"]) expect(view.el()!.querySelector(gone), gone).toBeNull();
  });

  it("shows as many buttons as polls wait, up to the stack's size, and none for the last poll", async () => {
    const two = await setUp(sixPolls().slice(0, 2));
    two.open(null);
    expect(two.underPids()).toEqual(["q2"]);
    expect(two.stack().style.getPropertyValue("--deck-under-count")).toBe("1");
    two.page.close();
    home = null;

    const one = await setUp(sixPolls().slice(0, 1));
    one.open(null);
    expect(one.title()).toBe("One");
    expect(one.underPids()).toEqual([]);
    expect(one.stack().style.getPropertyValue("--deck-under-count")).toBe("0");
  });

  it("starts after the poll named and wraps round, leaving out the polls that cannot be voted in", async () => {
    const view = await setUp(fivePolls());
    view.open("p4");
    // After p4 comes p5; wrapping round, p1; the voted p2 and the closed p3 are left out, and p4 itself.
    expect(view.title()).toBe("Five");
    expect(view.underPids()).toEqual(["p1"]);
  });

  it("shows the top poll as an ordinary card with every choice and no Show all", async () => {
    const view = await setUp();
    view.open("q3");
    expect(view.title()).toBe("Four");
    const card = view.cards()[0]!;
    expect(card.classList.contains("is-deck")).toBe(true);
    expect(view.bars()).toHaveLength(12);
    expect(card.querySelector(".more-row")).toBeNull();
  });

  it("has Show Poll Details, Share and Follow on the top card as a grid card has them, and no Live Results", async () => {
    const view = await setUp([
      ["q1", detail(3, { title: "One" })],
      ["q2", { ...detail(3, { title: "Two" }), mayWatch: false } as Detail]
    ]);
    view.open(null);
    const shown = (selector: string) => Array.from(view.cards()[0]!.querySelectorAll<HTMLElement>(".card-front " + selector)).filter((button) => !button.hidden);
    const details = shown(".maximize-btn");
    expect(details).toHaveLength(1);
    expect(details[0]!.getAttribute("aria-label")).toBe("Show Poll Details");
    expect(details[0]!.querySelector(".maximize-icon")!.hasAttribute("hidden")).toBe(false);
    expect(details[0]!.querySelector(".minimize-icon")!.hasAttribute("hidden")).toBe(true);
    expect(shown(".share-btn")).toHaveLength(1);
    expect(shown(".bookmark-btn")).toHaveLength(1);
    expect(shown(".live-link")).toEqual([]);

    // A poll the viewer may not follow has no Follow button on a grid card, and none here.
    await view.click(view.underOf("q2"));
    await view.clock.advance(FLIP);
    expect(view.title()).toBe("Two");
    expect(shown(".bookmark-btn")).toEqual([]);
    expect(shown(".share-btn")).toHaveLength(1);
  });

  // ---- After a vote ----

  it("shows the vote's message for the Advance time, then spins the card away for the Spin time and deals the next", async () => {
    const view = await setUp();
    view.open(null);
    await view.click(view.bars()[1]!);
    expect(view.votes).toEqual([["q1", ["c2"]]]);
    expect(view.applied).toEqual(["q1"]);
    expect(view.messageDurations).toEqual([ADVANCE]);
    // The message of a vote cast in the deck offers Undo, never Keep voting.
    expect(view.snackbarActions().map((button) => button.textContent)).toEqual(["Undo"]);

    await view.clock.advance(ADVANCE - 1);
    expect(view.leaving()).toEqual([]);
    expect(view.stack().hasAttribute("inert")).toBe(false);
    await view.clock.advance(1);
    expect(view.leaving()).toEqual(["is-leaving-spin"]);
    expect(view.stack().hasAttribute("inert")).toBe(true);
    expect(view.title()).toBe("One");

    await view.clock.advance(SPIN - 1);
    expect(view.title()).toBe("One");
    await view.clock.advance(1);
    // The first button's poll is the card now, and the next poll waiting has joined at the back.
    expect(view.title()).toBe("Two");
    expect(view.deck.card()!.pid).toBe("q2");
    expect(view.underPids()).toEqual(shownOf(["q3", "q4", "q5", "q6"]));
    expect(view.leaving()).toEqual([]);
    expect(view.stack().hasAttribute("inert")).toBe(false);
    expect(view.cards()).toHaveLength(1);
  });

  it("starts the wait over on activity over the card, and not for a pointer that only rests", async () => {
    const view = await setUp();
    view.open(null);
    await view.click(view.bars()[0]!);
    await view.clock.advance(ADVANCE / 2);
    view.cards()[0]!.dispatchEvent(pointerEvent(view.page.window, "pointermove"));
    await view.clock.advance(ADVANCE - 1);
    expect(view.leaving()).toEqual([]);
    await view.clock.advance(1);
    expect(view.leaving()).toEqual(["is-leaving-spin"]);
    await view.clock.advance(SPIN);
    expect(view.title()).toBe("Two");

    // No event at all, as with a pointer left where it was: the next vote's wait is the plain Advance time.
    await view.click(view.bars()[0]!);
    await view.clock.advance(ADVANCE);
    expect(view.leaving()).toEqual(["is-leaving-spin"]);
  });

  for (const type of ["pointerdown", "touchstart", "keydown"]) {
    it(`starts the wait over on ${type}`, async () => {
      const view = await setUp();
      view.open(null);
      await view.click(view.bars()[0]!);
      await view.clock.advance(ADVANCE / 2);
      view.cards()[0]!.dispatchEvent(new view.page.window.Event(type, { bubbles: true }));
      await view.clock.advance(ADVANCE - 1);
      expect(view.leaving()).toEqual([]);
      await view.clock.advance(1);
      expect(view.leaving()).toEqual(["is-leaving-spin"]);
    });
  }

  it("waits while a panel of the card is open, and starts over when it closes", async () => {
    const entries = sixPolls();
    entries[0] = ["q1", detail(3, { title: "One", notesPreviewHtml: "Bring a plate" })];
    const view = await setUp(entries);
    view.open(null);
    await view.click(view.bars()[0]!);
    await view.click(view.cards()[0]!.querySelector<HTMLElement>(".card-front .poll-notes-more"));
    const panel = view.cards()[0]!.querySelector<HTMLElement>(".voting-instruction-float:not([hidden])");
    expect(panel).not.toBeNull();
    await view.clock.advance(10_000);
    expect(view.leaving()).toEqual([]);
    await view.click(panel!.querySelector<HTMLElement>(".voting-instruction-float-close"));
    expect(view.cards()[0]!.querySelector(".voting-instruction-float:not([hidden])")).toBeNull();
    await view.clock.advance(ADVANCE - 1);
    expect(view.leaving()).toEqual([]);
    await view.clock.advance(1);
    expect(view.leaving()).toEqual(["is-leaving-spin"]);
  });

  it("waits while the share sheet opened from the top card is open, and starts over when it closes", async () => {
    const view = await setUp();
    let closeSheet!: () => void;
    Object.defineProperty(view.page.window.navigator, "share", { configurable: true, value: () => new Promise<void>((resolve) => (closeSheet = resolve)) });
    view.open(null);
    await view.click(view.bars()[0]!);
    await view.click(view.cards()[0]!.querySelector<HTMLElement>(".card-front .share-btn"));
    await view.clock.advance(10_000);
    expect(view.leaving()).toEqual([]);
    closeSheet();
    await view.page.settle();
    await view.clock.advance(ADVANCE - 1);
    expect(view.leaving()).toEqual([]);
    await view.clock.advance(1);
    expect(view.leaving()).toEqual(["is-leaving-spin"]);
  });

  it("stays on the poll after Undo, until the voter votes again", async () => {
    const view = await setUp();
    view.open(null);
    await view.click(view.bars()[0]!);
    await view.click(view.snackbarActions().find((button) => button.textContent === "Undo"));
    expect(view.votes).toEqual([["q1", ["c1"]], ["q1", []]]);
    await view.clock.advance(10_000);
    expect(view.title()).toBe("One");
    expect(view.leaving()).toEqual([]);
    await view.click(view.bars()[2]!);
    await view.clock.advance(ADVANCE);
    expect(view.leaving()).toEqual(["is-leaving-spin"]);
  });

  it("does not move on when a tap removes the vote", async () => {
    const view = await setUp();
    view.open(null);
    await view.click(view.bars()[0]!);
    await view.clock.advance(ADVANCE / 2);
    await view.click(view.bars().find((row) => row.classList.contains("is-mine"))!);
    expect(view.votes.at(-1)).toEqual(["q1", []]);
    await view.clock.advance(10_000);
    expect(view.title()).toBe("One");
    expect(view.leaving()).toEqual([]);
  });

  it("starts the wait over when the vote is changed", async () => {
    const view = await setUp();
    view.open(null);
    await view.click(view.bars()[0]!);
    await view.clock.advance(ADVANCE / 2);
    await view.click(view.bars().find((row) => !row.classList.contains("is-mine"))!);
    expect(view.votes).toHaveLength(2);
    expect(view.votes[1]![1]).toHaveLength(1);
    await view.clock.advance(ADVANCE - 1);
    expect(view.leaving()).toEqual([]);
    await view.clock.advance(1);
    expect(view.leaving()).toEqual(["is-leaving-spin"]);
  });

  it("starts nothing for a vote that is refused", async () => {
    const view = await setUp();
    view.open(null);
    view.refuse.on = true;
    await view.click(view.bars()[0]!);
    expect(view.votes).toHaveLength(1);
    expect(view.applied).toEqual([]);
    await view.clock.advance(10_000);
    expect(view.title()).toBe("One");
    expect(view.leaving()).toEqual([]);
  });

  it("applies a vote whose answer comes after its card has left, without moving the deck again for it", async () => {
    const view = await setUp();
    view.open(null);
    view.hold.on = true;
    await view.click(view.bars()[0]!);
    await view.click(view.underOf("q2"));
    await view.clock.advance(FLIP);
    expect(view.title()).toBe("Two");
    expect(view.applied).toEqual([]);
    await view.answer();
    expect(view.applied).toEqual(["q1"]);
    await view.clock.advance(10_000);
    expect(view.title()).toBe("Two");
    expect(view.leaving()).toEqual([]);
  });

  it("takes the vote's message away, with its Undo, when the card starts to leave", async () => {
    const view = await setUp();
    view.open(null);
    const first = view.cards()[0]!;
    await view.click(view.bars()[0]!);
    expect(view.snackbarShown()).toBe(true);
    await view.clock.advance(ADVANCE);
    expect(view.leaving()).toEqual(["is-leaving-spin"]);
    expect(view.dismissed).toEqual([first]);
    expect(view.snackbarShown()).toBe(false);
    await view.clock.advance(SPIN);

    // An early press on a strip, while the message still has time left: it goes at once.
    const second = view.cards()[0]!;
    await view.click(view.bars()[0]!);
    await view.clock.advance(ADVANCE / 2);
    expect(view.snackbarShown()).toBe(true);
    await view.click(view.underOf("q3"));
    expect(view.leaving()).toEqual(["is-leaving-spin"]);
    expect(view.dismissed).toContain(second);
    expect(view.snackbarShown()).toBe(false);
  });

  it("gives its durations to the stylesheet, which states no time of its own for them", async () => {
    const view = await setUp();
    view.open(null);
    const style = view.el()!.style;
    expect(style.getPropertyValue("--deck-spin-ms")).toBe(SPIN + "ms");
    expect(style.getPropertyValue("--deck-flip-ms")).toBe(FLIP + "ms");
    expect(style.getPropertyValue("--deck-fade-ms")).toBe(FADE + "ms");

    const css = readFileSync("src/public/voting-deck-m3.css", "utf8");
    const animations = css.match(/animation(?:-duration)?\s*:[^;}]*/g) ?? [];
    expect(animations.length).toBeGreaterThanOrEqual(3);
    for (const declaration of animations) {
      expect(declaration, declaration).toMatch(/var\(--deck-(spin|flip|fade|leave)-ms\)/);
      expect(declaration, declaration).not.toMatch(/\d(ms|s)\b/);
    }
    expect(css).not.toMatch(/transition\s*:/);
  });

  it("goes back to the tab when the last card has left, with no closing message", async () => {
    const view = await setUp(sixPolls().slice(0, 2));
    view.open("q1");
    expect(view.title()).toBe("Two");
    expect(view.underPids()).toEqual([]);
    await view.click(view.bars()[0]!);
    await view.clock.advance(ADVANCE);
    expect(view.left()).toBe(0);
    await view.clock.advance(SPIN);
    expect(view.left()).toBe(1);
    expect(view.cards()).toHaveLength(0);
    expect(view.el()!.querySelector(".deck-end, .deck-end-text, .deck-back")).toBeNull();
    await view.clock.advance(10_000);
    expect(view.left()).toBe(1);
  });

  it("drops a waiting poll that can no longer be voted in, and never replaces the top card on a refresh", async () => {
    const view = await setUp();
    view.open(null);
    const top = view.cards()[0]!;
    view.details.delete("q3");
    view.details.set("q4", { ...view.details.get("q4")!, pollState: "CLOSED" });
    view.deck.refresh();
    expect(view.underPids()).toEqual(shownOf(["q2", "q5", "q6"]));
    expect(view.stack().style.getPropertyValue("--deck-under-count")).toBe(String(view.under().length));
    expect(view.cards()[0]).toBe(top);

    // The top card's own poll closing leaves it where it is, showing its new state.
    view.details.set("q1", { ...view.details.get("q1")!, pollState: "CLOSED" });
    view.deck.refresh("q1");
    expect(view.cards()[0]).toBe(top);
    expect(view.title()).toBe("One");
    expect(view.underPids()).toEqual(shownOf(["q2", "q5", "q6"]));
  });

  // ---- Passing over ----

  it("flips the top card away on a press of a strip, bringing that poll to the top and discarding no other", async () => {
    const view = await setUp();
    view.open(null);
    await view.click(view.underOf("q3"));
    expect(view.leaving()).toEqual(["is-leaving-flip"]);
    expect(view.stack().hasAttribute("inert")).toBe(true);
    expect(view.votes).toEqual([]);
    await view.clock.advance(FLIP - 1);
    expect(view.title()).toBe("One");
    await view.clock.advance(1);
    expect(view.title()).toBe("Three");
    // Two, which was passed by, is still waiting, nearest; the next poll waiting has joined at the back.
    expect(view.underPids()).toEqual(shownOf(["q2", "q4", "q5", "q6"]));
    expect(view.leaving()).toEqual([]);
    expect(view.stack().hasAttribute("inert")).toBe(false);

    // The passed-over poll never returns: the queue runs out without it.
    const seen = [view.title()];
    while (view.under().length > 0) {
      await view.click(view.under()[0]!);
      await view.clock.advance(FLIP);
      seen.push(view.title());
    }
    expect(seen).toEqual(["Three", "Two", "Four", "Five", "Six"]);
  });

  for (const key of ["Enter", " "]) {
    it(`is a real button, so ${key === " " ? "Space" : key} presses it as a click does`, async () => {
      const view = await setUp();
      view.open(null);
      const button = view.underOf("q2");
      expect(button.tagName).toBe("BUTTON");
      expect(button.disabled).toBe(false);
      expect(button.tabIndex).toBe(0);
      // A browser turns Enter and Space on a focused button into its click; jsdom does not, so the click is sent here.
      button.focus();
      expect(view.page.document.activeElement).toBe(button);
      button.dispatchEvent(new view.page.window.KeyboardEvent("keydown", { key, bubbles: true }));
      await view.click(button);
      expect(view.leaving()).toEqual(["is-leaving-flip"]);
      await view.clock.advance(FLIP);
      expect(view.title()).toBe("Two");
    });
  }

  it("spins a voted card away at once when a strip is pressed during its wait, keeping the vote", async () => {
    const view = await setUp();
    view.open(null);
    await view.click(view.bars()[0]!);
    await view.clock.advance(ADVANCE / 2);
    await view.click(view.underOf("q4"));
    expect(view.leaving()).toEqual(["is-leaving-spin"]);
    await view.clock.advance(SPIN - 1);
    expect(view.title()).toBe("One");
    await view.clock.advance(1);
    expect(view.title()).toBe("Four");
    expect(view.underPids()).toEqual(shownOf(["q2", "q3", "q5", "q6"]));
    expect(view.votes).toEqual([["q1", ["c1"]]]);
    expect(view.applied).toEqual(["q1"]);
    expect(view.details.get("q1")!.myChoiceIds).toEqual(["c1"]);
    // The earlier vote's wait died with its card: the new card is not sent away by it.
    await view.clock.advance(10_000);
    expect(view.title()).toBe("Four");
  });

  it("asks before discarding choices not yet cast, and stays when the voter says so", async () => {
    const entries = sixPolls();
    entries[0] = ["q1", detail(3, { title: "One", choiceMode: "Multiple-Choice Poll" })];
    const view = await setUp(entries);
    view.open(null);
    await view.click(view.bars()[0]!);
    expect(view.cards()[0]!.querySelectorAll(".voting-list > .vote-row.is-selected")).toHaveLength(1);

    await view.click(view.underOf("q2"));
    expect(view.page.document.querySelector(".modal[role=alertdialog]")).not.toBeNull();
    expect(view.leaving()).toEqual([]);
    // Escape answers "stay".
    view.page.document.querySelector(".modal[role=alertdialog]")!.dispatchEvent(new view.page.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await view.page.settle();
    expect(view.page.document.querySelector(".modal[role=alertdialog]")).toBeNull();
    await view.clock.advance(5000);
    expect(view.title()).toBe("One");
    expect(view.underPids()).toEqual(shownOf(["q2", "q3", "q4", "q5", "q6"]));
    expect(view.cards()[0]!.querySelectorAll(".voting-list > .vote-row.is-selected")).toHaveLength(1);

    await view.click(view.underOf("q2"));
    await view.click(view.dialogAction("Discard vote"));
    expect(view.leaving()).toEqual(["is-leaving-flip"]);
    await view.clock.advance(FLIP);
    expect(view.title()).toBe("Two");
    expect(view.votes).toEqual([]);
  });

  it("takes no press while a card is leaving", async () => {
    const view = await setUp();
    view.open(null);
    await view.click(view.underOf("q2"));
    await view.clock.advance(FLIP / 2);
    // `inert` keeps a real press away; a click that arrives anyway changes nothing.
    await view.click(view.underOf("q4"));
    await view.clock.advance(FLIP / 2);
    expect(view.title()).toBe("Two");
    expect(view.underPids()).toEqual(shownOf(["q3", "q4", "q5", "q6"]));
    await view.clock.advance(5000);
    expect(view.title()).toBe("Two");
  });

  // ---- The poll taking the top ----

  const incoming = (view: { stack: () => HTMLElement }) => view.stack().querySelector<HTMLElement>(":scope > .deck-incoming");
  const from = (el: HTMLElement) => [el.style.getPropertyValue("--deck-from-x"), el.style.getPropertyValue("--deck-from-rows")];

  it("mounts the poll taking the top when the top card starts to leave, and keeps that card as the new top", async () => {
    // One poll more than the stack shows, so the stack is as full after the press as before it and a new poll joins.
    const view = await setUp(pollsInARow(UNDER + 2));
    const step = Math.min(16, 48 / UNDER);
    const waitingAfter = ["q2", ...Array.from({ length: UNDER - 1 }, (_, at) => "q" + (at + 4))];
    const joining = "q" + (UNDER + 2);
    view.open(null);
    expect(incoming(view)).toBeNull();
    await view.click(view.underOf("q3"));

    const coming = incoming(view)!;
    expect(coming.querySelector(".card-front .poll-title")!.textContent).toBe("Poll 3");
    expect(view.stack().classList.contains("is-leaving")).toBe(true);
    expect(view.el()!.style.getPropertyValue("--deck-leave-ms")).toBe(FLIP + "ms");
    // The leaving card is still the deck's card, in the place it had above the waiting polls.
    expect(view.title()).toBe("Poll 1");
    expect(view.cards()).toHaveLength(1);
    expect(view.holder().style.getPropertyValue("--deck-leave-rows")).toBe(String(UNDER));
    expect(view.holder().style.getPropertyValue("--deck-leave-x")).toBe("0px");
    // The third poll starts from its strip, two places back; the strips already show the stack to come.
    expect(from(coming)).toEqual([2 * step + "px", "-2"]);
    expect(view.underPids()).toEqual(waitingAfter);
    expect(from(view.underOf("q2"))).toEqual(["0px", "0"]);
    expect(from(view.underOf("q4"))).toEqual([step + "px", "-1"]);
    expect(view.underOf("q4").classList.contains("is-stepping")).toBe(true);
    expect(view.underOf(joining).classList.contains("is-arriving")).toBe(true);
    expect(view.underOf(joining).classList.contains("is-stepping")).toBe(false);

    const viewport = coming.querySelector(".card-viewport");
    await view.clock.advance(FLIP);
    expect(incoming(view)).toBeNull();
    expect(view.el()!.querySelectorAll(".deck-stack > .deck-card")).toHaveLength(1);
    expect(view.cards()).toHaveLength(1);
    expect(view.cards()[0]).toBe(viewport);
    expect(view.holder()).toBe(coming);
    expect(view.title()).toBe("Poll 3");
    expect(view.stack().classList.contains("is-leaving")).toBe(false);
    expect(from(view.holder())).toEqual(["", ""]);
    expect(view.underPids()).toEqual(waitingAfter);
    expect(view.underOf("q4").classList.contains("is-stepping")).toBe(false);
    // The card that grew in is a working top card: a vote in it starts the advance.
    await view.click(view.bars()[0]!);
    await view.clock.advance(ADVANCE);
    expect(view.leaving()).toEqual(["is-leaving-spin"]);
    expect(view.el()!.style.getPropertyValue("--deck-leave-ms")).toBe(SPIN + "ms");
  });

  it("starts the last waiting poll from where its strip stood when the stack loses a place", async () => {
    const view = await setUp(sixPolls().slice(0, 2));
    view.open(null);
    expect(view.underPids()).toEqual(["q2"]);
    await view.click(view.underOf("q2"));
    // One waiting poll becomes none: the centred stack moves half a step, and the top card's place one strip up.
    expect(view.holder().style.getPropertyValue("--deck-leave-rows")).toBe("1");
    expect(view.holder().style.getPropertyValue("--deck-leave-x")).toBe("-8px");
    expect(from(incoming(view)!)).toEqual(["8px", "0"]);
    expect(view.underPids()).toEqual([]);
    await view.clock.advance(FLIP);
    expect(view.title()).toBe("Two");
    expect(view.left()).toBe(0);
  });

  it("drops the poll that is coming when the deck steps aside for the full view", async () => {
    const view = await setUp();
    view.open(null);
    await view.click(view.underOf("q2"));
    expect(incoming(view)).not.toBeNull();
    view.deck.hide();
    expect(incoming(view)).toBeNull();
    expect(view.stack().classList.contains("is-leaving")).toBe(false);
    view.deck.resume();
    expect(view.title()).toBe("One");
    expect(view.underPids()).toEqual(shownOf(["q2", "q3", "q4", "q5", "q6"]));
  });

  it("mounts no poll under the last card of the queue", async () => {
    const last = await setUp(sixPolls().slice(0, 1));
    last.open(null);
    await last.click(last.bars()[0]!);
    await last.clock.advance(ADVANCE);
    expect(last.leaving()).toEqual(["is-leaving-spin"]);
    expect(incoming(last)).toBeNull();
  });

  it("grows the poll taking the top and steps the strips in the time the top card takes to leave, in the stylesheet", () => {
    const css = readFileSync("src/public/voting-deck-m3.css", "utf8");
    const moving = css.slice(css.indexOf("@media (prefers-reduced-motion: no-preference){"), css.indexOf("@media (prefers-reduced-motion: reduce){"));
    expect(moving).toContain(".voting-deck .deck-incoming{ animation:deck-step var(--deck-leave-ms) ease-in-out both; }");
    expect(moving).toContain(".voting-deck .deck-incoming.is-growing{ overflow:hidden; border-radius:20px; animation-name:deck-step, deck-grow; }");
    expect(moving).toContain(".voting-deck .deck-under.is-stepping{ animation:deck-step var(--deck-leave-ms) ease-in-out both; }");
    expect(moving).toContain(".voting-deck .deck-under.is-arriving{ animation:deck-arrive var(--deck-leave-ms) ease-in both; }");
    expect(moving).toContain("from{ transform:translate(var(--deck-from-x, 0px), calc(var(--deck-from-rows, 0) * var(--deck-shift))); }");
    expect(moving).toContain("from{ height:var(--deck-from-height); }");
    expect(moving).toContain("to{ height:var(--deck-to-height); }");
    // The leaving card is out of the flow at the place it had, above the card that is coming.
    expect(css).toContain("top:calc(var(--deck-leave-rows, 0) * var(--deck-shift));");
    expect(css).toContain("left:var(--deck-leave-x, 0px);");
  });

  // ---- Size ----

  it("makes its cards as wide as a column of the grid, and narrower by the inset where the grid has one column", async () => {
    const view = await setUp();
    expect(view.deck.deckCardWidth(417, 3)).toBe(417);
    expect(view.deck.deckCardWidth(493, 2)).toBe(493);
    expect(view.deck.deckCardWidth(612, 1)).toBe(612 - INSET);

    Object.assign(view.ruler, { width: 352, columns: 1 });
    view.open(null);
    const ruler = view.el()!.querySelector<HTMLElement>(":scope > .deck-ruler")!;
    expect(ruler.classList.contains("card-grid")).toBe(true);
    expect(ruler.getAttribute("aria-hidden")).toBe("true");
    expect(ruler.children).toHaveLength(1);
    expect(ruler.firstElementChild!.childNodes).toHaveLength(0);
    expect(view.el()!.style.getPropertyValue("--deck-card-width")).toBe(352 - INSET + "px");

    Object.assign(view.ruler, { width: 417, columns: 3 });
    view.resize();
    expect(view.el()!.style.getPropertyValue("--deck-card-width")).toBe("417px");

    Object.assign(view.ruler, { width: 493, columns: 2 });
    view.deck.hide();
    view.deck.resume();
    expect(view.el()!.style.getPropertyValue("--deck-card-width")).toBe("493px");

    view.deck.close();
    Object.assign(view.ruler, { width: 600, columns: 1 });
    expect(() => view.resize()).not.toThrow();
  });

  it("lays the stack out from the card width, the 16 px step and one shift, in the stylesheet", () => {
    const css = readFileSync("src/public/voting-deck-m3.css", "utf8");
    const rule = (selector: string) => {
      const at = css.indexOf(selector + "{");
      expect(at, selector).toBeGreaterThan(-1);
      return css.slice(at, css.indexOf("}", at));
    };
    expect(rule(".voting-deck .deck-under")).toContain("height:min(400px, calc(100% - var(--deck-under-count) * var(--deck-shift)))");
    expect(rule(".voting-deck .deck-under")).toContain("width:var(--deck-card-width");
    expect(rule(".voting-deck .deck-card")).toContain("width:var(--deck-card-width");
    // Each strip's place comes from its slot, whatever the number of strips; no rule names a strip by its position.
    expect(css).toContain("left:calc(var(--deck-slot, 1) * var(--deck-step, 16px));");
    expect(css).toContain("top:calc((var(--deck-under-count) - var(--deck-slot, 1)) * var(--deck-shift));");
    expect(css).toContain("z-index:calc(20 - var(--deck-slot, 1));");
    expect(css).not.toContain("nth-of-type");
    // One strip: the head's 1px border and 12px top padding, and one line of the title less its last 4px.
    expect(rule(".voting-deck .deck-stack")).toContain("--deck-title-line:var(--md-sys-typescale-title-large-line-height);");
    expect(rule(".voting-deck .deck-stack")).toContain("--deck-shift:calc(13px + var(--deck-title-line) - 4px);");
    expect(rule(".voting-deck .deck-under-title")).toContain("line-height:var(--deck-title-line);");
    expect(rule(".voting-deck .deck-under")).toContain("padding:12px 20px 0;");
    expect(rule(".voting-deck .deck-stack")).toContain("padding-top:calc(var(--deck-under-count, 0) * var(--deck-shift));");
    expect(rule(".voting-deck .deck-stack")).toContain("padding-right:calc(var(--deck-under-count, 0) * var(--deck-step, 16px));");
    expect(css).not.toContain("417px");
  });

  it("gives each strip its slot, and a step that keeps the strips within three full steps", async () => {
    const view = await setUp();
    view.open(null);
    const count = view.under().length;
    expect(view.under().map((button) => button.style.getPropertyValue("--deck-slot"))).toEqual(view.under().map((_, at) => String(at + 1)));
    expect(view.stack().style.getPropertyValue("--deck-under-count")).toBe(String(count));
    expect(view.stack().style.getPropertyValue("--deck-step")).toBe(Math.min(16, 48 / count) + "px");
  });

  it("keeps a waiting poll's title at the top of its strip, not centred in the button's height", () => {
    const css = readFileSync("src/public/voting-deck-m3.css", "utf8");
    const at = css.indexOf(".voting-deck .deck-under{");
    const under = css.slice(at, css.indexOf("}", at));
    expect(under).toContain("display:flex;");
    expect(under).toContain("flex-direction:column;");
    expect(under).toContain("justify-content:flex-start;");
    expect(under).toContain("align-items:stretch;");
  });

  it("keeps the tab's hidden empty-state card out of sight under the deck", () => {
    const css = readFileSync("src/public/empty-tab-line-m3.css", "utf8");
    const hidden = css.indexOf(".tab-empty-card[hidden]{ display:none; }");
    expect(hidden).toBeGreaterThan(css.indexOf(".tab-empty-card:not(.is-plain){"));
  });

  // ---- The full view ----

  it("hands Show Poll Details its poll and, hidden for it, drops the wait; shown again it is on the same poll", async () => {
    const view = await setUp();
    view.open(null);
    await view.click(view.cards()[0]!.querySelector<HTMLElement>(".card-front .maximize-btn"));
    expect(view.fullViews).toEqual(["q1"]);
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
    expect(view.underPids()).toEqual(shownOf(["q2", "q3", "q4", "q5", "q6"]));
    // Not voted there: the card stays.
    await view.clock.advance(10_000);
    expect(view.title()).toBe("One");
    expect(view.leaving()).toEqual([]);
  });

  it("sends the card away the Advance time after the return when its poll was voted in the full view", async () => {
    const view = await setUp();
    view.open(null);
    view.deck.hide();
    view.details.set("q1", { ...view.details.get("q1")!, myChoiceIds: ["c2"] });
    view.deck.resume();
    expect(view.title()).toBe("One");
    await view.clock.advance(ADVANCE - 1);
    expect(view.leaving()).toEqual([]);
    await view.clock.advance(1);
    expect(view.leaving()).toEqual(["is-leaving-spin"]);
    await view.clock.advance(SPIN);
    expect(view.title()).toBe("Two");
  });

  it("does not strand a card voted just before the full view was opened", async () => {
    const view = await setUp();
    view.open(null);
    await view.click(view.bars()[0]!);
    await view.clock.advance(ADVANCE / 2);
    await view.click(view.cards()[0]!.querySelector<HTMLElement>(".card-front .maximize-btn"));
    view.deck.hide();
    await view.clock.advance(10_000);
    view.deck.resume();
    expect(view.title()).toBe("One");
    await view.clock.advance(ADVANCE);
    expect(view.leaving()).toEqual(["is-leaving-spin"]);
  });

  // ---- Keyboard, focus, motion, scroll ----

  it("keeps the page's order the stack's order: the card, then the strips from nearest to farthest", async () => {
    const view = await setUp();
    view.open(null);
    const order = Array.from(view.stack().children).map((child) => (child.classList.contains("deck-card") ? "card" : (child as HTMLElement).dataset.pid));
    expect(order).toEqual(["card", ...shownOf(["q2", "q3", "q4", "q5", "q6"])]);
    await view.click(view.underOf("q4"));
    await view.clock.advance(FLIP);
    const after = Array.from(view.stack().children).map((child) => (child.classList.contains("deck-card") ? "card" : (child as HTMLElement).dataset.pid));
    expect(after).toEqual(["card", ...shownOf(["q2", "q3", "q5", "q6"])]);
  });

  it("moves focus to the new top card when focus was in the deck or on nothing, and leaves it elsewhere", async () => {
    const view = await setUp();
    view.open(null);
    expect(view.page.document.activeElement).toBe(view.cards()[0]);

    view.underOf("q2").focus();
    await view.click(view.underOf("q2"));
    await view.clock.advance(FLIP);
    expect(view.title()).toBe("Two");
    expect(view.page.document.activeElement).toBe(view.cards()[0]);
    expect(view.cards()[0]!.getAttribute("tabindex")).toBe("-1");

    (view.page.document.activeElement as HTMLElement).blur();
    expect(view.page.document.activeElement).toBe(view.page.document.body);
    await view.click(view.under()[0]!);
    await view.clock.advance(FLIP);
    expect(view.page.document.activeElement).toBe(view.cards()[0]);

    const outside = view.page.document.createElement("button");
    view.page.document.body.prepend(outside);
    outside.focus();
    await view.click(view.under()[0]!);
    await view.clock.advance(FLIP);
    expect(view.title()).toBe("Four");
    expect(view.page.document.activeElement).toBe(outside);
  });

  it("fades for the reduced time where reduced motion is asked for, after the same Advance time", async () => {
    const view = await setUp(sixPolls(), { reducedMotion: true });
    view.open(null);
    await view.click(view.bars()[0]!);
    await view.clock.advance(ADVANCE - 1);
    expect(view.leaving()).toEqual([]);
    await view.clock.advance(1);
    expect(view.leaving()).toEqual(["is-leaving-spin"]);
    await view.clock.advance(FADE - 1);
    expect(view.title()).toBe("One");
    await view.clock.advance(1);
    expect(view.title()).toBe("Two");

    await view.click(view.underOf("q4"));
    expect(view.leaving()).toEqual(["is-leaving-flip"]);
    await view.clock.advance(FADE - 1);
    expect(view.title()).toBe("Two");
    await view.clock.advance(1);
    expect(view.title()).toBe("Four");
  });

  it("has a fade with no movement for reduced motion, and the spin and the flip only without it", () => {
    const css = readFileSync("src/public/voting-deck-m3.css", "utf8");
    const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce){"));
    expect(reduced).toContain(".voting-deck .deck-card:is(.is-leaving-spin, .is-leaving-flip){ animation:deck-fade var(--deck-fade-ms) linear both; }");
    expect(reduced).not.toMatch(/rotate|scale|translate/);
    const moving = css.slice(css.indexOf("@media (prefers-reduced-motion: no-preference){"), css.indexOf("@media (prefers-reduced-motion: reduce){"));
    expect(moving).toContain(".voting-deck .deck-card.is-leaving-spin{ animation:deck-spin var(--deck-spin-ms) ease-in both; }");
    expect(moving).toContain("animation:deck-flip var(--deck-flip-ms) ease-in both;");
    expect(moving).toContain("transform-origin:left center;");
    expect(moving).toMatch(/@keyframes deck-spin\{[^@]*rotate\(360deg\) scale\(0\)/);
    expect(moving).toMatch(/@keyframes deck-flip\{[^@]*rotateY\(-90deg\) scale\(0\)/);
  });

  it("scrolls the top of the stack under the header when a new card arrives out of view, and not otherwise", async () => {
    const view = await setUp();
    view.open(null);
    Object.assign(view.layout, { chrome: 120, stackTop: 300 });
    await view.click(view.under()[0]!);
    await view.clock.advance(FLIP);
    expect(view.scrolls).toEqual([]);

    // Scrolled down a tall card: the stack's top is above the header's lower edge. The stack stands in the first
    // screen of the page, so the page goes to its top and keeps its own space under the header.
    (view.page.window as unknown as { scrollY: number }).scrollY = 900;
    view.layout.stackTop = -768;
    await view.click(view.under()[0]!);
    await view.clock.advance(FLIP);
    expect(view.scrolls).toEqual([{ top: 0, behavior: "smooth" }]);

    // The same further down the page: the stack is put just under the header.
    view.scrolls.length = 0;
    (view.page.window as unknown as { scrollY: number }).scrollY = 2900;
    view.layout.stackTop = -400;
    await view.click(view.under()[0]!);
    await view.clock.advance(FLIP);
    expect(view.scrolls).toEqual([{ top: 2900 - 400 - 120 - GAP, behavior: "smooth" }]);

    // Below the viewport's bottom edge.
    view.scrolls.length = 0;
    (view.page.window as unknown as { scrollY: number }).scrollY = 0;
    view.layout.stackTop = view.page.window.innerHeight + 50;
    await view.click(view.under()[0]!);
    await view.clock.advance(FLIP);
    expect(view.scrolls).toEqual([{ top: view.page.window.innerHeight + 50 - 120 - GAP, behavior: "smooth" }]);
  });

  it("opens with the top of the stack under the header, at once, wherever the tab was scrolled to", async () => {
    const view = await setUp();
    // Scrolled far down the grid: the deck takes the grid's place, whose top is far above the viewport.
    Object.assign(view.layout, { chrome: 120, stackTop: -1767 });
    (view.page.window as unknown as { scrollY: number }).scrollY = 1899;
    view.open(null);
    expect(view.scrolls).toEqual([{ top: 0, behavior: "auto" }]);

    // Opened where the stack is already in view: nothing scrolls.
    view.deck.close();
    view.scrolls.length = 0;
    view.layout.stackTop = 140;
    view.open(null);
    expect(view.scrolls).toEqual([]);
  });

  it("scrolls at once, without animation, where reduced motion is asked for", async () => {
    const view = await setUp(sixPolls(), { reducedMotion: true });
    view.open(null);
    Object.assign(view.layout, { chrome: 100, stackTop: -50 });
    (view.page.window as unknown as { scrollY: number }).scrollY = 2500;
    await view.click(view.under()[0]!);
    await view.clock.advance(FADE);
    expect(view.scrolls).toEqual([{ top: 2500 - 50 - 100 - GAP, behavior: "auto" }]);
  });

  // ---- The page around it ----

  it("puts the grid back when closed, and tells the page each time its card changes", async () => {
    const view = await setUp();
    view.open(null);
    expect(view.changes()).toBe(1);
    await view.click(view.under()[0]!);
    await view.clock.advance(FLIP);
    expect(view.changes()).toBe(2);
    view.deck.close();
    expect(view.deck.isOpen()).toBe(false);
    expect(view.el()).toBeNull();
    expect(view.gridEl.hidden).toBe(false);
  });

  it("drops a card that is leaving when it is closed, moving nothing afterwards", async () => {
    const view = await setUp();
    view.open(null);
    await view.click(view.under()[0]!);
    view.deck.close();
    await view.clock.advance(5000);
    expect(view.deck.isOpen()).toBe(false);
    expect(view.left()).toBe(0);
  });

  it("shows no count of polls left, no countdown and no streak", async () => {
    const view = await setUp();
    view.open(null);
    const outside = () => {
      const copy = view.el()!.cloneNode(true) as HTMLElement;
      copy.querySelector(".deck-card")!.remove();
      copy.querySelectorAll(".deck-under").forEach((button) => button.remove());
      return copy.textContent!.replace(/\s+/g, " ").trim();
    };
    expect(outside()).toBe("");
    await view.click(view.bars()[0]!);
    expect(outside()).toBe("");
    expect(view.under().map((button) => button.textContent)).toEqual(shownOf(["Two", "Three", "Four", "Five", "Six"]));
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

  it("opens the full view from the top card's Show Poll Details and comes back to the deck on the same poll", async () => {
    const viewer = await person();
    const { open2 } = await seedFive(viewer);
    page = await openShared(viewer.cookie);
    await voteThenKeepVoting(page);
    await press(page, deckEl(page)!.querySelector<HTMLElement>(".deck-card .card-front .maximize-btn"));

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

  it("spins the card away after a vote cast in the full view, and returns to the tab when it was the last", async () => {
    const viewer = await person();
    const { open2 } = await seedFive(viewer);
    page = await openShared(viewer.cookie);
    await voteThenKeepVoting(page);
    expect(deckTitle(page)).toBe("Open two");
    expect(deckEl(page)!.querySelectorAll(".deck-under")).toHaveLength(0);
    await press(page, deckEl(page)!.querySelector<HTMLElement>(".deck-card .card-front .maximize-btn"));
    const full = maximizedView(page)!;
    await press(page, bars(full)[1]);
    await press(page, full.querySelector<HTMLElement>(".submit-vote-btn"));
    expect(page.requests.filter((r) => r.method === "POST" && r.url === `/api/polls/${open2._id}/vote`)).toHaveLength(1);

    await back(page);
    expect(deckEl(page)!.hidden).toBe(false);
    expect(deckTitle(page)).toBe("Open two");
    const holder = deckEl(page)!.querySelector<HTMLElement>(".deck-card")!;
    expect(holder.classList.contains("is-leaving-spin")).toBe(false);
    await page.settle(ADVANCE + 100);
    expect(holder.classList.contains("is-leaving-spin")).toBe(true);
    await page.settle(SPIN + 100);
    // The last card has left: the deck closed itself, and the grid shows the vote.
    expect(deckEl(page)).toBeNull();
    expect(grid(page).hidden).toBe(false);
    expect(historyState(page).votingDeck).toBeUndefined();
    const mine = Array.from(gridCard(page, "Open two").querySelectorAll(".results-list > .result-row.is-mine > .result-label")).map((label) => label.textContent);
    expect(mine).toEqual(["Open two two"]);
  }, 30_000);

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
    const offered = [deckTitle(page), ...Array.from(deckEl(page)!.querySelectorAll(".deck-under")).map((button) => button.textContent)];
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
    // Passing the top card over: the hint is on the card that takes its place, and on no strip.
    const before = deckTitle(page);
    await press(page, deckEl(page)!.querySelector<HTMLElement>(".deck-under"));
    await page.settle(1100);
    expect(deckTitle(page)).not.toBe(before);
    expect(hints(page)).toHaveLength(1);
    expect(deckEl(page)!.querySelector(".deck-card")!.contains(hints(page)[0]!)).toBe(true);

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
