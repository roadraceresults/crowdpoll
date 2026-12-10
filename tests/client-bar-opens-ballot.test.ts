/**
 * A bar on the results face opens the ballot on its choice; there is no Cast Your Vote button
 * (specs/20261129-003702-VOTING-FACE-INSTRUCTIONS/contracts/ui.md V1 to V7).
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

describe("the results face without Cast Your Vote", () => {
  it("has no Vote button, and its action row holds Live Results and the hidden controls only", async () => {
    view = await mountCard(detail(4));
    expect(view.el.querySelector(".vote-btn")).toBeNull();
    expect(view.el.textContent).not.toContain("Cast Your Vote");
    const shown = Array.from(view.el.querySelectorAll(".card-front .actions > *:not([hidden])")).map((el) => el.className);
    expect(shown).toEqual(["live-link"]);
  });

  it("makes each bar of a votable card a button named for its choice", async () => {
    view = await mountCard(detail(4));
    for (const row of view.resultRows()) {
      expect(row.getAttribute("role")).toBe("button");
      expect(row.tabIndex).toBe(0);
      expect(row.classList.contains("is-votable")).toBe(true);
      expect(row.getAttribute("aria-label")).toBe("Vote: " + row.querySelector(".result-label")!.textContent);
    }
  });

  it("leaves the bars of a closed poll, the more-choices row and the show-all row as they were", async () => {
    view = await mountCard(detail(4, { pollState: "CLOSED" }));
    for (const row of view.resultRows()) {
      expect(row.hasAttribute("role")).toBe(false);
      expect(row.hasAttribute("tabindex")).toBe(false);
      expect(row.classList.contains("is-votable")).toBe(false);
    }
    view.home.close();
    view = await mountCard(detail(12), { phoneLayout: true });
    expect(view.el.querySelector(".more-row")!.hasAttribute("role")).toBe(false);
    expect(view.el.querySelector(".more-row")!.classList.contains("is-votable")).toBe(false);
  });

  it("keeps the phone card short once voted: no button row on its front, and no minimum height", async () => {
    view = await mountCard(detail(4, { myChoiceIds: ["c1"] }), { phoneLayout: true });
    expect(view.el.querySelectorAll(".card-front .actions > button:not([hidden])")).toHaveLength(0);
    const phone = readFileSync(path.resolve("src/public/phone-card-m3.css"), "utf8");
    expect(phone).toMatch(/\.card-flip\{[^}]*min-height:0/);
  });
});

// The polls whose bars open the ballot: a Final-Vote poll, and a multiple-choice one.
const FINAL = { voteMutability: "Final-Vote Poll" };
const MULTI = { choiceMode: "Multiple-Choice Poll" };

describe("a bar opens the ballot", () => {
  it("turns a fitting card to its voting side with the clicked choice selected and focused", async () => {
    view = await mountCard(detail(4, FINAL));
    await view.click(view.resultRows()[2]!);
    expect(view.isFlipped()).toBe(true);
    expect(view.selectedLabels()).toEqual(["Choice 3"]);
    const row = view.voteRows().find((r) => r.classList.contains("is-selected"))!;
    expect(view.home.document.activeElement).toBe(row);
    expect(view.submit().disabled).toBe(false);
    expect(view.vote.calls).toEqual([]);
  });

  it("on a single-choice poll replaces a selection kept from before, on a multiple-choice poll adds to it", async () => {
    view = await mountCard(detail(4, FINAL));
    await view.click(view.resultRows()[0]!);
    view.card.applyPoll(detail(4, { ...FINAL, pollState: "EDITING", contentVersion: 2 }));
    await view.home.settle();
    expect(view.isFlipped()).toBe(false);
    view.card.applyPoll(detail(4, { ...FINAL, contentVersion: 3 }));
    await view.home.settle();
    await view.click(view.resultRows()[1]!);
    expect(view.selectedLabels()).toEqual(["Choice 2"]);
    view.home.close();

    view = await mountCard(detail(4, MULTI));
    await view.click(view.resultRows()[0]!);
    view.card.applyPoll(detail(4, { ...MULTI, pollState: "EDITING", contentVersion: 2 }));
    await view.home.settle();
    expect(view.isFlipped()).toBe(false);
    view.card.applyPoll(detail(4, { ...MULTI, contentVersion: 3 }));
    await view.home.settle();
    await view.click(view.resultRows()[1]!);
    expect(view.selectedLabels().sort()).toEqual(["Choice 1", "Choice 2"]);
  });

  it("opens a ballot of more than ten rows maximized, naming the clicked choice", async () => {
    view = await mountCard(detail(11, FINAL));
    await view.click(view.resultRows()[3]!);
    expect(view.isFlipped()).toBe(false);
    expect(view.maximizeCalls).toEqual([["pid-1", { face: "vote", choice: "c4" }]]);
  });

  it("after a vote opens on the voted choice as the vote it is", async () => {
    view = await mountCard(detail(4, { ...MULTI, myChoiceIds: ["c1"] }));
    await view.click(view.resultRows().find((r) => r.dataset.choiceId === "c1")!);
    expect(view.isFlipped()).toBe(true);
    expect(view.selectedLabels()).toEqual(["Choice 1"]);
    expect(view.submit().disabled).toBe(true);
  });

  it("after a vote on a multiple-choice poll adds the clicked choice to the recorded ones", async () => {
    view = await mountCard(detail(4, { ...MULTI, myChoiceIds: ["c1"] }));
    await view.click(view.resultRows().find((r) => r.dataset.choiceId === "c3")!);
    expect(view.selectedLabels().sort()).toEqual(["Choice 1", "Choice 3"]);
    expect(view.submit().disabled).toBe(false);
  });

  it("names the clicked choice also while More choices leaves choices out, voted or not", async () => {
    for (const overrides of [FINAL, { ...MULTI, myChoiceIds: ["c1"] }]) {
      view?.home.close();
      view = await mountCard(detail(12, overrides), { phoneLayout: true });
      expect(view.el.querySelector(".more-row")).not.toBeNull();
      const bar = view.resultRows().find((r) => r.dataset.choiceId !== "c1")!;
      await view.click(bar);
      expect(view.isFlipped()).toBe(false);
      expect(view.maximizeCalls).toEqual([["pid-1", { face: "vote", choice: bar.dataset.choiceId }]]);
    }
  });

  it("on a poll voted by one click does not turn: the bar casts, changes and removes the vote", async () => {
    view = await mountCard(detail(4));
    expect(view.card.gesture).toBe("tap");
    await view.click(view.resultRows().find((r) => r.dataset.choiceId === "c3")!);
    expect(view.isFlipped()).toBe(false);
    expect(view.maximizeCalls).toEqual([]);
    expect(view.vote.calls).toEqual([["c3"]]);
    expect(view.mineLabels()).toEqual(["Choice 3"]);
    await view.click(view.resultRows().find((r) => r.dataset.choiceId === "c2")!);
    expect(view.vote.calls).toEqual([["c3"], ["c2"]]);
    expect(view.mineLabels()).toEqual(["Choice 2"]);
    await view.click(view.resultRows().find((r) => r.dataset.choiceId === "c2")!);
    expect(view.vote.calls).toEqual([["c3"], ["c2"], []]);
    expect(view.mineLabels()).toEqual([]);
    expect(view.isFlipped()).toBe(false);
    expect(view.maximizeCalls).toEqual([]);
  });

  it("on a poll voted by one click does not maximize a long card either", async () => {
    view = await mountCard(detail(12), { phoneLayout: true });
    await view.click(view.resultRows()[1]!);
    expect(view.isFlipped()).toBe(false);
    expect(view.maximizeCalls).toEqual([]);
    expect(view.vote.calls).toEqual([[view.resultRows()[1]!.dataset.choiceId]]);
  });

  it("does not turn for a guest", async () => {
    for (const overrides of [FINAL, {}]) {
      view?.home.close();
      view = await mountCard(detail(4, overrides), { signedIn: false });
      await view.click(view.resultRows()[0]!);
      expect(view.isFlipped()).toBe(false);
      expect(view.maximizeCalls).toEqual([]);
      expect(view.vote.calls).toEqual([]);
    }
  });

  it("does not turn while the poll is being edited, and says so", async () => {
    view = await mountCard(detail(4, { ...FINAL, pollState: "EDITING" }));
    await view.click(view.resultRows()[0]!);
    expect(view.isFlipped()).toBe(false);
    expect((view.el.querySelector(".card-front .poll-editing-message") as HTMLElement | null)?.hidden ?? false).toBe(false);
  });

  it("does not turn for a viewer the server bars from voting", async () => {
    view = await mountCard(detail(4, { ...FINAL, canVote: false, voteBlockedReason: "Voting is limited to invitees." }));
    expect(view.resultRows()[0]!.classList.contains("is-votable")).toBe(false);
    await view.click(view.resultRows()[0]!);
    expect(view.isFlipped()).toBe(false);
  });

  for (const key of ["Enter", " "]) {
    it(`opens from the keyboard with ${key === " " ? "Space" : key} on a focused bar`, async () => {
      view = await mountCard(detail(4, FINAL));
      const bar = view.resultRows()[1]!;
      bar.focus();
      await view.key(bar, key);
      expect(view.isFlipped()).toBe(true);
      expect(view.selectedLabels()).toEqual(["Choice 2"]);
    });
  }

  it("opens again at once after a vote: no hold ignores the bar", async () => {
    view = await mountCard(detail(4, MULTI));
    view.vote.result = { ok: true, outcome: { status: "recorded", nextRefreshMs: 60_000 } };
    await view.click(view.resultRows()[0]!);
    await view.click(view.submit());
    expect(view.vote.calls).toEqual([["c1"]]);
    expect(view.isFlipped()).toBe(false);
    // The page then gives the card the poll with the vote in it.
    view.card.applyPoll(detail(4, { ...MULTI, myChoiceIds: ["c1"], countsVersion: 2 }));
    await view.home.settle();
    await view.click(view.resultRows().find((r) => r.dataset.choiceId === "c2")!);
    expect(view.isFlipped()).toBe(true);
    expect(view.selectedLabels().sort()).toEqual(["Choice 1", "Choice 2"]);
  });

  it("opens the maximized results from a closed poll's bar in the phone layout", async () => {
    view = await mountCard(detail(4, { pollState: "CLOSED" }), { phoneLayout: true });
    await view.click(view.resultRows()[0]!);
    expect(view.isFlipped()).toBe(false);
    expect(view.maximizeCalls).toEqual([["pid-1"]]);
  });
});
