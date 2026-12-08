import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startTestContext, type TestContext } from "./helpers/setup.js";
import { makePoll, polls } from "./helpers/poll-fixtures.js";
import { openPage, type BrowserPage } from "./helpers/browser.js";
import { newestSweep, trendingSweep } from "../src/polls/sweeps.js";
import type { Poll } from "../src/polls/store.js";
import { renderNotesHtml, renderNotesPreview } from "../src/polls/notes.js";

let ctx: TestContext;
let page: BrowserPage | null = null;

beforeAll(async () => {
  ctx = await startTestContext({
    ENV_MIN_MANUAL_REFRESH_INTERVAL: "1",
    ENV_TRENDING_POLLS_RECOMPUTE_SWEEP_INTERVAL: "1000"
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
  for (const key of await ctx.cache.scan("floor:*")) await ctx.cache.del(key);
  for (const key of await ctx.cache.scan("pageload:*")) await ctx.cache.del(key);
});

type Observed = { callback: () => void; targets: Element[] };
type CardApi = { applyPoll(detail: Record<string, unknown>): void; setMaximized(on: boolean): void };
type CardWindow = BrowserPage["window"] & {
  observed: Observed[];
  PollCard: { mount(container: Element, pid: string, opts: Record<string, unknown>): CardApi };
};

describe("notes on the poll card", () => {
  async function openCardPage(): Promise<BrowserPage> {
    const opened = await openPage(ctx, "index.html", {
      scripts: ["discardDialog.js", "pollCard.js"],
      beforeScripts: (window) => {
        const observed: Observed[] = [];
        (window as unknown as CardWindow).observed = observed;
        (window as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
          entry: Observed;
          constructor(callback: () => void) {
            this.entry = { callback, targets: [] };
            observed.push(this.entry);
          }
          observe(target: Element) { this.entry.targets.push(target); }
          unobserve() {}
          disconnect() {}
        };
      }
    });
    page = opened;
    return opened;
  }

  function detail(overrides: Record<string, unknown> = {}) {
    return {
      pid: "p1", title: "Picnic", subtitle: "Saturday", notesPreviewHtml: "", hasMoreNotes: false,
      choiceMode: "Single-Choice Poll", voteMutability: "Final-Vote Poll", pollState: "OPEN",
      choices: [{ id: "c1", label: "Yes", position: 0, count: 0, pct: 0 }, { id: "c2", label: "No", position: 1, count: 0, pct: 0 }],
      totalVoted: 0, myChoiceIds: [], bookmarked: false, canVote: true, contentVersion: 1, countsVersion: 1,
      ...overrides
    };
  }

  function mount(p: BrowserPage, onMaximize: (pid: string) => void = () => {}) {
    const host = p.document.createElement("div");
    p.document.body.appendChild(host);
    const card = (p.window as CardWindow).PollCard.mount(host, "p1", { onMaximize });
    return { card, viewport: host.lastElementChild as HTMLElement };
  }

  const notes = (viewport: HTMLElement) => viewport.querySelector<HTMLElement>(".poll-notes")!;
  const more = (viewport: HTMLElement) => viewport.querySelector<HTMLElement>(".poll-notes-more")!;

  it("puts the notes between the title row and the choices, on the front only", async () => {
    const p = await openCardPage();
    const { card, viewport } = mount(p);
    card.applyPoll(detail({ notesPreviewHtml: "<strong>Bring</strong> a plate" }));
    expect(viewport.querySelectorAll(".poll-notes")).toHaveLength(1);
    expect(viewport.querySelector(".card-back .poll-notes")).toBeNull();
    const box = notes(viewport);
    const row = viewport.querySelector(".card-front .poll-title-row")!;
    const choices = viewport.querySelector(".card-front .results-scroll-wrap")!;
    expect(row.compareDocumentPosition(box) & p.window.Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(box.compareDocumentPosition(choices) & p.window.Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(box.hidden).toBe(false);
    expect(box.querySelector(".poll-notes-body")!.innerHTML).toBe("<strong>Bring</strong> a plate");
    // TWEAK34: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. "(?) Read Me:" leads the notes, before their body, on the same line.
    const prefix = box.querySelector(".poll-notes-text > .poll-notes-prefix")!;
    expect(prefix.querySelector(".voting-instruction-icon")).not.toBeNull();
    expect(prefix.querySelector(".poll-notes-label")!.textContent).toBe("Read Me:");
    expect(prefix.nextElementSibling!.classList.contains("poll-notes-body")).toBe(true);
    expect(box.querySelector(".poll-notes-text")!.textContent).toBe("Read Me: Bring a plate");
    expect(more(viewport).textContent).toBe("read more...");
    expect(more(viewport).querySelector("svg")).toBeNull();
  });

  it("fills the notes and read more with --poll-notes-background (#E0E0E0 in Light), read more turning brand green while the notes are hovered", () => {
    const sheet = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8");
    const rule = (selector: string) => sheet.slice(sheet.indexOf(selector + "{")).split("}")[0]!;
    expect(rule(".card-face .poll-notes")).toContain("background:var(--poll-notes-background);");
    expect(rule(".card-face .poll-notes-more")).toContain("background:var(--poll-notes-background);");
    expect(sheet).toContain(".card-face .poll-notes:hover .poll-notes-more{ background:var(--crowdpoll-green-100-percent); color:#FFFFFF; }");
    expect(sheet).not.toContain(".poll-notes-more:hover");
    const tokens = readFileSync(path.resolve("src/public/m3-tokens.css"), "utf8");
    expect(tokens).toContain("--poll-notes-background:#E0E0E0;");
    expect(tokens).toContain("--poll-notes-background:var(--crowdpoll-color-light-control);");
  });

  it("hides the notes without any, and on a placeholder", async () => {
    const p = await openCardPage();
    const { card, viewport } = mount(p);
    card.applyPoll(detail());
    expect(notes(viewport).hidden).toBe(true);
    card.applyPoll(detail({ notesPreviewHtml: "Some notes" }));
    expect(notes(viewport).hidden).toBe(false);
    card.applyPoll({ pid: "p1", notPublished: true, createdByName: "Sam", notesPreviewHtml: "", hasMoreNotes: false });
    expect(notes(viewport).hidden).toBe(true);
  });

  // TWEAK22: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. Read more opens the Voting Notes panel, not the maximized view.
  it("shows Show more when there is more, or when the two lines overflow, and it opens the Voting Notes panel", async () => {
    const p = await openCardPage();
    const asked: string[] = [];
    const { card, viewport } = mount(p, (pid) => asked.push(pid));
    card.applyPoll(detail({ notesPreviewHtml: "Short", hasMoreNotes: false }));
    expect(more(viewport).hidden).toBe(true);
    card.applyPoll(detail({ notesPreviewHtml: "Long…", hasMoreNotes: true }));
    expect(more(viewport).hidden).toBe(false);
    // The last line is cut by a quarter (TWEAK129) so read more sits beside it.
    expect(viewport.querySelector(".poll-notes-text")!.classList.contains("is-clipped")).toBe(true);
    more(viewport).click();
    expect(asked).toEqual([]);
    const panel = viewport.querySelector<HTMLElement>(".poll-notes-float")!;
    expect(panel.hidden).toBe(false);
    expect(panel.querySelector(".poll-notes-float-body")!.innerHTML).toBe("Long…");
  });

  it("shows Show more once a card drawn while hidden is shown and its notes overflow", async () => {
    const p = await openCardPage();
    const { card, viewport } = mount(p);
    card.applyPoll(detail({ notesPreviewHtml: "A line that wraps in a narrow card", hasMoreNotes: false }));
    expect(more(viewport).hidden).toBe(true);
    const text = viewport.querySelector<HTMLElement>(".poll-notes-text")!;
    Object.defineProperty(text, "scrollHeight", { configurable: true, value: 72 });
    Object.defineProperty(text, "clientHeight", { configurable: true, value: 40 });
    const observer = (p.window as CardWindow).observed.find((o) => o.targets.includes(text))!;
    observer.callback();
    expect(more(viewport).hidden).toBe(false);
    // Notes that overflow end halfway along the last line; notes that fit are not cut.
    expect(text.classList.contains("is-clipped")).toBe(true);
    Object.defineProperty(text, "scrollHeight", { configurable: true, value: 40 });
    observer.callback();
    expect(text.classList.contains("is-clipped")).toBe(false);
  });

  it("shows up to one and three quarter lines on every card: two lines, the last cut by a quarter when clipped (TWEAK129)", () => {
    const sheet = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8");
    const rule = (selector: string) => sheet.slice(sheet.indexOf(selector + "{")).split("}")[0]!;
    expect(rule(".card-face .poll-notes-text")).toContain("-webkit-line-clamp:2;");
    expect(rule(".card-face .poll-notes-text")).toContain("line-clamp:2;");
    expect(rule(".card-face .poll-notes-body")).toContain("display:inline;"); // TWEAK34: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
    expect(rule(".card-face .poll-notes-frame")).toContain("display:flex;");
    expect(rule(".card-face .poll-notes-text.is-clipped::before")).toContain("float:right;");
    expect(rule(".card-face .poll-notes-text.is-clipped .poll-notes-cut")).toContain("width:max(25%, 92px);");
    expect(rule(".card-face .voting-instruction-text.is-clipped .voting-instruction-cut")).toContain("width:max(25%, 92px);");
    // Read more sits in the cut half of the last line, the second, on wide cards and phones.
    expect(rule(".card-face .poll-notes")).toContain("position:relative;");
    expect(rule(".card-face .poll-notes")).toContain("padding:5px 0 5px 14px;");
    // Equal space above and below the text, in the same height as before (4px + 6px).
    expect(rule(".card-face .voting-instruction")).toContain("padding:5px 0 5px 14px;");
    // TWEAK127: read more at the box's right edge, its label 8px in, as the Voting Instruction's is.
    expect(rule(".card-face .poll-notes-more")).toMatch(/position:absolute;\s*(\/\*[^*]*\*\/\s*)?right:0;\s*bottom:2px;/);
    expect(rule(".card-face .poll-notes-more")).toContain("padding:0 8px;");
    expect(rule(".card-face .voting-instruction-more")).toMatch(/position:absolute;\s*(\/\*[^*]*\*\/\s*)?right:0;\s*bottom:2px;/);
    expect(rule(".card-face .voting-instruction-more")).toContain("padding:0 8px;");
    // The button's text is the notes' size, on wide cards and phones.
    expect(rule(".card-face .poll-notes")).toContain("font-size:var(--crowdpoll-notes-size);");
    expect(rule(".card-face .poll-notes-more")).toContain("font-size:var(--md-sys-typescale-body-medium-size);");
    const phone = readFileSync(path.resolve("src/public/phone-card-m3.css"), "utf8");
    expect(phone.slice(phone.indexOf(".card-face .poll-notes-more{")).split("}")[0]).toContain("font-size:var(--md-sys-typescale-body-medium-size);");
    expect(phone).not.toContain(".poll-notes-cut{ display:none; }");
    // The phone sheet needs no clamp of its own: the shared rule is already two lines.
    expect(phone).not.toContain(".card-face .poll-notes-text{");
    // TWEAK83: on a phone, both boxes' read more / read less sit 4px above the box's bottom.
    expect(phone).toContain(".card-face .poll-notes-more{ right:0; bottom:4px; }");
    expect(phone.match(/\.card-face \.voting-instruction-more\{[^}]*\}/)![0]).toContain("bottom:4px;");
    // TWEAK127: both phone read mores at the box's right edge, with 8px of hover pill each side.
    expect(phone.match(/\.card-face \.voting-instruction-more\{[^}]*\}/)![0]).toContain("padding:0 8px;");
    expect(phone.match(/\.card-face \.voting-instruction-more\{[^}]*\}/)![0]).toContain("right:0;");
    expect(phone.match(/\.card-face \.poll-notes-more\{[^}]*\}/)![0]).toContain("padding:0 8px;");
    expect(phone).not.toContain("line-clamp:1;");
  });

  it("maps the preview fields in toPollDetail, empty for a placeholder", async () => {
    const p = await openPage(ctx, "index.html", { scripts: ["deltaClient.js"] });
    page = p;
    const client = (p.window as unknown as { DeltaClient: {
      createTabState(): { cards: Map<string, unknown>; counts: Map<string, unknown> };
      toPollDetail(state: unknown, pid: string): Record<string, unknown>;
    } }).DeltaClient;
    const state = client.createTabState();
    state.cards.set("p1", { ...detail({ notesPreviewHtml: "<em>x</em>", hasMoreNotes: true }), choices: [] });
    state.cards.set("p2", { pid: "p2", notPublished: true, createdByName: "", contentVersion: 0 });
    expect(client.toPollDetail(state, "p1")).toMatchObject({ notesPreviewHtml: "<em>x</em>", hasMoreNotes: true });
    expect(client.toPollDetail(state, "p2")).toMatchObject({ notesPreviewHtml: "", hasMoreNotes: false });
  });
});

describe("the Voting Notes panel, on the grid and maximized (TWEAK22)", () => {
  const SCRIPTS = ["app.js", "discardDialog.js", "pollCard.js", "voteClient.js", "deltaClient.js", "lineGraph.js", "tabs.js", "trending.js", "newest.js", "searchTab.js", "liveResults.js"];
  const long = "**Bring** " + Array.from({ length: 80 }, (_, i) => `word${i}`).join(" ");

  async function seed(title: string, overrides: Partial<Poll> = {}) {
    const poll = makePoll({ _id: randomUUID(), title, subtitle: `${title} subtitle`, ...overrides });
    await polls(ctx).insertOne(poll);
    await trendingSweep(ctx, ctx.config, ctx.trendingPublisher);
    await newestSweep(ctx, ctx.config, ctx.newestPublisher);
    return poll;
  }

  async function open(fail = false): Promise<BrowserPage> {
    const opened = await openPage(ctx, "index.html", {
      scripts: SCRIPTS,
      beforeScripts: (window) => {
        Object.defineProperty(window, "scrollY", { value: 0, writable: true, configurable: true });
        window.scrollTo = (() => {}) as typeof window.scrollTo;
        if (!fail) return;
        const send = window.fetch;
        window.fetch = ((input: RequestInfo | URL, init?: RequestInit) =>
          String(input).endsWith("/card") ? Promise.reject(new TypeError("offline")) : send(input, init)) as typeof fetch;
      }
    });
    await opened.settle(50);
    page = opened;
    return opened;
  }

  function cardOf(p: BrowserPage, title: string): HTMLElement {
    return Array.from(p.document.querySelectorAll<HTMLElement>(".card-viewport"))
      .find((v) => v.querySelector(".card-front .poll-title")!.textContent === title)!;
  }

  async function maximize(p: BrowserPage, title: string) {
    (cardOf(p, title).querySelector(".maximize-btn") as HTMLElement).click();
    await p.settle(50);
    return p.document.querySelector<HTMLElement>(".maximized-card-grid:not([hidden]) .maximized-space-right")!;
  }

  const cardFetches = (p: BrowserPage, pid: string) => p.requests.filter((r) => r.url === `/api/polls/${pid}/card`).length;

  // TWEAK22: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The notes have no panel or tab of their own in the maximized view;
  // read more opens the card's Voting Notes panel, which reads the whole notes from the card endpoint.
  const panelOf = (p: BrowserPage, title: string) => cardOf(p, title).querySelector<HTMLElement>(".poll-notes-float");

  it("opens the whole notes in the card's Voting Notes panel from read more, with one fetch, and does not maximize", async () => {
    const poll = await seed("Noted", { notes: long });
    const p = await open();
    (cardOf(p, "Noted").querySelector(".poll-notes-more") as HTMLElement).click();
    await p.settle(50);
    expect(p.document.querySelector(".maximized-card-grid:not([hidden])")).toBeNull();
    const panel = panelOf(p, "Noted")!;
    expect(panel.hidden).toBe(false);
    expect(cardFetches(p, poll._id)).toBe(1);
    // TWEAK33: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The prefix is the (?) icon and "Read Me:".
    expect(panel.querySelector(".poll-notes-float-label")!.textContent).toBe("Read Me:");
    expect(panel.querySelector(".poll-notes-float-label")!.previousElementSibling!.classList.contains("voting-instruction-icon")).toBe(true);
    // TWEAK36: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The notes follow "Read Me: " on its line.
    expect(panel.querySelector(".poll-notes-float-label")!.nextSibling!.textContent).toBe(" ");
    const sheet = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8");
    const body = sheet.slice(sheet.indexOf(".poll-notes-float .poll-notes-float-body{")).split("}")[0]!;
    expect(body).toContain("display:inline;");
    expect(body).not.toContain("margin-top");
    expect(panel.querySelector(".poll-notes-float-body")!.innerHTML).toBe(renderNotesHtml(long));
    expect(cardOf(p, "Noted").querySelector(".poll-notes-body")!.innerHTML).toBe(renderNotesPreview(long).html);
    (panel.querySelector(".voting-instruction-float-close") as HTMLElement).click();
    expect(panel.hidden).toBe(true);
  });

  // TWEAK35: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
  it("closes the Voting Notes panel on a press outside it, not on one inside it", async () => {
    await seed("Pressed", { notes: long });
    const p = await open();
    (cardOf(p, "Pressed").querySelector(".poll-notes-more") as HTMLElement).click();
    await p.settle(50);
    const panel = panelOf(p, "Pressed")!;
    expect(panel.hidden).toBe(false);
    const press = (target: Element) => target.dispatchEvent(new p.window.Event("pointerdown", { bubbles: true }));
    press(panel.querySelector(".poll-notes-float-body")!);
    expect(panel.hidden).toBe(false);
    press(p.document.body);
    expect(panel.hidden).toBe(true);
  });

  // TWEAK37: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
  it("drops the click that closed the panel, so what lies under it acts only on the next press", async () => {
    await seed("Dropped", { notes: long });
    const p = await open();
    (cardOf(p, "Dropped").querySelector(".poll-notes-more") as HTMLElement).click();
    await p.settle(50);
    const panel = panelOf(p, "Dropped")!;
    expect(panel.hidden).toBe(false);
    const under = p.document.createElement("button");
    p.document.body.appendChild(under);
    let pressed = 0;
    let clicked = 0;
    under.addEventListener("pointerdown", () => pressed++);
    under.addEventListener("click", () => clicked++);
    const tap = () => {
      under.dispatchEvent(new p.window.Event("pointerdown", { bubbles: true }));
      under.click();
    };
    tap();
    expect(panel.hidden).toBe(true);
    expect([pressed, clicked]).toEqual([0, 0]);
    tap();
    expect([pressed, clicked]).toEqual([1, 1]);
    under.remove();
  });

  it("makes no fetch for notes the preview already shows whole, nor for a poll without notes", async () => {
    const short = await seed("Short", { notes: "Bring a hat" });
    const plain = await seed("Plain");
    const p = await open();
    (cardOf(p, "Short").querySelector(".poll-notes-text") as HTMLElement).click();
    await p.settle(50);
    expect(cardFetches(p, short._id)).toBe(0);
    expect(panelOf(p, "Short")!.querySelector(".poll-notes-float-body")!.textContent).toBe("Bring a hat");
    const side = await maximize(p, "Plain");
    expect(cardFetches(p, plain._id)).toBe(0);
    expect(side.querySelector(".maximized-notes")).toBeNull();
    expect(p.document.querySelector('.extras-tab[data-extra="notes"]')).toBeNull();
  });

  it("keeps the preview in the panel when the fetch fails", async () => {
    await seed("Offline", { notes: long });
    const p = await open(true);
    (cardOf(p, "Offline").querySelector(".poll-notes-more") as HTMLElement).click();
    await p.settle(50);
    expect(panelOf(p, "Offline")!.querySelector(".poll-notes-float-body")!.innerHTML).toBe(renderNotesPreview(long).html);
  });

  it("opens the panel from the maximized card's own notes too, closes it on minimizing, and mounts the line graph into .maximized-graph", async () => {
    await seed("Graphed", { notes: long, lineGraphEnabled: true });
    const p = await open();
    const side = await maximize(p, "Graphed");
    expect(side.querySelector(".maximized-graph .line-graph")).not.toBeNull();
    (cardOf(p, "Graphed").querySelector(".poll-notes-more") as HTMLElement).click();
    await p.settle(50);
    const panel = panelOf(p, "Graphed")!;
    expect(panel.hidden).toBe(false);
    expect(panel.querySelector(".poll-notes-float-body")!.innerHTML).toBe(renderNotesHtml(long));
    (cardOf(p, "Graphed").querySelector(".maximize-btn") as HTMLElement).click();
    await p.settle(50);
    expect(panel.hidden).toBe(true);
  });
});
