/**
 * The poll card's read-only face as a list of settings rows, and the wizard of a poll that has gone live: once on the
 * administrator's page, once on any other creator's.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll, polls } from "./helpers/poll-fixtures.js";
import { openPage, type BrowserPage } from "./helpers/browser.js";

const ADMIN = "setup-read-view-admin@example.com";
const PAGES = [
  { who: "an administrator", html: "admin.html", url: "http://localhost/admin", card: "adminCard.js", list: "adminList.js" },
  { who: "a creator", html: "manage.html", url: "http://localhost/manage", card: "manageCard.js", list: "manageList.js" }
] as const;
const ALL = [1, 2, 3, 4, 5];
const CHOICES = [{ id: "c1", label: "Cakes", position: 0 }, { id: "c2", label: "Cookies", position: 1 }];

for (const pageKind of PAGES) {
  describe(`the read-only face, for ${pageKind.who}`, () => {
    let ctx: TestContext;
    let cookie = "";
    let userId = "";
    let page: BrowserPage | null = null;
    let sent: { method: string; url: string }[] = [];

    beforeAll(async () => {
      ctx = await startTestContext({ ENV_ADMINS: ADMIN, ENV_POLL_ADMIN_PAGE_REFRESH_INTERVAL: "60000" });
      const session = await forgeSession(ctx, pageKind.who === "an administrator" ? ADMIN : "setup-read-view-creator@example.com");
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
      await polls(ctx).deleteMany({});
    });

    /** Seeds one poll of the signed-in user and opens the page; a list of one opens its only row. */
    async function openWith(overrides: Parameters<typeof makePoll>[0]): Promise<BrowserPage> {
      const poll = makePoll({ title: "Bake sale", choices: CHOICES, ...overrides });
      await polls(ctx).insertOne(poll);
      await ctx.db.updateTable("polls").set({ created_by_id: userId }).where("id", "=", poll._id).execute();
      const p = await openPage(ctx, pageKind.html, {
        cookie,
        url: pageKind.url,
        scripts: ["m3-ripple.js", "app.js", "notesEditor.js", "discardDialog.js", "setupChecklist.js", pageKind.card, pageKind.list]
      });
      p.window.HTMLElement.prototype.scrollIntoView = () => {};
      const real = p.window.fetch;
      p.window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        sent.push({ method: (init?.method ?? "GET").toUpperCase(), url });
        return real(input, init);
      }) as typeof fetch;
      page = p;
      await p.settle(100);
      const row = p.document.querySelector<HTMLButtonElement>("#pollList .admin-result-row")!;
      if (row.getAttribute("aria-expanded") !== "true") row.click();
      await p.settle(50);
      return p;
    }

    const card = (p: BrowserPage) => p.document.querySelector<HTMLElement>("#pollList .poll-admin-card")!;
    const rows = (p: BrowserPage) => Array.from(card(p).querySelectorAll<HTMLElement>("ol.setup-list > li.setup-row"));
    const head = (row: HTMLElement) => row.querySelector<HTMLElement>(".setup-row-head")!;
    const valueLines = (p: BrowserPage) =>
      rows(p).map((row) => Array.from(row.querySelectorAll(".setup-row-head .setup-row-line")).map((line) => line.textContent));
    const openStep = (p: BrowserPage) => card(p).querySelector<HTMLElement>(".setup-row.is-open")?.dataset.step ?? null;
    const footerButtons = (p: BrowserPage) =>
      Array.from(card(p).querySelectorAll<HTMLButtonElement>(".wizard-footer button, .wizard-step-nav button")).map((button) => button.textContent);

    for (const state of ["INITIALIZED", "OPEN", "CLOSED"] as const) {
      it(`shows a poll that is ${state} as five rows with their values, and no summary paragraph`, async () => {
        const p = await openWith({ pollState: state, setupStepsSeen: state === "INITIALIZED" ? [1, 2] : ALL });
        expect(card(p).classList.contains("poll-admin-card--new")).toBe(false);
        expect(rows(p).map((row) => row.querySelector(".setup-row-name")!.textContent)).toEqual(["Who", "Title", "Choices", "How", "When"]);
        for (const lines of valueLines(p)) expect(lines.length).toBeGreaterThan(0);
        expect(valueLines(p)[1]![0]).toBe("Bake sale");
        expect(valueLines(p)[2]![0]).toBe("Cakes, Cookies");
        expect(card(p).querySelector(".wizard-summary")).toBeNull();
        expect(card(p).querySelector(".setup-row-body")).toBeNull();
        const last = card(p).querySelector<HTMLElement>("ol.setup-list > li:last-child")!;
        expect(last.className).toBe("setup-final");
        expect(last.dataset.state).toBe(state === "INITIALIZED" ? "blocked" : "live");
        if (state !== "INITIALIZED") expect(last.textContent).toBe("Go LiveYour poll is live.");
        // Only a poll still being set up carries a status on each row, and a Done row shows it with its tick alone.
        expect(Array.from(card(p).querySelectorAll(".setup-tag")).map((tag) => tag.textContent)).toEqual(
          state === "INITIALIZED" ? ["Default", "Default", "Default"] : []
        );
      });
    }

    it("tells the owner of a live poll, under its state, to click a setting, and says nothing on a poll that is not live", async () => {
      const live = await openWith({ pollState: "OPEN", setupStepsSeen: ALL });
      const header = card(live).querySelector<HTMLElement>(".card-readonly-header")!;
      expect(header.querySelector(".card-state .card-state-value")!.textContent).toBe("Voting has started");
      // The header's own child, not the state's: inside the state it widened it and pushed the icons to a second line.
      expect(header.querySelector(":scope > p.card-state-hint")!.textContent).toBe("Click a step below to make a change");
      expect(header.querySelector(".card-state .card-state-hint")).toBeNull();
      // TWEAK19: the five steps of a live poll carry the tick, as Go Live does.
      const steps = Array.from(card(live).querySelectorAll<HTMLElement>(".card-readonly .setup-row")).filter((row) => Number(row.dataset.step) <= 5);
      expect(steps.map((row) => row.querySelector(".setup-row-icon")?.getAttribute("data-status"))).toEqual(["done", "done", "done", "done", "done"]);
      live.close();
      page = null;
      await polls(ctx).deleteMany({});
      const draft = await openWith({ pollState: "INITIALIZED", setupStepsSeen: [1, 2] });
      expect(card(draft).querySelector(".card-state-hint")).toBeNull();
    });

    it("makes a row whose step can still change a button that opens the wizard there, and leaves the others as text", async () => {
      const p = await openWith({ pollState: "CLOSED", setupStepsSeen: ALL, endAt: new Date(Date.now() - 86_400_000) });
      expect(rows(p).map((row) => head(row).tagName)).toEqual(["BUTTON", "BUTTON", "BUTTON", "BUTTON", "DIV"]);
      head(rows(p)[4]!).click();
      await p.settle(150);
      expect(card(p).classList.contains("poll-admin-card--new")).toBe(false);
      head(rows(p)[2]!).click();
      await p.settle(200);
      expect(card(p).classList.contains("poll-admin-card--new")).toBe(true);
      expect(openStep(p)).toBe("3");
    });

    it("offers Continue set-up, which opens the first row that is not Done, a Default one included", async () => {
      const p = await openWith({ pollState: "INITIALIZED", setupStepsSeen: [1, 2, 3] });
      expect(rows(p).map((row) => row.dataset.status)).toEqual(["done", "done", "done", "default", "default"]);
      // The card's state names the first step that is not Done.
      expect(card(p).querySelector(".card-readonly-header .card-state-value")!.textContent).toBe('NEXT: complete the "How" step below');
      expect(card(p).querySelector(".card-publish-step")).toBeNull();
      expect(card(p).querySelector(".setup-go-live")).toBeNull();
      const go = card(p).querySelector<HTMLButtonElement>(".setup-final > button.card-continue-setup")!;
      const words = go.querySelector(".setup-row-problem")!.textContent;
      expect(go.querySelector(".setup-row-icon")!.getAttribute("data-status")).toBe("problem");
      go.click();
      await p.settle(200);
      expect(card(p).classList.contains("poll-admin-card--new")).toBe(true);
      expect(openStep(p)).toBe("4");
      expect(words).toBe("Complete all the steps above");
    });

    it("offers Go Live, and no Continue set-up, once every row is Done", async () => {
      const p = await openWith({ pollState: "INITIALIZED", setupStepsSeen: ALL });
      expect(rows(p).map((row) => row.dataset.status)).toEqual(["done", "done", "done", "done", "done"]);
      expect(card(p).querySelector(".card-readonly-header .card-state-value")!.textContent).toBe('NEXT: complete the "Go Live" step below');
      expect(card(p).querySelector(".card-continue-setup")).toBeNull();
      const live = card(p).querySelector<HTMLButtonElement>(".setup-final > button.setup-go-live")!;
      expect(live.querySelector(".setup-row-line")!.textContent).toBe('Final step: Click "Go Live"');
      expect(live.querySelector("svg.go-live-mark")).not.toBeNull();
    });

    it("opens a poll that has gone live with five Done rows, all of them reachable, and moves between them without a request", async () => {
      const p = await openWith({ pollState: "OPEN", setupStepsSeen: ALL });
      head(rows(p)[1]!).click();
      await p.settle(200);
      expect(openStep(p)).toBe("2");
      // Every step of a poll that has gone live is Done, and its rows show the tick (TWEAK19).
      expect(rows(p).map((row) => row.dataset.status)).toEqual(["done", "done", "done", "done", "done"]);
      for (const row of rows(p)) expect(head(row).hasAttribute("aria-disabled")).toBe(false);
      expect(footerButtons(p)).toEqual(["Previous", "Next Step: Choices", "Cancel", "OK"]);
      expect(card(p).querySelector<HTMLButtonElement>(".wizard-next")!.getAttribute("aria-label")).toBe("Go to Choices");
      expect(card(p).querySelectorAll(".btn-header-primary").length).toBe(1);

      const before = sent.length;
      card(p).querySelector<HTMLButtonElement>(".wizard-next")!.click();
      await p.settle(100);
      expect(openStep(p)).toBe("3");
      card(p).querySelector<HTMLButtonElement>(".wizard-prev")!.click();
      await p.settle(100);
      card(p).querySelector<HTMLButtonElement>(".wizard-prev")!.click();
      await p.settle(100);
      expect(openStep(p)).toBe("1");
      head(rows(p)[4]!).click();
      await p.settle(100);
      expect(openStep(p)).toBe("5");
      const lastNext = card(p).querySelector<HTMLButtonElement>(".wizard-next")!;
      expect(lastNext.textContent).toBe("Next Step");
      expect(lastNext.disabled).toBe(true);
      expect(sent.slice(before).filter((request) => request.method !== "GET" && !request.url.endsWith("/heartbeat"))).toEqual([]);
    });

    it("is left alone by a list refresh that changes nothing, and keeps the focus on its control when something changed", async () => {
      const p = await openWith({ pollState: "INITIALIZED", setupStepsSeen: [1, 2, 3] });
      const pid = card(p).dataset.pid!;
      const list = (await request(ctx.app).get("/api/admin/polls").set("Cookie", cookie)).body.polls as { pid: string }[];
      const poll = list.find((item) => item.pid === pid)!;
      type Card = { element: HTMLElement; update(poll: unknown): void };
      const { AdminCard } = p.window as unknown as { AdminCard: { create(poll: unknown, deps: unknown): Card } };
      let latched = false;
      const own = AdminCard.create(poll, { isLatched: () => latched });
      p.document.body.append(own.element);
      const rowHead = () => own.element.querySelector<HTMLElement>('.setup-row[data-step="4"] .setup-row-head')!;
      const control = (selector: string) => own.element.querySelector<HTMLElement>(selector)!;

      rowHead().focus();
      const drawn = rowHead();
      own.update({ ...poll });
      expect(rowHead()).toBe(drawn);
      expect(p.document.activeElement).toBe(drawn);

      own.update({ ...poll, title: "Cake sale" });
      expect(control(".setup-heading-title").textContent).toBe("Cake sale");
      expect(rowHead()).not.toBe(drawn);
      expect(p.document.activeElement).toBe(rowHead());

      for (const selector of [".actions-menu-trigger", ".card-delete-btn", ".card-close-btn", ".setup-final > button"]) {
        control(selector).focus();
        own.update({ ...poll, title: "After " + selector });
        expect(p.document.activeElement, selector).toBe(control(selector));
      }

      // While another card is edited the rows are plain text: the focus goes to the card's X.
      rowHead().focus();
      latched = true;
      own.update({ ...poll, title: "After .setup-final > button" });
      expect(rowHead().tagName).toBe("DIV");
      expect(p.document.activeElement).toBe(control(".card-close"));
    });

    it("words each row the same on the read-only face and in the wizard", async () => {
      const p = await openWith({
        pollState: "OPEN", setupStepsSeen: ALL, subtitle: "For the school", choiceMode: "Multiple-Choice Poll",
        voteMutability: "Mutable-Vote Poll", endAt: new Date(Date.now() + 5 * 86_400_000)
      });
      const read = valueLines(p);
      expect(read[1]).toEqual(["Bake sale", "For the school"]);
      head(rows(p)[0]!).click();
      await p.settle(200);
      expect(card(p).classList.contains("poll-admin-card--new")).toBe(true);
      expect(valueLines(p)).toEqual(read);
    });
  });
}
