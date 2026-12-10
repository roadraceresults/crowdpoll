import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll, polls } from "./helpers/poll-fixtures.js";
import { openPage, type BrowserPage, ON_TRENDING } from "./helpers/browser.js";
import { upsertRelation } from "../src/polls/userPolls.js";
import { countVote, flushDirty } from "../src/polls/counters.js";
import request from "supertest";
import type { Poll } from "../src/polls/store.js";

let ctx: TestContext;
let page: BrowserPage | null = null;
let users = 0;

const MAX_CHOICES = 12;
const SCRIPTS = ["app.js", "sharePoll.js", "discardDialog.js", "pollCard.js", "voteClient.js", "deltaClient.js", "votingDeck.js", "tabs.js", "trending.js", "newest.js", "searchTab.js", "liveResults.js"];

beforeAll(async () => {
  ctx = await startTestContext({ ENV_MAX_CHOICES: String(MAX_CHOICES), ENV_MIN_VOTE_REFRESH_INTERVAL: "5000", ENV_MIN_MANUAL_REFRESH_INTERVAL: "100" });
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

async function person(permissions?: string[]) {
  const email = `card-adder${users++}@example.com`;
  const forged = await forgeSession(ctx, email);
  if (permissions) await ctx.db.updateTable("user").set({ permissions }).where("id", "=", forged.userId).execute();
  return { ...forged, email };
}

const LUNCH = [
  { id: "c1", label: "Pizza", position: 0 },
  { id: "c2", label: "Sushi", position: 1 }
];

const many = (count: number) => Array.from({ length: count }, (_, i) => ({ id: `m${i + 1}`, label: `Choice ${i + 1}`, position: i }));

async function seed(viewer: { email: string }, overrides: Partial<Poll> = {}): Promise<Poll> {
  const poll = makePoll({
    _id: randomUUID(),
    title: "Lunch",
    pollVisibility: "Private Poll",
    pollSharingMode: "Anyone With The Link",
    // A poll whose bars open the ballot: several choices may be ticked, and the vote may change.
    choiceMode: "Multiple-Choice Poll",
    voteMutability: "Dynamic-Vote Poll",
    votersAddChoices: true,
    choices: LUNCH,
    ...overrides
  });
  await polls(ctx).insertOne(poll);
  await upsertRelation(ctx.db, viewer.email, poll._id, "linked");
  return poll;
}

let shownTab = "shared-with-you";

async function openShared(cookie: string, tab = "shared-with-you", beforeScripts?: (window: BrowserPage["window"]) => void): Promise<BrowserPage> {
  shownTab = tab;
  const opened = await openPage(ctx, "index.html", { cookie, url: ON_TRENDING, scripts: SCRIPTS, beforeScripts });
  await opened.click(`.tab[data-tab="${tab}"]`);
  await opened.settle(50);
  return opened;
}

const card = (p: BrowserPage) => p.document.querySelector(`.tab-panel[data-panel="${shownTab}"] .card-viewport`) as HTMLElement;
const flipped = (p: BrowserPage) => card(p).querySelector(".card-flip")!.classList.contains("is-flipped");
// TWEAK116: an Add your own choice button at the left of the bars' foot row opens a floating panel with the field.
type Face = "front" | "back";
const addButton = (p: BrowserPage, face: Face = "back") => card(p).querySelector(`.card-${face} .add-own-btn`) as HTMLButtonElement | null;
const panel = (p: BrowserPage) => card(p).querySelector(".add-own-float") as HTMLElement | null;
const panelOpen = (p: BrowserPage) => Boolean(panel(p) && !panel(p)!.hidden);
const field = (p: BrowserPage) => panel(p)!.querySelector(".add-own-input") as HTMLInputElement;
const saveButton = (p: BrowserPage) => panel(p)!.querySelector(".add-own-save") as HTMLButtonElement;
const cancelButton = (p: BrowserPage) => panel(p)!.querySelector(".add-own-cancel") as HTMLButtonElement;
const counter = (p: BrowserPage) => panel(p)!.querySelector(".add-own-counter")!.textContent;
const support = (p: BrowserPage) => p.document.getElementById(field(p).getAttribute("aria-describedby")!) as HTMLElement;
const rowShown = (p: BrowserPage, face: Face = "back") => Boolean(addButton(p, face));
const ballot = (p: BrowserPage) => Array.from(card(p).querySelectorAll(".voting-list > .vote-row")) as HTMLElement[];
const ballotLabels = (p: BrowserPage) => ballot(p).map((row) => row.textContent?.trim() ?? "");
const ticked = (p: BrowserPage) => ballot(p).filter((row) => row.classList.contains("is-selected")).map((row) => row.textContent?.trim());
const choicePosts = (p: BrowserPage) => p.requests.filter((r) => r.method === "POST" && r.url.endsWith("/choices"));
const snackbar = (p: BrowserPage) => p.document.querySelector(".m3-snackbar")?.textContent ?? "";

async function flip(p: BrowserPage) {
  (card(p).querySelector(".result-row") as HTMLButtonElement).click();
  await p.settle();
}

function type(p: BrowserPage, text: string, input: HTMLInputElement = field(p)) {
  input.focus();
  input.value = text;
  input.dispatchEvent(new p.window.Event("input", { bubbles: true }));
}

function key(p: BrowserPage, name: string, target: Element = field(p)) {
  target.dispatchEvent(new p.window.KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
}

async function enter(p: BrowserPage, input: HTMLInputElement = field(p)) {
  key(p, "Enter", input);
  await p.settle();
}

async function openAdding(p: BrowserPage, face: Face = "back") {
  addButton(p, face)!.click();
  await p.settle();
}

describe("Add your own choice on the voting face (TWEAK116)", () => {
  it("is a button at the left of the ballot's foot row on a poll that takes new choices, above the first row maximized, with no field row", async () => {
    const voter = await person();
    await seed(voter);
    page = await openShared(voter.cookie);
    await flip(page);
    const button = addButton(page)!;
    expect(button.tagName).toBe("BUTTON");
    expect(button.type).toBe("button");
    expect(button.textContent).toBe("Add your own choice");
    const foot = card(page).querySelector(".voting-list")!.lastElementChild!;
    expect(foot.classList.contains("more-item")).toBe(true);
    expect(foot.firstElementChild).toBe(button);
    expect(page.document.querySelector(".add-own-item")).toBeNull();
    expect(page.document.querySelector(".add-choice-btn")).toBeNull();

    (card(page).querySelector(".card-back .maximize-btn") as HTMLButtonElement).click();
    await page.settle();
    expect(card(page).classList.contains("maximized-card-viewport")).toBe(true);
    expect(addButton(page)).toBe(button);
    // TWEAK126: maximized, alone in a row of its own above the first ballot row.
    const top = card(page).querySelector(".voting-list")!.firstElementChild!;
    expect(top.matches("li.more-item.is-top-row")).toBe(true);
    expect(top.firstElementChild).toBe(button);
    expect(top.nextElementSibling!.classList.contains("vote-row")).toBe(true);
    expect(card(page).querySelector(".voting-list")!.lastElementChild!.classList.contains("vote-row")).toBe(true);
  });

  it("is absent when the setting is off, the poll is not open, the vote is final, a grant is missing or the poll is full", async () => {
    const offVoter = await person();
    await seed(offVoter, { votersAddChoices: false });
    page = await openShared(offVoter.cookie);
    expect(page.document.querySelector(".add-own-btn")).toBeNull();
    page.close();

    const closedVoter = await person();
    await seed(closedVoter, { pollState: "CLOSED", endAt: new Date() });
    page = await openShared(closedVoter.cookie);
    expect(page.document.querySelector(".add-own-btn")).toBeNull();
    page.close();

    const finalVoter = await person();
    const finalPoll = await seed(finalVoter, { voteMutability: "Final-Vote Poll" });
    await ctx.db.insertInto("votes").values({ poll_id: finalPoll._id, email: finalVoter.email, user_name: "", choice_ids: ["c1"], voted_at: new Date() }).execute();
    await countVote(ctx.cache, finalPoll._id, ["c1"], [], true, new Date());
    page = await openShared(finalVoter.cookie);
    expect(page.document.querySelector(".add-own-btn")).toBeNull();
    page.close();

    const noVote = await person(["View Polls"]);
    await seed(noVote);
    page = await openShared(noVote.cookie);
    expect(page.document.querySelector(".add-own-btn")).toBeNull();
    page.close();

    const noView = await person(["Vote on Polls"]);
    await seed(noView);
    page = await openShared(noView.cookie);
    expect(page.document.querySelector(".add-own-btn")).toBeNull();
    page.close();

    const fullVoter = await person();
    await seed(fullVoter, { choices: many(MAX_CHOICES) });
    page = await openShared(fullVoter.cookie);
    await flip(page);
    expect(rowShown(page)).toBe(false);
  });

  it("stays for the creator after their final vote", async () => {
    const creator = await person();
    const poll = await seed(creator, { voteMutability: "Final-Vote Poll" });
    await ctx.db.updateTable("polls").set({ created_by_id: creator.userId }).where("id", "=", poll._id).execute();
    await upsertRelation(ctx.db, creator.email, poll._id, "created");
    await ctx.db.insertInto("votes").values({ poll_id: poll._id, email: creator.email, user_name: "", choice_ids: ["c1"], voted_at: new Date() }).execute();
    await countVote(ctx.cache, poll._id, ["c1"], [], true, new Date());
    page = await openShared(creator.cookie, "your-polls");
    await flip(page);
    expect(rowShown(page)).toBe(true);
  });

  it("is never offered to a guest", async () => {
    const someone = await person();
    await seed(someone);
    page = await openPage(ctx, "index.html", { scripts: SCRIPTS });
    expect(page.document.querySelector(".add-own-btn")).toBeNull();
  });

  it("opens a panel over the card: the intro, the New Poll Choice field, a counter, a support line, Cancel and a disabled Save", async () => {
    const voter = await person();
    await seed(voter);
    page = await openShared(voter.cookie);
    await flip(page);
    expect(panel(page)).toBeNull();
    await openAdding(page);
    const opened = panel(page)!;
    expect(opened.hidden).toBe(false);
    expect(opened.parentElement).toBe(card(page));
    expect(opened.getAttribute("role")).toBe("dialog");
    expect(opened.getAttribute("aria-label")).toBe("Add your own choice");
    expect(opened.querySelector(".add-own-intro")!.textContent).toBe("This poll allows you to add your own choice.");
    // TWEAK123: the field, then the intro under it, then Cancel and Save.
    expect(Array.from(opened.children).map((child) => child.className)).toEqual(["add-own-field", "add-own-intro", "add-own-actions"]);
    const label = opened.querySelector("label.add-own-label") as HTMLLabelElement;
    expect(label.textContent).toBe("New Poll Choice");
    const input = field(page);
    expect(label.htmlFor).toBe(input.id);
    expect(input.type).toBe("text");
    expect(input.getAttribute("autocomplete")).toBe("off");
    expect(input.maxLength).toBe(35);
    expect(input.placeholder).toBe("enter your choice here");
    expect(page.document.activeElement).toBe(input);
    expect(support(page).classList.contains("add-own-support")).toBe(true);
    expect(support(page).getAttribute("aria-live")).toBe("polite");
    expect(support(page).hidden).toBe(true);
    expect(opened.contains(support(page))).toBe(true);
    expect(counter(page)).toBe("");
    expect(cancelButton(page).textContent).toBe("Cancel");
    expect(saveButton(page).textContent).toBe("Save");
    expect(saveButton(page).disabled).toBe(true);
    expect(card(page).classList.contains("has-instruction-float")).toBe(true);
    expect(flipped(page)).toBe(true);
  });

  it("opens with its bottom on the bottom of the last ballot row", async () => {
    const voter = await person();
    await seed(voter);
    page = await openShared(voter.cookie);
    await flip(page);
    await openAdding(page);
    cancelButton(page).click();
    const rect = (top: number, bottom: number) => ({ top, bottom, left: 0, right: 0, width: 0, height: bottom - top, x: 0, y: top, toJSON: () => ({}) }) as DOMRect;
    card(page).getBoundingClientRect = () => rect(1000, 1400);
    ballot(page).at(-1)!.getBoundingClientRect = () => rect(1150, 1180);
    Object.defineProperty(card(page), "offsetHeight", { configurable: true, value: 400 });
    Object.defineProperty(panel(page)!, "offsetHeight", { configurable: true, value: 100 });
    await openAdding(page);
    expect(panel(page)!.style.top).toBe("80px");
  });

  it("closes with Cancel or Escape, empty, giving focus back to the button", async () => {
    const voter = await person();
    await seed(voter);
    page = await openShared(voter.cookie);
    await flip(page);
    await openAdding(page);
    type(page, "Tacos");
    cancelButton(page).click();
    expect(panelOpen(page)).toBe(false);
    expect(page.document.activeElement).toBe(addButton(page));
    await openAdding(page);
    expect(field(page).value).toBe("");
    type(page, "Tacos");
    key(page, "Escape");
    expect(panelOpen(page)).toBe(false);
    expect(field(page).value).toBe("");
    expect(choicePosts(page)).toHaveLength(0);
  });
});

describe("saving from the add-your-own panel", () => {
  it("adds the trimmed choice once, unticked and last, keeping the ticks, and closes the panel", async () => {
    const voter = await person();
    const poll = await seed(voter);
    page = await openShared(voter.cookie);
    await flip(page);
    // The bar's click ticked Pizza; Sushi is ticked beside it.
    ballot(page)[1]!.click();
    const before = ticked(page);
    expect(before).toEqual(["Pizza", "Sushi"]);
    await openAdding(page);
    type(page, "  Tacos ");
    expect(saveButton(page).disabled).toBe(false);
    saveButton(page).click();
    await page.settle();
    expect(choicePosts(page)).toHaveLength(1);
    expect(choicePosts(page)[0]!.url).toBe(`/api/polls/${poll._id}/choices`);
    expect(choicePosts(page)[0]!.body).toEqual({ label: "Tacos" });
    expect(ballotLabels(page).at(-1)).toBe("Tacos");
    expect(ticked(page)).toEqual(before);
    expect(panelOpen(page)).toBe(false);
    expect(field(page).value).toBe("");
    expect(page.document.activeElement).toBe(addButton(page));
    expect(flipped(page)).toBe(true);
    expect(snackbar(page)).toBe("Choice added");
  });

  it("saves with Enter too", async () => {
    const voter = await person();
    await seed(voter);
    page = await openShared(voter.cookie);
    await flip(page);
    await openAdding(page);
    type(page, "Tacos");
    await enter(page);
    expect(choicePosts(page)).toHaveLength(1);
    expect(ballotLabels(page).at(-1)).toBe("Tacos");
  });

  it("keeps an added choice through a vote for it, on the card and in the creator's voter count", async () => {
    const voter = await person();
    // A poll voted on by its bars: the added choice's bar casts the vote, the card staying on its results.
    const poll = await seed(voter, { choiceMode: "Single-Choice Poll" });
    await ctx.db.updateTable("polls").set({ created_by_id: voter.userId }).where("id", "=", poll._id).execute();
    await upsertRelation(ctx.db, voter.email, poll._id, "created");
    page = await openShared(voter.cookie, "your-polls");
    await openAdding(page, "front");
    type(page, "Tacos");
    await enter(page);
    const added = Array.from(card(page).querySelectorAll(".results-list > .result-row")).at(-1) as HTMLElement;
    expect(added.querySelector(".result-label")!.textContent).toBe("Tacos");
    added.click();
    await page.settle(300);
    expect(flipped(page)).toBe(false);
    const front = card(page).querySelector(".card-front")!.textContent!.replace(/\s+/g, " ");
    expect(front).toContain("Tacos100%");
    expect(front).toContain("1 vote");
    expect([...ballotLabels(page)].sort()).toEqual(["Pizza", "Sushi", "Tacos"]);
    await flushDirty({ db: ctx.db, cache: ctx.cache });
    const list = await request(ctx.app).get("/api/admin/polls").set("Cookie", voter.cookie);
    expect(list.body.polls.find((p: { pid: string }) => p.pid === poll._id).voteCount).toBe(1);
  });

  it("sends nothing while the field is empty or holds a listed choice, which it names as you type, ignoring case and spacing", async () => {
    const voter = await person();
    await seed(voter);
    page = await openShared(voter.cookie);
    await flip(page);
    await openAdding(page);
    type(page, "   ");
    expect(saveButton(page).disabled).toBe(true);
    await enter(page);
    type(page, "  pizza ");
    expect(support(page).hidden).toBe(false);
    expect(support(page).textContent).toBe("This poll already has that choice.");
    expect(field(page).getAttribute("aria-invalid")).toBe("true");
    expect(saveButton(page).disabled).toBe(true);
    await enter(page);
    expect(choicePosts(page)).toHaveLength(0);
    type(page, "Pizza place");
    expect(support(page).hidden).toBe(true);
    expect(field(page).hasAttribute("aria-invalid")).toBe(false);
    expect(saveButton(page).disabled).toBe(false);
    expect(counter(page)).toBe("11 / 35");
  });

  it("cuts a paste to fit, with line breaks made spaces", async () => {
    const voter = await person();
    await seed(voter);
    page = await openShared(voter.cookie);
    await flip(page);
    await openAdding(page);
    const paste = new page.window.Event("paste", { bubbles: true, cancelable: true }) as Event & { clipboardData: unknown };
    paste.clipboardData = { getData: () => "first line\nsecond line " + "x".repeat(35) };
    field(page).dispatchEvent(paste);
    expect(field(page).value).toBe(("first line second line " + "x".repeat(35)).slice(0, 35));
    expect(counter(page)).toBe("35 / 35");
  });

  it("shows a refusal under the field, keeping the panel, the text and focus: the server's words, a wait, or a failure", async () => {
    const voter = await person();
    await seed(voter);
    page = await openShared(voter.cookie);
    await flip(page);
    await openAdding(page);
    type(page, "shit");
    await enter(page);
    expect(panelOpen(page)).toBe(true);
    expect(support(page).textContent).toBe("The added choice uses language that is not permitted.");
    expect(field(page).value).toBe("shit");
    expect(field(page).getAttribute("aria-invalid")).toBe("true");
    expect(page.document.activeElement).toBe(field(page));

    for (const k of await ctx.cache.scan("floor:*")) await ctx.cache.del(k);
    type(page, "Tacos");
    await enter(page);
    expect(panelOpen(page)).toBe(false);
    await openAdding(page);
    type(page, "Curry");
    await enter(page);
    expect(support(page).textContent).toBe("Please wait a moment and try again.");
    expect(field(page).value).toBe("Curry");

    const served = page.window.fetch;
    page.window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === "POST") throw new TypeError("offline");
      return served(input, init);
    }) as typeof fetch;
    type(page, "Ramen");
    await enter(page);
    expect(support(page).textContent).toBe("Your choice could not be added. Please try again.");
    expect(field(page).value).toBe("Ramen");
  });

  it("logs nothing to the console", async () => {
    const voter = await person();
    await seed(voter);
    page = await openShared(voter.cookie);
    const logged: unknown[] = [];
    for (const method of ["log", "warn", "error"] as const) page.window.console[method] = (...args: unknown[]) => void logged.push(args);
    await flip(page);
    await openAdding(page);
    type(page, "Tacos");
    await enter(page);
    expect(logged).toEqual([]);
  });
});

describe("an open panel through live updates", () => {
  it("keeps the same field, its text, caret and focus when the poll is applied again", async () => {
    const voter = await person();
    const poll = await seed(voter);
    page = await openShared(voter.cookie);
    await flip(page);
    await openAdding(page);
    const input = field(page);
    type(page, "Tacos");
    input.setSelectionRange(1, 3);
    const tabs = (page.window as unknown as { Tabs: { applyAddedChoices(tab: string, pid: string, answer: object): void } }).Tabs;
    tabs.applyAddedChoices(shownTab, poll._id, { contentVersion: 99, choices: [...LUNCH, { id: "c3", label: "Curry", position: 2 }] });
    await page.settle();
    expect(ballotLabels(page)).toContain("Curry");
    expect(panelOpen(page)).toBe(true);
    expect(field(page)).toBe(input);
    expect(input.value).toBe("Tacos");
    expect([input.selectionStart, input.selectionEnd]).toEqual([1, 3]);
    expect(page.document.activeElement).toBe(input);
  });

  it("keeps focus and caret when the grid moves the card", async () => {
    const voter = await person();
    const first = await seed(voter, { title: "First" });
    const second = await seed(voter, { title: "Second" });
    page = await openShared(voter.cookie);
    const w = page.window as unknown as {
      Tabs: { createGrid(el: Element, opts: object): { render(state: object): void } };
      DeltaClient: { createTabState(): { order: string[]; cards: Map<string, unknown>; counts: Map<string, unknown>; overlay: Map<string, unknown> } };
    };
    const gridEl = page.document.createElement("div");
    page.document.body.appendChild(gridEl);
    const grid = w.Tabs.createGrid(gridEl, { tab: "shared-with-you" });
    const state = w.DeltaClient.createTabState();
    for (const pid of [first._id, second._id]) {
      const body = (await request(ctx.app).get(`/api/me/polls/${pid}`).set("Cookie", voter.cookie)).body;
      state.cards.set(pid, body.poll);
      state.counts.set(pid, body.counts);
      state.overlay.set(pid, body.overlay);
    }
    state.order = [first._id, second._id];
    grid.render(state);
    const moved = gridEl.children[1] as HTMLElement;
    (moved.querySelector(".result-row") as HTMLButtonElement).click();
    await page.settle();
    (moved.querySelector(".card-back .add-own-btn") as HTMLButtonElement).click();
    await page.settle();
    const input = moved.querySelector(".add-own-float .add-own-input") as HTMLInputElement;
    type(page, "Tacos", input);
    input.setSelectionRange(2, 2);
    state.order = [second._id, first._id];
    grid.render(state);
    expect(gridEl.firstElementChild).toBe(moved);
    expect(page.document.activeElement).toBe(input);
    expect([input.selectionStart, input.selectionEnd]).toEqual([2, 2]);
    expect(input.value).toBe("Tacos");
  });

  it("keeps room for the button's row: a ballot that fits only without it opens maximized", async () => {
    const voter = await person();
    await seed(voter, { choices: many(10) });
    page = await openShared(voter.cookie);
    Object.defineProperty(card(page).querySelector(".voting-scroll-wrap")!, "clientHeight", { configurable: true, get: () => 259 });
    await flip(page);
    expect(card(page).classList.contains("maximized-card-viewport")).toBe(true);
    expect(flipped(page)).toBe(true);
  });

  it("holds a compact Voting Center open while the panel is open, and turns it at the next update after it closes", async () => {
    const voter = await person();
    const poll = await seed(voter, { choices: [...LUNCH, { id: "c3", label: "Curry", position: 2 }] });
    page = await openShared(voter.cookie);
    await flip(page);
    await openAdding(page);
    type(page, "Tac");
    Object.defineProperty(card(page).querySelector(".voting-scroll-wrap")!, "clientHeight", { configurable: true, get: () => 51 });
    const tabs = (page.window as unknown as { Tabs: { applyAddedChoices(tab: string, pid: string, answer: object): void } }).Tabs;
    const again = () => tabs.applyAddedChoices(shownTab, poll._id, { contentVersion: 1, choices: poll.choices });
    again();
    await page.settle();
    expect(flipped(page)).toBe(true);
    expect(field(page).value).toBe("Tac");

    cancelButton(page).click();
    again();
    await page.settle();
    expect(flipped(page)).toBe(false);
  });
});

describe("filling the poll from the panel", () => {
  it("removes the button and moves focus to the enabled Cast button", async () => {
    const voter = await person();
    await seed(voter, { choices: many(MAX_CHOICES - 1) });
    page = await openShared(voter.cookie);
    await flip(page);
    await openAdding(page);
    type(page, "Last one");
    await enter(page);
    expect(rowShown(page)).toBe(false);
    expect(panelOpen(page)).toBe(false);
    expect(page.document.activeElement).toBe(card(page).querySelector(".submit-vote-btn"));
  });

  it("moves focus to Maximize when Cast is disabled", async () => {
    const voter = await person();
    await seed(voter, { choices: many(MAX_CHOICES - 1) });
    page = await openShared(voter.cookie);
    await flip(page);
    ballot(page).find((row) => row.classList.contains("is-selected"))!.click();
    await openAdding(page);
    type(page, "Last one");
    await enter(page);
    expect(rowShown(page)).toBe(false);
    expect(page.document.activeElement).toBe(card(page).querySelector(".card-back .maximize-btn"));
  });
});

describe("Add your own choice on the results face (TWEAK116)", () => {
  const bars = (p: BrowserPage) => Array.from(card(p).querySelectorAll(".results-list > .result-row")) as HTMLElement[];
  // TWEAK168: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. On the grid the buttons head the
  // card foot's columns, Add your own choice the left one.
  const footStart = (p: BrowserPage) => card(p).querySelector(".card-front .card-foot-start") as HTMLElement;
  const footEnd = (p: BrowserPage) => card(p).querySelector(".card-front .card-foot-end") as HTMLElement;
  // A button in the foot leaves the bar area 24px less (its 32px and 4px, less the 12px the foot gives back).
  const roomForTen = (p: BrowserPage) => {
    const area = card(p).querySelector(".results-scroll-wrap")!;
    const foot = card(p).querySelector(".card-front .card-foot")!;
    Object.defineProperty(area, "clientHeight", { configurable: true, get: () => 259 - (foot.matches(".has-show-all, .has-add-own") ? 24 : 0) });
  };
  const redraw = async (p: BrowserPage) => {
    p.window.dispatchEvent(new p.window.Event("resize"));
    await p.settle(150);
  };

  it("heads the foot's left column, Show all the right one, and stands alone above the first bar maximized", async () => {
    const voter = await person();
    await seed(voter, { choices: many(11) });
    page = await openShared(voter.cookie);
    roomForTen(page);
    await redraw(page);
    const button = addButton(page, "front")!;
    expect(footStart(page).firstElementChild).toBe(button);
    expect(footEnd(page).firstElementChild!.classList.contains("more-row")).toBe(true);
    expect(card(page).querySelector(".results-list > .more-item")).toBeNull();

    (card(page).querySelector(".card-front .maximize-btn") as HTMLButtonElement).click();
    await page.settle();
    expect(addButton(page, "front")).toBe(button);
    // TWEAK126: maximized, alone in a row of its own above the first bar; restored, back in the foot.
    const list = card(page).querySelector(".results-list")!;
    expect(list.firstElementChild!.matches("li.more-item.is-top-row")).toBe(true);
    expect(list.firstElementChild!.firstElementChild).toBe(button);
    expect(list.firstElementChild!.nextElementSibling!.classList.contains("result-row")).toBe(true);
    expect(list.querySelectorAll(".result-row")).toHaveLength(11);
    expect(card(page).querySelector(".results-list .more-row")).toBeNull();
    expect(card(page).querySelector(".card-front .card-foot .more-row, .card-front .card-foot .add-own-btn")).toBeNull();
  });

  it("shows as many bars as a viewer who may not add, the button taking no bar's place", async () => {
    const voter = await person();
    await seed(voter, { choices: many(11) });
    page = await openShared(voter.cookie);
    roomForTen(page);
    await redraw(page);
    // TWEAK88: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The count the area holds today; the point is that both viewers see the same.
    const shown = bars(page).length;
    expect(shown).toBeGreaterThan(1);
    expect(shown).toBeLessThan(11);
    page.close();

    const other = await person();
    await seed(other, { choices: many(11), votersAddChoices: false });
    page = await openShared(other.cookie);
    roomForTen(page);
    await redraw(page);
    expect(addButton(page, "front")).toBeNull();
    expect(bars(page)).toHaveLength(shown);
    expect(card(page).querySelector(".card-front .card-foot .more-row")).not.toBeNull();
  });

  it("stays in the foot when every choice fits, with no Show all", async () => {
    const voter = await person();
    await seed(voter);
    page = await openShared(voter.cookie);
    expect(footStart(page).firstElementChild).toBe(addButton(page, "front"));
    expect(footEnd(page).querySelector(".more-row")).toBeNull();
  });

  it("neither turns nor maximizes the card when it or its panel is clicked", async () => {
    const voter = await person();
    await seed(voter);
    page = await openShared(voter.cookie);
    await openAdding(page, "front");
    field(page).click();
    panel(page)!.click();
    await page.settle();
    expect(panelOpen(page)).toBe(true);
    expect(flipped(page)).toBe(false);
    expect(card(page).classList.contains("maximized-card-viewport")).toBe(false);
  });

  it("adds a choice that shows at 0% on the results, here and on the poll's other cards", async () => {
    const voter = await person();
    await seed(voter);
    page = await openShared(voter.cookie);
    await page.click('.tab[data-tab="home"]');
    await page.settle(400);
    shownTab = "home";
    await openAdding(page, "front");
    type(page, "Tacos");
    await enter(page);
    expect(flipped(page)).toBe(false);
    expect(card(page).querySelector(".card-front")!.textContent!.replace(/\s+/g, " ")).toContain("Tacos0%");
    expect(page.document.activeElement).toBe(addButton(page, "front"));
    const shared = page.document.querySelector('.tab-panel[data-panel="shared-with-you"] .card-viewport .card-front')!;
    expect(shared.textContent).toContain("Tacos");
  });

  it("moves focus to Maximize once the poll is full", async () => {
    const voter = await person();
    await seed(voter, { choices: many(MAX_CHOICES - 1) });
    page = await openShared(voter.cookie);
    await openAdding(page, "front");
    type(page, "Last one");
    await enter(page);
    expect(addButton(page, "front")).toBeNull();
    expect(page.document.activeElement).toBe(card(page).querySelector(".card-front .maximize-btn"));
  });

  it("closes when the card turns to its voting face", async () => {
    const voter = await person();
    await seed(voter);
    page = await openShared(voter.cookie);
    await openAdding(page, "front");
    await flip(page);
    expect(panelOpen(page)).toBe(false);
  });
});

describe("the add-your-own sheet (TWEAK116)", () => {
  it("styles the button with More choices, the panel with the floating Voting Instructions, and the field with tokens", async () => {
    const { readFileSync } = await import("node:fs");
    const wide = readFileSync("src/public/pollCard-m3.css", "utf8").replace(/\r\n/g, "\n");
    expect(wide).toContain("  .card-face .show-all-row,\n  .card-face .add-own-btn{");
    expect(wide).toContain(".card-face .more-item > .add-own-btn{ margin-right:auto; }");
    expect(wide).toContain(".voting-instruction-float,\n.add-own-float{");
    expect(wide).toContain(':root[data-theme="dark"] :is(.voting-instruction-float, .add-own-float){ border:1px solid var(--md-sys-color-on-surface); }');
    const phone = readFileSync("src/public/phone-card-m3.css", "utf8").replace(/\r\n/g, "\n");
    expect(phone).toContain("  .card-face .show-all-row,\n  .card-face .add-own-btn{");
    expect(phone).not.toContain("add-own-item");
    const sheet = readFileSync("src/public/add-own-m3.css", "utf8");
    expect(sheet).not.toContain("add-own-item");
    expect(sheet).toMatch(/\.add-own-input\{[^}]*box-shadow:inset 0 -1px 0 var\(--md-sys-color-on-surface\);/);
    expect(sheet).toMatch(/\.add-own-save\{[^}]*background:var\(--crowdpoll-color-control\);/);
    expect(sheet).not.toMatch(/font-size:\s*\d/);
    // TWEAK121: room on the left, and the label in the title face and the text colour.
    // The developer's 20px above phones; TWEAK128: 32px on phones, where the panel spans the screen.
    expect(sheet).toContain(".card-viewport > .add-own-float{ padding-left:20px; }");
    const phoneSheet = readFileSync("src/public/phone-card-m3.css", "utf8");
    expect(phoneSheet).toContain(".card-viewport > .add-own-float{ padding-left:32px; }");
    // TWEAK123: the intro under the field's line, 16px above the buttons. TWEAK88: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. 10px under the field.
    expect(sheet).toMatch(/\.add-own-field\{[^}]*margin:0 0 10px;/);
    expect(sheet).toMatch(/\.add-own-intro\{[^}]*margin:0 0 16px;/);
    expect(sheet).toMatch(/\.add-own-label\{[^}]*font-family:var\(--crowdpoll-branding-title-font\);[^}]*color:var\(--md-sys-color-on-surface\);/);
  });
});
