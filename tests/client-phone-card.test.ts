/**
 * The poll card in the phone layout (contracts/poll-card.md C2 to C4), on a card mounted by hand:
 * `matchMedia("(max-width: 640px)")` is stubbed, and no server is involved.
 */
import { afterEach, describe, expect, it } from "vitest";
import { openStubbedHome, type StubbedHome } from "./helpers/single-column-page.js";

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
  choices: Array<{ id: string; label: string; position: number; pct: number; count: number }>;
  contentVersion: number;
  countsVersion: number;
}

interface Card {
  applyPoll(detail: Detail): void;
  setMaximized(on: boolean, how?: { choices?: string }): void;
  showVoteFace(): void;
  element: HTMLElement;
}

type MaximizeCall = [string, unknown?];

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

async function mount(detail: Detail, options: { phoneLayout?: boolean; signedIn?: boolean; touchOnly?: boolean } = {}) {
  home = await openStubbedHome({
    scripts: ["discardDialog.js", "pollCard.js"],
    phone: false,
    phoneLayout: options.phoneLayout ?? true,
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
      : undefined
  });
  const maximizeCalls: MaximizeCall[] = [];
  const faces: string[] = [];
  const selections: number[] = [];
  const grid = home.document.querySelector('.tab-panel[data-panel="trending"] .card-grid')!;
  const card = (home.window as unknown as { PollCard: { mount(el: Element, pid: string, opts: object): Card } }).PollCard.mount(grid, "pid-1", {
    isSignedIn: () => options.signedIn ?? true,
    choiceBounds: { minChoices: 2, maxChoices: 50, choiceLabelMax: 35 },
    onMaximize: (pid: string, how?: unknown) => maximizeCalls.push(how === undefined ? [pid] : [pid, how]),
    onFace: (_pid: string, face: string) => faces.push(face),
    onSelection: (_pid: string, count: number) => selections.push(count)
  });
  card.applyPoll(detail);
  const el = card.element;
  return {
    card,
    el,
    maximizeCalls,
    faces,
    selections,
    resultRows: () => Array.from(el.querySelectorAll<HTMLElement>(".results-list > .result-row")),
    resultLabels: () => Array.from(el.querySelectorAll(".results-list > .result-row > .result-label")).map((label) => label.textContent),
    voteRows: () => Array.from(el.querySelectorAll<HTMLElement>(".voting-list > .vote-row")),
    moreRow: () => el.querySelector<HTMLElement>(".card-front .card-foot .more-row"),
    showAllRow: () => el.querySelector<HTMLElement>(".results-list .show-all-row"),
    isFlipped: () => el.querySelector(".card-flip")!.classList.contains("is-flipped"),
    click: async (selector: string) => {
      const target = el.querySelector<HTMLElement>(selector);
      if (!target) throw new Error(`Nothing matches ${selector}`);
      target.click();
      await home!.settle();
    }
  };
}

describe("the compact card in the phone layout", () => {
  it("shows every bar of a four-choice poll and no more-choices row", async () => {
    const view = await mount(poll(4));
    expect(view.resultRows()).toHaveLength(4);
    expect(view.moreRow()).toBeNull();
  });

  // TWEAK163: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details
  it("shows six bars of a twelve-choice single-choice poll, then Show all 12 choices, with no share", async () => {
    const detail = poll(12);
    const view = await mount(detail);
    expect(view.resultLabels()).toEqual(["Choice 1", "Choice 2", "Choice 3", "Choice 4", "Choice 5", "Choice 6"]);
    expect(view.moreRow()!.textContent).toBe("Show all 12 choices");
    expect(view.moreRow()!.tagName).toBe("BUTTON");
    // TWEAK168: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details
    expect(view.moreRow()!.parentElement).toBe(view.el.querySelector(".card-front .card-foot-end"));
    expect(view.el.querySelector(".results-list > .more-item")).toBeNull();
  });

  it("reads the same on a multiple-choice poll", async () => {
    const view = await mount(poll(12, { choiceMode: "Multiple-Choice Poll" }));
    expect(view.moreRow()!.textContent).toBe("Show all 12 choices");
  });

  it("adds the viewer's own choice after the leaders and counts it out of the rest", async () => {
    const view = await mount(poll(12, { myChoiceIds: ["c9"] }));
    expect(view.resultLabels()).toEqual(["Choice 1", "Choice 2", "Choice 3", "Choice 4", "Choice 5", "Choice 6", "Choice 9"]);
    expect(view.moreRow()!.textContent).toBe("Show all 12 choices");
  });

  it("draws 28px bars 4px apart, with the label and percentage in the label-large size", async () => {
    const view = await mount(poll(12));
    const list = view.el.querySelector<HTMLElement>(".results-list")!;
    expect(list.style.rowGap).toBe("4px");
    for (const row of view.resultRows()) {
      expect(row.style.height).toBe("28px");
      expect(row.classList.contains("is-phone")).toBe(true);
      expect(row.querySelector<HTMLElement>(".result-label")!.style.fontSize).toBe("");
      expect(row.querySelector<HTMLElement>(".result-pct")!.style.fontSize).toBe("");
    }
  });

  for (const [what, selector] of [
    ["the title", ".card-front .poll-title"],
    ["the subtitle", ".card-front .poll-subtitle"],
    ["Maximize", ".card-front .maximize-btn"]
  ] as const) {
    it(`opens the maximized view from ${what}`, async () => {
      const view = await mount(poll(12));
      await view.click(selector);
      expect(view.maximizeCalls).toEqual([["pid-1"]]);
    });
  }

  it("turns to the ballot in place from a bar, the clicked choice selected, when every choice shows", async () => {
    const view = await mount(poll(4));
    await view.click(".results-list > .result-row:nth-child(2)");
    expect(view.isFlipped()).toBe(true);
    expect(view.maximizeCalls).toEqual([]);
    expect(view.el.querySelector(".voting-list > .vote-row.is-selected")!.textContent!.trim()).toBe("Choice 2");
  });

  it("opens the maximized view on its voting side from a bar when choices are left out, naming the clicked choice", async () => {
    const view = await mount(poll(12));
    await view.click(".results-list > .result-row:nth-child(2)");
    expect(view.maximizeCalls).toEqual([["pid-1", { face: "vote", choice: "c2" }]]);
  });

  it("opens nothing from a bar for a guest", async () => {
    const view = await mount(poll(4), { signedIn: false });
    await view.click(".results-list > .result-row");
    expect(view.maximizeCalls).toEqual([]);
    expect(view.isFlipped()).toBe(false);
  });

  it("opens the maximized view from a bar when there is no Vote, as on a closed poll", async () => {
    const view = await mount(poll(12, { pollState: "CLOSED" }));
    await view.click(".results-list > .result-row");
    expect(view.maximizeCalls).toEqual([["pid-1"]]);
  });

  it("opens the maximized view on the choices with votes from the more-choices row", async () => {
    const view = await mount(poll(12));
    await view.click(".card-front .card-foot .more-row");
    expect(view.maximizeCalls).toEqual([["pid-1", { choices: "voted" }]]);
  });

  // TWEAK22: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
  it("opens the Voting Notes panel over the card from the notes line, not the maximized view", async () => {
    const view = await mount(poll(12, { notesPreviewHtml: "<p>Some notes</p>" }));
    await view.click(".card-front .poll-notes-text");
    expect(view.maximizeCalls).toEqual([]);
    const panel = view.el.querySelector<HTMLElement>(".poll-notes-float")!;
    expect(panel.hidden).toBe(false);
    expect(panel.getAttribute("aria-label")).toBe("Voting Notes");
    expect(panel.querySelector(".poll-notes-float-label")!.textContent).toBe("Read Me:"); // TWEAK33: "(?) Read Me:".
    expect(panel.querySelector(".poll-notes-float-body")!.textContent).toBe("Some notes");
    await view.click(".poll-notes-float .voting-instruction-float-close");
    expect(panel.hidden).toBe(true);
  });

  it("keeps a 35-character label whole in the row's name", async () => {
    const detail = poll(4);
    detail.choices[0]!.label = "A label of exactly thirty-five char";
    expect(detail.choices[0]!.label).toHaveLength(35);
    const view = await mount(detail);
    expect(view.resultRows()[0]!.title).toContain("A label of exactly thirty-five char");
  });

  it("stays on its voting side when a seventh choice arrives", async () => {
    const view = await mount(poll(6));
    await view.click(".result-row");
    expect(view.isFlipped()).toBe(true);
    view.card.applyPoll(poll(7, { contentVersion: 2 }));
    await home!.settle();
    expect(view.isFlipped()).toBe(true);
    expect(view.voteRows()).toHaveLength(7);
    expect(view.maximizeCalls).toEqual([]);
  });

  it("follows the leaders as the shares change", async () => {
    const view = await mount(poll(7));
    const next = poll(7, { countsVersion: 2 });
    next.choices[6]!.pct = 90;
    view.card.applyPoll(next);
    await home!.settle();
    expect(view.resultLabels()).toEqual(["Choice 7", "Choice 1", "Choice 2", "Choice 3", "Choice 4", "Choice 5"]);
    expect(view.moreRow()!.textContent).toBe("Show all 7 choices");
  });

  it("makes every votable bar at least 44px tall on a touch-only device, and keeps 28px with a fine pointer", async () => {
    const votable = (view: Awaited<ReturnType<typeof mount>>) => Array.from(view.el.querySelectorAll<HTMLElement>(".results-list > .result-row.is-votable"));
    // Both gestures: a bar that opens the ballot, and a bar that casts the vote.
    for (const overrides of [{}, { voteMutability: "Dynamic-Vote Poll" }, { choiceMode: "Multiple-Choice Poll" }]) {
      home?.close();
      const touch = await mount(poll(12, overrides), { touchOnly: true });
      expect(votable(touch)).toHaveLength(6);
      for (const row of votable(touch)) expect(parseFloat(row.style.height)).toBeGreaterThanOrEqual(44);
      home?.close();
      const fine = await mount(poll(12, overrides));
      expect(votable(fine)).toHaveLength(6);
      for (const row of votable(fine)) expect(row.style.height).toBe("28px");
    }
  });

  it("keeps the 28px bars of a closed poll, which take no vote, on a touch-only device", async () => {
    const view = await mount(poll(12, { pollState: "CLOSED" }), { touchOnly: true });
    expect(view.resultRows()).toHaveLength(6);
    expect(view.el.querySelectorAll(".results-list > .result-row.is-votable")).toHaveLength(0);
    for (const row of view.resultRows()) expect(row.style.height).toBe("28px");
  });

  it("changes nothing outside the phone layout", async () => {
    const view = await mount(poll(12), { phoneLayout: false });
    expect(view.resultRows()).toHaveLength(12);
    expect(view.moreRow()).toBeNull();
    expect(view.resultRows()[0]!.classList.contains("is-phone")).toBe(false);
  });
});

describe("voting in the phone layout", () => {
  // TWEAK196, TWEAK198: a grid ballot row is PHONE_GRID_VOTE_ROW_HEIGHT (44px), the rows apart by the bar spacing.
  it("flips a card that shows every choice, with 44px rows on its back", async () => {
    const view = await mount(poll(4));
    await view.click(".result-row");
    expect(view.isFlipped()).toBe(true);
    expect(view.maximizeCalls).toEqual([]);
    expect(view.voteRows()).toHaveLength(4);
    for (const row of view.voteRows()) expect(row.style.height).toBe("44px");
    expect(view.el.querySelector<HTMLElement>(".voting-list")!.style.rowGap).not.toBe("0px");
    expect(view.faces).toEqual(["vote"]);
  });

  it("opens the maximized view on its voting side when choices are left out", async () => {
    const view = await mount(poll(12));
    await view.click(".result-row");
    expect(view.isFlipped()).toBe(false);
    expect(view.maximizeCalls).toEqual([["pid-1", { face: "vote", choice: "c1" }]]); // the clicked bar's choice, though choices are left out
  });

  it("builds no ballot behind a card that will not flip", async () => {
    const view = await mount(poll(12));
    expect(view.voteRows()).toHaveLength(0);
  });

  it("turns to the voting side with every choice when asked to", async () => {
    const view = await mount(poll(12));
    view.card.setMaximized(true);
    view.card.showVoteFace();
    await home!.settle();
    expect(view.isFlipped()).toBe(true);
    expect(view.voteRows()).toHaveLength(12);
    // PHONE_VOTE_ROW_HEIGHT: the maximized ballot's rows are 44px too.
    for (const row of view.voteRows()) expect(row.style.height).toBe("44px");
    expect(view.faces).toEqual(["vote"]);
  });

  it("returns to the results side, with no ballot behind it, when the view closes on its voting side", async () => {
    const view = await mount(poll(12));
    view.card.setMaximized(true);
    view.card.showVoteFace();
    await home!.settle();
    view.card.setMaximized(false);
    await home!.settle();
    expect(view.isFlipped()).toBe(false);
    expect(view.voteRows()).toHaveLength(0);
    expect(view.resultRows()).toHaveLength(6); // COMPACT_LIMITS lead 6: the phone grid's six bars
    expect(view.faces).toEqual(["vote", "results"]);
  });

  it("keeps the selection made before the view closed on its voting side", async () => {
    const view = await mount(poll(12, { choiceMode: "Multiple-Choice Poll" }));
    view.card.setMaximized(true);
    view.card.showVoteFace();
    await view.click(".voting-list > .vote-row:nth-child(3)");
    view.card.setMaximized(false);
    view.card.setMaximized(true);
    view.card.showVoteFace();
    await home!.settle();
    expect(view.el.querySelectorAll(".voting-list > .vote-row.is-selected")).toHaveLength(1);
  });

  it("leaves no ballot behind when Back is pressed on a card that came to hide choices", async () => {
    const view = await mount(poll(4));
    await view.click(".result-row");
    await view.click(".voting-list > .vote-row");
    view.card.applyPoll(poll(12));
    await view.click(".back-btn");
    expect(view.isFlipped()).toBe(false);
    expect(view.voteRows()).toHaveLength(0);
  });

  it("reports the number selected, and the face when Back is pressed", async () => {
    const view = await mount(poll(4, { choiceMode: "Multiple-Choice Poll" }));
    await view.click(".result-row");
    expect(view.selections[view.selections.length - 1]).toBe(1);
    await view.click(".voting-list > .vote-row:nth-child(2)");
    expect(view.selections[view.selections.length - 1]).toBe(2);
    await view.click(".voting-list > .vote-row");
    await view.click(".voting-list > .vote-row:nth-child(2)");
    expect(view.selections[view.selections.length - 1]).toBe(0);
    await view.click(".back-btn");
    expect(view.faces).toEqual(["vote", "results"]);
  });

  it("flips a ten-choice card in place outside the phone layout", async () => {
    const view = await mount(poll(10), { phoneLayout: false });
    await view.click(".result-row");
    expect(view.isFlipped()).toBe(true);
    expect(view.maximizeCalls).toEqual([]);
    expect(view.voteRows()).toHaveLength(10);
  });

  it("opens an eleven-choice ballot maximized outside the phone layout", async () => {
    const view = await mount(poll(11), { phoneLayout: false });
    await view.click(".result-row");
    expect(view.isFlipped()).toBe(false);
    expect(view.maximizeCalls).toEqual([["pid-1", { face: "vote", choice: "c1" }]]);
  });
});

describe("the maximized card in the phone layout", () => {
  it("shows every bar of a twelve-choice poll and no show-all row", async () => {
    const view = await mount(poll(12));
    view.card.setMaximized(true);
    expect(view.resultRows()).toHaveLength(12);
    expect(view.showAllRow()).toBeNull();
    expect(view.moreRow()).toBeNull();
  });

  it("opens with every bar of a 37-choice poll (TWEAK142), ten on Show fewer choices, and all again on Show all", async () => {
    const view = await mount(poll(37));
    view.card.setMaximized(true);
    expect(view.resultRows()).toHaveLength(37);
    expect(view.showAllRow()!.textContent).toBe("Show fewer choices");
    expect(view.showAllRow()!.getAttribute("aria-expanded")).toBe("true");
    await view.click(".results-list .show-all-row");
    expect(view.resultRows()).toHaveLength(10);
    expect(view.showAllRow()!.textContent).toBe("Show all 37 choices · 30%");
    expect(view.showAllRow()!.getAttribute("aria-expanded")).toBe("false");
    await view.click(".results-list .show-all-row");
    expect(view.resultRows()).toHaveLength(37);
    expect(view.showAllRow()!.textContent).toBe("Show fewer choices");
    expect(view.maximizeCalls).toEqual([]);
  });

  it("opens the ballot at the card's top on Vote, and goes back to the maximized card's top when the flip button turns it back", async () => {
    const view = await mount(poll(37));
    const win = view.el.ownerDocument.defaultView as unknown as Window;
    const scrolls: number[] = [];
    win.scrollTo = ((_x: number, y: number) => { scrolls.push(y); }) as typeof win.scrollTo;
    view.el.getBoundingClientRect = () => ({ top: -900 } as DOMRect);
    const top = win.scrollY - 900 - 16;
    // Vote: the ballot starts at the card's top, in the grid and maximized alike.
    view.card.showVoteFace();
    expect(scrolls).toEqual([top]);
    await view.click(".card-back .back-btn");
    expect(scrolls).toEqual([top]);
    view.card.setMaximized(true);
    view.card.showVoteFace();
    expect(scrolls).toEqual([top, top]);
    await view.click(".card-back .back-btn");
    expect(view.el.querySelector(".card-flip")!.classList.contains("is-flipped")).toBe(false);
    expect(scrolls).toEqual([top, top, top]);
  });

  it("goes back to the card's top once a vote is recorded", async () => {
    const view = await mount(poll(37));
    const win = view.el.ownerDocument.defaultView as unknown as Window & { VoteClient: unknown };
    win.VoteClient = {
      canVote: () => true,
      QUEUED_NOTICE: "Queued",
      enqueue: async (_pid: string, ids: string[]) => ({ ok: true, outcome: { status: "recorded", nextRefreshMs: 0, myChoiceIds: ids } }),
      pending: () => 0
    };
    view.card.setMaximized(true);
    view.card.showVoteFace();
    const scrolls: number[] = [];
    win.scrollTo = ((_x: number, y: number) => { scrolls.push(y); }) as typeof win.scrollTo;
    // Scrolled down the long ballot, the card's top is far above the window.
    view.el.getBoundingClientRect = () => ({ top: -900 } as DOMRect);
    await view.click(".voting-list > .vote-row:last-child");
    await view.click(".card-back .submit-vote-btn");
    expect(view.isFlipped()).toBe(false);
    expect(scrolls).toEqual([win.scrollY - 900 - 16]);
  });

  it("marks the title row while the Watch button shows, so the title leaves room for two icons", async () => {
    const view = await mount(poll(4));
    const row = view.el.querySelector<HTMLElement>(".card-front .poll-title-row")!;
    const watch = row.querySelector<HTMLElement>(".bookmark-btn")!;
    expect(watch.hidden).toBe(false);
    expect(row.classList.contains("has-bookmark")).toBe(true);
    view.card.applyPoll(poll(4, { mayWatch: false } as Partial<Detail>));
    expect(watch.hidden).toBe(true);
    expect(row.classList.contains("has-bookmark")).toBe(false);
  });

  it("does not scroll on Vote when the card's top is already in view", async () => {
    const view = await mount(poll(5));
    const win = view.el.ownerDocument.defaultView as unknown as Window;
    const scrolls: number[] = [];
    win.scrollTo = ((_x: number, y: number) => { scrolls.push(y); }) as typeof win.scrollTo;
    view.el.getBoundingClientRect = () => ({ top: 120 } as DOMRect);
    view.card.showVoteFace();
    expect(view.el.querySelector(".card-flip")!.classList.contains("is-flipped")).toBe(true);
    expect(scrolls).toEqual([]);
  });

  it("keeps focus on the show-all row without scrolling to it, and goes back to the card's top on Show fewer choices", async () => {
    const view = await mount(poll(37));
    view.card.setMaximized(true);
    const win = view.el.ownerDocument.defaultView as unknown as Window & { HTMLElement: typeof HTMLElement };
    const scrolls: number[] = [];
    win.scrollTo = ((_x: number, y: number) => { scrolls.push(y); }) as typeof win.scrollTo;
    const cardTop = { top: 0 };
    view.el.getBoundingClientRect = () => ({ top: cardTop.top } as DOMRect);
    const focusOptions: unknown[] = [];
    const proto = win.HTMLElement.prototype;
    const focus = proto.focus;
    proto.focus = function (this: HTMLElement, options?: FocusOptions) {
      if (this.classList.contains("show-all-row")) focusOptions.push(options);
      return focus.call(this, options);
    };
    try {
      // TWEAK142: the view opens with every bar; scrolled down the long list, the card's top is far above the window.
      cardTop.top = -900;
      await view.click(".results-list .show-all-row");
      expect(view.showAllRow()!.textContent).toMatch(/^Show all 37 choices/);
      expect(scrolls).toEqual([win.scrollY - 900 - 16]);
      cardTop.top = 0;
      await view.click(".results-list .show-all-row");
      expect(view.el.ownerDocument.activeElement).toBe(view.showAllRow());
    } finally {
      proto.focus = focus;
    }
    expect(focusOptions).toEqual([{ preventScroll: true }, { preventScroll: true }]);
    expect(scrolls).toEqual([win.scrollY - 900 - 16]);
  });

  it("leaves out a twelve-choice poll's choices at 0% until asked for all", async () => {
    const detail = poll(12);
    detail.choices.forEach((choice, i) => {
      choice.pct = [70, 29, 1][i] ?? 0;
    });
    const view = await mount(detail);
    view.card.setMaximized(true);
    // TWEAK142: the view opens with every bar.
    expect(view.resultRows()).toHaveLength(12);
    await view.click(".results-list .show-all-row");
    expect(view.resultLabels()).toEqual(["Choice 1", "Choice 2", "Choice 3"]);
    expect(view.showAllRow()!.textContent).toBe("Show all 12 choices · 0%");
    await view.click(".results-list .show-all-row");
    expect(view.resultRows()).toHaveLength(12);
  });

  it("leaves out the leaders that read 2% or less", async () => {
    const detail = poll(37);
    detail.choices.forEach((choice, i) => {
      choice.pct = [60, 30, 4, 3, 2, 1][i] ?? 0;
    });
    const view = await mount(detail);
    view.card.setMaximized(true);
    // TWEAK142: the view opens with every bar.
    expect(view.resultRows()).toHaveLength(37);
    await view.click(".results-list .show-all-row");
    expect(view.resultLabels()).toEqual(["Choice 1", "Choice 2", "Choice 3", "Choice 4"]);
    expect(view.showAllRow()!.textContent).toBe("Show all 37 choices · 3%");
    await view.click(".results-list .show-all-row");
    expect(view.resultRows()).toHaveLength(37);
  });

  it("gives no share on a multiple-choice poll's show-all row", async () => {
    const view = await mount(poll(37, { choiceMode: "Multiple-Choice Poll" }));
    view.card.setMaximized(true);
    await view.click(".results-list .show-all-row");
    expect(view.showAllRow()!.textContent).toBe("Show all 37 choices");
  });

  it("opened from the more-choices row, shows every choice too (TWEAK142), then the default on Show fewer choices", async () => {
    const view = await mount(poll(37, { myChoiceIds: ["c27"] }));
    view.card.setMaximized(true, { choices: "voted" });
    expect(view.resultRows()).toHaveLength(37);
    expect(view.showAllRow()!.textContent).toBe("Show fewer choices");
    expect(view.showAllRow()!.getAttribute("aria-expanded")).toBe("true");
    await view.click(".results-list .show-all-row");
    expect(view.resultRows()).toHaveLength(11);
    expect(view.showAllRow()!.textContent).toBe("Show all 37 choices · 30%");
  });

  it("opened from the more-choices row with every choice at 1% or more, shows them all and no row", async () => {
    const view = await mount(poll(12));
    view.card.setMaximized(true, { choices: "voted" });
    expect(view.resultRows()).toHaveLength(12);
    expect(view.showAllRow()).toBeNull();
  });

  it("opened from the more-choices row before any vote, shows every choice", async () => {
    const detail = poll(8);
    detail.choices.forEach((choice) => {
      choice.pct = 0;
    });
    const view = await mount(detail);
    view.card.setMaximized(true, { choices: "voted" });
    expect(view.resultRows()).toHaveLength(8);
    expect(view.showAllRow()).toBeNull();
  });

  it("opened from the more-choices row, shows every choice again when reopened another way", async () => {
    const view = await mount(poll(37));
    view.card.setMaximized(true, { choices: "voted" });
    view.card.setMaximized(false);
    view.card.setMaximized(true);
    expect(view.resultRows()).toHaveLength(37);
  });

  it("adds the viewer's own choice to the ten", async () => {
    const view = await mount(poll(37, { myChoiceIds: ["c27"] }));
    view.card.setMaximized(true);
    await view.click(".results-list .show-all-row");
    expect(view.resultRows()).toHaveLength(11);
    expect(view.resultLabels()[10]).toBe("Choice 27");
  });

  it("starts with every bar again when the view is reopened after Show fewer choices (TWEAK142)", async () => {
    const view = await mount(poll(37));
    view.card.setMaximized(true);
    await view.click(".results-list .show-all-row");
    expect(view.resultRows()).toHaveLength(10);
    view.card.setMaximized(false);
    expect(view.resultRows()).toHaveLength(6); // COMPACT_LIMITS lead 6: the phone grid's six bars
    view.card.setMaximized(true);
    expect(view.resultRows()).toHaveLength(37);
    expect(view.showAllRow()!.textContent).toBe("Show fewer choices");
  });

  it("draws a maximized card's bars as the grid's, 28px tall and 4px apart (TWEAK149, undoing TWEAK133's 26px)", async () => {
    const view = await mount(poll(37));
    expect(view.resultRows()[0]!.style.height).toBe("28px");
    view.card.setMaximized(true);
    expect(view.el.querySelector<HTMLElement>(".results-list")!.style.rowGap).toBe("4px");
    expect(view.resultRows()[0]!.style.height).toBe("28px");
  });

  it("lists every choice outside the phone layout, with no show-all row", async () => {
    const view = await mount(poll(37), { phoneLayout: false });
    view.card.setMaximized(true);
    expect(view.resultRows()).toHaveLength(37);
    expect(view.showAllRow()).toBeNull();
  });
});
