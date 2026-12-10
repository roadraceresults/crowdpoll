/**
 * Voting from the results face: on a single-choice poll whose vote may be changed a bar casts the vote at once; on
 * every other poll a bar opens the ballot with its choice selected.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { detail, mountCard, type MountedCard } from "./helpers/mounted-card.js";

let view: MountedCard | null = null;

afterEach(() => {
  view?.home.close();
  view = null;
});

const bar = (id: string) => view!.resultRows().find((row) => row.dataset.choiceId === id)!;
const label = (row: Element) => row.querySelector(".result-label")!.textContent;

describe("a bar casts the vote on a single-choice poll whose vote may be changed", () => {
  it("sends the choice without turning the card or opening the maximized view", async () => {
    view = await mountCard(detail(4));
    expect(view.card.gesture).toBe("tap");
    await view.click(bar("c3"));
    expect(view.vote.calls).toEqual([["c3"]]);
    expect(view.isFlipped()).toBe(false);
    expect(view.maximizeCalls).toEqual([]);
  });

  it("marks the bar at once, before the answer, and tells the page when the answer comes", async () => {
    view = await mountCard(detail(4));
    view.vote.held = true;
    bar("c2").click();
    expect(view.mineLabels()).toEqual(["Choice 2"]);
    expect(bar("c2").querySelector(".result-label > .result-mark")).not.toBeNull();
    expect(view.outcomes).toEqual([]);
    await view.vote.answer();
    expect(view.voted).toEqual(["pid-1"]);
    expect(view.outcomes[0]).toMatchObject({ status: "recorded", myChoiceIds: ["c2"] });
    expect(view.mineLabels()).toEqual(["Choice 2"]);
  });

  it("changes the vote from another bar, and removes it from the voter's own", async () => {
    view = await mountCard(detail(4, { myChoiceIds: ["c1"] }));
    await view.click(bar("c4"));
    expect(view.mineLabels()).toEqual(["Choice 4"]);
    await view.click(bar("c4"));
    expect(view.vote.calls).toEqual([["c4"], []]);
    expect(view.mineLabels()).toEqual([]);
    expect(view.el.querySelector(".result-mark")).toBeNull();
  });

  for (const key of ["Enter", " "]) {
    it(`votes from the keyboard with ${key === " " ? "Space" : key} on a focused bar`, async () => {
      view = await mountCard(detail(4));
      await view.key(bar("c2"), key);
      await view.key(bar("c2"), key);
      expect(view.vote.calls).toEqual([["c2"], []]);
      expect(view.isFlipped()).toBe(false);
    });
  }

  it("votes for the bar's own choice on a card that leaves choices out", async () => {
    view = await mountCard(detail(12), { phoneLayout: true });
    expect(view.el.querySelector(".more-row")).not.toBeNull();
    await view.click(bar("c2"));
    expect(view.vote.calls).toEqual([["c2"]]);
    expect(view.maximizeCalls).toEqual([]);
    expect(view.mineLabels()).toEqual(["Choice 2"]);
  });

  it("opens the maximized view on its results from the row of choices left out, casting nothing", async () => {
    view = await mountCard(detail(12, { myChoiceIds: ["c1"] }), { phoneLayout: true });
    await view.click(".more-row");
    expect(view.vote.calls).toEqual([]);
    expect(view.maximizeCalls).toHaveLength(1);
    expect((view.maximizeCalls[0]![1] as { face?: string } | undefined)?.face).toBeUndefined();
    expect(view.mineLabels()).toEqual(["Choice 1"]);
  });

  it("puts the earlier choice back when the vote is refused, says why on the card, and shows no message", async () => {
    view = await mountCard(detail(4, { myChoiceIds: ["c1"] }));
    view.vote.result = { ok: false, status: 409, error: "This poll is closed." };
    view.vote.held = true;
    bar("c3").click();
    expect(view.mineLabels()).toEqual(["Choice 3"]);
    await view.vote.answer();
    expect(view.mineLabels()).toEqual(["Choice 1"]);
    expect(view.notice().hidden).toBe(false);
    expect(view.notice().textContent).toBe("This poll is closed.");
    expect(view.snackbar().text).toBeNull();
    expect(view.outcomes).toEqual([]);
  });

  it("marks no bar for a viewer who has not voted", async () => {
    view = await mountCard(detail(4));
    expect(view.el.querySelectorAll(".result-row.is-mine")).toHaveLength(0);
    expect(view.el.querySelector(".result-mark, .result-box")).toBeNull();
  });

  it("names each bar for what a press does", async () => {
    view = await mountCard(detail(4, { myChoiceIds: ["c2"] }));
    for (const row of view.resultRows()) {
      const mine = row.dataset.choiceId === "c2";
      expect(row.getAttribute("aria-label")).toBe(mine ? `Your vote: ${label(row)}. Press to remove.` : `Vote: ${label(row)}`);
    }
  });

  it("casts nothing for a guest, on a closed poll, or on a card that offers no vote", async () => {
    view = await mountCard(detail(4), { signedIn: false });
    await view.click(view.resultRows()[0]!);
    expect(view.vote.calls).toEqual([]);
    expect(view.mineLabels()).toEqual([]);
    view.home.close();

    view = await mountCard(detail(4, { pollState: "CLOSED" }));
    await view.click(view.resultRows()[0]!);
    expect(view.vote.calls).toEqual([]);
    view.home.close();

    view = await mountCard(detail(4), { cardOpts: { showVote: false } });
    expect(view.resultRows()[0]!.classList.contains("is-votable")).toBe(false);
    await view.click(view.resultRows()[0]!);
    expect(view.vote.calls).toEqual([]);
  });

  it("asks before the page is left only while a vote is unanswered", async () => {
    view = await mountCard(detail(4));
    const leaving = () => {
      const event = new view!.home.window.Event("beforeunload", { cancelable: true });
      view!.home.window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(leaving()).toBe(false);
    view.vote.held = true;
    await view.click(bar("c1"));
    expect(leaving()).toBe(true);
    await view.vote.answer();
    expect(leaving()).toBe(false);
  });

  it("keeps the bars' fill animated for a viewer who asked for reduced motion", () => {
    for (const sheet of ["pollCard-m3.css", "phone-card-m3.css"]) {
      const css = readFileSync(path.resolve("src/public", sheet), "utf8");
      const reduced = Array.from(css.matchAll(/@media[^{]*prefers-reduced-motion:\s*reduce[^{]*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g)).map((match) => match[1]!);
      if (sheet === "pollCard-m3.css") expect(reduced.length).toBeGreaterThan(0);
      for (const block of reduced) {
        for (const [, selector] of block.matchAll(/([^{}]+)\{[^{}]*(?:transition|animation)[^{}]*\}/g)) expect(selector, sheet).not.toMatch(/\.result-fill/);
      }
    }
  });
});

describe("a bar opens the ballot on every other poll", () => {
  const MULTI = { choiceMode: "Multiple-Choice Poll" };
  const FINAL = { voteMutability: "Final-Vote Poll" };

  for (const [name, overrides] of [["multiple-choice", MULTI], ["Final-Vote single-choice", FINAL]] as const) {
    it(`turns a ${name} card to its ballot with the bar's choice selected, casting nothing`, async () => {
      view = await mountCard(detail(4, overrides));
      expect(view.card.gesture).toBe("select");
      await view.click(bar("c2"));
      expect(view.isFlipped()).toBe(true);
      expect(view.vote.calls).toEqual([]);
      expect(view.selectedLabels()).toEqual(["Choice 2"]);
    });

    it(`names the bar's choice for the ballot of a ${name} card that leaves choices out`, async () => {
      view = await mountCard(detail(12, overrides), { phoneLayout: true });
      expect(view.el.querySelector(".more-row")).not.toBeNull();
      await view.click(bar("c2"));
      expect(view.vote.calls).toEqual([]);
      expect(view.maximizeCalls).toEqual([["pid-1", { face: "vote", choice: "c2" }]]);
    });
  }

  it("draws the ballot's markers square on a multiple-choice poll and round on a single-choice one", async () => {
    view = await mountCard(detail(4, MULTI));
    await view.click(bar("c1"));
    const boxes = Array.from(view.el.querySelectorAll(".voting-list > .vote-row .vote-radio"));
    expect(boxes.length).toBe(4);
    expect(boxes.every((marker) => marker.classList.contains("vote-radio--box"))).toBe(true);
    view.home.close();

    view = await mountCard(detail(4, FINAL));
    await view.click(bar("c1"));
    const radios = Array.from(view.el.querySelectorAll(".voting-list > .vote-row .vote-radio"));
    expect(radios.length).toBe(4);
    expect(radios.some((marker) => marker.classList.contains("vote-radio--box"))).toBe(false);
  });

  it("shows every choice of a votable multiple-choice poll with a box, ticked on the voter's own", async () => {
    view = await mountCard(detail(4, { ...MULTI, myChoiceIds: ["c1", "c3"] }));
    const ticked = view.resultRows().map((row) => row.querySelector(".result-label > .result-box")?.classList.contains("is-ticked"));
    expect(ticked).toEqual([true, false, true, false]);
    expect(view.mineLabels()).toEqual(["Choice 1", "Choice 3"]);
  });

  it("casts a multiple-choice selection, turns back, and offers Undo where the vote may be changed", async () => {
    view = await mountCard(detail(4, MULTI));
    await view.click(bar("c1"));
    await view.click(view.voteRows()[1]!);
    await view.click(view.submit());
    expect(view.vote.calls).toEqual([["c1", "c2"]]);
    expect(view.isFlipped()).toBe(false);
    expect(view.snackbar().text).toBe('You voted for "Choice 1" and "Choice 2"');
    expect(view.snackbar().actions.map((button) => button.textContent)).toEqual(["Undo"]);
    expect(view.el.textContent).not.toContain("Please wait");
  });

  it("offers no Undo for a vote that is final", async () => {
    view = await mountCard(detail(4, FINAL));
    await view.click(bar("c3"));
    await view.click(view.submit());
    expect(view.vote.calls).toEqual([["c3"]]);
    expect(view.isFlipped()).toBe(false);
    expect(view.snackbar().text).toBe('You voted for "Choice 3"');
    expect(view.snackbar().actions).toEqual([]);
  });

  it("says why on the ballot when a cast is refused, brings the reason into view, and keeps the selection", async () => {
    view = await mountCard(detail(4, FINAL));
    const error = view.el.querySelector<HTMLElement>(".card-back .poll-vote-error")!;
    const shown: unknown[] = [];
    error.scrollIntoView = (options?: unknown) => void shown.push(options);
    view.vote.result = { ok: false, status: 409, error: "You have already cast your final vote on this poll." };
    await view.click(bar("c3"));
    await view.click(view.submit());
    expect(view.isFlipped()).toBe(true);
    expect(error.hidden).toBe(false);
    expect(error.getAttribute("role")).toBe("alert");
    expect(error.textContent).toBe("You have already cast your final vote on this poll.");
    expect(shown).toEqual([{ block: "center" }]);
    expect(view.snackbar().text).toBeNull();
    expect(view.outcomes).toEqual([]);
  });
});
