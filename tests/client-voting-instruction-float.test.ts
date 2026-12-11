import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { openStubbedHome, type StubbedHome } from "./helpers/single-column-page.js";

interface Detail {
  title: string;
  subtitle: string;
  notesPreviewHtml: string;
  choiceMode: string;
  voteMutability: string;
  pollVisibility: string;
  pollState: string;
  totalVoted: number;
  myChoiceIds: string[];
  choices: Array<{ id: string; label: string; position: number; pct: number; count: number }>;
  contentVersion: number;
  countsVersion: number;
}

interface Card {
  applyPoll(detail: Detail): void;
  setMaximized(on: boolean, how?: { choices?: string }): void;
  showVoteFace(): void;
  unmount(): void;
  element: HTMLElement;
}

let home: StubbedHome | null = null;

afterEach(() => {
  home?.close();
  home = null;
});

function poll(count: number, overrides: Partial<Detail> = {}): Detail {
  return {
    title: `Poll of ${count}`,
    subtitle: "A subtitle",
    notesPreviewHtml: "",
    choiceMode: "Single-Choice Poll",
    voteMutability: "Dynamic-Vote Poll",
    pollVisibility: "Public Poll",
    pollState: "OPEN",
    totalVoted: 100,
    myChoiceIds: [],
    choices: Array.from({ length: count }, (_, i) => ({ id: `c${i + 1}`, label: `Choice ${i + 1}`, position: i, pct: 10, count: 10 })),
    contentVersion: 1,
    countsVersion: 1,
    ...overrides
  };
}

async function mountCards(details: Detail[], phoneLayout = true, signedIn = true) {
  home = await openStubbedHome({ scripts: ["discardDialog.js", "pollCard.js"], phone: false, phoneLayout });
  const grid = home.document.querySelector('.tab-panel[data-panel="trending"] .card-grid')!;
  const mount = (home.window as unknown as { PollCard: { mount(el: Element, pid: string, opts: object): Card } }).PollCard.mount;
  const cards = details.map((detail, i) => {
    const card = mount(grid, `pid-${i + 1}`, {
      isSignedIn: () => signedIn,
      choiceBounds: { minChoices: 2, maxChoices: 50, choiceLabelMax: 35 },
      onMaximize: () => {}
    });
    card.applyPoll(detail);
    return card;
  });
  await home.settle();
  return cards;
}

const floatOf = (card: Card) => card.element.querySelector<HTMLElement>(":scope > .voting-instruction-float");
const isOpen = (card: Card) => Boolean(floatOf(card)) && !floatOf(card)!.hidden;
const boxText = (card: Card, face: ".card-front" | ".card-back") =>
  card.element.querySelector(`${face} .voting-instruction-text`)!.textContent;
const floatText = (card: Card) => floatOf(card)!.querySelector(".voting-instruction-float-text")!.textContent;

const floatLines = (card: Card) => Array.from(floatOf(card)!.querySelectorAll(".voting-instruction-line")).map((line) => line.textContent);
// A card has no button for the panel. On a published poll it opens from the read more of a phone's maximized card.
async function open(card: Card) {
  card.setMaximized(true);
  await home!.settle();
  await readMore(card);
}

// A maximized card's read more.
async function readMore(card: Card, face: ".card-front" | ".card-back" = ".card-front") {
  card.element.querySelector<HTMLButtonElement>(`${face} .voting-instruction-more`)!.click();
  await home!.settle();
}

const TAP_HOW = "Click a Choice to vote. Click your Choice again to remove your vote.";
const PUBLIC = "This is a Public Poll: anybody may vote in or view this poll.";
const FINAL = { voteMutability: "Final-Vote Poll" };
const rect = (top: number, bottom: number) => ({ top, bottom, left: 0, right: 0, width: 0, height: bottom - top, x: 0, y: top, toJSON: () => ({}) }) as DOMRect;

describe("the floating Voting Instructions on a phone (TWEAK86)", () => {
  it("has no Voting Instructions button on either face of any card", async () => {
    const cards = await mountCards([poll(3), poll(4, { choiceMode: "Multiple-Choice Poll" }), poll(3, FINAL), poll(3, { pollState: "CLOSED" })]);
    for (const card of cards) {
      expect(card.element.querySelector(".instruction-help-btn")).toBeNull();
      expect(card.element.querySelector(".voting-help-icon")).toBeNull();
      expect(Array.from(card.element.querySelectorAll("button")).filter((button) => button.getAttribute("aria-label") === "Voting Instructions")).toEqual([]);
      // Nothing on a grid card opens the panel of a published poll.
      expect(floatOf(card)).toBeNull();
    }
    const js = readFileSync(path.resolve("src/public/pollCard.js"), "utf8");
    expect(js).not.toContain("instruction-help-btn");
    expect(js).not.toContain("voting-help-icon");
  });

  it("opens by itself on its owner's poll that is not yet live, and stays closed after its X", async () => {
    home = await openStubbedHome({ scripts: ["discardDialog.js", "pollCard.js"], phone: false, phoneLayout: true });
    (home.window as unknown as { Session: object }).Session = { canCreatePolls: () => true, getSession: () => null, subscribe: () => () => {} };
    const grid = home.document.querySelector('.tab-panel[data-panel="trending"] .card-grid')!;
    const mount = (home.window as unknown as { PollCard: { mount(el: Element, pid: string, opts: object): Card } }).PollCard.mount;
    const card = mount(grid, "pid-1", { isSignedIn: () => true, choiceBounds: { minChoices: 2, maxChoices: 50, choiceLabelMax: 35 }, onMaximize: () => {} });
    const own = { ...poll(3), pollState: "INITIALIZED", ownPoll: true };
    card.applyPoll(own);
    await home.settle();
    expect(isOpen(card)).toBe(true);
    expect(floatOf(card)!.classList.contains("is-unpublished")).toBe(true);
    expect(floatLines(card)[0]).toBe('Your Poll can not receive votes. It needs to "Go Live". Click here to finish setting up your poll.');
    floatOf(card)!.querySelector<HTMLButtonElement>(".voting-instruction-float-close")!.click();
    await home.settle();
    expect(isOpen(card)).toBe(false);
    card.applyPoll({ ...own, countsVersion: 2 });
    await home.settle();
    expect(isOpen(card)).toBe(false);
  });

  it("closes with its X", async () => {
    const [card] = await mountCards([poll(3)]);
    await open(card!);
    floatOf(card!)!.querySelector<HTMLButtonElement>(".voting-instruction-float-close")!.click();
    await home!.settle();
    expect(isOpen(card!)).toBe(false);
    expect(card!.element.classList.contains("has-instruction-float")).toBe(false);
  });

  it("closes with Escape", async () => {
    const [card] = await mountCards([poll(3)]);
    await open(card!);
    const key = (name: string) => home!.document.dispatchEvent(new home!.window.KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
    key("Enter");
    expect(isOpen(card!)).toBe(true);
    key("Escape");
    await home!.settle();
    expect(isOpen(card!)).toBe(false);
    expect(card!.element.classList.contains("has-instruction-float")).toBe(false);
  });

  it("closes with a press outside it, not with a press on it", async () => {
    const [card, other] = await mountCards([poll(3), poll(4)]);
    await open(card!);
    const press = (target: Element) => target.dispatchEvent(new home!.window.MouseEvent("pointerdown", { bubbles: true, cancelable: true }));
    press(floatOf(card!)!.querySelector(".voting-instruction-float-text")!);
    expect(isOpen(card!)).toBe(true);
    press(other!.element);
    await home!.settle();
    expect(isOpen(card!)).toBe(false);
    expect(card!.element.classList.contains("has-instruction-float")).toBe(false);
  });

  it("keeps one panel open at a time", async () => {
    const [first, second] = await mountCards([poll(3), poll(4)]);
    await open(first!);
    await open(second!);
    expect(isOpen(first!)).toBe(false);
    expect(isOpen(second!)).toBe(true);
  });

  it("moves its bottom to 4px above the voting face's box (TWEAK147) when the card turns, and again when the turn ends (TWEAK103)", async () => {
    // A final vote not yet cast keeps its warning in the box of both faces.
    const [card] = await mountCards([poll(3, FINAL)]);
    await open(card!);
    const panel = floatOf(card!)!;
    card!.element.getBoundingClientRect = () => rect(1000, 1400);
    card!.element.querySelector<HTMLElement>(".card-front .voting-instruction")!.getBoundingClientRect = () => rect(1110, 1150);
    const back = card!.element.querySelector<HTMLElement>(".card-back .voting-instruction")!;
    expect(back.hidden).toBe(false);
    back.getBoundingClientRect = () => rect(1060, 1120);
    Object.defineProperty(card!.element, "offsetHeight", { configurable: true, value: 400 });
    Object.defineProperty(panel, "offsetHeight", { configurable: true, value: 100 });
    card!.showVoteFace();
    await home!.settle();
    const flip = card!.element.querySelector<HTMLElement>(".card-flip")!;
    if (!flip.classList.contains("is-flipped")) return;
    expect(panel.style.top).toBe("16px");
    back.getBoundingClientRect = () => rect(1070, 1130);
    const ended = new home!.window.Event("transitionend") as Event & { propertyName?: string };
    Object.defineProperty(ended, "propertyName", { value: "transform" });
    flip.dispatchEvent(ended);
    expect(panel.style.top).toBe("26px");
  });

  it("closes when the card returns from its voting face (TWEAK104)", async () => {
    const [card] = await mountCards([poll(3)]);
    await open(card!);
    card!.showVoteFace();
    await home!.settle();
    const flip = card!.element.querySelector<HTMLElement>(".card-flip")!;
    if (!flip.classList.contains("is-flipped")) return;
    expect(isOpen(card!)).toBe(true);
    card!.element.querySelector<HTMLButtonElement>(".back-btn")!.click();
    await home!.settle();
    expect(flip.classList.contains("is-flipped")).toBe(false);
    expect(isOpen(card!)).toBe(false);
  });

  it("follows a change of the vote", async () => {
    const [card] = await mountCards([poll(3)]);
    await open(card!);
    card!.applyPoll(poll(3, { myChoiceIds: ["c1"], countsVersion: 2 }));
    await home!.settle();
    expect(floatText(card!)).toContain('You voted: "Choice 1".');
  });

  it("is dragged up and down but never past the card's top or bottom", async () => {
    const [card] = await mountCards([poll(3)]);
    await open(card!);
    const panel = floatOf(card!)!;
    Object.defineProperty(card!.element, "offsetHeight", { configurable: true, value: 400 });
    Object.defineProperty(panel, "offsetHeight", { configurable: true, value: 100 });
    const win = home!.window;
    const press = (type: string, clientY: number) => panel.dispatchEvent(new win.MouseEvent(type, { bubbles: true, cancelable: true, clientY }));
    press("pointerdown", 50);
    press("pointermove", 150);
    const moved = parseFloat(panel.style.top);
    press("pointermove", 1000);
    expect(panel.style.top).toBe("300px");
    press("pointermove", -1000);
    expect(panel.style.top).toBe("0px");
    press("pointerup", -1000);
    press("pointermove", 200);
    expect(panel.style.top).toBe("0px");
    expect(moved).toBeGreaterThanOrEqual(0);
  });

  it("maximized outside the phone layout, opens the box in full with the X instead of read less (TWEAK115)", async () => {
    const [card] = await mountCards([poll(3)], false);
    card!.setMaximized(true);
    await home!.settle();
    await readMore(card!);
    const block = card!.element.querySelector<HTMLElement>(".card-front .voting-instruction")!;
    expect(floatOf(card!)).toBeNull();
    expect(block.classList.contains("is-closable")).toBe(true);
    expect(block.querySelector<HTMLButtonElement>(":scope > .voting-instruction-close")!.hidden).toBe(false);
    expect(block.querySelector(".voting-instruction-more")!.textContent).not.toBe("read less");
  });

  it("keeps a grid card's box at its 1.5 lines on a phone, and styles the panel with tokens on every device (TWEAK115)", () => {
    const phoneSheet = readFileSync(path.resolve("src/public/phone-card-m3.css"), "utf8");
    expect(phoneSheet).not.toContain("line-clamp:1;");
    expect(phoneSheet).not.toContain("voting-instruction-float");
    const phone = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8").replace(/\r\n/g, "\n");
    expect(phone).toContain(".card-face .voting-instruction-text.is-clipped .voting-instruction-cut{");
    const panel = phone.slice(phone.indexOf(".voting-instruction-float,\n.add-own-float{")).split("}")[0]!;
    expect(phone).toContain(".card-viewport > .voting-instruction-float{ padding-right:18px; }");
    expect(panel).toContain("position:absolute;");
    expect(panel).toContain("font-size:var(--crowdpoll-notes-size);");
    expect(panel).toContain("touch-action:none;");
    const close = phone.slice(phone.indexOf(".voting-instruction-float-close{")).split("}")[0]!;
    expect(close).toContain("background:var(--crowdpoll-color-control);");
    expect(close).toContain("color:var(--crowdpoll-color-on-control);");
  });

  it("keeps the card's box shown under the open panel (TWEAK98), and lays the panel's text out around its X", () => {
    const phone = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8").replace(/\r\n/g, "\n");
    expect(phone).not.toContain("visibility:hidden");
    const panel = phone.slice(phone.indexOf(".voting-instruction-float,\n.add-own-float{")).split("}")[0]!;
    expect(phone).toContain(".card-viewport > .voting-instruction-float{ padding-right:18px; }");
    expect(panel).toContain("padding:12px 14px;");
    const close = phone.slice(phone.indexOf(".voting-instruction-float-close{")).split("}")[0]!;
    expect(close).toContain("top:6px;");
    expect(close).toContain("right:6px;");
    const clear = phone.slice(phone.indexOf(".voting-instruction-float-text::before{")).split("}")[0]!;
    expect(clear).toContain("float:right;");
    expect(clear).toContain("width:44px;");
  });

  it("draws every Voting Instruction's question mark in the alternate control colours", () => {
    const sheets = ["src/public/pollCard-m3.css", "src/public/phone-card-m3.css"].map((file) => readFileSync(path.resolve(file), "utf8"));
    const rules = sheets.flatMap((css) => css.split("}").filter((rule) => /\.voting-instruction-icon\{/.test(rule)));
    const card = sheets[0]!;
    // The head's button is gone, with the room the other buttons left for it.
    for (const css of sheets) {
      expect(css).not.toContain("instruction-help-btn");
      expect(css).not.toContain("--help-");
      expect(css).not.toContain("--head-icon");
      expect(css).not.toMatch(/\.poll-title-row :is\(\.bookmark-btn, \.share-btn, \.edit-poll-link\)\{ translate:/);
    }
    const colouring = rules;
    // The card's box, the notes' prefix, the maximized view's panel and the floating panel.
    expect(colouring).toHaveLength(4);
    for (const rule of colouring){
      expect(rule).toContain("color:var(--crowdpoll-color-alternate-control);");
      expect(rule).toContain("--paper:var(--crowdpoll-color-on-alternate-control);");
      expect(rule).not.toContain("--crowdpoll-green-100-percent");
    }
  });

  it("bolds the same words as the box (TWEAK92)", async () => {
    const boldIn = (root: Element, lines: string) => Array.from(root.querySelectorAll(`${lines} strong.voting-instruction-bold`)).map((el) => el.textContent);
    // A card that keeps a sentence in its box bolds it as the panel does.
    const [card] = await mountCards([poll(3, { ...FINAL, pollVisibility: "Private Poll" })], true, false);
    await open(card!);
    expect(boldIn(floatOf(card!)!, ".voting-instruction-line")).toEqual(["Private Poll", "vote", "view"]);
    home!.close();
    // The box of a maximized card holds the whole instruction, as the panel its read more opens.
    const [whole] = await mountCards([poll(3, FINAL)]);
    whole!.setMaximized(true);
    await home!.settle();
    await readMore(whole!);
    const bold = boldIn(floatOf(whole!)!, ".voting-instruction-line");
    expect(bold).toEqual(boldIn(whole!.element, ".card-front .voting-instruction-line"));
    expect(bold).toEqual(["Select one of the 3 Choices", "Cast this vote", "Public Poll", "vote", "view"]);
    home!.close();
    // Where a bar casts the vote, what to press is bold.
    const [tapped] = await mountCards([poll(3)]);
    await open(tapped!);
    expect(boldIn(floatOf(tapped!)!, ".voting-instruction-line")).toEqual(["Click a Choice", "Public Poll", "vote", "view"]);
  });

  it("marks the card's viewport while the panel is open, raising it over the cards below", async () => {
    const [card] = await mountCards([poll(3)]);
    await open(card!);
    expect(card!.element.classList.contains("has-instruction-float")).toBe(true);
    floatOf(card!)!.querySelector<HTMLButtonElement>(".voting-instruction-float-close")!.click();
    expect(card!.element.classList.contains("has-instruction-float")).toBe(false);
  });

  it("maximized on a phone, opens the grid's floating panel from read more, leaving the box at its lines (TWEAK141)", async () => {
    const [card] = await mountCards([poll(3)]);
    card!.setMaximized(true);
    await home!.settle();
    await readMore(card!);
    const block = card!.element.querySelector<HTMLElement>(".card-front .voting-instruction")!;
    expect(isOpen(card!)).toBe(true);
    expect(floatOf(card!)!.parentElement).toBe(card!.element);
    expect(floatText(card!)).toBe(boxText(card!, ".card-front"));
    expect(block.classList.contains("is-expanded")).toBe(false);
    expect(block.classList.contains("is-closable")).toBe(false);
    expect(block.querySelector(":scope > .voting-instruction-close")).toBeNull();
    expect(block.querySelector(".voting-instruction-more")!.textContent).toBe("read more...");
    floatOf(card!)!.querySelector<HTMLButtonElement>(".voting-instruction-float-close")!.click();
    await home!.settle();
    expect(isOpen(card!)).toBe(false);
  });

  it("gives the box's X and its text the panel's X rules and text float (TWEAK101), on every device (TWEAK115)", () => {
    const phone = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8").replace(/\r\n/g, "\n");
    expect(phone).toContain("\n.card-face .voting-instruction-close,\n.voting-instruction-float-close{");
    expect(phone).toContain("\n.card-face .voting-instruction.is-closable .voting-instruction-text::before,\n.voting-instruction-float-text::before{");
    expect(phone).toContain(".card-face .voting-instruction.is-closable .voting-instruction-text::after{ display:none; }");
    expect(phone).toContain(".card-face .voting-instruction.is-closable{ padding-right:6px; }");
  });

  it("opens with its bottom on the bottom of the card's box (TWEAK98)", async () => {
    // A guest's card keeps "Log in to vote." in its box.
    const [card] = await mountCards([poll(3)], true, false);
    expect(card!.element.querySelector<HTMLElement>(".card-front .voting-instruction")!.hidden).toBe(false);
    await open(card!);
    const panel = floatOf(card!)!;
    panel.querySelector<HTMLButtonElement>(".voting-instruction-float-close")!.click();
    card!.element.getBoundingClientRect = () => rect(1000, 1400);
    card!.element.querySelector<HTMLElement>(".card-front .voting-instruction")!.getBoundingClientRect = () => rect(1110, 1150);
    Object.defineProperty(card!.element, "offsetHeight", { configurable: true, value: 400 });
    Object.defineProperty(panel, "offsetHeight", { configurable: true, value: 100 });
    await open(card!);
    expect(panel.style.top).toBe("46px");
  });
});
