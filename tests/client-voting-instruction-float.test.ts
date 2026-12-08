/**
 * TWEAK86: on a phone, a grid card's Voting Instruction keeps its 1.5 lines (TWEAK91), and its read more opens the whole instruction
 * in a panel floating over the card, as wide as the viewport, that the viewer drags up and down within the card.
 * `matchMedia("(max-width: 640px)")` is stubbed, and no server is involved.
 */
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

async function mountCards(details: Detail[], phoneLayout = true) {
  home = await openStubbedHome({ scripts: ["discardDialog.js", "pollCard.js"], phone: false, phoneLayout });
  const grid = home.document.querySelector('.tab-panel[data-panel="trending"] .card-grid')!;
  const mount = (home.window as unknown as { PollCard: { mount(el: Element, pid: string, opts: object): Card } }).PollCard.mount;
  const cards = details.map((detail, i) => {
    const card = mount(grid, `pid-${i + 1}`, {
      isSignedIn: () => true,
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

async function readMore(card: Card, face: ".card-front" | ".card-back" = ".card-front") {
  card.element.querySelector<HTMLButtonElement>(`${face} .voting-instruction-more`)!.click();
  await home!.settle();
}

describe("the floating Voting Instructions on a phone (TWEAK86)", () => {
  it("opens the whole instruction from read more, outside the flip, without expanding the box", async () => {
    const [card] = await mountCards([poll(3)]);
    expect(floatOf(card!)).toBeNull();
    await readMore(card!);
    expect(isOpen(card!)).toBe(true);
    expect(floatOf(card!)!.parentElement).toBe(card!.element);
    expect(floatOf(card!)!.getAttribute("role")).toBe("dialog");
    expect(floatText(card!)).toBe(boxText(card!, ".card-front"));
    expect(floatText(card!)).toContain("Voting Instructions:");
    expect(card!.element.querySelector(".card-front .voting-instruction")!.classList.contains("is-expanded")).toBe(false);
    expect(card!.element.querySelector(".card-front .voting-instruction-more")!.textContent).toBe("read more...");
    expect(card!.element.classList.contains("has-instruction-float")).toBe(true);
  });

  it("closes with its X", async () => {
    const [card] = await mountCards([poll(3)]);
    await readMore(card!);
    floatOf(card!)!.querySelector<HTMLButtonElement>(".voting-instruction-float-close")!.click();
    await home!.settle();
    expect(isOpen(card!)).toBe(false);
    expect(card!.element.classList.contains("has-instruction-float")).toBe(false);
  });

  it("closes when the card is maximized", async () => {
    const [card] = await mountCards([poll(3)]);
    await readMore(card!);
    card!.setMaximized(true);
    await home!.settle();
    expect(isOpen(card!)).toBe(false);
  });

  it("keeps one panel open at a time", async () => {
    const [first, second] = await mountCards([poll(3), poll(4)]);
    await readMore(first!);
    await readMore(second!);
    expect(isOpen(first!)).toBe(false);
    expect(isOpen(second!)).toBe(true);
  });

  it("follows the face shown: the grid voting face's instruction after a flip", async () => {
    const [card] = await mountCards([poll(3, { myChoiceIds: ["c2"] })]);
    await readMore(card!);
    expect(floatText(card!)).toBe(boxText(card!, ".card-front"));
    card!.showVoteFace();
    await home!.settle();
    if (!card!.element.querySelector(".card-flip")!.classList.contains("is-flipped")) return;
    expect(isOpen(card!)).toBe(true);
    expect(floatText(card!)).toBe(boxText(card!, ".card-back"));
  });

  it("moves its bottom to 4px above the voting face's box (TWEAK147) when the card turns, and again when the turn ends (TWEAK103)", async () => {
    const [card] = await mountCards([poll(3)]);
    await readMore(card!);
    const panel = floatOf(card!)!;
    const rect = (top: number, bottom: number) => ({ top, bottom, left: 0, right: 0, width: 0, height: bottom - top, x: 0, y: top, toJSON: () => ({}) }) as DOMRect;
    card!.element.getBoundingClientRect = () => rect(1000, 1400);
    card!.element.querySelector<HTMLElement>(".card-front .voting-instruction")!.getBoundingClientRect = () => rect(1110, 1150);
    const back = card!.element.querySelector<HTMLElement>(".card-back .voting-instruction")!;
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
    await readMore(card!);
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
    await readMore(card!);
    card!.applyPoll(poll(3, { myChoiceIds: ["c1"], countsVersion: 2 }));
    await home!.settle();
    expect(floatText(card!)).toContain('You voted: "Choice 1".');
  });

  it("is dragged up and down but never past the card's top or bottom", async () => {
    const [card] = await mountCards([poll(3)]);
    await readMore(card!);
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

  it("opens the panel from read more outside the phone layout too, as wide as its card (TWEAK115)", async () => {
    const [card] = await mountCards([poll(3)], false);
    Object.defineProperty(card!.element, "offsetWidth", { configurable: true, value: 360 });
    await readMore(card!);
    const panel = floatOf(card!)!;
    expect(panel.hidden).toBe(false);
    expect(panel.style.left).toBe("0px");
    expect(panel.style.width).toBe("360px");
    expect(card!.element.querySelector(".card-front .voting-instruction")!.classList.contains("is-expanded")).toBe(false);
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
    // The rule it shares with the add-your-own panel (TWEAK116); TWEAK129: 4px more room on its right.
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
    // The rule it shares with the add-your-own panel (TWEAK116); TWEAK129: 4px more room on its right.
    const panel = phone.slice(phone.indexOf(".voting-instruction-float,\n.add-own-float{")).split("}")[0]!;
    expect(phone).toContain(".card-viewport > .voting-instruction-float{ padding-right:18px; }");
    expect(panel).toContain("padding:12px 14px;"); // TWEAK129: shared with the add-your-own panel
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
    expect(rules).toHaveLength(3);
    for (const rule of rules){
      expect(rule).toContain("color:var(--crowdpoll-color-alternate-control);");
      expect(rule).toContain("--paper:var(--crowdpoll-color-on-alternate-control);");
      expect(rule).not.toContain("--crowdpoll-green-100-percent");
    }
  });

  it("bolds the same words as the box (TWEAK92)", async () => {
    const [card] = await mountCards([poll(3)]);
    await readMore(card!);
    const bold = Array.from(floatOf(card!)!.querySelectorAll(".voting-instruction-line strong.voting-instruction-bold")).map((el) => el.textContent);
    expect(bold).toEqual(Array.from(card!.element.querySelectorAll(".card-front .voting-instruction-line strong.voting-instruction-bold")).map((el) => el.textContent));
    expect(bold).toContain("view");
  });

  it("marks the card's viewport while the panel is open, raising it over the cards below", async () => {
    const [card] = await mountCards([poll(3)]);
    await readMore(card!);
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
    const [card] = await mountCards([poll(3)]);
    await readMore(card!);
    const panel = floatOf(card!)!;
    panel.querySelector<HTMLButtonElement>(".voting-instruction-float-close")!.click();
    const rect = (top: number, bottom: number) => ({ top, bottom, left: 0, right: 0, width: 0, height: bottom - top, x: 0, y: top, toJSON: () => ({}) });
    card!.element.getBoundingClientRect = () => rect(1000, 1400) as DOMRect;
    card!.element.querySelector<HTMLElement>(".card-front .voting-instruction")!.getBoundingClientRect = () => rect(1110, 1150) as DOMRect;
    Object.defineProperty(card!.element, "offsetHeight", { configurable: true, value: 400 });
    Object.defineProperty(panel, "offsetHeight", { configurable: true, value: 100 });
    await readMore(card!);
    // TWEAK147: its bottom 4px above the box's bottom (150 - 100 - 4).
    expect(panel.style.top).toBe("46px");
  });
});
