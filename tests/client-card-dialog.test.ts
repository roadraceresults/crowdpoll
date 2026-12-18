/**
 * The poll card on a phone: shown in a dialog under the site header (cardDialog.js), opened from a list row of
 * /admin or /manage, growing but never shrinking while open, and closed by Delete,
 * Duplicate, archiving, a tap outside, Escape or Back. Wider screens keep the card in its row.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { forgeSession, startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll, polls } from "./helpers/poll-fixtures.js";
import { openPage, type BrowserPage } from "./helpers/browser.js";
import type { Poll } from "../src/polls/store.js";

const ADMIN = "card-dialog-admin@example.com";
const CREATOR = "card-dialog-creator@example.com";
const PHONE = "(max-width: 640px)";
let ctx: TestContext;
let adminCookie = "";
let creatorCookie = "";
let creatorId = "";
let page: BrowserPage | null = null;

type Page = "admin" | "manage";

interface Harness {
  p: BrowserPage;
  /** Switches the stubbed phone media query and tells its listeners, as a rotation or a resize would. */
  setPhone(phone: boolean): void;
  /** Reports a new height for an observed element, as a ResizeObserver would. */
  resize(element: Element, height: number): void;
  /** Every request the page sent, in order. */
  sent: { method: string; url: string }[];
  /** A status code to answer instead of the app, for requests whose address ends with the key. */
  failures: Map<string, number>;
  pushes: number;
  backs: number;
  /** Runs the list's periodic refresh once, as its timer would. */
  refresh(): Promise<void>;
}

beforeAll(async () => {
  ctx = await startTestContext({ ENV_ADMINS: ADMIN, ENV_POLL_ADMIN_PAGE_REFRESH_INTERVAL: "60000" });
  adminCookie = (await forgeSession(ctx, ADMIN)).cookie;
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
  await polls(ctx).deleteMany({});
});

async function open(which: Page = "admin", options: { phone?: boolean; url?: string; state?: Record<string, unknown> } = {}): Promise<Harness> {
  let phone = options.phone ?? true;
  const mediaListeners: (() => void)[] = [];
  const observers: { callback: () => void; targets: Element[]; live: boolean }[] = [];
  const timers: (() => void)[] = [];
  const harness = { sent: [], failures: new Map(), pushes: 0, backs: 0 } as unknown as Harness;
  const p = await openPage(ctx, which + ".html", {
    cookie: which === "admin" ? adminCookie : creatorCookie,
    url: options.url ?? "http://localhost/" + which,
    scripts: ["app.js", "notesEditor.js", "discardDialog.js", "cardDialog.js", "setupChecklist.js", which + "Card.js", which + "List.js"],
    beforeScripts: (window) => {
      window.matchMedia = ((query: string) => ({
        get matches() { return query === PHONE && phone; },
        media: query,
        addEventListener: (_type: string, listener: () => void) => { if (query === PHONE) mediaListeners.push(listener); },
        removeEventListener: () => {}
      })) as unknown as typeof window.matchMedia;
      (window as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
        private entry: { callback: () => void; targets: Element[]; live: boolean };
        constructor(callback: () => void) {
          this.entry = { callback, targets: [], live: true };
          observers.push(this.entry);
        }
        observe(target: Element) { this.entry.targets.push(target); }
        unobserve() {}
        disconnect() { this.entry.live = false; }
      };
      window.HTMLElement.prototype.scrollIntoView = () => {};
      const every = window.setInterval.bind(window);
      window.setInterval = ((handler: () => void, ms?: number) => {
        if (ms === 60000) timers.push(handler);
        return every(handler, ms);
      }) as typeof window.setInterval;
      if (options.state) window.history.replaceState(options.state, "");
      const push = window.history.pushState.bind(window.history);
      window.history.pushState = (...args: Parameters<History["pushState"]>) => { harness.pushes++; push(...args); };
      const back = window.history.back.bind(window.history);
      window.history.back = () => { harness.backs++; back(); };
    }
  });
  const send = p.window.fetch;
  p.window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const method = (init?.method ?? "GET").toUpperCase();
    harness.sent.push({ method, url });
    for (const [ending, status] of harness.failures) {
      if (url.endsWith(ending)) {
        return { ok: false, status, headers: { get: () => null }, json: async () => ({ error: "The server failed." }), text: async () => "" } as unknown as Response;
      }
    }
    return send(input, init);
  }) as typeof fetch;
  Object.assign(harness, {
    p,
    setPhone(next: boolean) {
      phone = next;
      for (const listener of mediaListeners) listener();
    },
    async refresh() {
      for (const run of timers) run();
      await p.settle(300);
    },
    resize(element: Element, height: number) {
      Object.defineProperty(element, "offsetHeight", { configurable: true, value: height });
      for (const observer of observers) if (observer.live && observer.targets.includes(element)) observer.callback();
    }
  });
  await p.settle(150);
  page = p;
  return harness;
}

async function seed(which: Page, ...items: Partial<Poll>[]) {
  const made = items.map((item, i) => makePoll({ createdAt: new Date(Date.now() - (i + 1) * 60_000), ...item }));
  await polls(ctx).insertMany(made);
  if (which === "manage") {
    await ctx.db.updateTable("polls").set({ created_by_id: creatorId }).where("id", "in", made.map((m) => m._id)).execute();
  }
  return made;
}

const rowOf = (p: BrowserPage, title: string) =>
  Array.from(p.document.querySelectorAll<HTMLButtonElement>("#pollList .admin-result-row")).find(
    (row) => row.querySelector(".admin-result-title")!.textContent === title
  )!;
const resultOf = (p: BrowserPage, title: string) => rowOf(p, title).closest<HTMLElement>(".admin-result")!;
const dialog = (p: BrowserPage) => p.document.querySelector<HTMLElement>(".card-dialog");
const scrim = (p: BrowserPage) => p.document.querySelector<HTMLElement>(".card-dialog-scrim");
const dialogCard = (p: BrowserPage) => dialog(p)?.querySelector<HTMLElement>(":scope > .poll-admin-card") ?? null;
const inert = (element: Element | null) => Boolean(element && element.closest("[inert]"));
const snackbar = (p: BrowserPage) => p.document.querySelector<HTMLElement>(".m3-snackbar")?.textContent ?? "";
const button = (root: ParentNode, text: string) =>
  Array.from(root.querySelectorAll<HTMLButtonElement>("button")).find((b) => b.textContent === text)!;

async function tapRow(h: Harness, title: string) {
  rowOf(h.p, title).click();
  await h.p.settle(100);
}

function key(p: BrowserPage, name: string) {
  p.document.dispatchEvent(new p.window.KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
}

async function back(h: Harness) {
  h.p.window.history.back();
  await h.p.settle(150);
}

async function startEditing(h: Harness) {
  dialogCard(h.p)!.querySelector<HTMLElement>(".card-readonly button.setup-row-head")!.click();
  await h.p.settle(200);
  expect(dialogCard(h.p)!.classList.contains("poll-admin-card--new")).toBe(true);
}

/** Types into the title, moving on from the first step when the wizard stands there. */
async function makeAnEdit(h: Harness) {
  if (!dialogCard(h.p)!.querySelector(".wizard-fields .m3-field-input")) {
    dialogCard(h.p)!.querySelector<HTMLButtonElement>(".wizard-primary")!.click();
    await h.p.settle(200);
  }
  const field = dialogCard(h.p)!.querySelector<HTMLInputElement>(".wizard-fields .m3-field-input")!;
  field.value = field.value + " changed";
  field.dispatchEvent(new h.p.window.Event("input", { bubbles: true }));
  await h.p.settle(50);
}

async function openMenu(h: Harness) {
  dialogCard(h.p)!.querySelector<HTMLButtonElement>(".card-readonly-header .actions-menu-trigger")!.click();
  await h.p.settle(50);
}

async function choose(h: Harness, item: string) {
  Array.from(dialogCard(h.p)!.querySelectorAll<HTMLElement>('.actions-menu [role="menuitem"]')).find((m) => m.textContent === item)!.click();
  await h.p.settle(100);
}

async function answer(h: Harness, selector: string) {
  h.p.document.querySelector<HTMLButtonElement>(".modal-backdrop " + selector)!.click();
  await h.p.settle(300);
}

describe("CardDialog", () => {
  function card(p: BrowserPage) {
    const element = p.document.createElement("div");
    element.className = "poll-admin-card";
    element.innerHTML = '<p id="t">Title</p><button type="button">First</button>';
    return element;
  }

  it("shows the element under the header, makes the rest of the page inert, and undoes it all on close", async () => {
    const h = await open("admin");
    const { p } = h;
    const opener = p.document.getElementById("createPollBtn")!;
    const element = card(p);
    p.window.CardDialog.open(element, { pid: "p1", labelledBy: "t", returnFocus: opener, onDismiss: () => {} });

    const box = dialog(p)!;
    expect(box.getAttribute("role")).toBe("dialog");
    expect(box.getAttribute("aria-modal")).toBe("true");
    expect(box.getAttribute("aria-labelledby")).toBe("t");
    expect(box.firstElementChild).toBe(element);
    const page = p.document.querySelector("body > .page");
    expect(page).not.toBeNull();
    expect(scrim(p)!.parentElement).toBe(page);
    expect(box.parentElement).toBe(page);
    expect(page!.contains(p.document.getElementById("site-header"))).toBe(true);
    expect(inert(p.document.getElementById("site-header"))).toBe(false);
    expect(inert(p.document.getElementById("pollList"))).toBe(true);
    expect(inert(box)).toBe(false);
    expect(p.document.documentElement.classList.contains("card-dialog-open")).toBe(true);
    expect(p.document.activeElement).toBe(element.querySelector("button"));

    p.window.CardDialog.close();
    await p.settle(100);
    expect(dialog(p)).toBeNull();
    expect(scrim(p)).toBeNull();
    expect(p.document.querySelectorAll("[inert]").length).toBe(0);
    expect(p.document.documentElement.classList.contains("card-dialog-open")).toBe(false);
    expect(p.document.activeElement).toBe(opener);
  });

  it("keeps the card's header in place and leaves room to scroll the card up to its dates panel; the room dismisses like the scrim (TWEAK26)", async () => {
    const h = await open("admin");
    const { p } = h;
    const element = p.document.createElement("div");
    element.className = "poll-admin-card";
    element.innerHTML = '<div class="card-readonly-header"></div><div class="card-readonly"><div class="card-dates-panel"></div></div>';
    const header = element.querySelector<HTMLElement>(".card-readonly-header")!;
    Object.defineProperty(header, "offsetHeight", { configurable: true, value: 60 });
    element.getBoundingClientRect = () => ({ top: 0, bottom: 900 }) as DOMRect;
    element.querySelector<HTMLElement>(".card-dates-panel")!.getBoundingClientRect = () => ({ top: 700, bottom: 860 }) as DOMRect;
    const calls: string[] = [];
    p.window.CardDialog.open(element, { onDismiss: (reason: string) => { calls.push(reason); } });
    const box = dialog(p)!;
    Object.defineProperty(box, "clientHeight", { configurable: true, value: 640 });
    h.resize(element, 900);
    // 640 high, less the header (60) and the card from its dates panel down (900 - 700).
    expect(box.style.getPropertyValue("--card-dialog-room")).toBe("380px");
    expect(box.style.getPropertyValue("--card-dialog-header")).toBe("60px");
    element.click();
    expect(calls).toEqual([]);
    box.click();
    expect(calls).toEqual(["scrim"]);
    p.window.CardDialog.close();
    await p.settle(100);
    const css = readFileSync(path.resolve("src/public/card-dialog-m3.css"), "utf8");
    expect(css).toContain(".card-dialog::after{ content:\"\"; display:block; height:var(--card-dialog-room, 0px); }");
    expect(css).toContain(".card-dialog > .poll-admin-card > .card-readonly-header{ position:sticky; top:0; z-index:4; }");
  });

  it("keeps the tallest height the card has had since it opened, and starts again on the next open", async () => {
    const h = await open("admin");
    const { p } = h;
    const element = card(p);
    p.window.CardDialog.open(element, { onDismiss: () => {} });
    const grown = () => dialog(p)!.style.getPropertyValue("--card-dialog-grown");
    h.resize(element, 400);
    expect(grown()).toBe("400px");
    h.resize(element, 700);
    expect(grown()).toBe("700px");
    h.resize(element, 500);
    expect(grown()).toBe("700px");
    p.window.CardDialog.close();
    await p.settle(100);

    h.resize(element, 300);
    p.window.CardDialog.open(element, { onDismiss: () => {} });
    expect(grown()).toBe("300px");
  });

  it("pushes one history entry, pops it on close, and ignores that pop", async () => {
    const h = await open("admin");
    const { p } = h;
    const calls: string[] = [];
    p.window.CardDialog.open(card(p), { pid: "p1", onDismiss: (reason: string) => { calls.push(reason); } });
    expect(h.pushes).toBe(1);
    expect(p.window.history.state.cardDialogPid).toBe("p1");
    p.window.CardDialog.close();
    await p.settle(150);
    expect(h.backs).toBe(1);
    expect(calls).toEqual([]);
    expect(p.window.history.state?.cardDialogPid).toBeUndefined();
  });

  it("asks the list on Back, and pushes the entry again when the dialog stays open", async () => {
    const h = await open("admin");
    const { p } = h;
    const calls: string[] = [];
    p.window.CardDialog.open(card(p), { pid: "p1", onDismiss: (reason: string) => { calls.push(reason); } });
    await back(h);
    expect(calls).toEqual(["back"]);
    expect(p.window.CardDialog.isOpen()).toBe(true);
    expect(h.pushes).toBe(2);

    // A Back the list accepts closes without popping a second entry.
    p.window.CardDialog.close();
    await p.settle(150);
    expect(h.backs).toBe(2);
  });

  it("asks the list on a tap outside and on Escape, but not on an Escape taken already or meant for a confirmation", async () => {
    const h = await open("admin");
    const { p } = h;
    const calls: string[] = [];
    p.window.CardDialog.open(card(p), { onDismiss: (reason: string) => { calls.push(reason); } });
    scrim(p)!.click();
    key(p, "Escape");
    await p.settle(20);
    expect(calls).toEqual(["scrim", "escape"]);

    const taken = (event: KeyboardEvent) => event.preventDefault();
    p.document.addEventListener("keydown", taken, { once: true });
    key(p, "Escape");
    const backdrop = p.document.createElement("div");
    backdrop.className = "modal-backdrop";
    p.document.body.appendChild(backdrop);
    key(p, "Escape");
    await p.settle(20);
    expect(calls).toEqual(["scrim", "escape"]);
  });

  it("drops a dialog's history mark left in the state of a page loaded again", async () => {
    const h = await open("admin", { state: { cardDialogPid: "old", kept: 1 } });
    expect(h.p.window.history.state).toEqual({ kept: 1 });
  });
});

for (const which of ["admin", "manage"] as const) {
  describe(`a row opens the dialog (/${which})`, () => {
    it("shows the card in the dialog on a phone, with the row marked open and its panel hidden", async () => {
      await seed(which, { title: "First poll", pollState: "INITIALIZED" }, { title: "Second poll", pollState: "INITIALIZED" });
      const h = await open(which);
      await tapRow(h, "Second poll");
      const { p } = h;
      const result = resultOf(p, "Second poll");
      const row = rowOf(p, "Second poll");
      expect(dialogCard(p)!.dataset.pid).toBe(result.dataset.pid);
      expect(result.classList.contains("admin-result--open")).toBe(true);
      expect(row.getAttribute("aria-haspopup")).toBe("dialog");
      expect(row.getAttribute("aria-expanded")).not.toBe("true");
      expect(result.querySelector<HTMLElement>(".admin-result-panel")!.hidden).toBe(true);
      expect(dialog(p)!.getAttribute("aria-labelledby")).toBe("card-title-" + result.dataset.pid);
      expect(p.document.getElementById("card-title-" + result.dataset.pid)!.textContent).toContain("Second poll");
      expect(inert(p.document.getElementById("site-header"))).toBe(false);
      expect(inert(p.document.getElementById("pollList"))).toBe(true);
      expect(p.document.querySelectorAll(".poll-admin-card").length).toBe(1);
    });

    it("keeps the card in its row on a wider screen", async () => {
      await seed(which, { title: "First poll", pollState: "INITIALIZED" }, { title: "Second poll", pollState: "INITIALIZED" });
      const h = await open(which, { phone: false });
      await tapRow(h, "Second poll");
      const result = resultOf(h.p, "Second poll");
      expect(dialog(h.p)).toBeNull();
      expect(result.querySelector(".admin-result-panel > .poll-admin-card")).not.toBeNull();
      expect(rowOf(h.p, "Second poll").getAttribute("aria-expanded")).toBe("true");
      expect(rowOf(h.p, "Second poll").hasAttribute("aria-haspopup")).toBe(false);
    });

    it("closes the read-only card on a tap outside, Escape and Back, giving the focus back to its row", async () => {
      await seed(which, { title: "First poll", pollState: "INITIALIZED" }, { title: "Second poll", pollState: "INITIALIZED" });
      const h = await open(which);
      for (const close of [
        async () => { scrim(h.p)!.click(); await h.p.settle(100); },
        async () => { key(h.p, "Escape"); await h.p.settle(100); },
        async () => back(h)
      ]) {
        await tapRow(h, "First poll");
        expect(dialog(h.p)).not.toBeNull();
        await close();
        expect(dialog(h.p)).toBeNull();
        expect(resultOf(h.p, "First poll").classList.contains("admin-result--open")).toBe(false);
        expect(h.p.document.activeElement).toBe(rowOf(h.p, "First poll"));
      }
    });

    it("closes the read-only card with its X and its Close button, in the dialog and in the row, giving the focus back to its row", async () => {
      await seed(which, { title: "First poll", pollState: "INITIALIZED" }, { title: "Second poll", pollState: "INITIALIZED" });
      for (const phone of [true, false]) {
        const h = await open(which, { phone });
        for (const selector of [".card-readonly-header .card-actions > .card-close", ".card-readonly-footer > .card-close-btn"]) {
          await tapRow(h, "First poll");
          const card = phone ? dialogCard(h.p)! : resultOf(h.p, "First poll").querySelector<HTMLElement>(".admin-result-panel > .poll-admin-card")!;
          const close = card.querySelector<HTMLButtonElement>(selector)!;
          expect(close.getAttribute("aria-label")).toBe("Close poll: First poll");
          close.click();
          await h.p.settle(100);
          expect(dialog(h.p)).toBeNull();
          expect(resultOf(h.p, "First poll").classList.contains("admin-result--open")).toBe(false);
          expect(h.p.document.querySelector(".poll-admin-card")).toBeNull();
          expect(h.p.document.activeElement).toBe(rowOf(h.p, "First poll"));
        }
        expect(h.backs).toBe(phone ? 2 : 0);
      }
    });

    it("keeps the X and Close while a step is open", async () => {
      await seed(which, { title: "First poll", pollState: "INITIALIZED" });
      const h = await open(which);
      await tapRow(h, "First poll");
      expect(dialogCard(h.p)!.querySelector(".card-close")).not.toBeNull();
      expect(button(dialogCard(h.p)!, "Close")).toBeTruthy();
      await startEditing(h);
      expect(dialogCard(h.p)!.querySelectorAll(".card-close, .card-close-btn").length).toBe(2);
    });

    it("stays open after OK and after Cancel, with the step closed, and Close then leaves for the list", async () => {
      await seed(which, { title: "First poll", pollState: "INITIALIZED" }, { title: "Second poll", pollState: "INITIALIZED" });
      const h = await open(which);
      await tapRow(h, "First poll");
      await startEditing(h);
      button(dialogCard(h.p)!, "OK").click();
      await h.p.settle(400);
      expect(dialog(h.p)).not.toBeNull();
      expect(dialogCard(h.p)!.classList.contains("poll-admin-card--new")).toBe(false);
      expect(dialogCard(h.p)!.querySelector(".card-readonly")).not.toBeNull();
      expect(dialogCard(h.p)!.textContent).not.toContain("Saved");
      expect(dialogCard(h.p)!.querySelector(".card-status-line")?.textContent ?? "").toBe("");
      expect(snackbar(h.p)).toBe("");

      await startEditing(h);
      button(dialogCard(h.p)!, "Cancel").click();
      await h.p.settle(400);
      expect(dialog(h.p)).not.toBeNull();
      expect(dialogCard(h.p)!.classList.contains("poll-admin-card--new")).toBe(false);

      button(dialogCard(h.p)!, "Close").click();
      await h.p.settle(200);
      expect(dialog(h.p)).toBeNull();
      expect(h.p.document.activeElement).toBe(rowOf(h.p, "First poll"));
    });
  });
}

describe("editing in the dialog", () => {
  it("keeps the card in the same dialog and history entry, grows with taller steps and never shrinks", async () => {
    await seed("admin", { title: "Draft poll", pollState: "INITIALIZED" }, { title: "Other poll", pollState: "INITIALIZED" });
    const h = await open("admin");
    await tapRow(h, "Draft poll");
    const box = dialog(h.p)!;
    const element = dialogCard(h.p)!;
    await startEditing(h);
    expect(dialog(h.p)).toBe(box);
    expect(dialogCard(h.p)).toBe(element);
    expect(h.pushes).toBe(1);

    const grown = () => box.style.getPropertyValue("--card-dialog-grown");
    h.resize(element, 400);
    h.resize(element, 700);
    h.resize(element, 500);
    expect(grown()).toBe("700px");
  });

  it("scrolls the dialog back to the card's top when OK or Cancel closes the step (TWEAK29)", async () => {
    await seed("admin", { title: "Draft poll", pollState: "INITIALIZED" }, { title: "Other poll", pollState: "INITIALIZED" });
    const h = await open("admin");
    await tapRow(h, "Draft poll");
    // jsdom keeps no scroll position: the dialog's is held here.
    let top = 0;
    Object.defineProperty(dialog(h.p)!, "scrollTop", { configurable: true, get: () => top, set: (value: number) => { top = value; } });
    for (const press of ["Cancel", "OK"]) {
      await startEditing(h);
      top = 300;
      button(dialogCard(h.p)!, press).click();
      await h.p.settle(300);
      expect(dialogCard(h.p)!.querySelector(".setup-row.is-open"), press).toBeNull();
      expect(dialog(h.p)!.scrollTop, press).toBe(0);
    }
  });

  it("brings the open step's head to the dialog's top, under the card's header (TWEAK28)", async () => {
    await seed("admin", { title: "Draft poll", pollState: "INITIALIZED" }, { title: "Other poll", pollState: "INITIALIZED" });
    const h = await open("admin");
    await tapRow(h, "Draft poll");
    await startEditing(h);
    const blocks: string[] = [];
    h.p.window.HTMLElement.prototype.scrollIntoView = function (this: HTMLElement, options?: boolean | ScrollIntoViewOptions) {
      if (this.matches(".setup-row.is-open > .setup-row-head")) blocks.push(String(typeof options === "object" ? options.block : options));
    };
    dialogCard(h.p)!.querySelector<HTMLButtonElement>(".wizard-primary")!.click();
    await h.p.settle(200);
    expect(blocks).toContain("start");
    expect(blocks).not.toContain("nearest");
    const css = readFileSync(path.resolve("src/public/card-dialog-m3.css"), "utf8");
    expect(css).toContain(".card-dialog .setup-row.is-open > .setup-row-head{ scroll-margin-top:var(--card-dialog-header, 0px); }");
  });

  it("does not scroll the row behind the dialog when the step changes", async () => {
    await seed("admin", { title: "Draft poll", pollState: "INITIALIZED" }, { title: "Other poll", pollState: "INITIALIZED" });
    const h = await open("admin");
    await tapRow(h, "Draft poll");
    await startEditing(h);
    let scrolled = 0;
    rowOf(h.p, "Draft poll").scrollIntoView = () => { scrolled++; };
    dialogCard(h.p)!.querySelector<HTMLButtonElement>(".wizard-primary")!.click();
    await h.p.settle(200);
    expect(scrolled).toBe(0);
    expect(dialogCard(h.p)!.querySelector<HTMLElement>(".setup-row.is-open")!.dataset.step).toBe("2");
  });
});

describe("closing (/admin)", () => {
  async function editing(changed: boolean) {
    await seed("admin", { title: "Draft poll", pollState: "INITIALIZED" }, { title: "Other poll", pollState: "INITIALIZED" });
    const h = await open("admin");
    await tapRow(h, "Draft poll");
    await startEditing(h);
    if (changed) await makeAnEdit(h);
    return h;
  }

  it("with an actions menu open, a tap outside or Escape closes only the menu", async () => {
    await seed("admin", { title: "Closed poll", pollState: "CLOSED" }, { title: "Other poll", pollState: "CLOSED" });
    const h = await open("admin");
    await tapRow(h, "Closed poll");
    const menu = () => dialogCard(h.p)!.querySelector<HTMLElement>(".card-readonly-header .actions-menu")!;
    await openMenu(h);
    expect(menu().hidden).toBe(false);
    scrim(h.p)!.click();
    await h.p.settle(50);
    expect(menu().hidden).toBe(true);
    expect(dialog(h.p)).not.toBeNull();

    await openMenu(h);
    key(h.p, "Escape");
    await h.p.settle(50);
    expect(menu().hidden).toBe(true);
    expect(dialog(h.p)).not.toBeNull();
  });

  it("asks before Cancel discards changes; Keep editing keeps the dialog", async () => {
    const h = await editing(true);
    button(dialogCard(h.p)!, "Cancel").click();
    await h.p.settle(150);
    expect(h.p.document.querySelector(".modal-backdrop .modal-headline")!.textContent).toBe("Discard changes?");
    await answer(h, ".modal-keep");
    expect(dialog(h.p)).not.toBeNull();
    expect(dialogCard(h.p)!.classList.contains("poll-admin-card--new")).toBe(true);
  });

  for (const [name, leave] of [
    ["a tap outside", (h: Harness) => scrim(h.p)!.click()],
    ["Escape", (h: Harness) => key(h.p, "Escape")],
    ["Back", (h: Harness) => h.p.window.history.back()],
    ["the X", (h: Harness) => dialogCard(h.p)!.querySelector<HTMLButtonElement>(".card-close")!.click()]
  ] as const) {
    it(`saves the open step and closes the dialog on ${name}`, async () => {
      const h = await editing(true);
      leave(h);
      await h.p.settle(400);
      expect(h.p.document.querySelector(".modal-backdrop")).toBeNull();
      expect(dialog(h.p)).toBeNull();
      expect(h.sent.some((r) => r.method === "POST" && r.url.endsWith("/save"))).toBe(true);
    });
  }

  it("closes an unchanged edit at once on Escape, and lets the edit session go", async () => {
    const h = await editing(false);
    key(h.p, "Escape");
    await h.p.settle(300);
    expect(h.p.document.querySelector(".modal-backdrop")).toBeNull();
    expect(dialog(h.p)).toBeNull();
    expect(h.sent.some((r) => r.method === "DELETE" && r.url.endsWith("/edit-session"))).toBe(true);
  });

  it("keeps the dialog open with the error on the card when OK fails", async () => {
    const h = await editing(false);
    h.failures.set("/save", 500);
    button(dialogCard(h.p)!, "OK").click();
    await h.p.settle(300);
    expect(dialog(h.p)).not.toBeNull();
    expect(dialogCard(h.p)!.querySelector(".wizard-footer-notice")!.textContent).toContain("The server failed.");
  });

  it("stays open on Go Live, after Finish set-up and from the read-only face, with the focus on the Go Live row", async () => {
    const choices = [{ id: "c1", label: "Red", position: 0 }, { id: "c2", label: "Blue", position: 1 }];
    const passed = [1, 2, 3, 4, 5];
    await seed("admin", { title: "Draft poll", pollState: "INITIALIZED", choices, setupStepsSeen: passed }, { title: "Other poll", pollState: "INITIALIZED", choices, setupStepsSeen: passed });
    const h = await open("admin");
    await tapRow(h, "Draft poll");
    // The last step, then Finish set-up: with every row closed and Done, the list's last row offers Go Live.
    const heads = dialogCard(h.p)!.querySelectorAll<HTMLButtonElement>(".card-readonly .setup-row > button.setup-row-head");
    heads[heads.length - 1]!.click();
    await h.p.settle(200);
    button(dialogCard(h.p)!, "OK").click();
    await h.p.settle(200);
    dialogCard(h.p)!.querySelector<HTMLButtonElement>("button.setup-go-live")!.click();
    await h.p.settle(500);
    const liveRow = () => dialogCard(h.p)!.querySelector<HTMLElement>(".card-readonly .setup-final > .setup-row-head")!;
    expect(dialog(h.p)).not.toBeNull();
    expect(liveRow().querySelector(".setup-row-line")!.textContent).toBe("Your poll is live.");
    expect(h.p.document.activeElement).toBe(liveRow());

    button(dialogCard(h.p)!, "Close").click();
    await h.p.settle(300);
    expect(dialog(h.p)).toBeNull();
    await tapRow(h, "Other poll");
    const publish = dialogCard(h.p)!.querySelector<HTMLButtonElement>("button.setup-go-live")!;
    publish.click();
    await h.p.settle(600);
    expect(dialog(h.p)).not.toBeNull();
    expect(h.p.document.activeElement).toBe(liveRow());
  });

  it("closes on a confirmed Delete with a snackbar, and stays open when it is cancelled", async () => {
    await seed("admin", { title: "Draft poll", pollState: "INITIALIZED" }, { title: "Other poll", pollState: "INITIALIZED" });
    const h = await open("admin");
    await tapRow(h, "Draft poll");
    dialogCard(h.p)!.querySelector<HTMLButtonElement>(".card-state-buttons .card-delete-btn")!.click();
    await h.p.settle(100);
    await answer(h, ".modal-keep");
    expect(dialog(h.p)).not.toBeNull();

    dialogCard(h.p)!.querySelector<HTMLButtonElement>(".card-state-buttons .card-delete-btn")!.click();
    await h.p.settle(100);
    await answer(h, ".modal-discard");
    expect(dialog(h.p)).toBeNull();
    expect(rowOf(h.p, "Draft poll")).toBeUndefined();
    expect(snackbar(h.p)).toBe("Poll deleted.");
  });

  it("closes on Duplicate and brings the copy's row into view", async () => {
    await seed("admin", { title: "Draft poll", pollState: "INITIALIZED" });
    const h = await open("admin");
    // A list of one poll opens nothing by itself on a phone.
    expect(dialog(h.p)).toBeNull();
    await tapRow(h, "Draft poll");
    const scrolled: string[] = [];
    h.p.window.HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) {
      scrolled.push(this.closest<HTMLElement>(".admin-result")?.dataset.pid ?? "");
    };
    await openMenu(h);
    await choose(h, "Duplicate This Poll");
    await h.p.settle(300);
    expect(dialog(h.p)).toBeNull();
    const copy = Array.from(h.p.document.querySelectorAll<HTMLElement>("#pollList .admin-result")).find(
      (r) => r.querySelector(".admin-result-title")!.textContent !== "Draft poll"
    )!;
    expect(scrolled).toContain(copy.dataset.pid);
  });

  it("closes on Hide Poll from the menu", async () => {
    await seed("admin", { title: "Closed poll", pollState: "CLOSED" }, { title: "Other poll", pollState: "CLOSED" });
    const h = await open("admin");
    await tapRow(h, "Closed poll");
    await openMenu(h);
    await choose(h, "Hide Poll");
    await answer(h, ".modal-discard");
    expect(dialog(h.p)).toBeNull();
  });

  it("stays open, showing the new state, after End voting", async () => {
    await seed("admin", { title: "Live poll", pollState: "OPEN" }, { title: "Other poll", pollState: "OPEN" });
    const h = await open("admin");
    await tapRow(h, "Live poll");
    button(dialogCard(h.p)!, "End voting").click();
    await h.p.settle(400);
    expect(dialog(h.p)).not.toBeNull();
    expect(dialogCard(h.p)!.querySelector(".card-state-value")!.textContent).toBe(
      h.p.window.AdminCard.stateWords("CLOSED")
    );
  });

  it("closes a read-only card whose poll a refresh no longer lists, and keeps an editing one", async () => {
    const [draft, other] = await seed("admin", { title: "Draft poll", pollState: "INITIALIZED" }, { title: "Other poll", pollState: "INITIALIZED" });
    const h = await open("admin");
    await tapRow(h, "Other poll");
    await ctx.db.deleteFrom("polls").where("id", "=", other!._id).execute();
    await h.refresh();
    expect(dialog(h.p)).toBeNull();

    await tapRow(h, "Draft poll");
    await startEditing(h);
    await ctx.db.deleteFrom("polls").where("id", "=", draft!._id).execute();
    await h.refresh();
    expect(dialogCard(h.p)!.classList.contains("poll-admin-card--new")).toBe(true);
  });

  it("stays open when something in the header is clicked", async () => {
    await seed("admin", { title: "Draft poll", pollState: "INITIALIZED" }, { title: "Other poll", pollState: "INITIALIZED" });
    const h = await open("admin");
    await tapRow(h, "Draft poll");
    const header = h.p.document.getElementById("site-header")!;
    const inHeader = h.p.document.createElement("button");
    header.appendChild(inHeader);
    inHeader.click();
    await h.p.settle(50);
    expect(dialog(h.p)).not.toBeNull();
  });
});

describe("closing (/manage)", () => {
  it("closes on Hide Poll from the menu", async () => {
    await seed("manage", { title: "Closed poll", pollState: "CLOSED" }, { title: "Other poll", pollState: "CLOSED" });
    const h = await open("manage");
    await tapRow(h, "Closed poll");
    await openMenu(h);
    await choose(h, "Hide Poll");
    await answer(h, ".modal-discard");
    expect(dialog(h.p)).toBeNull();
  });
});

describe("the button row in the dialog", () => {
  it("ends the open step, and is not pinned to the dialog's bottom edge", async () => {
    await seed("admin", { title: "Draft poll", pollState: "INITIALIZED" }, { title: "Other poll", pollState: "INITIALIZED" });
    const h = await open("admin");
    await tapRow(h, "Draft poll");
    await startEditing(h);
    const footers = dialogCard(h.p)!.querySelectorAll(".wizard-footer");
    expect(footers.length).toBe(1);
    expect(dialogCard(h.p)!.querySelector(".setup-row.is-open")!.lastElementChild).toBe(footers[0]);
    expect(readFileSync(path.resolve("src/public/card-dialog-m3.css"), "utf8")).not.toContain("wizard-footer");
  });
});

describe("pull-to-refresh with the dialog open", () => {
  it("lets a pull at the dialog's top pass on to the browser: the dialog's rule sets no overscroll-behavior", () => {
    const sheet = readFileSync(path.resolve("src/public/card-dialog-m3.css"), "utf8");
    const rule = sheet.match(/\.card-dialog\{[^}]*\}/)![0];
    expect(rule).toContain("overflow-y:auto;");
    expect(rule).not.toContain("overscroll-behavior");
  });
});

describe("other openings", () => {
  it("opens a new poll's Step 1 in the dialog from Create new poll", async () => {
    const h = await open("admin");
    h.p.document.getElementById("createPollBtn")!.click();
    await h.p.settle(400);
    expect(dialogCard(h.p)!.classList.contains("poll-admin-card--new")).toBe(true);
    expect(dialogCard(h.p)!.querySelector<HTMLElement>(".setup-row.is-open")!.dataset.step).toBe("1");
  });

  it("opens a linked poll in the dialog, and its editor with &edit=1", async () => {
    const [draft] = await seed("admin", { title: "Draft poll", pollState: "INITIALIZED" }, { title: "Other poll", pollState: "INITIALIZED" });
    let h = await open("admin", { url: "http://localhost/admin?PID=" + draft!._id });
    expect(dialogCard(h.p)!.dataset.pid).toBe(draft!._id);
    expect(dialogCard(h.p)!.classList.contains("poll-admin-card--new")).toBe(false);

    h = await open("admin", { url: "http://localhost/admin?PID=" + draft!._id + "&edit=1" });
    await h.p.settle(300);
    expect(dialogCard(h.p)!.classList.contains("poll-admin-card--new")).toBe(true);
  });

  it("opens the only poll of a fresh list on a wide screen, as before", async () => {
    await seed("admin", { title: "Only poll", pollState: "INITIALIZED" });
    const h = await open("admin", { phone: false });
    expect(resultOf(h.p, "Only poll").classList.contains("admin-result--open")).toBe(true);
    expect(dialog(h.p)).toBeNull();
  });

  it("moves an open card with its edits between the dialog and its row when the width crosses the phone's", async () => {
    await seed("admin", { title: "Draft poll", pollState: "INITIALIZED" }, { title: "Other poll", pollState: "INITIALIZED" });
    const h = await open("admin");
    await tapRow(h, "Draft poll");
    await startEditing(h);
    await makeAnEdit(h);
    const element = dialogCard(h.p)!;
    const step = () => element.querySelector<HTMLElement>(".setup-row.is-open")!.dataset.step;
    const before = step();
    const backs = h.backs;

    h.setPhone(false);
    await h.p.settle(150);
    expect(dialog(h.p)).toBeNull();
    expect(resultOf(h.p, "Draft poll").querySelector(".admin-result-panel > .poll-admin-card")).toBe(element);
    expect(step()).toBe(before);
    expect(element.querySelector<HTMLInputElement>(".wizard-fields .m3-field-input")!.value).toContain("changed");
    expect(h.backs).toBe(backs + 1);

    h.setPhone(true);
    await h.p.settle(150);
    expect(dialogCard(h.p)).toBe(element);
    expect(step()).toBe(before);
  });
});

describe("the dialog in the header's stacking context (TWEAK73)", () => {
  it("keeps the dialog under the header, both in .page, and Back to top out of sight while it is open", () => {
    const css = readFileSync(path.resolve("src/public/card-dialog-m3.css"), "utf8");
    expect(css).toContain("html.card-dialog-open .back-to-top-fab{ visibility:hidden; }");
    expect(readFileSync(path.resolve("src/public/tabs.css"), "utf8")).toMatch(/\.page\{[^}]*position:relative;[^}]*z-index:1;/);
    expect(readFileSync(path.resolve("src/public/cardDialog.js"), "utf8")).toContain('(document.querySelector("body > .page") || document.body).append(scrim, box);');
  });
});
