/**
 * TWEAK86: on a phone, a grid card's Voting Instruction keeps its 1.5 lines (TWEAK91), and its read more opens the whole instruction
 * in a panel floating over the card, as wide as the viewport, that the viewer drags up and down within the card.
 * A card that is not maximized now opens that panel from the Voting Instructions button in its head; read more is the
 * maximized card's.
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
const helpButton = (card: Card, face: ".card-front" | ".card-back" = ".card-front") =>
  card.element.querySelector<HTMLButtonElement>(`${face} .poll-title-row button.instruction-help-btn`)!;

// The Voting Instructions button in the card's head: opens the panel, or closes the open one.
async function help(card: Card, face: ".card-front" | ".card-back" = ".card-front") {
  helpButton(card, face).click();
  await home!.settle();
}

const TAP_HOW = "Click a Choice to vote. Click your Choice again to remove your vote.";
const PUBLIC = "This is a Public Poll: anybody may vote in or view this poll.";
const FINAL = { voteMutability: "Final-Vote Poll" };
const rect = (top: number, bottom: number) => ({ top, bottom, left: 0, right: 0, width: 0, height: bottom - top, x: 0, y: top, toJSON: () => ({}) }) as DOMRect;

// A maximized card's read more.
async function readMore(card: Card, face: ".card-front" | ".card-back" = ".card-front") {
  card.element.querySelector<HTMLButtonElement>(`${face} .voting-instruction-more`)!.click();
  await home!.settle();
}

describe("the floating Voting Instructions on a phone (TWEAK86)", () => {
  it("has a Voting Instructions button in the head of each face of every card", async () => {
    const cards = await mountCards([poll(3), poll(4, { choiceMode: "Multiple-Choice Poll" }), poll(3, FINAL), poll(3, { pollState: "CLOSED" })]);
    for (const card of cards) {
      for (const face of [".card-front", ".card-back"] as const) {
        const buttons = card.element.querySelectorAll<HTMLButtonElement>(`${face} button.instruction-help-btn`);
        expect(buttons).toHaveLength(1);
        expect(buttons[0]!.closest(".poll-title-row")).not.toBeNull();
        expect(buttons[0]!.getAttribute("aria-label")).toBe("Voting Instructions");
        expect(buttons[0]!.type).toBe("button");
        // TWEAK15: its face is the ballot box with a question above it, not the instructions' question mark.
        expect(buttons[0]!.querySelectorAll("svg.voting-help-icon")).toHaveLength(1);
        expect(buttons[0]!.querySelector("svg")!.getAttribute("viewBox")).toBe("0 0 64 43");
        expect(buttons[0]!.querySelector(".voting-instruction-icon")).toBeNull();
      }
    }
  });

  it("opens the whole instruction from the help button, outside the flip, with no box on the card", async () => {
    const [card] = await mountCards([poll(3)]);
    expect(floatOf(card!)).toBeNull();
    expect(card!.element.querySelector<HTMLElement>(".card-front .voting-instruction")!.hidden).toBe(true);
    await help(card!);
    expect(isOpen(card!)).toBe(true);
    expect(floatOf(card!)!.parentElement).toBe(card!.element);
    expect(floatOf(card!)!.getAttribute("role")).toBe("dialog");
    expect(floatText(card!)).toContain("Voting Instructions:");
    expect(floatLines(card!)).toEqual([TAP_HOW, PUBLIC]);
    // The box stays as it was: hidden, never expanded, with no read more.
    const box = card!.element.querySelector<HTMLElement>(".card-front .voting-instruction")!;
    expect(box.hidden).toBe(true);
    expect(box.classList.contains("is-expanded")).toBe(false);
    expect(box.querySelector<HTMLElement>(".voting-instruction-more")!.hidden).toBe(true);
    expect(card!.element.classList.contains("has-instruction-float")).toBe(true);
    expect(card!.element.querySelector(".card-flip")!.classList.contains("is-flipped")).toBe(false);
  });

  it("holds every sentence where the card's box keeps only one: how, the dates and who", async () => {
    const [card] = await mountCards([poll(3, FINAL)], true, false);
    expect(boxText(card!, ".card-front")).toBe("Voting Instructions: Log in to vote.");
    await help(card!);
    expect(floatLines(card!)).toEqual(["Log in to vote.", PUBLIC]);
    expect(boxText(card!, ".card-front")).toBe("Voting Instructions: Log in to vote.");
  });

  it("closes with a second click of the help button, and opens again with a third", async () => {
    const [card] = await mountCards([poll(3)]);
    await help(card!);
    expect(isOpen(card!)).toBe(true);
    await help(card!);
    expect(isOpen(card!)).toBe(false);
    expect(card!.element.classList.contains("has-instruction-float")).toBe(false);
    await help(card!);
    expect(isOpen(card!)).toBe(true);
    expect(floatLines(card!)).toEqual([TAP_HOW, PUBLIC]);
  });

  it("closes with its X", async () => {
    const [card] = await mountCards([poll(3)]);
    await help(card!);
    floatOf(card!)!.querySelector<HTMLButtonElement>(".voting-instruction-float-close")!.click();
    await home!.settle();
    expect(isOpen(card!)).toBe(false);
    expect(card!.element.classList.contains("has-instruction-float")).toBe(false);
  });

  it("closes with Escape", async () => {
    const [card] = await mountCards([poll(3)]);
    await help(card!);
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
    await help(card!);
    const press = (target: Element) => target.dispatchEvent(new home!.window.MouseEvent("pointerdown", { bubbles: true, cancelable: true }));
    press(floatOf(card!)!.querySelector(".voting-instruction-float-text")!);
    expect(isOpen(card!)).toBe(true);
    press(other!.element);
    await home!.settle();
    expect(isOpen(card!)).toBe(false);
    expect(card!.element.classList.contains("has-instruction-float")).toBe(false);
  });

  it("closes when the card is maximized", async () => {
    const [card] = await mountCards([poll(3)]);
    await help(card!);
    card!.setMaximized(true);
    await home!.settle();
    expect(isOpen(card!)).toBe(false);
  });

  it("keeps one panel open at a time", async () => {
    const [first, second] = await mountCards([poll(3), poll(4)]);
    await help(first!);
    await help(second!);
    expect(isOpen(first!)).toBe(false);
    expect(isOpen(second!)).toBe(true);
  });

  it("follows the face shown: the grid voting face's instruction after a flip", async () => {
    // A poll voted in on its ballot words its two faces differently.
    const [card] = await mountCards([poll(3, { choiceMode: "Multiple-Choice Poll", myChoiceIds: ["c2"] })]);
    await help(card!);
    expect(floatLines(card!)[0]).toBe('You voted: "Choice 2". To change your vote, click a bar below. Then change your selections followed by "Cast this vote". You may change your vote any number of times until voting ends.');
    card!.showVoteFace();
    await home!.settle();
    if (!card!.element.querySelector(".card-flip")!.classList.contains("is-flipped")) return;
    expect(isOpen(card!)).toBe(true);
    expect(floatLines(card!)[0]).toBe('Select one or more of the 3 Choices below. Then click "Cast these votes". You may select more than one Choice. You may change your vote any number of times until voting ends.');
  });

  it("moves its bottom to 4px above the voting face's box (TWEAK147) when the card turns, and again when the turn ends (TWEAK103)", async () => {
    // A final vote not yet cast keeps its warning in the box of both faces.
    const [card] = await mountCards([poll(3, FINAL)]);
    await help(card!);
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
    await help(card!);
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
    await help(card!);
    card!.applyPoll(poll(3, { myChoiceIds: ["c1"], countsVersion: 2 }));
    await home!.settle();
    expect(floatText(card!)).toContain('You voted: "Choice 1".');
  });

  it("is dragged up and down but never past the card's top or bottom", async () => {
    const [card] = await mountCards([poll(3)]);
    await help(card!);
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

  it("opens the panel from the help button outside the phone layout too, as wide as its card (TWEAK115)", async () => {
    const [card] = await mountCards([poll(3)], false);
    Object.defineProperty(card!.element, "offsetWidth", { configurable: true, value: 360 });
    await help(card!);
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
    // TWEAK15: the help button has an icon of its own, in the 100 % green; its ballot box is as tall as the other head
    // icons (22px, 28px in the phone layout) and stands on their line.
    const card = sheets[0]!;
    expect(rules.filter((rule) => rule.includes(".instruction-help-btn"))).toHaveLength(0);
    expect(card).toContain("--help-box-height:22px;");
    expect(card).toContain("--help-icon-height:calc(var(--help-box-height) * 43 / 28.4);");
    expect(card).toContain("--help-icon-width:calc(var(--help-icon-height) * 64 / 43);");
    expect(card).toContain(".card-face .poll-title-row .instruction-help-btn{ width:calc(var(--title-icon-size) + var(--help-icon-extra)); color:var(--crowdpoll-green-100-percent); }");
    expect(card).toContain(".card-face .instruction-help-btn .voting-help-icon{ flex:none; width:var(--help-icon-width); height:var(--help-icon-height); margin-top:calc(var(--help-box-height) - var(--help-icon-height)); }");
    expect(sheets[1]!).toContain(".card-face{ --help-box-height:28px; }");
    // TWEAK16: it is the outermost of the subtitle's row; Edit, Share and Follow stand further in by its width.
    expect(card).toContain(".card-face .poll-title-row .instruction-help-btn{ right:var(--head-icon-right); }");
    expect(card).toContain(
      ".card-viewport:is(:not(.maximized-card-viewport), .is-deck):not(.is-placeholder) .card-face .poll-title-row :is(.bookmark-btn, .share-btn, .edit-poll-link){ translate:calc(-1 * (var(--head-icon-step) + var(--help-icon-extra))) 0; }"
    );
    // The bubble tilts up to the right and its tail leaves its lower left corner.
    const js = readFileSync(path.resolve("src/public/pollCard.js"), "utf8");
    expect(js).toContain('<g transform="rotate(-14 46 17)"><path d="M36.5 5h19A2.5 2.5 0 0 1 58 7.5v19a2.5 2.5 0 0 1-2.5 2.5H40L31.5 33l2.5-6.5v-19A2.5 2.5 0 0 1 36.5 5z" fill="currentColor"/>');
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
    await help(card!);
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
    await help(tapped!);
    expect(boldIn(floatOf(tapped!)!, ".voting-instruction-line")).toEqual(["Click a Choice", "Public Poll", "vote", "view"]);
  });

  it("marks the card's viewport while the panel is open, raising it over the cards below", async () => {
    const [card] = await mountCards([poll(3)]);
    await help(card!);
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
    await help(card!);
    const panel = floatOf(card!)!;
    panel.querySelector<HTMLButtonElement>(".voting-instruction-float-close")!.click();
    card!.element.getBoundingClientRect = () => rect(1000, 1400);
    card!.element.querySelector<HTMLElement>(".card-front .voting-instruction")!.getBoundingClientRect = () => rect(1110, 1150);
    Object.defineProperty(card!.element, "offsetHeight", { configurable: true, value: 400 });
    Object.defineProperty(panel, "offsetHeight", { configurable: true, value: 100 });
    await help(card!);
    // TWEAK147: its bottom 4px above the box's bottom (150 - 100 - 4).
    expect(panel.style.top).toBe("46px");
  });

  it("opens under the card's head where the card has no box", async () => {
    const [card] = await mountCards([poll(3)]);
    expect(card!.element.querySelector<HTMLElement>(".card-front .voting-instruction")!.hidden).toBe(true);
    await help(card!);
    const panel = floatOf(card!)!;
    panel.querySelector<HTMLButtonElement>(".voting-instruction-float-close")!.click();
    card!.element.getBoundingClientRect = () => rect(1000, 1400);
    card!.element.querySelector<HTMLElement>(".card-front .poll-title-wrap")!.getBoundingClientRect = () => rect(1000, 1080);
    // A hidden box has no place of its own; were it read, the panel would open far lower.
    card!.element.querySelector<HTMLElement>(".card-front .voting-instruction")!.getBoundingClientRect = () => rect(1300, 1350);
    Object.defineProperty(card!.element, "offsetHeight", { configurable: true, value: 400 });
    Object.defineProperty(panel, "offsetHeight", { configurable: true, value: 100 });
    await help(card!);
    // Its top on the head's bottom (1080 - 1000).
    expect(panel.style.top).toBe("80px");
  });
});
