/**
 * Inviting people while a poll is set up: the Invitees panel inside the row after Go Live, when the emails go out, and what Go Live
 * says and asks. Once on the administrator's page, once on any other creator's.
 */
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll, polls } from "./helpers/poll-fixtures.js";
import { openPage, type BrowserPage } from "./helpers/browser.js";

const ADMIN = "setup-invitees-admin@example.com";
const PAGES = [
  { who: "an administrator", html: "admin.html", url: "http://localhost/admin", card: "adminCard.js", list: "adminList.js" },
  { who: "a creator", html: "manage.html", url: "http://localhost/manage", card: "manageCard.js", list: "manageList.js" }
] as const;
const ALL = [1, 2, 3, 4, 5];
const CHOICES = [{ id: "c1", label: "Cakes", position: 0 }, { id: "c2", label: "Cookies", position: 1 }];
const INVITE_ONLY = { pollVisibility: "Private Poll", pollSharingMode: "Invitation Only", voterCountLimit: 20 } as const;

interface Sent {
  method: string;
  url: string;
  body: Record<string, unknown> | null;
}

for (const pageKind of PAGES) {
  describe(`inviting during set-up, for ${pageKind.who}`, () => {
    let ctx: TestContext;
    let cookie = "";
    let userId = "";
    let page: BrowserPage | null = null;
    let sent: Sent[] = [];

    beforeAll(async () => {
      ctx = await startTestContext({ ENV_ADMINS: ADMIN, ENV_POLL_ADMIN_PAGE_REFRESH_INTERVAL: "60000" });
      const session = await forgeSession(ctx, pageKind.who === "an administrator" ? ADMIN : "setup-invitees-creator@example.com");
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

    async function openPageWith(overrides?: Parameters<typeof makePoll>[0]): Promise<BrowserPage> {
      if (overrides) {
        const poll = makePoll({ title: "Bake sale", choices: CHOICES, pollState: "INITIALIZED", setupStepsSeen: ALL, ...overrides });
        await polls(ctx).insertOne(poll);
        await ctx.db.updateTable("polls").set({ created_by_id: userId }).where("id", "=", poll._id).execute();
      }
      const p = await openPage(ctx, pageKind.html, {
        cookie,
        url: pageKind.url,
        scripts: ["m3-ripple.js", "app.js", "notesEditor.js", "discardDialog.js", "setupChecklist.js", pageKind.card, pageKind.list]
      });
      p.window.HTMLElement.prototype.scrollIntoView = () => {};
      const real = p.window.fetch;
      p.window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        sent.push({ method: (init?.method ?? "GET").toUpperCase(), url, body: typeof init?.body === "string" ? JSON.parse(init.body) : null });
        return real(input, init);
      }) as typeof fetch;
      page = p;
      await p.settle(100);
      return p;
    }
    /** Opens the seeded poll's wizard at step `n`. */
    async function editAt(p: BrowserPage, n: number) {
      const row = p.document.querySelector<HTMLButtonElement>("#pollList .admin-result-row")!;
      if (row.getAttribute("aria-expanded") !== "true") row.click();
      await p.settle(50);
      p.document.querySelector<HTMLElement>(`#pollList .setup-row[data-step="${n}"] > button.setup-row-head`)!.click();
      await p.settle(300);
    }

    const wizard = (p: BrowserPage) => p.document.querySelector<HTMLElement>(".poll-admin-card")!;
    const panel = (p: BrowserPage) => wizard(p).querySelector<HTMLElement>(".card-invitees-panel");
    const inviteRow = (p: BrowserPage) => wizard(p).querySelector<HTMLElement>('li.setup-row--after[data-step="6"]');
    const inviteLines = (p: BrowserPage) => Array.from(inviteRow(p)!.querySelectorAll(".setup-row-head .setup-row-line")).map((line) => line.textContent);
    /** Opens row `n` of the open wizard; 6 is the row after Go Live, which holds the Invitees panel. */
    async function openStep(p: BrowserPage, n: number) {
      const head = wizard(p).querySelector<HTMLButtonElement>(`.setup-row[data-step="${n}"] > button.setup-row-head`)!;
      if (head.getAttribute("aria-expanded") !== "true") head.click();
      await p.settle(200);
    }
    const primary = (p: BrowserPage) => wizard(p).querySelector<HTMLButtonElement>(".wizard-primary")!;
    const goLiveRow = (p: BrowserPage) => wizard(p).querySelector<HTMLButtonElement>(".setup-final > button.setup-go-live")!;
    const goLiveWords = (p: BrowserPage) => goLiveRow(p).querySelector(".setup-row-line")!.textContent;
    const emails = (p: BrowserPage) => Array.from(wizard(p).querySelectorAll(".invitee-row .invitee-email")).map((node) => node.textContent);
    const posts = () => sent.filter((request) => request.method === "POST");
    async function pick(p: BrowserPage, value: string) {
      const input = wizard(p).querySelector<HTMLInputElement>(`input[name^="who-"][value="${value}"]`)!;
      input.checked = true;
      input.dispatchEvent(new p.window.Event("change", { bubbles: true }));
      await p.settle(100);
    }
    async function invite(p: BrowserPage, text: string) {
      await openStep(p, 6);
      const input = panel(p)!.querySelector<HTMLTextAreaElement>(".invitees-input")!;
      input.value = text;
      input.dispatchEvent(new p.window.Event("input", { bubbles: true }));
      panel(p)!.querySelector<HTMLButtonElement>(".invitees-invite-btn")!.click();
      await p.settle(500);
    }
    /** Closes every row of a finished draft: its last row, then Finish set-up. */
    async function closeRows(p: BrowserPage) {
      wizard(p).querySelector<HTMLElement>('.setup-row[data-step="5"] > button.setup-row-head')!.click();
      await p.settle(100);
      wizard(p).querySelector<HTMLButtonElement>(".wizard-finish-later")!.click();
      await p.settle(400);
    }

    it("adds a row after Go Live for Only people you invite, with the Invitees panel in it, and for no other option", async () => {
      const p = await openPageWith();
      await p.click("#createPollBtn");
      await p.settle(300);
      expect(inviteRow(p)).toBeNull();
      await pick(p, "invite");
      // Step 1 no longer holds the panel.
      expect(panel(p)).toBeNull();
      const row = inviteRow(p)!;
      expect(row.previousElementSibling!.classList.contains("setup-final")).toBe(true);
      expect(row.nextElementSibling).toBeNull();
      expect(row.querySelector(".setup-row-name")!.textContent).toBe("Invitees");
      expect(inviteLines(p)).toEqual(["Enter email addresses", 'You may do this after "Go Live".']);
      expect(row.querySelector(".setup-row-icon")!.getAttribute("data-status")).toBe("needs-input");
      expect(row.querySelector(".setup-tag")!.textContent).toBe("Needs input");
      expect(row.querySelector(".setup-row-head")!.hasAttribute("aria-disabled")).toBe(false);
      await openStep(p, 6);
      const shown = panel(p)!;
      expect(shown.closest(".setup-row")!.getAttribute("data-step")).toBe("6");
      for (const part of [".invitees-input", ".invitees-invite-btn", ".invitee-list"]) expect(shown.querySelector(part), part).not.toBeNull();
      expect(shown.querySelector<HTMLElement>(".invitees-add")!.hidden).toBe(false);
      expect(wizard(p).querySelector(".wizard-step-nav")).toBeNull();
      await openStep(p, 1);
      expect(panel(p)).toBeNull();
      await pick(p, "link");
      expect(inviteRow(p)).toBeNull();
      await pick(p, "public");
      expect(inviteRow(p)).toBeNull();
    });

    it("lists the invitations by status on the row once somebody is invited, with a tick and no tag", async () => {
      const p = await openPageWith({ ...INVITE_ONLY });
      await editAt(p, 1);
      await invite(p, "ann@example.com, bob@example.com");
      expect(inviteLines(p)).toEqual(["2 Waiting"]);
      expect(inviteRow(p)!.dataset.status).toBe("done");
      expect(inviteRow(p)!.querySelector(".setup-row-icon")!.getAttribute("data-status")).toBe("done");
      expect(inviteRow(p)!.querySelector(".setup-tag")).toBeNull();
      // Its own head closes it, without a save.
      const from = posts().length;
      inviteRow(p)!.querySelector<HTMLButtonElement>("button.setup-row-head")!.click();
      await p.settle(200);
      expect(wizard(p).querySelector(".setup-row.is-open")).toBeNull();
      expect(posts().slice(from).filter((request) => !request.url.endsWith("/heartbeat"))).toEqual([]);
    });

    it("says under the box that the invitations are emailed when voting starts, with the date of a scheduled poll", async () => {
      const p = await openPageWith({ ...INVITE_ONLY });
      await editAt(p, 1);
      await openStep(p, 6);
      const timing = () => panel(p)!.querySelector(".invitees-timing")!;
      expect(timing().textContent).toBe("Invitations are emailed when voting starts.");
      // On the Invite button's own line, before it, under the box.
      expect(timing().nextElementSibling!.classList.contains("invitees-invite-btn")).toBe(true);
      expect(timing().closest(".invitees-add-actions")!.previousElementSibling!.classList.contains("invitees-input")).toBe(true);

      page?.close();
      await polls(ctx).deleteMany({});
      const start = new Date(Date.now() + 3 * 86_400_000);
      const scheduled = await openPageWith({ ...INVITE_ONLY, startAt: start });
      await editAt(scheduled, 1);
      await openStep(scheduled, 6);
      const text = panel(scheduled)!.querySelector(".invitees-timing")!.textContent!;
      expect(text.startsWith("Invitations are emailed when voting starts, ")).toBe(true);
      expect(text).toContain(start.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }));
    });

    it("saves the draft before the first invitee is added, keeps the wizard open, lists the address and sends no email", async () => {
      const p = await openPageWith();
      await p.click("#createPollBtn");
      await p.settle(300);
      await pick(p, "invite");
      const pid = wizard(p).dataset.pid!;
      const mailsBefore = ctx.sent.length;
      const from = posts().length;
      await invite(p, "ann@example.com");
      const made = posts().slice(from).filter((request) => !request.url.endsWith("/heartbeat"));
      expect(made.map((request) => request.url.split("/").pop())).toEqual(["save", "invitees"]);
      expect(made[0]!.body).toMatchObject({ keepSession: true, pollVisibility: "Private Poll", pollSharingMode: "Invitation Only" });
      expect(made[1]!.body).toMatchObject({ add: "ann@example.com" });
      expect(wizard(p)).not.toBeNull();
      expect(wizard(p).querySelector<HTMLElement>(".setup-row.is-open")!.dataset.step).toBe("6");
      expect(emails(p)).toEqual(["ann@example.com"]);
      expect(ctx.sent.length).toBe(mailsBefore);
      const stored = (await polls(ctx).findOne({ _id: pid }))!;
      expect(stored.pollState).toBe("EDITING");
      expect(stored.setupStepsSeen).toEqual([]);

      // A second address needs no second save.
      const again = posts().length;
      await invite(p, "bob@example.com");
      expect(posts().slice(again).filter((request) => request.url.endsWith("/save"))).toEqual([]);
      expect(emails(p)).toEqual(["ann@example.com", "bob@example.com"]);
    });

    it("names no count of the people Go Live invites (TWEAK13)", async () => {
      const p = await openPageWith({ ...INVITE_ONLY });
      await editAt(p, 1);
      await invite(p, "ann@example.com, bob@example.com\ncat@example.com");
      expect(emails(p)).toHaveLength(3);
      await closeRows(p);
      expect(goLiveWords(p)).toBe('Final step: Click "Go Live"');
      expect(Array.from(goLiveRow(p).querySelectorAll(".setup-row-line")).map((node) => node.textContent))
        .toEqual(['Final step: Click "Go Live"', "You may come back later to do this."]);
      expect(goLiveRow(p).getAttribute("aria-label")).toMatch(/^Go Live: /);
      expect(wizard(p).querySelector(".wizard-primary")).toBeNull();
    });

    it("goes live with nobody invited without asking, then asks for addresses in the row and the hint (TWEAK07)", async () => {
      const p = await openPageWith({ ...INVITE_ONLY });
      await editAt(p, 1);
      const pid = wizard(p).dataset.pid!;
      await closeRows(p);
      expect(goLiveWords(p)).toBe('Final step: Click "Go Live"');
      goLiveRow(p).click();
      await p.settle(500);
      expect(p.document.querySelector('.modal[role="alertdialog"]')).toBeNull();
      expect(sent.some((request) => request.url.endsWith("/publish"))).toBe(true);
      expect(p.document.querySelector(".poll-admin-card--new")).toBeNull();
      expect(["EDITING", "INITIALIZED"]).not.toContain((await polls(ctx).findOne({ _id: pid }))!.pollState);
    });

    it("shows no panel and a plain Go Live for a poll that is not invitation-only", async () => {
      const p = await openPageWith({ pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link" });
      await editAt(p, 1);
      expect(panel(p)).toBeNull();
      expect(inviteRow(p)).toBeNull();
      const pid = wizard(p).dataset.pid!;
      await closeRows(p);
      expect(goLiveWords(p)).toBe('Final step: Click "Go Live"');
      goLiveRow(p).click();
      await p.settle(500);
      expect(p.document.querySelector('.modal[role="alertdialog"]')).toBeNull();
      expect(p.document.querySelector(".poll-admin-card--new")).toBeNull();
      expect(["EDITING", "INITIALIZED"]).not.toContain((await polls(ctx).findOne({ _id: pid }))!.pollState);
    });

    it("keeps the invitees when the audience is changed away, and shows the same list when it is chosen again", async () => {
      const p = await openPageWith({ ...INVITE_ONLY });
      await editAt(p, 1);
      await invite(p, "ann@example.com, bob@example.com");
      const pid = wizard(p).dataset.pid!;
      const from = sent.length;
      await openStep(p, 1);
      await pick(p, "link");
      expect(inviteRow(p)).toBeNull();
      await pick(p, "invite");
      expect(inviteLines(p)).toEqual(["2 Waiting"]);
      await openStep(p, 6);
      expect(emails(p)).toEqual(["ann@example.com", "bob@example.com"]);
      const requests = sent.slice(from).filter((request) => request.method !== "GET" && !request.url.endsWith("/heartbeat"));
      expect(requests).toEqual([]);
      expect(await ctx.db.selectFrom("poll_invitations").select("email").where("poll_id", "=", pid).execute()).toHaveLength(2);
    });

    it("asks a poll that has gone live with another audience to save the change before inviting", async () => {
      const p = await openPageWith({ pollState: "OPEN", pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link" });
      await editAt(p, 1);
      await pick(p, "invite");
      await openStep(p, 6);
      expect(panel(p)).toBeNull();
      expect(wizard(p).querySelector(".setup-invite-save-first")!.textContent).toBe("Save this change, then invite people.");
    });
  });
}

describe("the Invitees row of a live poll with nobody invited (TWEAK07)", () => {
  for (const name of ["adminCard.js", "manageCard.js"]) {
    const js = readFileSync("src/public/" + name, "utf8");

    it(name + ": says when addresses may be added, before and after Go Live", () => {
      expect(js).toContain(`return ["Enter email addresses", isWizardPoll() ? 'You may do this after "Go Live".' : "You may come back later to do this."];`);
    });

    it(name + ": puts the last thing to do in the live poll's hint", () => {
      expect(js).toContain('return showsInvitees() && invitedCount() === 0 ? "Final step: add email addresses to Invite participants." : "Click a step below to make a change";');
      expect(js).toContain('header.appendChild(el("p", "card-state-hint", stateHint()));');
      // Inviting from the open row updates the hint with the row.
      const refresh = js.slice(js.indexOf("function refreshInviteRow"), js.indexOf("function showsInvitees"));
      expect(refresh).toContain("hint.textContent = stateHint();");
    });

    it(name + ": closes the read view's open Invitees row with Cancel or OK", () => {
      expect(js).toContain("foot: inviteOpen && showsInvitees() ? readOnlyInviteFooter() : null");
      const footer = js.slice(js.indexOf("function readOnlyInviteFooter"), js.indexOf("function readOnlyInviteBlock"));
      expect(footer).toContain('footerButton("btn-header-ghost wizard-cancel", "Cancel",');
      expect(footer).toContain('footerButton("btn-header-ghost wizard-finish-later", "OK",');
      expect(footer).toContain("inviteOpen = false;");
    });

    it(name + ": goes live without the Nobody is invited yet question", () => {
      expect(js).not.toContain("Nobody is invited yet");
      expect(js).toContain("return wizard.step !== 0;");
    });
  }
});
