/**
 * The poll card above the phone layout (contracts/ui.md W1 to W5), on a card mounted by hand:
 * `matchMedia("(max-width: 640px)")` does not match, the two bar areas are given a height
 * (jsdom lays nothing out), and no server is involved.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { openStubbedHome, type StubbedHome } from "./helpers/single-column-page.js";
// TWEAK42: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The instructions write "Choice" and "Choices".

interface Choice {
  id: string;
  label: string;
  position: number;
  pct: number;
  count: number;
}

interface Detail {
  title: string;
  subtitle: string;
  notesPreviewHtml: string;
  choiceMode: string;
  voteMutability: string;
  pollVisibility: string;
  pollState: string;
  totalVoted: number;
  myChoiceIds: string[];
  choices: Choice[];
  contentVersion: number;
  countsVersion: number;
}

interface Card {
  applyPoll(detail: Detail): void;
  render(): void;
  setMaximized(on: boolean, how?: { choices?: string }): void;
  showVoteFace(): void;
  element: HTMLElement;
}

interface Fitting {
  shown: Choice[];
  hiddenCount: number;
  hiddenShare: number;
}

interface PollCardApi {
  mount(el: Element, pid: string, opts: object): Card;
  fittingChoices(sorted: Choice[], ownIds: string[], places: number): Fitting;
  votingInstructionLines(poll: Detail, viewer: object, face: string, place?: string): string[];
  standingInstructionLines(poll: Detail, viewer: object): string[];
}

type MaximizeCall = [string, unknown?];

interface Heights {
  results: number;
  voting: number;
}

/** A bar area 259 px tall holds ten ballot rows at 25 px, 1 px apart. */
const TEN_BARS = 259;
/** TWEAK153: a results area 316 px tall holds ten bars at the bar tokens, 28 px, 4 px apart. */
const TEN_TOKEN_BARS = 10 * 28 + 9 * 4;

let home: StubbedHome | null = null;

afterEach(() => {
  home?.close();
  home = null;
});

/** `count` choices whose shares fall from the first to the last, so the poll's own order is the share order. */
function poll(count: number, overrides: Partial<Detail> = {}): Detail {
  return {
    title: `Poll of ${count}`,
    subtitle: "A subtitle",
    notesPreviewHtml: "",
    choiceMode: "Single-Choice Poll",
    voteMutability: "Final-Vote Poll",
    pollVisibility: "Public Poll",
    pollState: "OPEN",
    totalVoted: 100,
    myChoiceIds: [],
    choices: Array.from({ length: count }, (_, i) => ({ id: `c${i + 1}`, label: `Choice ${i + 1}`, position: i, pct: Math.max(0, 30 - 2 * i), count: Math.max(0, 30 - 2 * i) })),
    contentVersion: 1,
    countsVersion: 1,
    ...overrides
  };
}

const api = () => (home!.window as unknown as { PollCard: PollCardApi }).PollCard;

async function mount(detail: Detail, options: { heights?: Heights; signedIn?: boolean; observers?: Array<() => void>; touchOnly?: boolean } = {}) {
  const observers = options.observers;
  home = await openStubbedHome({
    scripts: ["discardDialog.js", "pollCard.js"],
    phone: false,
    phoneLayout: false,
    // Records each ResizeObserver's callback, so a test can fire it as a layout change would.
    beforeScripts: options.touchOnly
      ? (window) => {
          // A touch-only device: a coarse pointer and no fine one.
          const base = window.matchMedia.bind(window);
          window.matchMedia = ((query: string) => {
            if (query === "(pointer: coarse)") return { matches: true, media: query, addEventListener: () => {}, removeEventListener: () => {} };
            if (query === "(any-pointer: fine)") return { matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {} };
            return base(query);
          }) as typeof window.matchMedia;
        }
      : observers
      ? (window) => {
          (window as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
            constructor(callback: () => void) { observers.push(callback); }
            observe() {}
            unobserve() {}
            disconnect() {}
          };
        }
      : undefined
  });
  const maximizeCalls: MaximizeCall[] = [];
  const grid = home.document.querySelector('.tab-panel[data-panel="trending"] .card-grid')!;
  const card = api().mount(grid, "pid-1", {
    isSignedIn: () => options.signedIn ?? true,
    choiceBounds: { minChoices: 2, maxChoices: 50, choiceLabelMax: 35 },
    onMaximize: (pid: string, how?: unknown) => maximizeCalls.push(how === undefined ? [pid] : [pid, how])
  });
  const el = card.element;
  const heights = options.heights;
  if (heights) {
    // TWEAK168: a button in the card's foot (32px and its 4px) leaves the bar area 24px less than the 12px the foot
    // gives back when its first line is the button's.
    const resultsWrap = el.querySelector(".results-scroll-wrap")!;
    const foot = el.querySelector(".card-front .card-foot")!;
    Object.defineProperty(resultsWrap, "clientHeight", { configurable: true, get: () => heights.results - (foot.matches(".has-show-all, .has-add-own") ? 24 : 0) });
    Object.defineProperty(el.querySelector(".voting-scroll-wrap")!, "clientHeight", { configurable: true, get: () => heights.voting });
  }
  card.applyPoll(detail);
  return {
    card,
    el,
    maximizeCalls,
    resultRows: () => Array.from(el.querySelectorAll<HTMLElement>(".results-list > .result-row")),
    resultLabels: () => Array.from(el.querySelectorAll(".results-list > .result-row > .result-label")).map((label) => label.textContent),
    voteRows: () => Array.from(el.querySelectorAll<HTMLElement>(".voting-list > .vote-row")),
    moreRow: () => el.querySelector<HTMLButtonElement>(".card-front .card-foot .more-row"),
    showAllRow: () => el.querySelector<HTMLButtonElement>(".results-list .show-all-row"),
    isFlipped: () => el.querySelector(".card-flip")!.classList.contains("is-flipped"),
    click: async (selector: string) => {
      const target = el.querySelector<HTMLElement>(selector);
      if (!target) throw new Error(`Nothing matches ${selector}`);
      target.click();
      await home!.settle();
    }
  };
}

const fits: Heights = { results: TEN_TOKEN_BARS, voting: TEN_BARS };

describe("the wide-card test scaffold", () => {
  it("shows every bar of a twelve-choice poll when the wraps have no height", async () => {
    const view = await mount(poll(12));
    expect(view.resultRows()).toHaveLength(12);
    expect(view.moreRow()).toBeNull();
  });
});

describe("fittingChoices", () => {
  const sorted = poll(12).choices;
  const ids = (fitting: Fitting) => fitting.shown.map((choice) => choice.id);
  const fitting = async (ownIds: string[], places: number) => {
    home = await openStubbedHome({ scripts: ["discardDialog.js", "pollCard.js"], phone: false, phoneLayout: false });
    return api().fittingChoices(sorted, ownIds, places);
  };

  it("gives the leaders the places when the viewer has no choice", async () => {
    const result = await fitting([], 4);
    expect(ids(result)).toEqual(["c1", "c2", "c3", "c4"]);
    expect(result.hiddenCount).toBe(8);
    expect(result.hiddenShare).toBe(sorted.slice(4).reduce((sum, choice) => sum + choice.pct, 0));
  });

  it("gives the leaders the places when the viewer's choices are among them", async () => {
    expect(ids(await fitting(["c2", "c4"], 4))).toEqual(["c1", "c2", "c3", "c4"]);
  });

  it("gives the last place to an own choice outside the leaders, in share order", async () => {
    const result = await fitting(["c9"], 4);
    expect(ids(result)).toEqual(["c1", "c2", "c3", "c9"]);
    expect(result.hiddenCount).toBe(8);
  });

  it("shows only the own choices with the highest share when they outnumber the places", async () => {
    const result = await fitting(["c12", "c3", "c7", "c5", "c10"], 3);
    expect(ids(result)).toEqual(["c3", "c5", "c7"]);
    expect(result.hiddenCount).toBe(9);
  });

  it("shows none when there is no place", async () => {
    const result = await fitting(["c1"], 0);
    expect(result.shown).toEqual([]);
    expect(result.hiddenCount).toBe(12);
    expect(result.hiddenShare).toBe(sorted.reduce((sum, choice) => sum + choice.pct, 0));
  });
});

describe("the wide card", () => {
  it("shows every bar of a poll that fits, and no more-choices row", async () => {
    const view = await mount(poll(10), { heights: fits });
    expect(view.resultRows()).toHaveLength(10);
    expect(view.moreRow()).toBeNull();
    expect(view.el.querySelector(".card-front .card-foot")!.classList.contains("has-show-all")).toBe(false);
  });

  // TWEAK163: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details
  for (const count of [11, 37]) {
    it(`shows nine bars of a ${count}-choice poll, then Show all ${count} choices`, async () => {
      const view = await mount(poll(count), { heights: fits });
      expect(view.resultLabels()).toEqual(Array.from({ length: 9 }, (_, i) => `Choice ${i + 1}`));
      // TWEAK168: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details
      expect(view.el.querySelector(".card-front .card-foot-end")!.firstElementChild).toBe(view.moreRow());
      expect(view.el.querySelector(".results-list > .more-item")).toBeNull();
      expect(view.moreRow()!.textContent).toBe(`Show all ${count} choices`);
    });
  }

  it("reads the same on a multiple-choice poll", async () => {
    const view = await mount(poll(37, { choiceMode: "Multiple-Choice Poll" }), { heights: fits });
    expect(view.moreRow()!.textContent).toBe("Show all 37 choices");
  });

  it("puts Show all at the head of the foot's right column, the bars at the bar tokens (TWEAK153, TWEAK168)", async () => {
    const view = await mount(poll(37), { heights: fits });
    const bar = view.resultRows()[0]!;
    // --crowdpoll-bar-height and --crowdpoll-bar-spacing (28px, 4px), not stretched to the card's height.
    expect(bar.style.height).toBe("28px");
    expect((view.el.querySelector(".results-list") as HTMLElement).style.rowGap).toBe("4px");
    expect(view.moreRow()!.parentElement!.classList.contains("card-foot-end")).toBe(true);
    expect(view.el.querySelector(".card-front .card-foot")!.classList.contains("has-show-all")).toBe(true);
    expect(view.el.querySelector(".results-scroll-wrap")!.classList.contains("has-more-row")).toBe(false);
    // TWEAK121: sized by the sheet, as Add your own choice is, not by the bars.
    expect(view.moreRow()!.style.fontSize).toBe("");
    expect(bar.classList.contains("is-phone")).toBe(false);
  });

  it("gives the last place to the viewer's own choice outside the leaders", async () => {
    const view = await mount(poll(37, { myChoiceIds: ["c20"] }), { heights: fits });
    expect(view.resultLabels()).toEqual([...Array.from({ length: 8 }, (_, i) => `Choice ${i + 1}`), "Choice 20"]);
  });

  it("shows only the nine own choices with the highest share when the viewer has twelve", async () => {
    const own = Array.from({ length: 12 }, (_, i) => `c${i + 5}`);
    const view = await mount(poll(37, { choiceMode: "Multiple-Choice Poll", myChoiceIds: own }), { heights: fits });
    expect(view.resultLabels()).toEqual(Array.from({ length: 9 }, (_, i) => `Choice ${i + 5}`));
  });

  it("opens the maximized view on the choices with votes from the more-choices row", async () => {
    const view = await mount(poll(37), { heights: fits });
    await view.click(".card-front .card-foot .more-row");
    expect(view.maximizeCalls).toEqual([["pid-1", { choices: "voted" }]]);
  });

  it("makes the row a button the keyboard reaches", async () => {
    const view = await mount(poll(37), { heights: fits });
    const row = view.moreRow()!;
    expect(row.tagName).toBe("BUTTON");
    expect(row.type).toBe("button");
    expect(row.disabled).toBe(false);
    expect(row.getAttribute("tabindex")).toBeNull();
  });

  // TWEAK22: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
  it("opens the Voting Notes panel from read more", async () => {
    const view = await mount(poll(37, { notesPreviewHtml: "<p>Some notes</p>" }), { heights: fits });
    await view.click(".card-front .poll-notes-more");
    expect(view.maximizeCalls).toEqual([]);
    const panel = view.el.querySelector<HTMLElement>(".poll-notes-float")!;
    expect(panel.hidden).toBe(false);
    expect(panel.getAttribute("aria-label")).toBe("Voting Notes");
    expect(panel.querySelector(".poll-notes-float-label")!.textContent).toBe("Read Me:"); // TWEAK33: "(?) Read Me:".
    expect(panel.querySelector(".poll-notes-float-body")!.textContent).toBe("Some notes");
  });

  it("opens the Voting Notes panel from anywhere in the notes, as read more does", async () => {
    const view = await mount(poll(37, { notesPreviewHtml: "<p>Some notes</p>" }), { heights: fits });
    await view.click(".card-front .poll-notes-text");
    expect(view.maximizeCalls).toEqual([]);
    const panel = view.el.querySelector<HTMLElement>(".poll-notes-float")!;
    expect(panel.hidden).toBe(false);
    expect(panel.getAttribute("aria-label")).toBe("Voting Notes");
    expect(panel.querySelector(".poll-notes-float-label")!.textContent).toBe("Read Me:"); // TWEAK33: "(?) Read Me:".
    expect(panel.querySelector(".poll-notes-float-body")!.textContent).toBe("Some notes");
  });

  it("opens the ballot from a bar: maximized when it does not fit, in place when it does", async () => {
    const view = await mount(poll(37), { heights: fits });
    await view.click(".results-list > .result-row");
    expect(view.maximizeCalls).toEqual([["pid-1", { face: "vote", choice: "c1" }]]); // the clicked bar's choice, though choices are left out
    home?.close();
    const other = await mount(poll(37), { heights: fits });
    await other.click(".results-list > .result-row:nth-child(4)");
    expect(other.maximizeCalls).toEqual([["pid-1", { face: "vote", choice: "c4" }]]);
    home?.close();
    const small = await mount(poll(3), { heights: fits });
    await small.click(".results-list > .result-row");
    expect(small.isFlipped()).toBe(true);
    expect(small.maximizeCalls).toEqual([]);
  });

  it("opens nothing from a bar when there is no Vote, as on a closed poll", async () => {
    const view = await mount(poll(37, { pollState: "CLOSED" }), { heights: fits });
    await view.click(".results-list > .result-row");
    expect(view.maximizeCalls).toEqual([]);
    expect(view.el.querySelector(".card-flip")!.classList.contains("is-flipped")).toBe(false);
  });

  it("follows the room it is given", async () => {
    const heights = { ...fits };
    const view = await mount(poll(12), { heights });
    expect(view.resultRows()).toHaveLength(9);
    heights.results = 400;
    view.card.render();
    expect(view.resultRows()).toHaveLength(12);
    expect(view.moreRow()).toBeNull();
    heights.results = 129;
    view.card.render();
    // (129 + 12 - 36 + 4) / (28 + 4): three bars above the More choices row (TWEAK153).
    expect(view.resultRows()).toHaveLength(3);
    expect(view.moreRow()).not.toBeNull();
  });

  it("draws its bars again when their area changes height with no window resize", async () => {
    const heights = { ...fits };
    const observers: Array<() => void> = [];
    const view = await mount(poll(12), { heights, observers });
    expect(view.resultRows()).toHaveLength(9);
    heights.results = 129;
    observers.forEach((fire) => fire());
    // (129 + 12 - 36 + 4) / (28 + 4): three bars above the More choices row (TWEAK153).
    expect(view.resultRows()).toHaveLength(3);
    expect(view.moreRow()).not.toBeNull();
  });

  for (const height of [25, 10]) {
    it(`shows the row alone in a bar area ${height} px tall`, async () => {
      const view = await mount(poll(12), { heights: { results: height, voting: TEN_BARS } });
      expect(view.resultRows()).toHaveLength(0);
      // TWEAK168: More choices is in the card's foot, so the bar area holds no row at all.
      expect(view.el.querySelector(".results-list")!.children).toHaveLength(0);
      expect(view.moreRow()).not.toBeNull();
    });
  }
});

describe("voting from the wide card", () => {
  it("flips a card whose ballot fits", async () => {
    const view = await mount(poll(10), { heights: fits });
    await view.click(".result-row");
    expect(view.isFlipped()).toBe(true);
    expect(view.voteRows()).toHaveLength(10);
    expect(view.maximizeCalls).toEqual([]);
  });

  it("opens the maximized view on its voting side when the ballot does not fit, and builds no ballot behind the card", async () => {
    const view = await mount(poll(37), { heights: fits });
    expect(view.voteRows()).toHaveLength(0);
    await view.click(".result-row");
    expect(view.isFlipped()).toBe(false);
    expect(view.voteRows()).toHaveLength(0);
    expect(view.maximizeCalls).toEqual([["pid-1", { face: "vote", choice: "c1" }]]); // the clicked bar's choice, though choices are left out
  });

  it("flips in place when only the bars do not fit", async () => {
    const view = await mount(poll(10), { heights: { results: 129, voting: 1000 } });
    expect(view.moreRow()).not.toBeNull();
    await view.click(".result-row");
    expect(view.isFlipped()).toBe(true);
    expect(view.voteRows()).toHaveLength(10);
    expect(view.maximizeCalls).toEqual([]);
  });

  it("opens the maximized view when the ballot has more than ten rows, even where it would fit", async () => {
    const view = await mount(poll(11), { heights: { results: 1000, voting: 1000 } });
    await view.click(".result-row");
    expect(view.isFlipped()).toBe(false);
    expect(view.maximizeCalls).toEqual([["pid-1", { face: "vote", choice: "c1" }]]);
  });

  it("opens the maximized view when only the ballot does not fit", async () => {
    const view = await mount(poll(10), { heights: { results: 1000, voting: 129 } });
    expect(view.resultRows()).toHaveLength(10);
    expect(view.moreRow()).toBeNull();
    await view.click(".result-row");
    expect(view.isFlipped()).toBe(false);
    expect(view.maximizeCalls).toEqual([["pid-1", { face: "vote", choice: "c1" }]]);
  });

  it("opens nothing for a guest", async () => {
    const view = await mount(poll(37), { heights: fits, signedIn: false });
    await view.click(".result-row");
    expect(view.isFlipped()).toBe(false);
    expect(view.maximizeCalls).toEqual([]);
  });

  it("returns to the results side when the ballot stops fitting, and keeps the selection for the maximized view", async () => {
    const view = await mount(poll(10), { heights: fits });
    await view.click(".results-list > .result-row:nth-child(3)");
    view.card.applyPoll(poll(11, { contentVersion: 2 }));
    await home!.settle();
    expect(view.isFlipped()).toBe(false);
    expect(view.voteRows()).toHaveLength(0);
    view.card.setMaximized(true);
    view.card.showVoteFace();
    await home!.settle();
    expect(view.voteRows()).toHaveLength(11);
    const selected = view.el.querySelectorAll(".voting-list > .vote-row.is-selected");
    expect(selected).toHaveLength(1);
    expect(selected[0]!.querySelector(".vote-label")!.textContent).toBe("Choice 3");
  });
});

describe("a selected choice on the voting side", () => {
  it("is drawn in the colours of its bar on the results side, in both schemes", async () => {
    const view = await mount(poll(10), { heights: fits });
    const barOf = (label: string) => view.resultRows().find((row) => row.querySelector(".result-label")?.textContent === label) as HTMLElement;
    const bar = barOf("Choice 3");
    await view.click(".results-list > .result-row:nth-child(3)");
    const selected = view.el.querySelector(".voting-list > .vote-row.is-selected") as HTMLElement;
    expect(selected.querySelector(".vote-label")!.textContent).toBe("Choice 3");
    for (const property of ["--bar-fill", "--bar-ink-on-fill", "--bar-fill-dark", "--bar-ink-on-fill-dark"]) {
      expect(selected.style.getPropertyValue(property), property).not.toBe("");
      expect(selected.style.getPropertyValue(property), property).toBe(bar.style.getPropertyValue(property));
    }
    for (const property of ["--bar-fill-selected", "--bar-fill-selected-dark"]) {
      expect(selected.style.getPropertyValue(property), property).not.toBe("");
    }
    const sheet = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8");
    expect(sheet).toContain(".card-face .vote-row.is-selected{ background:var(--vote-selected-fill); color:var(--vote-selected-ink); }");
    expect(sheet).toContain("--vote-selected-fill:var(--bar-fill-selected-dark);");
    expect(sheet).toContain("--vote-selected-ink:var(--crowdpoll-on-selected-choice);");
    expect(sheet).not.toContain("--choice-selected");
    expect(readFileSync(path.resolve("src/public/m3-tokens.css"), "utf8")).not.toMatch(/--(on-)?choice-selected/);
    expect(readFileSync(path.resolve("src/public/pollCard.css"), "utf8")).not.toContain("--choice-selected");
  });
});

describe("the voting instruction on a grid card with a More choices row", () => {
  const frontBox = (el: HTMLElement) => el.querySelector<HTMLElement>(".card-front .voting-instruction")!;
  const frontLines = (el: HTMLElement) => Array.from(frontBox(el).querySelectorAll(".voting-instruction-line")).map((line) => line.textContent);
  const float = (el: HTMLElement) => el.querySelector<HTMLElement>(".voting-instruction-float");
  const floatLines = (el: HTMLElement) => Array.from(el.querySelectorAll(".voting-instruction-float .voting-instruction-line")).map((line) => line.textContent);
  const HELP = ".card-front .instruction-help-btn";
  const voter = { signedIn: true, mayVote: true, blockedReason: "", touchOnly: false };
  const CHANGE = "You may change your vote any number of times until voting ends.";

  it("shows no box on a multiple-choice poll; the Voting Instructions button opens the usual wording, and closes it", async () => {
    const detail = poll(37, { choiceMode: "Multiple-Choice Poll", voteMutability: "Dynamic-Vote Poll" });
    const view = await mount(detail, { heights: fits });
    expect(view.moreRow()).not.toBeNull();
    expect(frontBox(view.el).hidden).toBe(true);
    expect(float(view.el)?.hidden ?? true).toBe(true);
    const how = 'Select one of the 37 Choices below. Then click "Cast this vote". You may select more than one Choice. ' + CHANGE;
    await view.click(HELP);
    expect(float(view.el)!.hidden).toBe(false);
    expect(floatLines(view.el)[0]).toBe(how);
    // The More choices row changes no word of it: the sentence is the one a card showing every bar reads.
    expect(api().votingInstructionLines(detail, voter, "front")[0]).toBe(how);
    expect(api().votingInstructionLines(detail, voter, "front", "hidden")[0]).toBe(how);
    expect(api().standingInstructionLines(detail, voter)).toEqual([]);
    expect(view.el.querySelector(HELP)!.getAttribute("aria-label")).toBe("Voting Instructions");
    await view.click(HELP);
    expect(float(view.el)!.hidden).toBe(true);
    expect(view.maximizeCalls).toEqual([]);
  });

  it("says that a bar casts the vote on a single-choice poll whose vote may change, and keeps only the change sentence in the box of one whose vote may not", async () => {
    let view = await mount(poll(37, { voteMutability: "Dynamic-Vote Poll" }), { heights: fits });
    expect(view.moreRow()).not.toBeNull();
    expect(frontBox(view.el).hidden).toBe(true);
    await view.click(HELP);
    expect(floatLines(view.el)[0]).toBe("Click a Choice to vote. Click your Choice again to remove your vote.");
    expect(floatLines(view.el).join(" ")).not.toContain("Cast this vote");
    home?.close();
    view = await mount(poll(37), { heights: fits });
    expect(frontBox(view.el).hidden).toBe(false);
    expect(frontLines(view.el)).toEqual(["After voting you may not change your vote."]);
    // The box of a card that is not maximized never offers read more.
    expect(frontBox(view.el).querySelector<HTMLElement>(".voting-instruction-more")!.hidden).toBe(true);
    await view.click(HELP);
    expect(floatLines(view.el)[0]).toBe('Select one of the 37 Choices below. Then click "Cast this vote".');
    expect(floatLines(view.el).join(" ")).not.toContain("Click a bar below");
  });

  it("keeps the usual wording when every bar fits, and after a vote", async () => {
    let view = await mount(poll(5), { heights: fits });
    expect(view.moreRow()).toBeNull();
    expect(frontLines(view.el)).toEqual(["After voting you may not change your vote."]);
    await view.click(HELP);
    expect(floatLines(view.el)[0]).toBe('Select one of the 5 Choices below. Then click "Cast this vote".');
    home?.close();
    view = await mount(poll(5, { voteMutability: "Dynamic-Vote Poll" }), { heights: fits });
    expect(frontBox(view.el).hidden).toBe(true);
    await view.click(HELP);
    expect(floatLines(view.el)[0]).toBe("Click a Choice to vote. Click your Choice again to remove your vote.");
    home?.close();
    view = await mount(poll(37, { voteMutability: "Dynamic-Vote Poll", myChoiceIds: ["c1"] }), { heights: fits });
    expect(view.moreRow()).not.toBeNull();
    expect(frontBox(view.el).hidden).toBe(true);
    await view.click(HELP);
    expect(floatLines(view.el)[0]).toBe('You voted: "Choice 1". Click another Choice to change it, or the same Choice to remove it.');
    home?.close();
    // Under a More choices row the ballot opens on the recorded vote, so it is changed there (TWEAK79).
    view = await mount(poll(37, { choiceMode: "Multiple-Choice Poll", voteMutability: "Dynamic-Vote Poll", myChoiceIds: ["c1"] }), { heights: fits });
    expect(view.moreRow()).not.toBeNull();
    expect(frontBox(view.el).hidden).toBe(true);
    await view.click(HELP);
    expect(floatLines(view.el)[0]).toBe('You voted: "Choice 1". To change your vote, click a bar below. Then change your selections followed by "Cast this vote". ' + CHANGE);
  });
});

describe("the maximized view at wide widths", () => {
  it("lists every choice on its front, as on its voting side, with no Show all, Show fewer or More choices row", async () => {
    for (const count of [2, 5, 6, 12, 37, 50]) {
      home?.close();
      const view = await mount(poll(count), { heights: fits });
      view.card.setMaximized(true);
      expect(view.resultRows(), String(count)).toHaveLength(count);
      expect(view.showAllRow()).toBeNull();
      expect(view.moreRow()).toBeNull();
    }
  });

  it("lists the choices at 0% too, and a multiple-choice poll's", async () => {
    const detail = poll(12);
    detail.choices.forEach((choice, i) => {
      choice.pct = [70, 29, 1][i] ?? 0;
    });
    let view = await mount(detail, { heights: fits });
    view.card.setMaximized(true);
    expect(view.resultRows()).toHaveLength(12);
    home?.close();
    view = await mount(poll(37, { choiceMode: "Multiple-Choice Poll" }), { heights: fits });
    view.card.setMaximized(true);
    expect(view.resultRows()).toHaveLength(37);
    expect(view.showAllRow()).toBeNull();
  });

  it("lists every choice when opened from the card's More choices row", async () => {
    const view = await mount(poll(37, { myChoiceIds: ["c27"] }), { heights: fits });
    view.card.setMaximized(true, { choices: "voted" });
    expect(view.resultRows()).toHaveLength(37);
    expect(view.showAllRow()).toBeNull();
  });

  it("keeps every bar when the shares change", async () => {
    const view = await mount(poll(37), { heights: fits });
    view.card.setMaximized(true);
    const next = poll(37, { countsVersion: 2 });
    next.choices[36]!.pct = 90;
    view.card.applyPoll(next);
    await home!.settle();
    expect(view.resultRows()).toHaveLength(37);
    expect(view.resultLabels()[0]).toBe("Choice 37");
  });

  it("returns to what fits when minimized, and lists every choice again when maximized", async () => {
    const view = await mount(poll(37), { heights: fits });
    view.card.setMaximized(true);
    view.card.setMaximized(false);
    expect(view.resultRows()).toHaveLength(9);
    expect(view.moreRow()).not.toBeNull();
    view.card.setMaximized(true);
    expect(view.resultRows()).toHaveLength(37);
  });

  it("lists every choice on its voting side", async () => {
    const view = await mount(poll(37), { heights: fits });
    view.card.setMaximized(true);
    view.card.showVoteFace();
    await home!.settle();
    expect(view.isFlipped()).toBe(true);
    expect(view.voteRows()).toHaveLength(37);
  });
});

describe("the bars on a touch-only device", () => {
  const votable = (el: HTMLElement) => Array.from(el.querySelectorAll<HTMLElement>(".results-list > .result-row.is-votable"));

  it("makes every votable bar at least 44px tall, and keeps the bar token with a fine pointer", async () => {
    // Both gestures: a bar that opens the ballot, and a bar that casts the vote.
    for (const overrides of [{}, { voteMutability: "Dynamic-Vote Poll" }, { choiceMode: "Multiple-Choice Poll" }]) {
      for (const count of [5, 37]) {
        home?.close();
        const touch = await mount(poll(count, overrides), { heights: fits, touchOnly: true });
        expect(votable(touch.el).length).toBeGreaterThan(0);
        expect(votable(touch.el)).toHaveLength(touch.resultRows().length);
        for (const row of votable(touch.el)) expect(parseFloat(row.style.height)).toBeGreaterThanOrEqual(44);
        home?.close();
        const fine = await mount(poll(count, overrides), { heights: fits });
        expect(votable(fine.el)).toHaveLength(count === 5 ? 5 : 9);
        for (const row of votable(fine.el)) expect(row.style.height).toBe("28px");
      }
    }
  });

  it("fits fewer of the taller bars in the same room", async () => {
    const view = await mount(poll(10), { heights: fits, touchOnly: true });
    // Ten 28px bars fill the area; at 44px, 4px apart, it holds six, or five above a More choices row.
    expect(view.resultRows().length).toBeLessThan(10);
    expect(view.moreRow()).not.toBeNull();
  });

  it("keeps the bar token on a closed poll, whose bars take no vote", async () => {
    const view = await mount(poll(37, { pollState: "CLOSED" }), { heights: fits, touchOnly: true });
    expect(votable(view.el)).toHaveLength(0);
    expect(view.resultRows()).toHaveLength(9);
    for (const row of view.resultRows()) expect(row.style.height).toBe("28px");
  });
});

// TWEAK153: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details
describe("the bar tokens", () => {
  it("defines --crowdpoll-bar-height and --crowdpoll-bar-spacing once, for both colour schemes, and the card reads them", () => {
    const tokens = readFileSync(path.resolve("src/public/m3-tokens.css"), "utf8");
    expect(tokens.match(/--crowdpoll-bar-height:/g)).toHaveLength(1);
    expect(tokens.match(/--crowdpoll-bar-spacing:/g)).toHaveLength(1);
    const block = tokens.slice(tokens.lastIndexOf(":root{", tokens.indexOf("--crowdpoll-bar-height:")), tokens.indexOf("--crowdpoll-bar-height:"));
    expect(block.startsWith(":root{")).toBe(true);
    expect(block).not.toContain("}");
    expect(tokens).toContain("--crowdpoll-bar-height:28px;");
    expect(tokens).toContain("--crowdpoll-bar-spacing:4px;");
    const card = readFileSync(path.resolve("src/public/pollCard.js"), "utf8");
    expect(card).toContain("'--crowdpoll-bar-height'");
    expect(card).toContain("'--crowdpoll-bar-spacing'");
  });
});
