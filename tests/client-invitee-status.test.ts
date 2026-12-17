/**
 * What the Invitees panel says about each invitation: its status and reason, the counts, when the waiting ones are
 * sent, and the fixing of an address that could not be reached. Once on the administrator's page, once on any other
 * creator's.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll, polls } from "./helpers/poll-fixtures.js";
import { openPage, type BrowserPage } from "./helpers/browser.js";
import { emailKeyOf } from "../src/auth/emailKey.js";

const ADMIN = "invitee-status-admin@example.com";
const PAGES = [
  { who: "an administrator", html: "admin.html", url: "http://localhost/admin", card: "adminCard.js", list: "adminList.js" },
  { who: "a creator", html: "manage.html", url: "http://localhost/manage", card: "manageCard.js", list: "manageList.js" }
] as const;
const INVITE_ONLY = { pollVisibility: "Private Poll", pollSharingMode: "Invitation Only", voterCountLimit: 20 } as const;
const DECLINED = "This address has asked not to receive invitations.";
const EVERYONE = ["waiting@x.com", "sent@x.com", "delivered@x.com", "seen@x.com", "opened@x.com", "voted@x.com", "bounced@x.com", "spam@x.com", "unsent@x.com", "declined@x.com"];

interface Sent {
  method: string;
  url: string;
  body: Record<string, unknown> | null;
}

for (const pageKind of PAGES) {
  describe(`invitation status, for ${pageKind.who}`, () => {
    let ctx: TestContext;
    let cookie = "";
    let userId = "";
    let page: BrowserPage | null = null;
    let sent: Sent[] = [];

    beforeAll(async () => {
      ctx = await startTestContext({ ENV_ADMINS: ADMIN, ENV_POLL_ADMIN_PAGE_REFRESH_INTERVAL: "60000", ENV_MAX_INVITATIONS_PER_DAY: "1" });
      const session = await forgeSession(ctx, pageKind.who === "an administrator" ? ADMIN : "invitee-status-creator@example.com");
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
      await ctx.db.deleteFrom("invitation_declines").execute();
      await ctx.db.deleteFrom("invitation_emails").execute();
    });

    async function seed(overrides: Parameters<typeof makePoll>[0] = {}): Promise<string> {
      const poll = makePoll({ title: "Bake sale", pollState: "OPEN", ...INVITE_ONLY, ...overrides });
      await polls(ctx).insertOne(poll);
      await ctx.db.updateTable("polls").set({ created_by_id: userId }).where("id", "=", poll._id).execute();
      return poll._id;
    }
    /** One invitee in each status, and one for each reason an invitation cannot be delivered. */
    async function seedEveryStatus(): Promise<string> {
      const pid = await seed({
        invitedVoterList: EVERYONE,
        currentVotes: [{ emailAddress: "voted@x.com", userName: "Vee", choiceIds: ["c1"], votedAt: new Date() }]
      });
      const then = new Date(Date.now() - 3 * 86_400_000);
      const set = (email: string, values: Record<string, unknown>) =>
        ctx.db.updateTable("poll_invitations").set(values).where("poll_id", "=", pid).where("email", "=", email).execute();
      await set("sent@x.com", { sent_at: then });
      await set("delivered@x.com", { sent_at: then, delivery_result: "Delivered" });
      await set("seen@x.com", { sent_at: then, delivery_result: "Delivered", seen_at: then });
      await set("opened@x.com", { sent_at: then, accepted_at: then });
      await set("voted@x.com", { sent_at: then });
      await set("bounced@x.com", { sent_at: then, delivery_result: "Bounced" });
      await set("spam@x.com", { sent_at: then, delivery_result: "Complaint" });
      await set("unsent@x.com", { sent_at: then, send_failed_at: then });
      await ctx.db.insertInto("invitation_declines").values({ email_key: emailKeyOf("declined@x.com") }).execute();
      return pid;
    }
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
        sent.push({ method: (init?.method ?? "GET").toUpperCase(), url, body: typeof init?.body === "string" ? JSON.parse(init.body) : null });
        return real(input, init);
      }) as typeof fetch;
      page = p;
      await p.settle(100);
      const row = p.document.querySelector<HTMLButtonElement>("#pollList .admin-result-row")!;
      if (row.getAttribute("aria-expanded") !== "true") row.click();
      await p.settle(300);
      // The panel is inside the row after Go Live.
      p.document.querySelector<HTMLButtonElement>('.setup-row--after > button.setup-row-head[aria-expanded="false"]')?.click();
      await p.settle(300);
      return p;
    }

    const panel = (p: BrowserPage) => p.document.querySelector<HTMLElement>(".card-invitees-panel")!;
    const rowOf = (p: BrowserPage, email: string) =>
      Array.from(panel(p).querySelectorAll<HTMLElement>(".invitee-row")).find((row) => row.querySelector(".invitee-email")!.textContent === email)!;
    const emails = (p: BrowserPage) => Array.from(panel(p).querySelectorAll(".invitee-row .invitee-email")).map((node) => node.textContent);
    async function menuOf(p: BrowserPage, email: string): Promise<HTMLButtonElement[]> {
      rowOf(p, email).querySelector<HTMLElement>(".actions-menu-trigger")!.click();
      await p.settle(50);
      return Array.from(rowOf(p, email).querySelectorAll<HTMLButtonElement>(".actions-menu [role=menuitem]"));
    }

    it("shows each invitation's status on its chip, and why one could not be delivered", async () => {
      await seedEveryStatus();
      const p = await open();
      const shown = Array.from(panel(p).querySelectorAll<HTMLElement>(".invitee-row")).map((row) => {
        const chip = row.querySelector<HTMLElement>(".invitee-chip")!;
        expect(chip.dataset.status).toBe(chip.textContent);
        return [row.querySelector(".invitee-email")!.textContent, chip.textContent, row.querySelector(".invitee-reason")?.textContent ?? ""];
      });
      expect(shown).toEqual([
        ["bounced@x.com", "Couldn't deliver", "The email bounced."],
        ["spam@x.com", "Couldn't deliver", "Marked as spam."],
        ["unsent@x.com", "Couldn't deliver", "Could not be sent."],
        ["declined@x.com", "Couldn't deliver", DECLINED],
        ["waiting@x.com", "Waiting", ""],
        ["sent@x.com", "Sent", ""],
        ["delivered@x.com", "Delivered", ""],
        ["seen@x.com", "Seen", ""],
        ["opened@x.com", "Opened", ""],
        ["voted@x.com", "Voted", ""]
      ]);
    });

    it("counts the invitations by status above the list: only what is there, adding up, with Seen as a lower bound", async () => {
      await seedEveryStatus();
      const p = await open();
      const tally = panel(p).querySelector<HTMLElement>("ul.invitee-counts")!;
      expect(tally.hidden).toBe(false);
      expect(tally.compareDocumentPosition(panel(p).querySelector(".invitee-list")!) & p.window.Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      const items = Array.from(tally.querySelectorAll<HTMLElement>("li"));
      expect(items.map((item) => [item.dataset.status, item.textContent])).toEqual([
        ["Waiting", "Waiting: 1"],
        ["Sent", "Sent: 1"],
        ["Delivered", "Delivered: 1"],
        ["Seen", "Seen: 1 (at least)"],
        ["Opened", "Opened: 1"],
        ["Voted", "Voted: 1"],
        ["Couldn't deliver", "Couldn't deliver: 4"]
      ]);
      const total = items.reduce((sum, item) => sum + Number(item.querySelector(".invitee-count-number")!.textContent), 0);
      expect(total).toBe(EVERYONE.length);
      expect(panel(p).querySelector(".invitees-capacity")!.textContent).toBe("10 of 20 per poll");
    });

    it("leaves out the statuses nobody holds, and the whole line when nobody is invited", async () => {
      const pid = await seed({ pollState: "WAITING TO OPEN", invitedVoterList: ["a@x.com", "b@x.com"] });
      const p = await open();
      const items = () => Array.from(panel(p).querySelectorAll<HTMLElement>("ul.invitee-counts li")).map((item) => item.textContent);
      expect(items()).toEqual(["Waiting: 2"]);
      page?.close();
      await ctx.db.deleteFrom("poll_invitations").where("poll_id", "=", pid).execute();
      const empty = await open();
      expect(panel(empty).querySelector<HTMLElement>("ul.invitee-counts")!.hidden).toBe(true);
      expect(panel(empty).querySelectorAll("ul.invitee-counts li")).toHaveLength(0);
    });

    it("offers Fix and Resend on an invitation that could not be delivered, with Resend unavailable after a decline or a complaint", async () => {
      await seedEveryStatus();
      const p = await open();
      for (const [email, resendReason] of [["bounced@x.com", null], ["unsent@x.com", null], ["spam@x.com", DECLINED], ["declined@x.com", DECLINED]] as const) {
        const items = await menuOf(p, email);
        expect(items.map((item) => item.firstChild!.textContent), email).toEqual(["Fix address", "Resend invitation", "Remove"]);
        expect(items[1]!.disabled, email).toBe(resendReason !== null);
        expect(items[1]!.querySelector(".invitee-menu-reason")?.textContent ?? null, email).toBe(resendReason);
        rowOf(p, email).querySelector<HTMLElement>(".actions-menu-trigger")!.click();
        await p.settle(50);
      }
      const reached = await menuOf(p, "delivered@x.com");
      expect(reached.map((item) => item.firstChild!.textContent)).toEqual(["Resend invitation", "Remove"]);
    });

    it("fixes an address on its own row: a refusal stays with its reason, a good address takes the row's place", async () => {
      const pid = await seedEveryStatus();
      const p = await open();
      const before = emails(p);
      (await menuOf(p, "bounced@x.com"))[0]!.click();
      await p.settle(50);
      const strip = () => rowOf(p, "bounced@x.com").querySelector<HTMLElement>(".invitee-fix")!;
      const input = () => strip().querySelector<HTMLInputElement>("input.invitee-fix-input")!;
      expect(strip().parentElement).toBe(rowOf(p, "bounced@x.com"));
      expect(input().value).toBe("bounced@x.com");
      expect(strip().querySelector<HTMLElement>(".invitee-fix-error")!.hidden).toBe(true);

      input().value = "sent@x.com";
      strip().querySelector<HTMLElement>(".invitee-fix-save")!.click();
      await p.settle(300);
      expect(strip().querySelector<HTMLElement>(".invitee-fix-error")!.hidden).toBe(false);
      expect(strip().querySelector(".invitee-fix-error")!.textContent).toBe("Already invited.");
      expect(emails(p)).toEqual(before);
      expect(input().disabled).toBe(false);

      input().value = "Fixed@x.com";
      strip().querySelector<HTMLElement>(".invitee-fix-save")!.click();
      await p.settle(500);
      const post = sent.filter((request) => request.method === "POST" && request.url.endsWith("/invitees")).pop()!;
      expect(post.body).toMatchObject({ fix: { email: "bounced@x.com", to: "Fixed@x.com" } });
      expect(panel(p).querySelector(".invitee-fix")).toBeNull();
      expect(emails(p)).toContain("fixed@x.com");
      expect(emails(p)).not.toContain("bounced@x.com");
      expect(emails(p)).toHaveLength(before.length);
      expect(panel(p).querySelector(".invitees-capacity")!.textContent).toBe("10 of 20 per poll");
      expect(panel(p).querySelector(".invitees-summary")!.textContent).toBe("Fixed: bounced@x.com is now fixed@x.com.");
      const stored = await ctx.db.selectFrom("poll_invitations").select(["email", "position"]).where("poll_id", "=", pid).orderBy("position").execute();
      expect(stored.map((row) => row.email)).toEqual(EVERYONE.map((email) => (email === "bounced@x.com" ? "fixed@x.com" : email)));
    });

    it("closes the Fix field with Cancel and changes nothing", async () => {
      await seedEveryStatus();
      const p = await open();
      (await menuOf(p, "unsent@x.com"))[0]!.click();
      await p.settle(50);
      const strip = rowOf(p, "unsent@x.com").querySelector<HTMLElement>(".invitee-fix")!;
      strip.querySelector<HTMLInputElement>("input")!.value = "other@x.com";
      Array.from(strip.querySelectorAll("button")).find((button) => button.textContent === "Cancel")!.click();
      await p.settle(100);
      expect(panel(p).querySelector(".invitee-fix")).toBeNull();
      expect(emails(p)).toContain("unsent@x.com");
      expect(sent.some((request) => request.method === "POST" && request.url.endsWith("/invitees"))).toBe(false);
    });

    it("says when the waiting invitations are sent: when voting starts, on the start date, or as the daily limit allows", async () => {
      await seed({ pollState: "WAITING TO OPEN", invitedVoterList: ["a@x.com", "b@x.com"] });
      const starts = await open();
      const line = (p: BrowserPage) => panel(p).querySelector<HTMLElement>(".invitees-pending")!;
      expect(line(starts).hidden).toBe(false);
      expect(line(starts).textContent).toBe("Waiting invitations are sent when voting starts. When your daily limit of 1 invitation across all polls is reached, the rest will follow the next day.");

      page?.close();
      await polls(ctx).deleteMany({});
      const startAt = new Date(Date.now() + 3 * 86_400_000);
      await seed({ pollState: "WAITING TO OPEN", startAt, invitedVoterList: ["a@x.com"] });
      const scheduled = await open();
      expect(line(scheduled).textContent!.startsWith("Waiting invitations are sent when voting starts, ")).toBe(true);
      expect(line(scheduled).textContent).toContain(startAt.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }));
      expect(line(scheduled).textContent!.endsWith("the rest will follow the next day.")).toBe(true);

      page?.close();
      await polls(ctx).deleteMany({});
      await seed({ pollState: "OPEN", invitedVoterList: ["a@x.com"] });
      await ctx.db.insertInto("invitation_emails").values({ creator_id: userId, sent_at: new Date() }).execute();
      const limited = await open();
      expect(line(limited).textContent).toBe("1 invitation is waiting for your daily limit of 1 email. It is sent as the limit allows; the rest follow the next day.");
    });

    it("shows no waiting line when no invitation waits", async () => {
      const pid = await seed({ invitedVoterList: ["a@x.com"] });
      await ctx.db.updateTable("poll_invitations").set({ sent_at: new Date() }).where("poll_id", "=", pid).execute();
      const p = await open();
      expect(panel(p).querySelector<HTMLElement>(".invitees-pending")!.hidden).toBe(true);
      expect(panel(p).querySelector(".invitees-pending")!.textContent).toBe("");
    });

    it("counts an invitation-only poll's invitations on its row in the list, and says nothing there for another poll", async () => {
      await seedEveryStatus();
      const other = makePoll({ title: "Open to all", pollState: "OPEN" });
      await polls(ctx).insertOne(other);
      await ctx.db.updateTable("polls").set({ created_by_id: userId }).where("id", "=", other._id).execute();
      const p = await open();
      const byTitle = Object.fromEntries(Array.from(p.document.querySelectorAll<HTMLElement>("#pollList .admin-result")).map((result) =>
        [result.querySelector(".admin-result-title")!.textContent, result.querySelector("span.admin-result-invitations")!.textContent]));
      expect(byTitle["Bake sale"]).toBe("10 invited · 1 voted · 4 couldn't deliver");
      expect(byTitle["Open to all"]).toBe("");
    });
  });
}
