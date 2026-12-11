/**
 * What a bar's tooltip says: where a click on it votes, removes the vote or selects, the tooltip names that; elsewhere
 * it is the label, shown only when the label is cut short. The site's tooltip script shows it.
 */
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { detail, mountCard, type Detail, type MountedCard, type MountOptions } from "./helpers/mounted-card.js";
import { pointerEvent } from "./helpers/single-column-page.js";

const SELECT = { choiceMode: "Multiple-Choice Poll" };

describe("a bar's tooltip", () => {
  let view: MountedCard | null = null;

  afterEach(() => {
    view?.home.close();
    view = null;
  });

  async function mount(poll: Detail, options: MountOptions = {}) {
    view = await mountCard(poll, options);
    return view;
  }

  /** The tooltip script moves `title` into `data-tooltip`; without it the text is still in `title`. */
  const tip = (row: HTMLElement) => row.dataset.tooltip ?? row.getAttribute("title");
  const tips = (rows: HTMLElement[]) => rows.map(tip);
  const marked = (rows: HTMLElement[]) => rows.map((row) => row.hasAttribute("data-vote-tip"));

  it("says Click to vote where a click casts the vote, and Click to remove your vote on the voter's own choice", async () => {
    const card = await mount(detail(3));
    expect(tips(card.resultRows())).toEqual(["Click to vote", "Click to vote", "Click to vote"]);
    expect(marked(card.resultRows())).toEqual([true, true, true]);

    await card.click(card.resultRows()[1]!);
    expect(card.vote.calls).toEqual([["c2"]]);
    const own = card.resultRows().map((row) => row.classList.contains("is-mine"));
    expect(own.filter(Boolean)).toHaveLength(1);
    expect(tips(card.resultRows())).toEqual(own.map((mine) => (mine ? "Click to remove your vote" : "Click to vote")));

    // The removal puts every bar back to "Click to vote".
    await card.click(card.resultRows().find((row) => row.classList.contains("is-mine"))!);
    expect(tips(card.resultRows())).toEqual(["Click to vote", "Click to vote", "Click to vote"]);
  });

  it("says Click to select on a poll whose bars open the ballot, and on the ballot's rows", async () => {
    const card = await mount(detail(3, SELECT));
    expect(tips(card.resultRows())).toEqual(["Click to select", "Click to select", "Click to select"]);
    expect(marked(card.resultRows())).toEqual([true, true, true]);
    await card.click(card.resultRows()[0]!);
    expect(card.isFlipped()).toBe(true);
    expect(tips(card.voteRows())).toEqual(["Click to select", "Click to select", "Click to select"]);
    expect(marked(card.voteRows())).toEqual([true, true, true]);
  });

  for (const [name, poll, options] of [
    ["a visitor who is not signed in", detail(3), { signedIn: false }],
    ["a closed poll", detail(3, { pollState: "CLOSED" }), {}],
    ["a viewer who may not vote", detail(3, { canVote: false, voteBlockedReason: "Voting is limited to invitees." }), {}]
  ] as Array<[string, Detail, MountOptions]>) {
    it(`keeps the label and percentage for ${name}`, async () => {
      const card = await mount(poll, options);
      expect(tips(card.resultRows())).toEqual(["Choice 1 — 30%", "Choice 2 — 28%", "Choice 3 — 26%"]);
      expect(marked(card.resultRows())).toEqual([false, false, false]);
    });
  }

  it("follows the poll: a refresh that closes it puts the label and percentage back", async () => {
    const card = await mount(detail(3));
    expect(tips(card.resultRows())[0]).toBe("Click to vote");
    card.card.applyPoll(detail(3, { pollState: "CLOSED" }));
    await card.home.settle();
    expect(tips(card.resultRows())).toEqual(["Choice 1 — 30%", "Choice 2 — 28%", "Choice 3 — 26%"]);
    expect(marked(card.resultRows())).toEqual([false, false, false]);
    card.card.applyPoll(detail(3, { myChoiceIds: ["c1"] }));
    await card.home.settle();
    expect(tips(card.resultRows())).toEqual(["Click to remove your vote", "Click to vote", "Click to vote"]);
  });

  it("leaves the bar's accessible name as it was", async () => {
    const card = await mount(detail(3, { myChoiceIds: ["c2"] }));
    const names = card.resultRows().map((row) => row.getAttribute("aria-label"));
    expect(names).toEqual(["Vote: Choice 1", "Your vote: Choice 2. Press to remove.", "Vote: Choice 3"]);
    const closed = await mountCard(detail(3, { pollState: "CLOSED" }));
    expect(closed.resultRows().map((row) => row.getAttribute("aria-label"))).toEqual([null, null, null]);
    closed.home.close();
  });

  describe("shown by the site's tooltip", () => {
    const SHOW_DELAY_MS = 500;
    const LONG_PRESS_MS = 500;

    async function withTooltips(poll: Detail) {
      const card = await mount(poll);
      card.home.window.eval(readFileSync("src/public/tooltip-m3.js", "utf8"));
      await card.home.settle();
      const tooltip = () => card.home.document.querySelector<HTMLElement>(".m3-tooltip")!;
      return {
        card,
        tooltip,
        shown: () => (tooltip().hidden ? null : tooltip().textContent),
        hover: async (row: HTMLElement, clientX = 0) => {
          row.dispatchEvent(pointerEvent(card.home.window, "pointerover", { clientX }));
          row.dispatchEvent(pointerEvent(card.home.window, "pointermove", { clientX }));
          await card.clock.advance(SHOW_DELAY_MS);
        }
      };
    }

    it("shows a vote tooltip although the label is not cut short, and no tooltip for a plain bar that fits", async () => {
      const page = await withTooltips(detail(3));
      const row = page.card.resultRows()[0]!;
      expect(row.hasAttribute("title")).toBe(false);
      expect(row.dataset.tooltip).toBe("Click to vote");
      await page.hover(row);
      expect(page.shown()).toBe("Click to vote");

      const plain = await mountCard(detail(3, { pollState: "CLOSED" }));
      plain.home.window.eval(readFileSync("src/public/tooltip-m3.js", "utf8"));
      await plain.home.settle();
      const fits = plain.resultRows()[0]!;
      fits.dispatchEvent(pointerEvent(plain.home.window, "pointerover"));
      await plain.clock.advance(SHOW_DELAY_MS);
      expect(plain.home.document.querySelector<HTMLElement>(".m3-tooltip")!.hidden).toBe(true);
      plain.home.close();
    });

    it("stands at the pointer along the bar, kept inside the page", async () => {
      const page = await withTooltips(detail(3));
      const row = page.card.resultRows()[0]!;
      row.getBoundingClientRect = () => ({ left: 100, right: 500, top: 300, bottom: 330, width: 400, height: 30 }) as DOMRect;
      Object.defineProperty(page.card.home.document.documentElement, "clientWidth", { configurable: true, value: 1000 });
      Object.defineProperty(page.card.home.document.documentElement, "clientHeight", { configurable: true, value: 800 });
      Object.defineProperty(page.tooltip(), "offsetWidth", { configurable: true, value: 80 });
      Object.defineProperty(page.tooltip(), "offsetHeight", { configurable: true, value: 24 });
      await page.hover(row, 420);
      expect(page.shown()).toBe("Click to vote");
      // Centred on the pointer, not on the bar (whose centre is at 300), and just above the bar.
      expect(page.tooltip().style.left).toBe("380px");
      expect(page.tooltip().style.top).toBe(300 - 4 - 24 + "px");
    });

    it("does not show a vote tooltip on a touch long-press", async () => {
      const page = await withTooltips(detail(3));
      const row = page.card.resultRows()[0]!;
      row.dispatchEvent(pointerEvent(page.card.home.window, "pointerdown", { pointerType: "touch" }));
      await page.card.clock.advance(LONG_PRESS_MS + 100);
      expect(page.shown()).toBeNull();
    });
  });

  it("hides the Show Poll Details hint while the pointer is over a bar that takes a vote", () => {
    const css = readFileSync("src/public/pollCard-m3.css", "utf8");
    const hover = css.slice(css.indexOf("@media (hover:hover)"));
    expect(hover).toContain(".card-flip:not(.maximized-card-flip) .card-face:has(.result-row[data-vote-tip]:hover) .maximize-hint{ display:none; }");
  });
});
