/**
 * POLL-ADMIN-IMPROVEMENTS U8 (and, later, U9 and U13): step 3 of the wizard, Choices, opened from a poll's row.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll, polls, voteHistory } from "./helpers/poll-fixtures.js";
import { openPage, type BrowserPage } from "./helpers/browser.js";
import type { Poll } from "../src/polls/store.js";
import { readFileSync } from "node:fs";
import path from "node:path";

const ADMIN = "admin-choices-field@example.com";
const OFF = "Results order";
const ON = "Order entered above";
const OFF_SUPPORT = "choices are displayed to the user with most votes at the top";
const ON_SUPPORT = "choices are displayed to the user in the order you entered them above";
let ctx: TestContext;
let cookie = "";
let page: BrowserPage | null = null;
let bodies: { method: string; url: string; body: Record<string, unknown> | null }[] = [];
let clipboardText = "";

beforeAll(async () => {
  ctx = await startTestContext({ ENV_ADMINS: ADMIN, ENV_POLL_ADMIN_PAGE_REFRESH_INTERVAL: "60000" });
  cookie = (await forgeSession(ctx, ADMIN)).cookie;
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
  await polls(ctx).deleteMany({});
  await voteHistory(ctx).deleteMany({});
});

async function open(): Promise<BrowserPage> {
  const p = await openPage(ctx, "admin.html", {
    cookie,
    url: "http://localhost/admin",
    scripts: ["m3-ripple.js", "app.js", "notesEditor.js", "discardDialog.js", "setupChecklist.js", "adminCard.js", "adminList.js"],
    beforeScripts: (window) => {
      Object.defineProperty(window.navigator, "clipboard", {
        configurable: true,
        value: { writeText: async (text: string) => { clipboardText = text; }, readText: async () => clipboardText }
      });
    }
  });
  p.window.HTMLElement.prototype.scrollIntoView = () => {};
  const send = p.window.fetch;
  p.window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const body = typeof init?.body === "string" ? JSON.parse(init.body) : null;
    bodies.push({ method: (init?.method ?? "GET").toUpperCase(), url, body });
    return send(input, init);
  }) as typeof fetch;
  page = p;
  return p;
}

const wizardCard = (p: BrowserPage) => p.document.querySelector<HTMLElement>(".poll-admin-card--new")!;
const sent = (path: string) => bodies.filter((b) => b.method === "POST" && b.url.endsWith(path));
const footerButton = (card: HTMLElement, text: string) =>
  Array.from(card.querySelectorAll<HTMLButtonElement>(".wizard-footer button, .wizard-step-nav button")).find((b) => b.textContent === text)!;

/** Seeds one poll, opens the page (its only row opens by itself) and the wizard on step 3. */
async function stepThree(overrides: Partial<Poll>, voted = false): Promise<BrowserPage> {
  const poll = makePoll({ title: "Field poll", ...overrides });
  await polls(ctx).insertOne(poll);
  if (voted) await voteHistory(ctx).insertOne({ pid: poll._id, emailAddress: "v@example.com", userName: "v", choiceIds: ["c1"], votedAt: new Date() });
  const p = await open();
  await p.settle(100);
  const card = p.document.querySelector<HTMLElement>("#pollList .admin-result-panel > .poll-admin-card")!;
  card.querySelector<HTMLElement>(".card-readonly button.setup-row-head")!.click();
  await p.settle(150);
  const heading = () => wizardCard(p).querySelector(".wizard-panel-heading")!.textContent;
  wizardCard(p).querySelectorAll<HTMLElement>(".setup-row")[2]!.querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
  await p.settle(50);
  while (heading() !== "What are the choices?") {
    wizardCard(p).querySelector<HTMLButtonElement>(".wizard-primary, .wizard-next")!.click();
    await p.settle(50);
  }
  return p;
}

const orderSwitch = (p: BrowserPage) => {
  const group = wizardCard(p).querySelector<HTMLElement>(".m3-yesno--entered-order");
  if (!group) return null;
  expect(group.querySelector(".m3-yesno-label")!.textContent).toBe("What order are the Choices displayed on the Poll Card?");
  return group.querySelector<HTMLInputElement>('input[value="yes"]');
};
/** The line of the checked radio in the input's Yes / No group. */
const checkedLine = (input: HTMLInputElement) =>
  input.closest(".m3-yesno")!.querySelector("input:checked")!.closest(".m3-radio-item")!.querySelector(".m3-radio-label")!.textContent;

describe("U8: the display-order switch", () => {
  it("follows the Choices field, under More options, off for a poll set to the ranking, described by its Off line", async () => {
    const p = await stepThree({ pollState: "INITIALIZED" });
    const input = orderSwitch(p)!;
    expect(input).not.toBeNull();
    expect(input.type).toBe("radio");
    expect(input.checked).toBe(false);
    const row = input.closest(".m3-yesno")!;
    const more = row.closest(".setup-more-wrap")!;
    expect(more.previousElementSibling!.classList.contains("m3-field--choices")).toBe(true);
    // The colors come first under More options, the order last.
    expect(more.querySelector(".setup-more-region")!.lastElementChild).toBe(row);
    expect(checkedLine(input)).toBe(OFF);
    expect(Array.from(row.querySelectorAll(".m3-radio-label")).map((l) => l.textContent)).toEqual([OFF, ON]);
    expect(Array.from(row.querySelectorAll(".m3-radio-support")).map((l) => l.textContent)).toEqual([OFF_SUPPORT, ON_SUPPORT]);
  });

  it("is on for a poll set to its entered order, with the On line", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", choicesInEnteredOrder: true });
    const input = orderSwitch(p)!;
    expect(input.checked).toBe(true);
    expect(checkedLine(input)).toBe(ON);
  });

  it("is on a private poll's step too", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link" });
    expect(orderSwitch(p)).not.toBeNull();
  });

  it("can still change on a poll with votes", async () => {
    const p = await stepThree({ pollState: "OPEN" }, true);
    expect(orderSwitch(p)!.disabled).toBe(false);
  });

  it("marks the wizard changed, and the save sends the setting", async () => {
    const p = await stepThree({ pollState: "INITIALIZED" });
    const input = orderSwitch(p)!;
    input.checked = true;
    input.dispatchEvent(new p.window.Event("change", { bubbles: true }));
    await p.settle();
    expect(orderSwitch(p)!.checked).toBe(true);
    expect(checkedLine(orderSwitch(p)!)).toBe(ON);

    footerButton(wizardCard(p), "Cancel").click();
    await p.settle();
    const dialog = p.document.querySelector('.modal[role="alertdialog"]')!;
    expect(dialog).not.toBeNull();
    (dialog.querySelector(".modal-keep") as HTMLButtonElement).click();
    await p.settle();

    footerButton(wizardCard(p), "OK").click();
    await p.settle(150);
    expect(sent("/save").at(-1)!.body!.choicesInEnteredOrder).toBe(true);
  });
});

const labels = (count: number) => Array.from({ length: count }, (_, i) => ({ id: `c${i + 1}`, label: `Option ${i + 1}`, position: i }));
const preview = (p: BrowserPage) => wizardCard(p).querySelector<HTMLElement>(".wizard-choices-preview");
const editLink = (p: BrowserPage) => preview(p)!;
const pressEnter = (p: BrowserPage, target: HTMLElement) =>
  target.dispatchEvent(new p.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
const box = (p: BrowserPage) => wizardCard(p).querySelector<HTMLTextAreaElement>('textarea[aria-label="Choices"]');
const previewLines = (p: BrowserPage) =>
  Array.from(preview(p)!.querySelectorAll(".wizard-choices-lines > div")).map((d) => d.textContent);
const barButton = (p: BrowserPage, text: string) =>
  Array.from(wizardCard(p).querySelectorAll<HTMLButtonElement>(".choices-done-row button")).find((b) => b.textContent === text)!;
const snackbar = (p: BrowserPage) => p.document.querySelector(".m3-snackbar")?.textContent ?? "";
const choicesField = (p: BrowserPage) => wizardCard(p).querySelector<HTMLElement>(".m3-field--choices")!;
const settingsRow = (p: BrowserPage, i: number) =>
  wizardCard(p).querySelectorAll<HTMLElement>(".setup-row")[i]!.querySelector<HTMLButtonElement>("button.setup-row-head")!;
const stepHeading = (p: BrowserPage) => wizardCard(p).querySelector(".wizard-panel-heading")!.textContent;

async function openList(p: BrowserPage) {
  if (box(p)) return;
  editLink(p).click();
  await p.settle();
}
/** The choices the step shows: the preview's lines, or the open list's when reaching the step has opened it. */
const shownLines = (p: BrowserPage) => (box(p) ? box(p)!.value.split("\n") : previewLines(p));

async function typeChoices(p: BrowserPage, text: string) {
  box(p)!.value = text;
  box(p)!.dispatchEvent(new p.window.Event("input", { bubbles: true }));
  await p.settle();
}

describe("U13: the Choices field", () => {
  it("opens as a one-line preview of every choice, the preview being the button, with no ... edit and no textarea, and the line-per-choice help under it", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", choices: labels(7) });
    expect(box(p)).toBeNull();
    expect(previewLines(p)).toEqual(labels(7).map((c) => c.label));
    expect(choicesField(p).querySelector(".m3-field-support")!.textContent).toBe("");
    expect(preview(p)!.querySelector(".wizard-notes-edit")).toBeNull();
    expect(editLink(p).getAttribute("role")).toBe("button");
    expect(editLink(p).getAttribute("aria-label")).toBe("Set Up choices");
    await openList(p);
    expect(choicesField(p).querySelector(".m3-field-support")!.textContent).toBe("Enter each Choice on a new line.");
    expect(Array.from(wizardCard(p).querySelectorAll("button")).some((b) => b.textContent === "Paste choices")).toBe(false);
    expect(wizardCard(p).textContent).not.toContain("Adds choices copied from another app");
    expect(choicesField(p).querySelector(".m3-field-counter")!.textContent).toMatch(/^7 \/ \d+ choices$/);
  });

  it("shows the placeholder when there are no choices", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", choices: [] });
    expect(preview(p)!.querySelector(".wizard-choices-lines")!.textContent).toBe("Enter your choices here");
  });

  for (const how of ["the lines", "the box around them", "Enter on the box"]) {
    it(`opens the list from ${how}: every choice in a focused textarea over one Done, with no Cancel (TWEAK299)`, async () => {
      const p = await stepThree({ pollState: "INITIALIZED", choices: labels(7) });
      if (how === "the lines") preview(p)!.querySelector<HTMLElement>(".wizard-choices-lines")!.click();
      else if (how === "the box around them") preview(p)!.click();
      else pressEnter(p, editLink(p));
      await p.settle();
      expect(preview(p)).toBeNull();
      expect(box(p)!.value).toBe(labels(7).map((c) => c.label).join("\n"));
      expect(p.document.activeElement).toBe(box(p));
      expect(Array.from(choicesField(p).querySelectorAll("button")).map((b) => b.textContent)).toEqual(["Done"]);
      expect(wizardCard(p).querySelector(".m3-field--choices .notes-editor-heading")).toBeNull();
      expect(wizardCard(p).querySelector(".m3-field--choices .notes-editor-bar")).toBeNull();
    });
  }

  it("does not open the list from the box, its lines or Enter while the box is disabled", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", choices: labels(3) });
    editLink(p).setAttribute("aria-disabled", "true");
    pressEnter(p, editLink(p));
    preview(p)!.click();
    preview(p)!.querySelector<HTMLElement>(".wizard-choices-lines")!.click();
    await p.settle();
    expect(box(p)).toBeNull();
    expect(previewLines(p)).toEqual(["Option 1", "Option 2", "Option 3"]);
  });

  it("puts the count, the help line and Done in the row at the field's foot, whose Done closes the list (TWEAK37)", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", choices: labels(2) });
    await openList(p);
    const field = wizardCard(p).querySelector<HTMLElement>(".m3-field--choices")!;
    const row = field.querySelector<HTMLElement>(":scope > .choices-done-row")!;
    expect(row).toBe(field.lastElementChild);
    const below = row.querySelector<HTMLElement>(":scope > .m3-field-below")!;
    expect(below).toBe(row.firstElementChild);
    expect(below.querySelector(".m3-field-support")!.textContent).toBe("Enter each Choice on a new line.");
    expect(below.querySelector(".m3-field-counter")!.textContent).toMatch(/ choices$/);
    expect(field.querySelector(":scope > .m3-field-below")).toBeNull();
    expect(Array.from(row.querySelectorAll("button")).map((b) => b.textContent)).toEqual(["Done"]);
    await typeChoices(p, "Red\nBlue");
    row.querySelector<HTMLElement>(".notes-editor-done")!.click();
    await p.settle();
    expect(previewLines(p)).toEqual(["Red", "Blue"]);
    expect(wizardCard(p).querySelector(".choices-done-row")).toBeNull();
  });

  it("keeps the text on Done and moves the focus to the step's button, so the list stays closed", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", choices: labels(2) });
    await openList(p);
    await typeChoices(p, "Red\nBlue\nGreen");
    barButton(p, "Done").click();
    await p.settle();
    expect(previewLines(p)).toEqual(["Red", "Blue", "Green"]);
    expect(box(p)).toBeNull();
    expect(p.document.activeElement).toBe(wizardCard(p).querySelector(".wizard-step-nav > :is(.wizard-primary, .wizard-next)"));
  });

  it("opens the list when the focus reaches the box, and closes it, with its text, when the focus leaves", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", choices: labels(2) });
    preview(p)!.focus();
    expect(p.document.activeElement).toBe(box(p));
    await typeChoices(p, "Red\nBlue");
    const button = wizardCard(p).querySelector<HTMLButtonElement>(".wizard-step-nav > :is(.wizard-primary, .wizard-next)")!;
    button.focus();
    await p.settle();
    expect(box(p)).toBeNull();
    expect(previewLines(p)).toEqual(["Red", "Blue"]);
    expect(p.document.activeElement).toBe(button);
  });

  it("keeps the list open while the focus is on Done, and when another window takes it", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", choices: labels(2) });
    await openList(p);
    box(p)!.dispatchEvent(new p.window.FocusEvent("focusout", { bubbles: true }));
    await p.settle();
    expect(box(p)).not.toBeNull();
    barButton(p, "Done").focus();
    await p.settle();
    expect(box(p)).not.toBeNull();
  });

  it("waits for a press to end before closing, and leaves the opening to the click when the box is pressed", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", choices: labels(2) });
    const mouse = (target: HTMLElement, type: string) => target.dispatchEvent(new p.window.MouseEvent(type, { bubbles: true, cancelable: true }));
    mouse(preview(p)!, "mousedown");
    preview(p)!.focus();
    expect(box(p)).toBeNull();
    mouse(preview(p)!, "mouseup");
    preview(p)!.click();
    expect(p.document.activeElement).toBe(box(p));
    const more = wizardCard(p).querySelector<HTMLButtonElement>(".setup-more")!;
    mouse(more, "mousedown");
    more.focus();
    await p.settle();
    expect(box(p)).not.toBeNull();
    mouse(more, "mouseup");
    await p.settle();
    expect(box(p)).toBeNull();
  });

  it("does not open on focus while the box is disabled", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", choices: labels(2) });
    preview(p)!.setAttribute("aria-disabled", "true");
    preview(p)!.focus();
    expect(box(p)).toBeNull();
  });

  it("shows a repeated choice's message under the preview after Done", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", choices: labels(2) });
    await openList(p);
    await typeChoices(p, "Red\nBlue\nRed");
    barButton(p, "Done").click();
    await p.settle();
    expect(box(p)).toBeNull();
    expect(choicesField(p).textContent).toContain("“Red” is already a choice.");
  });

  it("closes the unchanged list on Done without asking", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", choices: labels(2) });
    await openList(p);
    expect(barButton(p, "Cancel")).toBeUndefined();
    barButton(p, "Done").click();
    await p.settle();
    expect(p.document.querySelector('.modal[role="alertdialog"]')).toBeNull();
    expect(previewLines(p)).toEqual(["Option 1", "Option 2"]);
  });

  it("draws the preview on one line with commas and an italic placeholder, on both pages (TWEAK299)", () => {
    for (const sheet of ["src/public/manage-card-m3.css", "src/public/admin-card-m3.css"]) {
      const css = readFileSync(path.resolve(sheet), "utf8");
      expect(css, sheet).toContain(".poll-admin-card .wizard-choices-lines > div:not(:last-child)::after{ content:\", \"; }");
      expect(css, sheet).toContain("font-style:italic;");
      expect(css, sheet).toMatch(/\.wizard-choices-lines\{\s*flex:1;\s*min-width:0;\s*overflow-wrap:anywhere;\s*\}/);
      expect(css, sheet).toContain(".poll-admin-card .m3-field--choices .notes-editor-actions{ margin-left:auto; }");
    }
  });

  it("keeps the text and closes the list before Next, a settings row and Finish later", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", choices: labels(2) });
    await openList(p);
    await typeChoices(p, "Red\nBlue");
    wizardCard(p).querySelector<HTMLButtonElement>(".wizard-primary, .wizard-next")!.click();
    await p.settle(50);
    expect(stepHeading(p)).not.toBe("What are the choices?");
    settingsRow(p, 2).click();
    await p.settle(50);
    expect(shownLines(p)).toEqual(["Red", "Blue"]);

    await openList(p);
    await typeChoices(p, "Red\nBlue\nGreen");
    settingsRow(p, 1).click();
    await p.settle(150);
    expect(stepHeading(p)).toBe("What is your poll called?");

    settingsRow(p, 2).click();
    await p.settle(50);
    expect(shownLines(p)).toEqual(["Red", "Blue", "Green"]);
    await openList(p);
    await typeChoices(p, "Red\nBlue\nGreen\nGold");
    footerButton(wizardCard(p), "OK").click();
    await p.settle(150);
    expect(sent("/save").at(-1)!.body!.labels).toEqual(["Red", "Blue", "Green", "Gold"]);
  });

  it("keeps the list open, with its text, when a switch is toggled", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", choices: labels(2) });
    await openList(p);
    await typeChoices(p, "Kept text");
    orderSwitch(p)!.click();
    await p.settle();
    expect(box(p)!.value).toBe("Kept text");
  });

  it("leaves the preview enabled and lets the list change on a poll with votes", async () => {
    const p = await stepThree({ pollState: "OPEN" }, true);
    expect(editLink(p).getAttribute("aria-disabled")).toBeNull();
    await openList(p);
    expect(box(p)!.disabled).toBe(false);
  });
});

describe("U9 and U10: Voters may add choices on step 3, and the summary", () => {
  const addSwitch = (p: BrowserPage) => wizardCard(p).querySelector<HTMLInputElement>('.m3-yesno--add-choices input[value="yes"]');
  const switchIds = (p: BrowserPage) =>
    Array.from(wizardCard(p).querySelectorAll<HTMLElement>(".wizard-step-body .m3-yesno")).map((g) => g.querySelector("input")!.name.replace(/-.*/, ""));

  it("ends a private poll's step 3 with the colors, add-choices and order switches; the How step has none", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", pollVisibility: "Private Poll" });
    expect(switchIds(p)).toEqual(["colors", "addChoices", "enteredOrder"]);
    expect(checkedLine(addSwitch(p)!)).toBe("No");
    expect(Array.from(addSwitch(p)!.closest(".m3-yesno")!.querySelectorAll(".m3-radio-support")).map((s) => s.textContent))
      .toEqual(["voters can add a choice until voting ends.", "only you set the choices."]);
    addSwitch(p)!.focus();
    addSwitch(p)!.click();
    await p.settle();
    expect(p.document.activeElement).toBe(addSwitch(p));
    expect(checkedLine(addSwitch(p)!)).toBe("Yes");
    while (stepHeading(p) !== "How do people vote?") {
      wizardCard(p).querySelector<HTMLButtonElement>(".wizard-primary, .wizard-next")!.click();
      await p.settle(50);
    }
    expect(wizardCard(p).querySelector(".wizard-step-body .m3-yesno")).toBeNull();
  });

  it("ends a public poll's step 3 with the colors and order switches, without add-choices", async () => {
    const p = await stepThree({ pollState: "INITIALIZED" });
    expect(switchIds(p)).toEqual(["colors", "enteredOrder"]);
  });

  it("enables both switches on a voted private poll", async () => {
    const p = await stepThree({ pollState: "OPEN", pollVisibility: "Private Poll" }, true);
    expect(orderSwitch(p)!.disabled).toBe(false);
    expect(addSwitch(p)!.disabled).toBe(false);
  });

  it("says whether voters may add choices, and the entered order when it is on, in the Choices row, which opens step 3", async () => {
    await polls(ctx).insertOne(makePoll({
      title: "Summary poll", pollState: "OPEN", pollVisibility: "Private Poll", votersAddChoices: true, choicesInEnteredOrder: true
    }));
    const p = await open();
    await p.settle(100);
    const card = p.document.querySelector<HTMLElement>("#pollList .poll-admin-card")!;
    const row = card.querySelector<HTMLElement>('.card-readonly .setup-row[data-step="3"]')!;
    const lines = Array.from(row.querySelectorAll(".setup-row-line")).map((line) => line.textContent);
    expect(lines).toEqual(["Choice 1, Choice 2", "Voters may add choices", "Shown in the order entered"]);
    row.querySelector<HTMLElement>("button.setup-row-head")!.click();
    await p.settle(150);
    expect(stepHeading(p)).toBe("What are the choices?");
  });

  it("has no entered-order line when the setting is off", async () => {
    await polls(ctx).insertOne(makePoll({ title: "Plain summary", pollState: "OPEN", pollVisibility: "Private Poll" }));
    const p = await open();
    await p.settle(100);
    const card = p.document.querySelector<HTMLElement>("#pollList .poll-admin-card")!;
    const lines = Array.from(card.querySelectorAll('.setup-row[data-step="3"] .setup-row-line')).map((line) => line.textContent);
    expect(lines).toEqual(["Choice 1, Choice 2"]);
  });
});
