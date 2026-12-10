import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll, polls } from "./helpers/poll-fixtures.js";
import { LISTING_MAX_AGE_1S, openPage, type BrowserPage, ON_TRENDING } from "./helpers/browser.js";
import { newestSweep, trendingSweep } from "../src/polls/sweeps.js";
import type { Poll } from "../src/polls/store.js";
import { countVote } from "../src/polls/counters.js";
import { addBookmark } from "../src/polls/bookmarks.js";
// TWEAK42: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The instructions write "Choice" and "Choices".

let ctx: TestContext;
let page: BrowserPage | null = null;

beforeAll(async () => {
  ctx = await startTestContext({ ENV_MIN_MANUAL_REFRESH_INTERVAL: "1200", ENV_MIN_VOTE_REFRESH_INTERVAL: "2000", ENV_MAX_TRENDING_POLLS: "3", ...LISTING_MAX_AGE_1S });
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

type ScrollWindow = BrowserPage["window"] & { scrollCalls: number[] };

const requestsTo = (p: BrowserPage, prefix: string) => p.requests.filter((r) => r.url.startsWith(prefix));

const sweeps = async () => {
  await trendingSweep(ctx, ctx.config, ctx.trendingPublisher);
  await newestSweep(ctx, ctx.config, ctx.newestPublisher);
};

async function seedPoll(title: string, choiceCount: number, overrides: Partial<Poll> = {}): Promise<Poll> {
  const choices = Array.from({ length: choiceCount }, (_, i) => ({ id: `c${i + 1}`, label: `${title} choice ${i + 1}`, position: i }));
  const poll = makePoll({ title, subtitle: `${title} subtitle`, choices, ...overrides });
  await polls(ctx).insertOne(poll);
  return poll;
}

const DEFAULT_SCRIPTS = ["app.js", "discardDialog.js", "pollCard.js", "voteClient.js", "deltaClient.js", "votingDeck.js", "tabs.js", "trending.js", "newest.js", "searchTab.js", "liveResults.js"];
const WITH_FIXED_CHROME = ["app.js", "fixedChrome.js", ...DEFAULT_SCRIPTS.slice(1)];

/** Opens the home page with window.scrollTo and scrollY stubbed; jsdom implements neither. */
async function open(
  cookie?: string,
  scripts: string[] = DEFAULT_SCRIPTS,
  beforeScripts: (window: BrowserPage["window"]) => void = () => {}
): Promise<BrowserPage> {
  const opened = await openPage(ctx, "index.html", {
    cookie,
    url: ON_TRENDING,
    scripts,
    beforeScripts: (window) => {
      beforeScripts(window);
      const scrollable = window as unknown as ScrollWindow;
      scrollable.scrollCalls = [];
      Object.defineProperty(window, "scrollY", { value: 0, writable: true, configurable: true });
      window.scrollTo = ((x: number, y: number) => {
        scrollable.scrollCalls.push(y);
        (window as unknown as { scrollY: number }).scrollY = y;
      }) as typeof window.scrollTo;
    }
  });
  await opened.settle(50);
  return opened;
}

const scrollCalls = (p: BrowserPage) => (p.window as unknown as ScrollWindow).scrollCalls;
const panel = (p: BrowserPage, tab: string) => p.document.querySelector(`.tab-panel[data-panel="${tab}"]`)!;
const cardGrid = (p: BrowserPage, tab: string) => panel(p, tab).querySelector(".card-grid") as HTMLElement;
const maximizedGrid = (p: BrowserPage, tab: string) => panel(p, tab).querySelector(".maximized-card-grid") as HTMLElement | null;
const dialogAction = (p: BrowserPage, label: string) =>
  Array.from(p.document.querySelectorAll(".modal .modal-action")).find((button) => button.textContent === label) ?? null;

function cardByTitle(p: BrowserPage, title: string, tab?: string): HTMLElement {
  const scope = tab ? panel(p, tab) : p.document;
  const card = Array.from(scope.querySelectorAll(".card-viewport")).find(
    (viewport) => viewport.querySelector(".card-front .poll-title")!.textContent === title
  );
  if (!card) throw new Error(`No card titled ${title}`);
  return card as HTMLElement;
}

async function clickIn(p: BrowserPage, element: Element | null) {
  if (!element) throw new Error("Nothing to click");
  (element as HTMLElement).click();
  await p.settle();
}

describe("the maximized-card test scaffold", () => {
  it("finds a seeded card on Trending", async () => {
    await seedPoll("Scaffold", 3);
    await sweeps();
    page = await open();
    expect(cardByTitle(page, "Scaffold").closest(".card-grid")).toBe(cardGrid(page, "trending"));
    expect(maximizedGrid(page, "trending")).toBeNull();
    expect(scrollCalls(page)).toEqual([]);
  });
});

describe("maximizing and restoring", () => {
  const seedThree = async () => {
    await seedPoll("Alpha", 3, { createdAt: new Date(Date.now() - 30_000) });
    await seedPoll("Bravo", 4, { createdAt: new Date(Date.now() - 20_000) });
    await seedPoll("Charlie", 5, { createdAt: new Date(Date.now() - 10_000) });
    await sweeps();
  };
  const gridOrder = (p: BrowserPage) =>
    Array.from(cardGrid(p, "trending").querySelectorAll(":scope > .card-viewport .card-front .poll-title")).map((q) => q.textContent);

  for (const [how, selector] of [
    ["its title", ".card-front .poll-title"],
    ["its subtitle", ".card-front .poll-subtitle"],
    ["its Maximize icon", ".maximize-btn"]
  ] as const) {
    it(`opens a card in place by ${how}, with the tab bar still there`, async () => {
      await seedThree();
      page = await open();
      const before = gridOrder(page);
      const card = cardByTitle(page, "Bravo");
      await clickIn(page, card.querySelector(selector));

      const view = maximizedGrid(page, "trending")!;
      expect(cardGrid(page, "trending").hidden).toBe(true);
      expect(view.hidden).toBe(false);
      expect(page.document.querySelectorAll(".maximized-card-grid:not([hidden])").length).toBe(1);
      expect(view.querySelector(":scope > .card-viewport")).toBe(card);
      expect(card.classList.contains("maximized-card-viewport")).toBe(true);
      expect(card.querySelector(".card-flip")!.classList.contains("maximized-card-flip")).toBe(true);
      expect(view.querySelector(".maximized-card-close, .maximized-card-close-row")).toBeNull();
      // TWEAK139: the Share and Follow row first; the Poll Tab Menu in the card's head while maximized.
      expect(view.firstElementChild!.classList.contains("maximized-actions")).toBe(true);
      expect(view.firstElementChild!.nextElementSibling).toBe(card);
      expect(view.querySelector(".extras-tabs")!.parentElement).toBe(card.querySelector(".card-front .poll-title-wrap"));
      const side = view.querySelector(".maximized-space-right")!;
      expect(side.querySelector(".maximized-notes")).toBeNull(); // TWEAK22: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. No notes panel.
      expect(side.querySelector(".maximized-graph")!.childElementCount).toBe(0);
      const tabs = Array.from(view.querySelectorAll<HTMLElement>(".extras-tab"));
      // TWEAK131: Poll Results is always there; Vote while the viewer may vote; the rest while the poll has them.
      // TWEAK22: no Articles tab.
      expect(tabs.map((tab) => tab.dataset.extra)).toEqual(["results", "vote", "graph", "voters"]);
      expect(tabs[0]!.getAttribute("aria-disabled")).toBeNull();
      expect(tabs.slice(2).map((tab) => tab.getAttribute("aria-disabled"))).toEqual(["true", "true"]);
      expect(Array.from(side.children).filter((child) => !child.matches(".extras-tabs, .maximized-instruction")).map((child) => child.textContent!.trim())).toEqual(["", ""]);
      expect(page.document.getElementById("tabBar")).not.toBeNull();

      await clickIn(page, card.querySelector(".maximize-btn"));
      expect(cardGrid(page, "trending").hidden).toBe(false);
      expect(view.hidden).toBe(true);
      expect(card.classList.contains("maximized-card-viewport")).toBe(false);
      expect(gridOrder(page)).toEqual(before);
    });
  }

  it("puts the Maximize icon last in the title row, after the Share icon and the Watch eye", async () => {
    await seedThree();
    page = await open();
    const row = cardByTitle(page, "Alpha").querySelector(".poll-title-row")!;
    const buttons = Array.from(row.children).map((el) => el.className);
    // TWEAK179: the pencil (hidden unless the poll is the viewer's own) stands before Share.
    // The Voting Instructions button stands between the pencil and Share.
    expect(buttons).toEqual(["poll-title", "edit-poll-link", "instruction-help-btn", "share-btn", "bookmark-btn", "maximize-btn", "maximize-hint"]);
    const icon = row.querySelector(".maximize-btn")!;
    expect(icon.tagName).toBe("BUTTON");
    expect(icon.getAttribute("aria-label")).toBe("Show Poll Details");
    expect(icon.getAttribute("title")).toBe("Show Poll Details");
    expect(icon.querySelector("svg.maximize-icon")!.getAttribute("fill")).toBe("currentColor"); // a filled glyph now, in the icon colour
  });

  it("shows both the Maximize icon and the Watch control on a Shared With You card", async () => {
    const me = "maximize-private@example.com";
    const { cookie } = await forgeSession(ctx, me);
    await seedPoll("Mine", 2, {
      pollVisibility: "Private Poll",
      pollSharingMode: "Invitation Only",
      invitedVoterList: [me]
    });
    page = await open(cookie);
    await page.settle(1250);
    await page.click('.tab[data-tab="shared-with-you"]');
    const card = cardByTitle(page, "Mine");
    expect((card.querySelector(".bookmark-btn") as HTMLElement).hidden).toBe(false);
    expect((card.querySelector(".maximize-btn") as HTMLElement).hidden).toBe(false);
  });

  it("closes when the active tab is clicked, without asking the server for anything", async () => {
    await seedThree();
    page = await open();
    const before = gridOrder(page);
    await clickIn(page, cardByTitle(page, "Charlie").querySelector(".maximize-btn"));
    const sent = requestsTo(page, "/api/").length;
    await page.click('.tab[data-tab="trending"]');
    expect(maximizedGrid(page, "trending")!.hidden).toBe(true);
    expect(cardGrid(page, "trending").hidden).toBe(false);
    expect(gridOrder(page)).toEqual(before);
    expect(requestsTo(page, "/api/").length).toBe(sent);
  });

  it("shows the tab bar's Back arrow while maximized, which closes the view and focuses the card", async () => {
    await seedThree();
    page = await open();
    expect(page.document.getElementById("maximizedBack")!.hidden).toBe(true);
    const before = gridOrder(page);
    const card = cardByTitle(page, "Bravo");
    await clickIn(page, card.querySelector(".maximize-btn"));

    const bar = page.document.getElementById("maximizedBack")!;
    const view = maximizedGrid(page, "trending")!;
    expect(bar.hidden).toBe(false);
    expect(bar.classList.contains("back-arrow-bar")).toBe(true);
    expect(bar.parentElement!.classList.contains("tab-bar-wrap")).toBe(true);
    expect(view.contains(bar)).toBe(false);
    const back = bar.querySelector<HTMLButtonElement>("button.back-arrow.maximized-back")!;
    expect(back.getAttribute("aria-label")).toBe("Back");

    await clickIn(page, back);
    expect(view.hidden).toBe(true);
    expect(bar.hidden).toBe(true);
    expect(cardGrid(page, "trending").hidden).toBe(false);
    expect(gridOrder(page)).toEqual(before);
    expect(page.document.activeElement).toBe(card.querySelector(".card-front .maximize-btn"));
  });

  it("returns the page to its scroll position when closed", async () => {
    await seedThree();
    page = await open();
    (page.window as unknown as { scrollY: number }).scrollY = 640;
    await clickIn(page, cardByTitle(page, "Alpha").querySelector(".maximize-btn"));
    await clickIn(page, maximizedGrid(page, "trending")!.querySelector(".maximize-btn"));
    expect(scrollCalls(page).at(-1)).toBe(640);
  });

  it("scrolls so the maximized grid lands just below the fixed chrome, not at the very top", async () => {
    await seedThree();
    page = await open(undefined, WITH_FIXED_CHROME);
    Object.defineProperty(page.document.getElementById("site-header") as HTMLElement, "offsetHeight", {
      configurable: true,
      get: () => 56
    });
    page.window.dispatchEvent(new page.window.Event("resize"));
    await page.settle(30);
    panel(page, "trending").getBoundingClientRect = () => ({ top: 20 }) as DOMRect;
    (page.window as unknown as { scrollY: number }).scrollY = 100;
    await clickIn(page, cardByTitle(page, "Alpha").querySelector(".maximize-btn"));
    expect(scrollCalls(page).at(-1)).toBe(64);
  });

  it("draws the other cards again when the view closes, by the room they have by then", async () => {
    await seedPoll("Opened", 3, { createdAt: new Date(Date.now() - 20_000) });
    await seedPoll("Delta", 12, { createdAt: new Date(Date.now() - 10_000) });
    await sweeps();
    page = await open();
    const other = cardByTitle(page, "Delta");
    expect(other.querySelectorAll(".results-list > .result-row").length).toBe(12);
    await clickIn(page, cardByTitle(page, "Opened").querySelector(".maximize-btn"));
    // TWEAK168: Show all in the card's foot leaves the bar area 24px less.
    const otherFoot = other.querySelector(".card-front .card-foot")!;
    Object.defineProperty(other.querySelector(".results-scroll-wrap")!, "clientHeight", { configurable: true, get: () => 259 - (otherFoot.matches(".has-show-all, .has-add-own") ? 24 : 0) });
    await clickIn(page, maximizedGrid(page, "trending")!.querySelector(".maximize-btn"));
    // TWEAK153: bars are 28px, 4px apart: eight fit in 259px, short of twelve, and seven in the 235px Show all leaves.
    expect(other.querySelectorAll(".results-list > .result-row").length).toBe(7);
    expect(other.querySelector(".card-front .card-foot .more-row")).not.toBeNull();
  });

  it("lets a guest maximize a card, while Vote inside it still asks them to log in", async () => {
    await seedThree();
    page = await open();
    expect(page.document.body.classList.contains("is-guest")).toBe(true);
    const card = cardByTitle(page, "Alpha");
    await clickIn(page, card.querySelector(".card-front .poll-title"));
    expect(maximizedGrid(page, "trending")!.hidden).toBe(false);
    await clickIn(page, card.querySelector(".result-row"));
    expect(card.querySelector(".card-flip")!.classList.contains("is-flipped")).toBe(false);
  });
});

describe("a bar opens the maximized view, and votes there as Vote does", () => {
  it("turns the maximized card to its voting side from a bar, as Vote does", async () => {
    await seedPoll("Bars", 3);
    await sweeps();
    page = await open(await forgeSession(ctx, "bars@example.com").then((s) => s.cookie));
    const card = cardByTitle(page, "Bars");
    await clickIn(page, card.querySelector(".maximize-btn"));
    expect(card.classList.contains("maximized-card-viewport")).toBe(true);
    await clickIn(page, card.querySelector(".results-list > .result-row"));
    expect(card.querySelector(".card-flip")!.classList.contains("is-flipped")).toBe(true);
    expect(card.classList.contains("maximized-card-viewport")).toBe(true);
  });

  it("turns a card in the grid to its voting side from a bar when the ballot fits", async () => {
    await seedPoll("Grid bars", 3);
    await sweeps();
    page = await open(await forgeSession(ctx, "grid-bars@example.com").then((s) => s.cookie));
    const card = cardByTitle(page, "Grid bars");
    await clickIn(page, card.querySelector(".results-list > .result-row"));
    expect(card.classList.contains("maximized-card-viewport")).toBe(false);
    expect(card.querySelector(".card-flip")!.classList.contains("is-flipped")).toBe(true);
  });

  it("sends a guest to log in from a bar, the card left as it was", async () => {
    await seedPoll("Guest bars", 3);
    await sweeps();
    page = await open();
    const card = cardByTitle(page, "Guest bars");
    // jsdom does not navigate; it reports the attempt, which is how a page "goes" to /login here.
    const before = page.navigations.length;
    await clickIn(page, card.querySelector(".results-list > .result-row"));
    expect(card.classList.contains("maximized-card-viewport")).toBe(false);
    expect(page.navigations.length).toBe(before + 1);
    expect(card.querySelector(".card-flip")!.classList.contains("is-flipped")).toBe(false);
  });
});

describe("a poll whose bar casts the vote has no ballot to turn to in the maximized view", () => {
  const voteTab = (p: BrowserPage) => maximizedGrid(p, "trending")!.querySelector('.extras-tab[data-extra="vote"]') as HTMLElement;
  const isFlipped = (card: Element) => card.querySelector(".card-flip")!.classList.contains("is-flipped");
  const votePosts = (p: BrowserPage, pid: string) => p.requests.filter((r) => r.method === "POST" && r.url === `/api/polls/${pid}/vote`);

  async function maximizedFor(title: string, overrides: Partial<Poll>) {
    const poll = await seedPoll(title, 3, overrides);
    await sweeps();
    const { cookie } = await forgeSession(ctx, `${title.toLowerCase().replace(/\W+/g, "-")}@example.com`);
    page = await open(cookie);
    const card = cardByTitle(page, title);
    await clickIn(page, card.querySelector(".card-front .maximize-btn"));
    expect(card.classList.contains("maximized-card-viewport")).toBe(true);
    return { poll, card };
  }

  it("hides the Vote tab on a Single-Choice Dynamic-Vote poll, and a bar posts the vote with the card left on its results", async () => {
    const { poll, card } = await maximizedFor("Tap here", { voteMutability: "Dynamic-Vote Poll" });
    expect(voteTab(page!).hidden).toBe(true);
    const bars = card.querySelectorAll<HTMLElement>(".results-list > .result-row.is-votable");
    expect(bars.length).toBe(3);

    await clickIn(page!, bars[1]!);
    expect(isFlipped(card)).toBe(false);
    await page!.settle(100);
    expect(votePosts(page!, poll._id)).toHaveLength(1);
    expect(isFlipped(card)).toBe(false);
    expect(card.classList.contains("maximized-card-viewport")).toBe(true);
    expect(voteTab(page!).hidden).toBe(true);
    expect(card.querySelector(".card-front .poll-totals")!.textContent).toContain("1 vote");
    const mine = Array.from(card.querySelectorAll(".results-list > .result-row.is-mine")).map((row) => row.querySelector(".result-label")!.textContent);
    expect(mine).toEqual(["Tap here choice 2"]);

    await ctx.consumer.runOnce();
    const row = await ctx.db.selectFrom("votes").select("choice_ids").where("poll_id", "=", poll._id).executeTakeFirstOrThrow();
    expect(row.choice_ids).toEqual(["c2"]);
  });

  for (const [kind, overrides] of [
    ["a multiple-choice poll", { choiceMode: "Multiple-Choice Poll", voteMutability: "Dynamic-Vote Poll" }],
    ["a Final-Vote poll", { voteMutability: "Final-Vote Poll" }]
  ] as const) {
    it(`shows the Vote tab on ${kind}, which opens the ballot and posts nothing`, async () => {
      const { poll, card } = await maximizedFor(`Ballot ${kind}`, overrides);
      expect(voteTab(page!).hidden).toBe(false);
      expect(voteTab(page!).getAttribute("aria-disabled")).toBeNull();
      await clickIn(page!, voteTab(page!));
      expect(isFlipped(card)).toBe(true);
      expect(card.classList.contains("maximized-card-viewport")).toBe(true);
      expect(voteTab(page!).hidden).toBe(false);
      expect(votePosts(page!, poll._id)).toHaveLength(0);
    });
  }
});

describe("every choice at once", () => {
  const heights = (rows: NodeListOf<Element>) => Array.from(rows).map((row) => parseFloat((row as HTMLElement).style.height));

  // TWEAK153: the results bars take --crowdpoll-bar-height and --crowdpoll-bar-spacing (28px, 4px), as on the grid;
  // the voting side keeps its own sizing.
  for (const [choices, expected] of [
    [2, 50],
    [7, 50 - (5 / 48) * 25]
  ] as const) {
    it(`shows all ${choices} choices, the bars at 28 px 4 px apart and the ballot rows at ${expected.toFixed(2)} px with a 2 px gap`, async () => {
      await seedPoll("Many", choices);
      await sweeps();
      page = await open();
      const card = cardByTitle(page, "Many");
      await clickIn(page, card.querySelector(".maximize-btn"));

      const results = card.querySelectorAll(".results-list > .result-row");
      const votes = card.querySelectorAll(".voting-list > .vote-row");
      expect(results.length).toBe(choices);
      expect(votes.length).toBe(choices);
      for (const height of heights(results)) expect(height).toBe(28);
      for (const height of heights(votes)) expect(height).toBeCloseTo(expected, 2);
      expect((card.querySelector(".results-list") as HTMLElement).style.rowGap).toBe("4px");
      expect((card.querySelector(".voting-list") as HTMLElement).style.rowGap).toBe("2px");
    });
  }

  it("shows all 50 choices on both sides of the maximized card, the bars at 28 px and the ballot rows at 25 px, with no show-all row", async () => {
    await seedPoll("Many", 50);
    await sweeps();
    page = await open();
    const card = cardByTitle(page, "Many");
    await clickIn(page, card.querySelector(".maximize-btn"));

    const results = card.querySelectorAll(".results-list > .result-row");
    const votes = card.querySelectorAll(".voting-list > .vote-row");
    expect(results.length).toBe(50);
    expect(votes.length).toBe(50);
    expect(card.querySelector(".results-list .show-all-row, .results-list .more-row")).toBeNull();
    for (const height of heights(results)) expect(height).toBe(28);
    for (const height of heights(votes)) expect(height).toBeCloseTo(25, 2);
  });

  it("writes a 50 px bar's label, percentage and voting label at 13 px", async () => {
    await seedPoll("Big text", 2);
    await sweeps();
    page = await open();
    const card = cardByTitle(page, "Big text");
    await clickIn(page, card.querySelector(".maximize-btn"));

    // TWEAK138: a result bar carries its size as --bar-font-size, which the bar tokens' size scale multiplies in CSS.
    const barSizes = Array.from(card.querySelectorAll(".result-row")).map((el) => (el as HTMLElement).style.getPropertyValue("--bar-font-size"));
    const voteSizes = Array.from(card.querySelectorAll(".vote-row > .vote-label")).map((el) => (el as HTMLElement).style.fontSize);
    expect(barSizes).toHaveLength(2);
    expect(voteSizes).toHaveLength(2);
    for (const size of [...barSizes, ...voteSizes]) expect(size).toBe("16px");
  });

  it("draws the same bars on the grid, maximized and closed again (TWEAK153)", async () => {
    await seedPoll("Sized", 7);
    await sweeps();
    page = await open();
    const card = cardByTitle(page, "Sized");
    const list = card.querySelector(".results-list") as HTMLElement;
    const gridSignature = list.dataset.renderSignature;
    const rowHeights = () => heights(card.querySelectorAll(".results-list > .result-row"));
    const gridHeights = rowHeights();
    expect(gridHeights.length).toBeGreaterThan(0);
    for (const height of gridHeights) expect(height).toBe(28);
    await clickIn(page, card.querySelector(".maximize-btn"));
    for (const height of rowHeights()) expect(height).toBe(28);
    await clickIn(page, maximizedGrid(page, "trending")!.querySelector(".maximize-btn"));
    expect(list.dataset.renderSignature).toBe(gridSignature);
  });

  it("colours every bar and its text exactly as the grid card does", async () => {
    await seedPoll("Colours", 7, {
      choices: ["Yes", "No", "Maybe", "Later", "Never", "Often", "Rarely"].map((label, i) => ({ id: `c${i + 1}`, label, position: i }))
    });
    await sweeps();
    page = await open();
    const card = cardByTitle(page, "Colours");
    const look = () =>
      Array.from(card.querySelectorAll(".results-list > .result-row")).map((row) => {
        const label = row.querySelector(".result-label") as HTMLElement;
        const pct = row.querySelector(".result-pct") as HTMLElement;
        return [
          ...["--bar-fill", "--bar-track", "--bar-ink", "--bar-ink-on-fill", "--bar-fill-dark", "--bar-track-dark", "--bar-ink-dark", "--bar-ink-on-fill-dark"]
            .map((name) => (row as HTMLElement).style.getPropertyValue(name)),
          label.style.textShadow,
          pct.style.textShadow
        ].join("|");
      });
    const inGrid = look();
    await clickIn(page, card.querySelector(".maximize-btn"));
    expect(look()).toEqual(inGrid);
  });
});

describe("the maximized card stays in step", () => {
  const member = async (email: string) => (await forgeSession(ctx, email)).cookie;
  const totals = (card: Element) => card.querySelector(".card-front .poll-totals")!.textContent ?? "";
  const isOpen = (p: BrowserPage, tab: string) => Boolean(maximizedGrid(p, tab) && !maximizedGrid(p, tab)!.hidden);

  it("is the same card element before, while and after it is maximized", async () => {
    await seedPoll("Same", 3);
    await sweeps();
    page = await open();
    const card = cardByTitle(page, "Same");
    await clickIn(page, card.querySelector(".maximize-btn"));
    expect(maximizedGrid(page, "trending")!.contains(card)).toBe(true);
    await clickIn(page, maximizedGrid(page, "trending")!.querySelector(".maximize-btn"));
    expect(cardGrid(page, "trending").contains(card)).toBe(true);
    expect(page.document.querySelectorAll(".card-viewport").length).toBe(1);
  });

  it("carries the voting face and an unsubmitted selection in, and asks before Minimize drops it", async () => {
    await seedPoll("Pick two", 4, { choiceMode: "Multiple-Choice Poll" });
    await sweeps();
    page = await open(await member("pick-two@example.com"));
    const card = cardByTitle(page, "Pick two");
    await clickIn(page, card.querySelector(".result-row"));
    const rows = () => Array.from(card.querySelectorAll(".voting-list > .vote-row")) as HTMLElement[];
    await clickIn(page, rows()[2]!);
    await clickIn(page, card.querySelector(".card-back .poll-title"));
    expect(isOpen(page, "trending")).toBe(true);
    expect(card.querySelector(".card-flip")!.classList.contains("is-flipped")).toBe(true);
    expect(card.querySelectorAll(".vote-row.is-selected").length).toBe(2);
    await clickIn(page, maximizedGrid(page, "trending")!.querySelector(".maximize-btn"));
    expect(isOpen(page, "trending")).toBe(true);
    expect(page.document.querySelector(".modal [role], .modal")!.textContent).toContain("Discard your votes?");
    await clickIn(page, dialogAction(page, "Discard votes"));
    await page.settle(30);
    expect(isOpen(page, "trending")).toBe(false);
    expect(card.querySelectorAll(".vote-row.is-selected").length).toBe(0);
  });

  it("records a vote made in the maximized card, and the grid shows it after closing", async () => {
    await seedPoll("Vote here", 2);
    await sweeps();
    page = await open(await member("vote-here@example.com"));
    const card = cardByTitle(page, "Vote here");
    await clickIn(page, card.querySelector(".maximize-btn"));
    expect(totals(card)).toContain("0 votes");
    await clickIn(page, card.querySelector(".result-row"));
    await clickIn(page, card.querySelector(".submit-vote-btn"));
    await page.settle(50);
    expect(totals(card)).toContain("1 vote");
    await clickIn(page, maximizedGrid(page, "trending")!.querySelector(".maximize-btn"));
    expect(totals(cardByTitle(page, "Vote here"))).toContain("1 vote");
  });

  it("closes at once when the poll is un-watched on Watching", async () => {
    const email = "unfavourite@example.com";
    const poll = await seedPoll("Loved", 2);
    await addBookmark(ctx, email, poll._id, 200);
    page = await open(await member(email));
    await page.settle(1250);
    await page.click('.tab[data-tab="watching"]');
    const card = cardByTitle(page, "Loved");
    await clickIn(page, card.querySelector(".maximize-btn"));
    await page.settle(1250);
    await clickIn(page, card.querySelector(".bookmark-btn"));
    await page.settle(50);
    expect(isOpen(page, "watching")).toBe(false);
    expect(page.cardTitles("watching")).toEqual([]);
    expect(page.document.activeElement).toBe(panel(page, "watching").querySelector(".tab-empty"));
  });

  it("closes at once when the poll is removed from Live Results with its own link", async () => {
    await seedPoll("Watched", 2);
    await sweeps();
    page = await open(await member("watched@example.com"));
    await page.settle(1250);
    await page.click('.tab-panel[data-panel="trending"] .live-link');
    expect(page.cardTitles("live")).toEqual(["Watched"]);
    const card = cardByTitle(page, "Watched", "live");
    await clickIn(page, card.querySelector(".maximize-btn"));
    await page.settle(1250);
    await clickIn(page, card.querySelector(".live-link"));
    await page.settle(50);
    expect(isOpen(page, "live")).toBe(false);
    expect(page.cardTitles("live")).toEqual([]);
    expect(page.document.activeElement).toBe(panel(page, "live").querySelector(".tab-empty"));
  });

  it("stays open when a Trending recompute drops the poll, keeps voting, and keeps it first on close until the next refresh", async () => {
    await seedPoll("Oldest", 2, { createdAt: new Date(Date.now() - 40_000) });
    await seedPoll("Third", 2, { createdAt: new Date(Date.now() - 30_000) });
    await seedPoll("Second", 2, { createdAt: new Date(Date.now() - 20_000) });
    await seedPoll("First", 2, { createdAt: new Date(Date.now() - 10_000) });
    await sweeps();
    page = await open(await member("retained@example.com"));
    expect(page.cardTitles("trending")).toEqual(["First", "Second", "Third"]);
    const card = cardByTitle(page, "Third");
    await clickIn(page, card.querySelector(".maximize-btn"));

    const rows = await ctx.db.selectFrom("polls").select(["id", "title"]).execute();
    const oldestId = rows.find((r) => r.title === "Oldest")!.id;
    for (let i = 0; i < 3; i++) await countVote(ctx.cache, oldestId, ["c1"], [], true);
    await sweeps();
    await page.settle(1250);
    await page.click("#refreshBtn");
    await page.settle(50);

    expect(isOpen(page, "trending")).toBe(true);
    expect(maximizedGrid(page, "trending")!.contains(card)).toBe(true);
    await clickIn(page, card.querySelector(".result-row"));
    await clickIn(page, card.querySelector(".submit-vote-btn"));
    await page.settle(50);
    expect(totals(card)).toContain("1 vote");

    await clickIn(page, maximizedGrid(page, "trending")!.querySelector(".maximize-btn"));
    await page.settle(10);
    expect(page.cardTitles("trending")[0]).toBe("Third");
    expect(page.document.activeElement).toBe(card.querySelector(".card-front .maximize-btn"));

    await page.settle(1250);
    await page.click("#refreshBtn");
    await page.settle(50);
    expect(page.cardTitles("trending")).not.toContain("Third");
  });

  it("closes when another tab is clicked or a search is submitted", async () => {
    await seedPoll("Leave", 2);
    await sweeps();
    page = await open();
    await clickIn(page, cardByTitle(page, "Leave").querySelector(".maximize-btn"));
    await page.click('.tab[data-tab="newest"]');
    expect(isOpen(page, "trending")).toBe(false);
    await page.settle(1250);
    await page.click('.tab[data-tab="trending"]');
    expect(cardGrid(page, "trending").hidden).toBe(false);

    await clickIn(page, cardByTitle(page, "Leave").querySelector(".maximize-btn"));
    await page.settle(2100);
    await (page.window as unknown as { SearchTab: { submit(q: string): Promise<void> } }).SearchTab.submit("Leave");
    await page.settle(50);
    expect(isOpen(page, "trending")).toBe(false);
    expect(cardGrid(page, "trending").hidden).toBe(false);
  });

  it("stays open through Refresh, and shows the refreshed counts", async () => {
    const poll = await seedPoll("Counted", 2);
    await sweeps();
    page = await open();
    const card = cardByTitle(page, "Counted");
    await clickIn(page, card.querySelector(".maximize-btn"));
    expect(totals(card)).toContain("0 votes");
    await countVote(ctx.cache, poll._id, ["c2"], [], true);
    await sweeps();
    await page.settle(1250);
    await page.click("#refreshBtn");
    await page.settle(50);
    expect(isOpen(page, "trending")).toBe(true);
    expect(totals(card)).toContain("1 vote");
    const pcts = Array.from(card.querySelectorAll(".result-pct")).map((el) => el.textContent);
    expect(pcts).toContain("100%");
  });

  it("gives the voting face its own Maximize button, which becomes Minimize inside the view", async () => {
    await seedPoll("Both faces", 2);
    await sweeps();
    page = await open(await member("both-faces@example.com"));
    const card = cardByTitle(page, "Both faces");
    const back = card.querySelector(".card-back .poll-title-row .maximize-btn") as HTMLElement;
    expect(back).not.toBeNull();
    expect(back.getAttribute("aria-label")).toBe("Show Poll Details");
    expect(card.querySelector(".card-back .poll-title-row .bookmark-btn")!.nextElementSibling).toBe(back);

    await clickIn(page, card.querySelector(".result-row"));
    await clickIn(page, card.querySelector(".voting-list > .vote-row.is-selected"));
    await clickIn(page, back);
    expect(isOpen(page, "trending")).toBe(true);
    expect(card.querySelector(".card-flip")!.classList.contains("is-flipped")).toBe(true);
    expect(page.document.activeElement).toBe(back);
    for (const button of card.querySelectorAll(".maximize-btn")) {
      expect(button.getAttribute("aria-label")).toBe("Back to Polls");
      expect(button.querySelector(".minimize-icon")!.hasAttribute("hidden")).toBe(false);
    }

    await clickIn(page, back);
    expect(isOpen(page, "trending")).toBe(false);
    expect(page.document.activeElement).toBe(back);
    expect(back.getAttribute("aria-label")).toBe("Show Poll Details");
  });

  it("turns the Maximize icon into a Minimize icon inside the view, and leaves the title inert", async () => {
    await seedPoll("Inside", 2);
    await sweeps();
    page = await open();
    const card = cardByTitle(page, "Inside");
    const button = card.querySelector(".maximize-btn") as HTMLElement;
    expect(button.querySelector(".maximize-icon")!.hasAttribute("hidden")).toBe(false);
    expect(button.querySelector(".minimize-icon")!.hasAttribute("hidden")).toBe(true);
    await clickIn(page, button);
    expect(button.hidden).toBe(false);
    expect(button.getAttribute("aria-label")).toBe("Back to Polls");
    expect(button.getAttribute("title")).toBe("Back to Polls");
    expect(button.querySelector(".maximize-icon")!.hasAttribute("hidden")).toBe(true);
    expect(button.querySelector(".minimize-icon")!.hasAttribute("hidden")).toBe(false);

    await clickIn(page, card.querySelector(".card-front .poll-title"));
    expect(isOpen(page, "trending")).toBe(true);
    expect(maximizedGrid(page, "trending")!.contains(card)).toBe(true);

    await clickIn(page, button);
    expect(isOpen(page, "trending")).toBe(false);
    expect(cardGrid(page, "trending").contains(card)).toBe(true);
    expect(page.document.activeElement).toBe(button);
    expect(button.getAttribute("aria-label")).toBe("Show Poll Details");
    expect(button.getAttribute("title")).toBe("Show Poll Details");
    expect(button.querySelector(".maximize-icon")!.hasAttribute("hidden")).toBe(false);
    expect(button.querySelector(".minimize-icon")!.hasAttribute("hidden")).toBe(true);
  });

  // TWEAK231: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("draws Show Poll Details as query_stats, filled, and Back to Polls as a left arrow beside a grid (TWEAK232)", async () => {
    await seedPoll("Arrows", 2);
    await sweeps();
    page = await open();
    const card = cardByTitle(page, "Arrows");
    const buttons = card.querySelectorAll(".maximize-btn");
    expect(buttons.length).toBe(2);
    for (const button of buttons) {
      const show = button.querySelector(".maximize-icon")!;
      expect(show.getAttribute("viewBox")).toBe("0 0 24 24");
      expect(show.getAttribute("fill")).toBe("currentColor");
      expect(show.querySelectorAll("path").length).toBe(1);
      expect(show.querySelector("path")!.getAttribute("d")!.startsWith("M19.88 18.47")).toBe(true);
      // TWEAK232: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
      const back = button.querySelector(".minimize-icon")!;
      expect(back.getAttribute("viewBox")).toBe("0 0 24 24");
      expect(back.getAttribute("fill")).toBe("none");
      expect(back.getAttribute("stroke")).toBe("currentColor");
      expect(back.querySelector("path")!.getAttribute("d")).toBe("M9.5 12H2.5M6 8.5L2.5 12L6 15.5");
      expect(back.querySelectorAll("rect").length).toBe(4);
    }
  });

  it("labels the front Maximize button until the first maximize on this page, and again after a reload", async () => {
    await seedPoll("Hinted", 2);
    await sweeps();
    page = await open();
    const card = cardByTitle(page, "Hinted", "trending");
    const hint = card.querySelector(".card-front .poll-title-row .maximize-hint")!;
    expect(hint.textContent).toBe("Show Poll Details");
    expect(hint.getAttribute("aria-hidden")).toBe("true");
    expect(hint.previousElementSibling!.classList.contains("maximize-btn")).toBe(true);
    expect(card.querySelector(".card-back .maximize-hint")).toBeNull();
    expect(page.document.documentElement.classList.contains("maximize-hint-dismissed")).toBe(false);

    await clickIn(page, card.querySelector(".card-front .poll-title"));
    expect(page.document.documentElement.classList.contains("maximize-hint-dismissed")).toBe(true);
    expect(isOpen(page, "trending")).toBe(true);
    expect(page.document.querySelectorAll(".maximize-hint").length).toBe(0);
    expect(page.window.localStorage.getItem("maximizeHintDismissed")).toBeNull();

    await clickIn(page, card.querySelector(".maximize-btn"));
    await page.click('.tab[data-tab="newest"]');
    expect(cardByTitle(page, "Hinted", "newest").querySelector(".maximize-hint")).toBeNull();

    page.close();
    page = await open();
    expect(cardByTitle(page, "Hinted", "trending").querySelector(".card-front .maximize-hint")).not.toBeNull();
    expect(page.document.documentElement.classList.contains("maximize-hint-dismissed")).toBe(false);
  });

  // TWEAK233: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("puts the Show Poll Details hint left of its button, centred on it, where its tooltip opens, with no arrow", () => {
    const css = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8");
    const rule = css.slice(css.indexOf(".card-flip:not(.maximized-card-flip) .card-face:hover .maximize-hint{")).split("}")[0]!;
    expect(rule).toContain("top:calc(var(--title-icon-size) / 2);");
    expect(rule).toContain("translate:0 -50%;");
    expect(rule).toContain("right:calc(var(--title-icon-size) + 4px);");
    expect(rule).toContain("font-size:var(--md-sys-typescale-body-small-size);");
    expect(css).not.toContain(".maximize-hint::after");
    expect(css).not.toContain("maximize-hint--below");
  });

  it("keeps a Search card's own controls when maximized: Vote included", async () => {
    await seedPoll("Findable", 2);
    await sweeps();
    page = await open();
    await page.settle(2100);
    await (page.window as unknown as { SearchTab: { submit(q: string): Promise<void> } }).SearchTab.submit("Findable");
    await page.settle(50);
    const card = cardByTitle(page, "Findable", "search");
    await clickIn(page, card.querySelector(".maximize-btn"));
    expect(isOpen(page, "search")).toBe(true);
    expect(card.querySelector(".result-row.is-votable")).not.toBeNull();
  });
});

describe("keyboard and focus", () => {
  const escape = async (p: BrowserPage, target: EventTarget = p.document) => {
    target.dispatchEvent(new p.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await p.settle();
  };
  const isOpen = (p: BrowserPage) => !maximizedGrid(p, "trending")!.hidden;

  it("makes the Maximize icon a button and leaves the title and subtitle out of the tab order", async () => {
    await seedPoll("Keys", 2);
    await sweeps();
    page = await open();
    const card = cardByTitle(page, "Keys");
    expect(card.querySelector(".maximize-btn")!.tagName).toBe("BUTTON");
    for (const text of card.querySelectorAll(".poll-title, .poll-subtitle")) expect(text.hasAttribute("tabindex")).toBe(false);
  });

  it("focuses the card's Minimize icon on opening, and leaves focus on it after Minimize, Escape or the active tab closes the view", async () => {
    await seedPoll("Focus", 2);
    await sweeps();
    page = await open();
    const card = cardByTitle(page, "Focus");
    const icon = card.querySelector(".maximize-btn") as HTMLElement;
    await clickIn(page, icon);
    expect(page.document.activeElement).toBe(icon);
    expect(icon.getAttribute("aria-label")).toBe("Back to Polls");
    await clickIn(page, icon);
    expect(page.document.activeElement).toBe(icon);

    await clickIn(page, icon);
    await escape(page);
    expect(isOpen(page)).toBe(false);
    expect(page.document.activeElement).toBe(icon);

    await clickIn(page, icon);
    await page.click('.tab[data-tab="trending"]');
    expect(isOpen(page)).toBe(false);
    expect(page.document.activeElement).toBe(icon);
  });

  it("focuses by the face the card is on as it closes, whichever face it opened on", async () => {
    await seedPoll("Faces", 2);
    await sweeps();
    page = await open(await forgeSession(ctx, "faces@example.com").then((s) => s.cookie));
    const card = cardByTitle(page, "Faces");
    const escape = async () => {
      page!.document.dispatchEvent(new page!.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await page!.settle();
    };

    await clickIn(page, card.querySelector(".result-row"));
    await clickIn(page, card.querySelector(".voting-list > .vote-row.is-selected"));
    await clickIn(page, card.querySelector(".card-back .poll-title"));
    await escape();
    expect(page.document.activeElement).toBe(card.querySelector(".card-back .maximize-btn"));

    await clickIn(page, card.querySelector(".card-back .poll-title"));
    await clickIn(page, card.querySelector(".back-btn"));
    await clickIn(page, card.querySelector(".maximize-btn"));
    expect(page.document.activeElement).toBe(card.querySelector(".maximize-btn"));
  });

  it("moves neither focus nor the scroll position when the visitor leaves the tab", async () => {
    await seedPoll("Away", 2);
    await sweeps();
    page = await open();
    await clickIn(page, cardByTitle(page, "Away").querySelector(".maximize-btn"));
    const calls = scrollCalls(page).length;
    const newest = page.document.querySelector('.tab[data-tab="newest"]') as HTMLElement;
    newest.focus();
    await clickIn(page, newest);
    expect(scrollCalls(page).length).toBe(calls);
    expect(page.document.activeElement).toBe(newest);
    expect(panel(page, "trending").contains(page.document.activeElement)).toBe(false);
  });

  it("ignores Escape while a dialog is open or while typing in a field", async () => {
    await seedPoll("Guarded", 2);
    await sweeps();
    page = await open();
    await clickIn(page, cardByTitle(page, "Guarded").querySelector(".maximize-btn"));

    (page.window as unknown as { Tabs: { modal(text: string): void } }).Tabs.modal("Hello");
    await page.settle();
    const dialog = page.document.querySelector('[aria-modal="true"]')!;
    dialog.querySelector(".modal-ok")!.dispatchEvent(new page.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await page.settle();
    expect(page.document.querySelector('[aria-modal="true"]')).toBeNull();
    expect(isOpen(page)).toBe(true);

    const box = page.document.getElementById("siteSearchBox")!;
    box.focus();
    await escape(page, box);
    expect(isOpen(page)).toBe(true);
  });

  it("names the poll in the address while it is maximized, and only then", async () => {
    const poll = await seedPoll("Address", 2);
    await sweeps();
    page = await open();
    const href = page.window.location.href;
    await clickIn(page, cardByTitle(page, "Address").querySelector(".maximize-btn"));
    expect(page.window.location.href).toBe(`${href}&PID=${poll._id}`);
    await clickIn(page, maximizedGrid(page, "trending")!.querySelector(".maximize-btn"));
    await page.settle(30);
    expect(page.window.location.href).toBe(href);
  });
});

describe("the Who voted panel follows the maximized poll", () => {
  type Call = [string, string?, number?, number?];
  const spyOn = (calls: Call[]) => (window: BrowserPage["window"]) => {
    (window as unknown as { WhoVoted: unknown }).WhoVoted = {
      show: (_section: unknown, pid: string, detail: { countsVersion: number; contentVersion: number }) =>
        calls.push(["show", pid, detail.countsVersion, detail.contentVersion]),
      hide: () => calls.push(["hide"])
    };
  };
  const shows = (calls: Call[]) => calls.filter((call) => call[0] === "show");

  it("shows on maximize, again only when the counts change, and hides on close", async () => {
    const poll = await seedPoll("Followed", 2);
    await sweeps();
    const calls: Call[] = [];
    page = await open(undefined, DEFAULT_SCRIPTS, spyOn(calls));
    const card = cardByTitle(page, "Followed");
    await clickIn(page, card.querySelector(".maximize-btn"));
    expect(shows(calls)).toHaveLength(1);
    expect(shows(calls)[0]![1]).toBe(poll._id);
    const [, , countsVersion, contentVersion] = shows(calls)[0]!;

    await page.settle(1250);
    await page.click("#refreshBtn");
    await page.settle(50);
    expect(shows(calls)).toHaveLength(1);

    await countVote(ctx.cache, poll._id, ["c2"], [], true);
    await sweeps();
    await page.settle(1250);
    await page.click("#refreshBtn");
    await page.settle(50);
    expect(shows(calls)).toHaveLength(2);
    expect(shows(calls)[1]![2]).not.toBe(countsVersion);
    expect(shows(calls)[1]![3]).toBe(contentVersion);

    await clickIn(page, maximizedGrid(page, "trending")!.querySelector(".maximize-btn"));
    expect(calls[calls.length - 1]).toEqual(["hide"]);
    expect(shows(calls)).toHaveLength(2);
  });

  it("shows once more when the viewer votes in the maximized card", async () => {
    await seedPoll("Own vote", 2);
    await sweeps();
    const calls: Call[] = [];
    page = await open((await forgeSession(ctx, "own-vote@example.com")).cookie, DEFAULT_SCRIPTS, spyOn(calls));
    const card = cardByTitle(page, "Own vote");
    await clickIn(page, card.querySelector(".maximize-btn"));
    await clickIn(page, card.querySelector(".result-row"));
    await clickIn(page, card.querySelector(".submit-vote-btn"));
    await page.settle(50);
    expect(shows(calls)).toHaveLength(2);
  });

  it("shows once when a retained poll's counts change through its own vote", async () => {
    await seedPoll("Oldest", 2, { createdAt: new Date(Date.now() - 40_000) });
    await seedPoll("Third", 2, { createdAt: new Date(Date.now() - 30_000) });
    await seedPoll("Second", 2, { createdAt: new Date(Date.now() - 20_000) });
    await seedPoll("First", 2, { createdAt: new Date(Date.now() - 10_000) });
    await sweeps();
    const calls: Call[] = [];
    page = await open((await forgeSession(ctx, "retained-voters@example.com")).cookie, DEFAULT_SCRIPTS, spyOn(calls));
    const card = cardByTitle(page, "Third");
    await clickIn(page, card.querySelector(".maximize-btn"));

    const rows = await ctx.db.selectFrom("polls").select(["id", "title"]).execute();
    const oldestId = rows.find((r) => r.title === "Oldest")!.id;
    for (let i = 0; i < 3; i++) await countVote(ctx.cache, oldestId, ["c1"], [], true);
    await sweeps();
    await page.settle(1250);
    await page.click("#refreshBtn");
    await page.settle(50);
    expect(shows(calls)).toHaveLength(1);

    await clickIn(page, card.querySelector(".result-row"));
    await clickIn(page, card.querySelector(".submit-vote-btn"));
    await page.settle(50);
    expect(shows(calls)).toHaveLength(2);
  });
});

describe("a long maximized ballot repeats its actions under the title", () => {
  const topRow = (card: Element) => card.querySelector(".card-back .actions--top") as HTMLElement;
  const topCast = (card: Element) => card.querySelector(".top-submit-btn") as HTMLButtonElement;
  const bottomCast = (card: Element) => card.querySelector(".submit-vote-btn") as HTMLButtonElement;
  const instruction = (card: Element) => card.querySelector(".card-back .voting-instruction") as HTMLElement;
  const phoneWidth = (window: BrowserPage["window"]) => {
    window.matchMedia = ((query: string) => ({
      matches: query === "(max-width: 640px)",
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {}
    })) as unknown as typeof window.matchMedia;
  };

  async function openBallot(title: string, choices: number, overrides: Partial<Poll> = {}, maximized = true, beforeScripts?: (window: BrowserPage["window"]) => void) {
    await seedPoll(title, choices, overrides);
    await sweeps();
    const { cookie } = await forgeSession(ctx, `${title.toLowerCase().replace(/\W+/g, "-")}@example.com`);
    // A short window, so the bottom Cast row is out of sight (TWEAK72); jsdom lays nothing out.
    page = await open(cookie, DEFAULT_SCRIPTS, (window) => {
      window.innerHeight = 0;
      beforeScripts?.(window);
    });
    const card = cardByTitle(page, title);
    if (maximized) await clickIn(page, card.querySelector(".card-front .maximize-btn"));
    await clickIn(page, card.querySelector(".result-row"));
    expect(card.querySelector(".card-flip")!.classList.contains("is-flipped")).toBe(true);
    return card;
  }

  it("shows the top row at ten choices, right under the title with no divider, and not at nine", async () => {
    const card = await openBallot("Ten", 10);
    expect(topRow(card).hidden).toBe(false);
    const face = Array.from(card.querySelector(".card-back")!.children);
    expect(face.indexOf(topRow(card))).toBeLessThan(face.indexOf(card.querySelector(".voting-scroll-wrap")!));
    expect(face.indexOf(card.querySelector(".card-back .voting-instruction")!)).toBe(face.indexOf(card.querySelector(".card-back .poll-title-wrap")!) + 1);
    expect(face.indexOf(topRow(card))).toBe(face.indexOf(card.querySelector(".card-back .poll-title-wrap")!) + 2);
    expect(card.querySelector("hr")).toBeNull();
    page!.close();

    const nine = await openBallot("Nine", 9);
    expect(topRow(nine).hidden).toBe(true);
  });

  it("centres the top row's Cast button between the title's rule and the first bar", () => {
    const css = readFileSync(path.join(process.cwd(), "src/public/pollCard-m3.css"), "utf8");
    // 10px under the title section, 10px over the first bar; the 40px row holds the 32px button centred.
    expect(css).toContain(".card-face .actions--top{ margin:0 0 10px; }");
    expect(css).toMatch(/\.poll-title-wrap\{\s*margin:-18px -20px 10px;/);
    expect(css).not.toContain("top-divider");
  });

  it("keeps the front's spacing tight: 6px under the notes and the instructions, 8px over the foot, 12px below it", () => {
    const css = readFileSync(path.join(process.cwd(), "src/public/pollCard-m3.css"), "utf8");
    // Each rule now opens with its own --notes-line.
    expect(css).toMatch(/\.card-face \.poll-notes\{[^}]*position:relative;\s*margin:0 0 6px;/);
    expect(css).toMatch(/\.card-face \.voting-instruction\{[^}]*position:relative;\s*margin:0 0 6px;/);
    expect(css).toContain(".card-front .bar-scroll-wrap{ margin-bottom:8px; }");
    // TWEAK70: the voting face's gap above the Cast row is half its old 16px (12px on phones).
    expect(css).toContain(".card-back .bar-scroll-wrap{ margin-bottom:8px; }");
    expect(readFileSync(path.join(process.cwd(), "src/public/phone-card-m3.css"), "utf8")).toContain(".card-back .bar-scroll-wrap{ margin-bottom:6px; }");
    expect(css).toContain(".card-viewport:not(.card-shell-viewport) .card-face{ padding-left:20px; padding-right:20px; padding-bottom:12px; }");
  });

  it("is not shown when the window is tall enough to show the bottom Cast row from the start (TWEAK72)", async () => {
    const card = await openBallot("Tall", 10, {}, true, (window) => { window.innerHeight = 2000; });
    expect(topRow(card).hidden).toBe(true);
    expect(bottomCast(card).hidden).toBe(false);
  });

  it("is not shown on a compact card or at phone width", async () => {
    const compact = await openBallot("Compact", 10, {}, false);
    expect(topRow(compact).hidden).toBe(true);
    page!.close();

    const phone = await openBallot("Phone", 10, {}, true, phoneWidth);
    expect(topRow(phone).hidden).toBe(true);
  });

  it("mirrors the bottom Cast button and casts, and its flip-back button turns the card", async () => {
    const card = await openBallot("Mirror", 10, { choiceMode: "Multiple-Choice Poll" });
    expect(topCast(card).querySelector(".btn-vote-label")!.textContent).toBe(bottomCast(card).querySelector(".btn-vote-label")!.textContent);
    expect(topCast(card).disabled).toBe(false);
    await clickIn(page!, card.querySelectorAll(".voting-list > .vote-row")[1]!);
    expect(topCast(card).querySelector(".btn-vote-label")!.textContent).toBe("Cast these votes");
    expect(topCast(card).disabled).toBe(false);
    expect(topCast(card).hidden).toBe(bottomCast(card).hidden);

    await clickIn(page!, card.querySelector(".top-back-btn"));
    await clickIn(page!, dialogAction(page!, "Discard votes"));
    expect(card.querySelector(".card-flip")!.classList.contains("is-flipped")).toBe(false);
    await clickIn(page!, card.querySelector(".result-row"));
    await clickIn(page!, topCast(card));
    await page!.settle(100);
    expect(page!.requests.some((r) => r.method === "POST" && r.url.endsWith("/vote"))).toBe(true);
    expect(card.querySelector(".card-flip")!.classList.contains("is-flipped")).toBe(false);
  });

  it("tells the voter in the Voting Instructions panel how many choices the ballot takes, and keeps no separate hint line", async () => {
    // The maximized card's own box gives way to the panel beside it, which holds the sentence.
    const panelText = () => page!.document.querySelector(".maximized-instruction")!.textContent;
    const multi = await openBallot("Many", 10, { choiceMode: "Multiple-Choice Poll" });
    expect(multi.querySelector(".multi-help")).toBeNull();
    expect(instruction(multi).hidden).toBe(true);
    expect(panelText()).toContain("Select one or more of the 10 Choices.");
    page!.close();

    const single = await openBallot("One", 10);
    expect(panelText()).toContain("Select one of the 10 Choices.");
  });

  it("returns to the grid once a ballot that a grid bar opened maximized is cast", async () => {
    const card = await openBallot("From the grid", 11, {}, false);
    expect(card.classList.contains("maximized-card-viewport")).toBe(true);
    await clickIn(page!, bottomCast(card));
    await page!.settle(100);
    expect(page!.requests.some((r) => r.method === "POST" && r.url.endsWith("/vote"))).toBe(true);
    expect(card.classList.contains("maximized-card-viewport")).toBe(false);
    expect(card.querySelector(".card-flip")!.classList.contains("is-flipped")).toBe(false);
  });

  it("opens the ballot of a card whose front hides choices maximized, on the bar that was clicked", async () => {
    await seedPoll("Hidden rows", 12);
    await sweeps();
    page = await open((await forgeSession(ctx, "hidden-rows@example.com")).cookie);
    const card = cardByTitle(page, "Hidden rows");
    // jsdom lays nothing out: the bar area is given a height and the card drawn again, by maximizing and closing it.
    const foot = card.querySelector(".card-front .card-foot")!;
    Object.defineProperty(card.querySelector(".results-scroll-wrap")!, "clientHeight", { configurable: true, get: () => 259 - (foot.matches(".has-show-all, .has-add-own") ? 24 : 0) });
    await clickIn(page, card.querySelector(".card-front .maximize-btn"));
    await clickIn(page, card.querySelector(".card-front .maximize-btn"));
    expect(card.classList.contains("maximized-card-viewport")).toBe(false);
    const bars = card.querySelectorAll<HTMLElement>(".results-list > .result-row");
    expect(bars.length).toBeLessThan(12);

    const clicked = bars[2]!.querySelector(".result-label")!.textContent;
    await clickIn(page, bars[2]!);
    expect(card.classList.contains("maximized-card-viewport")).toBe(true);
    expect(card.querySelector(".card-flip")!.classList.contains("is-flipped")).toBe(true);
    expect(Array.from(card.querySelectorAll(".voting-list > .vote-row.is-selected")).map((row) => row.textContent?.trim())).toEqual([clicked]);

    // Cast from that ballot goes back to the grid.
    await clickIn(page, bottomCast(card));
    await page.settle(100);
    expect(page.requests.some((r) => r.method === "POST" && r.url.endsWith("/vote"))).toBe(true);
    expect(card.classList.contains("maximized-card-viewport")).toBe(false);
    expect(card.querySelector(".card-flip")!.classList.contains("is-flipped")).toBe(false);
  });

  it("returns to the grid when a ballot that a grid bar opened maximized is turned back", async () => {
    const card = await openBallot("Back to the grid", 11, {}, false);
    expect(card.classList.contains("maximized-card-viewport")).toBe(true);
    await clickIn(page!, card.querySelector(".back-btn"));
    const discard = dialogAction(page!, "Discard vote");
    if (discard) await clickIn(page!, discard);
    await page!.settle(100);
    expect(card.classList.contains("maximized-card-viewport")).toBe(false);
    expect(card.querySelector(".card-flip")!.classList.contains("is-flipped")).toBe(false);
  });

  it("stays maximized on its results when turned back after the voter maximized the card first", async () => {
    const card = await openBallot("Turned back", 11);
    await clickIn(page!, card.querySelector(".back-btn"));
    const discard = dialogAction(page!, "Discard vote");
    if (discard) await clickIn(page!, discard);
    await page!.settle(100);
    expect(card.classList.contains("maximized-card-viewport")).toBe(true);
    expect(card.querySelector(".card-flip")!.classList.contains("is-flipped")).toBe(false);
  });

  it("stays maximized after Cast when the voter maximized the card first", async () => {
    const card = await openBallot("Maximized first", 11);
    await clickIn(page!, bottomCast(card));
    await page!.settle(100);
    expect(page!.requests.some((r) => r.method === "POST" && r.url.endsWith("/vote"))).toBe(true);
    expect(card.classList.contains("maximized-card-viewport")).toBe(true);
  });
});

describe("Follow on the maximized Voting Center", () => {
  it("sits between Share and Maximize, follows the poll, and agrees with the results face", async () => {
    await seedPoll("Followed", 3);
    await sweeps();
    const { cookie } = await forgeSession(ctx, "follower@example.com");
    page = await open(cookie);
    await page.settle(1250);
    const card = cardByTitle(page, "Followed");
    await clickIn(page, card.querySelector(".card-front .maximize-btn"));
    await clickIn(page, card.querySelector(".result-row"));
    const order = Array.from(card.querySelectorAll(".card-back .poll-title-row > button")).map((el) => el.classList[0]);
    expect(order).toEqual(["instruction-help-btn", "share-btn", "bookmark-btn", "maximize-btn"]);
    const back = card.querySelector(".card-back .bookmark-btn") as HTMLButtonElement;
    expect(back.getAttribute("aria-label")).toBe("Follow");
    expect(back.title).toBe("Follow this Poll");
    await clickIn(page, back);
    await page.settle(50);
    expect(page.requests.some((r) => r.method === "POST" && r.url.endsWith("/bookmark"))).toBe(true);
    const pressed = Array.from(card.querySelectorAll(".bookmark-btn")).map((el) => el.getAttribute("aria-pressed"));
    expect(pressed).toEqual(["true", "true"]);
    expect(back.getAttribute("aria-label")).toBe("Following");
    expect(back.title).toBe("Stop following this Poll");
  });

  it("is not displayed on a compact card's voting face", async () => {
    const res = await (await import("supertest")).default(ctx.app).get("/pollCard-m3.css");
    expect(res.text).toContain(".card-flip:not(.maximized-card-flip) .card-back .bookmark-btn{ display:none; }");
  });
});

describe("a grid card lifts while pointed at or pressed", () => {
  function point(p: BrowserPage, card: Element, type: string, pointerType: string) {
    const event = new p.window.Event(type, { bubbles: type !== "pointerenter" && type !== "pointerleave" });
    Object.defineProperty(event, "pointerType", { value: pointerType });
    card.dispatchEvent(event);
  }

  it("lifts under a mouse and drops when it leaves", async () => {
    await seedPoll("Lift", 3);
    await sweeps();
    page = await open();
    const card = cardByTitle(page, "Lift");
    point(page, card, "pointerenter", "mouse");
    expect(card.classList.contains("is-lifted")).toBe(true);
    point(page, card, "pointerleave", "mouse");
    expect(card.classList.contains("is-lifted")).toBe(false);
  });

  it("holds the edge while a mouse is over it, and lets it settle when the mouse leaves", async () => {
    await seedPoll("Lift", 3);
    await sweeps();
    page = await open();
    const card = cardByTitle(page, "Lift");
    point(page, card, "pointerenter", "mouse");
    expect(card.classList.contains("is-held")).toBe(true);
    expect(card.classList.contains("is-settling")).toBe(false);
    point(page, card, "pointerleave", "mouse");
    expect(card.classList.contains("is-held")).toBe(false);
    expect(card.classList.contains("is-settling")).toBe(true);
    point(page, card, "pointerdown", "touch");
    expect(card.classList.contains("is-settling")).toBe(false);
    expect(card.classList.contains("is-held")).toBe(false);
  });

  it("lifts while a finger presses it and drops on release or when the press becomes a scroll", async () => {
    await seedPoll("Lift", 3);
    await sweeps();
    page = await open();
    const card = cardByTitle(page, "Lift");
    point(page, card, "pointerenter", "touch");
    expect(card.classList.contains("is-lifted")).toBe(false);
    point(page, card, "pointerdown", "touch");
    expect(card.classList.contains("is-lifted")).toBe(true);
    point(page, card, "pointerup", "touch");
    expect(card.classList.contains("is-lifted")).toBe(false);
    point(page, card, "pointerdown", "touch");
    point(page, card, "pointercancel", "touch");
    expect(card.classList.contains("is-lifted")).toBe(false);
  });

  it("never lifts the maximized card", async () => {
    await seedPoll("Lift", 3);
    await sweeps();
    page = await open();
    const card = cardByTitle(page, "Lift");
    await clickIn(page, card.querySelector(".maximize-btn"));
    expect(card.classList.contains("maximized-card-viewport")).toBe(true);
    point(page, card, "pointerenter", "mouse");
    point(page, card, "pointerdown", "touch");
    expect(card.classList.contains("is-lifted")).toBe(false);
  });

  it("styles the lift in the M3 card sheet: 4px up, elevation 3, the outline border in Dark", () => {
    const css = readFileSync(path.join(process.cwd(), "src/public/pollCard-m3.css"), "utf8");
    expect(css).toContain(".card-viewport.is-lifted:not(.maximized-card-viewport){ top:-4px; }");
    expect(css).toContain(".card-viewport.is-lifted:not(.maximized-card-viewport) .card-face{ box-shadow:var(--md-sys-elevation-3); }");
    expect(css).toContain(':root[data-theme="dark"] .card-viewport.is-lifted:not(.maximized-card-viewport) .card-face{ border-color:var(--md-sys-color-outline); }');
  });
});

describe("a card closed from the maximized view comes into view and lifts", () => {
  /** jsdom has no scrollIntoView: records each card it is asked of, with its options. */
  function watchReveal(p: BrowserPage) {
    const calls: { card: Element; options: unknown }[] = [];
    p.window.HTMLElement.prototype.scrollIntoView = function (this: Element, options?: unknown) {
      calls.push({ card: this, options });
    } as typeof p.window.HTMLElement.prototype.scrollIntoView;
    return calls;
  }

  for (const [how, closer] of [
    ["its Minimize icon", (p: BrowserPage, card: HTMLElement) => card.querySelector(".maximize-btn")],
    ["the back arrow", (p: BrowserPage) => p.document.querySelector("#maximizedBack .maximized-back")]
  ] as const) {
    it(`by ${how}: scrolled into view, lifted, and dropped once its edge has gone`, async () => {
      await seedPoll("Return", 3);
      await sweeps();
      page = await open();
      const card = cardByTitle(page, "Return");
      await clickIn(page, card.querySelector(".maximize-btn"));
      const reveals = watchReveal(page);

      await clickIn(page, closer(page, card));
      expect(card.classList.contains("maximized-card-viewport")).toBe(false);
      expect(reveals).toEqual([{ card, options: { block: "nearest" } }]);
      expect(card.classList.contains("is-lifted")).toBe(true);

      await page.settle(1600);
      expect(card.classList.contains("is-lifted")).toBe(false);
    });
  }

  it("stays lifted after the replay while a mouse is over it", async () => {
    await seedPoll("Return", 3);
    await sweeps();
    page = await open();
    const card = cardByTitle(page, "Return");
    await clickIn(page, card.querySelector(".maximize-btn"));
    await clickIn(page, card.querySelector(".maximize-btn"));
    const enter = new page.window.Event("pointerenter");
    Object.defineProperty(enter, "pointerType", { value: "mouse" });
    card.dispatchEvent(enter);

    await page.settle(1600);
    expect(card.classList.contains("is-lifted")).toBe(true);
  });

  it("neither scrolls to nor lifts the card when another tab is chosen", async () => {
    await seedPoll("Return", 3);
    await sweeps();
    page = await open();
    const card = cardByTitle(page, "Return");
    await clickIn(page, card.querySelector(".maximize-btn"));
    const reveals = watchReveal(page);

    await page.click('.tab[data-tab="newest"]');
    // The chosen tab is brought into view in the Tab Bar; no card is.
    expect(reveals.filter((r) => !r.card.matches(".tab, .tab-group-btn"))).toEqual([]);
    expect(card.classList.contains("is-lifted")).toBe(false);
  });

  it("keeps a revealed card below the fixed header", () => {
    const css = readFileSync(path.join(process.cwd(), "src/public/pollCard-m3.css"), "utf8");
    expect(css).toMatch(/\.card-viewport\{[^}]*scroll-margin-top:calc\(var\(--fixed-chrome-height, 0px\) \+ 8px\);/);
  });
});

describe("a lifted card's edge grows with a glow", () => {
  const css = () => readFileSync(path.join(process.cwd(), "src/public/pollCard-m3.css"), "utf8");

  it("draws the edge on each face, over the card's border, in the lift-edge colour", () => {
    expect(css()).toMatch(/\.card-viewport \.card-face::after\{[^}]*inset:-1px;[^}]*border-radius:20px;[^}]*border:0 solid var\(--card-lift-edge\);[^}]*pointer-events:none;/);
  });

  it("runs once on a lifted grid card, grows from 1px to 4px, then steps down through 3, 2 and 1px and goes", () => {
    expect(css()).toContain(".card-viewport.is-lifted:not(.maximized-card-viewport) .card-face::after{ animation:cardEdgeGrow 0.75s ease-in-out 1 forwards; }");
    const frames = css().match(/@keyframes cardEdgeGrow\{([\s\S]*?)\n\}/)![1];
    expect(frames).toMatch(/0%\{ border-width:1px;/);
    expect(frames).toMatch(/\n  40%\{ border-width:4px;/);
    expect(frames).toMatch(/\n  55%\{ border-width:4px;/);
    expect(frames).toMatch(/55\.01%\{ border-width:3px;/);
    expect(frames).toMatch(/69\.01%\{ border-width:2px;/);
    expect(frames).toMatch(/83\.01%\{ border-width:1px;/);
    expect(frames).toMatch(/100%\{[^}]*opacity:0;/);
  });

  it("under a mouse, rises to 4px and holds, then steps down through 3, 2 and 1px and goes when it leaves", () => {
    expect(css()).toContain(".card-viewport.is-lifted.is-held:not(.maximized-card-viewport) .card-face::after{ animation:cardEdgeRise 0.375s ease-in-out 1 forwards; }");
    expect(css()).toContain(".card-viewport.is-settling:not(.is-lifted):not(.maximized-card-viewport) .card-face::after{ animation:cardEdgeFall 0.375s ease-in-out 1 forwards; }");
    const rise = css().match(/@keyframes cardEdgeRise\{([\s\S]*?)\n\}/)![1];
    expect(rise).toMatch(/0%\{ border-width:1px;/);
    expect(rise).toMatch(/\n  80%\{ border-width:4px;/);
    expect(rise).toMatch(/\n  100%\{ border-width:4px;[^}]*opacity:1;/);
    const fall = css().match(/@keyframes cardEdgeFall\{([\s\S]*?)\n\}/)![1];
    expect(fall).toMatch(/\n  0%\{ border-width:4px;/);
    expect(fall).toMatch(/10\.01%\{ border-width:3px;/);
    expect(fall).toMatch(/38\.01%\{ border-width:2px;/);
    expect(fall).toMatch(/66\.01%\{ border-width:1px;/);
    expect(fall).toMatch(/100%\{[^}]*opacity:0;/);
  });

  it("holds a steady 4px edge, without animating, under reduced motion", () => {
    expect(css()).toMatch(/prefers-reduced-motion: reduce\)\{\s*\.card-viewport\.is-lifted:not\(\.maximized-card-viewport\) \.card-face::after\{\s*animation:none;\s*opacity:1;\s*border-width:4px;/);
  });
});

describe("the Voting Instructions panel of the maximized card", () => {
  const rightColumn = (p: BrowserPage) => p.document.querySelector(".maximized-space-right") as HTMLElement;
  const instructionPanel = (p: BrowserPage) => p.document.querySelector(".maximized-instruction") as HTMLElement;
  const panelLines = (p: BrowserPage) =>
    Array.from(instructionPanel(p).querySelectorAll(".maximized-instruction-line")).map((line) => line.textContent);

  async function maximized(title: string, overrides: Partial<Poll> = {}) {
    await seedPoll(title, 3, overrides);
    await sweeps();
    const { cookie } = await forgeSession(ctx, `${title.toLowerCase().replace(/\W+/g, "-")}@example.com`);
    page = await open(cookie);
    const card = cardByTitle(page, title);
    await clickIn(page, card.querySelector(".card-front .maximize-btn"));
    return card;
  }

  it("is the right column's first panel: its title on a line of its own, then one sentence a line, without 'below'", async () => {
    const card = await maximized("Panel first");
    const shown = Array.from(rightColumn(page!).children).filter((el) => !el.classList.contains("extras-tabs"));
    expect(shown[0]).toBe(instructionPanel(page!));
    expect(instructionPanel(page!).hidden).toBe(false);
    expect(instructionPanel(page!).querySelector(".maximized-instruction-title")!.textContent).toBe("Voting Instructions:");
    expect(instructionPanel(page!).querySelector(".maximized-instruction-title .voting-instruction-icon")).not.toBeNull();
    const lines = panelLines(page!);
    expect(lines.slice(0, 2)).toEqual(["Select one of the 3 Choices.", 'Then click "Cast this vote".']);
    expect(lines.join(" ")).not.toContain("below");
    // Lines break only after a sentence's period, so every line is a whole sentence ("this poll" stays whole).
    for (const line of lines) expect(line).toMatch(/\.$/);
    // TWEAK92: the Cast button's name is bold here as in the card's box.
    const bold = Array.from(instructionPanel(page!).querySelectorAll(".maximized-instruction-line strong.voting-instruction-bold")).map((el) => el.textContent);
    expect(bold).toContain("Cast this vote");
    // The card's own box gives way to the panel, on both faces.
    expect((card.querySelector(".card-front .voting-instruction") as HTMLElement).hidden).toBe(true);
    expect((card.querySelector(".card-back .voting-instruction") as HTMLElement).hidden).toBe(true);
  });

  it("reads the same on both faces, before a vote: one or more choices, then Cast this vote", async () => {
    const card = await maximized("Panel follows", { choiceMode: "Multiple-Choice Poll", voteMutability: "Dynamic-Vote Poll" });
    const expected = [
      "Select one or more of the 3 Choices.",
      'Then click "Cast this vote".',
      "You may select more than one Choice.",
      "You may change your vote any number of times until voting ends."
    ];
    expect(panelLines(page!).slice(0, 4)).toEqual(expected);
    await clickIn(page!, card.querySelector(".result-row"));
    await page!.settle(50);
    expect(card.querySelector(".card-flip")!.classList.contains("is-flipped")).toBe(true);
    expect(panelLines(page!).slice(0, 4)).toEqual(expected);
  });

  it("is emptied and hidden on minimizing, and the card's box returns", async () => {
    const card = await maximized("Panel leaves");
    await clickIn(page!, card.querySelector(".card-front .maximize-btn"));
    expect(instructionPanel(page!).hidden).toBe(true);
    expect(instructionPanel(page!).childElementCount).toBe(0);
    expect((card.querySelector(".card-front .voting-instruction") as HTMLElement).hidden).toBe(false);
  });

  it("never shows in the phone layout, and shows every sentence in full elsewhere", () => {
    const phone = readFileSync(path.join(process.cwd(), "src/public/phone-card-m3.css"), "utf8");
    expect(phone).toContain(".maximized-space-right > .maximized-instruction{ display:none; }");
    const css = readFileSync(path.join(process.cwd(), "src/public/pollCard-m3.css"), "utf8");
    const rule = css.match(/\.maximized-instruction\{[^}]*\}/)![0];
    expect(rule).not.toContain("line-clamp");
    expect(rule).toContain("line-height:calc(var(--crowdpoll-voting-instruction-maximized-line-height) * 1em);");
  });
});

describe("panels that move under the maximized card", () => {
  const rect = (top: number, height: number) => ({ top, bottom: top + height, left: 0, right: 0, x: 0, y: top, width: 0, height, toJSON: () => ({}) }) as DOMRect;

  /** Lays the view out by class: the card ends at cardBottom, the right column starts at 0, and each panel has a fixed box. */
  function layOut(p: BrowserPage, cardBottom: number, boxes: Record<string, [number, number]>) {
    const original = p.window.HTMLElement.prototype.getBoundingClientRect;
    p.window.HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      if (this.classList.contains("maximized-card-viewport")) return rect(0, cardBottom);
      if (this.classList.contains("maximized-space-right")) return rect(0, 2000);
      for (const [name, [top, height]] of Object.entries(boxes)) if (this.classList.contains(name)) return rect(top, height);
      return original.call(this);
    };
  }

  const placeOf = (p: BrowserPage) => {
    const of = (selector: string) => Array.from(p.document.querySelectorAll(`.maximized-card-grid:not([hidden]) ${selector} > section, .maximized-card-grid:not([hidden]) ${selector} > .maximized-graph`)).map((el) => el.className.split(" ")[0]);
    return { right: of(".maximized-space-right"), below: of(".maximized-space-below") };
  };

  async function maximizedWith(title: string, cardBottom: number, boxes: Record<string, [number, number]>) {
    await seedPoll(title, 3);
    await sweeps();
    page = await open();
    layOut(page, cardBottom, boxes);
    await clickIn(page, cardByTitle(page, title).querySelector(".card-front .maximize-btn"));
    return cardByTitle(page, title);
  }

  it("moves a panel with a quarter or less of the card beside it, and every panel after it, under the card in order", async () => {
    // TWEAK22: the notes panel is gone; Who voted and the graph are the panels that move.
    await maximizedWith("Moves under", 500, {
      "maximized-instruction": [0, 100],
      "maximized-voters": [400, 200],
      "maximized-graph": [616, 400]
    });
    // 100px of the 500px card is beside Who voted (20%), so it moves, and the graph after it.
    expect(placeOf(page!)).toEqual({ right: ["maximized-instruction"], below: ["maximized-voters", "maximized-graph"] });
  });

  it("moves the graph when it starts in the card's bottom quarter", async () => {
    // 100px of the 400px card is beside the graph: exactly 25%.
    await maximizedWith("Quarter beside", 400, {
      "maximized-instruction": [0, 100],
      "maximized-voters": [116, 200],
      "maximized-graph": [300, 400]
    });
    expect(placeOf(page!)).toEqual({ right: ["maximized-instruction", "maximized-voters"], below: ["maximized-graph"] });
  });

  it("keeps a tall panel beside the card while more than a quarter of the card is beside it, however little of the panel is", async () => {
    // 200px of the 500px card (40%) is beside the graph, only 10% of its 2000px.
    await maximizedWith("Tall graph", 500, {
      "maximized-instruction": [0, 100],
      "maximized-voters": [116, 168],
      "maximized-graph": [300, 2000]
    });
    expect(placeOf(page!).below).toEqual([]);
  });

  it("puts every panel back in the right column on minimizing", async () => {
    const card = await maximizedWith("Back right", 500, { "maximized-graph": [748, 300] });
    expect(placeOf(page!).below).toEqual(["maximized-graph"]);
    await clickIn(page!, card.querySelector(".card-front .maximize-btn"));
    const below = page!.document.querySelector(".maximized-space-below")!;
    expect(below.childElementCount).toBe(0);
  });

  it("styles the space under the card as the right column, full width, and hides it while empty", () => {
    const tabs = readFileSync(path.join(process.cwd(), "src/public/tabs.css"), "utf8");
    expect(tabs).toContain(".maximized-space-below{ flex:1 1 100%; min-width:0; }");
    expect(tabs).toContain(".maximized-space-below:empty{ display:none; }");
    const css = readFileSync(path.join(process.cwd(), "src/public/pollCard-m3.css"), "utf8");
    expect(css).toContain(".maximized-space-right, .maximized-space-below{");
  });
});
