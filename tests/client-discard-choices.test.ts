import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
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

// The polls that have a ballot: a Final-Vote poll, and a multiple-choice one (whose vote may be changed and removed).
const FINAL = { voteMutability: "Final-Vote Poll" };
const MULTI = { choiceMode: "Multiple-Choice Poll" };
const bar = (id: string) => view!.resultRows().find((r) => r.dataset.choiceId === id)!;
const voteRow = (id: string) => view!.voteRows().find((r) => r.dataset.choiceId === id)!;

describe("Cast follows the change from the recorded vote", () => {
  it("is disabled on the recorded vote, enabled after a change, and disabled again on changing back", async () => {
    view = await mountCard(detail(4, { ...MULTI, myChoiceIds: ["c1"] }));
    await view.click(bar("c1"));
    expect(view.isFlipped()).toBe(true);
    expect(view.submit().disabled).toBe(true);
    expect(view.card.hasUnsavedChoices()).toBe(false);
    await view.click(voteRow("c2"));
    expect(view.submit().disabled).toBe(false);
    expect(view.card.hasUnsavedChoices()).toBe(true);
    await view.click(voteRow("c2"));
    expect(view.submit().disabled).toBe(true);
    expect(view.card.hasUnsavedChoices()).toBe(false);
  });

  it("is enabled for Remove this vote", async () => {
    view = await mountCard(detail(4, { ...MULTI, myChoiceIds: ["c1"] }));
    await view.click(bar("c1"));
    await view.click(voteRow("c1"));
    expect(view.submit().querySelector(".btn-vote-label")!.textContent).toBe("Remove this vote");
    expect(view.submit().disabled).toBe(false);
  });

  it("is enabled when a bar opens the ballot before a first vote", async () => {
    view = await mountCard(detail(4, FINAL));
    await view.click(view.resultRows()[0]!);
    expect(view.isFlipped()).toBe(true);
    expect(view.submit().disabled).toBe(false);
  });

  it("is copied by the long ballot's top Cast button", async () => {
    view = await mountCard(detail(10, { ...MULTI, myChoiceIds: ["c1"] }));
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

describe("a poll voted by one click has no ballot to leave", () => {
  it("never asks and never has unsaved choices: a first vote, a changed one, and the own bar that removes it", async () => {
    view = await mountCard(detail(4));
    expect(view.card.gesture).toBe("tap");
    for (const [id, sent] of [["c1", ["c1"]], ["c3", ["c3"]], ["c3", []]] as Array<[string, string[]]>) {
      await view.click(bar(id));
      expect(view.vote.calls.at(-1)).toEqual(sent);
      expect(view.isFlipped()).toBe(false);
      expect(view.dialog()).toBeNull();
      expect(view.card.hasUnsavedChoices()).toBe(false);
      expect(await view.card.confirmLeave()).toBe(true);
    }
    expect(view.vote.calls).toHaveLength(3);
    expect(view.dialog()).toBeNull();
  });
});

describe("leaving a changed ballot from the card", () => {
  it("leaves at once when nothing changed", async () => {
    view = await mountCard(detail(4, { ...MULTI, myChoiceIds: ["c1"] }));
    await view.click(bar("c1"));
    expect(view.isFlipped()).toBe(true);
    await view.click(".back-btn");
    expect(view.dialog()).toBeNull();
    expect(view.isFlipped()).toBe(false);
  });

  it("asks in the singular, and Discard restores the recorded vote and turns the card", async () => {
    view = await mountCard(detail(4, { ...MULTI, myChoiceIds: ["c1"] }));
    await view.click(bar("c1"));
    // One new vote in place of the recorded one.
    await view.click(voteRow("c1"));
    await view.click(voteRow("c3"));
    expect(view.selectedLabels()).toEqual(["Choice 3"]);
    await view.click(".back-btn");
    const dialog = view.dialog()!;
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    const headline = dialog.querySelector(".modal-headline")!;
    expect(headline.textContent).toBe("Discard your vote?");
    expect(headline.querySelector(".modal-headline-icon[aria-hidden='true'] svg")).not.toBeNull();
    expect(headline.firstElementChild!.classList.contains("modal-headline-icon")).toBe(true);
    const css = readFileSync(path.resolve("src/public/discard-dialog-m3.css"), "utf8");
    // A dialog with a headline: body-medium text in the headline's colour, actions in the headline's size and colour.
    const text = css.slice(css.indexOf(".modal:has(> .modal-headline) > .modal-text{")).split("}")[0]!;
    expect(text).toContain("font-size:var(--md-sys-typescale-body-medium-size);");
    expect(text).toContain("line-height:calc(var(--md-sys-typescale-body-medium-line-height) * .75);");
    expect(text).toContain("color:var(--md-sys-color-on-surface);");
    const action = css.slice(css.indexOf(".modal:has(> .modal-headline) .modal-action{")).split("}")[0]!;
    expect(action).toContain("font-family:var(--crowdpoll-branding-title-font);");
    expect(action).toContain("font-weight:var(--md-sys-typescale-headline-small-weight);");
    expect(action).toContain("font-size:calc(var(--md-sys-typescale-headline-small-size) * 0.75);");
    expect(action).toContain("line-height:calc(var(--md-sys-typescale-headline-small-line-height) * 0.75);");
    expect(action).toContain("height:auto;");
    expect(action).toContain("min-height:40px;");
    expect(css).toContain(".modal:has(> .modal-headline) .modal-action:not(.modal-primary){ color:var(--md-sys-color-on-surface); }");
    expect(css).toContain(".modal-headline-icon svg circle{ fill:var(--crowdpoll-color-control); }");
    expect(css).toContain(".modal-headline-icon svg g{ stroke:var(--crowdpoll-color-on-control); }");
    const subtitle = dialog.querySelector(".modal-subtitle")!;
    expect(subtitle.textContent).toBe("Poll of 4");
    expect(subtitle.previousElementSibling).toBe(headline);
    expect(dialog.getAttribute("aria-describedby")!.split(" ")).toEqual([subtitle.id, dialog.querySelector(".modal-text")!.id]);
    expect(dialog.textContent).toContain("Your new vote has not been cast yet. Do you want to cast this vote?");
    expect(Array.from(dialog.querySelectorAll(".modal-action")).map((b) => b.textContent)).toEqual(["Discard vote", "Cast this vote"]);
    expect(view.home.document.activeElement).toBe(view.dialogAction("Discard vote"));
    await view.click(view.dialogAction("Discard vote"));
    expect(view.dialog()).toBeNull();
    expect(view.isFlipped()).toBe(false);
    expect(view.vote.calls).toEqual([]);
    await view.click(bar("c1"));
    expect(view.selectedLabels()).toEqual(["Choice 1"]);
  });

  it("asks in the plural for several new votes", async () => {
    view = await mountCard(detail(4, MULTI));
    await view.click(view.resultRows()[0]!);
    await view.click(view.voteRows()[1]!);
    await view.click(".back-btn");
    expect(view.dialog()!.querySelector(".modal-headline")!.textContent).toBe("Discard your votes?");
    expect(view.dialog()!.textContent).toContain("Your new votes have not been cast yet. Do you want to cast these votes?");
    expect(Array.from(view.dialog()!.querySelectorAll(".modal-action")).map((b) => b.textContent)).toEqual(["Discard votes", "Cast these votes"]);
  });

  it("asks about a removal in its own words, and Discard change keeps the vote (TWEAK166)", async () => {
    view = await mountCard(detail(4, { ...MULTI, myChoiceIds: ["c1"] }));
    await view.click(bar("c1"));
    await view.click(voteRow("c1"));
    await view.click(".back-btn");
    expect(view.dialog()!.querySelector(".modal-headline")!.textContent).toBe("Discard your changed vote?");
    expect(view.dialog()!.querySelector(".modal-subtitle")!.textContent).toBe("Poll of 4");
    expect(view.dialog()!.textContent).toContain("Your vote has not been removed yet. Do you want to remove it?");
    expect(Array.from(view.dialog()!.querySelectorAll(".modal-action")).map((b) => b.textContent)).toEqual(["Discard change", "Remove this vote"]); // the Cast button's own label
    await view.click(view.dialogAction("Discard change"));
    expect(view.vote.calls).toEqual([]);
    expect(view.isFlipped()).toBe(false);
  });

  it("says changed votes and Discard changes when several recorded votes would be removed (TWEAK166)", async () => {
    view = await mountCard(detail(4, { ...MULTI, myChoiceIds: ["c1", "c2"] }));
    await view.click(view.resultRows()[0]!);
    for (let i = 0; i < 4; i++) {
      const row = view.voteRows().find((r) => r.classList.contains("is-selected"));
      if (!row) break;
      await view.click(row);
    }
    expect(view.selectedLabels()).toEqual([]);
    await view.click(".back-btn");
    expect(view.dialog()!.querySelector(".modal-headline")!.textContent).toBe("Discard your changed votes?");
    expect(Array.from(view.dialog()!.querySelectorAll(".modal-action")).map((b) => b.textContent)[0]).toBe("Discard changes");
  });

  it("casts from the dialog and then leaves", async () => {
    view = await mountCard(detail(4, FINAL));
    await view.click(view.resultRows()[1]!);
    await view.click(".back-btn");
    await view.click(view.dialogAction("Cast this vote"));
    expect(view.vote.calls).toEqual([["c2"]]);
    expect(view.isFlipped()).toBe(false);
  });

  it("stays on the ballot with the error when the vote cast from the dialog is refused", async () => {
    view = await mountCard(detail(4, FINAL));
    view.vote.result = { ok: false, error: "Voting has closed." };
    await view.click(view.resultRows()[1]!);
    await view.click(".back-btn");
    await view.click(view.dialogAction("Cast this vote"));
    expect(view.isFlipped()).toBe(true);
    expect(view.el.textContent).toContain("Voting has closed.");
  });

  it("stays on Escape, and ignores a click on the scrim", async () => {
    view = await mountCard(detail(4, FINAL));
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
    view = await mountCard(detail(10, FINAL));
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
    view = await mountCard(detail(4, FINAL));
    await view.click(view.resultRows()[1]!);
    view.card.applyPoll(detail(4, { ...FINAL, pollState: "EDITING", contentVersion: 2 }));
    await view.home.settle();
    expect(view.dialog()).toBeNull();
    expect(view.isFlipped()).toBe(false);
    view.card.applyPoll(detail(4, { ...FINAL, contentVersion: 3 }));
    await view.home.settle();
    view.card.showVoteFace();
    await view.home.settle();
    expect(view.selectedLabels()).toEqual(["Choice 2"]);
  });

  /** Counts the page's beforeunload listeners as they are added and removed. */
  function watchUnload(win: Window) {
    const added: string[] = [];
    const removed: string[] = [];
    const add = win.addEventListener.bind(win);
    const remove = win.removeEventListener.bind(win);
    win.addEventListener = ((type: string, ...rest: unknown[]) => { added.push(type); return (add as (...a: unknown[]) => void)(type, ...rest); }) as typeof win.addEventListener;
    win.removeEventListener = ((type: string, ...rest: unknown[]) => { removed.push(type); return (remove as (...a: unknown[]) => void)(type, ...rest); }) as typeof win.removeEventListener;
    return {
      added: () => added.filter((t) => t === "beforeunload").length,
      removed: () => removed.filter((t) => t === "beforeunload").length
    };
  }

  it("holds a beforeunload listener only while a ballot is changed", async () => {
    view = await mountCard(detail(4, { ...MULTI, myChoiceIds: ["c1"] }));
    const unload = watchUnload(view.home.window as unknown as Window);
    await view.click(bar("c1"));
    expect(unload.added()).toBe(0);
    await view.click(voteRow("c2"));
    expect(unload.added()).toBe(1);
    expect(unload.removed()).toBe(0);
    await view.click(voteRow("c2"));
    expect(unload.removed()).toBe(1);
    expect(unload.added()).toBe(1);
  });

  it("holds a beforeunload listener while a vote is unanswered", async () => {
    view = await mountCard(detail(4));
    const unload = watchUnload(view.home.window as unknown as Window);
    view.vote.held = true;
    await view.click(bar("c2"));
    expect(view.vote.calls).toEqual([["c2"]]);
    expect(view.card.hasPendingVote()).toBe(true);
    expect(view.card.hasUnsavedChoices()).toBe(false);
    expect(unload.added()).toBe(1);
    expect(unload.removed()).toBe(0);
    await view.vote.answer();
    expect(view.card.hasPendingVote()).toBe(false);
    expect(unload.removed()).toBe(1);
    expect(unload.added()).toBe(1);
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
    // The phone card shows six of the twelve bars; the bar still opened the ballot with its choice selected.
    expect(page!.document.querySelectorAll(".maximized-card-flip .voting-list > .vote-row.is-selected")).toHaveLength(1);
    await clickIn(page!, page!.document.querySelector("#voteBar .vote-bar-back"));
    expect(dialog(page!)).not.toBeNull();
    expect(card.querySelector(".card-flip")!.classList.contains("is-flipped")).toBe(true);
    expect(page!.document.querySelector<HTMLButtonElement>("#voteBar .vote-bar-submit")!.disabled).toBe(false);
  });
});

describe("leaving the page by a link with a changed ballot (TWEAK201)", () => {
  function leavingLink(): HTMLAnchorElement {
    const doc = view!.home.document;
    const link = doc.createElement("a");
    link.href = "/manage";
    link.textContent = "Manage Your Polls";
    doc.body.appendChild(link);
    return link;
  }

  function clickLink(link: HTMLAnchorElement): boolean {
    const event = new view!.home.window.MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    link.dispatchEvent(event);
    return event.defaultPrevented;
  }

  it("asks with the discard dialog instead of leaving, and Discard restores the recorded vote", async () => {
    view = await mountCard(detail(4, { ...MULTI, myChoiceIds: ["c1"] }));
    await view.click(bar("c1"));
    await view.click(voteRow("c1"));
    await view.click(voteRow("c3"));
    expect(clickLink(leavingLink())).toBe(true);
    await view.home.settle();
    expect(view.dialog()!.querySelector(".modal-headline")!.textContent).toBe("Discard your vote?");
    await view.click(view.dialogAction("Discard vote"));
    expect(view.dialog()).toBeNull();
    expect(view.card.hasUnsavedChoices()).toBe(false);
  });

  it("asks a removal in its own words", async () => {
    view = await mountCard(detail(4, { ...MULTI, myChoiceIds: ["c1"] }));
    await view.click(bar("c1"));
    await view.click(voteRow("c1"));
    clickLink(leavingLink());
    await view.home.settle();
    expect(view.dialog()!.querySelector(".modal-headline")!.textContent).toBe("Discard your changed vote?");
  });

  it("lets the link go when nothing changed, or when its own handler keeps it in the page", async () => {
    view = await mountCard(detail(4, { ...MULTI, myChoiceIds: ["c1"] }));
    await view.click(bar("c1"));
    expect(view.isFlipped()).toBe(true);
    expect(clickLink(leavingLink())).toBe(false);
    expect(view.dialog()).toBeNull();
    await view.click(voteRow("c3"));
    const inPage = leavingLink();
    inPage.addEventListener("click", (event) => event.preventDefault());
    clickLink(inPage);
    await view.home.settle();
    expect(view.dialog()).toBeNull();
  });

  it("lets the link go on a poll voted by one click, once its vote is answered", async () => {
    view = await mountCard(detail(4));
    await view.click(bar("c2"));
    expect(view.vote.calls).toEqual([["c2"]]);
    expect(clickLink(leavingLink())).toBe(false);
    await view.home.settle();
    expect(view.dialog()).toBeNull();
  });
});
