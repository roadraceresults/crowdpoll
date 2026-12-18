/**
 * The admin card in a browser: the five-step wizard for a new poll, the same
 * wizard for an existing poll, the Settings Summary and its Summary Text links,
 * the read-only face and its when-line.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll, polls, voteHistory } from "./helpers/poll-fixtures.js";
import { openPage, type BrowserPage } from "./helpers/browser.js";
import type { Poll } from "../src/polls/store.js";
import { BAR_PALETTE, BAR_PALETTE_DARK } from "../src/polls/barPalette.js";

const ADMIN = "admin-wizard-client@example.com";
const CREATOR = "creator-wizard-client@example.com";
let ctx: TestContext;
let cookie = "";
let creatorCookie = "";
let creatorId = "";
let page: BrowserPage | null = null;
/** The JSON body of every request the page sent, in order. */
let bodies: { method: string; url: string; body: Record<string, unknown> | null; keepalive?: boolean }[] = [];
let clipboardText = "";
let phoneLayout = false;

beforeAll(async () => {
  ctx = await startTestContext({ ENV_ADMINS: ADMIN, ENV_POLL_ADMIN_PAGE_REFRESH_INTERVAL: "60000" });
  cookie = (await forgeSession(ctx, ADMIN)).cookie;
  const creator = await forgeSession(ctx, CREATOR);
  creatorCookie = creator.cookie;
  creatorId = creator.userId;
});

afterAll(async () => {
  page?.close();
  await ctx.stop();
});

beforeEach(async () => {
  page?.close();
  page = null;
  bodies = [];
  clipboardText = "";
  phoneLayout = false;
  await polls(ctx).deleteMany({});
  await voteHistory(ctx).deleteMany({});
});

async function open(sessionCookie = cookie): Promise<BrowserPage> {
  page?.close();
  const p = await openPage(ctx, "admin.html", {
    cookie: sessionCookie,
    url: "http://localhost/admin",
    scripts: ["m3-ripple.js", "app.js", "notesEditor.js", "sharePoll.js", "discardDialog.js", "setupChecklist.js", "adminCard.js", "adminList.js"],
    beforeScripts: (window) => {
      if (phoneLayout) {
        window.matchMedia = ((query: string) => ({
          matches: query === "(max-width: 640px)",
          media: query,
          addEventListener: () => {},
          removeEventListener: () => {}
        })) as unknown as typeof window.matchMedia;
      }
      Object.defineProperty(window.navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: async (text: string) => { clipboardText = text; },
          readText: async () => clipboardText
        }
      });
    }
  });
  p.window.HTMLElement.prototype.scrollIntoView = () => {};
  const send = p.window.fetch;
  p.window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const body = typeof init?.body === "string" ? JSON.parse(init.body) : null;
    bodies.push({ method: (init?.method ?? "GET").toUpperCase(), url, body, keepalive: init?.keepalive === true });
    return send(input, init);
  }) as typeof fetch;
  page = p;
  return p;
}

async function seed(...items: Poll[]) {
  for (const poll of items) await polls(ctx).insertOne(poll);
}

/** Every list is rows: the poll's row is opened first when it is closed. */
function openRow(p: BrowserPage, title: string) {
  const row = Array.from(p.document.querySelectorAll<HTMLButtonElement>("#pollList .admin-result-row")).find((r) =>
    (r.querySelector(".admin-result-title")?.textContent ?? "").includes(title)
  );
  if (row && row.getAttribute("aria-expanded") !== "true") row.click();
}

function cardWith(p: BrowserPage, title: string) {
  openRow(p, title);
  return Array.from(p.document.querySelectorAll<HTMLElement>("#pollList .poll-admin-card")).find((c) =>
    (c.querySelector(".setup-heading-title")?.textContent ?? "").includes(title)
  )!;
}
/** The open card: one card at a time, and it looks the same whether a step is open in it or not. */
const wizardCard = (p: BrowserPage) => p.document.querySelector<HTMLElement>(".poll-admin-card")!;
const finalRow = (card: HTMLElement) => card.querySelector<HTMLButtonElement>(".setup-final > button.setup-row-head")!;
const heading = (card: HTMLElement) => card.querySelector(".wizard-panel-heading")?.textContent ?? "";
/** The settings rows that open: a row is found by a text its head holds. */
const links = (card: HTMLElement) => Array.from(card.querySelectorAll<HTMLElement>("button.setup-row-head"));
const link = (card: HTMLElement, text: string) => links(card).find((l) => (l.textContent ?? "").includes(text))!;
const footerButton = (card: HTMLElement, text: string) =>
  Array.from(card.querySelectorAll<HTMLButtonElement>(".wizard-footer button, .wizard-step-nav button")).find((b) => b.textContent === text)!;
const rows = (card: HTMLElement) => Array.from(card.querySelectorAll<HTMLElement>(".setup-row"));
const statuses = (card: HTMLElement) => rows(card).map((row) => row.dataset.status);
const rowOf = (card: HTMLElement, n: number) => card.querySelector<HTMLElement>(`.setup-row[data-step="${n}"]`)!;
/** The value lines of row `n`. */
const rowLines = (card: HTMLElement, n: number) => Array.from(rowOf(card, n).querySelectorAll(".setup-row-line")).map((l) => l.textContent);
const openStep = (card: HTMLElement) => card.querySelector<HTMLElement>(".setup-row.is-open")?.dataset.step ?? "";
/** The steps whose row opens the editor from the read-only face. */
const openable = (card: HTMLElement) => rows(card).filter((row) => row.querySelector("button.setup-row-head")).map((row) => row.dataset.step);
/** Every step passed: a seeded draft opens at the row that is tapped. */
const PASSED = [1, 2, 3, 4, 5];
const primary = (card: HTMLElement) => card.querySelector<HTMLButtonElement>(".wizard-primary")!;
/** The list's last row once every step is Done: the one Go Live of a wizard. */
const goLiveRow = (card: HTMLElement) => card.querySelector<HTMLButtonElement>(".setup-final > button.setup-go-live")!;
const footerTexts = (card: HTMLElement) => Array.from(card.querySelectorAll<HTMLButtonElement>(".wizard-footer button, .wizard-step-nav button")).map((b) => b.textContent);
const sent = (path: string) => bodies.filter((b) => b.method === "POST" && b.url.endsWith(path));
/** The saves that closed a step (OK, Finish set-up, Close), not the ones made on the way to another step. */
const finalSaves = () => sent("/save").filter((b) => b.body!.keepSession !== true);

function type(p: BrowserPage, field: HTMLInputElement | HTMLTextAreaElement, value: string) {
  field.value = value;
  field.dispatchEvent(new p.window.Event("input", { bubbles: true }));
}

function blur(p: BrowserPage, field: HTMLElement) {
  field.dispatchEvent(new p.window.Event("blur"));
  field.dispatchEvent(new p.window.FocusEvent("focusout", { bubbles: true }));
}

async function next(p: BrowserPage) {
  // How cannot be completed without an answer to its first question, which has no default.
  const many = [...wizardCard(p).querySelectorAll<HTMLInputElement>('input[name^="howmany-"]')];
  if (many.length && !many.some((input) => input.checked)) await pick(p, "howmany", "one");
  // The last step has no step button (TWEAK29): OK finishes it.
  (wizardCard(p).querySelector(".wizard-primary, .wizard-next") ?? wizardCard(p).querySelector(".wizard-finish-later") as HTMLButtonElement).click();
  await p.settle(60);
}

/** Finishes a new poll's set-up from wherever it stands, then presses Go Live. */
async function goLive(p: BrowserPage) {
  await finishSetup(p);
  expect(wizardCard(p).querySelector(".wizard-primary")).toBeNull();
  goLiveRow(wizardCard(p)).click();
  await p.settle(250);
}

/** Passes every step still open of a new poll, until all rows are closed. */
async function finishSetup(p: BrowserPage) {
  for (let i = 0; i < 7 && openStep(wizardCard(p)); i++) await next(p);
  await p.settle(100);
}

async function pick(p: BrowserPage, name: string, value: string) {
  const input = wizardCard(p).querySelector<HTMLInputElement>(`input[name^="${name}-"][value="${value}"]`)!;
  input.checked = true;
  input.dispatchEvent(new p.window.Event("change", { bubbles: true }));
  await p.settle();
}

async function createPoll(p: BrowserPage) {
  await p.click("#createPollBtn");
  await p.settle(50);
  return wizardCard(p);
}

const titleField = (p: BrowserPage) => wizardCard(p).querySelector<HTMLInputElement>('[id^="pollTitle-"]')!;
/** The Choices textarea, opening the list from its preview first when it is closed. */
function choicesBox(p: BrowserPage): HTMLTextAreaElement {
  const open = () => wizardCard(p).querySelector<HTMLTextAreaElement>('textarea[aria-label="Choices"]');
  if (!open()) wizardCard(p).querySelector<HTMLElement>(".wizard-choices-preview")?.click();
  return open()!;
}

/** Answers Steps 1–3 of a new poll: a title and two choices. */
async function answerFirstSteps(p: BrowserPage, title = "Bake sale") {
  await next(p);
  type(p, titleField(p), title);
  await next(p);
  type(p, choicesBox(p), "Cakes\nCookies");
  blur(p, choicesBox(p));
  await next(p);
}

/** Answers Steps 1 and 2 of a new poll and types two choices, staying on the Choices step, where the colors are. */
async function answerToChoices(p: BrowserPage, title = "Bake sale", lines = "Cakes\nCookies") {
  await next(p);
  type(p, titleField(p), title);
  await next(p);
  type(p, choicesBox(p), lines);
  blur(p, choicesBox(p));
  await p.settle();
}

const colorsRadio = (p: BrowserPage, value: "yes" | "no") =>
  wizardCard(p).querySelector<HTMLInputElement>(`input[name^="colors-"][value="${value}"]`)!;

/** Picks Yes for the Choices step's "Select colors for the poll choices", under More options, which shows the color pickers. */
async function colorsOn(p: BrowserPage) {
  const yes = colorsRadio(p, "yes");
  if (!yes.checked) {
    yes.click();
    await p.settle();
  }
}

describe("leaving the page while editing (TWEAK335)", () => {
  const released = () => bodies.filter((b) => b.method === "DELETE" && b.url.endsWith("/edit-session"));

  it("releases the held edit session with keepalive when the page is hidden, so a refresh can edit again", async () => {
    const p = await open();
    await createPoll(p);
    const taken = sent("/edit-session");
    expect(taken).toHaveLength(1);
    p.window.dispatchEvent(new p.window.Event("pagehide"));
    await p.settle(50);
    expect(released()).toHaveLength(1);
    expect(released()[0]!.keepalive).toBe(true);
    expect(released()[0]!.body).toEqual({ clientGuid: taken[0]!.body!.clientGuid });
  });

  it("sends nothing when the page is hidden with no session held", async () => {
    const p = await open();
    p.window.dispatchEvent(new p.window.Event("pagehide"));
    await p.settle(50);
    expect(released()).toHaveLength(0);
  });
});

describe("a new poll's wizard", () => {
  it("opens at Step 1 from Create New Poll, public by default, with Title, Choices and When not complete yet", async () => {
    const p = await open();
    const card = await createPoll(p);
    expect(card).toBeTruthy();
    expect(heading(card)).toBe("Who can vote?");
    expect(card.querySelector<HTMLInputElement>('input[name^="who-"]:checked')!.value).toBe("public");
    expect(openStep(card)).toBe("1");
    expect(statuses(card)).toEqual(["default", "needs-input", "needs-input", "needs-input", "default"]);
    expect(rows(card).some((row) => row.querySelector<HTMLButtonElement>("button.setup-row-head")!.disabled)).toBe(false);
    expect((p.document.getElementById("createPollBtn") as HTMLButtonElement).disabled).toBe(true);
    expect(card.querySelector(".card-pen")).toBeNull();
  });

  it("explains every answer to Who can vote in one dialog, from any of its info icons", async () => {
    const p = await open();
    const card = await createPoll(p);
    expect(card.querySelector(".wizard-help")).toBeNull();
    const buttons = Array.from(card.querySelectorAll<HTMLButtonElement>("button.wizard-info"));
    expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual([
      "Help: Anyone you send the link to", "Help: Only people you invite", "Help: Everyone on CrowdPoll"
    ]);
    for (const button of buttons) {
      button.click();
      await p.settle();
      const dialog = p.document.querySelector('.modal[role="dialog"]')!;
      expect(dialog.querySelector(".modal-headline")!.textContent).toBe("Who can vote");
      expect(Array.from(dialog.querySelectorAll(".modal-text > p")).map((el) => el.textContent)).toEqual([
        "Anyone you send the link to",
        "Only people you send the link to will be able to vote in and view your poll.",
        "It will be listed only in the \"Private Polls Shared With You\" page for the people you share it with.",
        "Only people you invite",
        "An invitation email will be sent to the email addresses you enter, after the poll is Live.",
        "Nobody else will be able to vote in or view your poll.",
        "It will be listed only in the \"Private Polls Shared With You\" page.",
        "Nobody else will be able to vote in or view your poll.",
        "Everyone on CrowdPoll",
        "Anybody will be able to Search for your poll.",
        "Anybody will be able to view the results of your poll.",
        "Anybody will be able to vote in your poll."
      ]);
      dialog.querySelector<HTMLButtonElement>("button")!.click();
      await p.settle();
    }
  });

  it("opens any row of a poll that has gone live, in any order, without visiting the rows between", async () => {
    await seed(makePoll({ title: "Any order", pollState: "OPEN" }));
    const p = await open();
    link(cardWith(p, "Any order"), "Voters select").click();
    await p.settle(50);
    expect(heading(wizardCard(p))).toBe("How do people vote?");
    expect(openStep(wizardCard(p))).toBe("4");
    // Every step of a poll that has gone live is Done, and its rows show the tick (TWEAK19).
    expect(statuses(wizardCard(p))).toEqual(["done", "done", "done", "done", "done"]);
    rowOf(wizardCard(p), 3).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
    expect(heading(wizardCard(p))).toBe("What are the choices?");
  });

  it("moves forward with the step button, which the last step does not have, and back through a passed row", async () => {
    const p = await open();
    let card = await createPoll(p);
    await next(p);
    card = wizardCard(p);
    expect(heading(card)).toBe("What is your poll called?");
    expect(statuses(card)[0]).toBe("done");
    for (let i = 0; i < 3; i++) await next(p);
    card = wizardCard(p);
    expect(heading(card)).toBe("When can people vote?");
    expect(card.querySelector(".wizard-next")).toBeNull();
    expect(primary(card)).toBeNull();
    expect(card.querySelector(".wizard-back, .btn-back")).toBeNull();
    rowOf(card, 1).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
    expect(heading(wizardCard(p))).toBe("Who can vote?");
  });

  it("offers Go Live only once every step is passed and valid, leading to the rows that are not, then publishes", async () => {
    const p = await open();
    await createPoll(p);
    expect(footerTexts(wizardCard(p))).not.toContain("Go Live");
    for (let i = 0; i < 5; i++) await next(p);
    await p.settle(100);
    expect(openStep(wizardCard(p))).toBe("");
    expect(statuses(wizardCard(p))).toEqual(["done", "problem", "problem", "done", "done"]);
    expect(rowOf(wizardCard(p), 2).querySelector(".setup-row-problem")!.textContent).toBe("Give your poll a title.");
    // With no step open there is no step button: the list's last row leads to the first step that is not Done.
    expect(primary(wizardCard(p))).toBeNull();
    expect(wizardCard(p).querySelector(".card-state-value")!.textContent).toBe('NEXT: complete the "Title" step below');
    expect(sent("/publish")).toHaveLength(0);
    finalRow(wizardCard(p)).click();
    await p.settle(150);
    expect(openStep(wizardCard(p))).toBe("2");
    type(p, titleField(p), "Bake sale");
    await next(p);
    type(p, choicesBox(p), "Cakes\nCookies");
    await finishSetup(p);
    expect(statuses(wizardCard(p))).toEqual(["done", "done", "done", "done", "done"]);
    const publish = goLiveRow(wizardCard(p));
    expect(wizardCard(p).querySelector(".card-state-value")!.textContent).toBe('NEXT: complete the "Go Live" step below');
    expect(footerTexts(wizardCard(p))).not.toContain("Go Live");
    expect(publish.querySelector(".setup-row-line")!.textContent).toBe('Final step: Click "Go Live"');
    expect(publish.hasAttribute("aria-disabled")).toBe(false);
    publish.click();
    await p.settle(250);
    expect(sent("/publish")).toHaveLength(1);
    const pid = decodeURIComponent(sent("/publish")[0]!.url.split("/")[4]!);
    expect(sent("/publish")[0]!.body).toMatchObject({ title: "Bake sale", labels: ["Cakes", "Cookies"], pollVisibility: "Public Poll", stepsSeen: [1, 2, 3, 4, 5] });
    expect((await polls(ctx).findOne({ _id: pid }))!.pollState).toBe("AWAITING APPROVAL");
    expect(p.document.querySelector(".poll-admin-card--new")).toBeNull();
  });

  it("has one step button, at the foot of the step, on the phone layout, which moves on and is blocked by a repeated choice", async () => {
    phoneLayout = true;
    const p = await open();
    await createPoll(p);
    const nexts = () => Array.from(wizardCard(p).querySelectorAll<HTMLButtonElement>(".wizard-primary"));
    expect(nexts()).toHaveLength(1);
    expect(wizardCard(p).querySelector(".wizard-panel-actions")).toBeNull();
    expect(wizardCard(p).querySelector(".wizard-panel-top")).toBeNull();
    expect(nexts()[0]!.closest(".wizard-step-nav")).not.toBeNull();
    await next(p);
    expect(heading(wizardCard(p))).toBe("What is your poll called?");
    await next(p);
    type(p, choicesBox(p), "Taco Town\ntaco  town ");
    expect(nexts().map((b) => b.getAttribute("aria-disabled"))).toEqual(["true"]);
  });

  it("keeps Cancel and OK in the open row, under its step, on the phone layout and on wider screens", async () => {
    for (const phone of [true, false]) {
      phoneLayout = phone;
      const p = await open();
      await createPoll(p);
      const card = wizardCard(p);
      const footers = card.querySelectorAll(".wizard-footer");
      expect(footers.length).toBe(1);
      expect(card.querySelector(".setup-row.is-open")!.lastElementChild).toBe(footers[0]);
      expect(Array.from(card.children).map((c) => c.classList[0])).toEqual([
        "card-status-line", "setup-greeting", "card-header", "card-readonly", "card-readonly-footer"
      ]);
    }
  });

  it("has Prev beside the step button, Prev going back a step", async () => {
    const p = await open();
    await createPoll(p);
    expect(wizardCard(p).querySelector(".wizard-panel-top")).toBeNull();
    expect(footerTexts(wizardCard(p))).toEqual(["Previous", "Next Step: Title", "Cancel", "OK"]);
    // The first step's Previous is hidden, not shown disabled.
    const first = wizardCard(p).querySelector<HTMLButtonElement>(".wizard-prev")!;
    expect(first.hidden).toBe(true);
    expect(first.disabled).toBe(false);
    await next(p);
    expect(footerTexts(wizardCard(p))).toEqual(["Previous", "Next Step: Choices", "Cancel", "OK"]);
    const prev = wizardCard(p).querySelector<HTMLButtonElement>(".wizard-step-nav .wizard-prev")!;
    expect(prev.textContent).toBe("Previous");
    expect(prev.hidden).toBe(false);
    expect(prev.getAttribute("aria-label")).toBe("Previous step");
    prev.click();
    await p.settle();
    expect(heading(wizardCard(p))).toBe("Who can vote?");
  });

  it("scrolls the poll's row back to the top on every step change on a phone, not on wider screens", async () => {
    for (const phone of [true, false]) {
      phoneLayout = phone;
      const p = await open();
      await createPoll(p);
      const scrolled: Element[] = [];
      p.window.HTMLElement.prototype.scrollIntoView = function (this: Element) { scrolled.push(this); };
      await next(p);
      wizardCard(p).querySelector<HTMLButtonElement>(".wizard-prev")!.click();
      await p.settle();
      const rows = scrolled.filter((e) => e.classList.contains("admin-result-row"));
      expect(rows.length, phone ? "phone" : "wider").toBe(phone ? 2 : 0);
    }
  });

  it("has only Previous at the foot of the last step, then Cancel and OK (TWEAK29)", async () => {
    const p = await open();
    await createPoll(p);
    for (let step = 1; step < 5; step++) await next(p);
    expect(heading(wizardCard(p))).toBe("When can people vote?");
    expect(footerTexts(wizardCard(p))).toEqual(["Previous", "Cancel", "OK"]);
  });

  it("blocks the step button and OK while two choices differ only in capitals or spaces", async () => {
    const p = await open();
    await createPoll(p);
    await next(p);
    await next(p);
    type(p, choicesBox(p), "Taco Town\ntaco  town ");
    const card = wizardCard(p);
    for (const button of [primary(card), footerButton(card, "OK")]) {
      expect(button.getAttribute("aria-disabled"), button.textContent!).toBe("true");
      expect(button.title, button.textContent!).toBe("Remove the duplicate choice first.");
    }
    const before = finalSaves().length;
    await next(p);
    expect(finalSaves()).toHaveLength(before);
    expect(openStep(wizardCard(p))).toBe("3");
    expect(footerButton(card, "Cancel").hasAttribute("aria-disabled")).toBe(false);
  });

  it("saves and closes the step with OK, then opens the tapped step with its progress", async () => {
    const p = await open();
    await createPoll(p);
    await answerFirstSteps(p);
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    expect(finalSaves()).toHaveLength(1);
    expect(sent("/publish")).toHaveLength(0);
    expect(p.document.querySelector(".poll-admin-card--new")).toBeNull();
    const card = cardWith(p, "Bake sale");
    expect(card.querySelector(".card-readonly")).not.toBeNull();
    link(card, "Cakes, Cookies").click();
    await p.settle(50);
    const reopened = wizardCard(p);
    expect(heading(reopened)).toBe("What are the choices?");
    expect(openStep(reopened)).toBe("3");
    // OK passed the How step, left without its first answer, so it reads Problem.
    expect(statuses(reopened).slice(0, 4)).toEqual(["done", "done", "done", "problem"]);
  });

  for (const [label, away] of [["another admin view", "awaiting"], ["the Search view before a search", "search"]] as const) {
    it(`keeps the saved progress across ${label}`, async () => {
      const p = await open();
      await createPoll(p);
      await answerFirstSteps(p);
      footerButton(wizardCard(p), "OK").click();
      await p.settle(100);
      await p.click(`#adminTabBar .tab[data-tab="${away}"]`);
      await p.settle(50);
      expect(p.document.querySelector("#pollList")!.textContent).not.toContain("Cakes, Cookies");
      await p.click('#adminTabBar .tab[data-tab="newest"]');
      await p.settle(50);
      link(cardWith(p, "Bake sale"), "Cakes, Cookies").click();
      await p.settle(50);
      expect(openStep(wizardCard(p))).toBe("3");
      expect(statuses(wizardCard(p)).slice(0, 3)).toEqual(["done", "done", "done"]);
    });
  }

  it("keeps the saved answers after a reload, reopening at Step 1", async () => {
    let p = await open();
    await createPoll(p);
    await pick(p, "who", "link");
    await answerFirstSteps(p, "Picnic spot");
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);

    p = await open();
    const card = cardWith(p, "Picnic spot");
    link(card, "Anyone you send the link to").click();
    await p.settle(50);
    const reopened = wizardCard(p);
    expect(heading(reopened)).toBe("Who can vote?");
    expect(reopened.querySelector<HTMLInputElement>('input[name^="who-"]:checked')!.value).toBe("link");
    await next(p);
    expect(titleField(p).value).toBe("Picnic spot");
    await next(p);
    expect(choicesBox(p).value).toBe("Cakes\nCookies");
  });

  it("gives any unpublished poll the same Cancel and OK, whoever created it", async () => {
    await seed(makePoll({ title: "Seeded draft", pollState: "INITIALIZED" }));
    const p = await open();
    rowOf(cardWith(p, "Seeded draft"), 1).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(50);
    const card = wizardCard(p);
    expect(heading(card)).toBe("Who can vote?");
    const footers = Array.from(card.querySelectorAll<HTMLElement>(".wizard-footer"));
    expect(footers.map((f) => Array.from(f.querySelectorAll("button")).map((b) => b.textContent))).toEqual([["Cancel", "OK"]]);
    expect(card.querySelector(".wizard-review-note")).toBeNull();
    expect(footerButton(card, "Cancel").classList.contains("wizard-cancel")).toBe(true);
    expect(footerButton(card, "OK").classList.contains("wizard-finish-later")).toBe(true);
    expect(card.querySelectorAll(".wizard-footer .btn-header-primary")).toHaveLength(0);
    expect(primary(card).classList.contains("btn-header-primary")).toBe(true);
  });

  it("colours a step's Cancel and OK the light tan, on both pages", () => {
    const sheet = readFileSync(path.resolve("src/public/admin-card-m3.css"), "utf8");
    for (const name of ["admin-card-m3.css", "manage-card-m3.css"]) {
      const css = readFileSync(path.resolve("src/public/" + name), "utf8");
      const at = css.indexOf(".poll-admin-card :is(.wizard-cancel, .wizard-finish-later),");
      expect(at, name).toBeGreaterThan(-1);
      const cancel = css.slice(at).split("}")[0]!;
      expect(cancel).toContain(".poll-admin-card :is(.wizard-cancel, .wizard-finish-later):hover{");
      expect(cancel).toContain("background:var(--crowdpoll-color-alternate-control);");
      expect(cancel).toContain("color:var(--crowdpoll-color-on-alternate-control);");
    }
    const save = sheet.slice(sheet.indexOf(".poll-admin-card .wizard-save,")).split("}")[0]!;
    expect(save).toContain("background:var(--crowdpoll-color-alternate-control);");
    expect(save).toContain("color:var(--crowdpoll-color-on-alternate-control);");
  });

  for (const [name, press] of [
    ["the X", (card: HTMLElement) => card.querySelector<HTMLButtonElement>(".card-close")!],
    ["Close", (card: HTMLElement) => card.querySelector<HTMLButtonElement>(".card-close-btn")!]
  ] as const) {
    it(`saves the open step and closes the card with ${name}, without passing the step`, async () => {
      const poll = makePoll({ title: "Draft", pollState: "INITIALIZED", setupStepsSeen: [1] });
      await seed(poll);
      const p = await open();
      link(cardWith(p, "Draft"), "Draft").click();
      await p.settle(80);
      type(p, titleField(p), "Closed over");
      press(wizardCard(p)).click();
      await p.settle(250);
      expect(p.document.querySelector(".modal")).toBeNull();
      expect(p.document.querySelector(".poll-admin-card")).toBeNull();
      const stored = (await polls(ctx).findOne({ _id: poll._id }))!;
      expect(stored.title).toBe("Closed over");
      expect(stored.setupStepsSeen).toEqual([1]);
      expect(stored.pollState).toBe("INITIALIZED");
    });
  }

  it("saves a draft's open step when another row is pressed, and keeps a live poll's changes in hand until OK", async () => {
    const draft = makePoll({ title: "Draft", pollState: "INITIALIZED", setupStepsSeen: [1] });
    await seed(draft);
    let p = await open();
    link(cardWith(p, "Draft"), "Draft").click();
    await p.settle(80);
    type(p, titleField(p), "Moved on");
    rowOf(wizardCard(p), 5).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(150);
    expect(openStep(wizardCard(p))).toBe("5");
    expect(sent("/save")).toHaveLength(1);
    expect(sent("/save")[0]!.body).toMatchObject({ title: "Moved on", keepSession: true, stepsSeen: [1] });

    bodies = [];
    await polls(ctx).deleteMany({});
    await seed(makePoll({ title: "Live", pollState: "OPEN" }));
    p = await open();
    link(cardWith(p, "Live"), "Live").click();
    await p.settle(80);
    type(p, titleField(p), "Live renamed");
    rowOf(wizardCard(p), 4).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(150);
    expect(openStep(wizardCard(p))).toBe("4");
    expect(sent("/publish")).toHaveLength(0);
    footerButton(wizardCard(p), "OK").click();
    await p.settle(250);
    expect(sent("/publish")[0]!.body).toMatchObject({ title: "Live renamed" });
  });

  it("asks before Cancel discards edits, and never deletes the poll", async () => {
    const p = await open();
    await createPoll(p);
    await next(p);
    type(p, titleField(p), "Unsaved title");
    footerButton(wizardCard(p), "Cancel").click();
    await p.settle();
    const dialog = p.document.querySelector('.modal[role="alertdialog"]')!;
    expect(dialog).not.toBeNull();
    (dialog.querySelector(".modal-keep") as HTMLButtonElement).click();
    await p.settle();
    expect(titleField(p).value).toBe("Unsaved title");

    footerButton(wizardCard(p), "Cancel").click();
    await p.settle();
    (p.document.querySelector(".modal .modal-discard") as HTMLButtonElement).click();
    await p.settle(100);
    expect(p.document.querySelector(".poll-admin-card--new")).toBeNull();
    expect(p.document.querySelectorAll("#pollList .poll-admin-card")).toHaveLength(1);
    expect(finalSaves()).toHaveLength(0);
    const stored = (await request(ctx.app).get("/api/admin/polls").set("Cookie", cookie)).body.polls;
    expect(stored).toHaveLength(1);
    expect(stored[0].pollState).toBe("INITIALIZED");
  });

  it("offers the anonymity Yes / No radios on private polls only, No first checked, and the summary follows them (TWEAK329)", async () => {
    const p = await open();
    let card = await createPoll(p);
    expect(card.querySelector(".m3-yesno--voters")).toBeNull();
    await pick(p, "who", "link");
    card = wizardCard(p);
    const group = card.querySelector<HTMLElement>(".m3-yesno--voters")!;
    expect(group.querySelector(".m3-yesno-label")!.textContent).toBe("Users can see who voted for what");
    expect(group.querySelector('[role="radiogroup"]')!.getAttribute("aria-labelledby")).toBe(group.querySelector(".m3-yesno-label")!.id);
    expect(Array.from(group.querySelectorAll(".m3-radio-label")).map((l) => l.textContent))
      .toEqual(["Yes: voters' names are shown with their choices.", "No: votes are anonymous."]);
    expect(card.querySelector('input[role="switch"]')).toBeNull();
    const yes = card.querySelector<HTMLInputElement>('input[name^="voters-"][value="yes"]')!;
    expect(yes.type).toBe("radio");
    expect(yes.checked).toBe(false);
    expect(card.querySelector<HTMLInputElement>('input[name^="voters-"][value="no"]')!.checked).toBe(true);
    expect(rowLines(card, 1)).toEqual(["Anyone you send the link to"]);
    yes.click();
    await p.settle();
    expect(rowLines(wizardCard(p), 1)).toEqual(["Anyone you send the link to", "Users can see who voted for what"]);
    await pick(p, "who", "public");
    expect(wizardCard(p).querySelector(".m3-yesno--voters")).toBeNull();
  });

  describe("inside the steps", () => {
    it("has no Copy link block in Step 1 and no copy button in the wizard's summary, whatever the option (TWEAK03)", async () => {
      const p = await open();
      await createPoll(p);
      for (const who of ["link", "invite", "public"]) {
        await pick(p, "who", who);
        // The card's own icons and menu, which stand over the list whether or not a step is open, are not the step's.
        const list = wizardCard(p).querySelector<HTMLElement>(".setup-list")!;
        expect(list.querySelector(".wizard-copy-link"), who).toBeNull();
        expect(list.querySelector(".card-copy-link"), who).toBeNull();
        expect(Array.from(list.querySelectorAll("button")).some((b) => /copy (poll )?link/i.test(b.textContent ?? "")), who).toBe(false);
      }
    });

    it("names who can vote first in the Who row, then that names are shown, when they are", async () => {
      const p = await open();
      await createPoll(p);
      const who = () => rowLines(wizardCard(p), 1);
      await pick(p, "who", "link");
      expect(who()).toEqual(["Anyone you send the link to"]);
      await pick(p, "voters", "yes");
      expect(who()).toEqual(["Anyone you send the link to", "Users can see who voted for what"]);
      await pick(p, "who", "invite");
      expect(who()).toEqual(["Only people you invite", "Users can see who voted for what"]);
      await pick(p, "voters", "no");
      expect(who()).toEqual(["Only people you invite"]);
      await pick(p, "who", "public");
      expect(who()).toEqual(["Everyone on CrowdPoll"]);
    });

    it("cuts a choice to 35 characters, refuses an empty line and drops pasted repeats", async () => {
      const p = await open();
      await createPoll(p);
      await next(p);
      await next(p);
      type(p, choicesBox(p), "x".repeat(36));
      expect(choicesBox(p).value).toBe("x".repeat(35));
      expect(wizardCard(p).textContent).toContain("Choices are capped at 35 characters.");

      type(p, choicesBox(p), "Cakes\n");
      choicesBox(p).setSelectionRange(6, 6);
      const enter = new p.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
      choicesBox(p).dispatchEvent(enter);
      expect(enter.defaultPrevented).toBe(true);
      expect(wizardCard(p).textContent).toContain("Type a choice before starting a new line.");
    });

    it("counts choices, not characters, under the Choices box (TWEAK01)", async () => {
      const p = await open();
      await createPoll(p);
      await next(p);
      await next(p);
      type(p, choicesBox(p), "x".repeat(36));
      const counter = wizardCard(p).querySelector(".m3-field--choices .m3-field-counter")!;
      expect(counter.textContent).toBe("1 / 50 choices");
      type(p, choicesBox(p), "Cakes\nPies");
      expect(counter.textContent).toBe("2 / 50 choices");
    });

    it("pre-fills the dates, names the time zone, and withholds Go Live for an end in the past", async () => {
      const p = await open();
      await createPoll(p);
      for (let i = 0; i < 4; i++) await next(p);
      expect(wizardCard(p).querySelector(".wizard-tz")!.textContent).toMatch(/^Times are in your time zone/);
      await pick(p, "starts", "on");
      const start = wizardCard(p).querySelector<HTMLInputElement>('input[aria-label="Start date and time"]')!.value;
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      expect(start.slice(11)).toBe("09:00");
      expect(new Date(start).getDate()).toBe(tomorrow.getDate());
      await pick(p, "ends", "on");
      const end = wizardCard(p).querySelector<HTMLInputElement>('input[aria-label="End date and time"]')!.value;
      const day = (v: string) => Date.UTC(Number(v.slice(0, 4)), Number(v.slice(5, 7)) - 1, Number(v.slice(8, 10)));
      expect((day(end) - day(start)) / 86_400_000).toBe(7);
      expect(end.slice(11)).toBe("09:00");

      await pick(p, "starts", "now");
      const endInput = wizardCard(p).querySelector<HTMLInputElement>('input[aria-label="End date and time"]')!;
      endInput.value = "2020-01-01T09:00";
      endInput.dispatchEvent(new p.window.Event("change", { bubbles: true }));
      await p.settle();
      expect(wizardCard(p).querySelector(".wizard-error")!.textContent).toBe("The end must be in the future.");
      expect(footerTexts(wizardCard(p))).not.toContain("Go Live");
      await finishSetup(p);
      expect(statuses(wizardCard(p))[4]).toBe("problem");
      expect(rowOf(wizardCard(p), 5).querySelector(".setup-row-problem")!.textContent).toBe("The end must be in the future.");
      expect(footerTexts(wizardCard(p))).not.toContain("Go Live");
    });

    it("words an inverted schedule for the date changed last, and shows it under that date (TWEAK263)", async () => {
      const p = await open();
      await createPoll(p);
      for (let i = 0; i < 4; i++) await next(p);
      await pick(p, "starts", "on");
      await pick(p, "ends", "on");
      const setDate = async (label: string, value: string) => {
        const input = wizardCard(p).querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!;
        input.value = value;
        input.dispatchEvent(new p.window.Event("change", { bubbles: true }));
        await p.settle();
      };
      const errorAfter = (label: string) => {
        const input = wizardCard(p).querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!;
        const error = wizardCard(p).querySelector<HTMLElement>(".wizard-error")!;
        return { error, describes: input.getAttribute("aria-describedby") === error.id, before: !!(input.compareDocumentPosition(error) & p.window.Node.DOCUMENT_POSITION_FOLLOWING) };
      };
      const year = new Date().getFullYear() + 1;
      await setDate("Start date and time", `${year}-06-10T09:00`);
      await setDate("End date and time", `${year}-06-05T09:00`);
      let seen = errorAfter("End date and time");
      expect(seen.error.textContent).toBe("End must be after start.");
      expect(seen.describes).toBe(true);
      expect(wizardCard(p).querySelector('input[aria-label="Start date and time"]')!.hasAttribute("aria-invalid")).toBe(false);

      await setDate("End date and time", `${year}-06-20T09:00`);
      expect(wizardCard(p).querySelector(".wizard-error")).toBeNull();
      await setDate("Start date and time", `${year}-06-25T09:00`);
      seen = errorAfter("Start date and time");
      expect(seen.error.textContent).toBe("Start must be before end.");
      expect(seen.describes).toBe(true);
      // Right after the "Poll starts on" field: before the end's options.
      const endOptions = wizardCard(p).querySelector('[role="radiogroup"][aria-label="When does voting end?"]')!;
      expect(seen.error.compareDocumentPosition(endOptions) & p.window.Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(seen.before).toBe(true);
      expect(statuses(wizardCard(p))[4]).toBe("needs-input");
      expect(footerTexts(wizardCard(p))).not.toContain("Go Live");
    });
  });
});

describe("the colors on the Choices step", () => {
  const rowsOf = (p: BrowserPage) => Array.from(wizardCard(p).querySelectorAll<HTMLElement>(".wizard-color-row"));
  const colorButton = (p: BrowserPage, choice: string) =>
    wizardCard(p).querySelector<HTMLButtonElement>(`button[aria-label="Color for ${choice}"]`)!;
  const popover = (p: BrowserPage) => wizardCard(p).querySelector<HTMLElement>(".wizard-color-popover")!;
  const swatches = (p: BrowserPage) => Array.from(popover(p).querySelectorAll<HTMLButtonElement>('[role="radio"]'));
  const swatchNamed = (p: BrowserPage, name: string) => swatches(p).find((s) => s.getAttribute("aria-label") === name)!;
  const dotOf = (button: HTMLElement) => button.querySelector<HTMLElement>(".wizard-color-dot")!;
  const nameOf = (button: HTMLElement) => button.querySelector(".wizard-color-name")!.textContent;

  async function openColors(p: BrowserPage, title = "Bake sale") {
    await createPoll(p);
    await answerToChoices(p, title);
    await colorsOn(p);
  }

  async function choose(p: BrowserPage, choice: string, colorName: string) {
    colorButton(p, choice).click();
    await p.settle();
    swatchNamed(p, colorName).click();
    await p.settle();
  }

  it("reads Who, Title, Choices, How, When, and Next on Choices leads to How", async () => {
    const p = await open();
    const card = await createPoll(p);
    expect(rows(card).map((c) => c.querySelector(".setup-row-name")!.textContent)).toEqual([
      "Who", "Title", "Choices", "How", "When"
    ]);
    await next(p);
    await next(p);
    expect(heading(wizardCard(p))).toBe("What are the choices?");
    type(p, choicesBox(p), "Cakes\nCookies");
    blur(p, choicesBox(p));
    await next(p);
    expect(heading(wizardCard(p))).toBe("How do people vote?");
    expect(heading(wizardCard(p))).toBe("How do people vote?");
    await next(p);
    expect(heading(wizardCard(p))).toBe("When can people vote?");
  });

  it("lists one row per choice, each on Automatic with an empty ring, under one line of help", async () => {
    const p = await open();
    await openColors(p);
    const card = wizardCard(p);
    expect(heading(card)).toBe("What are the choices?");
    expect(card.querySelector(".wizard-colors-help")!.textContent).toBe("Optional. Leave a choice on Automatic and an appropriate color is automatically assigned.");
    expect(rowsOf(p).map((r) => r.querySelector(".wizard-color-label")!.textContent)).toEqual(["Cakes", "Cookies"]);
    for (const choice of ["Cakes", "Cookies"]) {
      const button = colorButton(p, choice);
      expect(nameOf(button)).toBe("Automatic");
      expect(dotOf(button).classList.contains("is-automatic")).toBe(true);
      expect(button.getAttribute("aria-haspopup")).toBe("true");
      expect(button.getAttribute("aria-expanded")).toBe("false");
    }
    expect(popover(p).hidden).toBe(true);
  });

  it("opens Automatic and every palette swatch in palette order, then closes on a choice with focus back on the button", async () => {
    const p = await open();
    await openColors(p);
    colorButton(p, "Cakes").click();
    await p.settle();
    expect(popover(p).hidden).toBe(false);
    expect(colorButton(p, "Cakes").getAttribute("aria-expanded")).toBe("true");
    expect(swatches(p).map((s) => s.getAttribute("aria-label"))).toEqual(["Automatic", ...BAR_PALETTE.map((c) => c.name)]);
    expect(BAR_PALETTE.slice(0, 2).map((c) => c.name)).toEqual(["darkgreen", "red"]);
    swatchNamed(p, "red").click();
    await p.settle();
    expect(popover(p).hidden).toBe(true);
    const button = colorButton(p, "Cakes");
    expect(p.document.activeElement).toBe(button);
    expect(nameOf(button)).toBe("red");
    expect(dotOf(button).classList.contains("is-automatic")).toBe(false);
    expect(dotOf(button).style.getPropertyValue("--swatch")).toBe("#EC0606");
    expect(nameOf(colorButton(p, "Cookies"))).toBe("Automatic");
  });

  it("gives each swatch its Dark twin, which the Dark scheme shows in place of the stored colour", async () => {
    const p = await open();
    await openColors(p);
    colorButton(p, "Cakes").click();
    await p.settle();
    BAR_PALETTE.forEach((c, i) => {
      const fill = swatchNamed(p, c.name).querySelector(".wizard-swatch-fill") as HTMLElement;
      expect(fill.style.getPropertyValue("--swatch"), c.name).toBe(c.hex);
      expect(fill.style.getPropertyValue("--swatch-dark"), c.name).toBe(BAR_PALETTE_DARK[i]!.hex);
    });
    const sheet = readFileSync(path.resolve("src/public/admin-card-m3.css"), "utf8");
    expect(sheet).toContain(':root[data-theme="dark"] .poll-admin-card .wizard-swatch-fill:not(.is-automatic){ background:var(--swatch-dark, var(--swatch)); }');
  });

  it("clears a color when Automatic is chosen", async () => {
    const p = await open();
    await openColors(p);
    await choose(p, "Cakes", "blue");
    expect(nameOf(colorButton(p, "Cakes"))).toBe("blue");
    await choose(p, "Cakes", "Automatic");
    expect(nameOf(colorButton(p, "Cakes"))).toBe("Automatic");
    expect(dotOf(colorButton(p, "Cakes")).classList.contains("is-automatic")).toBe(true);
  });

  it("sends the colors beside the labels on Save and on Publish, null for Automatic", async () => {
    const p = await open();
    await openColors(p);
    await choose(p, "Cakes", "red");
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    expect(finalSaves()[0]!.body).toMatchObject({ labels: ["Cakes", "Cookies"], colors: ["#EC0606", null] });
    expect(sent("/publish")).toHaveLength(0);

    await createPoll(p);
    await answerToChoices(p, "Second sale");
    await colorsOn(p);
    await choose(p, "Cakes", "red");
    await goLive(p);
    expect(sent("/publish")[0]!.body).toMatchObject({ labels: ["Cakes", "Cookies"], colors: ["#EC0606", null] });
  });

  it("shows the saved colors again when the poll is reopened, also after a reload", async () => {
    let p = await open();
    await openColors(p);
    await choose(p, "Cookies", "teal");
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    link(cardWith(p, "Bake sale"), "Cakes, Cookies").click();
    await p.settle(50);
    expect(heading(wizardCard(p))).toBe("What are the choices?");
    expect(nameOf(colorButton(p, "Cookies"))).toBe("teal");
    expect(nameOf(colorButton(p, "Cakes"))).toBe("Automatic");
    footerButton(wizardCard(p), "Cancel").click();
    await p.settle(100);

    p = await open();
    link(cardWith(p, "Bake sale"), "Everyone on CrowdPoll").click();
    await p.settle(50);
    for (let i = 0; i < 2; i++) await next(p);
    expect(heading(wizardCard(p))).toBe("What are the choices?");
    expect(nameOf(colorButton(p, "Cookies"))).toBe("teal");
  });
});

describe("colors on an existing poll", () => {
  const choices = [{ id: "c1", label: "Left", position: 0 }, { id: "c2", label: "Right", position: 1 }];
  const colorButton = (p: BrowserPage, choice: string) =>
    wizardCard(p).querySelector<HTMLButtonElement>(`button[aria-label="Color for ${choice}"]`)!;
  const nameOf = (button: HTMLElement) => button.querySelector(".wizard-color-name")!.textContent;

  async function chooseColor(p: BrowserPage, choice: string, colorName: string) {
    colorButton(p, choice).click();
    await p.settle();
    wizardCard(p).querySelector<HTMLButtonElement>(`.wizard-swatch[aria-label="${colorName}"]`)!.click();
    await p.settle();
  }

  async function openExisting(title: string, withVotes: boolean, overrides: Partial<Poll> = {}) {
    const poll = makePoll({ title, subtitle: "Sub", pollState: "OPEN", choices, ...overrides });
    await seed(poll);
    if (withVotes) {
      await voteHistory(ctx).insertOne({ pid: poll._id, emailAddress: "v@example.com", userName: "v", choiceIds: ["c1"], votedAt: new Date() });
    }
    const p = await open();
    link(cardWith(p, title), title).click();
    await p.settle(50);
    rowOf(wizardCard(p), 3).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
    await colorsOn(p);
    return { p, poll };
  }

  // EDITING-POLL-AVAILABLE C1 reversed the old lock: on a voted poll the Choices
  // textbox stays editable too, and its changes go to review through the merge.
  it("keeps Colors and Choices open on a poll that has votes, listing the stored choices", async () => {
    const { p } = await openExisting("Voted", true);
    expect(heading(wizardCard(p))).toBe("What are the choices?");
    expect(Array.from(wizardCard(p).querySelectorAll(".wizard-color-label")).map((l) => l.textContent)).toEqual(["Left", "Right"]);
    expect(colorButton(p, "Left").disabled).toBe(false);
    expect(wizardCard(p).querySelector(".wizard-locked")).toBeNull();
    expect(wizardCard(p).querySelector(".wizard-locked")).toBeNull();
    expect(choicesBox(p).disabled).toBe(false);
  });

  it("shows a stored choice over 35 characters whole, and cuts it to 35 once its text changes", async () => {
    const long = "L".repeat(72);
    const { p } = await openExisting("Long choice", true, {
      choices: [{ id: "c1", label: long, position: 0 }, { id: "c2", label: "Right", position: 1 }]
    });
    expect(choicesBox(p).value).toBe(`${long}\nRight`);

    type(p, choicesBox(p), `${long}!\nRight`);
    expect(choicesBox(p).value).toBe(`${"L".repeat(35)}\nRight`);
    expect(wizardCard(p).textContent).toContain("Choices are capped at 35 characters.");
  });

  it("leaves lines in storedLabels whole and cuts every other line to 35", async () => {
    const p = await open();
    const long = "L".repeat(72);
    const result = p.window.AdminCard.sanitizeChoicesText(`${long}\n${"x".repeat(40)}`, 0, { storedLabels: new Set([long]) });
    expect(result.text).toBe(`${long}\n${"x".repeat(35)}`);
  });

  it("posts only to the colors route, with the session's guid, when colors are all that changed on a poll with votes", async () => {
    const { p, poll } = await openExisting("Voted", true);
    await chooseColor(p, "Left", "red");
    const save = footerButton(wizardCard(p), "OK");
    expect(save.hasAttribute("aria-disabled")).toBe(false);
    expect(save.classList.contains("wizard-save")).toBe(true);
    expect(footerButton(wizardCard(p), "Cancel").classList.contains("wizard-cancel")).toBe(true);
    const before = bodies.length;
    save.click();
    await p.settle(100);
    const posts = bodies.slice(before).filter((b) => b.method === "POST");
    expect(posts.map((b) => b.url.replace(/^.*\/api/, "/api"))).toEqual([`/api/admin/polls/${poll._id}/colors`]);
    expect(Object.keys(posts[0]!.body!).sort()).toEqual(["clientGuid", "colors", "timeZone"]);
    expect(posts[0]!.body!.colors).toEqual(["#EC0606", null]);
    expect(sent("/publish")).toHaveLength(0);
    const stored = (await polls(ctx).findOne({ _id: poll._id }))!;
    expect(stored.pollState).toBe("OPEN");
    expect(stored.choices.map((c) => c.color)).toEqual(["#EC0606", undefined]);
    expect(p.document.querySelector(".poll-admin-card--new")).toBeNull();
  });

  it("publishes with both the title and the colors when more than colors changed", async () => {
    const { p } = await openExisting("Voted", true);
    await chooseColor(p, "Right", "blue");
    rowOf(wizardCard(p), 2).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
    type(p, titleField(p), "Voted, renamed");
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    expect(sent("/colors")).toHaveLength(0);
    expect(sent("/publish")).toHaveLength(1);
    expect(sent("/publish")[0]!.body).toMatchObject({ title: "Voted, renamed", colors: [null, "#0808FD"] });
  });

  it("publishes the colors of a poll without votes, as it does a change of title", async () => {
    const { p } = await openExisting("Unvoted", false);
    await chooseColor(p, "Left", "darkgreen");
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    expect(sent("/colors")).toHaveLength(0);
    expect(sent("/publish")[0]!.body).toMatchObject({ colors: ["#006120", null] });
    expect(Object.keys(sent("/publish")[0]!.body!).sort()).toEqual(["clientGuid", "colors", "timeZone"]);
  });

  it("shows the server's message and stays in the wizard, answers intact, when the colors are refused", async () => {
    const { p } = await openExisting("Voted", true);
    await chooseColor(p, "Left", "red");
    const real = p.window.fetch;
    p.window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.endsWith("/colors")) return new Response(JSON.stringify({ error: "Colors can only be saved from the open Poll Set Up session." }), { status: 409, headers: { "Content-Type": "application/json" } });
      return real(input, init);
    }) as typeof fetch;
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    expect(wizardCard(p)).toBeTruthy();
    expect(wizardCard(p).querySelector(".wizard-footer-notice")!.textContent).toBe("Colors can only be saved from the open Poll Set Up session.");
    expect(nameOf(colorButton(p, "Left"))).toBe("red");
  });
});

describe("the color picker's keyboard, roles and look", () => {
  const colorButton = (p: BrowserPage, choice: string) =>
    wizardCard(p).querySelector<HTMLButtonElement>(`button[aria-label="Color for ${choice}"]`)!;
  const popover = (p: BrowserPage) => wizardCard(p).querySelector<HTMLElement>(".wizard-color-popover")!;
  const swatches = (p: BrowserPage) => Array.from(popover(p).querySelectorAll<HTMLButtonElement>('[role="radio"]'));
  const nameOf = (button: HTMLElement) => button.querySelector(".wizard-color-name")!.textContent;
  const key = (p: BrowserPage, target: Element, name: string) => {
    const event = new p.window.KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    return event;
  };
  const focusedLabel = (p: BrowserPage) => p.document.activeElement?.getAttribute("aria-label");

  async function atColors(p: BrowserPage) {
    await createPoll(p);
    await answerToChoices(p);
    await colorsOn(p);
  }

  async function openFor(p: BrowserPage, choice: string) {
    colorButton(p, choice).click();
    await p.settle();
  }

  it("enters the grid at Automatic, or at the chosen swatch, with one tab stop", async () => {
    const p = await open();
    await atColors(p);
    await openFor(p, "Cakes");
    expect(focusedLabel(p)).toBe("Automatic");
    expect(swatches(p).filter((s) => s.tabIndex === 0).map((s) => s.getAttribute("aria-label"))).toEqual(["Automatic"]);
    key(p, p.document.activeElement!, "Escape");
    await p.settle();
    await openFor(p, "Cakes");
    swatches(p).find((s) => s.getAttribute("aria-label") === "purple")!.click();
    await p.settle();
    await openFor(p, "Cakes");
    expect(focusedLabel(p)).toBe("purple");
    expect(swatches(p).filter((s) => s.tabIndex === 0).map((s) => s.getAttribute("aria-label"))).toEqual(["purple"]);
  });

  it("moves by one with the arrow keys, jumps with Home and End, and chooses with Enter or Space", async () => {
    const p = await open();
    await atColors(p);
    await openFor(p, "Cakes");
    key(p, p.document.activeElement!, "ArrowRight");
    expect(focusedLabel(p)).toBe("darkgreen");
    key(p, p.document.activeElement!, "ArrowDown");
    expect(focusedLabel(p)).toBe("red");
    key(p, p.document.activeElement!, "ArrowLeft");
    expect(focusedLabel(p)).toBe("darkgreen");
    key(p, p.document.activeElement!, "ArrowUp");
    expect(focusedLabel(p)).toBe("Automatic");
    key(p, p.document.activeElement!, "ArrowUp");
    expect(focusedLabel(p)).toBe("Automatic");
    key(p, p.document.activeElement!, "End");
    expect(focusedLabel(p)).toBe(BAR_PALETTE[BAR_PALETTE.length - 1]!.name);
    key(p, p.document.activeElement!, "ArrowRight");
    expect(focusedLabel(p)).toBe(BAR_PALETTE[BAR_PALETTE.length - 1]!.name);
    key(p, p.document.activeElement!, "Home");
    expect(focusedLabel(p)).toBe("Automatic");
    key(p, p.document.activeElement!, "ArrowRight");
    const enter = key(p, p.document.activeElement!, "Enter");
    await p.settle();
    expect(enter.defaultPrevented).toBe(true);
    expect(nameOf(colorButton(p, "Cakes"))).toBe("darkgreen");
    expect(popover(p).hidden).toBe(true);
    expect(p.document.activeElement).toBe(colorButton(p, "Cakes"));

    await openFor(p, "Cookies");
    key(p, p.document.activeElement!, "End");
    key(p, p.document.activeElement!, " ");
    await p.settle();
    expect(nameOf(colorButton(p, "Cookies"))).toBe(BAR_PALETTE[BAR_PALETTE.length - 1]!.name);
  });

  it("closes on Escape with focus back on the button, and on a press outside", async () => {
    const p = await open();
    await atColors(p);
    await openFor(p, "Cakes");
    key(p, p.document.activeElement!, "Escape");
    await p.settle();
    expect(popover(p).hidden).toBe(true);
    expect(colorButton(p, "Cakes").getAttribute("aria-expanded")).toBe("false");
    expect(p.document.activeElement).toBe(colorButton(p, "Cakes"));

    await openFor(p, "Cakes");
    wizardCard(p).querySelector(".wizard-colors-help")!.dispatchEvent(new p.window.Event("pointerdown", { bubbles: true }));
    await p.settle();
    expect(popover(p).hidden).toBe(true);
    expect(p.document.activeElement).toBe(colorButton(p, "Cakes"));
  });

  it("moves the one grid to the next button that is pressed, closing it under the first", async () => {
    const p = await open();
    await atColors(p);
    await openFor(p, "Cakes");
    await openFor(p, "Cookies");
    expect(wizardCard(p).querySelectorAll(".wizard-color-popover")).toHaveLength(1);
    expect(popover(p).parentElement).toBe(colorButton(p, "Cookies").parentElement);
    expect(colorButton(p, "Cakes").getAttribute("aria-expanded")).toBe("false");
    expect(colorButton(p, "Cookies").getAttribute("aria-expanded")).toBe("true");
  });

  it("flips the grid above the button when there is no room below", async () => {
    const p = await open();
    await atColors(p);
    const button = colorButton(p, "Cookies");
    button.getBoundingClientRect = () => ({ top: 700, bottom: 748, left: 0, right: 100, width: 100, height: 48, x: 0, y: 700, toJSON() {} });
    Object.defineProperty(popover(p), "offsetHeight", { configurable: true, value: 300 });
    p.window.innerHeight = 768;
    await openFor(p, "Cookies");
    expect(popover(p).classList.contains("wizard-color-popover--above")).toBe(true);
    key(p, p.document.activeElement!, "Escape");
    await openFor(p, "Cakes");
    expect(popover(p).classList.contains("wizard-color-popover--above")).toBe(false);
  });

  it("names the button and the radio group, and marks the chosen swatch, with the name as the tooltip", async () => {
    const p = await open();
    await atColors(p);
    const button = colorButton(p, "Cakes");
    expect(button.getAttribute("aria-haspopup")).toBe("true");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    await openFor(p, "Cakes");
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(popover(p).getAttribute("role")).toBe("radiogroup");
    expect(popover(p).getAttribute("aria-label")).toBe("Color for Cakes");
    expect(swatches(p)).toHaveLength(BAR_PALETTE.length + 1);
    for (const swatch of swatches(p)) {
      expect(swatch.getAttribute("aria-checked")).toBe(swatch.getAttribute("aria-label") === "Automatic" ? "true" : "false");
      expect(swatch.title).toBe(swatch.getAttribute("aria-label"));
      expect(swatch.classList.contains("wizard-swatch-outlined")).toBe(true);
    }
    swatches(p).find((s) => s.getAttribute("aria-label") === "black")!.click();
    await p.settle();
    await openFor(p, "Cakes");
    const checked = swatches(p).filter((s) => s.getAttribute("aria-checked") === "true");
    expect(checked.map((s) => s.getAttribute("aria-label"))).toEqual(["black"]);
    expect(checked[0]!.querySelector(".wizard-swatch-check")).not.toBeNull();
    expect(checked[0]!.classList.contains("is-chosen")).toBe(true);
  });

  it("sizes every target at 48px and the grid at four columns in the stylesheet", async () => {
    const css = (await request(ctx.app).get("/admin-card-m3.css")).text;
    const rule = (selector: string) => {
      const start = css.indexOf(selector + "{");
      expect(start, selector).toBeGreaterThanOrEqual(0);
      return css.slice(start, css.indexOf("}", start));
    };
    expect(rule(".poll-admin-card .wizard-color-btn")).toContain("min-height:48px");
    expect(rule(".poll-admin-card .wizard-swatch")).toMatch(/width:48px;\s*height:48px/);
    expect(rule(".poll-admin-card .wizard-swatch-automatic")).toContain("grid-column:1 / -1");
    expect(rule(".poll-admin-card .wizard-color-popover")).toContain("grid-template-columns:repeat(4, 48px)");
    expect(rule(".poll-admin-card .wizard-color-popover")).toContain("gap:8px");
    expect(css).toMatch(/\.poll-admin-card \.wizard-swatch-outlined \.wizard-swatch-fill\{[^}]*border:1px solid var\(--md-sys-color-outline\)/);
  });

  it("replaces the list with one line, and shows no button, when the Choices box is empty", async () => {
    const p = await open();
    await createPoll(p);
    for (let i = 0; i < 2; i++) await next(p);
    await colorsOn(p);
    const card = wizardCard(p);
    expect(heading(card)).toBe("What are the choices?");
    expect(card.querySelector(".wizard-colors-empty")!.textContent).toBe("Add your choices first, then choose their colors.");
    expect(card.querySelectorAll(".wizard-color-btn")).toHaveLength(0);
  });

  it("lists lines typed in the Choices box but not yet saved", async () => {
    const p = await open();
    await createPoll(p);
    await next(p);
    await next(p);
    type(p, choicesBox(p), "Typed one\nTyped two\nTyped three");
    blur(p, choicesBox(p));
    await colorsOn(p);
    expect(Array.from(wizardCard(p).querySelectorAll(".wizard-color-label")).map((l) => l.textContent)).toEqual(["Typed one", "Typed two", "Typed three"]);
  });

  it("renders fifty rows and one grid for a poll with fifty choices", async () => {
    const p = await open();
    await createPoll(p);
    await next(p);
    await next(p);
    type(p, choicesBox(p), Array.from({ length: 50 }, (_, i) => `Choice number ${i + 1}`).join("\n"));
    blur(p, choicesBox(p));
    await colorsOn(p);
    expect(wizardCard(p).querySelectorAll(".wizard-color-row")).toHaveLength(50);
    await openFor(p, "Choice number 50");
    expect(wizardCard(p).querySelectorAll(".wizard-color-popover")).toHaveLength(1);
  });
});

describe("the settings rows of a poll still being set up", () => {
  const WHEN = 'Voting starts after "Go Live" and continues until you "End voting"';

  it("says how and when to vote in the editor before Steps 5 and 6 are passed", async () => {
    const p = await open();
    await createPoll(p);
    expect(rowLines(wizardCard(p), 4)).toEqual(["Choices per voter not chosen yet", "Voters can change their vote"]);
    expect(rowLines(wizardCard(p), 5)).toEqual([WHEN]);
  });

  it("shows every setting on the read-only face after OK at Step 4, and again after a reload", async () => {
    const p = await open();
    await createPoll(p);
    await answerFirstSteps(p, "Half set up");
    footerButton(wizardCard(p), "OK").click();
    await p.settle(200);
    for (const page of [p, await open()]) {
      const card = cardWith(page, "Half set up");
      expect(card.classList.contains("poll-admin-card--new")).toBe(false);
      expect(rowLines(card, 3)).toEqual(["Cakes, Cookies"]);
      expect(rowLines(card, 4)).toEqual(["Choices per voter not chosen yet", "Voters can change their vote"]);
      expect(rowLines(card, 5)).toEqual([WHEN]);
      // OK passed the How step without its first answer.
      expect(statuses(card)).toEqual(["done", "done", "done", "problem", "default"]);
    }
  });
});

describe("the Choices row's line for colors", () => {
  const colorsLine = (card: HTMLElement) => card.querySelector<HTMLElement>(".setup-row-colors");
  const swatchesIn = (line: HTMLElement) => Array.from(line.querySelectorAll<HTMLElement>(".setup-row-swatch"));

  it("has no line about colors while the switch is off, or on with no color picked", async () => {
    const p = await open();
    await createPoll(p);
    await answerToChoices(p);
    expect(rowLines(wizardCard(p), 3)).toEqual(["Cakes, Cookies"]);
    expect(colorsLine(wizardCard(p))).toBeNull();
    // No row says the colors are chosen automatically.
    expect(wizardCard(p).querySelector(".setup-list")!.textContent).not.toContain("Colors chosen automatically");
    await colorsOn(p);
    expect(colorsLine(wizardCard(p))).toBeNull();
  });

  it("drops the colors from the summary and the save when the switch is turned off, and brings them back when it is turned on", async () => {
    const p = await open();
    await createPoll(p);
    await answerToChoices(p);
    await colorsOn(p);
    wizardCard(p).querySelector<HTMLButtonElement>('button[aria-label="Color for Cakes"]')!.click();
    await p.settle();
    wizardCard(p).querySelector<HTMLButtonElement>('.wizard-swatch[aria-label="red"]')!.click();
    await p.settle();
    await next(p);
    rowOf(wizardCard(p), 3).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
    expect(colorsLine(wizardCard(p))!.closest<HTMLElement>(".setup-row")!.dataset.step).toBe("3");
    expect(colorsLine(wizardCard(p))!.textContent).toBe("1 color set by hand ");
    expect(Array.from(wizardCard(p).querySelectorAll(".m3-yesno--colors .m3-radio-label")).map((l) => l.textContent))
      .toEqual(["Yes: manually select colors for one or more choices below.", "No: colors are automatically assigned."]);
    colorsRadio(p, "no").focus();
    colorsRadio(p, "no").click();
    await p.settle();
    expect(colorsRadio(p, "yes").checked).toBe(false);
    expect(colorsRadio(p, "no").checked).toBe(true);
    expect(p.document.activeElement).toBe(colorsRadio(p, "no"));
    expect(wizardCard(p).querySelectorAll(".wizard-color-row")).toHaveLength(0);
    expect(colorsLine(wizardCard(p))).toBeNull();
    await colorsOn(p);
    expect(colorsRadio(p, "yes").checked).toBe(true);
    expect(colorsLine(wizardCard(p))!.textContent).toBe("1 color set by hand ");
    colorsRadio(p, "no").click();
    await p.settle();
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    expect(finalSaves()[0]!.body).toMatchObject({ colors: [null, null] });
  });

  it("saves the switch as off when it is on but no color was picked", async () => {
    const p = await open();
    await createPoll(p);
    await answerToChoices(p);
    await colorsOn(p);
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    link(cardWith(p, "Bake sale"), "Cakes, Cookies").click();
    await p.settle(50);
    expect(heading(wizardCard(p))).toBe("What are the choices?");
    expect(colorsRadio(p, "yes").checked).toBe(false);
  });

  it("opens with the switch on for a poll that has a color", async () => {
    await seed(makePoll({
      title: "Tinted", pollState: "OPEN",
      choices: [{ id: "a", label: "Left", position: 0, color: "#EC0606" }, { id: "b", label: "Right", position: 1 }]
    }));
    const p = await open();
    link(cardWith(p, "Tinted"), "Tinted").click();
    await p.settle(50);
    rowOf(wizardCard(p), 3).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
    expect(colorsRadio(p, "yes").checked).toBe(true);
    expect(wizardCard(p).querySelectorAll(".wizard-color-row")).toHaveLength(2);
  });

  it("counts the colors set by hand, one swatch each, with singular and plural wording", async () => {
    const p = await open();
    await createPoll(p);
    await answerToChoices(p);
    const pickFor = async (choice: string, name: string) => {
      wizardCard(p).querySelector<HTMLButtonElement>(`button[aria-label="Color for ${choice}"]`)!.click();
      await p.settle();
      wizardCard(p).querySelector<HTMLButtonElement>(`.wizard-swatch[aria-label="${name}"]`)!.click();
      await p.settle();
    };
    await colorsOn(p);
    await pickFor("Cakes", "red");
    let line = colorsLine(wizardCard(p))!;
    expect(line.textContent).toBe("1 color set by hand ");
    expect(swatchesIn(line).map((s) => [s.getAttribute("aria-label"), s.style.getPropertyValue("--swatch")])).toEqual([["Cakes: red", "#EC0606"]]);

    await pickFor("Cookies", "blue");
    line = colorsLine(wizardCard(p))!;
    expect(line.textContent).toBe("2 colors set by hand  ");
    expect(swatchesIn(line).map((s) => s.title)).toEqual(["Cakes: red", "Cookies: blue"]);
  });

  it("is worded the same on an existing poll's read-only face, and the row opens the Choices step", async () => {
    await seed(makePoll({
      title: "Painted", pollState: "OPEN",
      choices: [{ id: "a", label: "Left", position: 0, color: "#EC0606" }, { id: "b", label: "Right", position: 1 }]
    }));
    const p = await open();
    const card = cardWith(p, "Painted");
    const line = colorsLine(card)!;
    expect(line.textContent).toBe("1 color set by hand ");
    expect(line.closest<HTMLElement>(".setup-row")!.dataset.step).toBe("3");
    link(card, "1 color set by hand").click();
    await p.settle(50);
    expect(heading(wizardCard(p))).toBe("What are the choices?");
  });
});

describe("colors follow their labels", () => {
  const colorButton = (p: BrowserPage, choice: string) =>
    wizardCard(p).querySelector<HTMLButtonElement>(`button[aria-label="Color for ${choice}"]`)!;
  const nameOf = (button: HTMLElement) => button.querySelector(".wizard-color-name")!.textContent;
  const labelsOnScreen = (p: BrowserPage) => Array.from(wizardCard(p).querySelectorAll(".wizard-color-label")).map((l) => l.textContent);

  async function colored(p: BrowserPage, lines: string, colors: Record<string, string>) {
    await createPoll(p);
    await next(p);
    await next(p);
    type(p, choicesBox(p), lines);
    blur(p, choicesBox(p));
    await colorsOn(p);
    for (const [choice, name] of Object.entries(colors)) {
      colorButton(p, choice).click();
      await p.settle();
      wizardCard(p).querySelector<HTMLButtonElement>(`.wizard-swatch[aria-label="${name}"]`)!.click();
      await p.settle();
    }
  }

  /** The colors stand under the Choices box, on the same step: the list is opened for editing... */
  async function backToChoices(p: BrowserPage) {
    choicesBox(p);
    await p.settle();
  }

  /** ...and closed with Done, after which the colors follow it. */
  async function onToColors(p: BrowserPage) {
    Array.from(wizardCard(p).querySelectorAll<HTMLButtonElement>(".choices-done-row button")).find((b) => b.textContent === "Done")!.click();
    await p.settle();
  }

  it("keeps each color with its label when the lines are reordered", async () => {
    const p = await open();
    await colored(p, "Cakes\nCookies\nPies", { Cakes: "red", Pies: "blue" });
    await backToChoices(p);
    type(p, choicesBox(p), "Pies\nCakes\nCookies");
    blur(p, choicesBox(p));
    await onToColors(p);
    expect(labelsOnScreen(p)).toEqual(["Pies", "Cakes", "Cookies"]);
    expect([nameOf(colorButton(p, "Pies")), nameOf(colorButton(p, "Cakes")), nameOf(colorButton(p, "Cookies"))]).toEqual(["blue", "red", "Automatic"]);
  });

  it("drops the color of a line that is renamed or removed", async () => {
    const p = await open();
    await colored(p, "Cakes\nCookies\nPies", { Cakes: "red", Cookies: "darkgreen", Pies: "blue" });
    await backToChoices(p);
    type(p, choicesBox(p), "Cake\nCookies");
    blur(p, choicesBox(p));
    await onToColors(p);
    expect([nameOf(colorButton(p, "Cake")), nameOf(colorButton(p, "Cookies"))]).toEqual(["Automatic", "darkgreen"]);
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    expect(finalSaves()[0]!.body).toMatchObject({ labels: ["Cake", "Cookies"], colors: [null, "#006120"] });
  });

  it("opens a stored color the palette does not hold on Automatic, with no swatch of its own", async () => {
    await seed(makePoll({
      title: "Old palette", pollState: "INITIALIZED", setupStepsSeen: PASSED,
      choices: [{ id: "o1", label: "Left", position: 0, color: "#123456" }, { id: "o2", label: "Right", position: 1, color: "#EC0606" }]
    }));
    const p = await open();
    link(cardWith(p, "Old palette"), "Old palette").click();
    await p.settle(50);
    await next(p);
    expect(heading(wizardCard(p))).toBe("What are the choices?");
    expect(nameOf(colorButton(p, "Left"))).toBe("Automatic");
    expect(nameOf(colorButton(p, "Right"))).not.toBe("Automatic");
    colorButton(p, "Left").click();
    await p.settle();
    const swatches = Array.from(wizardCard(p).querySelectorAll<HTMLButtonElement>('.wizard-color-popover [role="radio"]'));
    expect(swatches.some((s) => s.getAttribute("aria-label") === "#123456")).toBe(false);
    expect(swatches.filter((s) => s.getAttribute("aria-checked") === "true").map((s) => s.getAttribute("aria-label"))).toEqual(["Automatic"]);
  });

  it("saves a stored color the palette does not hold as Automatic", async () => {
    await seed(makePoll({
      title: "Old palette", pollState: "INITIALIZED", setupStepsSeen: PASSED,
      choices: [{ id: "o1", label: "Left", position: 0, color: "#123456" }, { id: "o2", label: "Right", position: 1, color: "#EC0606" }]
    }));
    const p = await open();
    link(cardWith(p, "Old palette"), "Old palette").click();
    await p.settle(50);
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    expect(finalSaves()[0]!.body!.colors).toEqual([null, "#EC0606"]);
  });

  it("shows a swatch for each palette colour, and one more in the grid, when the palette gains a color", async () => {
    const p = await open();
    const config = (await request(ctx.app).get("/api/config")).body;
    (p.window as unknown as { AdminCard: { setRuntimeConfig: (c: unknown) => void } }).AdminCard.setRuntimeConfig({
      barPalette: [...config.barPalette, { name: "Lime", hex: "#B5E61D" }]
    });
    await colored(p, "Cakes\nCookies", {});
    colorButton(p, "Cakes").click();
    await p.settle();
    const swatches = Array.from(wizardCard(p).querySelectorAll<HTMLButtonElement>('.wizard-color-popover [role="radio"]'));
    // The creator's palette (Yes, No and the automatic colours) and the added one.
    expect(swatches.filter((s) => s.getAttribute("aria-label") !== "Automatic")).toHaveLength(BAR_PALETTE.length + 1);
    expect(swatches[swatches.length - 1]!.getAttribute("aria-label")).toBe("Lime");
  });
});

describe("the read-only face", () => {
  it("shows the dates and counts panels, no pen and no voter settings", async () => {
    await seed(makePoll({ title: "Plain poll", pollState: "OPEN", launchedAt: undefined } as Partial<Poll>));
    const p = await open();
    const card = cardWith(p, "Plain poll");
    const dates = card.querySelector(".card-dates-panel")!;
    expect(Array.from(dates.querySelectorAll(".card-state-buttons button")).map((b) => b.textContent)).toEqual(["Start voting", "End voting", "Hide poll", "Delete poll"]);
    expect(Array.from(dates.querySelectorAll(".card-field-label")).map((l) => l.textContent)).toEqual(["Created", "Go Live date"]);
    expect(Array.from(card.querySelectorAll(".card-counts-panel .card-field-label")).map((l) => l.textContent)).toEqual([
      "Voter Count", "Banned Voter Count"
    ]);
    expect(card.querySelector(".card-pen")).toBeNull();
    expect(card.textContent).not.toContain("Voter Count Limit");
    expect(card.querySelector('[id^="voterCountLimit"], .admin-participant-list')).toBeNull();
  });

  it("lists the vote counts under the dates on the phone layout, with no counts panel on a poll without invitations", async () => {
    await seed(makePoll({
      title: "Phone counts", pollState: "OPEN", choiceMode: "Multiple-Choice Poll", launchedAt: undefined,
      currentVotes: [{ emailAddress: "a@example.com", userName: "A", choiceIds: ["c1", "c2"], votedAt: new Date() }]
    } as Partial<Poll>));
    phoneLayout = true;
    const p = await open();
    const card = cardWith(p, "Phone counts");
    const fields = Array.from(card.querySelectorAll(".card-dates-panel .card-field"))
      .map((f) => [f.querySelector(".card-field-label")!.textContent, f.querySelector(".card-field-value")!.textContent]);
    expect(fields.map(([label]) => label).filter((label) => label !== "Created By")).toEqual(["Created", "Go Live date", "Voter Count", "Vote Count"]);
    expect(fields.slice(-2)).toEqual([["Voter Count", "1"], ["Vote Count", "2"]]);
    expect(card.querySelector(".card-counts-panel")).toBeNull();
  });

  it("shows Voter Count and, on a multiple-choice poll, the Vote Count of selections (TWEAK02)", async () => {
    await seed(makePoll({
      title: "Multi counts", pollState: "OPEN", choiceMode: "Multiple-Choice Poll",
      currentVotes: [
        { emailAddress: "a@example.com", userName: "A", choiceIds: ["c1", "c2"], votedAt: new Date() },
        { emailAddress: "b@example.com", userName: "B", choiceIds: ["c1"], votedAt: new Date() }
      ]
    }));
    const p = await open();
    const fields = Array.from(cardWith(p, "Multi counts").querySelectorAll(".card-counts-panel .card-field"))
      .map((f) => [f.querySelector(".card-field-label")!.textContent, f.querySelector(".card-field-value")!.textContent]);
    expect(fields).toEqual([["Voter Count", "2"], ["Vote Count", "3"], ["Banned Voter Count", "0"]]);
  });

  it("offers no voter settings in the wizard either", async () => {
    const p = await open();
    await createPoll(p);
    for (let i = 0; i <= 5; i++) {
      const card = wizardCard(p);
      expect(card.textContent).not.toMatch(/Voter Count Limit|Banned Voter List|Invited Voter/);
      expect(card.querySelector('[id^="voterCountLimit"], .admin-participant-list')).toBeNull();
      if (i < 5) await next(p);
    }
  });

  it("shows the notes in the Title row after the subtitle, the row opening Step 2 when the poll can change", async () => {
    await seed(
      makePoll({ title: "With notes", subtitle: "Sub", notes: "**Bring** a plate", pollState: "OPEN" }),
      makePoll({ title: "Archived notes", notes: "Kept", pollState: "ARCHIVED" }),
      makePoll({ title: "No notes", pollState: "OPEN" })
    );
    const p = await open();
    const card = cardWith(p, "With notes");
    const line = card.querySelector<HTMLElement>(".card-readonly .setup-row-notes-line")!;
    expect(line.closest<HTMLElement>(".setup-row")!.dataset.step).toBe("2");
    expect(rowLines(card, 2)).toEqual(["With notes", "Sub", "Voting Notes: Bring a plate"]);
    expect(line.querySelector(".setup-row-notes")!.innerHTML).toBe("<strong>Bring</strong> a plate");
    expect(line.closest(".setup-row-head")!.tagName).toBe("BUTTON");
    expect(card.querySelector(".card-notes-preview")).toBeNull();

    const archived = cardWith(p, "Archived notes").querySelector(".setup-row-notes-line")!;
    expect(archived.closest(".setup-row-head")!.tagName).toBe("DIV");
    expect(archived.textContent).toBe("Voting Notes: Kept");
    expect(cardWith(p, "No notes").querySelector(".setup-row-notes-line")).toBeNull();

    cardWith(p, "With notes").querySelector<HTMLElement>(".setup-row-notes-line")!.closest<HTMLElement>(".setup-row-head")!.click();
    await p.settle(50);
    expect(heading(wizardCard(p))).toBe("What is your poll called?");
  });

  describe("the when-line", () => {
    const hour = 3_600_000;
    const whenOf = (p: BrowserPage, title: string) => rowLines(cardWith(p, title), 5).join(" ");

    it("words each state's dates by the state first", async () => {
      const future = new Date(Date.now() + 48 * hour);
      const past = new Date(Date.now() - 48 * hour);
      await seed(
        makePoll({ title: "Awaiting", pollState: "AWAITING APPROVAL", startAt: past }),
        makePoll({ title: "Waiting", pollState: "WAITING TO OPEN", startAt: future }),
        makePoll({ title: "Running", pollState: "OPEN" }),
        makePoll({ title: "Finished", pollState: "CLOSED", endAt: past }),
        makePoll({ title: "Archived", pollState: "ARCHIVED", endAt: past }),
        makePoll({ title: "Being edited", pollState: "EDITING", pollStateBeforeEditUpdate: "OPEN", pollEditUpdateClientGUID: "other-tab" })
      );
      const p = await open();
      expect(whenOf(p, "Awaiting")).toBe('Voting starts as soon as your poll is approved and continues until you "End voting"');
      expect(whenOf(p, "Waiting")).toMatch(/^Voting starts (Sun|Mon|Tue|Wed|Thu|Fri|Sat), .+ at .+ and continues until you "End voting"$/);
      expect(whenOf(p, "Running")).toBe('Voting has started and continues until you "End voting"');
      expect(whenOf(p, "Finished")).toMatch(/^Voting ended (Sun|Mon|Tue|Wed|Thu|Fri|Sat), .+ at .+$/);
      expect(whenOf(p, "Archived")).toMatch(/^Voting ended (Sun|Mon|Tue|Wed|Thu|Fri|Sat), .+ at .+$/);
      expect(whenOf(p, "Being edited")).toBe('Voting has started and continues until you "End voting"');
    });

    it("words an unpublished poll's plans in the wizard", async () => {
      const p = await open();
      await createPoll(p);
      for (let i = 0; i < 4; i++) await next(p);
      await pick(p, "ends", "none");
      expect(rowLines(wizardCard(p), 5).join(" ")).toBe(
        'Voting starts after "Go Live" and continues until you "End voting"'
      );
    });
  });
});

describe("an existing poll in the wizard", () => {
  async function voted(poll: Poll) {
    await seed(poll);
    await voteHistory(ctx).insertOne({ pid: poll._id, emailAddress: "v@example.com", userName: "v", choiceIds: ["c1"], votedAt: new Date() });
    return poll;
  }
  it("opens from a row only what the poll's state lets change", async () => {
    const future = new Date(Date.now() + 48 * 3_600_000);
    await seed(
      makePoll({ title: "Awaiting", pollState: "AWAITING APPROVAL" }),
      makePoll({ title: "Archived", pollState: "ARCHIVED" }),
      makePoll({ title: "Locked", pollState: "EDITING", pollStateBeforeEditUpdate: "OPEN", pollEditUpdateClientGUID: "other-tab" }),
      makePoll({ title: "Scheduled", subtitle: "Sub", pollState: "WAITING TO OPEN", startAt: future })
    );
    await voted(makePoll({ title: "Running", subtitle: "Sub", pollState: "OPEN" }));
    await voted(makePoll({ title: "Finished", subtitle: "Sub", pollState: "CLOSED", endAt: new Date(Date.now() - 3_600_000) }));
    const p = await open();
    for (const title of ["Awaiting", "Archived", "Locked"]) {
      expect(openable(cardWith(p, title)), title).toEqual([]);
      expect(rows(cardWith(p, title)), title).toHaveLength(5);
    }
    expect(openable(cardWith(p, "Scheduled"))).toEqual(["1", "2", "3", "4", "5"]);
    expect(rowLines(cardWith(p, "Scheduled"), 2)).toEqual(["Scheduled", "Sub"]);
    expect(rowLines(cardWith(p, "Scheduled"), 1)).toEqual(["Everyone on CrowdPoll"]);
    expect(rowLines(cardWith(p, "Scheduled"), 3)).toEqual(["Choice 1, Choice 2"]);
    expect(rowLines(cardWith(p, "Scheduled"), 5).join(" ")).toMatch(/ at .+continues until you "End voting"/);
    // On an ever-voted poll every step keeps something that can change, but for an end already reached.
    expect(openable(cardWith(p, "Running"))).toEqual(["1", "2", "3", "4", "5"]);
    expect(rowLines(cardWith(p, "Running"), 4)).toEqual(["Voters select one choice", "A vote is final"]);
    expect(openable(cardWith(p, "Finished"))).toEqual(["1", "2", "3", "4"]);
  });

  it("opens at the tapped row with every step Done, locks what cannot change and says saving re-screens only for a reviewed change", async () => {
    await voted(makePoll({ title: "Running", subtitle: "Sub", pollState: "OPEN" }));
    const p = await open();
    link(cardWith(p, "Running"), "Running").click();
    await p.settle(50);
    let card = wizardCard(p);
    expect(heading(card)).toBe("What is your poll called?");
    expect(openStep(card)).toBe("2");
    // Every step of a poll that has gone live is Done, and its rows show the tick (TWEAK19).
    expect(statuses(card)).toEqual(["done", "done", "done", "done", "done"]);
    expect(rows(card).some((row) => row.querySelector(".setup-row-head")!.getAttribute("aria-disabled") === "true")).toBe(false);
    // EDITING-POLL-AVAILABLE C5: on an ever-voted poll only a title, subtitle or
    // choice change goes to review, so the note waits for one.
    expect(card.querySelector(".wizard-review-note")).toBeNull();
    type(p, titleField(p), "Running renamed");
    expect(wizardCard(p).querySelector(".wizard-review-note")!.textContent).toBe("Saving sends your poll to be reviewed again.");
    type(p, titleField(p), "Running");
    expect(wizardCard(p).querySelector(".wizard-review-note")).toBeNull();
    card = wizardCard(p);
    expect(Array.from(card.querySelectorAll<HTMLElement>(".wizard-footer")).map((f) => Array.from(f.querySelectorAll("button")).map((b) => b.textContent))).toEqual([["Cancel", "OK"]]);
    expect(Array.from(card.querySelectorAll(".wizard-step-nav button")).map((b) => b.textContent![0] === "N" ? "Next" : b.textContent)).toEqual(["Previous", "Next"]);
    rowOf(card, 1).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
    card = wizardCard(p);
    expect(card.querySelector(".wizard-locked")).not.toBeNull();
    expect(Array.from(card.querySelectorAll<HTMLInputElement>('input[name^="who-"]')).every((r) => r.disabled)).toBe(true);
  });

  it("sends with OK just what changed", async () => {
    // The starter choices, on purpose: a published poll is sent for review whatever its choices.
    await voted(makePoll({ title: "Running", subtitle: "Sub", pollState: "OPEN" }));
    const p = await open();
    link(cardWith(p, "Running"), "Sub").click();
    await p.settle(50);
    let save = footerButton(wizardCard(p), "OK");
    expect(save.hasAttribute("aria-disabled")).toBe(false);
    const subtitle = wizardCard(p).querySelector<HTMLInputElement>('[id^="pollSubtitle-"]')!;
    type(p, subtitle, "New sub");
    save = footerButton(wizardCard(p), "OK");
    expect(save.hasAttribute("aria-disabled")).toBe(false);
    save.click();
    await p.settle(100);
    const body = sent("/publish")[0]!.body!;
    expect(Object.keys(body).sort()).toEqual(["clientGuid", "subtitle", "timeZone"]);
    expect(body.subtitle).toBe("New sub");
    // EDITING-POLL-AVAILABLE C6/C8: the save of an ever-voted poll never pauses it —
    // the poll stays OPEN while the changes wait for review, and the editor is
    // withheld until the review resolves.
    const card = cardWith(p, "Running");
    expect(card.querySelector(".card-state-value")!.textContent).toBe("Voting has started");
    expect(card.querySelector(".card-state-detail")!.textContent).toBe("changes pending review");
    expect(links(card)).toEqual([]);
  });

  it("caps the subtitle at 40 characters and the title at 60, on an existing poll as on a new one", async () => {
    await seed(makePoll({ title: "Existing", subtitle: "Sub", pollState: "OPEN" }));
    const p = await open();
    link(cardWith(p, "Existing"), "Existing").click();
    await p.settle(50);
    const subtitle = wizardCard(p).querySelector<HTMLTextAreaElement>('[id^="pollSubtitle-"]')!;
    expect(subtitle.maxLength).toBe(40);
    expect(titleField(p).maxLength).toBe(60);
  });

  it("lets only one card be edited at a time", async () => {
    await seed(makePoll({ title: "First", pollState: "OPEN" }), makePoll({ title: "Second", pollState: "OPEN" }));
    const p = await open();
    link(cardWith(p, "First"), "First").click();
    await p.settle(50);
    const second = Array.from(p.document.querySelectorAll<HTMLButtonElement>("#pollList .admin-result-row")).find(
      (r) => r.querySelector(".admin-result-title")!.textContent === "Second"
    )!;
    expect(second.disabled).toBe(true);
    second.click();
    await p.settle(50);
    expect(p.document.querySelectorAll("#pollList .poll-admin-card")).toHaveLength(1);
  });

  it("returns focus to the row that was open after Cancel and after OK", async () => {
    await seed(makePoll({ title: "Focus me", pollState: "OPEN" }));
    const p = await open();
    link(cardWith(p, "Focus me"), "Focus me").click();
    await p.settle(50);
    footerButton(wizardCard(p), "Cancel").click();
    await p.settle(100);
    expect(p.document.activeElement).toBe(rowOf(cardWith(p, "Focus me"), 2).querySelector("button.setup-row-head"));

    // Save on a poll that has not been published keeps it editable, so it keeps its links.
    // (OK sends a published poll for review, after which it has no row to focus.)
    await seed(makePoll({ title: "Draft focus", pollState: "INITIALIZED", setupStepsSeen: PASSED }));
    const fresh = await open();
    link(cardWith(fresh, "Draft focus"), "Draft focus").click();
    await fresh.settle(50);
    type(fresh, titleField(fresh), "Draft focused");
    footerButton(wizardCard(fresh), "OK").click();
    await fresh.settle(100);
    expect(fresh.document.activeElement).toBe(rowOf(cardWith(fresh, "Draft focused"), 2).querySelector("button.setup-row-head"));
  });

  it("returns focus to the row that was open when the session is lost", async () => {
    const poll = makePoll({ title: "Lost", pollState: "OPEN" });
    await seed(poll);
    const p = await open();
    link(cardWith(p, "Lost"), "Lost").click();
    await p.settle(50);
    await ctx.db.updateTable("polls").set({ poll_edit_update_client_guid: "someone-else" }).where("id", "=", poll._id).execute();
    await p.settle(10_500);
    expect(p.document.querySelector(".poll-admin-card--new")).toBeNull();
    expect(p.document.activeElement).toBe(rowOf(cardWith(p, "Lost"), 2).querySelector("button.setup-row-head"));
  }, 20_000);
});

describe("notes in Step 2", () => {
  const notesHost = (p: BrowserPage) => wizardCard(p).querySelector<HTMLElement>(".wizard-notes")!;
  const editButton = (p: BrowserPage) => notesHost(p).querySelector<HTMLElement>(".wizard-notes-preview")!;
  const previewHtml = (p: BrowserPage) => notesHost(p).querySelector(".wizard-notes-text")!.innerHTML;

  async function openAtStep2(title: string, notes: string, pollState: Poll["pollState"] = "INITIALIZED") {
    await seed(makePoll({ title, subtitle: "Sub", notes, pollState, setupStepsSeen: PASSED }));
    const p = await open();
    link(cardWith(p, title), title).click();
    await p.settle(50);
    return p;
  }

  async function editNotes(p: BrowserPage, html: string) {
    editButton(p).click();
    await p.settle();
    const text = notesHost(p).querySelector<HTMLElement>(".notes-editor-text")!;
    text.innerHTML = html;
    text.dispatchEvent(new p.window.Event("input", { bubbles: true }));
    await p.settle();
  }

  async function editorButton(p: BrowserPage, name: string) {
    notesHost(p).querySelector<HTMLElement>(`.notes-editor-${name}`)!.click();
    await p.settle();
  }

  it("shows Notes after Subtitle, with the preview as the button that opens it (no \"... edit\"), and the counter", async () => {
    const p = await openAtStep2("Picnic", "**Bring** a <plate>");
    const labels = Array.from(wizardCard(p).querySelectorAll(".wizard-fields .m3-field-label")).map((l) => l.textContent);
    expect(labels.slice(0, 3)).toEqual(["Title", "Subtitle", "Voting Notes"]);
    expect(previewHtml(p)).toBe("<strong>Bring</strong> a &lt;plate&gt;");
    expect(notesHost(p).querySelector(".wizard-notes-edit")).toBeNull();
    expect(editButton(p).getAttribute("role")).toBe("button");
    expect(editButton(p).tabIndex).toBe(0);
    expect(editButton(p).getAttribute("aria-label")).toBe("Set Up notes");
    const notesField = notesHost(p).closest(".m3-field")!;
    expect(notesField.querySelector(".m3-field-support")!.textContent).toBe("Optional notes to guide the voters");
    // The label stands beside the box, and the help text under it, left of the counter.
    expect(notesField.classList.contains("m3-field--side-label")).toBe(true);
    expect(notesField.classList.contains("m3-field--support-above")).toBe(false);
    expect(notesField.querySelector(".m3-field-below .m3-field-support")).not.toBeNull();
    expect(notesField.querySelector(".m3-field-counter")!.textContent).toBe("19 / 400");
  });

  it("sets the Title and Subtitle beside their labels, with no Title help and the Subtitle's help reading Optional (TWEAK321)", async () => {
    const p = await openAtStep2("Picnic", "");
    const fieldOf = (label: string) => Array.from(wizardCard(p).querySelectorAll<HTMLElement>(".wizard-fields .m3-field"))
      .find((f) => f.querySelector(".m3-field-label")?.textContent === label)!;
    for (const label of ["Title", "Subtitle"]) {
      const field = fieldOf(label);
      expect(field.classList.contains("m3-field--inline"), label).toBe(true);
      const box = field.querySelector(".m3-field-box")!;
      expect(Array.from(box.children).map((c) => c.className), label)
        .toEqual(["m3-field-label", "m3-field-input"]);
    }
    expect(fieldOf("Title").querySelector(".m3-field-support")!.textContent).toBe("");
    expect(fieldOf("Subtitle").querySelector(".setup-optional")).toBeNull();
    expect(fieldOf("Subtitle").querySelector(".m3-field-below .m3-field-support")!.textContent).toBe("Optional");
    expect(fieldOf("Voting Notes").querySelector(".setup-optional")).toBeNull();
    expect(fieldOf("Voting Notes").classList.contains("m3-field--inline")).toBe(false);
  });

  it("puts the notes into the preview and the Title row on Done, returns the focus to the preview, and Save sends them", async () => {
    const p = await openAtStep2("Picnic", "");
    await editNotes(p, "<b>Bring</b> two <i>plates</i>");
    expect(notesHost(p).querySelector(".wizard-notes-preview")).toBeNull();
    await editorButton(p, "done");
    expect(previewHtml(p)).toBe("<strong>Bring</strong> two <em>plates</em>");
    expect(p.document.activeElement).toBe(editButton(p));
    const rowNotes = rowOf(wizardCard(p), 2).querySelector(".setup-row-notes-line")!;
    expect(rowNotes.textContent).toBe("Voting Notes: Bring two plates");
    expect(rowNotes.querySelector(".setup-row-notes")!.innerHTML).toBe("<strong>Bring</strong> two <em>plates</em>");
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    expect(finalSaves()[0]!.body!.notes).toBe("**Bring** two *plates*");
  });

  it("keeps an open editor's changes on Next and on a numbered step", async () => {
    const p = await openAtStep2("Picnic", "");
    await editNotes(p, "kept by next");
    await next(p);
    expect(heading(wizardCard(p))).toBe("What are the choices?");
    rowOf(wizardCard(p), 2).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
    expect(previewHtml(p)).toBe("kept by next");

    await editNotes(p, "kept by a step");
    rowOf(wizardCard(p), 1).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
    expect(heading(wizardCard(p))).toBe("Who can vote?");
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    expect(finalSaves()[0]!.body!.notes).toBe("kept by a step");
  });

  it("drops an open editor's changes with the card's Cancel, after asking", async () => {
    const poll = makePoll({ title: "Picnic", notes: "Original", pollState: "INITIALIZED", setupStepsSeen: PASSED });
    await seed(poll);
    const p = await open();
    link(cardWith(p, "Picnic"), "Picnic").click();
    await p.settle(50);
    await editNotes(p, "Changed");
    footerButton(wizardCard(p), "Cancel").click();
    await p.settle();
    (p.document.querySelector(".modal .modal-discard") as HTMLButtonElement).click();
    await p.settle(100);
    expect(p.document.querySelector(".poll-admin-card--new")).toBeNull();
    expect(finalSaves()).toHaveLength(0);
    expect((await polls(ctx).findOne({ _id: poll._id }))!.notes).toBe("Original");
  });

  it("has no Cancel of its own, and Escape keeps the editor and its change and stays out of the card (TWEAK210)", async () => {
    const p = await openAtStep2("Picnic", "Original");
    await editNotes(p, "Changed");
    expect(notesHost(p).querySelector(".notes-editor-cancel")).toBeNull();
    const text = notesHost(p).querySelector<HTMLElement>(".notes-editor-text")!;
    text.dispatchEvent(new p.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await p.settle();
    expect(p.document.querySelector('.modal[role="alertdialog"]')).toBeNull();
    expect(notesHost(p).querySelector(".notes-editor-text")!.textContent).toBe("Changed");
    expect(wizardCard(p)).not.toBeNull();
  });

  it("refuses Done, Next and Save above 400 characters", async () => {
    const p = await openAtStep2("Picnic", "");
    await editNotes(p, "x".repeat(401));
    await editorButton(p, "done");
    expect(notesHost(p).querySelector(".notes-editor")).not.toBeNull();
    await next(p);
    expect(heading(wizardCard(p))).toBe("What is your poll called?");
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    expect(finalSaves()).toHaveLength(0);
  });

  it("sends only the changed notes from an existing poll, and says saving re-screens", async () => {
    const p = await openAtStep2("Running", "Before", "OPEN");
    await editNotes(p, "After");
    expect(footerButton(wizardCard(p), "OK").hasAttribute("aria-disabled")).toBe(false);
    await editorButton(p, "done");
    expect(wizardCard(p).querySelector(".wizard-review-note")).not.toBeNull();
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    const body = sent("/publish")[0]!.body!;
    expect(Object.keys(body).sort()).toEqual(["clientGuid", "notes", "timeZone"]);
    expect(body.notes).toBe("After");
  });
});

describe("choice edits inside the wizard (EDITING-POLL-AVAILABLE US2)", () => {
  const when = new Date();
  /** An OPEN poll with two c1 voters and one c2 voter, so the grant's counts are { c1: 2, c2: 1 }. */
  async function votedPoll(overrides: Partial<Poll> = {}) {
    const poll = makePoll({
      title: "Snacks",
      pollState: "OPEN",
      currentVotes: [
        { emailAddress: "v1@example.com", userName: "v1", choiceIds: ["c1"], votedAt: when },
        { emailAddress: "v2@example.com", userName: "v2", choiceIds: ["c1"], votedAt: when },
        { emailAddress: "v3@example.com", userName: "v3", choiceIds: ["c2"], votedAt: when }
      ],
      ...overrides
    });
    await seed(poll);
    await voteHistory(ctx).insertOne({ pid: poll._id, emailAddress: "v1@example.com", userName: "v1", choiceIds: ["c1"], votedAt: when });
    return poll;
  }

  async function openAtChoices(p: BrowserPage) {
    link(cardWith(p, "Snacks"), "Choice 1, Choice 2").click();
    await p.settle(50);
    return wizardCard(p);
  }

  const dialog = (p: BrowserPage) => p.document.querySelector<HTMLElement>('.modal[role="alertdialog"]');
  const dialogButton = (p: BrowserPage, text: string) =>
    Array.from(dialog(p)!.querySelectorAll<HTMLButtonElement>(".modal-action")).find((b) => b.textContent === text)!;

  it("keeps today's Choices editor enabled on a voted OPEN poll (C1)", async () => {
    await votedPoll();
    const p = await open();
    const card = await openAtChoices(p);
    expect(heading(card)).toBe("What are the choices?");
    const box = choicesBox(p);
    expect(box.disabled).toBe(false);
    expect(box.value).toBe("Choice 1\nChoice 2");
    expect(card.querySelector(".wizard-paste")).toBeNull();
    expect(card.querySelector(".wizard-locked")).toBeNull();
  });

  it("leaving the step with a voted deletion opens the dialog, and Cancel restores the session-entry text (C2, C3)", async () => {
    await votedPoll();
    const p = await open();
    await openAtChoices(p);
    type(p, choicesBox(p), "Choice 2\nChoice 3");
    blur(p, choicesBox(p));
    await next(p);
    const box = dialog(p)!;
    expect(box).not.toBeNull();
    expect(box.getAttribute("aria-modal")).toBe("true");
    expect(box.querySelector(".modal-headline")!.textContent).toBe("Delete choices with votes?");
    expect(box.querySelector(".modal-text")!.textContent).toBe("Choice 1 — 2 vote(s)");
    dialogButton(p, "Cancel").click();
    await p.settle(50);
    expect(dialog(p)).toBeNull();
    expect(heading(wizardCard(p))).toBe("What are the choices?");
    expect(choicesBox(p).value).toBe("Choice 1\nChoice 2");
    expect(sent("/publish")).toEqual([]);
  });

  it("Delete proceeds, and the confirmed set does not prompt again (C2)", async () => {
    await votedPoll();
    const p = await open();
    await openAtChoices(p);
    type(p, choicesBox(p), "Choice 2\nChoice 3");
    blur(p, choicesBox(p));
    await next(p);
    dialogButton(p, "Delete").click();
    await p.settle(50);
    expect(heading(wizardCard(p))).toBe("How do people vote?");
    rowOf(wizardCard(p), 3).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(50);
    expect(heading(wizardCard(p))).toBe("What are the choices?");
    await next(p);
    expect(dialog(p)).toBeNull();
    expect(heading(wizardCard(p))).toBe("How do people vote?");
  });

  it("a zero-vote deletion never prompts (C2)", async () => {
    await votedPoll({
      currentVotes: [{ emailAddress: "v1@example.com", userName: "v1", choiceIds: ["c1"], votedAt: when }]
    });
    const p = await open();
    await openAtChoices(p);
    type(p, choicesBox(p), "Choice 1\nChoice 3");
    blur(p, choicesBox(p));
    await next(p);
    expect(dialog(p)).toBeNull();
    expect(heading(wizardCard(p))).toBe("How do people vote?");
  });

  it("a rename shows as a deletion of the old label (C2)", async () => {
    await votedPoll();
    const p = await open();
    await openAtChoices(p);
    type(p, choicesBox(p), "Choice 1 renamed\nChoice 2");
    blur(p, choicesBox(p));
    await next(p);
    const box = dialog(p)!;
    expect(box).not.toBeNull();
    expect(box.querySelector(".modal-text")!.textContent).toBe("Choice 1 — 2 vote(s)");
    dialogButton(p, "Cancel").click();
    await p.settle(50);
    expect(choicesBox(p).value).toBe("Choice 1\nChoice 2");
  });

  it("OK gates on the dialog too, and its payload carries labels with aligned colors (C2, C8)", async () => {
    await votedPoll();
    const p = await open();
    await openAtChoices(p);
    type(p, choicesBox(p), "Choice 2\nChoice 3");
    blur(p, choicesBox(p));
    footerButton(wizardCard(p), "OK").click();
    await p.settle(50);
    expect(dialog(p)).not.toBeNull();
    expect(sent("/publish")).toEqual([]);
    dialogButton(p, "Delete").click();
    await p.settle(200);
    const body = sent("/publish")[0]!.body!;
    expect(Object.keys(body).sort()).toEqual(["baseChoiceIds", "clientGuid", "colors", "labels", "timeZone"]);
    expect(body.baseChoiceIds).toHaveLength(2);
    expect(body.labels).toEqual(["Choice 2", "Choice 3"]);
    expect(body.colors).toEqual([null, null]);
  });
});

describe("sharing mode on a voted Private poll (EDITING-POLL-AVAILABLE US3)", () => {
  async function votedPrivate(overrides: Partial<Poll> = {}) {
    const poll = makePoll({
      title: "Team outing",
      pollState: "OPEN",
      pollVisibility: "Private Poll",
      pollSharingMode: "Anyone With The Link",
      ...overrides
    });
    await seed(poll);
    await voteHistory(ctx).insertOne({ pid: poll._id, emailAddress: "v@example.com", userName: "v", choiceIds: ["c1"], votedAt: new Date() });
    return poll;
  }

  const whoRadio = (p: BrowserPage, value: string) =>
    wizardCard(p).querySelector<HTMLInputElement>(`input[name^="who-"][value="${value}"]`)!;

  it("enables the two private options, keeps public and the anonymity switch locked, and sends the change (C4, C8)", async () => {
    await votedPrivate();
    const p = await open();
    link(cardWith(p, "Team outing"), "Team outing").click();
    await p.settle(50);
    rowOf(wizardCard(p), 1).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
    expect(heading(wizardCard(p))).toBe("Who can vote?");
    expect(whoRadio(p, "link").disabled).toBe(false);
    expect(whoRadio(p, "invite").disabled).toBe(false);
    expect(whoRadio(p, "public").disabled).toBe(true);
    for (const value of ["yes", "no"]) {
      expect(wizardCard(p).querySelector<HTMLInputElement>(`input[name^="voters-"][value="${value}"]`)!.disabled, value).toBe(true);
    }
    expect(wizardCard(p).querySelector(".wizard-locked")).not.toBeNull();

    await pick(p, "who", "invite");
    footerButton(wizardCard(p), "OK").click();
    await p.settle(200);
    const body = sent("/publish")[0]!.body!;
    expect(Object.keys(body).sort()).toEqual(["clientGuid", "pollSharingMode", "timeZone"]);
    expect(body.pollSharingMode).toBe("Invitation Only");
  });

  it("keeps every Step 1 control locked on a voted public poll", async () => {
    await votedPrivate({ title: "Town hall", pollVisibility: "Public Poll", pollSharingMode: "Anyone With The Link" });
    const p = await open();
    link(cardWith(p, "Town hall"), "Town hall").click();
    await p.settle(50);
    rowOf(wizardCard(p), 1).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
    for (const value of ["link", "invite", "public"]) expect(whoRadio(p, value).disabled, value).toBe(true);
  });
});

describe("The How step on a voted poll (EDITING-POLL-AVAILABLE US4/US5)", () => {
  const stepRadio = (p: BrowserPage, name: string, value: string) =>
    wizardCard(p).querySelector<HTMLInputElement>(`input[name^="${name}-"][value="${value}"]`)!;

  async function openAtHow(p: BrowserPage, title: string) {
    link(cardWith(p, title), title).click();
    await p.settle(50);
    rowOf(wizardCard(p), 4).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
  }

  it("enables both count options on a voted Single-Choice poll and sends the widening (C4, C8)", async () => {
    const poll = makePoll({ title: "Pick one", pollState: "OPEN" });
    await seed(poll);
    await voteHistory(ctx).insertOne({ pid: poll._id, emailAddress: "v@example.com", userName: "v", choiceIds: ["c1"], votedAt: new Date() });
    const p = await open();
    await openAtHow(p, "Pick one");
    expect(stepRadio(p, "howmany", "one").disabled).toBe(false);
    expect(stepRadio(p, "howmany", "multi").disabled).toBe(false);

    await pick(p, "howmany", "multi");
    footerButton(wizardCard(p), "OK").click();
    await p.settle(200);
    const body = sent("/publish")[0]!.body!;
    expect(Object.keys(body).sort()).toEqual(["choiceMode", "clientGuid", "timeZone"]);
    expect(body.choiceMode).toBe("Multiple-Choice Poll");
  });

  it("keeps only the single-choice option locked on a voted Multiple-Choice poll", async () => {
    const poll = makePoll({ title: "Pick several", pollState: "OPEN", choiceMode: "Multiple-Choice Poll" });
    await seed(poll);
    await voteHistory(ctx).insertOne({ pid: poll._id, emailAddress: "v@example.com", userName: "v", choiceIds: ["c1"], votedAt: new Date() });
    const p = await open();
    await openAtHow(p, "Pick several");
    expect(stepRadio(p, "howmany", "one").disabled).toBe(true);
    expect(stepRadio(p, "howmany", "multi").disabled).toBe(false);
    expect(wizardCard(p).querySelector(".wizard-locked")).not.toBeNull();
  });

  it("unlocks the mutability radios on a voted poll and sends the switch (C4, C8)", async () => {
    const poll = makePoll({ title: "First vote final", pollState: "OPEN" });
    await seed(poll);
    await voteHistory(ctx).insertOne({ pid: poll._id, emailAddress: "v@example.com", userName: "v", choiceIds: ["c1"], votedAt: new Date() });
    const p = await open();
    await openAtHow(p, "First vote final");
    expect(stepRadio(p, "mutable", "change").disabled).toBe(false);
    expect(stepRadio(p, "mutable", "final").disabled).toBe(false);

    await pick(p, "mutable", "change");
    footerButton(wizardCard(p), "OK").click();
    await p.settle(200);
    const body = sent("/publish")[0]!.body!;
    expect(Object.keys(body).sort()).toEqual(["clientGuid", "timeZone", "voteMutability"]);
    expect(body.voteMutability).toBe("Dynamic-Vote Poll");
  });
});

describe("pending review on the card (EDITING-POLL-AVAILABLE US1)", () => {
  async function voted(poll: Poll) {
    await seed(poll);
    await voteHistory(ctx).insertOne({ pid: poll._id, emailAddress: "v@example.com", userName: "v", choiceIds: ["c1"], votedAt: new Date() });
    return poll;
  }

  it("shows the pending status and withholds the editor links", async () => {
    await voted(makePoll({ title: "Pending poll", pollState: "OPEN", pendingUpdate: { title: "Renamed" } }));
    const p = await open();
    const card = cardWith(p, "Pending poll");
    expect(card.querySelector(".card-state-value")!.textContent).toBe("Voting has started");
    expect(card.querySelector(".card-state-detail")!.textContent).toBe("changes pending review");
    expect(links(card)).toEqual([]);
  });

  it("shows the rejection reason without changing the poll's own state", async () => {
    await voted(makePoll({
      title: "Rejected changes", subtitle: "Sub", pollState: "OPEN",
      pendingRejectionReason: "contains unacceptable language"
    }));
    const p = await open();
    const card = cardWith(p, "Rejected changes");
    expect(card.querySelector(".card-state-value")!.textContent).toBe("Voting has started");
    expect(card.querySelector(".card-state-detail")!.textContent).toBe("changes rejected: contains unacceptable language");
    // A rejected update leaves the poll editable, so a corrected save can follow.
    expect(links(card).length).toBeGreaterThan(0);
  });

  it("surfaces the server's refusal when the editor is opened on a freshly pending poll", async () => {
    const poll = await voted(makePoll({ title: "Stale row", subtitle: "Sub", pollState: "OPEN" }));
    const p = await open();
    // The review began after the page loaded, so this row still offers its links.
    await ctx.db.updateTable("polls")
      .set({ pending_update: JSON.stringify({ title: "Renamed" }) })
      .where("id", "=", poll._id).execute();
    link(cardWith(p, "Stale row"), "Stale row").click();
    await p.settle(50);
    expect(p.document.querySelector(".poll-admin-card--new")).toBeNull();
    // In the dark box over the card, not the status line (TWEAK32).
    expect(cardWith(p, "Stale row").querySelector<HTMLElement>(".card-status-line")!.hidden).toBe(true);
    const notice = cardWith(p, "Stale row").querySelector<HTMLElement>(".setup-greeting")!;
    expect(notice.hidden).toBe(false);
    expect(notice.querySelector(".setup-greeting-text")!.textContent).toBe("Changes are being reviewed. Try again shortly.");
    p.document.body.click();
    expect(notice.hidden).toBe(true);
  });

  it("keeps the blanket review note on a never-voted existing poll, once there is a change to save", async () => {
    await seed(makePoll({ title: "Unvoted", subtitle: "Sub", pollState: "OPEN" }));
    const p = await open();
    link(cardWith(p, "Unvoted"), "Unvoted").click();
    await p.settle(50);
    // With nothing changed, OK sends nothing, so nothing goes to review.
    expect(wizardCard(p).querySelector(".wizard-review-note")).toBeNull();
    // Any change to a never-voted poll is reviewed, not only a change the screener reads.
    rowOf(wizardCard(p), 4).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
    await pick(p, "mutable", "change");
    expect(wizardCard(p).querySelector(".wizard-review-note")!.textContent)
      .toBe("Saving sends your poll to be reviewed again.");
  });
});

describe("the rows in the wizard, and no line graph switch", () => {
  const CHOICES = [{ id: "c1", label: "Left", position: 0 }, { id: "c2", label: "Right", position: 1 }];
  // Every poll shows its line graph: the wizard has no switch for it, and no row speaks of it.
  const lineGraphSwitch = (p: BrowserPage) => wizardCard(p).querySelector<HTMLElement>(".m3-yesno--line-graph");

  async function seedPoll(title: string, overrides: Partial<Poll> = {}, owner?: string, votes = false) {
    const poll = makePoll({ title, subtitle: "Sub", pollState: "OPEN", choices: CHOICES, ...overrides });
    await seed(poll);
    if (owner) await ctx.db.updateTable("polls").set({ created_by_id: owner }).where("id", "=", poll._id).execute();
    if (votes) {
      await voteHistory(ctx).insertOne({ pid: poll._id, emailAddress: "v@example.com", userName: "v", choiceIds: ["c1"], votedAt: new Date() });
    }
    return poll;
  }

  async function openChoicesStep(p: BrowserPage, title: string) {
    link(cardWith(p, title), title).click();
    await p.settle(50);
    rowOf(wizardCard(p), 3).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
  }

  const manyChoices = (count: number) =>
    Array.from({ length: count }, (_, i) => ({ id: "c" + (i + 1), label: "Team " + (i + 1), position: i }));
  const choicesText = (card: HTMLElement) => rowLines(card, 3)[0];

  it("names five choices at most on the card at rest and counts the rest", async () => {
    await seedPoll("Fifteen", { choices: manyChoices(15) });
    await seedPoll("Six", { choices: manyChoices(6) });
    await seedPoll("Five", { choices: manyChoices(5) });
    const p = await open();
    expect(choicesText(cardWith(p, "Fifteen"))).toBe("Team 1, Team 2, Team 3, Team 4, Team 5... (10 more choices)");
    expect(choicesText(cardWith(p, "Six"))).toBe("Team 1, Team 2, Team 3, Team 4, Team 5... (1 more choice)");
    expect(choicesText(cardWith(p, "Five"))).toBe("Team 1, Team 2, Team 3, Team 4, Team 5");
  });

  for (const phone of [false, true]) {
    it(`shows the same rows in an existing poll's wizard as on the card at rest, under the banner (${phone ? "phone" : "wide"})`, async () => {
      await seedPoll("Brief", { choices: manyChoices(3) });
      phoneLayout = phone;
      const p = await open();
      const atRest = [1, 2, 3, 4, 5].map((n) => rowLines(cardWith(p, "Brief"), n));
      expect(rows(cardWith(p, "Brief"))).toHaveLength(5);
      link(cardWith(p, "Brief"), "Brief").click();
      await p.settle(50);
      const card = wizardCard(p);
      expect(card.querySelector(".wizard-summary")).toBeNull();
      expect(card.querySelector(".wizard-steps")).toBeNull();
      expect(rows(card)).toHaveLength(5);
      expect([1, 2, 3, 4, 5].map((n) => rowLines(card, n))).toEqual(atRest);
      // The card is the same with a step open: its header, then its rows.
      expect(Array.from(card.children).slice(0, 4).map((c) => c.classList[0])).toEqual(["card-status-line", "setup-greeting", "card-header", "card-readonly"]);
    });
  }

  it("has no switch on any step of an Administrator's wizard, and the note replaces the color pickers with no choices", async () => {
    await seedPoll("No choices", { choices: [] });
    const p = await open();
    await openChoicesStep(p, "No choices");
    await colorsOn(p);
    for (let n = 1; n <= 5; n++) {
      rowOf(wizardCard(p), n).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
      await p.settle(60);
      expect(lineGraphSwitch(p), `step ${n}`).toBeNull();
      if (n === 3) {
        expect(wizardCard(p).querySelector(".wizard-colors-empty")!.textContent).toBe("Add your choices first, then choose their colors.");
        expect(wizardCard(p).querySelector('button[aria-label^="Color for"]')).toBeNull();
      }
    }
  });

  it("an Administrator's save of a new poll carries no line graph setting", async () => {
    const p = await open();
    await createPoll(p);
    await answerFirstSteps(p, "Switch save");
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    expect(finalSaves()).toHaveLength(1);
    for (const post of bodies.filter((b) => b.method === "POST")) expect(post.body !== null && "lineGraphEnabled" in post.body).toBe(false);
  });

  it("a creator's Choices step shows no switch and still shows the color pickers", async () => {
    await seedPoll("Creator's poll", {}, creatorId);
    const p = await open(creatorCookie);
    await openChoicesStep(p, "Creator's poll");
    await colorsOn(p);
    expect(heading(wizardCard(p))).toBe("What are the choices?");
    expect(lineGraphSwitch(p)).toBeNull();
    expect(wizardCard(p).querySelector('button[aria-label="Color for Left"]')).not.toBeNull();
  });

  it("a creator's Save never carries the setting", async () => {
    await seedPoll("Creator saves", { lineGraphEnabled: true }, creatorId);
    const p = await open(creatorCookie);
    await openChoicesStep(p, "Creator saves");
    await colorsOn(p);
    expect(lineGraphSwitch(p)).toBeNull();
    const colorButton = wizardCard(p).querySelector<HTMLButtonElement>('button[aria-label="Color for Left"]')!;
    colorButton.click();
    await p.settle();
    wizardCard(p).querySelector<HTMLButtonElement>(`.wizard-swatch[aria-label="red"]`)!.click();
    await p.settle();
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    const posts = bodies.filter((b) => b.method === "POST");
    expect(posts.length).toBeGreaterThan(0);
    for (const post of posts) expect(post.body && "lineGraphEnabled" in post.body).toBe(false);
  });

  it("no row speaks of the line graph, whether it is on or off", async () => {
    await seedPoll("Shown", { lineGraphEnabled: true }, creatorId);
    await seedPoll("Hidden", { lineGraphEnabled: false }, creatorId);
    const p = await open(creatorCookie);
    for (const title of ["Shown", "Hidden"]) {
      expect(cardWith(p, title).querySelector(".setup-list")!.textContent, title).not.toMatch(/line graph/i);
    }
  });
});

describe("the editing banner on an existing poll's wizard (TWEAK01)", () => {
  it("keeps the card's own state in its header while a step is open, with no banner, and none after Cancel", async () => {
    await seed(makePoll({ title: "Banner poll", subtitle: "Sub", pollState: "OPEN" }));
    const p = await open();
    link(cardWith(p, "Banner poll"), "Banner poll").click();
    await p.settle(50);
    const status = wizardCard(p).querySelector<HTMLElement>(".card-status-line")!;
    expect(status.hidden).toBe(true);
    expect(wizardCard(p).querySelector(".card-header .card-state-value")!.textContent).toBe("Voting has started");

    footerButton(wizardCard(p), "Cancel").click();
    await p.settle(100);
    expect(p.document.querySelector(".poll-admin-card--new")).toBeNull();
    expect(cardWith(p, "Banner poll").querySelector<HTMLElement>(".card-status-line")!.hidden).toBe(true);
  });

  it("greets a poll that has just been created, and says nothing on a draft opened again", async () => {
    const p = await open();
    await createPoll(p);
    expect(wizardCard(p).querySelector<HTMLElement>(".card-status-line")!.hidden).toBe(true);
    const greeting = wizardCard(p).querySelector<HTMLElement>(".setup-greeting")!;
    expect(greeting.hidden).toBe(false);
    expect(greeting.querySelector(".setup-greeting-text")!.textContent).toBe("This is your new poll. Proceed through every step below to complete the Set Up.");
    greeting.querySelector<HTMLButtonElement>(".setup-greeting-close")!.click();
    expect(greeting.hidden).toBe(true);
    p.close();

    await seed(makePoll({ title: "Old draft", pollState: "INITIALIZED", setupStepsSeen: [1] }));
    const again = await open();
    link(cardWith(again, "Old draft"), "Old draft").click();
    await again.settle(50);
    expect(wizardCard(again).querySelector<HTMLElement>(".card-status-line")!.hidden).toBe(true);
    expect(wizardCard(again).querySelector<HTMLElement>(".setup-greeting")!.hidden).toBe(true);
  });

  it("drops the new poll's greeting early when any control of the card is pressed (TWEAK27)", async () => {
    const p = await open();
    await createPoll(p);
    const greeting = wizardCard(p).querySelector<HTMLElement>(".setup-greeting")!;
    expect(greeting.hidden).toBe(false);
    wizardCard(p).querySelector<HTMLElement>(".card-readonly-header")!.click();
    expect(greeting.hidden).toBe(false);
    wizardCard(p).querySelector<HTMLElement>(".setup-row.is-open input, .setup-row.is-open button")!.click();
    expect(greeting.hidden).toBe(true);
  });

  it("drops the new poll's greeting when its Next Step button is pressed", async () => {
    const p = await open();
    await createPoll(p);
    expect(wizardCard(p).querySelector<HTMLElement>(".setup-greeting")!.hidden).toBe(false);
    primary(wizardCard(p)).click();
    await p.settle(100);
    expect(wizardCard(p).querySelector<HTMLElement>(".setup-greeting")!.hidden).toBe(true);
  });
});

describe("setting up a poll from the keyboard", () => {
  const press = (p: BrowserPage, key: string, options: KeyboardEventInit = {}) => {
    const event = new p.window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...options });
    p.document.activeElement!.dispatchEvent(event);
    return event;
  };
  const panel = (p: BrowserPage) => wizardCard(p).querySelector<HTMLElement>(".wizard-panel")!;
  const focused = (p: BrowserPage) => p.document.activeElement as HTMLElement;
  const subtitleField = (p: BrowserPage) => wizardCard(p).querySelector<HTMLElement>('[id^="pollSubtitle-"]')!;
  const kind = (e: Element) => e.matches(".m3-radio") ? "option" : e.matches(".m3-datetime") ? "date" : e.matches(".wizard-info") ? "help" :
    e.matches(".wizard-prev") ? "previous" : e.matches(".wizard-primary") ? "next" : e.matches(".setup-more") ? "more" :
    e.matches(".notes-editor-done") ? "done" : "field";
  /** The stops Tab visits from the step's first one until it leaves the step; a date's own move is the browser's. */
  const walk = (p: BrowserPage, step: number) => {
    const { SetupChecklist } = p.window as unknown as { SetupChecklist: { tabStops(panel: Element, step: number): HTMLElement[] } };
    return SetupChecklist.tabStops(panel(p), step).map(kind);
  };

  it("orders each step's Tab stops: what it asks, its button, then the rest", async () => {
    const p = await open();
    await createPoll(p);
    expect(walk(p, 1).filter((k, i, all) => k !== all[i - 1])).toEqual(["option", "next", "more", "help"].filter((k) => k !== "more" || panel(p).querySelector(".setup-more")));
    await next(p);
    expect(walk(p, 2)).toEqual(["field", "field", "next", "more", "previous"]);
    type(p, titleField(p), "Bake sale");
    await next(p);
    choicesBox(p);
    expect(walk(p, 3)).toEqual(["field", "next", "previous", "more", "done"]);
    type(p, choicesBox(p), "Cakes\nCookies");
    await next(p);
    expect(walk(p, 4)).toEqual(["option", "option", "next", "previous", "help", "help", "help", "help"]);
    await next(p);
    expect(walk(p, 5)).toEqual(["option", "option", "previous", "date", "date", "help", "help", "help"]);
  });

  it("moves with Tab and Shift+Tab in that order, and on to the open row's Cancel after the step", async () => {
    const p = await open();
    await createPoll(p);
    await next(p);
    subtitleField(p).focus();
    expect(press(p, "Tab").defaultPrevented).toBe(true);
    expect(kind(focused(p))).toBe("next");
    press(p, "Tab");
    expect(kind(focused(p))).toBe("more");
    press(p, "Tab");
    expect(kind(focused(p))).toBe("previous");
    // The open row's Cancel and OK stand under the step, before the next row.
    press(p, "Tab");
    expect(focused(p)).toBe(footerButton(wizardCard(p), "Cancel"));
    titleField(p).focus();
    press(p, "Tab", { shiftKey: true });
    expect(focused(p)).toBe(rowOf(wizardCard(p), 2).querySelector("button.setup-row-head"));
  });

  it("goes through the steps with Enter, and with Ctrl+Enter from the Choices box", async () => {
    const p = await open();
    await createPoll(p);
    panel(p).querySelector<HTMLElement>(".m3-radio:checked")!.focus();
    press(p, "Enter", { repeat: true });
    await p.settle(60);
    expect(openStep(wizardCard(p))).toBe("1");
    press(p, "Enter");
    await p.settle(60);
    expect(openStep(wizardCard(p))).toBe("2");
    type(p, titleField(p), "Bake sale");
    titleField(p).focus();
    press(p, "Enter");
    expect(focused(p)).toBe(subtitleField(p));
    press(p, "Enter");
    expect(kind(focused(p))).toBe("next");
    await next(p);
    type(p, choicesBox(p), "Cakes\nCookies");
    choicesBox(p).focus();
    press(p, "Enter", { ctrlKey: true });
    await p.settle(60);
    expect(openStep(wizardCard(p))).toBe("4");
    for (const [step, second, after] of [["4", "mutable-", "5"], ["5", "ends-", "5"]] as const) {
      expect(openStep(wizardCard(p))).toBe(step);
      panel(p).querySelector<HTMLElement>(".m3-radio:checked")!.focus();
      press(p, "Enter");
      expect((focused(p) as HTMLInputElement).name.startsWith(second)).toBe(true);
      press(p, "Enter");
      await p.settle(60);
      expect(openStep(wizardCard(p))).toBe(after);
    }
  });
});

describe("voters may add choices (USER-ADD-CHOICES C5)", () => {
  const addSwitch = (p: BrowserPage) => wizardCard(p).querySelector<HTMLInputElement>('.m3-yesno--add-choices input[value="yes"]');
  const summaryAdd = (card: HTMLElement) => rowLines(card, 3).find((line) => line === "Voters may add choices") ?? null;

  async function votedPrivate(overrides: Partial<Poll> = {}) {
    const poll = makePoll({ title: "Picnic", pollState: "OPEN", pollVisibility: "Private Poll", ...overrides });
    await seed(poll);
    await voteHistory(ctx).insertOne({ pid: poll._id, emailAddress: "v@example.com", userName: "v", choiceIds: ["c1"], votedAt: new Date() });
    return poll;
  }

  it("offers the switch in Step 3 of a private poll only, off for a new poll, and sends it on Save and Publish", async () => {
    const p = await open();
    await createPoll(p);
    for (let i = 0; i < 2; i++) await next(p);
    expect(heading(wizardCard(p))).toBe("What are the choices?");
    expect(addSwitch(p)).toBeNull();
    rowOf(wizardCard(p), 1).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
    await pick(p, "who", "link");
    rowOf(wizardCard(p), 3).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
    expect(addSwitch(p)!.checked).toBe(false);
    expect(summaryAdd(wizardCard(p))).toBeNull();
    addSwitch(p)!.click();
    await p.settle();
    // The Choices row says so once the poll has choices.
    type(p, choicesBox(p), "Cakes" + String.fromCharCode(10) + "Cookies");
    blur(p, choicesBox(p));
    await next(p);
    expect(summaryAdd(wizardCard(p))).toBe("Voters may add choices");
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    expect(finalSaves()[0]!.body!.votersAddChoices).toBe(true);
  });

  it("sends false when the poll is switched to public", async () => {
    const p = await open();
    await createPoll(p);
    await pick(p, "who", "link");
    for (let i = 0; i < 2; i++) await next(p);
    addSwitch(p)!.click();
    await p.settle();
    rowOf(wizardCard(p), 1).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
    await pick(p, "who", "public");
    expect(summaryAdd(wizardCard(p))).toBeNull();
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    expect(finalSaves()[0]!.body!.votersAddChoices).toBe(false);
  });

  it("is enabled on a voted private poll, opens from the Choices row, and saves alone", async () => {
    await votedPrivate();
    const p = await open();
    const card = cardWith(p, "Picnic");
    expect(summaryAdd(card)).toBeNull();
    rowOf(card, 3).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(50);
    expect(heading(wizardCard(p))).toBe("What are the choices?");
    expect(addSwitch(p)!.disabled).toBe(false);
    addSwitch(p)!.click();
    await p.settle();
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    const body = sent("/publish")[0]!.body!;
    expect(Object.keys(body).sort()).toEqual(["clientGuid", "timeZone", "votersAddChoices"]);
    expect(body.votersAddChoices).toBe(true);
  });

  it("caps a new poll's choices at choiceLabelMax from /api/config", async () => {
    const p = await open();
    await createPoll(p);
    await next(p);
    await next(p);
    type(p, choicesBox(p), "x".repeat(36));
    expect(choicesBox(p).value).toHaveLength(35);
  });

  it("sends baseChoiceIds, the session's choice ids, with the labels, on a draft and on a live poll", async () => {
    const p = await open();
    await createPoll(p);
    await answerFirstSteps(p);
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    const saved = finalSaves()[0]!.body!;
    expect(saved.labels).toEqual(["Cakes", "Cookies"]);
    expect(Array.isArray(saved.baseChoiceIds)).toBe(true);

    bodies = [];
    await polls(ctx).deleteMany({});
    await votedPrivate();
    const q = await open();
    link(cardWith(q, "Picnic"), "Choice 1, Choice 2").click();
    await q.settle(50);
    type(q, choicesBox(q), "Choice 1\nChoice 2\nChoice 3");
    blur(q, choicesBox(q));
    footerButton(wizardCard(q), "OK").click();
    await q.settle(200);
    expect(sent("/publish")[0]!.body!.baseChoiceIds).toEqual(["c1", "c2"]);
  });

  it("lists Added by <name> in Step 3 for choices a voter added, and nothing for the others", async () => {
    const adder = await forgeSession(ctx, "adder-wizard@example.com");
    await ctx.db.updateTable("user").set({ name: "Ada" }).where("id", "=", adder.userId).execute();
    await votedPrivate({
      voteAnonymity: "No",
      choices: [
        { id: "c1", label: "Choice 1", position: 0 },
        { id: "c2", label: "Choice 2", position: 1 },
        { id: "c3", label: "Choice 3", position: 2, addedBy: adder.userId }
      ]
    });
    const p = await open();
    link(cardWith(p, "Picnic"), "Choice 1, Choice 2, Choice 3").click();
    await p.settle(50);
    const items = Array.from(wizardCard(p).querySelectorAll(".wizard-added-by li")).map((li) => li.textContent);
    expect(items).toEqual(["Choice 3: Added by Ada"]);
  });
});

describe("custom email message in Step 1", () => {
  const messageField = (p: BrowserPage) =>
    wizardCard(p).querySelector<HTMLButtonElement>('[id^="pollInvitationMessage-"]')?.closest<HTMLElement>(".m3-field") ?? null;
  const editButton = (p: BrowserPage) => messageField(p)!.querySelector<HTMLElement>(".wizard-notes-preview")!;
  const previewHtml = (p: BrowserPage) => messageField(p)!.querySelector(".wizard-notes-text")!.innerHTML;
  const counter = (p: BrowserPage) => messageField(p)!.querySelector(".m3-field-counter")!.textContent;
  const SENTENCE = "A Custom Invitation Email Message has been entered";
  /** The Who row's line saying a message was entered, when it has one. */
  const summaryLine = (p: BrowserPage) =>
    Array.from(rowOf(wizardCard(p), 1).querySelectorAll<HTMLElement>(".setup-row-line")).find((line) => line.textContent === SENTENCE) ?? null;

  async function openInvitePoll(invitationMessage: string, pollState: Poll["pollState"] = "INITIALIZED", voted = false) {
    const when = new Date();
    const vote = { emailAddress: "v1@example.com", userName: "v1", choiceIds: ["c1"], votedAt: when };
    const poll = makePoll({
      title: "Reunion", pollVisibility: "Private Poll", pollSharingMode: "Invitation Only", pollState, invitationMessage,
      currentVotes: voted ? [vote] : []
    });
    await seed(poll);
    if (voted) await voteHistory(ctx).insertOne({ pid: poll._id, ...vote });
    const p = await open();
    link(cardWith(p, "Reunion"), "Only people you invite").click();
    await p.settle(50);
    return { p, poll };
  }

  async function editMessage(p: BrowserPage, html: string) {
    editButton(p).click();
    await p.settle();
    const text = messageField(p)!.querySelector<HTMLElement>(".notes-editor-text")!;
    text.innerHTML = html;
    text.dispatchEvent(new p.window.Event("input", { bubbles: true }));
    await p.settle();
  }

  async function done(p: BrowserPage) {
    messageField(p)!.querySelector<HTMLElement>(".notes-editor-done")!.click();
    await p.settle();
  }

  it("shows the field for Only people you invite under its radio button's More options, each answer in its own section (TWEAK349)", async () => {
    const page = await open();
    await createPoll(page);
    expect(messageField(page)).toBeNull();
    await pick(page, "who", "invite");
    const card = wizardCard(page);
    const field = messageField(page)!;
    expect(field).not.toBeNull();
    const group = card.querySelector(".wizard-step-body .m3-radio-list")!;
    const inviteRow = group.querySelector('input[value="invite"]')!.closest(".m3-radio-item")!;
    const section = inviteRow.parentElement!;
    expect(section.classList.contains("wizard-who-section")).toBe(true);
    // Under the radio button: the who-voted question, then More advanced settings with the message (TWEAK05). The
    // invitees have their own row, after Go Live.
    expect(section.querySelector(".setup-invite")).toBeNull();
    const voters = inviteRow.nextElementSibling!;
    expect(voters.classList.contains("m3-yesno--voters")).toBe(true);
    const more = voters.nextElementSibling!;
    expect(more.classList.contains("setup-more-wrap")).toBe(true);
    expect(more.parentElement).toBe(section);
    expect(field.parentElement).toBe(more.querySelector(".setup-more-region"));
    expect(group.querySelector(".wizard-who-divider")).toBeNull();
    expect(Array.from(group.children).map((c) => c.className)).toEqual(["wizard-who-section", "wizard-who-section", "wizard-who-section"]);
    expect(Array.from(group.children).map((c) => (c.querySelector(".m3-radio-item input") as HTMLInputElement).value))
      .toEqual(["link", "invite", "public"]);
    expect(more.querySelector(".m3-yesno--voters")).toBeNull();
    expect(group.querySelectorAll(".m3-yesno--voters").length).toBe(1);
    expect(field.querySelector(".m3-field-label")!.textContent).toBe("Custom Email Message");
    expect(field.querySelector(".m3-field-support")!.textContent)
      .toBe("Optional. Added to the invitation email we send to the people you invite, and shown in the link preview when the poll's link is shared.");
    expect(counter(page)).toBe("0 / 1000");
    expect(editButton(page).id).toMatch(/^pollInvitationMessage-/);
    expect(editButton(page).getAttribute("role")).toBe("button");
    expect(editButton(page).getAttribute("aria-label")).toBe("Set Up custom email message");
    for (const who of ["link", "public"]) {
      await pick(page, "who", who);
      expect(messageField(page), who).toBeNull();
    }
  });

  it("opens the editor with its label and limit, updates the preview and counter on Done, and Save sends it", async () => {
    const { p } = await openInvitePoll("");
    await editMessage(p, "Hi <b>all</b>");
    expect(messageField(p)!.querySelector(".notes-editor")!.getAttribute("aria-label")).toBe("Custom Email Message editor");
    expect(messageField(p)!.querySelector(".notes-editor-counter")!.textContent).toBe("10 / 1000");
    await done(p);
    expect(previewHtml(p)).toBe("Hi <strong>all</strong>");
    expect(counter(p)).toBe("10 / 1000");
    expect(p.document.activeElement).toBe(editButton(p));
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    expect(finalSaves()[0]!.body!.invitationMessage).toBe("Hi **all**");
  });

  it("refuses Done above 1000 characters", async () => {
    const { p } = await openInvitePoll("");
    await editMessage(p, "x".repeat(1001));
    await done(p);
    expect(messageField(p)!.querySelector(".notes-editor")).not.toBeNull();
  });

  it("keeps an open editor's changes when another Who option or the voters switch is chosen", async () => {
    const { p } = await openInvitePoll("Before");
    await editMessage(p, "kept by a radio");
    await pick(p, "who", "link");
    expect(messageField(p)).toBeNull();
    await pick(p, "who", "invite");
    expect(previewHtml(p)).toBe("kept by a radio");

    await editMessage(p, "kept by the switch");
    await pick(p, "voters", "yes");
    expect(previewHtml(p)).toBe("kept by the switch");
    expect(wizardCard(p).querySelector<HTMLInputElement>('input[name^="voters-"][value="yes"]')!.checked).toBe(true);
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    expect(finalSaves()[0]!.body!.invitationMessage).toBe("kept by the switch");
  });

  it("keeps the Who option and the voters switch as they were while an open editor is over its limit", async () => {
    const { p } = await openInvitePoll("");
    await editMessage(p, "x".repeat(1001));
    await pick(p, "who", "link");
    expect(wizardCard(p).querySelector<HTMLInputElement>('input[name^="who-"][value="invite"]')!.checked).toBe(true);
    const voters = wizardCard(p).querySelector<HTMLInputElement>('input[name^="voters-"][value="yes"]')!;
    voters.checked = true;
    voters.dispatchEvent(new p.window.Event("change", { bubbles: true }));
    await p.settle();
    expect(voters.checked).toBe(false);
    expect(wizardCard(p).querySelector<HTMLInputElement>('input[name^="voters-"][value="no"]')!.checked).toBe(true);
    expect(messageField(p)!.querySelector(".notes-editor-text")!.textContent).toHaveLength(1001);
  });

  it("keeps the message while hidden, still sends it, and shows it again on switching back", async () => {
    const { p } = await openInvitePoll("Kept **here**");
    expect(previewHtml(p)).toBe("Kept <strong>here</strong>");
    await pick(p, "who", "link");
    expect(messageField(p)).toBeNull();
    expect(summaryLine(p)).toBeNull();
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    expect(finalSaves()[0]!.body!.invitationMessage).toBe("Kept **here**");
    expect(finalSaves()[0]!.body!.pollSharingMode).toBe("Anyone With The Link");

    const again = await openInvitePoll("Kept **here**");
    await pick(again.p, "who", "public");
    await pick(again.p, "who", "invite");
    expect(previewHtml(again.p)).toBe("Kept <strong>here</strong>");
  });

  it("says saving re-screens when a voted poll's message changes, and sends only it", async () => {
    const { p } = await openInvitePoll("Before", "OPEN", true);
    expect(wizardCard(p).querySelector(".wizard-review-note")).toBeNull();
    await editMessage(p, "After");
    await done(p);
    expect(wizardCard(p).querySelector(".wizard-review-note")).not.toBeNull();
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    const body = sent("/publish")[0]!.body!;
    expect(Object.keys(body).sort()).toEqual(["clientGuid", "invitationMessage", "timeZone"]);
    expect(body.invitationMessage).toBe("After");
  });

  it("adds the line to the Who row once a message is entered, and the row opens Step 1 again", async () => {
    const p = await open();
    await createPoll(p);
    await pick(p, "who", "invite");
    expect(summaryLine(p)).toBeNull();
    await editMessage(p, "Hello");
    await done(p);
    expect(rowLines(wizardCard(p), 1)).toEqual(["Only people you invite", SENTENCE]);

    await next(p);
    expect(heading(wizardCard(p))).toBe("What is your poll called?");
    expect(summaryLine(p)).not.toBeNull();
    summaryLine(p)!.closest<HTMLElement>("button.setup-row-head")!.click();
    await p.settle(60);
    expect(heading(wizardCard(p))).toBe("Who can vote?");
    expect(previewHtml(p)).toBe("Hello");
  });

  it("shows the line in the Who row on the read-only card of a poll with a message", async () => {
    await seed(
      makePoll({ title: "With message", pollVisibility: "Private Poll", pollSharingMode: "Invitation Only", pollState: "OPEN", invitationMessage: "Hi" }),
      makePoll({ title: "Without message", pollVisibility: "Private Poll", pollSharingMode: "Invitation Only", pollState: "OPEN" })
    );
    const p = await open();
    expect(rowLines(cardWith(p, "With message"), 1)).toEqual(["Only people you invite", SENTENCE]);
    expect(rowLines(cardWith(p, "Without message"), 1)).toEqual(["Only people you invite"]);
  });

  it("has no line in the Who row for a blank message or another answer", async () => {
    const { p } = await openInvitePoll("** **");
    expect(summaryLine(p)).toBeNull();
    const other = await openInvitePoll("Hello");
    expect(summaryLine(other.p)!.textContent).toBe(SENTENCE);
    await pick(other.p, "who", "link");
    expect(summaryLine(other.p)).toBeNull();
    await pick(other.p, "who", "public");
    expect(summaryLine(other.p)).toBeNull();
  });
});

describe("link preview message in Step 1", () => {
  const messageField = (p: BrowserPage) =>
    wizardCard(p).querySelector<HTMLButtonElement>('[id^="pollLinkPreviewMessage-"]')?.closest<HTMLElement>(".m3-field") ?? null;
  const editButton = (p: BrowserPage) => messageField(p)!.querySelector<HTMLElement>(".wizard-notes-preview")!;
  const previewHtml = (p: BrowserPage) => messageField(p)!.querySelector(".wizard-notes-text")!.innerHTML;
  const counter = (p: BrowserPage) => messageField(p)!.querySelector(".m3-field-counter")!.textContent;
  const SENTENCE = "A Link Preview Message has been entered";
  /** The Who row's line saying a message was entered, when it has one. */
  const summaryLine = (p: BrowserPage) =>
    Array.from(rowOf(wizardCard(p), 1).querySelectorAll<HTMLElement>(".setup-row-line")).find((line) => line.textContent === SENTENCE) ?? null;

  async function openLinkPoll(linkPreviewMessage: string, pollState: Poll["pollState"] = "INITIALIZED", voted = false, invitationMessage = "") {
    const when = new Date();
    const vote = { emailAddress: "v1@example.com", userName: "v1", choiceIds: ["c1"], votedAt: when };
    const poll = makePoll({
      title: "Reunion", pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link", pollState, linkPreviewMessage,
      invitationMessage, currentVotes: voted ? [vote] : []
    });
    await seed(poll);
    if (voted) await voteHistory(ctx).insertOne({ pid: poll._id, ...vote });
    const p = await open();
    link(cardWith(p, "Reunion"), "Anyone you send the link to").click();
    await p.settle(50);
    return { p, poll };
  }

  async function editMessage(p: BrowserPage, html: string) {
    editButton(p).click();
    await p.settle();
    const text = messageField(p)!.querySelector<HTMLElement>(".notes-editor-text")!;
    text.innerHTML = html;
    text.dispatchEvent(new p.window.Event("input", { bubbles: true }));
    await p.settle();
  }

  async function done(p: BrowserPage) {
    messageField(p)!.querySelector<HTMLElement>(".notes-editor-done")!.click();
    await p.settle();
  }

  it("shows the field under Anyone you send the link to, in its More options, and nowhere else", async () => {
    const page = await open();
    await createPoll(page);
    await pick(page, "who", "link");
    const card = wizardCard(page);
    const field = messageField(page)!;
    expect(field).not.toBeNull();
    const group = card.querySelector(".wizard-step-body .m3-radio-list")!;
    const linkRow = group.querySelector('input[value="link"]')!.closest(".m3-radio-item")!;
    const voters = linkRow.nextElementSibling!;
    expect(voters.classList.contains("m3-yesno--voters")).toBe(true);
    const more = voters.nextElementSibling!;
    expect(more.classList.contains("setup-more-wrap")).toBe(true);
    expect(more.parentElement).toBe(linkRow.parentElement);
    expect(field.parentElement).toBe(more.querySelector(".setup-more-region"));
    expect(more.querySelector(".m3-yesno--voters")).toBeNull();
    expect(field.querySelector(".m3-field-label")!.textContent).toBe("Link Preview Message");
    expect(field.querySelector(".m3-field-support")!.textContent)
      .toBe("Optional. If you would like a message to be displayed in a messaging app when the poll's link is shared, enter it here.");
    expect(counter(page)).toBe("0 / 100");
    expect(editButton(page).id).toMatch(/^pollLinkPreviewMessage-/);
    expect(editButton(page).getAttribute("role")).toBe("button");
    expect(editButton(page).getAttribute("aria-label")).toBe("Set Up link preview message");
    for (const who of ["invite", "public"]) {
      await pick(page, "who", who);
      expect(messageField(page), who).toBeNull();
    }
  });

  it("opens the editor with its label and limit, updates the preview and counter on Done, and Save sends it", async () => {
    const { p } = await openLinkPoll("");
    await editMessage(p, "Vote <b>today</b>");
    expect(messageField(p)!.querySelector(".notes-editor")!.getAttribute("aria-label")).toBe("Link Preview Message editor");
    expect(messageField(p)!.querySelector(".notes-editor-counter")!.textContent).toBe("14 / 100");
    await done(p);
    expect(previewHtml(p)).toBe("Vote <strong>today</strong>");
    expect(counter(p)).toBe("14 / 100");
    expect(p.document.activeElement).toBe(editButton(p));
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    expect(finalSaves()[0]!.body!.linkPreviewMessage).toBe("Vote **today**");
  });

  it("refuses Done above 100 characters", async () => {
    const { p } = await openLinkPoll("");
    await editMessage(p, "x".repeat(101));
    await done(p);
    expect(messageField(p)!.querySelector(".notes-editor")).not.toBeNull();
  });

  it("keeps the message while hidden, still sends it, and shows it again on switching back", async () => {
    const { p } = await openLinkPoll("Kept **here**", "INITIALIZED", false, "Email **text**");
    expect(previewHtml(p)).toBe("Kept <strong>here</strong>");
    await pick(p, "who", "invite");
    expect(messageField(p)).toBeNull();
    expect(summaryLine(p)).toBeNull();
    const emailField = wizardCard(p).querySelector('[id^="pollInvitationMessage-"]')!.closest(".m3-field")!;
    expect(emailField.querySelector(".wizard-notes-text")!.innerHTML).toBe("Email <strong>text</strong>");
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    expect(finalSaves()[0]!.body!.linkPreviewMessage).toBe("Kept **here**");
    expect(finalSaves()[0]!.body!.invitationMessage).toBe("Email **text**");
    expect(finalSaves()[0]!.body!.pollSharingMode).toBe("Invitation Only");

    const again = await openLinkPoll("Kept **here**");
    await pick(again.p, "who", "public");
    await pick(again.p, "who", "link");
    expect(previewHtml(again.p)).toBe("Kept <strong>here</strong>");
  });

  it("says saving re-screens when a voted poll's message changes, and sends only it", async () => {
    const { p } = await openLinkPoll("Before", "OPEN", true);
    expect(wizardCard(p).querySelector(".wizard-review-note")).toBeNull();
    await editMessage(p, "After");
    await done(p);
    expect(wizardCard(p).querySelector(".wizard-review-note")).not.toBeNull();
    footerButton(wizardCard(p), "OK").click();
    await p.settle(100);
    const body = sent("/publish")[0]!.body!;
    expect(Object.keys(body).sort()).toEqual(["clientGuid", "linkPreviewMessage", "timeZone"]);
    expect(body.linkPreviewMessage).toBe("After");
  });

  it("adds the line to the Who row once a message is entered, and the row opens Step 1 again", async () => {
    const p = await open();
    await createPoll(p);
    await pick(p, "who", "link");
    expect(summaryLine(p)).toBeNull();
    await editMessage(p, "Hello");
    await done(p);
    expect(rowLines(wizardCard(p), 1)).toEqual(["Anyone you send the link to", SENTENCE]);

    await next(p);
    expect(heading(wizardCard(p))).toBe("What is your poll called?");
    summaryLine(p)!.closest<HTMLElement>("button.setup-row-head")!.click();
    await p.settle(60);
    expect(heading(wizardCard(p))).toBe("Who can vote?");
    expect(previewHtml(p)).toBe("Hello");
  });

  it("puts Copy poll link on the Who row of a link poll's read-only card, beside its head, which copies without opening the editor", async () => {
    await seed(
      makePoll({ title: "Linked", pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link", pollState: "OPEN" }),
      makePoll({ title: "Invited", pollVisibility: "Private Poll", pollSharingMode: "Invitation Only", pollState: "OPEN" }),
      makePoll({ title: "Open to all", pollVisibility: "Public Poll", pollState: "OPEN" })
    );
    const p = await open();
    const linked = cardWith(p, "Linked");
    const button = linked.querySelector<HTMLButtonElement>('.card-readonly li.setup-row[data-step="1"] > .setup-row-action > button.card-copy-link')!;
    expect(button).not.toBeNull();
    expect(button.closest(".setup-row-head")).toBeNull();
    expect(linked.querySelectorAll(".card-copy-link").length).toBe(1);
    expect(button.textContent).toBe("Copy poll link");
    expect(button.type).toBe("button");
    expect(button.classList.contains("m3-tonal-btn")).toBe(true);
    expect(button.getAttribute("aria-label")).toBe("Copy the link to your poll");
    expect(button.parentElement!.previousElementSibling).toBe(rowOf(linked, 1).querySelector(".setup-row-head"));
    expect(rowLines(linked, 1)).toEqual(["Anyone you send the link to"]);
    button.click();
    await p.settle();
    expect(clipboardText).toMatch(/^http:\/\/localhost\/\?PID=/);
    const shareLink = (p.window as unknown as { SharePoll: { link(pid: string): string } }).SharePoll.link;
    expect(clipboardText).toBe(shareLink(new URL(clipboardText).searchParams.get("PID")!));
    expect(p.document.querySelector(".m3-snackbar")!.textContent).toBe("Link copied");
    expect(sent("/edit-session")).toHaveLength(0);
    expect(linked.querySelector(".card-readonly")).not.toBeNull();
    for (const title of ["Invited", "Open to all"]) {
      expect(cardWith(p, title).querySelector(".card-copy-link"), title).toBeNull();
    }
    // The editor of the same poll has no button either.
    link(cardWith(p, "Linked"), "Anyone you send the link to").click();
    await p.settle(50);
    expect(wizardCard(p).querySelector(".card-copy-link")).toBeNull();
  });

  it("offers no Copy control for an archived poll, whose link opens nothing, as a deleted poll's", async () => {
    await seed(makePoll({ title: "Archived link", pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link", pollState: "ARCHIVED" }));
    const p = await open();
    const card = cardWith(p, "Archived link");
    expect(card.querySelector(".card-copy-link")).toBeNull();
    expect(card.querySelector('.card-actions button[aria-label="Copy Link To This Poll: Archived link"]')).toBeNull();
    card.querySelector<HTMLButtonElement>(".actions-menu-trigger")!.click();
    await p.settle();
    const items = Array.from(card.querySelectorAll('.actions-menu [role="menuitem"]')).map((item) => item.textContent);
    expect(items).toContain("Duplicate This Poll");
    expect(items).not.toContain("Copy Poll Link");
    for (const item of Array.from(card.querySelectorAll('.actions-menu [role="menuitem"]'))) {
      const icon = item.firstElementChild!;
      expect(icon.matches("svg.actions-menu-icon[aria-hidden=\"true\"]")).toBe(true);
      expect(icon.querySelector("circle")!.getAttribute("fill")).toBe("currentColor");
    }
  });

  it("copies the link from the link icon and the menu item first thing in the tap, and says so", async () => {
    await seed(makePoll({ title: "Linked", pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link", pollState: "OPEN" }));
    const p = await open();
    const card = cardWith(p, "Linked");
    // iOS refuses the write once focus has moved or the menu has closed, so record both at the write.
    const atWrite: { focused: string | null; menuOpen: boolean }[] = [];
    const clipboard = p.window.navigator.clipboard as unknown as { writeText(text: string): Promise<void> };
    clipboard.writeText = async (text: string) => {
      atWrite.push({
        focused: (p.document.activeElement as HTMLElement | null)?.getAttribute("aria-label") ?? null,
        menuOpen: !card.querySelector<HTMLElement>(".actions-menu")!.hidden
      });
      clipboardText = text;
    };
    const copyIcon = card.querySelector<HTMLButtonElement>('.card-actions button[aria-label="Copy Link To This Poll: Linked"]')!;
    copyIcon.focus();
    copyIcon.click();
    await p.settle();
    expect(clipboardText).toMatch(/^http:\/\/localhost\/\?PID=/);
    expect(p.document.querySelector(".m3-snackbar")!.textContent).toBe("Link copied");

    clipboardText = "";
    p.document.querySelector(".m3-snackbar")!.textContent = "";
    card.querySelector<HTMLButtonElement>(".actions-menu-trigger")!.click();
    await p.settle();
    const item = card.querySelector<HTMLButtonElement>('.actions-menu [role="menuitem"][aria-label="Copy Link To This Poll: Linked"]')!;
    expect(card.querySelector<HTMLElement>(".actions-menu")!.hidden).toBe(false);
    item.focus();
    item.click();
    await p.settle();
    expect(clipboardText).toMatch(/^http:\/\/localhost\/\?PID=/);
    expect(p.document.querySelector(".m3-snackbar")!.textContent).toBe("Link copied");
    expect(card.querySelector<HTMLElement>(".actions-menu")!.hidden).toBe(true);
    expect(atWrite).toEqual([
      { focused: "Copy Link To This Poll: Linked", menuOpen: false },
      { focused: "Copy Link To This Poll: Linked", menuOpen: true }
    ]);
  });

  it("says so when the link icon's copy is refused", async () => {
    await seed(makePoll({ title: "Linked", pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link", pollState: "OPEN" }));
    const p = await open();
    const clipboard = p.window.navigator.clipboard as unknown as { writeText(text: string): Promise<void> };
    clipboard.writeText = async () => { throw new Error("NotAllowedError"); };
    cardWith(p, "Linked").querySelector<HTMLButtonElement>('.card-actions button[aria-label="Copy Link To This Poll: Linked"]')!.click();
    await p.settle();
    expect(p.document.querySelector(".m3-snackbar")!.textContent).toBe("Could not copy the link");
  });

  it("says in the read-only card's Who row that a link preview message was entered, never beside the email line", async () => {
    await seed(
      makePoll({ title: "With message", pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link", pollState: "OPEN", linkPreviewMessage: "Hi", invitationMessage: "Hi" }),
      makePoll({ title: "Without message", pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link", pollState: "OPEN", invitationMessage: "Hi" })
    );
    const p = await open();
    const withCard = cardWith(p, "With message");
    expect(rowLines(withCard, 1)).toEqual(["Anyone you send the link to", SENTENCE]);
    expect(withCard.querySelector('.card-readonly .setup-row[data-step="1"] > .setup-row-action > .card-copy-link')).not.toBeNull();
    expect(rowLines(cardWith(p, "Without message"), 1)).toEqual(["Anyone you send the link to"]);
  });

  it("has no line in the Who row for a blank message or another answer", async () => {
    const { p } = await openLinkPoll("** **");
    expect(summaryLine(p)).toBeNull();
    const other = await openLinkPoll("Hello");
    expect(summaryLine(other.p)!.textContent).toBe(SENTENCE);
    await pick(other.p, "who", "invite");
    expect(summaryLine(other.p)).toBeNull();
    await pick(other.p, "who", "public");
    expect(summaryLine(other.p)).toBeNull();
  });
});

describe("an unpublished poll's next step to Go Live", () => {
  const onlyCard = (p: BrowserPage) => p.document.querySelector<HTMLElement>("#pollList .poll-admin-card")!;
  const step = (card: HTMLElement) => card.querySelector<HTMLElement>(".card-readonly .setup-final > .setup-row-head");

  it("names the actions This Poll, in the menu and the tooltips", async () => {
    await seed(makePoll({ title: "Worded" }));
    const p = await open();
    const card = cardWith(p, "Worded");
    const labels = Array.from(card.querySelectorAll<HTMLElement>('.actions-menu [role="menuitem"]')).map((item) => item.getAttribute("aria-label"));
    expect(labels).toContain("Duplicate This Poll: Worded");
    expect(labels).toContain("Copy Link To This Poll: Worded");
    expect(labels).not.toContain("Delete This Poll: Worded");
    const states = Array.from(card.querySelectorAll<HTMLButtonElement>(".card-state-buttons > button"));
    expect(states.map((b) => b.textContent)).toEqual(["Start voting", "End voting", "Hide poll", "Delete poll"]);
    expect(states[3]!.getAttribute("aria-label")).toBe("Delete This Poll: Worded");
    expect(states[3]!.disabled).toBe(false);
    const items = Array.from(card.querySelectorAll<HTMLElement>('.actions-menu [role="menuitem"]')).map((item) => item.textContent);
    expect(items).not.toContain("Delete This Poll");
    expect(items).toContain("Copy Poll Link");
  });

  it("offers Go Live when every step was passed and is valid, which publishes", async () => {
    // Choices of its own: the default "Choice 1, Choice 2" still has to be replaced before Go Live.
    await seed(makePoll({ title: "Ready draft", pollState: "INITIALIZED", setupStepsSeen: PASSED, choices: [{ id: "c1", label: "Tea", position: 0 }, { id: "c2", label: "Coffee", position: 1 }] }));
    const p = await open();
    const card = cardWith(p, "Ready draft");
    const line = step(card)!;
    expect(statuses(card)).toEqual(["done", "done", "done", "done", "done"]);
    expect(card.querySelector(".card-publish-step")).toBeNull();
    expect(card.querySelector(".card-continue-setup")).toBeNull();
    const publish = card.querySelector<HTMLButtonElement>("button.setup-go-live")!;
    expect(publish).toBe(line);
    expect(publish.querySelector(".setup-row-name")!.textContent).toBe("Go Live");
    expect(publish.querySelector(".setup-row-line")!.textContent).toBe('Final step: Click "Go Live"');
    expect(publish.querySelector("svg.go-live-mark")).not.toBeNull();
    expect(publish.querySelector(".setup-row-icon")!.getAttribute("data-status")).toBe("ready");
    publish.click();
    await p.settle(300);
    const stored = (await request(ctx.app).get("/api/admin/polls").set("Cookie", cookie)).body.polls;
    expect(stored.find((one: { title: string }) => one.title === "Ready draft").pollState).not.toBe("INITIALIZED");
  });

  it("offers Continue set-up, not Go Live, while a step with every value set was not passed yet", async () => {
    await seed(makePoll({ title: "Unpassed draft", pollState: "INITIALIZED", choices: [{ id: "c1", label: "Tea", position: 0 }, { id: "c2", label: "Coffee", position: 1 }] }));
    const p = await open();
    const card = cardWith(p, "Unpassed draft");
    expect(statuses(card)).toEqual(["default", "default", "default", "default", "default"]);
    expect(card.querySelector(".setup-go-live")).toBeNull();
    const words = step(card)!.querySelector(".setup-row-problem")!.textContent;
    card.querySelector<HTMLButtonElement>("button.card-continue-setup")!.click();
    await p.settle(100);
    expect(heading(wizardCard(p))).toBe("Who can vote?");
    expect(words).toBe("Complete all the steps above");
  });

  it("marks the first step with a missing value, and Continue set-up opens editing there", async () => {
    await seed(makePoll({ title: "One choice", pollState: "INITIALIZED", setupStepsSeen: PASSED, choices: [{ id: "c1", label: "Only", position: 0 }] }));
    const p = await open();
    const card = cardWith(p, "One choice");
    const line = step(card)!;
    const words = line.querySelector(".setup-row-problem")!.textContent;
    expect(statuses(card)).toEqual(["done", "done", "problem", "done", "done"]);
    expect(rowOf(card, 3).querySelector(".setup-row-problem")!.textContent).toBe("Add at least 2 choices.");
    card.querySelector<HTMLButtonElement>("button.card-continue-setup")!.click();
    await p.settle(100);
    expect(heading(wizardCard(p))).toBe("What are the choices?");
    expect(words).toBe("Complete all the steps above");
  });

  it("asks for a title first, while the poll keeps its default one", async () => {
    await seed(makePoll({ title: "New Poll 2026-12-03 10:00", pollState: "INITIALIZED", setupStepsSeen: PASSED }));
    const p = await open();
    const card = onlyCard(p);
    expect(card.querySelector(".setup-heading-title")!.textContent).toBe("New poll");
    expect(rowLines(card, 2)).toEqual(["No title yet"]);
    expect(statuses(card)[1]).toBe("problem");
    expect(rowOf(card, 2).querySelector(".setup-row-problem")!.textContent).toBe("Give your poll a title.");
    expect(step(card)!.querySelector(".setup-row-problem")!.textContent).toBe("Complete all the steps above");
  });

  it("starts a new poll's Title empty, with a hint, and asks for a title first", async () => {
    await seed(makePoll({ title: "", pollState: "INITIALIZED", setupStepsSeen: PASSED }));
    const p = await open();
    // An untitled poll's card has no title to find it by: its row is the only one, and opens by itself.
    expect(p.document.querySelector("#pollList .admin-result-title")!.textContent).toBe("(untitled)");
    expect(rowOf(onlyCard(p), 2).querySelector(".setup-row-problem")!.textContent).toBe("Give your poll a title.");
    p.document.querySelector<HTMLButtonElement>("#pollList .card-continue-setup")!.click();
    await p.settle(100);
    const field = p.document.querySelector<HTMLTextAreaElement>('[id^="pollTitle-"]')!;
    expect(field.value).toBe("");
    expect(field.placeholder).toBe("enter your new poll title here");
  });

  it("is not offered once the poll is published: the last row says it is live, as plain text", async () => {
    await seed(makePoll({ title: "Published" }));
    const p = await open();
    const last = step(cardWith(p, "Published"))!;
    expect(last.tagName).toBe("DIV");
    expect(last.closest<HTMLElement>(".setup-final")!.dataset.state).toBe("live");
    expect(last.textContent).toContain("Your poll is live.");
    expect(cardWith(p, "Published").querySelector(".setup-go-live, .card-continue-setup")).toBeNull();
  });
});

describe("Step 1's support lines (TWEAK206)", () => {
  it("words each answer's support line anew", async () => {
    const p = await open();
    const card = await createPoll(p);
    expect(card.textContent).toContain("Only people you send the link to will be able to vote in and view your poll.");
    expect(card.textContent).toContain("An Invitation Email will be sent to the email addresses you enter, after the poll is Live. Nobody else will be able to vote in or view your poll.");
    expect(card.textContent).toContain("Anyone will be able to view and vote in your poll.");
    expect(card.textContent).not.toContain("Public polls are reviewed before they appear.");
  });
});

describe("the Custom Email Message editor closes on a press outside (TWEAK212)", () => {
  it("keeps the message, as Done does, when the card outside the field is pressed", async () => {
    await seed(makePoll({ title: "Gala", pollVisibility: "Private Poll", pollSharingMode: "Invitation Only", pollState: "INITIALIZED" }));
    const p = await open();
    link(cardWith(p, "Gala"), "Only people you invite").click();
    await p.settle(50);
    const field = () => wizardCard(p).querySelector('[id^="pollInvitationMessage-"]')!.closest<HTMLElement>(".m3-field")!;
    field().querySelector<HTMLElement>(".wizard-notes-preview")!.click();
    await p.settle();
    const text = field().querySelector<HTMLElement>(".notes-editor-text")!;
    text.innerHTML = "See you there";
    text.dispatchEvent(new p.window.Event("input", { bubbles: true }));
    await p.settle();
    wizardCard(p).querySelector(".setup-heading")!.dispatchEvent(new p.window.Event("pointerdown", { bubbles: true, cancelable: true }));
    await p.settle();
    expect(field().querySelector(".notes-editor")).toBeNull();
    expect(field().querySelector(".wizard-notes-text")!.innerHTML).toBe("See you there");
  });
});

describe("the Title row's Notes line (TWEAK214)", () => {
  it("joins the notes' lines with spaces on one line, in a row that opens the editor", async () => {
    await seed(makePoll({ title: "Lines", notes: "First line\nSecond line", pollState: "OPEN" }));
    const p = await open();
    const line = cardWith(p, "Lines").querySelector<HTMLElement>(".card-readonly .setup-row-notes-line")!;
    expect(line.querySelector("br")).toBeNull();
    expect(line.textContent).toBe("Voting Notes: First line Second line");
    expect(line.closest(".setup-row-head")!.tagName).toBe("BUTTON");
  });
});

describe("the questions of the Choices, How and When steps (TWEAK12)", () => {
  it("draws each question and its answers in one bordered box (Steps 3 to 5, the Choices field too), and none on Step 1", async () => {
    const p = await open();
    const card = await createPoll(p);
    // Every row of a new poll opens once its five steps were passed.
    await finishSetup(p);
    const openStep = async (n: number) => { rowOf(card, n).querySelector<HTMLButtonElement>("button.setup-row-head")!.click(); await p.settle(); };
    const groups = () => Array.from(card.querySelectorAll<HTMLElement>(".wizard-step-body .wizard-option-group"));
    for (const [n, questions] of [
      [4, ["How many choices may a voter select?", "Can voters change their vote?"]],
      [5, ["When does voting start?", "When does voting end?"]]
    ] as const) {
      await openStep(n);
      expect(groups(), `Step ${n}`).toHaveLength(2);
      // The When step draws no question line: its question names the options, and the help button is on the first one.
      questions.forEach((q, k) => {
        const group = groups()[k]!;
        if (n === 5) {
          expect(group.querySelector(".wizard-question"), `Step ${n}: ${q}`).toBeNull();
          expect(group.querySelector(".m3-radio-list")!.getAttribute("aria-label"), `Step ${n}: ${q}`).toBe(q);
          expect(group.querySelectorAll(".m3-radio-item:first-child .m3-row-heading > .wizard-info"), `Step ${n}: ${q}`).toHaveLength(1);
          expect(group.querySelectorAll(".wizard-info"), `Step ${n}: ${q}`).toHaveLength(1);
        } else {
          expect(group.querySelector(".wizard-question")!.textContent!.startsWith(q), `Step ${n}: ${q}`).toBe(true);
        }
      });
      for (const g of groups()) expect(g.querySelectorAll(":scope > .m3-radio-list .m3-radio-item").length, `Step ${n}`).toBe(2);
    }
    await openStep(3);
    expect(groups()[0]!.classList.contains("m3-field--choices")).toBe(true);
    for (const g of groups().slice(1)) {
      expect(g.classList.contains("m3-yesno")).toBe(true);
      expect(g.querySelectorAll(".m3-radio-item").length).toBe(2);
    }
    expect(groups().length).toBeGreaterThanOrEqual(2);
    // The colors are asked on the Choices step.
    expect(groups().some((g) => g.classList.contains("m3-yesno--colors"))).toBe(true);
    await openStep(1);
    expect(groups(), "Step 1").toHaveLength(0);
    expect(card.querySelector(".wizard-option-section")).toBeNull();
  });

  it("borders the box as Step 1's sections in both cards' sheets", () => {
    for (const sheet of ["admin-card-m3.css", "manage-card-m3.css"]) {
      const css = readFileSync(path.join(process.cwd(), "src/public", sheet), "utf8");
      const rule = css.slice(css.indexOf(".poll-admin-card .wizard-option-group,\n.poll-admin-card .m3-yesno.wizard-option-group{"));
      const body = rule.slice(0, rule.indexOf("}"));
      expect(body, sheet).toContain("border:1px solid var(--md-sys-color-on-surface);");
      expect(body, sheet).toContain("border-radius:var(--md-sys-shape-corner-medium);");
      expect(css, sheet).not.toContain("wizard-option-section");
      expect(css, sheet).toContain(".poll-admin-card .wizard-step-body:has(> .wizard-option-group){ row-gap:12px; }");
      expect(css, sheet).not.toContain(".wizard-option-group + .wizard-option-group");
    }
  });
});

describe("the Choices field on Step 3 (TWEAK15)", () => {
  it("draws no line above the choices preview, in either card's sheet", () => {
    for (const sheet of ["admin-card-m3.css", "manage-card-m3.css"]) {
      const css = readFileSync(path.join(process.cwd(), "src/public", sheet), "utf8");
      const rule = css.match(/\n\.poll-admin-card \.wizard-choices-preview\{([^}]*)\}/)![1];
      expect(rule, sheet).not.toContain("border-top");
    }
  });
});

describe("a poll whose last step is Go Live (TWEAK17)", () => {
  it("reads 'Poll Set Up incomplete. Last step: (Go Live)' in its list row only when every step was passed and nothing is missing", async () => {
    const p = await open();
    const words = (poll: Record<string, unknown>) => (p.window as unknown as { AdminCard: { rowStateWords(poll: unknown): string } }).AdminCard.rowStateWords(poll);
    const choices = [{ label: "Red", position: 0 }, { label: "Blue", position: 1 }];
    const setupStepsSeen = PASSED;
    expect(words({ pollState: "INITIALIZED", title: "Lunch", choices, setupStepsSeen })).toBe("Poll Set Up incomplete. Last step: (Go Live)");
    expect(words({ pollState: "INITIALIZED", title: "Lunch", choices, setupStepsSeen: [1, 2, 3] })).toBe("Poll Set Up incomplete");
    expect(words({ pollState: "INITIALIZED", title: "Lunch", choices })).toBe("Poll Set Up incomplete");
    expect(words({ pollState: "INITIALIZED", title: "", choices, setupStepsSeen })).toBe("Poll Set Up incomplete");
    expect(words({ pollState: "INITIALIZED", title: "Lunch", choices: choices.slice(0, 1), setupStepsSeen })).toBe("Poll Set Up incomplete");
    expect(words({ pollState: "INITIALIZED", title: "Lunch", choices, endAt: "2001-01-01T00:00:00.000Z", setupStepsSeen })).toBe("Poll Set Up incomplete");
    expect(words({ pollState: "OPEN", title: "Lunch", choices })).toBe("Voting has started");
  });

  it("draws the card's Go Live as the Copy poll link, on the line of its words, on both cards' sheets", () => {
    for (const [sheet, phone] of [["admin-card-m3.css", "phone-admin-m3.css"], ["manage-card-m3.css", "phone-manage-m3.css"]]) {
      const css = readFileSync(path.join(process.cwd(), "src/public", sheet), "utf8");
      expect(css, sheet).toContain(".poll-admin-card .card-publish-step:has(> .card-publish-btn){ flex-wrap:nowrap; }");
      expect(css, sheet).toContain(".poll-admin-card .card-publish-btn,\n.poll-admin-card .card-copy-link{");
      expect(css, sheet).toContain(":not(.card-copy-link, .card-publish-btn){ height:32px; }");
      expect(readFileSync(path.join(process.cwd(), "src/public", phone), "utf8"), phone)
        .toContain(".poll-admin-card .card-readonly-header .card-publish-btn{ height:auto; padding:1px 8px; line-height:1.2; }");
    }
  });
});

describe("the steps' statuses: Done or not, every row opening its step", () => {
  const CHOICES = [{ id: "c1", label: "Red", position: 0 }, { id: "c2", label: "Blue", position: 1 }];
  const head = (card: HTMLElement, n: number) => rowOf(card, n).querySelector<HTMLElement>(".setup-row-head")!;

  async function editAt(title: string, linkText = title) {
    const p = await open();
    link(cardWith(p, title), linkText).click();
    await p.settle(50);
    return p;
  }

  it("marks every step of a passed, ready poll Done, the open one too, and says which row is open", async () => {
    await seed(makePoll({ title: "Ready poll", pollState: "INITIALIZED", choices: CHOICES, setupStepsSeen: PASSED }));
    const p = await editAt("Ready poll");
    const card = wizardCard(p);
    expect(heading(card)).toBe("What is your poll called?");
    expect(statuses(card)).toEqual(["done", "done", "done", "done", "done"]);
    expect(openStep(card)).toBe("2");
    expect([1, 2, 3, 4, 5].map((n) => head(card, n).getAttribute("aria-expanded"))).toEqual(["false", "true", "false", "false", "false"]);
    expect([1, 2, 3, 4, 5].some((n) => head(card, n).getAttribute("aria-disabled") === "true")).toBe(false);
  });

  it("marks Title a problem once a cleared title is left, and Choices for too few or a repeated choice", async () => {
    await seed(makePoll({ title: "Ready poll", pollState: "INITIALIZED", choices: CHOICES, setupStepsSeen: PASSED }));
    const p = await editAt("Ready poll");
    type(p, titleField(p), "");
    rowOf(wizardCard(p), 5).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
    expect(statuses(wizardCard(p))[1]).toBe("problem");
    expect(rowOf(wizardCard(p), 2).querySelector(".setup-row-problem")!.textContent).toBe("Give your poll a title.");

    rowOf(wizardCard(p), 3).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
    type(p, choicesBox(p), "Red");
    blur(p, choicesBox(p));
    rowOf(wizardCard(p), 4).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
    expect(statuses(wizardCard(p))[2]).toBe("problem");

    rowOf(wizardCard(p), 3).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
    type(p, choicesBox(p), "Red\nGreen\nred");
    rowOf(wizardCard(p), 1).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
    await p.settle(60);
    // A repeated choice keeps the editor on Step 3 (it cannot be left), and its row names the problem.
    const card = wizardCard(p);
    expect(openStep(card)).toBe("3");
    expect(statuses(card)[2]).toBe("problem");
  });

  it("marks When a problem for an end in the past on an unpublished poll, and keeps it Done for a closed poll's unchanged past end", async () => {
    const past = new Date(Date.now() - 86_400_000);
    await seed(
      makePoll({ title: "Late draft", pollState: "INITIALIZED", choices: CHOICES, endAt: past, setupStepsSeen: PASSED }),
      makePoll({ title: "Ended poll", pollState: "CLOSED", choices: CHOICES, startAt: new Date(Date.now() - 2 * 86_400_000), endAt: past })
    );
    let p = await editAt("Late draft");
    expect(statuses(wizardCard(p))[4]).toBe("problem");
    p = await editAt("Ended poll");
    // Done, as every step of a poll that has gone live, ticked (TWEAK19): When is no problem.
    expect(statuses(wizardCard(p))[4]).toBe("done");
  });

  it("goes to any step from its row", async () => {
    await seed(makePoll({ title: "Ready poll", pollState: "INITIALIZED", choices: CHOICES, setupStepsSeen: PASSED }));
    const p = await editAt("Ready poll");
    for (const [n, question] of [[5, "When can people vote?"], [1, "Who can vote?"], [4, "How do people vote?"]] as const) {
      rowOf(wizardCard(p), n).querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
      await p.settle(60);
      expect(heading(wizardCard(p))).toBe(question);
      expect(openStep(wizardCard(p))).toBe(String(n));
    }
  });
});
