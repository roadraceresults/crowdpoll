/**
 * The first-vote hint: an account that has never voted (`everVoted` on `GET /api/me`) sees, on one card at a time,
 * how to vote; it goes at the first vote or when closed, for the life of the page.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll, polls } from "./helpers/poll-fixtures.js";
import { openPage, type BrowserPage, ON_TRENDING } from "./helpers/browser.js";
import { upsertRelation } from "../src/polls/userPolls.js";
import { castVote } from "../src/votes/votePath.js";
import { newestSweep, trendingSweep } from "../src/polls/sweeps.js";
import type { Poll } from "../src/polls/store.js";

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
  const email = `hint${users++}@example.com`;
  const forged = await forgeSession(ctx, email);
  return { ...forged, email };
}

async function seed(viewer: { email: string } | null, title: string, overrides: Partial<Poll> = {}): Promise<Poll> {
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
  if (viewer) await upsertRelation(ctx.db, viewer.email, poll._id, "linked");
  return poll;
}

async function openShared(cookie: string, options: { query?: string; touchOnly?: boolean } = {}): Promise<BrowserPage> {
  const opened = await openPage(ctx, "index.html", {
    cookie,
    url: options.query ? `http://localhost/?tab=shared-with-you${options.query}` : ON_TRENDING,
    beforeScripts: (window) => {
      Object.defineProperty(window, "scrollY", { value: 0, writable: true, configurable: true });
      window.scrollTo = (() => {}) as typeof window.scrollTo;
      if (!options.touchOnly) return;
      const base = window.matchMedia ? window.matchMedia.bind(window) : null;
      window.matchMedia = ((query: string) => {
        if (query === "(pointer: coarse)") return { matches: true, media: query, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {} };
        if (query === "(any-pointer: fine)") return { matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {} };
        return base ? base(query) : { matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {} };
      }) as typeof window.matchMedia;
    }
  });
  if (!options.query) await opened.click('.tab[data-tab="shared-with-you"]');
  await opened.settle(50);
  return opened;
}

const panel = (p: BrowserPage) => p.document.querySelector('.tab-panel[data-panel="shared-with-you"]')!;
const grid = (p: BrowserPage) => panel(p).querySelector<HTMLElement>(".card-grid")!;
const hints = (p: BrowserPage) => Array.from(p.document.querySelectorAll<HTMLElement>(".first-vote-hint"));
const titleOf = (card: Element | null) => card?.querySelector(".card-front .poll-title")?.textContent ?? null;
const hintedTitle = (p: BrowserPage) => titleOf(hints(p)[0]?.closest(".card-viewport") ?? null);

/** The first card of the grid, in its order, whose bars can be pressed to vote. */
function firstVotable(p: BrowserPage): HTMLElement | null {
  return Array.from(grid(p).querySelectorAll<HTMLElement>(".card-viewport")).find((card) => card.querySelector(".results-list > .result-row.is-votable")) ?? null;
}

describe("the first-vote hint", () => {
  it("is on the first card of the tab shown whose bars vote, and on no other", async () => {
    const viewer = await person();
    await seed(viewer, "Closed", { pollState: "CLOSED" });
    await seed(viewer, "Open one");
    await seed(viewer, "Open two");
    await seed(viewer, "Closed too", { pollState: "CLOSED" });
    page = await openShared(viewer.cookie);
    expect(page.cardTitles("shared-with-you")).toHaveLength(4);
    expect(hints(page)).toHaveLength(1);
    const card = hints(page)[0]!.closest(".card-viewport");
    expect(card).toBe(firstVotable(page));
    expect(["Open one", "Open two"]).toContain(titleOf(card));
    expect(hints(page)[0]!.getAttribute("role")).toBe("note");
    expect(hints(page)[0]!.querySelector(".first-vote-hint-text")!.textContent).toBe("Click a choice to vote");
    expect(hints(page)[0]!.textContent).toBe("Click a choice to vote");
  });

  it("says Tap on a touch-only device", async () => {
    const viewer = await person();
    await seed(viewer, "Open one");
    page = await openShared(viewer.cookie, { touchOnly: true });
    expect(hints(page)).toHaveLength(1);
    expect(hints(page)[0]!.textContent).toBe("Tap a choice to vote");
  });

  it("goes when its close button is pressed, and does not come back when the tabs are drawn again", async () => {
    const viewer = await person();
    await seed(viewer, "Open one");
    await seed(viewer, "Open two");
    page = await openShared(viewer.cookie);
    const close = hints(page)[0]!.querySelector<HTMLButtonElement>("button.first-vote-hint-close")!;
    expect(close.getAttribute("aria-label")).toBe("Close hint");
    close.click();
    await page.settle();
    expect(hints(page)).toHaveLength(0);
    // Closing the hint is not a vote and turns no card.
    expect(page.requests.filter((r) => r.method === "POST" && /\/vote$/.test(r.url))).toHaveLength(0);
    expect(page.document.querySelector(".card-flip.is-flipped")).toBeNull();

    await page.click('.tab[data-tab="your-votes"]');
    await page.settle(50);
    await page.click('.tab[data-tab="shared-with-you"]');
    await page.settle(50);
    expect(page.cardTitles("shared-with-you")).toHaveLength(2);
    expect(hints(page)).toHaveLength(0);
  });

  it("goes at the first vote, from whichever card it is cast", async () => {
    const viewer = await person();
    await seed(viewer, "Open one");
    await seed(viewer, "Open two");
    page = await openShared(viewer.cookie);
    const hinted = hintedTitle(page);
    const other = Array.from(grid(page).querySelectorAll<HTMLElement>(".card-viewport")).find((card) => titleOf(card) !== hinted)!;
    other.querySelector<HTMLElement>(".results-list > .result-row.is-votable")!.click();
    await page.settle(50);
    expect(page.requests.filter((r) => r.method === "POST" && /\/vote$/.test(r.url) && r.status === 200)).toHaveLength(1);
    expect(hints(page)).toHaveLength(0);
    await page.click('.tab[data-tab="your-votes"]');
    await page.settle(50);
    expect(hints(page)).toHaveLength(0);
  });

  it("is not shown to an account that has voted before, even in a vote since removed", async () => {
    const viewer = await person();
    const earlier = await seed(viewer, "Earlier");
    await seed(viewer, "Open one");
    for (const choiceIds of [["c1"], []]) {
      await castVote(ctx, { sessionId: `seed-${viewer.email}`, email: viewer.email, userName: "", ip: "10.8.0.1", pid: earlier._id, choiceIds });
      await ctx.consumer.runOnce();
      for (const key of await ctx.cache.scan("floor:*")) await ctx.cache.del(key);
    }
    page = await openShared(viewer.cookie);
    expect(firstVotable(page)).not.toBeNull();
    expect(hints(page)).toHaveLength(0);
  });

  it("is not shown to a guest", async () => {
    await seed(null, "Public", { pollVisibility: "Public Poll" });
    await trendingSweep(ctx, ctx.config, ctx.trendingPublisher);
    await newestSweep(ctx, ctx.config, ctx.newestPublisher);
    page = await openPage(ctx, "index.html", { url: ON_TRENDING });
    await page.settle(50);
    expect(page.cardTitles("trending")).toEqual(["Public"]);
    expect(hints(page)).toHaveLength(0);
  });

  it("is on the first card of the Trending tab for a signed-in account that has never voted", async () => {
    const viewer = await person();
    await seed(null, "Public one", { pollVisibility: "Public Poll" });
    await seed(null, "Public two", { pollVisibility: "Public Poll" });
    await trendingSweep(ctx, ctx.config, ctx.trendingPublisher);
    await newestSweep(ctx, ctx.config, ctx.newestPublisher);
    page = await openPage(ctx, "index.html", { cookie: viewer.cookie, url: ON_TRENDING });
    await page.settle(50);
    expect(page.cardTitles("trending")).toHaveLength(2);
    expect(hints(page)).toHaveLength(1);
    expect(hints(page)[0]!.closest(".card-viewport")).toBe(page.document.querySelector('.tab-panel[data-panel="trending"] .card-grid > .card-viewport'));
  });

  it("is not shown when no card can be voted in", async () => {
    const viewer = await person();
    await seed(viewer, "Closed", { pollState: "CLOSED" });
    page = await openShared(viewer.cookie);
    expect(page.cardTitles("shared-with-you")).toEqual(["Closed"]);
    expect(hints(page)).toHaveLength(0);
  });

  it("is on the poll shown maximized while the grid is hidden, and back on the grid when that view closes", async () => {
    const viewer = await person();
    await seed(viewer, "Open one");
    const linked = await seed(null, "Linked");
    page = await openShared(viewer.cookie, { query: `&open=${linked._id}` });
    const view = panel(page).querySelector<HTMLElement>(".maximized-card-grid")!;
    expect(view.hidden).toBe(false);
    expect(grid(page).hidden).toBe(true);
    expect(hints(page)).toHaveLength(1);
    expect(view.contains(hints(page)[0]!)).toBe(true);
    expect(hintedTitle(page)).toBe("Linked");

    page.document.querySelector<HTMLElement>("#maximizedBack .maximized-back")!.click();
    await page.settle(60);
    expect(grid(page).hidden).toBe(false);
    expect(hints(page)).toHaveLength(1);
    expect(hints(page)[0]!.closest(".card-viewport")).toBe(firstVotable(page));
  });

  it("is drawn white on black, apart from the card's header", () => {
    const css = readFileSync("src/public/pollCard-m3.css", "utf8");
    const rule = css.slice(css.indexOf(".card-face .first-vote-hint{"));
    const body = rule.slice(0, rule.indexOf("}"));
    expect(body).toContain("background:var(--first-vote-hint-background);");
    expect(body).toContain("color:var(--on-first-vote-hint);");
    // The inner ring of the card's Show all button, in the hint's text colour.
    expect(body).toContain("outline:2px solid var(--on-first-vote-hint);");
    expect(body).toContain("outline-offset:-5px;");
    const tokens = readFileSync("src/public/m3-tokens.css", "utf8");
    expect(tokens.match(/--first-vote-hint-background:#000000;/g)).toHaveLength(1);
    expect(tokens.match(/--on-first-vote-hint:#FFFFFF;/g)).toHaveLength(1);
    expect(css).toContain(".card-face .first-vote-hint-close{");
    expect(css.slice(css.indexOf(".card-face .first-vote-hint-close{")).split("}")[0]).toContain("color:inherit;");
  });
});
