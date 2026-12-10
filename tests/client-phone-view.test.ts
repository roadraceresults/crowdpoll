/**
 * The maximized view in the phone layout, on the home page against the app (contracts/poll-card.md C3 to C5):
 * Vote on a long poll, the Submit bar, and the extras tab bar.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { polls } from "./helpers/poll-fixtures.js";
import { LISTING_MAX_AGE_1S, type BrowserPage } from "./helpers/browser.js";
import { cardByTitle, clickIn, isOpen, maximizedGrid, openHome, seedPoll } from "./helpers/phone-page.js";
import { newestSweep, trendingSweep } from "../src/polls/sweeps.js";

let ctx: TestContext;
let page: BrowserPage | null = null;

beforeAll(async () => {
  ctx = await startTestContext({ ENV_MIN_MANUAL_REFRESH_INTERVAL: "1200", ENV_MIN_VOTE_REFRESH_INTERVAL: "2000", ...LISTING_MAX_AGE_1S });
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

const sweeps = async () => {
  await trendingSweep(ctx, ctx.config, ctx.trendingPublisher);
  await newestSweep(ctx, ctx.config, ctx.newestPublisher);
};

const voteBar = (p: BrowserPage) => p.document.getElementById("voteBar") as HTMLElement;
const barSubmit = (p: BrowserPage) => voteBar(p).querySelector(".vote-bar-submit") as HTMLButtonElement;
const barCount = (p: BrowserPage) => voteBar(p).querySelector(".vote-bar-count")!.textContent;
const flipOf = (card: HTMLElement) => card.querySelector(".card-flip")!;
const rootHas = (p: BrowserPage, name: string) => p.document.documentElement.classList.contains(name);
const extraTab = (p: BrowserPage, extra: string) => maximizedGrid(p, activePanel(p))!.querySelector<HTMLElement>(`.extras-tab[data-extra="${extra}"]`)!;
const greyed = (p: BrowserPage, extra: string) => extraTab(p, extra).getAttribute("aria-disabled") === "true";
const selected = (p: BrowserPage, extra: string) => extraTab(p, extra).getAttribute("aria-selected") === "true";
const shownExtra = (p: BrowserPage) => maximizedGrid(p, activePanel(p))!.querySelector<HTMLElement>(".maximized-space-right")!.dataset.shown;
const shownTab = (p: BrowserPage) => maximizedGrid(p, activePanel(p))!.dataset.shown;
const activePanel = (p: BrowserPage) => p.document.querySelector(".tab.is-active")!.getAttribute("data-tab")!;
const votersRequests = (p: BrowserPage) => p.requests.filter((r) => r.url.endsWith("/voters")).length;

describe("Vote on a long poll in the phone layout", () => {
  it("opens the maximized view on its voting side, with the Submit bar following the card", async () => {
    const { cookie } = await forgeSession(ctx, "phone-voter@example.com");
    await seedPoll(ctx, "Long", 12);
    await sweeps();
    page = await openHome(ctx, { phoneLayout: true, cookie });
    const card = cardByTitle(page, "Long");
    expect(voteBar(page).hidden).toBe(true);

    await clickIn(page, card.querySelector(".result-row"));
    expect(isOpen(page)).toBe(true);
    expect(flipOf(card).classList.contains("maximized-card-flip")).toBe(true);
    expect(flipOf(card).classList.contains("is-flipped")).toBe(true);
    expect(card.querySelectorAll(".voting-list > .vote-row")).toHaveLength(12);
    expect(voteBar(page).hidden).toBe(false);
    expect(rootHas(page, "vote-bar-shown")).toBe(true);
    expect(barSubmit(page).textContent).toBe("Cast this vote");
    expect(barSubmit(page).textContent).toBe(card.querySelector(".submit-vote-btn .btn-vote-label")!.textContent);
    expect(Array.from(voteBar(page).children).map((el) => el.classList[el.classList.length - 1])).toEqual(["vote-bar-submit", "vote-bar-count", "vote-bar-back"]);
    expect(barSubmit(page).disabled).toBe(false);
    expect(barCount(page)).toBe("1 selected");

    await clickIn(page, card.querySelector(".voting-list > .vote-row:nth-child(12)"));
    expect(barCount(page)).toBe("1 selected");
    expect(barSubmit(page).disabled).toBe(false);

    await clickIn(page, voteBar(page).querySelector(".vote-bar-back"));
    expect(flipOf(card).classList.contains("is-flipped")).toBe(true);
    await clickIn(page, Array.from(page.document.querySelectorAll(".modal .modal-action")).find((b) => b.textContent === "Discard vote")!);
    expect(flipOf(card).classList.contains("is-flipped")).toBe(false);
    expect(voteBar(page).hidden).toBe(true);
    expect(rootHas(page, "vote-bar-shown")).toBe(false);
    expect(isOpen(page)).toBe(false); // TWEAK88: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. Discard vote also closes the view.
  });

  it("submits from the bar exactly as the card's own button does", async () => {
    const { cookie } = await forgeSession(ctx, "phone-submit@example.com");
    await seedPoll(ctx, "Submitted", 12);
    await sweeps();
    page = await openHome(ctx, { phoneLayout: true, cookie });
    const card = cardByTitle(page, "Submitted");
    await clickIn(page, card.querySelector(".result-row"));
    await clickIn(page, card.querySelector(".voting-list > .vote-row:nth-child(12)"));
    await clickIn(page, barSubmit(page));
    await page.settle(50);
    expect(flipOf(card).classList.contains("is-flipped")).toBe(false);
    expect(voteBar(page).hidden).toBe(true);
    expect(card.querySelector(".card-front .poll-totals")!.textContent).toContain("1 vote");
    expect(page.requests.filter((r) => r.method === "POST" && r.url.endsWith("/vote"))).toHaveLength(1);
  });

  it("hides the bar when the view closes on its voting side", async () => {
    const { cookie } = await forgeSession(ctx, "phone-closer@example.com");
    await seedPoll(ctx, "Closing", 12);
    await sweeps();
    page = await openHome(ctx, { phoneLayout: true, cookie });
    await clickIn(page, cardByTitle(page, "Closing").querySelector(".result-row"));
    expect(voteBar(page).hidden).toBe(false);
    page.window.history.back();
    await page.settle(30);
    expect(isOpen(page)).toBe(true);
    await clickIn(page, Array.from(page.document.querySelectorAll(".modal .modal-action")).find((b) => b.textContent === "Discard vote")!);
    await page.settle(30);
    expect(isOpen(page)).toBe(false);
    expect(voteBar(page).hidden).toBe(true);
    expect(rootHas(page, "vote-bar-shown")).toBe(false);
  });

  it("still sends a guest to log in", async () => {
    await seedPoll(ctx, "Guest", 12);
    await sweeps();
    page = await openHome(ctx, { phoneLayout: true });
    await clickIn(page, cardByTitle(page, "Guest").querySelector(".result-row"));
    expect(page.navigations).toHaveLength(1);
    expect(isOpen(page)).toBe(false);
  });

  it("flips in place and shows no bar outside the phone layout", async () => {
    const { cookie } = await forgeSession(ctx, "wide-voter@example.com");
    await seedPoll(ctx, "Wide", 10);
    await sweeps();
    page = await openHome(ctx, { phoneLayout: false, cookie });
    const card = cardByTitle(page, "Wide");
    await clickIn(page, card.querySelector(".result-row"));
    expect(isOpen(page)).toBe(false);
    expect(flipOf(card).classList.contains("is-flipped")).toBe(true);
    expect(voteBar(page).hidden).toBe(true);

    await clickIn(page, card.querySelector(".card-back .maximize-btn"));
    expect(isOpen(page)).toBe(true);
    expect(voteBar(page).hidden).toBe(true);
  });
});

describe("the extras tab bar of the maximized view", () => {
  let me = "";
  let cookie = "";
  let visitor = 0;
  beforeEach(async () => {
    visitor += 1;
    me = `phone-extras-${visitor}@example.com`;
    cookie = (await forgeSession(ctx, me)).cookie;
  });
  const openShared = async (phoneLayout: boolean, cookie: string) => {
    const opened = await openHome(ctx, { phoneLayout, cookie });
    await opened.settle(1250);
    await opened.click('.tab[data-tab="shared-with-you"]');
    return opened;
  };
  const seedPrivate = (title: string, notes: string) =>
    seedPoll(ctx, title, 3, { pollVisibility: "Private Poll", pollSharingMode: "Invitation Only", invitedVoterList: [me], voteAnonymity: "No", notes });

  // TWEAK88: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The results take the extras' place.
  it("greys out every tab and shows the results for a poll with none of them", async () => {
    await seedPoll(ctx, "Bare", 3);
    await sweeps();
    page = await openHome(ctx, { phoneLayout: true });
    await clickIn(page, cardByTitle(page, "Bare").querySelector(".maximize-btn"));
    for (const extra of ["graph", "voters"]) { // TWEAK22: no Articles tab
      expect(greyed(page, extra), extra).toBe(true);
      expect(selected(page, extra), extra).toBe(false);
    }
    expect(shownExtra(page)).toBe("results");

    // TWEAK131: a bar opened the view, so the Poll Tab Menu is on Vote.
    expect(selected(page, "vote")).toBe(true);
    expect(shownTab(page)).toBe("vote");
    await clickIn(page, extraTab(page, "voters"));
    expect(shownExtra(page)).toBe("vote");
    expect(votersRequests(page)).toBe(0);
  });

  it("opens on Poll Results, shows one tab at a time in the card's place, and asks for the voters only when their tab is shown (TWEAK131)", async () => {
    await seedPrivate("Extras", "Bring your own notes.");
    page = await openShared(true, cookie);
    const card = cardByTitle(page, "Extras");
    await clickIn(page, card.querySelector(".maximize-btn"));
    await page.settle(50);

    const view = maximizedGrid(page, "shared-with-you")!;
    // TWEAK139: the Share and Follow row comes first; the menu sits in the head of the card's shown face.
    expect(view.firstElementChild!.classList.contains("maximized-actions")).toBe(true);
    expect(view.querySelector(".extras-tabs")!.parentElement).toBe(card.querySelector(".card-front .poll-title-wrap"));
    const tabs = Array.from(view.querySelectorAll<HTMLElement>(".extras-tab"));
    // TWEAK22: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. No Articles tab.
    expect(tabs.map((tab) => tab.dataset.extra)).toEqual(["results", "vote", "graph", "voters"]);
    expect(tabs.map((tab) => tab.getAttribute("aria-label"))).toEqual(["Poll Results", "Vote", "Voting Trend", "Who Voted"]);
    for (const tab of tabs.slice(2)) expect(view.querySelector("#" + tab.getAttribute("aria-controls"))!.className).toBe("maximized-" + tab.dataset.extra);
    expect(["results", "vote", "graph", "voters"].map((extra) => greyed(page!, extra))).toEqual([false, false, true, false]);
    expect(selected(page, "results")).toBe(true);
    expect(shownTab(page)).toBe("results");
    expect(votersRequests(page)).toBe(0);

    // Vote turns the card to its ballot; the menu follows.
    await clickIn(page, extraTab(page, "vote"));
    await page.settle(50);
    expect(flipOf(card).classList.contains("is-flipped")).toBe(true);
    expect(selected(page, "vote")).toBe(true);

    // A section from Vote turns the card back and shows the section alone.
    await clickIn(page, extraTab(page, "voters"));
    await page.settle(50);
    expect(flipOf(card).classList.contains("is-flipped")).toBe(false);
    expect(selected(page, "voters")).toBe(true);
    expect(shownTab(page)).toBe("voters");
    expect(shownExtra(page)).toBe("voters");
    expect(votersRequests(page)).toBe(1);

    await clickIn(page, extraTab(page, "graph"));
    expect(shownTab(page)).toBe("voters");

    // TWEAK22: the notes have no tab or section; the card's own notes box stays.
    expect(view.querySelector('.extras-tab[data-extra="notes"], .maximized-notes')).toBeNull();

    await clickIn(page, extraTab(page, "results"));
    expect(shownTab(page)).toBe("results");
    expect(flipOf(card).classList.contains("is-flipped")).toBe(false);
    expect(votersRequests(page)).toBe(1);
  });

  it("greys out the sections a poll lacks and opens on Poll Results (TWEAK131)", async () => {
    await seedPrivate("Voters only", "");
    page = await openShared(true, cookie);
    await clickIn(page, cardByTitle(page, "Voters only").querySelector(".maximize-btn"));
    await page.settle(50);
    expect([greyed(page, "graph"), greyed(page, "voters")]).toEqual([true, false]);
    expect(selected(page, "results")).toBe(true);
    expect(shownTab(page)).toBe("results");
    expect(votersRequests(page)).toBe(0);
  });

  // TWEAK22: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
  it("opens the Voting Notes panel over the card from its notes line, not the maximized view", async () => {
    await seedPrivate("Noted", "Read me first.");
    page = await openShared(true, cookie);
    const card = cardByTitle(page, "Noted");
    await clickIn(page, card.querySelector(".card-front .poll-notes-text"));
    await page.settle(50);
    expect(isOpen(page)).toBe(false);
    const panel = card.querySelector<HTMLElement>(".poll-notes-float")!;
    expect(panel.hidden).toBe(false);
    expect(panel.textContent).toContain("Read me first.");
  });

  it("opens the Voting Notes panel from the maximized card's own notes on a phone", async () => {
    await seedPrivate("Noted big", "Read me first.");
    page = await openShared(true, cookie);
    const card = cardByTitle(page, "Noted big");
    await clickIn(page, card.querySelector(".maximize-btn"));
    await page.settle(50);
    await clickIn(page, card.querySelector(".card-front .poll-notes-text"));
    await page.settle(50);
    expect(isOpen(page)).toBe(true);
    expect(card.querySelector<HTMLElement>(".poll-notes-float")!.hidden).toBe(false);
  });

  it("puts Share and Follow on the back arrow's row, as copies of the card's own, and the menu back in the view on close (TWEAK139)", async () => {
    await seedPrivate("Actions row", "Bring your own notes.");
    page = await openShared(true, cookie);
    const card = cardByTitle(page, "Actions row");
    await clickIn(page, card.querySelector(".maximize-btn"));
    await page.settle(50);

    const view = maximizedGrid(page, "shared-with-you")!;
    const follow = view.querySelector<HTMLElement>(".maximized-follow")!;
    const share = view.querySelector<HTMLElement>(".maximized-share")!;
    const ownFollow = card.querySelector<HTMLElement>(".card-front .bookmark-btn")!;
    const ownShare = card.querySelector<HTMLElement>(".card-front .share-btn")!;
    expect(follow.hidden).toBe(ownFollow.hidden);
    expect(share.hidden).toBe(ownShare.hidden);
    expect(follow.getAttribute("aria-pressed")).toBe(ownFollow.getAttribute("aria-pressed"));
    expect(follow.getAttribute("aria-label")).toBe(ownFollow.getAttribute("aria-label"));

    // The copy follows the card's own button, and presses it.
    ownFollow.setAttribute("aria-pressed", "true");
    ownFollow.setAttribute("aria-label", "Following");
    await page.settle(10);
    expect(follow.getAttribute("aria-pressed")).toBe("true");
    expect(follow.getAttribute("aria-label")).toBe("Following");
    let pressed = 0;
    ownShare.addEventListener("click", (event) => { event.stopImmediatePropagation(); pressed++; }, { capture: true });
    await clickIn(page, share);
    expect(pressed).toBe(1);

    // The menu is in the card's head while maximized, and back after the row once the card is minimized.
    expect(view.querySelector(".extras-tabs")!.closest(".poll-title-wrap")).toBe(card.querySelector(".card-front .poll-title-wrap"));
    // TWEAK140: the sections are in the card's body, under its head.
    expect(card.querySelector(".card-front > .poll-title-wrap")!.nextElementSibling!.classList.contains("maximized-space-right")).toBe(true);
    await clickIn(page, card.querySelector(".card-front .maximize-btn"));
    await page.settle(50);
    expect(card.querySelector(".extras-tabs")).toBeNull();
    expect(card.querySelector(".maximized-space-right")).toBeNull();
    expect(view.querySelector(".maximized-actions")!.nextElementSibling!.classList.contains("extras-tabs")).toBe(true);
    expect(view.querySelector(":scope > .col-rule")!.nextElementSibling!.classList.contains("maximized-space-right")).toBe(true);
  });

  const placedAt = (opened: BrowserPage, extrasTop: number, actionsTop: number, extras = "extras-tabs") => {
    const scrolls: number[] = [];
    opened.window.HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      const top = this.classList.contains(extras) ? extrasTop : this.classList.contains("actions") ? actionsTop : 0;
      return { top, bottom: top, left: 0, right: 0, width: 0, height: 0, x: 0, y: top, toJSON: () => ({}) };
    };
    opened.window.scrollTo = ((_x: number, y: number) => scrolls.push(y)) as typeof opened.window.scrollTo;
    return scrolls;
  };

  it("does not scroll from the notes line: it opens the Voting Notes panel (TWEAK22)", async () => {
    await seedPrivate("Long noted", "Read me first.");
    page = await openShared(true, cookie);
    const scrolls = placedAt(page, 900, 700);
    await clickIn(page, cardByTitle(page, "Long noted").querySelector(".card-front .poll-notes-text"));
    await page.settle(50);
    expect(scrolls).toEqual([]);
  });

  it("does not scroll a card whose extras already start in the upper half of the screen", async () => {
    await seedPrivate("Short noted", "Read me first.");
    page = await openShared(true, cookie);
    const scrolls = placedAt(page, 300, 200);
    await clickIn(page, cardByTitle(page, "Short noted").querySelector(".card-front .poll-notes-text"));
    await page.settle(50);
    expect(scrolls).toEqual([]);
  });

  it("does not scroll a long card opened by its Maximize button", async () => {
    await seedPrivate("Long plain", "Read me first.");
    page = await openShared(true, cookie);
    const scrolls = placedAt(page, 900, 700);
    await clickIn(page, cardByTitle(page, "Long plain").querySelector(".maximize-btn"));
    await page.settle(50);
    expect(scrolls).toEqual([]);
  });

  it("above the phone layout, opens the Voting Notes panel from read more, with no maximized view and no scroll (TWEAK22)", async () => {
    await seedPrivate("Wide noted", "Read me first.");
    page = await openShared(false, cookie);
    const scrolls = placedAt(page, 900, 700);
    const card = cardByTitle(page, "Wide noted");
    await clickIn(page, card.querySelector(".card-front .poll-notes-more"));
    await page.settle(50);
    expect(isOpen(page)).toBe(false);
    expect(card.querySelector<HTMLElement>(".poll-notes-float")!.hidden).toBe(false);
    expect(scrolls).toEqual([]);
  });

  it("above the phone layout, does not scroll when the notes start in the upper half of the screen", async () => {
    await seedPrivate("Wide beside", "Read me first.");
    page = await openShared(false, cookie);
    const scrolls = placedAt(page, 300, 200);
    await clickIn(page, cardByTitle(page, "Wide beside").querySelector(".card-front .poll-notes-more"));
    await page.settle(50);
    expect(scrolls).toEqual([]);
  });

  it("above the phone layout, does not go by where the extras tab bar is", async () => {
    await seedPrivate("Wide tabs", "Read me first.");
    page = await openShared(false, cookie);
    const scrolls = placedAt(page, 900, 700);
    await clickIn(page, cardByTitle(page, "Wide tabs").querySelector(".card-front .poll-notes-more"));
    await page.settle(50);
    expect(scrolls).toEqual([]);
  });

  it("asks for the voters at once outside the phone layout, as before", async () => {
    await seedPrivate("Wide extras", "Notes.");
    page = await openShared(false, cookie);
    await clickIn(page, cardByTitle(page, "Wide extras").querySelector(".maximize-btn"));
    await page.settle(50);
    expect(votersRequests(page)).toBe(1);
  });
});
