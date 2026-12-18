/**
 * The set-up checklist shared by the administrator's and the creator's poll pages: how a step's status is derived, which
 * steps may be opened, and how the wizard draws and moves through its five rows.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { JSDOM } from "jsdom";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll, polls } from "./helpers/poll-fixtures.js";
import { openPage, type BrowserPage } from "./helpers/browser.js";

interface Checklist {
  STATUS_WORDS: Record<string, string>;
  statusOf(step: { seen: boolean; usable: boolean; valid: boolean }): string;
  reachable(n: number, seen: number[], everLive: boolean): boolean;
  firstNotDone(statuses: string[]): number;
}

function loadChecklist(): Checklist {
  const { window } = new JSDOM("", { runScripts: "outside-only" });
  window.eval(readFileSync(path.resolve("src/public/setupChecklist.js"), "utf8"));
  return (window as unknown as { SetupChecklist: Checklist }).SetupChecklist;
}

/** The shared script for the groups below that call what the Checklist type does not list: its drawing functions. */
const checklist = loadChecklist() as unknown as Record<string, any>;

describe("status", () => {
  const checklist = loadChecklist();

  it("derives a step's status from whether it was seen and what it holds", () => {
    expect(checklist.statusOf({ seen: false, usable: false, valid: false })).toBe("needs-input");
    expect(checklist.statusOf({ seen: false, usable: true, valid: true })).toBe("default");
    expect(checklist.statusOf({ seen: true, usable: true, valid: true })).toBe("done");
    expect(checklist.statusOf({ seen: true, usable: false, valid: false })).toBe("problem");
    expect(checklist.statusOf({ seen: true, usable: true, valid: false })).toBe("problem");
  });

  it("never calls an unseen step done, however complete its values", () => {
    expect(checklist.statusOf({ seen: false, usable: true, valid: true })).not.toBe("done");
  });

  it("names each status in words", () => {
    expect(checklist.STATUS_WORDS).toEqual({ "needs-input": "Needs input", default: "Default", problem: "Fix" });
  });

  it("lets a first set-up reach every step, in any order", () => {
    for (let n = 1; n <= 5; n++) expect(checklist.reachable(n, [], false)).toBe(true);
    expect(checklist.reachable(5, [1, 2, 4], false)).toBe(true);
  });

  it("lets every step of a poll that has gone live be reached", () => {
    for (let n = 1; n <= 5; n++) expect(checklist.reachable(n, [], true)).toBe(true);
  });

  it("finds the first step that is not done", () => {
    expect(checklist.firstNotDone(["done", "done", "default", "needs-input", "done", "done"])).toBe(3);
    expect(checklist.firstNotDone(["problem", "done", "done", "done", "done", "done"])).toBe(1);
    expect(checklist.firstNotDone(["done", "done", "done", "done", "done", "done"])).toBe(0);
  });
});

/** The wizard in a page: once as the administrator's page, once as any other creator's. */
const ADMIN = "setup-checklist-admin@example.com";
const PAGES = [
  { who: "an administrator", html: "admin.html", url: "http://localhost/admin", card: "adminCard.js", list: "adminList.js" },
  { who: "a creator", html: "manage.html", url: "http://localhost/manage", card: "manageCard.js", list: "manageList.js" }
] as const;

interface Sent {
  method: string;
  url: string;
  body: Record<string, unknown> | null;
}

for (const pageKind of PAGES) {
  describe(`the wizard, for ${pageKind.who}`, () => {
    let ctx: TestContext;
    let cookie = "";
    let userId = "";
    let page: BrowserPage | null = null;
    let sent: Sent[] = [];
    /** Answers a matching request instead of the server, once set. */
    let intercept: ((request: Sent) => { status: number; body: unknown } | null) | null = null;

    beforeAll(async () => {
      ctx = await startTestContext({ ENV_ADMINS: ADMIN, ENV_POLL_ADMIN_PAGE_REFRESH_INTERVAL: "60000" });
      const session = await forgeSession(ctx, pageKind.who === "an administrator" ? ADMIN : "setup-checklist-creator@example.com");
      cookie = session.cookie;
      userId = session.userId;
    });
    afterAll(async () => {
      page?.close();
      await ctx.stop();
    });
    beforeEach(async () => {
      page?.close();
      page = null;
      sent = [];
      intercept = null;
      await polls(ctx).deleteMany({});
    });

    async function open(): Promise<BrowserPage> {
      const p = await openPage(ctx, pageKind.html, {
        cookie,
        url: pageKind.url,
        scripts: ["m3-ripple.js", "app.js", "notesEditor.js", "discardDialog.js", "setupChecklist.js", pageKind.card, pageKind.list]
      });
      p.window.HTMLElement.prototype.scrollIntoView = () => {};
      const real = p.window.fetch;
      p.window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        const request = { method: (init?.method ?? "GET").toUpperCase(), url, body: typeof init?.body === "string" ? JSON.parse(init.body) : null };
        sent.push(request);
        const answer = intercept ? intercept(request) : null;
        if (answer) {
          return { ok: answer.status >= 200 && answer.status < 300, status: answer.status, headers: { get: () => null }, json: async () => answer.body, text: async () => JSON.stringify(answer.body) } as unknown as Response;
        }
        return real(input, init);
      }) as typeof fetch;
      page = p;
      return p;
    }

    async function seedOwn(overrides: Parameters<typeof makePoll>[0]) {
      const poll = makePoll(overrides);
      await polls(ctx).insertOne(poll);
      await ctx.db.updateTable("polls").set({ created_by_id: userId }).where("id", "=", poll._id).execute();
      return poll;
    }

    const wizard = (p: BrowserPage) => p.document.querySelector<HTMLElement>(".poll-admin-card")!;
    const rows = (p: BrowserPage) => Array.from(wizard(p).querySelectorAll<HTMLElement>("ol.setup-list > li.setup-row"));
    const head = (row: HTMLElement) => row.querySelector<HTMLElement>(".setup-row-head")!;
    const statuses = (p: BrowserPage) => rows(p).map((row) => row.dataset.status);
    const openRows = (p: BrowserPage) => rows(p).filter((row) => head(row).getAttribute("aria-expanded") === "true");
    const footer = (p: BrowserPage) => wizard(p).querySelector<HTMLElement>(".wizard-footer")!;
    const primary = (p: BrowserPage) => wizard(p).querySelector<HTMLButtonElement>(".wizard-primary")!;
    const goLiveRow = (p: BrowserPage) => wizard(p).querySelector<HTMLButtonElement>(".setup-final > button.setup-go-live")!;
    /** The wizard's buttons in reading order: the open step's own, at its foot, then the footer's. */
    const footerButtons = (p: BrowserPage) =>
      Array.from(wizard(p).querySelectorAll<HTMLButtonElement>(".wizard-footer button, .wizard-step-nav button")).map((b) => b.textContent);
    const saves = () => sent.filter((s) => s.method === "POST" && s.url.endsWith("/save"));
    const creates = () => sent.filter((s) => s.method === "POST" && s.url.endsWith("/api/admin/polls"));

    function type(p: BrowserPage, field: HTMLInputElement | HTMLTextAreaElement, value: string) {
      field.value = value;
      field.dispatchEvent(new p.window.Event("input", { bubbles: true }));
    }
    const titleField = (p: BrowserPage) => wizard(p).querySelector<HTMLInputElement>('[id^="pollTitle-"]')!;
    function choicesBox(p: BrowserPage): HTMLTextAreaElement {
      const box = () => wizard(p).querySelector<HTMLTextAreaElement>('textarea[aria-label="Choices"]');
      if (!box()) wizard(p).querySelector<HTMLElement>(".wizard-choices-preview")?.click();
      return box()!;
    }
    async function press(p: BrowserPage) {
      // The last step has no step button (TWEAK29): OK finishes it.
      (primary(p) ?? wizard(p).querySelector<HTMLButtonElement>(".wizard-finish-later")!).click();
      await p.settle(150);
    }
    async function newPoll(p: BrowserPage) {
      await p.click("#createPollBtn");
      await p.settle(200);
    }
    /** Steps 1 to 3 of a new poll, with a title and two choices. */
    async function passFirstThree(p: BrowserPage) {
      await press(p);
      type(p, titleField(p), "Bake sale");
      await press(p);
      const box = choicesBox(p);
      type(p, box, "Cakes\nCookies");
      box.dispatchEvent(new p.window.Event("blur"));
      box.dispatchEvent(new p.window.FocusEvent("focusout", { bubbles: true }));
      await p.settle(50);
      await press(p);
    }
    const howMany = (p: BrowserPage, value: "one" | "multi") =>
      wizard(p).querySelector<HTMLInputElement>(`input[name^="howmany-"][value="${value}"]`)!;
    /** An unpublished poll whose five steps were all passed. */
    const finished = (overrides: Parameters<typeof makePoll>[0] = {}) =>
      seedOwn({ pollState: "INITIALIZED", title: "All set", setupStepsSeen: [1, 2, 3, 4, 5],
        choices: [{ id: "c1", label: "Cakes", position: 0 }, { id: "c2", label: "Cookies", position: 1 }], ...overrides });
    /** Opens the wizard of the listed poll with every row closed: its last row, then Finish set-up. */
    async function openClosed(p: BrowserPage) {
      const row = p.document.querySelector<HTMLButtonElement>("#pollList .admin-result-row")!;
      if (row.getAttribute("aria-expanded") !== "true") row.click();
      await p.settle(50);
      // The last step's row: the Go Live row after it is a button too.
      const heads = p.document.querySelectorAll<HTMLButtonElement>(".poll-admin-card .setup-row[data-step] > button.setup-row-head");
      heads[heads.length - 1]!.click();
      await p.settle(200);
      await press(p);
    }
    async function continueSetup(p: BrowserPage) {
      const row = p.document.querySelector<HTMLButtonElement>("#pollList .admin-result-row")!;
      if (row.getAttribute("aria-expanded") !== "true") row.click();
      await p.settle(50);
      p.document.querySelector<HTMLButtonElement>(".poll-admin-card button.setup-row-head")!.click();
      await p.settle(200);
    }

    describe("wizard", () => {
      it("shows five rows in order, and neither the summary nor the step circles", async () => {
        const p = await open();
        await newPoll(p);
        expect(rows(p).map((row) => row.querySelector(".setup-row-name")!.textContent)).toEqual(["Who", "Title", "Choices", "How", "When"]);
        expect(wizard(p).querySelector(".wizard-summary")).toBeNull();
        expect(wizard(p).querySelector(".wizard-steps")).toBeNull();
      });

      it("gives each row's head its name, its value lines and one status tag", async () => {
        const p = await open();
        await newPoll(p);
        for (const row of rows(p)) {
          expect(head(row).querySelectorAll(".setup-row-name").length).toBe(1);
          expect(head(row).querySelectorAll(".setup-row-value .setup-row-line").length).toBeGreaterThan(0);
          // The open row is on its default too, but its step has been visited.
          expect(head(row).querySelectorAll("strong.setup-tag").length).toBe(row.classList.contains("is-open") ? 0 : 1);
          expect(head(row).firstElementChild!.getAttribute("class")).toBe("setup-row-icon");
          expect((head(row).firstElementChild as HTMLElement).dataset.status).toBe(row.dataset.status);
          expect(["needs-input", "default", "done", "problem"]).toContain(row.dataset.status);
        }
        expect(rows(p)[3]!.querySelector(".setup-row-value")!.textContent).toContain("Choices per voter not chosen yet");
      });

      it("opens a new poll on its first row, the only open one, holding the step's question and controls", async () => {
        const p = await open();
        await newPoll(p);
        expect(openRows(p)).toEqual([rows(p)[0]]);
        const body = rows(p)[0]!.querySelector(".setup-row-body")!;
        expect(body.querySelector(".wizard-panel-heading")!.textContent).toBe("Who can vote?");
        expect(body.querySelectorAll('input[type="radio"]').length).toBeGreaterThan(0);
        expect(wizard(p).querySelectorAll(".setup-row-body").length).toBe(1);
      });

      it("starts a new poll with Title, Choices and How needing input, the rest on their defaults, and nothing Done", async () => {
        const p = await open();
        await newPoll(p);
        expect(statuses(p)).toEqual(["default", "needs-input", "needs-input", "needs-input", "default"]);
        expect(rows(p).map((row) => row.querySelector(".setup-tag")?.textContent ?? null)).toEqual([null, "Needs input", "Needs input", "Needs input", "Default"]);
      });

      it("takes a row's Default tag away once its step has been opened, and keeps its box until it is Done", async () => {
        const p = await open();
        await newPoll(p);
        const tag = (n: number) => rows(p)[n - 1]!.querySelector(".setup-tag")?.textContent ?? null;
        expect(tag(5)).toBe("Default");
        head(rows(p)[4]!).click();
        await p.settle(50);
        expect(tag(5)).toBeNull();
        expect(tag(4)).toBe("Needs input");
        head(rows(p)[1]!).click();
        await p.settle(50);
        expect(tag(5)).toBeNull();
        expect(statuses(p)[4]).toBe("default");
        expect(tag(2)).toBe("Needs input");
        type(p, titleField(p), "A title");
        await p.settle(50);
        expect(tag(2)).toBeNull();
        expect(statuses(p)[1]).toBe("default");
      });

      it("opens any row when tapped, a later one before the rows above it were passed, and a passed one again", async () => {
        const p = await open();
        await newPoll(p);
        for (const row of rows(p)) expect(head(row).hasAttribute("aria-disabled")).toBe(false);
        head(rows(p)[3]!).click();
        await p.settle(50);
        expect(openRows(p)).toEqual([rows(p)[3]]);
        // Opening a row from another passes neither: the first row is still not Done.
        expect(statuses(p)[0]).toBe("default");
        head(rows(p)[0]!).click();
        await p.settle(50);
        expect(openRows(p)).toEqual([rows(p)[0]]);

        await press(p);
        expect(statuses(p)[0]).toBe("done");
        expect(openRows(p)).toEqual([rows(p)[1]]);
        head(rows(p)[0]!).click();
        await p.settle(50);
        expect(openRows(p)).toEqual([rows(p)[0]]);
      });

      it("reads a draft from before set-up progress was kept as not yet passed: a filled-in Title is Default", async () => {
        await seedOwn({ pollState: "INITIALIZED", title: "Older draft", setupStepsSeen: [] });
        const p = await open();
        await continueSetup(p);
        expect(statuses(p)[1]).toBe("default");
        expect(statuses(p)).not.toContain("done");
        expect(openRows(p)).toEqual([rows(p)[0]]);
      });

      it("turns a Done row into a Problem, saying what to fix, when its value stops being valid", async () => {
        await finished();
        const p = await open();
        await continueSetup(p);
        expect(statuses(p)).toEqual(["done", "done", "done", "done", "done"]);
        head(rows(p)[1]!).click();
        await p.settle(50);
        type(p, titleField(p), "");
        await p.settle(50);
        expect(statuses(p)[1]).toBe("problem");
        expect(rows(p)[1]!.querySelector(".setup-tag")!.textContent).toBe("Fix");
        expect(rows(p)[1]!.querySelector(".setup-row-problem")!.textContent).toBe("Give your poll a title.");
        expect(footerButtons(p)).not.toContain("Go Live");
      });

      it("withdraws Go Live, and leads to the row instead, when a passed step is no longer valid", async () => {
        const start = new Date(Date.now() + 3 * 86_400_000);
        const end = new Date(Date.now() + 2 * 86_400_000);
        await finished({ startAt: start, endAt: end });
        const p = await open();
        const row = p.document.querySelector<HTMLButtonElement>("#pollList .admin-result-row")!;
        if (row.getAttribute("aria-expanded") !== "true") row.click();
        await p.settle(50);
        const card = p.document.querySelector<HTMLElement>(".poll-admin-card")!;
        expect(card.querySelector(".setup-go-live")).toBeNull();
        (card.querySelector(".card-continue-setup") as HTMLButtonElement).click();
        await p.settle(200);
        expect(statuses(p)[4]).toBe("problem");
        expect(openRows(p)).toEqual([rows(p)[4]]);
      });
    });

    describe("footer", () => {
      it("leaves Prev and the step button to the foot of the open step, and nothing above the step navigates", async () => {
        const p = await open();
        await newPoll(p);
        await press(p);
        expect(footerButtons(p)).toEqual(["Previous", "Next Step: Choices", "Cancel", "OK"]);
        for (const button of wizard(p).querySelectorAll(".wizard-prev, .wizard-next, .wizard-primary")) {
          expect(button.closest(".wizard-footer")).toBeNull();
          expect(button.closest(".setup-row.is-open .wizard-panel > .wizard-step-nav")).not.toBeNull();
        }
        expect(wizard(p).querySelector(".wizard-panel-top")).toBeNull();
        expect(Array.from(footer(p).querySelectorAll("button")).map((b) => b.textContent)).toEqual(["Cancel", "OK"]);
        expect(footer(p).parentElement).toBe(openRows(p)[0]);
        expect(wizard(p).querySelector(".wizard-panel")!.lastElementChild!.className).toBe("wizard-step-nav");
      });

      it("names the next step on steps 1 to 5, as the wizard's only prominent button", async () => {
        const p = await open();
        await newPoll(p);
        const labels: string[] = [];
        const record = () => {
          labels.push(primary(p).textContent!);
          // A step button names its step in its tooltip too; Finish set-up has none of its own.
          if (primary(p).textContent!.startsWith("Next Step: ")) expect(primary(p).title).toBe(primary(p).textContent);
          // Only a step button is drawn as an arrow.
          expect(primary(p).classList.contains("wizard-next-step")).toBe(primary(p).textContent!.startsWith("Next Step: "));
          expect(wizard(p).querySelectorAll(".btn-header-primary").length).toBe(1);
        };
        record();
        await press(p);
        record();
        type(p, titleField(p), "Bake sale");
        await press(p);
        record();
        type(p, choicesBox(p), "Cakes\nCookies");
        await press(p);
        record();
        await press(p);
        expect(primary(p)).toBeNull();
        expect(labels).toEqual(["Next Step: Title", "Next Step: Choices", "Next Step: How", "Next Step: When"]);
      });

      it("saves the draft on each press, keeping the wizard open on the next row", async () => {
        const p = await open();
        await newPoll(p);
        await press(p);
        expect(saves()).toHaveLength(1);
        expect(saves()[0]!.body).toMatchObject({ keepSession: true, stepsSeen: [1] });
        expect(openRows(p)).toEqual([rows(p)[1]]);
        type(p, titleField(p), "Bake sale");
        await press(p);
        expect(saves()).toHaveLength(2);
        expect(saves()[1]!.body).toMatchObject({ keepSession: true, stepsSeen: [1, 2], title: "Bake sale" });
        expect(statuses(p).slice(0, 2)).toEqual(["done", "done"]);
        const stored = (await polls(ctx).findOne({ _id: wizard(p).dataset.pid! }))!;
        expect(stored.title).toBe("Bake sale");
        expect(stored.setupStepsSeen).toEqual([1, 2]);
        expect(stored.pollState).toBe("EDITING");
      });

      it("keeps the row open and the answers when the save fails, and says the step was not saved", async () => {
        const p = await open();
        await newPoll(p);
        await press(p);
        type(p, titleField(p), "Bake sale");
        intercept = (request) => (request.url.endsWith("/save") ? { status: 500, body: { error: "Something went wrong." } } : null);
        await press(p);
        expect(openRows(p)).toEqual([rows(p)[1]]);
        expect(titleField(p).value).toBe("Bake sale");
        expect(statuses(p)[1]).not.toBe("done");
        const notice = footer(p).querySelector(".wizard-footer-notice") as HTMLElement;
        expect(notice.hidden).toBe(false);
        expect(notice.textContent).toBe("This step was not saved. Something went wrong.");
        intercept = null;
        await press(p);
        expect(openRows(p)).toEqual([rows(p)[2]]);
        expect((footer(p).querySelector(".wizard-footer-notice") as HTMLElement).hidden).toBe(true);
      });

      it("moves the focus from Next Step: Choices into the Choices box, which opens, and leaves it closed after Done", async () => {
        const p = await open();
        await newPoll(p);
        await press(p);
        type(p, titleField(p), "Bake sale");
        primary(p).focus();
        await press(p);
        const box = wizard(p).querySelector<HTMLTextAreaElement>('textarea[aria-label="Choices"]');
        expect(openRows(p)).toEqual([rows(p)[2]]);
        expect(box).not.toBeNull();
        expect(p.document.activeElement).toBe(box);
        const done = wizard(p).querySelector<HTMLButtonElement>(".notes-editor-done")!;
        done.focus();
        done.click();
        await p.settle(50);
        expect(wizard(p).querySelector('textarea[aria-label="Choices"]')).toBeNull();
        expect(p.document.activeElement).toBe(primary(p));
      });

      it("has no default for how many choices a voter may select, and is not Done until one is chosen", async () => {
        const p = await open();
        await newPoll(p);
        await passFirstThree(p);
        expect([howMany(p, "one").checked, howMany(p, "multi").checked]).toEqual([false, false]);
        await press(p);
        expect(saves().at(-1)!.body).not.toHaveProperty("choiceMode");
        expect(statuses(p)[3]).toBe("problem");
        expect(rows(p)[3]!.querySelector(".setup-row-problem")!.textContent).toBe("Choose how many choices a voter may select.");
        head(rows(p)[3]!).click();
        await p.settle(150);
        howMany(p, "multi").click();
        await p.settle(50);
        expect(howMany(p, "multi").checked).toBe(true);
        await press(p);
        expect(saves().at(-1)!.body).toMatchObject({ choiceMode: "Multiple-Choice Poll" });
        expect(statuses(p)[3]).toBe("done");
      });

      it("closes every row with OK on the last step, and only then offers Go Live", async () => {
        const p = await open();
        await newPoll(p);
        await passFirstThree(p);
        howMany(p, "one").click();
        await press(p);
        expect(primary(p)).toBeNull();
        expect(footerButtons(p)).toEqual(["Previous", "Cancel", "OK"]);
        await press(p);
        await p.settle(200);
        expect(openRows(p)).toEqual([]);
        expect(wizard(p).querySelector(".setup-row-body")).toBeNull();
        expect(statuses(p)).toEqual(["done", "done", "done", "done", "done"]);
        expect(wizard(p).querySelector(".wizard-primary")).toBeNull();
        expect(footerButtons(p)).toEqual([]);
        expect(goLiveRow(p).querySelector(".setup-row-line")!.textContent).toBe('Final step: Click "Go Live"');
        expect(saves().at(-1)!.body).toMatchObject({ stepsSeen: [1, 2, 3, 4, 5] });
        expect(saves().at(-1)!.body!.keepSession).toBeUndefined();
      });

      it("goes live from the finished list", async () => {
        await finished();
        const p = await open();
        await openClosed(p);
        const pid = wizard(p).dataset.pid!;
        expect(wizard(p).querySelector(".wizard-primary")).toBeNull();
        goLiveRow(p).click();
        await p.settle(400);
        expect(p.document.querySelector(".poll-admin-card--new")).toBeNull();
        expect((await polls(ctx).findOne({ _id: pid }))!.pollState).not.toBe("INITIALIZED");
      });

      it("leads to a Problem row instead of going live", async () => {
        await finished({ title: "New Poll 2026-01-01 10:00" });
        const p = await open();
        await continueSetup(p);
        head(rows(p)[4]!).click();
        await p.settle(50);
        await press(p);
        expect(openRows(p)).toEqual([]);
        expect(statuses(p)[1]).toBe("problem");
        expect(primary(p)).toBeNull();
        wizard(p).querySelector<HTMLButtonElement>(".setup-final > button.setup-row-head")!.click();
        await p.settle(200);
        expect(openRows(p)).toEqual([rows(p)[1]]);
      });

      it("saves, passes and closes the step with OK, and has no button called Save", async () => {
        const p = await open();
        await newPoll(p);
        await press(p);
        type(p, titleField(p), "Half done");
        const pid = wizard(p).dataset.pid!;
        expect(footerButtons(p)).not.toContain("Save");
        const later = Array.from(footer(p).querySelectorAll<HTMLButtonElement>("button")).find((b) => b.textContent === "OK")!;
        expect(later.classList.contains("btn-header-primary")).toBe(false);
        later.click();
        await p.settle(300);
        expect(p.document.querySelector(".poll-admin-card--new")).toBeNull();
        expect(saves().at(-1)!.body!.keepSession).toBeUndefined();
        const stored = (await polls(ctx).findOne({ _id: pid }))!;
        expect(stored.title).toBe("Half done");
        expect(stored.pollState).toBe("INITIALIZED");
        expect(stored.setupStepsSeen).toEqual([1, 2]);
        expect(p.document.querySelector(`#pollList .admin-result[data-pid="${pid}"]`)!.textContent).toContain("Poll Set Up incomplete");
      });

      it("asks before Cancel discards an unsaved answer", async () => {
        const p = await open();
        await newPoll(p);
        await press(p);
        type(p, titleField(p), "Not saved yet");
        (footer(p).querySelector(".wizard-cancel") as HTMLButtonElement).click();
        await p.settle(50);
        expect(p.document.querySelector(".modal")).not.toBeNull();
        expect(p.document.querySelector(".poll-admin-card--new")).not.toBeNull();
      });

      it("starts a new poll with every answer when the poll was discarded while the wizard stood open", async () => {
        const p = await open();
        await newPoll(p);
        await press(p);
        type(p, titleField(p), "Carried over");
        const oldPid = wizard(p).dataset.pid!;
        const createsBefore = creates().length;
        await ctx.db.deleteFrom("polls").where("id", "=", oldPid).execute();
        await press(p);
        await p.settle(400);
        expect(creates().length).toBe(createsBefore + 1);
        const card = wizard(p);
        expect(card).not.toBeNull();
        expect(card.dataset.pid).not.toBe(oldPid);
        expect(titleField(p).value).toBe("Carried over");
        expect(openRows(p)).toEqual([rows(p)[1]]);
        expect(footer(p).querySelector(".wizard-footer-notice")!.textContent).toBe("This poll was discarded, so a new one was started.");
        await press(p);
        const stored = (await polls(ctx).findOne({ _id: card.dataset.pid! }))!;
        expect(stored.title).toBe("Carried over");
        expect(stored.setupStepsSeen).toEqual([1, 2]);
      });
    });
  });
}

describe("the step buttons' shape", () => {
  const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
  const ruleOf = (selector: string) => sheet.slice(sheet.indexOf(selector + "{")).split("}")[0]!;

  it("points Next Step to the right and Previous to the left, each notched at its other end", () => {
    expect(ruleOf(".poll-admin-card .wizard-step-nav button.wizard-next-step")).toContain(
      "clip-path:polygon(0 0, calc(100% - var(--step-point)) 0, 100% 50%, calc(100% - var(--step-point)) 100%, 0 100%, var(--step-point) 50%);"
    );
    expect(ruleOf(".poll-admin-card .wizard-step-nav button.wizard-prev")).toContain(
      "clip-path:polygon(var(--step-point) 0, 100% 0, calc(100% - var(--step-point)) 50%, 100% 100%, var(--step-point) 100%, 0 50%);"
    );
  });

  it("puts Cancel and OK at the right of a line of the open row, on the green of its head", () => {
    const line = ruleOf(".poll-admin-card .setup-row > .wizard-footer");
    expect(line).toContain("border-top:1px solid var(--crowdpoll-color-on-light-control);");
    expect(sheet).toContain(".poll-admin-card .wizard-footer > button{ min-width:88px; }");
    expect(line).toContain("background:var(--crowdpoll-color-light-control);");
    for (const name of ["manage.css", "admin.css"]) {
      expect(readFileSync("src/public/" + name, "utf8"), name)
        .toContain(".wizard-footer { display: flex; justify-content: flex-end; align-items: center; gap: 8px; }");
    }
    for (const phone of ["phone-manage-m3.css", "phone-admin-m3.css"]) {
      expect(readFileSync("src/public/" + phone, "utf8"), phone).toContain("  .poll-admin-card .wizard-footer{ gap:16px; }");
    }
  });

  it("leaves little room above the When step's time zone line", () => {
    expect(sheet).toContain(".poll-admin-card .wizard-tz{ margin-top:-9px; }");
  });

  it("bars Next Step along its top and bottom edge at all times, in its text colour", () => {
    const rules = sheet.split(".poll-admin-card .wizard-step-nav button.wizard-next-step{").slice(1).map((rule) => rule.split("}")[0]!);
    expect(rules.some((rule) => rule.includes("box-shadow:inset 0 3px 0 currentColor, inset 0 -3px 0 currentColor;"))).toBe(true);
  });

  it("leaves the buttons that move a step at the card's 32px at every width, and keeps the 3px bars there", () => {
    expect(sheet).not.toMatch(/\.wizard-step-nav button[^{]*\{[^}]*[^-]height:/);
    for (const page of ["manage", "admin"]) {
      expect(readFileSync(`src/public/phone-${page}-m3.css`, "utf8"), page)
        .toContain(".poll-admin-card :is(.m3-filled-btn, .m3-tonal-btn, .btn-header-primary, .btn-header-ghost){ height:32px; overflow:visible; }");
      expect(readFileSync(`src/public/${page}-card-m3.css`, "utf8"), page)
        .toContain(".poll-admin-card :is(.m3-filled-btn, .m3-tonal-btn, .btn-header-primary, .btn-header-ghost):not(.card-copy-link, .card-publish-btn){ height:32px; }");
    }
    expect(sheet).not.toContain("inset 0 1px 0 currentColor");
  });

  it("shows focus inside the shape, since a clipped button shows no outline: thicker bars on Next Step, a pair on Previous", () => {
    expect(ruleOf(".poll-admin-card .wizard-step-nav button.wizard-next-step:focus-visible")).toContain("box-shadow:inset 0 5px 0 currentColor, inset 0 -5px 0 currentColor;");
    expect(ruleOf(".poll-admin-card .wizard-step-nav button.wizard-prev:focus-visible")).toContain("box-shadow:inset 0 3px 0 currentColor, inset 0 -3px 0 currentColor;");
  });
});

describe("the words an empty Voting Notes or Keywords box starts with", () => {
  const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");

  it("draws the notes' words on the preview itself, since its clamped text block shows no generated content", () => {
    expect(sheet).toContain(".poll-admin-card .wizard-notes-preview[data-placeholder]::before{ content:attr(data-placeholder); }");
    expect(sheet).not.toContain(".wizard-notes-text::before");
  });

  it("sets both like the Title's placeholder: its size, spacing and colour", () => {
    const rule = sheet.slice(sheet.indexOf(".poll-admin-card .wizard-notes-preview[data-placeholder]::before,")).split("}")[0]!;
    expect(rule).toContain(".poll-admin-card .wizard-keywords .wizard-choices-lines.is-placeholder,");
    expect(rule).toContain(".poll-admin-card .wizard-keywords .m3-field-input::placeholder{");
    // A plain token, as the sheet's tokens-only rule asks (TWEAK14): Body Medium, the nearest to the Title's 1.25 × Label Small.
    expect(rule).toContain("font-size:var(--md-sys-typescale-body-medium-size);");
    expect(rule).not.toContain("font-size:calc(");
    expect(rule).toContain("letter-spacing:-0.7px;");
    expect(rule).toContain("color:var(--md-sys-color-on-surface-variant);");
    for (const card of ["manage-card-m3.css", "admin-card-m3.css"]) {
      expect(readFileSync("src/public/" + card, "utf8"), card).toContain(
        '.poll-admin-card textarea[id^="pollSubtitle-"]{ font-size:calc(var(--md-sys-typescale-label-small-size) * 1.25); }'
      );
    }
  });
});

describe("the fonts of the checklist", () => {
  const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
  const ruleOf = (selector: string) => sheet.slice(sheet.indexOf(selector + "{")).split("}")[0]!;

  it("sets the heading’s title and subtitle and each row’s name in the title font", () => {
    for (const selector of [".poll-admin-card .setup-heading .poll-title", ".poll-admin-card .setup-heading .poll-subtitle", ".poll-admin-card .setup-row-name"]) {
      expect(ruleOf(selector), selector).toContain("font-family:var(--crowdpoll-branding-title-font);");
    }
  });

  it("sets a status tag in the poll labels font, and borders the Problem tag in the colour of its text", () => {
    expect(ruleOf(".poll-admin-card .setup-tag")).toContain("font-family:var(--crowdpoll-branding-poll-labels-font);");
    expect(ruleOf(".poll-admin-card .setup-tag")).toContain("border:1px solid transparent;");
    expect(ruleOf(".poll-admin-card .setup-tag[data-status=\"problem\"]")).toContain("border-color:currentColor;");
    expect(sheet).not.toContain('.setup-tag[data-status="done"]');
    for (const status of ["needs-input"]) expect(ruleOf(".poll-admin-card .setup-tag[data-status=\"" + status + "\"]"), status).not.toContain("border");
  });
});

describe("a row’s value lines", () => {
  const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
  const ruleOf = (selector: string) => sheet.slice(sheet.indexOf(selector + "{")).split("}")[0]!;

  it("indents every line 30px, except on a phone", () => {
    expect(ruleOf(".poll-admin-card .setup-row-line")).toContain("padding-left:30px;");
    expect(sheet.split(".setup-row-line{").length - 1).toBe(4);
  });

  it("starts on the line of the row’s name on a phone, in a narrower name column and with no indent", () => {
    const block = sheet.slice(sheet.indexOf("/* On a phone a row keeps its three columns"));
    expect(block.slice(0, block.indexOf("{"))).toContain("@media (max-width: 640px)");
    const phone = block.slice(0, block.indexOf(".setup-row-body"));
    expect(phone).toContain(".poll-admin-card .setup-row-head{ grid-template-columns:56px minmax(0, 1fr) auto; column-gap:8px; min-height:48px; padding:7px 16px; align-content:center; }");
    expect(phone).toContain(".poll-admin-card .setup-row-head .setup-row-line{ padding-left:0; }");
    expect(phone).not.toContain("grid-row");
    expect(phone).not.toContain("grid-column");
  });

  it("sets the title and the subtitle in the poll card’s fonts and letter spacing", () => {
    expect(ruleOf(".poll-admin-card .setup-row-title")).toContain("font-family:var(--crowdpoll-card-title-font);");
    expect(ruleOf(".poll-admin-card .setup-row-title")).toContain("letter-spacing:var(--crowdpoll-card-title-tracking);");
    expect(ruleOf(".poll-admin-card .setup-row-subtitle")).toContain("font-family:var(--crowdpoll-card-subtitle-font);");
    expect(ruleOf(".poll-admin-card .setup-row-subtitle")).toContain("letter-spacing:var(--crowdpoll-card-subtitle-tracking);");
    const card = readFileSync("src/public/pollCard-m3.css", "utf8");
    for (const token of ["--crowdpoll-card-title-font", "--crowdpoll-card-title-tracking", "--crowdpoll-card-subtitle-font", "--crowdpoll-card-subtitle-tracking"]) expect(card, token).toContain("var(" + token + ")");
  });

  it("marks the title and the subtitle in both cards, and leaves No title yet a plain line", () => {
    for (const file of ["manageCard.js", "adminCard.js"]) {
      const source = readFileSync("src/public/" + file, "utf8");
      expect(source, file).toContain('const lines = [titleIsSet(s) ? el("span", "setup-row-title", s.title.trim()) : "No title yet"];');
      expect(source, file).toContain('lines.push(el("span", "setup-row-subtitle", s.subtitle.trim()));');
    }
  });
});

describe("the Voting Notes box on a phone", () => {
  it("is as tall as the Keywords box: 15px above and below its 18px line make the 48px of a choices box", () => {
    const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
    const block = sheet.slice(sheet.indexOf("/* On a phone the Voting Notes box is as tall as the Keywords box"));
    expect(block.slice(0, block.indexOf("{"))).toContain("@media (max-width: 640px)");
    expect(block).toContain(".poll-admin-card .m3-field--side-label.m3-field--poll-notes .wizard-notes-preview{ padding-block:15px; }");
    expect(block).toContain(".poll-admin-card .m3-field--side-label.m3-field--poll-notes .wizard-notes-preview::after{ inset:0; }");
    for (const phone of ["phone-manage-m3.css", "phone-admin-m3.css"]) {
      const css = readFileSync("src/public/" + phone, "utf8");
      expect(css, phone).toContain(".poll-admin-card .wizard-choices-preview{ min-height:48px; line-height:20px; }");
      expect(css, phone).toContain("line-height:18px;");
    }
  });
});

describe("the help button beside a label", () => {
  it("stands 6px from its label, on every option, switch and field: the heading’s 4px gap and 2px", () => {
    const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
    expect(sheet).toContain(".poll-admin-card .m3-row-heading .wizard-info{ margin-inline-start:2px; }");
    expect(sheet).not.toContain(".m3-field--side-label .wizard-info");
    for (const card of ["manage-card-m3.css", "admin-card-m3.css"]) {
      const css = readFileSync("src/public/" + card, "utf8");
      expect(css, card).toContain(".poll-admin-card .wizard-info{ margin-inline-start:24px; }");
      expect(css.slice(css.indexOf(".poll-admin-card .m3-row-heading{")).split("}")[0], card).toContain("gap:0 4px;");
    }
  });
});

describe("a row’s status icon", () => {
  const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
  const ruleOf = (selector: string) => sheet.slice(sheet.indexOf(selector + "{")).split("}")[0]!;

  it("draws a ringed tick for Done, a box for a step still to do and a crossed box for a Problem, as decoration", () => {
    const shapes = (status: string) => Array.from(checklist.statusIcon(status).children as HTMLCollection).map((node) => node.tagName.toLowerCase());
    expect(shapes("done")).toEqual(["circle", "path"]);
    expect(shapes("problem")).toEqual(["rect", "path", "path"]);
    expect(shapes("needs-input")).toEqual(["rect"]);
    expect(shapes("default")).toEqual(["rect"]);
    const icon = checklist.statusIcon("done");
    expect(icon.getAttribute("class")).toBe("setup-row-icon");
    expect(icon.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(icon.getAttribute("aria-hidden")).toBe("true");
    expect(icon.dataset.status).toBe("done");
  });

  it("edges every pen stroke in the card’s surface colour, so it stands off the ring or box it crosses", () => {
    for (const status of ["done", "problem"]) {
      const strokes = Array.from(checklist.statusIcon(status).querySelectorAll("path")) as Element[];
      expect(strokes.length, status).toBeGreaterThan(0);
      for (const stroke of strokes) expect(stroke.getAttribute("class"), status).toBe("setup-row-icon-stroke");
    }
    const rule = ruleOf(".poll-admin-card .setup-row-icon-stroke");
    expect(rule).toContain("stroke:var(--md-sys-color-surface);");
    expect(rule).toContain("stroke-width:2.4;");
    expect(rule).toContain("paint-order:stroke;");
  });

  it("is green for Done and the error colour for the rest", () => {
    expect(ruleOf(".poll-admin-card .setup-row-icon")).toContain("color:var(--md-sys-color-error);");
    expect(ruleOf(".poll-admin-card .setup-row-icon:is([data-status=\"done\"], [data-status=\"ready\"])")).toContain("color:var(--crowdpoll-green-100-percent);");
    expect(sheet.split(".setup-row-icon:is(").length - 1).toBe(1);
    expect(sheet).not.toContain(".setup-row-icon[data-status=");
  });

  it("takes a column of its own before the name, with the tag 4px from the row’s end", () => {
    const head = ruleOf(".poll-admin-card .setup-row-head:has(> .setup-row-icon)");
    expect(head).toContain("grid-template-columns:32px 56px minmax(0, 1fr) auto;");
    const icon = ruleOf(".poll-admin-card .setup-row-icon");
    expect(icon).toContain("width:32px;");
    expect(icon).toContain("height:32px;");
    expect(icon).toContain("margin-inline-end:-6px;");
    expect(sheet).toContain("  .poll-admin-card .setup-row-icon{ margin-inline-end:-5px; }");
    expect(head).toContain("padding-inline:8px 4px;");
    expect(ruleOf(".poll-admin-card .setup-row-head:has(> .setup-row-icon) > .setup-tag")).toContain("grid-column:4;");
    // The name is drawn closer to the icon: half the space there was between the icon's drawing and the name.
    expect(ruleOf(".poll-admin-card .setup-row-head:has(> .setup-row-icon) > .setup-row-name")).toContain("margin-inline-start:-6px;");
    expect(sheet).toContain("  .poll-admin-card .setup-row-head:has(> .setup-row-icon) > .setup-row-name{ margin-inline-start:-5px; }");
    expect(ruleOf(".poll-admin-card .setup-row-head:has(> .setup-row-icon) > .setup-row-problem")).toContain("grid-column:3; padding-left:8px;");
  });

  it("says what to fix in place of a Problem row’s value, on the line of its name, in the error colour", () => {
    expect(ruleOf(".poll-admin-card .setup-row-head:has(> .setup-row-problem) > .setup-row-value")).toContain("display:none;");
    const problem = ruleOf(".poll-admin-card .setup-row-head > .setup-row-problem");
    expect(problem).toContain("grid-row:1;");
    expect(problem).toContain("color:var(--md-sys-color-error);");
    const base = ruleOf(".poll-admin-card .setup-row-problem");
    expect(base).toContain("font-weight:var(--md-sys-typescale-label-large-weight);");
    for (const part of ["font-size", "line-height", "letter-spacing"]) expect(base, part).not.toContain(part);
    expect(ruleOf(".poll-admin-card .setup-row-head")).toContain("font-size:var(--md-sys-typescale-body-medium-size);");
    expect(ruleOf(".poll-admin-card .setup-row-head:has(> .setup-row-icon) .setup-row-line")).toContain("padding-left:8px;");
  });
});

describe("the read view’s row of state buttons", () => {
  const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
  const ruleOf = (selector: string) => sheet.slice(sheet.indexOf(selector + "{")).split("}")[0]!;

  it("keeps the four buttons on one line, filling it between them, closer to the panel’s sides", () => {
    const row = ruleOf(".poll-admin-card .card-panel.card-dates-panel .card-state-buttons");
    for (const part of ["flex-wrap:nowrap;", "gap:8px;", "margin-inline:-6px;"]) expect(row, part).toContain(part);
    expect(row).not.toContain("justify-content");
    const button = ruleOf(".poll-admin-card .card-panel.card-dates-panel .card-state-buttons > .admin-state-btn");
    for (const part of ["flex:1 1 auto;", "min-width:0;", "padding-inline:12px;", "white-space:nowrap;"]) expect(button, part).toContain(part);
    expect(sheet).toContain("  .poll-admin-card .card-panel.card-dates-panel .card-state-buttons > .admin-state-btn{ padding-inline:8px; }");
    for (const card of ["manageCard.js", "adminCard.js"]) {
      expect(readFileSync("src/public/" + card, "utf8"), card).toContain('"card-dates-panel"');
    }
  });
});

describe("the Create Poll brandmark above the poll list", () => {
  it("has a 1px border in the 100% green", () => {
    const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
    const rule = sheet.slice(sheet.indexOf(".admin-toolbar .admin-create-btn.create-poll-mark{")).split("}")[0]!;
    expect(rule).toContain("border:1px solid var(--crowdpoll-green-100-percent);");
    expect(rule).not.toContain("border:0;");
  });
});

describe("the When step's two dated options", () => {
  it("carry no help text under them, in both cards", () => {
    for (const card of ["manageCard.js", "adminCard.js"]) {
      const js = readFileSync("src/public/" + card, "utf8");
      expect(js, card).not.toContain("at the date and time you choose");
      expect(js, card).toContain('["Poll starts on ", startInput], "",');
      expect(js, card).toContain('["Poll ends on ", endInput], "",');
    }
  });
});

describe("the When step's date fields on a phone", () => {
  it("stand on the line of their radio label, in what is left of it", () => {
    const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
    expect(sheet).toContain("  .poll-admin-card .wizard-when .m3-radio-label:has(> .m3-datetime){ flex-wrap:nowrap; align-items:center; white-space:nowrap; }");
    expect(sheet).toContain("  .poll-admin-card .wizard-when .m3-radio-label > .m3-datetime{ flex:1 1 0; min-width:0; }");
  });
});

describe("the Who step's two message boxes on a phone", () => {
  it("are 48px for one line, like the Voting Notes box, and their own touch target", () => {
    const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
    expect(sheet).toContain("  .poll-admin-card :is(.m3-field--email-message, .m3-field--link-preview) .wizard-notes-preview{ padding-block:12px; }");
    expect(sheet).toContain("  .poll-admin-card :is(.m3-field--email-message, .m3-field--link-preview) .wizard-notes-preview::after{ inset:0; }");
  });
});

describe("the head of the open row", () => {
  const twoRows = [{ n: 1, name: "Who", valueLines: ["Everyone"] }, { n: 2, name: "Title", valueLines: ["Lunch"] }];

  it("reports a press on itself to onClose, a press on another row to onOpen, and does nothing without onClose", () => {
    const opened: number[] = [];
    const closed: number[] = [];
    const list = checklist.render({
      rows: twoRows, statuses: ["done", "done"], problems: ["", ""], openStep: 2, body: checklist.statusIcon("done"),
      onOpen: (n: number) => opened.push(n), onClose: (n: number) => closed.push(n)
    }) as HTMLElement;
    const heads = Array.from(list.querySelectorAll<HTMLButtonElement>("button.setup-row-head"));
    heads[1]!.click();
    expect(closed).toEqual([2]);
    expect(opened).toEqual([]);
    heads[0]!.click();
    expect(opened).toEqual([1]);
    const plain = checklist.render({ rows: twoRows, statuses: ["done", "done"], problems: ["", ""], openStep: 2, onOpen: (n: number) => opened.push(n) }) as HTMLElement;
    plain.querySelectorAll<HTMLButtonElement>("button.setup-row-head")[1]!.click();
    expect(opened).toEqual([1]);
  });

  it("leaves the step from both cards as OK does, saving while setting up, and shows a pointer there", () => {
    for (const card of ["manageCard.js", "adminCard.js"]) {
      const js = readFileSync("src/public/" + card, "utf8");
      expect(js, card).toContain("onClose: () => { void once(finishStep); },");
      const finish = js.slice(js.indexOf("async function finishStep()")).split("\n    }\n")[0]!;
      expect(finish, card).toContain("if (existing) return saveLive();");
      expect(finish, card).toContain("if (wizard.step !== INVITE_STEP) return leaveStep(0);");
    }
    expect(readFileSync("src/public/setup-checklist-m3.css", "utf8")).toContain(".poll-admin-card .setup-row.is-open > button.setup-row-head{ cursor:pointer; }");
  });
});

describe("More options under the Title step's section", () => {
  it("stands as close as under the Choices step's box: both steps keep a 12px gap between their parts", () => {
    expect(readFileSync("src/public/setup-checklist-m3.css", "utf8")).toContain(".poll-admin-card .wizard-step-body:has(> .wizard-field-group){ row-gap:12px; }");
    expect(readFileSync("src/public/manage-card-m3.css", "utf8")).toContain(".poll-admin-card .wizard-step-body:has(> .wizard-option-group){ row-gap:12px; }");
    expect(readFileSync("src/public/admin-card-m3.css", "utf8")).toContain(".poll-admin-card .wizard-step-body:has(> .wizard-option-group){ row-gap:12px; }");
  });
});

describe("a row's value beside its name", () => {
  it("stands at the middle of its row, as what to fix does", () => {
    const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
    expect(sheet).toContain(".poll-admin-card .setup-row-head > .setup-row-value{ align-self:center; }");
    const problem = sheet.slice(sheet.indexOf(".poll-admin-card .setup-row-head > .setup-row-problem{")).split("}")[0]!;
    expect(problem).toContain("align-self:center;");
  });
});

describe("the room around More options", () => {
  it("is half of what it was: the gaps around the link, and what its height adds, on a desktop and on a phone", () => {
    const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
    expect(sheet).toContain(".poll-admin-card .setup-more-wrap{ display:flex; flex-direction:column; gap:6px; }");
    expect(sheet).toContain(".poll-admin-card .wizard-fields > .setup-more-wrap{ margin-top:-12px; }");
    const link = sheet.slice(sheet.indexOf(".poll-admin-card .setup-more{")).split("}")[0]!;
    expect(link).toContain("min-height:40px;");
    expect(link).toContain("margin-block:-5px;");
    expect(sheet).toContain("  .poll-admin-card .setup-more{ min-height:48px; margin-block:-7px; }");
    expect(sheet).toContain("  .poll-admin-card .wizard-fields > .setup-more-wrap{ margin-top:-6px; }");
  });
});

describe("the chevron beside More options", () => {
  const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");

  it("is the poll list’s chevron, drawn by the shared script: down while folded, turned up once open", () => {
    const icon = checklist.chevron("setup-more-chevron") as SVGElement;
    expect(icon.getAttribute("class")).toBe("setup-more-chevron");
    expect(icon.getAttribute("aria-hidden")).toBe("true");
    expect(icon.getAttribute("viewBox")).toBe("0 0 24 24");
    const d = icon.querySelector("path")!.getAttribute("d")!;
    for (const list of ["manageList.js", "adminList.js"]) expect(readFileSync("src/public/" + list, "utf8"), list).toContain('path.setAttribute("d", "' + d + '");');
    expect(sheet).toContain('.poll-admin-card .setup-more[aria-expanded="true"] .setup-more-chevron{ transform:rotate(180deg); }');
    expect(sheet).not.toContain(".setup-more::before");
    for (const card of ["manageCard.js", "adminCard.js"]) {
      expect(readFileSync("src/public/" + card, "utf8"), card).toContain('button.prepend(window.SetupChecklist.chevron("setup-more-chevron"));');
    }
  });
});

describe("the buttons that move a step, at the foot of the open step", () => {
  const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");

  it("builds Previous and the step’s own button in the step, and keeps them out of the footer, in both cards", () => {
    for (const card of ["manageCard.js", "adminCard.js"]) {
      const js = readFileSync("src/public/" + card, "utf8");
      expect(js, card).toContain("panel.append(body, buildStepNav());");
      expect(js, card).toContain('const nav = el("div", "wizard-step-nav");');
      expect(js, card).toContain("nav.append(prevButton(), ...(forward ? [forward] : []));");
      // The footer holds only Cancel and OK, after a notice.
      expect(js, card).toContain("footer.append(...(existing && dirty && reviewNeeded() ? [reviewNote()] : []), footerNotice(), cancel, ok);");
      expect(js, card).not.toContain("primaryStep() : null");
      expect(js.split("prevButton()").length - 1, card).toBe(2);
      expect(js.split(".forEach((nav) => nav.replaceWith(buildStepNav()));").length - 1, card).toBe(2);
    }
  });

  it("lays them out with Previous at the left edge, and draws both as arrows", () => {
    expect(sheet).toContain(".poll-admin-card .wizard-step-nav{ display:flex; flex-wrap:wrap; justify-content:flex-end; align-items:center; gap:8px; margin-top:0; }");
    expect(sheet).toContain(".poll-admin-card .wizard-step-nav .wizard-prev{ margin-right:auto; }");
    expect(sheet).toContain(".poll-admin-card .wizard-step-nav button.wizard-prev[hidden]{ display:none; }");
    for (const tail of ["button:is(.wizard-next-step, .wizard-prev)", "button.wizard-next-step", "button.wizard-prev", "button.wizard-prev:focus-visible", "button.wizard-next-step:focus-visible"]) {
      expect(sheet, tail).toContain(".poll-admin-card .wizard-step-nav " + tail + "{");
    }
  });
});

describe("the card’s header and dates panel", () => {
  const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
  const ruleOf = (selector: string) => sheet.slice(sheet.indexOf(selector + "{")).split("}")[0]!;

  it("is drawn like the Admin Search form’s Collapse query form bar, in black text", () => {
    const header = ruleOf(".poll-admin-card .card-readonly-header");
    for (const declaration of [
      "min-height:40px;",
      "padding:0 12px 0 16px;",
      "border:1px solid var(--crowdpoll-color-control);",
      "border-radius:20px 20px 0 0;",
      "background:var(--crowdpoll-color-alternate-control);",
      "color:var(--crowdpoll-color-on-alternate-control);",
      "font-family:var(--crowdpoll-branding-labels-font);"
    ]) expect(header, declaration).toContain(declaration);
    const bar = readFileSync("src/public/admin-search-m3.css", "utf8");
    const toggle = bar.slice(bar.indexOf(".admin-search-toggle{")).split("}")[0]!;
    for (const declaration of ["border:1px solid var(--crowdpoll-color-control);", "border-radius:20px 20px 0 0;", "background:var(--crowdpoll-color-alternate-control);"]) {
      expect(toggle, declaration).toContain(declaration);
    }
    expect(sheet).toContain(".poll-admin-card .card-readonly-header :is(.admin-icon-btn, .actions-menu-trigger){ color:var(--crowdpoll-color-on-alternate-control); }");
  });

  it("reaches the card's edges and top, over the card's own border, on a phone too", () => {
    // TWEAK16: half the space under the header, 6px, and 8px on a phone, over the phone sheet's 16px.
    expect(ruleOf(".poll-admin-card .card-readonly-header")).toContain("margin:-17px -19px 6px;");
    expect(sheet).toMatch(/@media \(max-width: 640px\)\{\s*\.poll-admin-card \.card-readonly-header\.card-header\{ margin-bottom:8px; \}/);
    // TWEAK16: in the dialog, the corners outside the header's own take the site header's colour.
    const corners = ruleOf(".card-dialog > .poll-admin-card:has(> .card-readonly-header)");
    // TWEAK20, TWEAK22: the colour the site header shows, the green of its row background (--header-row-background).
    expect(corners).toContain("background-image:linear-gradient(var(--crowdpoll-green-40-percent), var(--crowdpoll-green-40-percent));");
    expect(readFileSync("src/public/m3-tokens.css", "utf8")).toMatch(/--header-row-background:[^;]*var\(--crowdpoll-green-40-percent\);/);
    expect(corners).toContain("background-repeat:no-repeat;");
    expect(corners).toContain("background-size:100% 20px;");
    // TWEAK18: the card's own top corners are square in the dialog, or the band never shows.
    expect(sheet).toContain(".card-dialog > .poll-admin-card:has(> .card-readonly-header){ border-top-left-radius:0; border-top-right-radius:0; }");
    expect(sheet).toMatch(/@media \(max-width: 640px\)\{\s*\.poll-admin-card \.card-readonly-header\{ margin-top:-11px; margin-inline:-21px; \}/);
  });

  it("sets the state in Title Small, in the title font, and the hint in the row value's type", () => {
    const value = ruleOf(".poll-admin-card .card-readonly-header .card-state-value");
    for (const declaration of [
      "font-family:var(--crowdpoll-branding-title-font);",
      "font-size:var(--md-sys-typescale-title-small-size);",
      "font-weight:var(--md-sys-typescale-title-small-weight);",
      "line-height:var(--md-sys-typescale-title-small-line-height);",
      "letter-spacing:var(--md-sys-typescale-title-small-tracking);"
    ]) expect(value, declaration).toContain(declaration);
    const hint = ruleOf(".poll-admin-card .card-state-hint");
    for (const declaration of [
      "font-family:var(--crowdpoll-branding-labels-font);",
      "font-size:var(--md-sys-typescale-body-medium-size);",
      "font-weight:var(--md-sys-typescale-body-medium-weight);",
      "line-height:calc(var(--md-sys-typescale-body-medium-line-height) * 0.75);",
      "letter-spacing:var(--md-sys-typescale-body-medium-tracking);"
    ]) expect(hint, declaration).toContain(declaration);
  });

  it("draws the Close X's ring 2px thick, as thick as the Duplicate and Copy link icons' lines", () => {
    expect(sheet).toContain(".poll-admin-card .card-readonly-header .card-close{ border-width:2px; }");
    // TWEAK17: the ring in the X's colour, the X as thick as the Duplicate icon's boxes.
    expect(sheet).toContain(".poll-admin-card .card-readonly-header .card-close{ border-color:currentColor; }");
    expect(sheet).toContain(".poll-admin-card .card-readonly-header .card-close path{ stroke-width:2px; vector-effect:non-scaling-stroke; }");
    expect(sheet).toMatch(/@media \(max-width: 640px\)\{\s*\.poll-admin-card \.card-readonly-header \.card-close path\{ stroke-width:calc\(2px \* 28 \/ 24\); \}/);
    for (const page of ["admin.html", "manage.html"]) {
      const html = readFileSync("src/public/" + page, "utf8");
      for (const id of ["icon-copy", "icon-link"]) {
        const symbol = html.slice(html.indexOf('<symbol id="' + id + '"'));
        expect(symbol.slice(0, symbol.indexOf(">")), page + " " + id).toContain('stroke-width="2"');
      }
    }
  });

  it("wraps a long state and keeps the icons on its line", () => {
    expect(sheet).toContain(".poll-admin-card .card-readonly-header .card-state{ flex:1 1 0; min-width:0; }");
    expect(sheet).toContain(".poll-admin-card .card-readonly-header :is(.card-state-value, .card-state-detail, .card-state-hint){ color:inherit; overflow-wrap:anywhere; }");
  });

  it("sets the dates panel’s lines at 75% of their height, on a phone too", () => {
    expect(sheet).toContain(".poll-admin-card .card-dates-panel .card-field-label{ line-height:calc(var(--md-sys-typescale-label-medium-line-height) * 0.75); }");
    expect(sheet).toContain(".poll-admin-card .card-dates-panel .card-field-value{ line-height:calc(var(--md-sys-typescale-body-medium-line-height) * 0.75); }");
    expect(sheet).toMatch(/@media \(max-width: 640px\)\{\s*\.poll-admin-card \.card-dates-panel \.card-field-label\{ line-height:calc\(var\(--md-sys-typescale-label-small-line-height\) \* 0\.75\); \}/);
  });
});

describe("the hint under a live poll’s state", () => {
  it("is a line of its own in the type of a row’s value line", () => {
    const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
    // TWEAK10: with a hint, the header is a grid, the icons spanning both lines, the state resting on the hint.
    const grid = sheet.slice(sheet.indexOf(".poll-admin-card .card-readonly-header:has(> .card-state-hint){")).split("}")[0]!;
    expect(grid).toContain("display:grid;");
    expect(grid).toContain("grid-template-columns:minmax(0, 1fr) auto;");
    expect(grid).toContain("row-gap:0;");
    expect(sheet).toContain(".poll-admin-card .card-readonly-header:has(> .card-state-hint) > .card-state{ grid-area:1 / 1; align-self:start; padding-top:5px; }");
    // TWEAK18: the icons at the top, the state's words level with their glyphs, the spare height under the hint.
    expect(sheet).toContain(".poll-admin-card .card-readonly-header:has(> .card-state-hint){ grid-template-rows:auto 1fr; }");
    expect(sheet).toMatch(/@media \(max-width: 640px\)\{\s*\.poll-admin-card \.card-readonly-header:has\(> \.card-state-hint\) > \.card-state\{ padding-top:6\.5px; \}/);
    expect(sheet).toContain(".poll-admin-card .card-readonly-header:has(> .card-state-hint) > .card-state-hint{ grid-area:2 / 1; align-self:start; padding-block:4px; }");
    expect(sheet).toContain(".poll-admin-card .card-readonly-header:has(> .card-state-hint) > .card-actions{ grid-area:1 / 2 / 3 / 3; align-self:start; }");
    const rule = sheet.slice(sheet.indexOf(".poll-admin-card .card-state-hint{")).split("}")[0]!;
    expect(rule).toContain("order:1;");
    expect(rule).toContain("flex:1 0 100%;");
    expect(rule).toContain("font-family:var(--crowdpoll-branding-labels-font);");
    expect(rule).toContain("font-size:var(--md-sys-typescale-body-medium-size);");
    expect(rule).toContain("line-height:calc(var(--md-sys-typescale-body-medium-line-height) * 0.75);");
  });
});

describe("a live poll’s Next button", () => {
  const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");

  it("is the Next Step arrow, in its colours, and stays the footer’s plain button class", () => {
    for (const card of ["manageCard.js", "adminCard.js"]) {
      expect(readFileSync("src/public/" + card, "utf8"), card).toContain('footerButton("btn-header-ghost wizard-next wizard-next-step", following ? "Next Step: " + following.short : "Next Step",');
    }
    const rule = sheet.slice(sheet.indexOf('.poll-admin-card .wizard-step-nav button.wizard-next.wizard-next-step:not(:disabled, [aria-disabled="true"]):hover{')).split("}")[0]!;
    expect(rule).toContain("background:var(--crowdpoll-tan-light);");
    expect(rule).toContain("color:var(--crowdpoll-color-on-alternate-control);");
    expect(sheet).toContain('.poll-admin-card .wizard-step-nav button.wizard-next.wizard-next-step:is(:disabled, [aria-disabled="true"]){');
  });
});

describe("the Keywords box beside the Voting Notes box", () => {
  it("is as tall as the notes box off a phone, and keeps its own height on one", () => {
    const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
    const at = sheet.indexOf(".poll-admin-card .m3-field--side-label .wizard-keywords .wizard-choices-preview{ min-height:32px; }");
    expect(at).toBeGreaterThan(-1);
    const before = sheet.slice(0, at);
    expect(before.slice(before.lastIndexOf("@media")).split("{")[0]!.trim()).toBe("@media not all and (max-width: 640px)");
    expect(sheet.split(".poll-admin-card .m3-field--side-label .wizard-keywords .wizard-choices-preview{ min-height:32px; }").length - 1).toBe(1);
    for (const card of ["manage-card-m3.css", "admin-card-m3.css"]) {
      const css = readFileSync("src/public/" + card, "utf8");
      const notes = css.slice(css.indexOf("  .poll-admin-card :is(.m3-field--link-preview, .m3-field--email-message, .m3-field--poll-notes) .wizard-notes-preview{")).split("}")[0]!;
      expect(notes, card).toContain("padding-block:8px;");
    }
  });
});

describe("the Title step’s two bordered sections", () => {
  const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");

  it("borders the title with the subtitle, and the fields under More options, like a section of the Who step", () => {
    const start = sheet.indexOf(".poll-admin-card .wizard-field-group,\n.poll-admin-card .setup-more-region:not([hidden]):has(> .m3-field--side-label){");
    expect(start).toBeGreaterThan(-1);
    const rule = sheet.slice(start).split("}")[0]!;
    for (const part of ["border:1px solid var(--md-sys-color-on-surface);", "border-radius:var(--md-sys-shape-corner-medium);", "padding:8px;", "background:var(--paper-raised);"]) expect(rule, part).toContain(part);
    for (const card of ["manage-card-m3.css", "admin-card-m3.css"]) {
      const who = readFileSync("src/public/" + card, "utf8");
      const section = who.slice(who.indexOf(".poll-admin-card .wizard-who-section{")).split("}")[0]!;
      expect(section, card).toContain("border:1px solid var(--md-sys-color-on-surface);");
      expect(section, card).toContain("border-radius:var(--md-sys-shape-corner-medium);");
    }
    expect(sheet).toContain(".poll-admin-card .wizard-field-group{ display:flex; flex-direction:column; gap:6px; }");
    expect(sheet).toContain(".poll-admin-card .wizard-field-group .m3-field--inline .m3-field-box{ margin-right:0; }");
  });

  it("puts the title and the subtitle in that section, in both cards", () => {
    for (const card of ["manageCard.js", "adminCard.js"]) {
      const js = readFileSync("src/public/" + card, "utf8");
      expect(js, card).toContain('const naming = el("div", "wizard-field-group");');
      expect(js, card).toContain("naming.append(title.wrap, subtitle.wrap);");
      expect(js, card).not.toContain("body.append(title.wrap, subtitle.wrap");
    }
  });
});

describe("the rules of a field with its label at its side", () => {
  const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
  const LABEL = ".poll-admin-card .m3-field--side-label :is(.m3-field-box > .m3-field-label, .m3-row-heading)";
  const BOX = ".poll-admin-card .m3-field--side-label :is(.wizard-notes, .wizard-keywords)";

  it("rules the label and its box as one, above and below, with no gap between the two columns", () => {
    expect(sheet).toContain(LABEL + ",\n" + BOX + "{\n  box-shadow:inset 0 1px 0 var(--md-sys-color-on-surface), inset 0 -1px 0 var(--md-sys-color-on-surface);\n}");
    const region = sheet.slice(sheet.lastIndexOf(".poll-admin-card .setup-more-region:not([hidden]):has(> .m3-field--side-label){")).split("}")[0]!;
    expect(region).toContain("column-gap:0;");
    const label = sheet.slice(sheet.indexOf(LABEL + "{")).split("}")[0]!;
    for (const part of ["align-self:stretch;", "display:flex;", "align-items:center;", "padding-right:8px;"]) expect(label, part).toContain(part);
  });

  it("thickens the lower rule along the label too, in the control colour with the focus and the error colour on an error", () => {
    const both = ":is(.m3-field-box > .m3-field-label, .m3-row-heading, .wizard-notes, .wizard-keywords){";
    expect(sheet).toContain(".poll-admin-card .m3-field--side-label:focus-within " + both + "\n  box-shadow:inset 0 1px 0 var(--md-sys-color-on-surface), inset 0 -2px 0 var(--crowdpoll-color-control);");
    expect(sheet).toContain(".poll-admin-card .m3-field--side-label.is-error " + both + "\n  box-shadow:inset 0 1px 0 var(--md-sys-color-on-surface), inset 0 -2px 0 var(--md-sys-color-error);");
  });
});

describe("the line spacing of a row’s value", () => {
  const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");

  it("is three quarters of the body text’s line height, by the token, so it follows the larger type of a phone", () => {
    expect(sheet).toContain(".poll-admin-card .setup-row-line{ padding-left:30px; overflow-wrap:anywhere; line-height:calc(var(--md-sys-typescale-body-medium-line-height) * 0.75); }");
    // A line holding the title or subtitle is spaced the same way, from the larger text it holds.
    expect(sheet).toContain(".poll-admin-card .setup-row-line:has(> .setup-row-title, > .setup-row-subtitle){ line-height:calc(var(--md-sys-typescale-body-large-line-height) * 0.75); }");
    // Three more are the dates panel's (TWEAK03): its labels, its values, and its labels on a phone;
    // one more is the dark box's text (TWEAK35).
    expect(sheet.split("line-height:calc(").length - 1).toBe(7);
  });

  it("sets a poll’s title and subtitle body-large in the Title row, on lines three quarters of that type’s line height", () => {
    for (const name of ["title", "subtitle"]) {
      const rule = sheet.slice(sheet.indexOf(".poll-admin-card .setup-row-" + name + "{")).split("}")[0]!;
      expect(rule, name).toContain("font-size:var(--md-sys-typescale-body-large-size);");
    }
    expect(sheet).toContain(".poll-admin-card .setup-row-line:has(> .setup-row-title, > .setup-row-subtitle){ line-height:calc(var(--md-sys-typescale-body-large-line-height) * 0.75); }");
  });

  it("leaves the row head’s own line height, which the name’s line and the problem’s text keep", () => {
    const head = sheet.slice(sheet.indexOf(".poll-admin-card .setup-row-head{")).split("}")[0]!;
    expect(head).toContain("line-height:var(--md-sys-typescale-body-medium-line-height);");
  });

  it("keeps a closed row's height whether or not a step is open", () => {
    expect(sheet).not.toContain("poll-admin-card--new");
  });
});

describe("the list’s last row, Go Live", () => {
  const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
  const ruleOf = (selector: string) => sheet.slice(sheet.indexOf(selector + "{")).split("}")[0]!;
  const rowsOf = [{ n: 1, name: "Who", valueLines: ["Everyone"] }, { n: 2, name: "Title", valueLines: ["Bake sale"] }];
  const draw = (final: { state: string; onPress?: (head: HTMLElement) => void; label?: string }) =>
    checklist.render({ rows: rowsOf, statuses: ["done", "done"], problems: ["", ""], openStep: 0, final }) as HTMLElement;
  const last = (list: HTMLElement) => list.lastElementChild as HTMLElement;
  const headOf = (list: HTMLElement) => last(list).firstElementChild as HTMLElement;
  const shapes = (list: HTMLElement) => Array.from(headOf(list).querySelector(".setup-row-icon")!.children).map((node) => node.tagName.toLowerCase());

  it("is not a step: the list still has its steps’ rows, and a list drawn without it ends with its last step", () => {
    const list = draw({ state: "live" });
    expect(list.querySelectorAll(":scope > li.setup-row").length).toBe(2);
    expect(last(list).className).toBe("setup-final");
    expect(last(list).dataset.step).toBeUndefined();
    const plain = checklist.render({ rows: rowsOf, statuses: null, openStep: 0 }) as HTMLElement;
    expect(plain.querySelector(".setup-final")).toBeNull();
  });

  it("says to complete the steps, with the crossed box, while a step is not Done, and carries on when pressed", () => {
    let pressed = 0;
    const list = draw({ state: "blocked", onPress: () => { pressed++; }, label: "Bake sale: finish Set Up at Title and Notes step" });
    expect(last(list).dataset.state).toBe("blocked");
    expect(headOf(list).tagName).toBe("BUTTON");
    expect(headOf(list).classList.contains("card-continue-setup")).toBe(true);
    expect(headOf(list).getAttribute("aria-label")).toBe("Bake sale: finish Set Up at Title and Notes step");
    expect(headOf(list).querySelector(".setup-row-name")!.textContent).toBe("Go Live");
    const words = headOf(list).querySelector(".setup-row-problem")!.textContent;
    expect(shapes(list)).toEqual(["rect", "path", "path"]);
    const waiting = headOf(list).querySelector("svg.go-live-mark")!;
    expect(waiting.classList.contains("is-waiting")).toBe(true);
    expect(waiting.getAttribute("aria-hidden")).toBe("true");
    expect(headOf(list).lastElementChild).toBe(waiting);
    expect(ruleOf(".poll-admin-card .setup-final-head .go-live-mark.is-waiting")).toBe(".poll-admin-card .setup-final-head .go-live-mark.is-waiting{ filter:grayscale(1); opacity:0.38; ");
    headOf(list).click();
    expect(pressed).toBe(1);
    expect(headOf(draw({ state: "blocked" })).tagName).toBe("DIV");
    expect(words).toBe("Complete all the steps above");
  });

  it("offers Go Live across the whole row, with an empty ring and the mark, once every step is Done", () => {
    const heads: HTMLElement[] = [];
    const list = draw({ state: "ready", onPress: (head) => { heads.push(head); } });
    expect(headOf(list).tagName).toBe("BUTTON");
    expect(headOf(list).classList.contains("setup-go-live")).toBe(true);
    expect(headOf(list).classList.contains("card-continue-setup")).toBe(false);
    expect(headOf(list).querySelector(".setup-row-line")!.textContent).toBe('Final step: Click "Go Live"');
    expect(Array.from(headOf(list).querySelectorAll(".setup-row-line")).map((node) => node.textContent))
      .toEqual(['Final step: Click "Go Live"', "You may come back later to do this."]);
    expect(shapes(list)).toEqual(["circle"]);
    expect(headOf(list).querySelector(".setup-row-icon")!.getAttribute("data-status")).toBe("ready");
    const mark = headOf(list).querySelector("svg.go-live-mark")!;
    expect(mark.getAttribute("aria-hidden")).toBe("true");
    expect(mark.classList.contains("is-waiting")).toBe(false);
    expect(mark.getAttribute("viewBox")).toBe("0 0 1518.7 500");
    expect(Array.from(mark.children).map((node) => node.tagName.toLowerCase())).toEqual(["rect", "path"]);
    headOf(list).click();
    expect(heads).toEqual([headOf(list)]);
  });

  it("says the poll is live, with the tick, as plain text", () => {
    const list = draw({ state: "live" });
    expect(headOf(list).tagName).toBe("DIV");
    // Not a Tab stop, but it can take the focus of the button it replaces.
    expect(headOf(list).getAttribute("tabindex")).toBe("-1");
    expect(headOf(list).querySelector(".setup-row-line")!.textContent).toBe("Your poll is live.");
    expect(headOf(list).querySelectorAll(".setup-row-line")).toHaveLength(1);
    expect(headOf(list).querySelector(".go-live-mark")).toBeNull();
    expect(shapes(list)).toEqual(["circle", "path"]);
  });

  it("is redrawn in place when its state changes, and left alone when it does not", () => {
    const list = draw({ state: "blocked" });
    const before = headOf(list);
    checklist.refresh(list, { rows: rowsOf, statuses: ["done", "done"], problems: ["", ""], final: { state: "blocked" } });
    expect(headOf(list)).toBe(before);
    checklist.refresh(list, { rows: rowsOf, statuses: ["done", "done"], problems: ["", ""], final: { state: "ready", onPress: () => {} } });
    expect(last(list).dataset.state).toBe("ready");
    expect(headOf(list)).not.toBe(before);
  });

  it("is ruled off from the step above it, and holds the mark where a step has its tag", () => {
    expect(ruleOf(".poll-admin-card .setup-final")).toContain("border-top:1px solid var(--md-sys-color-outline-variant);");
    const mark = ruleOf(".poll-admin-card .setup-final-head .go-live-mark");
    expect(mark).toContain("grid-column:4;");
    expect(mark).toContain("height:36px;");
    expect(mark).toContain("margin-block:-8px;");
  });

  it("replaces the header’s Continue set-up and Go Live line in both cards", () => {
    for (const card of ["manageCard.js", "adminCard.js"]) {
      const js = readFileSync("src/public/" + card, "utf8");
      expect(js, card).not.toContain("buildPublishStep");
      expect(js, card).not.toContain("card-publish-step");
      expect(js, card).toContain("final: readOnlyFinal()");
      expect(js.split("final: wizardFinal()").length - 1, card).toBe(2);
    }
  });
});

describe("the height of the set-up", () => {
  const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
  const ruleOf = (selector: string) => sheet.slice(sheet.indexOf(selector + "{")).split("}")[0]!;

  it("does not draw the card’s heading, nor a step’s question that its first control asks again, and keeps both for assistive technology", () => {
    const rule = ruleOf(".poll-admin-card :is(.setup-heading, .wizard-panel-heading.is-implied)");
    for (const part of ["position:absolute;", "width:1px;", "height:1px;", "overflow:hidden;", "clip-path:inset(50%);"]) expect(rule, part).toContain(part);
    expect(rule).not.toContain("display:none");
    expect(sheet).not.toContain(".card-readonly > .setup-heading");
    for (const card of ["manageCard.js", "adminCard.js"]) {
      const js = readFileSync("src/public/" + card, "utf8");
      expect(js, card).toContain('question: "How do people vote?", implied: true }');
      expect(js, card).toContain('question: "When can people vote?", implied: true }');
      expect(js, card).toContain('question: "What is your poll called?", implied: true }');
      expect(js, card).toContain('question: "What are the choices?", implied: true }');
      expect(js, card).toContain('question: "Who can vote?" }');
      expect(js.split("implied: true").length - 1, card).toBe(4);
      expect(js, card).toContain('if (st.implied) question.classList.add("is-implied");');
    }
  });

  it("makes a row 40px at least with 7px above and below, and 48px at least on a phone", () => {
    const head = ruleOf(".poll-admin-card .setup-row-head");
    expect(head).toContain("min-height:40px;");
    expect(head).toContain("padding:7px 12px;");
    const phone = sheet.slice(sheet.indexOf("/* On a phone a row keeps its three columns"));
    expect(phone.slice(0, phone.indexOf("}"))).toContain("min-height:48px; padding:7px 16px; align-content:center;");
  });

  it("shows only the first line of each closed row while a step is open, and leaves what to fix", () => {
    const closed = ".poll-admin-card .setup-list:has(> .setup-row.is-open) > .setup-row:not(.is-open) .setup-row-value";
    expect(ruleOf(closed + " > :not(:first-child)")).toContain("display:none;");
    const first = ruleOf(closed + " > :first-child");
    for (const part of ["overflow:hidden;", "white-space:nowrap;", "text-overflow:ellipsis;"]) expect(first, part).toContain(part);
    expect(sheet).not.toMatch(/:not\(\.is-open\)[^{]*\.setup-row-problem/);
  });

  it("writes the card's status line in the surface's text colour, black in Light", () => {
    for (const name of ["manage-card-m3.css", "admin-card-m3.css"]) {
      const css = readFileSync("src/public/" + name, "utf8");
      const rule = css.slice(css.indexOf(".poll-admin-card .card-status-line{"));
      expect(rule.slice(0, rule.indexOf("}")), name).toContain("color:var(--md-sys-color-on-surface);");
    }
  });

  it("puts the invitation timing line on the Invite button's line and draws nothing for an empty list of invitees", () => {
    const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
    expect(sheet).toContain(".poll-admin-card .invitees-add-actions > .invitees-timing{ flex:1 1 0; min-width:0; }");
    for (const card of ["manageCard.js", "adminCard.js"]) {
      const js = readFileSync("src/public/" + card, "utf8");
      expect(js, card).toContain("actions.append(capacity, timing, invite);");
      expect(js, card).toContain("panel.append(add, tally, waitingLine, list, pager);");
    }
    expect(sheet).toContain(".poll-admin-card .card-invitees-panel > .invitee-list:empty{ display:none; }");
    // An invitee's row keeps a quarter of the space it had above and below.
    expect(sheet).toContain(".poll-admin-card .invitee-list > .invitee-row{ min-height:0; padding:1px 0; }");
    expect(sheet).toContain("  .poll-admin-card .invitee-list > .invitee-row{ padding:2px 0; }");
  });

  it("puts the Voting Notes' label above its box, and keeps the Keywords' at the side (TWEAK36)", () => {
    const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
    expect(sheet).toContain(".poll-admin-card .m3-field--side-label.m3-field--poll-notes:is(*, :focus-within, .is-error) :is(.m3-field-box > .m3-field-label, .m3-row-heading){ grid-column:1 / -1; padding:0 0 4px; box-shadow:none; }");
    expect(sheet).toContain(".poll-admin-card .m3-field--side-label.m3-field--poll-notes :is(.wizard-notes, .m3-field-below){ grid-column:1 / -1; }");
  });

  it("lays the open Choices box's bar out as count, help or error, then Done (TWEAK37)", () => {
    const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
    expect(sheet).toContain(".poll-admin-card .choices-done-row > .m3-field-below > .m3-field-counter{ order:-1; flex:none; }");
    expect(sheet).toContain(".poll-admin-card .choices-done-row > .m3-field-below > .m3-field-support{ flex:1 1 auto; min-width:0; margin:0; text-align:center; }");
  });

  it("makes the invitees' address box 80% of its three rows' height (TWEAK38)", () => {
    const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
    expect(sheet).toContain(".poll-admin-card textarea.invitees-input{ min-height:0; height:calc(0.8 * (3 * var(--md-sys-typescale-body-medium-line-height) + 22px)); }");
    expect(sheet).toContain("  .poll-admin-card textarea.invitees-input{ height:calc(0.8 * (3 * var(--md-sys-typescale-body-large-line-height) + 34px)); }");
  });

  it("draws the rich text editor with a short toolbar and its bar at the foot (TWEAK34)", () => {
    const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
    expect(sheet).toContain(".poll-admin-card .notes-editor > .notes-editor-toolbar > .notes-editor-mark{ min-height:24px; }");
    expect(sheet).toContain(".poll-admin-card .notes-editor > .notes-editor-bar{ top:auto; bottom:0;");
    expect(sheet).toContain(".poll-admin-card .notes-editor-bar > .notes-editor-counter{ padding:0; text-align:left; color:inherit; }");
  });

  it("starts the header's state level with the tops of the icons' glyphs, with or without a hint (TWEAK33)", () => {
    const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
    expect(sheet).toContain(".poll-admin-card .card-readonly-header > .card-state{ align-self:start; padding-top:5px; }");
    expect(sheet).toContain(".poll-admin-card .card-readonly-header > .card-actions{ align-self:start; }");
    expect(sheet).toContain("  .poll-admin-card .card-readonly-header > .card-state{ padding-top:6.5px; }");
  });

  it("lets a status that only confirms a save leave the card by itself, and no other", () => {
    expect(checklist.statusPasses("Saved.")).toBe(true);
    for (const message of ["", "Could not save.", "Your poll is no longer being edited in this tab.", "Your poll is being edited."]) {
      expect(checklist.statusPasses(message), message).toBe(false);
    }
    expect(checklist.STATUS_PASSING_MS).toBe(5000);
    expect(checklist.statusPassingMs("Saved.")).toBe(5000);
    expect(checklist.statusPassingMs("Could not save.")).toBe(0);
    expect(checklist.statusPassingMs("")).toBe(0);
    // A new poll's greeting stays longer, and leaves too.
    expect(checklist.NEW_POLL_STATUS).toBe("This is your new poll. Proceed through every step below to complete the Set Up.");
    // The greeting is no status line any more: it is a box of its own, shown for NEW_POLL_STATUS_MS.
    expect(checklist.statusPassingMs(checklist.NEW_POLL_STATUS)).toBe(0);
    expect(checklist.NEW_POLL_STATUS_MS).toBe(10000);
    const sheet0 = () => readFileSync("src/public/setup-checklist-m3.css", "utf8");
    let closed = 0;
    const box = checklist.greeting(() => { closed += 1; });
    expect(box.className).toBe("setup-greeting");
    expect(box.getAttribute("role")).toBe("status");
    expect(box.hidden).toBe(true);
    expect(box.querySelector(".setup-greeting-text").textContent).toBe(checklist.NEW_POLL_STATUS);
    const x = box.querySelector("button.setup-greeting-close");
    expect(x.getAttribute("aria-label")).toBe("Close");
    // The card's Close X, not a letter (TWEAK35).
    expect(x.textContent).toBe("");
    expect(x.querySelector("svg path").getAttribute("d")).toBe("M6 6l12 12M18 6L6 18");
    expect(sheet0()).toContain(".poll-admin-card .setup-greeting-close{ order:-1; align-self:flex-end;");
    expect(sheet0()).toContain("  line-height:calc(var(--md-sys-typescale-body-medium-line-height) - 2px);");
    expect(sheet0()).toContain("  padding:10px 6px 10px 14px;");
    x.click();
    expect(closed).toBe(1);
    // Any other control of the card sends it away early (TWEAK27); its own X and plain text do not count.
    const holder = box.ownerDocument.createElement("div");
    holder.innerHTML = '<button type="button"><span>Who</span></button><input><p>Text</p>';
    holder.append(box);
    const pressOn = (target: Element) => checklist.pressesControl({ target }, box);
    expect(pressOn(holder.querySelector("span")!)).toBe(true);
    expect(pressOn(holder.querySelector("input")!)).toBe(true);
    expect(pressOn(holder.querySelector("p")!)).toBe(false);
    expect(pressOn(x)).toBe(false);
    // Another message in the same box (TWEAK30).
    expect(checklist.greeting(() => {}, "Gone.").querySelector(".setup-greeting-text").textContent).toBe("Gone.");
    const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
    const greetingRule = sheet.slice(sheet.indexOf(".poll-admin-card > .setup-greeting{"));
    expect(greetingRule.slice(0, greetingRule.indexOf("}"))).toContain("background:var(--md-sys-color-inverse-surface);");
    expect(sheet).toContain(".poll-admin-card:has(> .setup-greeting:not([hidden])){ position:relative; }");
    for (const card of ["manageCard.js", "adminCard.js"]) {
      const js = readFileSync("src/public/" + card, "utf8");
      expect(js, card).toContain("if (passingMs) statusTimer = setTimeout(() => showStatus(\"\"), passingMs);");
      expect(js, card).toContain("clearTimeout(statusTimer);");
    }
  });
});

describe("the open row as one block", () => {
  it("tints the step a shade paler than its head, between two bars and over a line in the tint's dark shade", () => {
    const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
    const block = sheet.slice(sheet.indexOf("/* ---------- The open row as one block ----------"));
    expect(block).toContain(".poll-admin-card .setup-row.is-open{ border-block:4px solid var(--crowdpoll-color-on-light-control); }");
    expect(block).toContain(".poll-admin-card .setup-row.is-open + .setup-row{ border-top:0; }");
    const body = block.slice(block.indexOf(".poll-admin-card .setup-row.is-open > .setup-row-body{")).split("}")[0];
    expect(body).toContain("border-top-color:var(--crowdpoll-color-on-light-control);");
    expect(body).toContain("background:var(--crowdpoll-color-light-control-alt-bg);");
    expect(body).not.toContain("background:var(--crowdpoll-color-light-control);");
    const tokens = readFileSync("src/public/m3-tokens.css", "utf8");
    expect(tokens).toContain("--crowdpoll-color-light-control-alt-bg:var(--crowdpoll-green-5-percent);");
  });

  it("leaves the step's controls on the card's own colour", () => {
    const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
    const rule = sheet.slice(sheet.indexOf(".poll-admin-card .setup-row-body :is(.wizard-option-group, .wizard-who-section, .m3-field-box,")).split("}")[0];
    expect(rule).toContain(".m3-field--side-label :is(.wizard-notes, .wizard-keywords)");
    expect(rule).toContain("background:var(--paper-raised);");
    for (const card of ["manage-card-m3.css", "admin-card-m3.css"]) {
      expect(readFileSync("src/public/" + card, "utf8"), card).toContain(".poll-admin-card .wizard-who-section{");
    }
  });
});

describe("the card in Dark", () => {
  it("takes the Light colours in its row and in the phone's dialog, with the values its row uses", () => {
    const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
    // The sheet names its white and black by tokens that are white and black in both schemes (TWEAK13).
    const rule = sheet.slice(sheet.indexOf(':root[data-theme="dark"] :is(.card-dialog, .poll-admin-card){')).split("}")[0]!
      .replaceAll("var(--crowdpoll-color-on-control)", "#FFFFFF")
      .replaceAll("var(--crowdpoll-color-on-alternate-control)", "#000000");
    expect(rule).toContain("color-scheme:light;");
    expect(rule).toContain("--crowdpoll-color-light-control-alt-bg:var(--crowdpoll-green-5-percent);");
    for (const search of ["manage-search-m3.css", "admin-search-m3.css"]) {
      const css = readFileSync("src/public/" + search, "utf8");
      const row = css.slice(css.indexOf(':root[data-theme="dark"] :is(.admin-result:nth-child(even), .admin-result.admin-result--open){')).split("}")[0]!;
      const declarations = row.slice(row.indexOf("{") + 1).split(";").map((d) => d.trim()).filter(Boolean);
      expect(declarations.length, search).toBeGreaterThan(5);
      for (const declaration of declarations) expect(rule, search).toContain(declaration + ";");
    }
  });
});

describe("the open Invitees panel (TWEAK15)", () => {
  const sheet = readFileSync("src/public/setup-checklist-m3.css", "utf8");
  it("puts the count at the left of the Invite button's line, the counts by status 4px under it", () => {
    expect(sheet).toContain(".poll-admin-card .invitees-add-actions > .invitees-capacity{ margin-right:auto; text-align:left; }");
    expect(sheet).toContain(".poll-admin-card .card-invitees-panel > .invitees-add + .invitee-counts{ margin-top:-8px; }");
    expect(sheet).toMatch(/@media \(max-width: 640px\)\{\s*\.poll-admin-card \.card-invitees-panel > \.invitees-add \+ \.invitee-counts\{ margin-top:-12px; \}/);
  });
});
