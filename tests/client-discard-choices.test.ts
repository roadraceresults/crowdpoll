/**
 * Cast is enabled by a change from the recorded vote, and leaving a changed ballot asks first
 * (specs/20261129-003702-VOTING-FACE-INSTRUCTIONS/contracts/ui.md V13 to V17).
 */
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { detail, mountCard, type MountedCard } from "./helpers/mounted-card.js";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { polls } from "./helpers/poll-fixtures.js";
import type { BrowserPage } from "./helpers/browser.js";
import { cardByTitle, clickIn, isOpen, openHome, seedPoll } from "./helpers/phone-page.js";
import { newestSweep, trendingSweep } from "../src/polls/sweeps.js";

let view: MountedCard | null = null;

afterEach(() => {
  view?.home.close();
  view = null;
});

describe("Cast follows the change from the recorded vote", () => {
  it("is disabled on the recorded vote, enabled after a change, and disabled again on changing back", async () => {
    view = await mountCard(detail(4, { myChoiceIds: ["c1"] }));
    await view.click(view.resultRows()[0]!);
    expect(view.submit().disabled).toBe(true);
    expect(view.card.hasUnsavedChoices()).toBe(false);
    await view.click(view.voteRows()[1]!);
    expect(view.submit().disabled).toBe(false);
    expect(view.card.hasUnsavedChoices()).toBe(true);
    await view.click(view.voteRows()[0]!);
    expect(view.submit().disabled).toBe(true);
    expect(view.card.hasUnsavedChoices()).toBe(false);
  });

  it("is enabled for Remove this vote", async () => {
    view = await mountCard(detail(4, { myChoiceIds: ["c1"] }));
    await view.click(view.resultRows()[0]!);
    await view.click(view.voteRows()[0]!);
    expect(view.submit().querySelector(".btn-vote-label")!.textContent).toBe("Remove this vote");
    expect(view.submit().disabled).toBe(false);
  });

  it("is enabled when a bar opens the ballot before a first vote", async () => {
    view = await mountCard(detail(4));
    await view.click(view.resultRows()[0]!);
    expect(view.submit().disabled).toBe(false);
  });

  it("is copied by the long ballot's top Cast button", async () => {
    view = await mountCard(detail(10, { myChoiceIds: ["c1"] }));
    // A short window, so the bottom Cast row is out of sight and the top row shows (TWEAK72).
    view.home.window.innerHeight = 0;
    view.card.setMaximized(true);
    view.card.showVoteFace();
    await view.home.settle();
    const top = view.el.querySelector<HTMLButtonElement>(".top-submit-btn")!;
    expect(top.disabled).toBe(true);
    await view.click(view.voteRows()[3]!);
    expect(top.disabled).toBe(false);
  });
});

describe("leaving a changed ballot from the card", () => {
  it("leaves at once when nothing changed", async () => {
    view = await mountCard(detail(4, { myChoiceIds: ["c1"] }));
    await view.click(view.resultRows()[0]!);
    await view.click(".back-btn");
    expect(view.dialog()).toBeNull();
    expect(view.isFlipped()).toBe(false);
  });

  it("asks in the singular, and Discard restores the recorded vote and turns the card", async () => {
    view = await mountCard(detail(4, { myChoiceIds: ["c1"] }));
    await view.click(view.resultRows()[0]!);
    await view.click(view.voteRows()[2]!);
    await view.click(".back-btn");
    const dialog = view.dialog()!;
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(dialog.textContent).toContain("Discard vote?");
    expect(dialog.textContent).toContain("Your new vote has not been cast yet. Do you want to cast this vote?");
    expect(Array.from(dialog.querySelectorAll(".modal-action")).map((b) => b.textContent)).toEqual(["Discard vote", "Cast this vote"]);
    expect(view.home.document.activeElement).toBe(view.dialogAction("Discard vote"));
    await view.click(view.dialogAction("Discard vote"));
    expect(view.dialog()).toBeNull();
    expect(view.isFlipped()).toBe(false);
    await view.click(view.resultRows()[0]!);
    expect(view.selectedLabels()).toEqual(["Choice 1"]);
  });

  it("asks in the plural for several new votes", async () => {
    view = await mountCard(detail(4, { choiceMode: "Multiple-Choice Poll" }));
    await view.click(view.resultRows()[0]!);
    await view.click(view.voteRows()[1]!);
    await view.click(".back-btn");
    expect(view.dialog()!.textContent).toContain("Discard votes?");
    expect(view.dialog()!.textContent).toContain("Your new votes have not been cast yet. Do you want to cast these votes?");
    expect(Array.from(view.dialog()!.querySelectorAll(".modal-action")).map((b) => b.textContent)).toEqual(["Discard votes", "Cast these votes"]);
  });

  it("asks about a removal in its own words, and Keep my vote keeps it", async () => {
    view = await mountCard(detail(4, { myChoiceIds: ["c1"] }));
    await view.click(view.resultRows()[0]!);
    await view.click(view.voteRows()[0]!);
    await view.click(".back-btn");
    expect(view.dialog()!.textContent).toContain("Discard change?");
    expect(view.dialog()!.textContent).toContain("Your vote has not been removed yet. Do you want to remove it?");
    expect(Array.from(view.dialog()!.querySelectorAll(".modal-action")).map((b) => b.textContent)).toEqual(["Keep my vote", "Remove vote"]);
    await view.click(view.dialogAction("Keep my vote"));
    expect(view.vote.calls).toEqual([]);
    expect(view.isFlipped()).toBe(false);
  });

  it("casts from the dialog and then leaves", async () => {
    view = await mountCard(detail(4));
    await view.click(view.resultRows()[1]!);
    await view.click(".back-btn");
    await view.click(view.dialogAction("Cast this vote"));
    expect(view.vote.calls).toEqual([["c2"]]);
    expect(view.isFlipped()).toBe(false);
  });

  it("stays on the ballot with the error when the vote cast from the dialog is refused", async () => {
    view = await mountCard(detail(4));
    view.vote.result = { ok: false, error: "Voting has closed." };
    await view.click(view.resultRows()[1]!);
    await view.click(".back-btn");
    await view.click(view.dialogAction("Cast this vote"));
    expect(view.isFlipped()).toBe(true);
    expect(view.el.textContent).toContain("Voting has closed.");
  });

  it("stays on Escape, and ignores a click on the scrim", async () => {
    view = await mountCard(detail(4));
    await view.click(view.resultRows()[1]!);
    await view.click(".back-btn");
    const backdrop = view.home.document.querySelector<HTMLElement>(".modal-backdrop")!;
    backdrop.dispatchEvent(new view.home.window.MouseEvent("click", { bubbles: true }));
    await view.home.settle();
    expect(view.dialog()).not.toBeNull();
    await view.key(view.dialog()!, "Escape");
    expect(view.dialog()).toBeNull();
    expect(view.isFlipped()).toBe(true);
    expect(view.selectedLabels()).toEqual(["Choice 2"]);
  });

  it("asks from the long ballot's top back button and from Minimize", async () => {
    view = await mountCard(detail(10));
    view.home.window.innerHeight = 0;
    view.card.setMaximized(true);
    view.card.showVoteFace("c2");
    await view.home.settle();
    await view.click(".top-back-btn");
    expect(view.dialog()).not.toBeNull();
    await view.key(view.dialog()!, "Escape");
    await view.click(".card-back .maximize-btn");
    expect(view.dialog()).not.toBeNull();
    expect(view.minimizeCalls).toEqual([]);
    await view.click(view.dialogAction("Discard vote"));
    expect(view.minimizeCalls).toEqual(["pid-1"]);
  });

  it("does not ask when the site turns the card itself, and keeps the selection", async () => {
    view = await mountCard(detail(4));
    await view.click(view.resultRows()[1]!);
    view.card.applyPoll(detail(4, { pollState: "EDITING", contentVersion: 2 }));
    await view.home.settle();
    expect(view.dialog()).toBeNull();
    expect(view.isFlipped()).toBe(false);
    view.card.applyPoll(detail(4, { contentVersion: 3 }));
    await view.home.settle();
    view.card.showVoteFace();
    await view.home.settle();
    expect(view.selectedLabels()).toEqual(["Choice 2"]);
  });

  it("holds a beforeunload listener only while a ballot is changed", async () => {
    const added: string[] = [];
    const removed: string[] = [];
    view = await mountCard(detail(4, { myChoiceIds: ["c1"] }));
    const win = view.home.window;
    const add = win.addEventListener.bind(win);
    const remove = win.removeEventListener.bind(win);
    win.addEventListener = ((type: string, ...rest: unknown[]) => { added.push(type); return (add as (...a: unknown[]) => void)(type, ...rest); }) as typeof win.addEventListener;
    win.removeEventListener = ((type: string, ...rest: unknown[]) => { removed.push(type); return (remove as (...a: unknown[]) => void)(type, ...rest); }) as typeof win.removeEventListener;
    await view.click(view.resultRows()[0]!);
    expect(added.filter((t) => t === "beforeunload")).toHaveLength(0);
    await view.click(view.voteRows()[1]!);
    expect(added.filter((t) => t === "beforeunload")).toHaveLength(1);
    await view.click(view.voteRows()[0]!);
    expect(removed.filter((t) => t === "beforeunload")).toHaveLength(1);
  });
});

describe("leaving a changed maximized ballot from the page", () => {
  let ctx: TestContext;
  let page: BrowserPage | null = null;

  beforeAll(async () => {
    ctx = await startTestContext({ ENV_MIN_VOTE_REFRESH_INTERVAL: "300", ENV_MIN_MANUAL_REFRESH_INTERVAL: "1" });
  });

  afterAll(async () => {
    page?.close();
    await ctx.stop();
  });

  afterEach(async () => {
    page?.close();
    page = null;
    await polls(ctx).deleteMany({});
  });

  async function openLong(title: string, phoneLayout: boolean) {
    await seedPoll(ctx, title, 12);
    await trendingSweep(ctx, ctx.config, ctx.trendingPublisher);
    await newestSweep(ctx, ctx.config, ctx.newestPublisher);
    const { cookie } = await forgeSession(ctx, `${title.toLowerCase()}@example.com`);
    page = await openHome(ctx, { phoneLayout, cookie });
    const card = cardByTitle(page, title);
    await clickIn(page, card.querySelector(".result-row"));
    expect(isOpen(page)).toBe(true);
    return card;
  }

  const dialog = (p: BrowserPage) => p.document.querySelector(".modal[role=alertdialog]");
  const action = (p: BrowserPage, label: string) =>
    Array.from(p.document.querySelectorAll(".modal .modal-action")).find((b) => b.textContent === label) ?? null;

  it("asks from the page's back arrow", async () => {
    await openLong("Arrow", false);
    await clickIn(page!, page!.document.querySelector("#maximizedBack .maximized-back"));
    expect(dialog(page!)).not.toBeNull();
    expect(isOpen(page!)).toBe(true);
    await clickIn(page!, action(page!, "Discard vote"));
    await page!.settle(30);
    expect(isOpen(page!)).toBe(false);
  });

  it("asks on Escape, and Escape in the dialog keeps the view open", async () => {
    await openLong("Escaped", false);
    page!.document.dispatchEvent(new page!.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await page!.settle();
    expect(dialog(page!)).not.toBeNull();
    dialog(page!)!.dispatchEvent(new page!.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await page!.settle();
    expect(dialog(page!)).toBeNull();
    expect(isOpen(page!)).toBe(true);
  });

  it("asks on the browser's back, keeping the view until answered", async () => {
    await openLong("History", false);
    page!.window.history.back();
    await page!.settle(30);
    expect(dialog(page!)).not.toBeNull();
    expect(isOpen(page!)).toBe(true);
    await clickIn(page!, action(page!, "Discard vote"));
    await page!.settle(30);
    expect(isOpen(page!)).toBe(false);
  });

  it("asks from the phone's Submit bar Back", async () => {
    const card = await openLong("Barred", true);
    await clickIn(page!, page!.document.querySelector("#voteBar .vote-bar-back"));
    expect(dialog(page!)).not.toBeNull();
    expect(card.querySelector(".card-flip")!.classList.contains("is-flipped")).toBe(true);
    expect(page!.document.querySelector<HTMLButtonElement>("#voteBar .vote-bar-submit")!.disabled).toBe(false);
  });
});
