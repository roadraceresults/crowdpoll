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
// TWEAK329: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The switch's On and Off lines are now its Yes and No radios.
// TWEAK333: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Results order (No) and Natural order (Yes).
// TWEAK338: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The developer's wording on /admin (this suite's page).
// TWEAK339: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The label without its colon, the description under it.
const OFF = "Results order";
const ON = "Order entered above"; // TWEAK30: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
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
    scripts: ["m3-ripple.js", "app.js", "notesEditor.js", "discardDialog.js", "adminCard.js", "adminList.js"],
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
  Array.from(card.querySelectorAll<HTMLButtonElement>(".wizard-footer button")).find((b) => b.textContent === text)!;

/** Seeds one poll, opens the page (its only row opens by itself) and the wizard on step 3. */
async function stepThree(overrides: Partial<Poll>, voted = false): Promise<BrowserPage> {
  const poll = makePoll({ title: "Field poll", ...overrides });
  await polls(ctx).insertOne(poll);
  if (voted) await voteHistory(ctx).insertOne({ pid: poll._id, emailAddress: "v@example.com", userName: "v", choiceIds: ["c1"], votedAt: new Date() });
  const p = await open();
  await p.settle(100);
  const card = p.document.querySelector<HTMLElement>("#pollList .admin-result-panel > .poll-admin-card")!;
  card.querySelector<HTMLElement>(".card-readonly .wizard-summary-link")!.click();
  await p.settle(150);
  const heading = () => wizardCard(p).querySelector(".wizard-panel-heading")!.textContent;
  wizardCard(p).querySelectorAll<HTMLElement>(".wizard-step")[2]!.querySelector<HTMLButtonElement>("button")!.click();
  await p.settle(50);
  while (heading() !== "Step 3 · Choices") {
    wizardCard(p).querySelector<HTMLButtonElement>(".wizard-next")!.click();
    await p.settle(50);
  }
  return p;
}

// TWEAK329: the display order is a Yes / No radio pair; its "Yes" radio stands for the old switch being on.
const orderSwitch = (p: BrowserPage) => {
  const group = wizardCard(p).querySelector<HTMLElement>(".m3-yesno--entered-order");
  if (!group) return null;
  expect(group.querySelector(".m3-yesno-label")!.textContent).toBe("What order are the Choices displayed on the Poll Card?"); // TWEAK333, TWEAK340
  return group.querySelector<HTMLInputElement>('input[value="yes"]');
};
/** The line of the checked radio in the input's Yes / No group. */
const checkedLine = (input: HTMLInputElement) =>
  input.closest(".m3-yesno")!.querySelector("input:checked")!.closest(".m3-radio-item")!.querySelector(".m3-radio-label")!.textContent;

describe("U8: the display-order switch", () => {
  it("follows the Choices field, off for a poll set to the ranking, described by its Off line", async () => {
    const p = await stepThree({ pollState: "INITIALIZED" });
    const input = orderSwitch(p)!;
    expect(input).not.toBeNull();
    expect(input.type).toBe("radio"); // TWEAK329
    expect(input.checked).toBe(false);
    const row = input.closest(".m3-yesno")!;
    expect(row.previousElementSibling!.classList.contains("m3-field--choices")).toBe(true); // TWEAK300: no Paste choices
    expect(checkedLine(input)).toBe(OFF);
    // TWEAK333: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Results order is listed first.
    expect(Array.from(row.querySelectorAll(".m3-radio-label")).map((l) => l.textContent)).toEqual([OFF, ON]);
    expect(Array.from(row.querySelectorAll(".m3-radio-support")).map((l) => l.textContent)).toEqual([OFF_SUPPORT, ON_SUPPORT]); // TWEAK339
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

    footerButton(wizardCard(p), "Save").click();
    await p.settle(150);
    expect(sent("/save").at(-1)!.body!.choicesInEnteredOrder).toBe(true);
  });
});

const labels = (count: number) => Array.from({ length: count }, (_, i) => ({ id: `c${i + 1}`, label: `Option ${i + 1}`, position: i }));
const preview = (p: BrowserPage) => wizardCard(p).querySelector<HTMLElement>(".wizard-choices-preview");
// TWEAK210: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The preview box itself opens the list.
const editLink = (p: BrowserPage) => preview(p)!;
const pressEnter = (p: BrowserPage, target: HTMLElement) =>
  target.dispatchEvent(new p.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
const box = (p: BrowserPage) => wizardCard(p).querySelector<HTMLTextAreaElement>('textarea[aria-label="Choices"]');
const previewLines = (p: BrowserPage) =>
  Array.from(preview(p)!.querySelectorAll(".wizard-choices-lines > div")).map((d) => d.textContent);
const barButton = (p: BrowserPage, text: string) =>
  Array.from(wizardCard(p).querySelectorAll<HTMLButtonElement>(".notes-editor-bar button")).find((b) => b.textContent === text)!;
const snackbar = (p: BrowserPage) => p.document.querySelector(".m3-snackbar")?.textContent ?? "";
const choicesField = (p: BrowserPage) => wizardCard(p).querySelector<HTMLElement>(".m3-field--choices")!;
const circle = (p: BrowserPage, i: number) =>
  wizardCard(p).querySelectorAll<HTMLElement>(".wizard-step")[i]!.querySelector<HTMLButtonElement>("button")!;
const stepHeading = (p: BrowserPage) => wizardCard(p).querySelector(".wizard-panel-heading")!.textContent;

async function openList(p: BrowserPage) {
  editLink(p).click();
  await p.settle();
}

async function typeChoices(p: BrowserPage, text: string) {
  box(p)!.value = text;
  box(p)!.dispatchEvent(new p.window.Event("input", { bubbles: true }));
  await p.settle();
}

describe("U13: the Choices field", () => {
  // TWEAK299: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  it("opens as a one-line preview of every choice, the preview being the button, with no ... edit and no textarea, and the line-per-choice help under it", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", choices: labels(7) });
    expect(box(p)).toBeNull();
    expect(previewLines(p)).toEqual(labels(7).map((c) => c.label));
    // TWEAK32: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The help line shows only once the editor is open.
    expect(choicesField(p).querySelector(".m3-field-support")!.textContent).toBe("");
    // TWEAK88: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The preview is read before the list opens and takes its place.
    expect(preview(p)!.querySelector(".wizard-notes-edit")).toBeNull();
    expect(editLink(p).getAttribute("role")).toBe("button");
    expect(editLink(p).getAttribute("aria-label")).toBe("Edit choices");
    await openList(p);
    expect(choicesField(p).querySelector(".m3-field-support")!.textContent).toBe("Enter each Choice on a new line."); // TWEAK16
    expect(Array.from(wizardCard(p).querySelectorAll("button")).some((b) => b.textContent === "Paste choices")).toBe(false); // TWEAK300
    expect(wizardCard(p).textContent).not.toContain("Adds choices copied from another app");
    expect(choicesField(p).querySelector(".m3-field-counter")!.textContent).toMatch(/^7 \/ \d+ choices$/);
  });

  it("shows the placeholder when there are no choices", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", choices: [] });
    expect(preview(p)!.querySelector(".wizard-choices-lines")!.textContent).toBe("Enter your choices here");
  });

  for (const how of ["the lines", "the box around them", "Enter on the box"]) {
    it(`opens the list from ${how}: every choice in a focused textarea under Done, with no Cancel (TWEAK299)`, async () => {
      const p = await stepThree({ pollState: "INITIALIZED", choices: labels(7) });
      if (how === "the lines") preview(p)!.querySelector<HTMLElement>(".wizard-choices-lines")!.click();
      else if (how === "the box around them") preview(p)!.click();
      else pressEnter(p, editLink(p));
      await p.settle();
      expect(preview(p)).toBeNull();
      expect(box(p)!.value).toBe(labels(7).map((c) => c.label).join("\n"));
      expect(p.document.activeElement).toBe(box(p));
      expect(Array.from(wizardCard(p).querySelectorAll(".notes-editor-bar button")).map((b) => b.textContent)).toEqual(["Done"]);
      expect(wizardCard(p).querySelector(".m3-field--choices .notes-editor-heading")).toBeNull(); // TWEAK308
      expect(wizardCard(p).querySelector(".m3-field--choices .notes-editor-bar")!.textContent).toBe("Done");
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

  // TWEAK41: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
  it("puts a second Done row under the help line, which closes the list as the top Done does", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", choices: labels(2) });
    await openList(p);
    const field = wizardCard(p).querySelector<HTMLElement>(".m3-field--choices")!;
    const row = field.querySelector<HTMLElement>(":scope > .choices-done-row")!;
    expect(row.previousElementSibling!.classList.contains("m3-field-below")).toBe(true);
    expect(row.previousElementSibling!.querySelector(".m3-field-support")!.textContent).toBe("Enter each Choice on a new line.");
    expect(Array.from(row.querySelectorAll("button")).map((b) => b.textContent)).toEqual(["Done"]);
    await typeChoices(p, "Red\nBlue");
    row.querySelector<HTMLElement>(".notes-editor-done")!.click();
    await p.settle();
    expect(previewLines(p)).toEqual(["Red", "Blue"]);
    expect(wizardCard(p).querySelector(".choices-done-row")).toBeNull();
  });

  it("keeps the text on Done and returns focus to the preview", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", choices: labels(2) });
    await openList(p);
    await typeChoices(p, "Red\nBlue\nGreen");
    barButton(p, "Done").click();
    await p.settle();
    expect(previewLines(p)).toEqual(["Red", "Blue", "Green"]);
    expect(p.document.activeElement).toBe(editLink(p));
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

  // TWEAK299: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The list's bar has Done only.
  it("closes the unchanged list on Done without asking", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", choices: labels(2) });
    await openList(p);
    expect(barButton(p, "Cancel")).toBeUndefined();
    barButton(p, "Done").click();
    await p.settle();
    expect(p.document.querySelector('.modal[role="alertdialog"]')).toBeNull();
    expect(previewLines(p)).toEqual(["Option 1", "Option 2"]);
  });

  // TWEAK88: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. No line above the preview (removed in tweaks 01–19).
  it("draws the preview on one line with commas and an italic placeholder, on both pages (TWEAK299)", () => {
    for (const sheet of ["src/public/manage-card-m3.css", "src/public/admin-card-m3.css"]) {
      const css = readFileSync(path.resolve(sheet), "utf8");
      expect(css, sheet).toContain(".poll-admin-card .wizard-choices-lines > div:not(:last-child)::after{ content:\", \"; }");
      expect(css, sheet).toContain("font-style:italic;");
      expect(css, sheet).toMatch(/\.wizard-choices-lines\{\s*flex:1;\s*min-width:0;\s*overflow-wrap:anywhere;\s*\}/); // TWEAK300: wraps, no ellipsis
      expect(css, sheet).toContain(".poll-admin-card .m3-field--choices .notes-editor-actions{ margin-left:auto; }"); // TWEAK308
    }
  });

  it("keeps the text and closes the list before Next, a step circle and Save", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", choices: labels(2) });
    await openList(p);
    await typeChoices(p, "Red\nBlue");
    wizardCard(p).querySelector<HTMLButtonElement>(".wizard-next")!.click();
    await p.settle(50);
    expect(stepHeading(p)).not.toBe("Step 3 · Choices");
    circle(p, 2).click();
    await p.settle(50);
    expect(previewLines(p)).toEqual(["Red", "Blue"]);

    await openList(p);
    await typeChoices(p, "Red\nBlue\nGreen");
    circle(p, 1).click();
    await p.settle(50);
    expect(stepHeading(p)).toBe("Step 2 · Title and Notes");

    circle(p, 2).click();
    await p.settle(50);
    expect(previewLines(p)).toEqual(["Red", "Blue", "Green"]);
    await openList(p);
    await typeChoices(p, "Red\nBlue\nGreen\nGold");
    footerButton(wizardCard(p), "Save").click();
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
  // TWEAK329: Yes / No radio pairs, named by their radios' name.
  const addSwitch = (p: BrowserPage) => wizardCard(p).querySelector<HTMLInputElement>('.m3-yesno--add-choices input[value="yes"]');
  const switchIds = (p: BrowserPage) =>
    Array.from(wizardCard(p).querySelectorAll<HTMLElement>(".wizard-step-body .m3-yesno")).map((g) => g.querySelector("input")!.name.replace(/-.*/, ""));

  it("ends a private poll's step 3 with the order switch then the add-choices switch; step 5 has none", async () => {
    const p = await stepThree({ pollState: "INITIALIZED", pollVisibility: "Private Poll" });
    expect(switchIds(p)).toEqual(["enteredOrder", "addChoices"]);
    expect(checkedLine(addSwitch(p)!)).toBe("No"); // TWEAK343: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
    expect(Array.from(addSwitch(p)!.closest(".m3-yesno")!.querySelectorAll(".m3-radio-support")).map((s) => s.textContent))
      .toEqual(["voters can add a choice until voting ends.", "only you set the choices."]);
    addSwitch(p)!.focus();
    addSwitch(p)!.click();
    await p.settle();
    expect(p.document.activeElement).toBe(addSwitch(p));
    expect(checkedLine(addSwitch(p)!)).toBe("Yes"); // TWEAK343
    while (stepHeading(p) !== "Step 5 · How to vote") {
      wizardCard(p).querySelector<HTMLButtonElement>(".wizard-next")!.click();
      await p.settle(50);
    }
    expect(wizardCard(p).querySelector(".wizard-step-body .m3-yesno")).toBeNull();
  });

  it("ends a public poll's step 3 with the order switch alone", async () => {
    const p = await stepThree({ pollState: "INITIALIZED" });
    expect(switchIds(p)).toEqual(["enteredOrder"]);
  });

  it("enables both switches on a voted private poll", async () => {
    const p = await stepThree({ pollState: "OPEN", pollVisibility: "Private Poll" }, true);
    expect(orderSwitch(p)!.disabled).toBe(false);
    expect(addSwitch(p)!.disabled).toBe(false);
  });

  it("says whether voters may add choices, and the entered order when it is on, with parts going to step 3", async () => {
    await polls(ctx).insertOne(makePoll({
      title: "Summary poll", pollState: "OPEN", pollVisibility: "Private Poll", votersAddChoices: true, choicesInEnteredOrder: true
    }));
    const p = await open();
    await p.settle(100);
    const card = p.document.querySelector<HTMLElement>("#pollList .poll-admin-card")!;
    const add = card.querySelector(".card-readonly .wizard-summary-add-choices")!;
    expect(add.textContent).toBe("Voters may add choices."); // TWEAK298
    expect(add.previousElementSibling!.classList.contains("wizard-summary-choices")).toBe(true);
    const order = card.querySelector(".card-readonly .wizard-summary-entered-order")!;
    expect(order.textContent).toBe("Choices are shown in the order entered.");
    expect(order.previousElementSibling).toBe(add);
    order.querySelector<HTMLElement>(".wizard-summary-link")!.click();
    await p.settle(150);
    expect(stepHeading(p)).toBe("Step 3 · Choices");
  });

  it("has no entered-order line when the setting is off", async () => {
    await polls(ctx).insertOne(makePoll({ title: "Plain summary", pollState: "OPEN", pollVisibility: "Private Poll" }));
    const p = await open();
    await p.settle(100);
    const card = p.document.querySelector<HTMLElement>("#pollList .poll-admin-card")!;
    expect(card.querySelector(".wizard-summary-add-choices")).toBeNull(); // TWEAK298: nothing said when voters may not add choices
    expect(card.querySelector(".wizard-summary-entered-order")).toBeNull();
  });
});
