import path from "node:path";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll, polls } from "./helpers/poll-fixtures.js";
import { openPage, type BrowserPage } from "./helpers/browser.js";

const ADMIN = "admin-creator-client@example.com";
let ctx: TestContext;
let page: BrowserPage | null = null;
// One administrator for the whole file: forgeSession creates a user, and the email is unique.
let admin: Promise<{ cookie: string; userId: string }> | null = null;
const adminSession = () => (admin ??= forgeSession(ctx, ADMIN));

beforeAll(async () => {
  ctx = await startTestContext({
    ENV_ADMINS: ADMIN,
    ENV_MAX_POLLS_ADMIN_SEARCH_RESULTS: "2",
    ENV_POLL_ADMIN_PAGE_REFRESH_INTERVAL: "60000"
  });
});

afterAll(async () => {
  page?.close();
  await ctx.stop();
});

beforeEach(async () => {
  page?.close();
  page = null;
  await polls(ctx).deleteMany({});
});

async function openAdmin(cookie: string, url = "http://localhost/admin"): Promise<BrowserPage> {
  const p = await openPage(ctx, "admin.html", {
    cookie,
    url,
    scripts: ["m3-ripple.js", "app.js", "notesEditor.js", "discardDialog.js", "setupChecklist.js", "adminCard.js", "adminList.js"]
  });
  p.window.HTMLElement.prototype.scrollIntoView = () => {};
  page = p;
  return p;
}

async function openManage(cookie: string, url = "http://localhost/manage"): Promise<BrowserPage> {
  const p = await openPage(ctx, "manage.html", {
    cookie,
    url,
    scripts: ["m3-ripple.js", "app.js", "notesEditor.js", "discardDialog.js", "setupChecklist.js", "manageCard.js", "manageList.js"]
  });
  p.window.HTMLElement.prototype.scrollIntoView = () => {};
  page = p;
  return p;
}

async function seedOwned(userId: string, count: number) {
  const own = Array.from({ length: count }, (_, i) => makePoll({ title: `Own ${i + 1}`, createdAt: new Date(2025, 0, i + 1) }));
  await polls(ctx).insertMany(own);
  await ctx.db.updateTable("polls").set({ created_by_id: userId }).where("id", "in", own.map((p) => p._id)).execute();
}

/** The only poll's row opens by itself; clicks it only when it is still closed. */
function openOnlyRow(p: BrowserPage) {
  const row = p.document.querySelector<HTMLButtonElement>("#pollList .admin-result-row")!;
  if (row.getAttribute("aria-expanded") !== "true") row.click();
}

const notice = (p: BrowserPage) => p.document.getElementById("adminSearchNotice") as HTMLElement;

describe("the regular users' page (TWEAK200) for a poll creator", () => {
  it("renders no views and no search form, and says when only the newest own polls are shown", async () => {
    const creator = await forgeSession(ctx, "creator-page@example.com");
    await seedOwned(creator.userId, 3);
    const p = await openManage(creator.cookie);
    expect(p.document.getElementById("adminTabBar")).toBeNull();
    expect(p.document.getElementById("adminSearchForm")).toBeNull();
    expect(notice(p).hidden).toBe(false);
    expect(notice(p).textContent).toBe("Only your newest 2 polls are shown.");
  });

  it("says so when the creator has no polls yet", async () => {
    const creator = await forgeSession(ctx, "creator-empty@example.com");
    const p = await openManage(creator.cookie);
    expect(notice(p).textContent).toBe("You have not created any polls yet.");
  });

  it("draws the creator's polls as rows with no card, and opens the only one by itself", async () => {
    const creator = await forgeSession(ctx, "creator-rows@example.com");
    await seedOwned(creator.userId, 2);
    const p = await openManage(creator.cookie);
    const list = p.document.getElementById("pollList")!;
    expect(Array.from(list.children).map((child) => child.className)).toEqual(["admin-result", "admin-result"]);
    expect(list.querySelector(".poll-admin-card")).toBeNull();

    const single = await forgeSession(ctx, "creator-single@example.com");
    await seedOwned(single.userId, 1);
    const q = await openManage(single.cookie);
    const open = q.document.querySelectorAll<HTMLElement>("#pollList .admin-result--open");
    expect(open.length).toBe(1);
    expect(open[0]!.querySelector(".admin-result-panel > .poll-admin-card")).not.toBeNull();
  });

  it("keeps a new poll's saved set-up progress when its row is closed and opened again", async () => {
    const creator = await forgeSession(ctx, "creator-progress@example.com");
    await seedOwned(creator.userId, 1);
    const p = await openManage(creator.cookie);
    await p.click("#createPollBtn");
    await p.settle(200);
    const card = p.document.querySelector<HTMLElement>(".poll-admin-card--new")!;
    const pid = card.dataset.pid!;
    card.querySelector<HTMLButtonElement>(".wizard-primary")!.click();
    await p.settle(200);
    const later = Array.from(card.querySelectorAll<HTMLButtonElement>(".wizard-footer button")).find((b) => b.textContent === "OK")!;
    later.click();
    await p.settle(300);
    const row = () => p.document.querySelector<HTMLButtonElement>(`#pollList .admin-result[data-pid="${pid}"] .admin-result-row`)!;
    if (row().getAttribute("aria-expanded") === "true") row().click();
    await p.settle(50);
    expect(p.document.querySelector(`#pollList .poll-admin-card[data-pid="${pid}"]`)).toBeNull();
    row().click();
    await p.settle(50);
    const reopened = p.document.querySelector<HTMLElement>(`#pollList .admin-result-panel > .poll-admin-card[data-pid="${pid}"]`)!;
    const statuses = Array.from(reopened.querySelectorAll<HTMLElement>(".setup-row")).map((item) => item.dataset.status);
    // OK passes the Title step, still without a title, so it reads Problem.
    expect(statuses).toEqual(["done", "problem", "needs-input", "needs-input", "default"]);
  });

  it("keeps the views and the search form for an administrator", async () => {
    const admin = await adminSession();
    const p = await openAdmin(admin.cookie);
    expect(p.document.getElementById("adminTabBar")).not.toBeNull();
    expect(p.document.getElementById("adminSearchForm")).not.toBeNull();
  });
});

describe("a card's Edit link into the admin page (TWEAK179)", () => {
  async function ownedOldest(userId: string): Promise<string> {
    await seedOwned(userId, 3);
    const row = await ctx.db.selectFrom("polls").select(["id", "title"]).where("title", "=", "Own 1").where("created_by_id", "=", userId).executeTakeFirstOrThrow();
    return row.id;
  }

  it("lists the named poll after the newest, but only the caller's own", async () => {
    const creator = await forgeSession(ctx, "creator-link-api@example.com");
    const pid = await ownedOldest(creator.userId);
    const plain = await request(ctx.app).get("/api/admin/polls").set("Cookie", creator.cookie);
    expect(plain.body.polls.map((poll: { pid: string }) => poll.pid)).not.toContain(pid);
    const named = await request(ctx.app).get("/api/admin/polls").query({ pid }).set("Cookie", creator.cookie);
    expect(named.status).toBe(200);
    expect(named.body.polls.map((poll: { title: string }) => poll.title)).toEqual(["Own 3", "Own 2", "Own 1"]);
    expect(named.body.truncated).toBe(true);

    const other = await forgeSession(ctx, "creator-link-other@example.com");
    const theirs = await request(ctx.app).get("/api/admin/polls").query({ pid }).set("Cookie", other.cookie);
    expect(theirs.body.polls.map((poll: { pid: string }) => poll.pid)).not.toContain(pid);
    const unknown = await request(ctx.app).get("/api/admin/polls").query({ pid: "no-such-poll" }).set("Cookie", creator.cookie);
    expect(unknown.status).toBe(200);
  });

  it("opens the linked poll, older than the newest, starts editing it, and drops edit from the address", async () => {
    const creator = await forgeSession(ctx, "creator-link-page@example.com");
    const pid = await ownedOldest(creator.userId);
    const p = await openManage(creator.cookie, "http://localhost/manage?PID=" + encodeURIComponent(pid) + "&edit=1");
    await p.settle(50);
    const open = p.document.querySelectorAll<HTMLElement>("#pollList .admin-result--open");
    expect(open).toHaveLength(1);
    expect(open[0]!.textContent).toContain("Own 1");
    expect(open[0]!.querySelectorAll(".poll-admin-card--new .setup-row").length).toBe(5);
    expect(p.window.location.search).toBe("?PID=" + encodeURIComponent(pid));
    expect(p.window.location.pathname).toBe("/manage");
  });

  it("opens the linked poll without editing it when the link has no edit", async () => {
    const creator = await forgeSession(ctx, "creator-link-view@example.com");
    const pid = await ownedOldest(creator.userId);
    const p = await openManage(creator.cookie, "http://localhost/manage?PID=" + encodeURIComponent(pid));
    await p.settle(50);
    const open = p.document.querySelectorAll<HTMLElement>("#pollList .admin-result--open");
    expect(open).toHaveLength(1);
    expect(open[0]!.textContent).toContain("Own 1");
    expect(open[0]!.querySelectorAll(".wizard-step")).toHaveLength(0);
  });
});

describe("the regular users' Manage Your Polls page (TWEAK200)", () => {
  it("shows a poll's non-edit card without the Created By and Banned Voter Count lines", async () => {
    const creator = await forgeSession(ctx, "creator-manage-card@example.com");
    await seedOwned(creator.userId, 1);
    const p = await openManage(creator.cookie);
    const card = p.document.querySelector<HTMLElement>("#pollList .admin-result--open .poll-admin-card")!;
    expect(card).not.toBeNull();
    expect(card.textContent).toContain("Voter Count");
    expect(card.textContent).not.toContain("Created By");
    expect(card.textContent).not.toContain("Banned Voter Count");
    expect(card.querySelector(".card-banned-count")).toBeNull();
  });

  it("leaves both lines on the administrators' page", async () => {
    const admin = await adminSession();
    await seedOwned(admin.userId, 1);
    const p = await openAdmin(admin.cookie);
    openOnlyRow(p);
    await p.settle(50);
    const card = p.document.querySelector<HTMLElement>("#pollList .poll-admin-card")!;
    expect(card.textContent).toContain("Created By");
    expect(card.textContent).toContain("Banned Voter Count");
  });

  it("serves each kind of user their own page, sending them there from the other with the same query", async () => {
    const creator = await forgeSession(ctx, "creator-manage-route@example.com");
    const admin = await adminSession();
    expect((await request(ctx.app).get("/manage").set("Cookie", creator.cookie)).status).toBe(200);
    const sent = await request(ctx.app).get("/admin?PID=abc&edit=1").set("Cookie", creator.cookie);
    expect(sent.status).toBe(302);
    expect(sent.headers.location).toBe("/manage?PID=abc&edit=1");
    expect((await request(ctx.app).get("/admin").set("Cookie", admin.cookie)).status).toBe(200);
    const back = await request(ctx.app).get("/manage").set("Cookie", admin.cookie);
    expect(back.status).toBe(302);
    expect(back.headers.location).toBe("/admin");
    expect((await request(ctx.app).get("/manage")).status).toBe(403);
  });
});

describe("a new poll's Who can vote (TWEAK207)", () => {
  it("starts as Anyone you send the link to for a regular user, and as before for an administrator", async () => {
    const creator = await forgeSession(ctx, "creator-default-who@example.com");
    const made = await request(ctx.app).post("/api/admin/polls").set("Cookie", creator.cookie);
    expect(made.status).toBe(201);
    const own = (await polls(ctx).findOne({ _id: made.body.pid }))!;
    expect(own.pollVisibility).toBe("Private Poll");
    expect(own.pollSharingMode).toBe("Anyone With The Link");

    const admin = await adminSession();
    const adminMade = await request(ctx.app).post("/api/admin/polls").set("Cookie", admin.cookie);
    expect((await polls(ctx).findOne({ _id: adminMade.body.pid }))!.pollVisibility).toBe("Public Poll");
  });

  it("opens the regular user's wizard on Anyone you send the link to", async () => {
    const creator = await forgeSession(ctx, "creator-default-wizard@example.com");
    const p = await openManage(creator.cookie);
    await p.click("#createPollBtn");
    await p.settle(200);
    const checked = p.document.querySelector<HTMLInputElement>('.poll-admin-card--new input[type="radio"]:checked')!;
    expect(checked.parentElement!.textContent).toContain("Anyone you send the link to");
  });
});

describe("deleting a poll (TWEAK208)", () => {
  for (const [page, open] of [["/manage", openManage], ["/admin", openAdmin]] as const) {
    it(`asks in the application's dialog on ${page}, Cancel keeping the poll and Delete This Poll deleting it`, async () => {
      const owner = page === "/admin" ? await adminSession() : await forgeSession(ctx, "creator-delete@example.com");
      const poll = makePoll({ title: "Doomed", pollState: "INITIALIZED" });
      await polls(ctx).insertOne(poll);
      await ctx.db.updateTable("polls").set({ created_by_id: owner.userId }).where("id", "=", poll._id).execute();
      const p = await open(owner.cookie);
      let native = 0;
      p.window.confirm = () => { native++; return true; };
      openOnlyRow(p);
      await p.settle(50);
      const remove = () => p.document.querySelector<HTMLButtonElement>('#pollList button[aria-label="Delete This Poll: Doomed"]')!;
      remove().click();
      await p.settle();
      const dialog = p.document.querySelector<HTMLElement>('.modal[role="alertdialog"]')!;
      expect(dialog.querySelector(".modal-headline")!.textContent).toBe("Delete this poll?");
      expect(dialog.querySelector(".modal-subtitle")!.textContent).toBe("Doomed");
      expect(Array.from(dialog.querySelectorAll(".modal-action")).map((b) => b.textContent)).toEqual(["Cancel", "Delete this poll"]);
      dialog.querySelector<HTMLButtonElement>(".modal-keep")!.click();
      await p.settle(100);
      expect(await polls(ctx).findOne({ _id: poll._id })).not.toBeNull();
      remove().click();
      await p.settle();
      p.document.querySelector<HTMLButtonElement>('.modal[role="alertdialog"] .modal-discard')!.click();
      await p.settle(300);
      expect(await polls(ctx).findOne({ _id: poll._id })).toBeNull();
      expect(native).toBe(0);
    });
  }
});

describe("deleting a poll that cannot be deleted (TWEAK332)", () => {
  for (const [page, open] of [["/manage", openManage], ["/admin", openAdmin]] as const) {
    it(`keeps Delete enabled on ${page} and explains, with only OK, why a Live poll cannot be deleted`, async () => {
      const owner = page === "/admin" ? await adminSession() : await forgeSession(ctx, "creator-nodelete@example.com");
      const poll = makePoll({ title: "Running", pollState: "OPEN" });
      await polls(ctx).insertOne(poll);
      await ctx.db.updateTable("polls").set({ created_by_id: owner.userId }).where("id", "=", poll._id).execute();
      const p = await open(owner.cookie);
      let deletes = 0;
      const send = p.window.fetch;
      p.window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        if ((init?.method ?? "GET").toUpperCase() === "DELETE") deletes++;
        return send(input, init);
      }) as typeof fetch;
      openOnlyRow(p);
      await p.settle(50);
      const remove = p.document.querySelector<HTMLButtonElement>('#pollList button.card-delete-btn[aria-label="Delete This Poll: Running"]')!;
      expect(remove.disabled).toBe(false);
      expect(p.document.querySelector('#pollList [role="menuitem"][aria-label="Delete This Poll: Running"]')).toBeNull();
      expect(p.document.querySelector('#pollList .admin-icon-btn[aria-label="Delete This Poll: Running"]')).toBeNull();
      remove.click();
      await p.settle();
      const dialog = p.document.querySelector<HTMLElement>('.modal[role="alertdialog"]')!;
      expect(dialog.querySelector(".modal-headline")!.textContent).toBe("This poll can not be deleted");
      expect(dialog.querySelector(".modal-text")!.textContent)
        .toBe('Running is Live and can not be deleted. First, you must "End voting" and then "Hide poll".');
      expect(Array.from(dialog.querySelectorAll(".modal-action")).map((b) => b.textContent)).toEqual(["OK"]);
      dialog.querySelector<HTMLButtonElement>(".modal-keep")!.click();
      await p.settle(100);
      expect(p.document.querySelector('.modal[role="alertdialog"]')).toBeNull();
      expect(deletes).toBe(0);
      expect(await polls(ctx).findOne({ _id: poll._id })).not.toBeNull();
    });
  }
});

describe("archiving a poll (TWEAK209)", () => {
  for (const [page, open] of [["/manage", openManage], ["/admin", openAdmin]] as const) {
    it(`asks in the application's dialog on ${page}, Cancel keeping the poll and Archive This Poll archiving it`, async () => {
      const owner = page === "/admin" ? await adminSession() : await forgeSession(ctx, "creator-archive@example.com");
      const poll = makePoll({ title: "Shelved", pollState: "CLOSED" });
      await polls(ctx).insertOne(poll);
      await ctx.db.updateTable("polls").set({ created_by_id: owner.userId }).where("id", "=", poll._id).execute();
      const p = await open(owner.cookie);
      let native = 0;
      p.window.confirm = () => { native++; return true; };
      openOnlyRow(p);
      await p.settle(50);
      const manage = page === "/manage";
      const archive = () => p.document.querySelector<HTMLButtonElement>(`#pollList button[aria-label="Hide Poll: Shelved"]`)!;
      archive().click();
      await p.settle();
      const dialog = p.document.querySelector<HTMLElement>('.modal[role="alertdialog"]')!;
      expect(dialog.querySelector(".modal-headline")!.textContent).toBe("Hide this poll?");
      expect(dialog.querySelector(".modal-subtitle")!.textContent).toBe("Shelved");
      expect(dialog.querySelector(".modal-text")!.textContent).toBe(manage ? "Confirm that you want to hide this poll." : "This poll will be hidden from CrowdPoll users.");
      expect(Array.from(dialog.querySelectorAll(".modal-action")).map((b) => b.textContent)).toEqual(["Cancel", "Hide poll"]);
      dialog.querySelector<HTMLButtonElement>(".modal-keep")!.click();
      await p.settle(100);
      expect((await polls(ctx).findOne({ _id: poll._id }))!.pollState).toBe("CLOSED");
      archive().click();
      await p.settle();
      p.document.querySelector<HTMLButtonElement>('.modal[role="alertdialog"] .modal-discard')!.click();
      await p.settle(300);
      expect((await polls(ctx).findOne({ _id: poll._id }))!.pollState).toBe("ARCHIVED");
      expect(native).toBe(0);
    });
  }
});

describe("the Link Preview Message for a regular user (TWEAK213, TWEAK53)", () => {
  for (const page of ["manage", "admin"] as const) it(`is the rich text field on /${page}, its preview opening the editor`, async () => {
    const creator = page === "admin" ? await adminSession() : await forgeSession(ctx, "creator-link-preview@example.com");
    const p = page === "admin" ? await openAdmin(creator.cookie) : await openManage(creator.cookie);
    await p.click("#createPollBtn");
    await p.settle(200);
    const card = p.document.querySelector<HTMLElement>(".poll-admin-card--new")!;
    if (page === "admin") {
      card.querySelector<HTMLInputElement>('input[value="link"]')!.click();
      await p.settle(200);
    }
    expect(card.querySelector('textarea[id^="pollLinkPreviewMessage-"]')).toBeNull();
    const field = card.querySelector<HTMLElement>(".m3-field--link-preview")!;
    expect(field.classList.contains("m3-field--notes")).toBe(true);
    expect(field.querySelector(".m3-field-support")!.textContent).toBe("Optional. If you would like a message to be displayed in a messaging app when the poll's link is shared, enter it here.");
    field.querySelector<HTMLElement>(".wizard-notes-preview")!.click();
    await p.settle();
    expect(field.querySelector(".notes-editor")).not.toBeNull();
  });

  for (const page of ["admin", "manage"] as const) it(`puts the Link Preview and Custom Email Message help under the field on /${page}, with no Optional line of its own, on a phone and a larger screen`, async () => {
    const user = page === "admin" ? await adminSession() : await forgeSession(ctx, "creator-support-above@example.com");
    for (const phone of [true, false]) {
      const p = page === "admin" ? await openAdmin(user.cookie) : await openManage(user.cookie);
      if (phone) {
        p.window.matchMedia = ((query: string) => ({ matches: query === "(max-width: 640px)", media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as typeof p.window.matchMedia;
      }
      await p.click("#createPollBtn");
      await p.settle(200);
      const card = p.document.querySelector<HTMLElement>(".poll-admin-card--new")!;
      if (page === "admin") {
        card.querySelector<HTMLInputElement>('input[value="link"]')!.click();
        await p.settle(200);
      }
      const underLabel = (field: HTMLElement, label: string) => {
        expect(field.classList.contains("m3-field--support-above"), label).toBe(false);
        expect(field.querySelector(".m3-field-label")!.textContent, label).toContain(label);
        expect(field.querySelector(".setup-optional"), label).toBeNull();
        const support = field.querySelector<HTMLElement>(".m3-field-support")!;
        expect(support.parentElement!.classList.contains("m3-field-below"), label + " " + phone).toBe(true);
        expect(support.textContent, label).toMatch(/^Optional\. /);
        expect(field.querySelector(".m3-field-box .m3-field-support"), label).toBeNull();
      };
      underLabel(card.querySelector<HTMLElement>(".m3-field--link-preview")!, "Link Preview Message");
      card.querySelector<HTMLInputElement>('input[value="invite"]')!.click();
      await p.settle(200);
      const email = card.querySelector<HTMLElement>('[id^="pollInvitationMessage-"]')!.closest<HTMLElement>(".m3-field")!;
      underLabel(email, "Custom Email Message");
      expect(email.classList.contains("m3-field--email-message")).toBe(true);
    }
  });
});

describe("the regular user's Link Preview Message sheet rules (TWEAK228, TWEAK53)", () => {
  it("keeps no rule for the text area that is gone", () => {
    const css = readFileSync(path.resolve("src/public/manage-card-m3.css"), "utf8");
    expect(css).not.toContain(".m3-field--link-preview .m3-field-input");
    expect(css).not.toContain(".poll-admin-card .m3-field--link-preview .m3-field-support{");
    expect(readFileSync(path.resolve("src/public/admin-card-m3.css"), "utf8")).not.toContain(".m3-field--link-preview .m3-field-input");
    expect(readFileSync(path.resolve("src/public/phone-manage-m3.css"), "utf8")).not.toContain(".m3-field--link-preview .m3-field-input");
  });
});

describe("an opened row on Manage Your Polls (TWEAK242, TWEAK243)", () => {
  for (const page of ["manage", "admin"] as const) it(`scrolls to the top of /${page}, under the Tab Bar, even when it was already in view`, async () => {
    const creator = page === "admin" ? await adminSession() : await forgeSession(ctx, "creator-row-scroll@example.com");
    await seedOwned(creator.userId, 3);
    const p = page === "admin" ? await openAdmin(creator.cookie) : await openManage(creator.cookie);
    const scrolled: Array<{ row: Element; options: unknown }> = [];
    p.window.HTMLElement.prototype.scrollIntoView = function (this: Element, options?: unknown) {
      scrolled.push({ row: this, options });
    };
    const rows = p.document.querySelectorAll<HTMLButtonElement>("#pollList .admin-result-row");
    const last = rows[rows.length - 1]!;
    last.getBoundingClientRect = () => ({ top: 300, bottom: 360, left: 0, right: 400, width: 400, height: 60, x: 0, y: 300, toJSON() {} }) as DOMRect;
    last.click();
    await p.settle(50);
    expect(scrolled.map((one) => one.row)).toContain(last);
    expect(scrolled.find((one) => one.row === last)!.options).toEqual({ block: "start" });
  });

  for (const page of ["manage", "admin"] as const) it(`makes room below the list of /${page}, so a last row reaches the top and stays there when closed (TWEAK262)`, async () => {
    const creator = page === "admin" ? await adminSession() : await forgeSession(ctx, "creator-row-room@example.com");
    await seedOwned(creator.userId, 3);
    const p = page === "admin" ? await openAdmin(creator.cookie) : await openManage(creator.cookie);
    p.window.HTMLElement.prototype.scrollIntoView = () => {};
    Object.defineProperty(p.document.documentElement, "scrollHeight", { configurable: true, get: () => 1500 });
    Object.defineProperty(p.window, "innerHeight", { configurable: true, value: 700 });
    const rows = p.document.querySelectorAll<HTMLButtonElement>("#pollList .admin-result-row");
    const last = rows[rows.length - 1]!;
    last.getBoundingClientRect = () => ({ top: 1200, bottom: 1260, left: 0, right: 400, width: 400, height: 60, x: 0, y: 1200, toJSON() {} }) as DOMRect;
    last.click();
    await p.settle(50);
    const room = p.document.querySelector<HTMLElement>("#pollList + .admin-list-room")!;
    expect(room.getAttribute("aria-hidden")).toBe("true");
    // The page reaches 1500 - 700 = 800; the row needs 1200.
    expect(room.style.height).toBe("400px");
    Object.defineProperty(p.window, "scrollY", { configurable: true, value: 1200 });
    last.click();
    await p.settle(50);
    expect(last.getAttribute("aria-expanded")).toBe("false");
    // jsdom's offsetHeight is 0, so the page still reaches 800 without the room: 400px keeps the row where it was.
    expect(room.style.height).toBe("400px");
  });
});

describe("poll states in words on Manage Your Polls (TWEAK253)", () => {
  it("words each state for a regular user", async () => {
    const creator = await forgeSession(ctx, "creator-state-words@example.com");
    await seedOwned(creator.userId, 1);
    const p = await openManage(creator.cookie);
    const words = (p.window as unknown as { AdminCard: { stateWords(state: string): string } }).AdminCard.stateWords;
    expect(["INITIALIZED", "EDITING", "AWAITING APPROVAL", "REJECTED", "WAITING TO OPEN", "OPEN", "CLOSED", "ARCHIVED"].map(words))
      .toEqual(["Poll Set Up incomplete", "Finishing Set Up", "Being approved", "Rejected", "Waiting for voting to start",
        "Voting has started", "Voting has ended", "Hidden"]);
  });

  it("says on a card that a poll being set up is set up in another tab, and nowhere else", () => {
    for (const card of ["manageCard.js", "adminCard.js"]) {
      const js = readFileSync("src/public/" + card, "utf8");
      expect(js, card).toContain('return state === "EDITING" ? "Finishing the Set Up in another window" : stateWords(state);');
      expect(js, card).toContain('el("span", "card-state-value", cardWords())');
      expect(js, card).toContain("return wizard ? stateWords(wordedState()) : cardStateWords(current.pollState);");
      expect(js.split("Finishing the Set Up in another window").length - 1, card).toBe(1);
      expect(js.split("cardStateWords(").length - 1, card).toBe(2);
    }
  });

  it("shows an open poll's state in words in its row, its card and a disabled state button's tooltip", async () => {
    const creator = await forgeSession(ctx, "creator-state-row@example.com");
    await seedOwned(creator.userId, 1);
    const p = await openManage(creator.cookie);
    const result = p.document.querySelector<HTMLElement>("#pollList .admin-result")!;
    expect(result.querySelector(".admin-result-state")!.textContent).toBe("Voting has started");
    expect(result.querySelector(".card-state")!.textContent).not.toContain("Poll State Is:");
    expect(result.querySelector(".card-state-value")!.textContent).toBe("Voting has started");
    const open = Array.from(result.querySelectorAll<HTMLButtonElement>(".admin-state-btn")).find((b) => b.textContent === "Start voting");
    expect(open!.disabled).toBe(true);
    expect(open!.title).toBe("Voting may not start while voting has started.");
    const end = Array.from(result.querySelectorAll<HTMLButtonElement>(".admin-state-btn")).find((b) => b.textContent === "End voting");
    expect(end!.title).toBe("End voting on your poll");
    const hide = Array.from(result.querySelectorAll<HTMLButtonElement>(".admin-state-btn")).find((b) => b.textContent === "Hide poll");
    expect(hide!.disabled).toBe(true);
    expect(hide!.title).toBe("This poll may not be hidden while voting has started. End voting first.");
  });

  it("says who may vote in words in each row of /manage (TWEAK273)", async () => {
    const creator = await forgeSession(ctx, "creator-row-visibility@example.com");
    await seedOwned(creator.userId, 3);
    const own = await ctx.db.selectFrom("polls").select(["id", "title"]).where("created_by_id", "=", creator.userId).execute();
    const idOf = (title: string) => own.find((one) => one.title === title)!.id;
    await ctx.db.updateTable("polls").set({ poll_visibility: "Private Poll", poll_sharing_mode: "Anyone With The Link" }).where("id", "=", idOf("Own 2")).execute();
    await ctx.db.updateTable("polls").set({ poll_visibility: "Private Poll", poll_sharing_mode: "Invitation Only" }).where("id", "=", idOf("Own 3")).execute();
    let p = await openManage(creator.cookie);
    const visibility = (title: string) => Array.from(p.document.querySelectorAll<HTMLElement>("#pollList .admin-result"))
      .find((result) => result.querySelector(".admin-result-title")!.textContent === title)!
      .querySelector(".admin-result-visibility")!.textContent;
    expect(visibility("Own 2")).toBe("Shared link");
    expect(visibility("Own 3")).toBe("Invitation only");
    // The page lists only the newest 2 polls here (ENV_MAX_POLLS_ADMIN_SEARCH_RESULTS), so Own 1 shows once Own 3 is gone.
    await ctx.db.deleteFrom("polls").where("id", "=", idOf("Own 3")).execute();
    p = await openManage(creator.cookie);
    expect(visibility("Own 1")).toBe("Everyone on CrowdPoll");
  });

  it("says only Created on <date> in each row of /manage, with no creator (TWEAK306)", async () => {
    const creator = await forgeSession(ctx, "creator-row-created@example.com");
    await seedOwned(creator.userId, 2);
    const p = await openManage(creator.cookie);
    const cells = Array.from(p.document.querySelectorAll<HTMLElement>("#pollList .admin-result .admin-result-creator")).map((cell) => cell.textContent!);
    expect(cells.length).toBeGreaterThan(0);
    for (const text of cells) {
      expect(text).toMatch(/^Created on .+/);
      expect(text).not.toContain("Created by");
    }
  });

  it("puts the poll state beside the title, and who may vote first among the facts, in each row of /manage (TWEAK307)", async () => {
    const creator = await forgeSession(ctx, "creator-row-order@example.com");
    await seedOwned(creator.userId, 1);
    const p = await openManage(creator.cookie);
    const facts = p.document.querySelector("#pollList .admin-result .admin-result-facts")!;
    expect(Array.from(facts.children).map((cell) => cell.className)).toEqual([
      "admin-result-visibility", "admin-result-creator", "admin-result-voters", "admin-result-invitations"
    ]);
    expect(facts.querySelector(".admin-result-invitations")!.textContent).toBe("");
    const line = p.document.querySelector("#pollList .admin-result .manage-result-row-heading")!;
    expect(Array.from(line.children).map((cell) => cell.className)).toEqual(["admin-result-title", "admin-result-state"]);
  });

  it("shows the state words on the administrators' page too", async () => {
    const admin = await adminSession();
    await seedOwned(admin.userId, 1);
    const p = await openAdmin(admin.cookie);
    expect(p.document.querySelector("#pollList .admin-result-state")!.textContent).toBe("Voting has started");
    expect(p.document.querySelector("#pollList .card-state-value")!.textContent).toBe("Voting has started");
    expect(p.document.querySelector("#pollList .admin-result-row")!.textContent).not.toContain("Poll state:");
  });

  it("words the search dialog's states, under the label Poll State, on both pages (TWEAK274)", () => {
    for (const page of ["src/public/manage.html", "src/public/admin.html"]) {
      const html = readFileSync(path.resolve(page), "utf8");
      expect(html, page).toContain('<label for="search-state">Poll State</label>');
      expect(html, page).toContain('<option value="INITIALIZED">Poll Set Up incomplete</option>');
      expect(html, page).toContain('<option value="EDITING">Finishing Set Up</option>');
      expect(html, page).toContain('<option value="OPEN">Voting has started</option><option value="CLOSED">Voting has ended</option>');
      expect(html, page).not.toContain(">OPEN</option>");
    }
  });

  it("names /admin's search tab Poll Query; /manage's stays Search (TWEAK293)", () => {
    const tab = (page: string) => readFileSync(path.resolve(page), "utf8").match(/data-tab="search">([^<]*)</)![1];
    expect(tab("src/public/admin.html")).toBe("Poll Query");
    expect(tab("src/public/manage.html")).toBe("Search");
  });

  it("words /admin's search panel as a query; /manage's keeps Search (TWEAK297)", () => {
    const admin = readFileSync(path.resolve("src/public/admin.html"), "utf8");
    const manage = readFileSync(path.resolve("src/public/manage.html"), "utf8");
    expect(admin.match(/type="submit">Run query</g)).toHaveLength(2);
    expect(admin.match(/>Reset query fields</g)).toHaveLength(2);
    expect(admin).toContain("<span>Collapse query form</span>");
    expect(readFileSync(path.resolve("src/public/adminList.js"), "utf8")).toContain('"Expand query form" : "Collapse query form"');
    expect(manage.match(/type="submit">Search</g)).toHaveLength(2);
    expect(manage).toContain("<span>Collapse search</span>");
  });

  it("names Publish Go Live on /manage only", () => {
    const manage = readFileSync(path.resolve("src/public/manageCard.js"), "utf8");
    expect(manage).toContain("final: readOnlyFinal()");
    expect(manage).not.toContain("card-publish-btn");
    expect(manage).not.toContain("Continue set-up");
    expect(manage).not.toContain("Next step to");
    expect(manage).not.toContain("Last step: Click");
    expect(manage).not.toContain('showStatus("Your poll is being edited.")');
    expect(manage).not.toContain('"Publish"');
    expect(manage).not.toContain("as soon as your poll is published");
    const admin = readFileSync(path.resolve("src/public/adminCard.js"), "utf8");
    expect(admin).toContain("final: readOnlyFinal()");
    expect(admin).not.toContain("card-publish-btn");
    expect(admin).not.toContain("Continue set-up");
    expect(admin).not.toContain("Next step to");
    expect(admin).not.toContain('"Publish"');
    expect(admin).not.toContain("as soon as your poll is published");
  });
});

describe("the state buttons and the Go Live date on Manage Your Polls (TWEAK255)", () => {
  it("names the buttons Start voting, End voting and Hide poll, and Launched Go Live date, on /manage and /admin (TWEAK302)", async () => {
    const creator = await forgeSession(ctx, "creator-state-buttons@example.com");
    await seedOwned(creator.userId, 1);
    const p = await openManage(creator.cookie);
    const card = p.document.querySelector<HTMLElement>("#pollList .admin-result--open .poll-admin-card")!;
    expect(Array.from(card.querySelectorAll(".card-state-buttons button")).map((b) => b.textContent)).toEqual(["Start voting", "End voting", "Hide poll", "Delete poll"]);
    expect(Array.from(card.querySelectorAll(".card-dates-panel .card-field-label")).map((l) => l.textContent)).toContain("Go Live date");
    const manage = readFileSync(path.resolve("src/public/manageCard.js"), "utf8");
    expect(manage).toContain(': "not Live";');
    expect(manage).toContain('menuItem("Hide Poll", "Hide Poll: " + current.title');
    const admin = readFileSync(path.resolve("src/public/adminCard.js"), "utf8");
    expect(admin).toContain('stateButton("ARCHIVED", "Hide poll", current.canArchive)');
    for (const js of [admin, readFileSync(path.resolve("src/public/manageCard.js"), "utf8")]) {
      // TWEAK94: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. Un-hide is chosen by the server's canUnhide.
      expect(js).toContain('current.canUnhide\n          ? stateButton("CLOSED", "Un-hide/Show poll", current.canUnhide');
    }
    expect(admin).toContain('readOnlyField("Go Live date", formatLaunched(current.launchedAt))');
    expect(admin).toContain(': "not Live";');
    expect(admin).toContain('"ARCHIVED": "Hide your poll"');
    expect(admin).not.toContain("Not your poll");
  });
});

describe("Step 5's multiple-choice answer (TWEAK257)", () => {
  it("reads One or more choices on both pages", () => {
    for (const sheet of ["manageCard.js", "adminCard.js"]) {
      const js = readFileSync(path.resolve("src/public", sheet), "utf8");
      expect(js, sheet).toContain('m3RadioRow("howmany", "multi", "One or more choices",');
      expect(js, sheet).not.toContain('"More than one"');
    }
  });
});

describe("Step 2's Keywords for a regular user (TWEAK322)", () => {
  it("has no Keywords field on /manage, keeps a poll's keywords, and leaves the field on /admin", () => {
    const manage = readFileSync(path.resolve("src/public/manageCard.js"), "utf8");
    expect(manage).not.toContain("m3KeywordsField");
    expect(manage).not.toContain('"pollKeywords-"');
    expect(manage).toContain('if (s.who === "public") fields.keywords = s.keywords.join(",");');
    expect(manage).toContain('lines.push("Found by searching for " + s.keywords.join(", "));');
    const admin = readFileSync(path.resolve("src/public/adminCard.js"), "utf8");
    expect(admin).toContain("keywords = m3KeywordsField();");
  });
});

describe("the line graph switch for a regular user (TWEAK260)", () => {
  it("is in neither wizard, now that every poll shows its line graph, and no value is sent", () => {
    for (const file of ["manageCard.js", "adminCard.js"]) {
      const js = readFileSync(path.resolve("src/public", file), "utf8");
      expect(js, file).not.toContain("viewerIsAdmin");
      expect(js, file).not.toContain("buildLineGraphSwitch");
      expect(js, file).not.toContain("fields.lineGraphEnabled");
    }
  });
});

describe("Step 4's colors for a regular user (TWEAK355)", () => {
  it("has no Select colors setting or color picker on /manage, keeps a poll's colors, and leaves both on /admin", () => {
    const manage = readFileSync(path.resolve("src/public/manageCard.js"), "utf8");
    expect(manage).not.toContain("Select colors for the poll choices");
    expect(manage).not.toContain("buildColorsSwitch");
    expect(manage).not.toContain("wizard-color-popover");
    expect(manage).toContain("manualColors: Object.keys(storedColors()).length > 0,");
    const admin = readFileSync(path.resolve("src/public/adminCard.js"), "utf8");
    expect(admin).toContain("body.appendChild(buildColorsSwitch());");
  });
});

describe("Create Poll's address and button", () => {
  it("creates one poll and opens its wizard when the page is opened at ?create=1, and takes the request out of the address", async () => {
    const creator = await forgeSession(ctx, "creator-" + Math.random().toString(36).slice(2) + "@example.com");
    const p = await openManage(creator.cookie, "http://localhost/manage?create=1");
    await p.settle(300);
    expect(p.window.location.pathname + p.window.location.search).toBe("/manage");
    expect(await polls(ctx).countDocuments()).toBe(1);
    const card = p.document.querySelector<HTMLElement>(".poll-admin-card--new")!;
    expect(card).not.toBeNull();
    expect(card.querySelector<HTMLElement>(".setup-row.is-open")!.dataset.step).toBe("1");
  });

  it("draws the button as the CreatePoll mark, named Create new poll, without a filled ground, and starts a new poll from it", async () => {
    const creator = await forgeSession(ctx, "creator-" + Math.random().toString(36).slice(2) + "@example.com");
    const p = await openManage(creator.cookie);
    const button = p.document.getElementById("createPollBtn") as HTMLButtonElement;
    expect(button.getAttribute("aria-label")).toBe("Create new poll");
    expect(button.classList.contains("btn-primary")).toBe(false);
    expect(button.classList.contains("create-poll-mark")).toBe(true);
    expect(button.querySelector("svg.tab-icon[aria-hidden='true']")).not.toBeNull();
    expect(button.querySelector("svg.header-nav-wordmark")).not.toBeNull();
    expect(await polls(ctx).countDocuments()).toBe(0);
    button.click();
    await p.settle(300);
    expect(await polls(ctx).countDocuments()).toBe(1);
    expect(p.document.querySelector(".poll-admin-card--new")).not.toBeNull();
  });

  it("goes to the top of the page when the card of a poll just created is closed, and only the first time", async () => {
    const creator = await forgeSession(ctx, "creator-" + Math.random().toString(36).slice(2) + "@example.com");
    await seedOwned(creator.userId, 3);
    const p = await openManage(creator.cookie);
    const scrolls: unknown[][] = [];
    p.window.scrollTo = ((...args: unknown[]) => { scrolls.push(args); }) as typeof p.window.scrollTo;
    await p.click("#createPollBtn");
    await p.settle(300);
    const card = () => p.document.querySelector<HTMLElement>(".poll-admin-card")!;
    const pid = card().dataset.pid!;
    card().querySelector<HTMLButtonElement>(".wizard-primary")!.click();
    await p.settle(200);
    scrolls.length = 0;
    card().querySelector<HTMLButtonElement>(".card-close-btn")!.click();
    await p.settle(300);
    const row = p.document.querySelector<HTMLButtonElement>(`#pollList .admin-result[data-pid="${pid}"] .admin-result-row`)!;
    expect(scrolls).toEqual([[0, 0]]);
    expect(p.document.querySelector("#pollList .admin-result-row")).toBe(row);
    expect(p.document.activeElement).toBe(row);

    row.click();
    await p.settle(50);
    scrolls.length = 0;
    card().querySelector<HTMLButtonElement>(".card-close-btn")!.click();
    await p.settle(100);
    expect(scrolls).toEqual([]);
  });

  it("leaves no poll behind when a new poll is cancelled and closed before anything was saved", async () => {
    const creator = await forgeSession(ctx, "creator-" + Math.random().toString(36).slice(2) + "@example.com");
    const p = await openManage(creator.cookie, "http://localhost/manage?create=1");
    await p.settle(300);
    const card = p.document.querySelector<HTMLElement>(".poll-admin-card--new")!;
    const cancel = Array.from(card.querySelectorAll<HTMLButtonElement>(".wizard-footer button")).find((b) => b.textContent === "Cancel")!;
    cancel.click();
    await p.settle(100);
    expect(await polls(ctx).countDocuments()).toBe(1);
    expect(card.querySelector(".setup-row.is-open")).toBeNull();
    card.querySelector<HTMLButtonElement>(".card-close-btn")!.click();
    await p.settle(300);
    expect(await polls(ctx).countDocuments()).toBe(0);
    expect(p.document.querySelector("#pollList .admin-result")).toBeNull();
    expect(p.document.querySelector(".poll-admin-card")).toBeNull();
  });
});
