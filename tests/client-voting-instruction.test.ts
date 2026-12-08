/**
 * The Voting Instruction: its three lines, rule by rule, and the block on both faces
 * (specs/20261129-003702-VOTING-FACE-INSTRUCTIONS/data-model.md, contracts/ui.md V8 to V12).
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { detail, mountCard, type Detail, type MountedCard } from "./helpers/mounted-card.js";
// TWEAK42: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The instructions write "Choice" and "Choices".

let view: MountedCard | null = null;

afterEach(() => {
  view?.home.close();
  view = null;
});

const START = "2026-11-20T15:30:00.000Z";
const END = "2026-12-01T09:00:00.000Z";
const format = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const start = format.format(new Date(START));
const end = format.format(new Date(END));

interface Viewer { signedIn: boolean; mayVote: boolean; blockedReason?: string; touchOnly: boolean }
const VOTER: Viewer = { signedIn: true, mayVote: true, touchOnly: false };

type Face = "front" | "voting";

async function linesOf(poll: Detail, viewer: Viewer = VOTER, face: Face = "voting", place?: string): Promise<string[]> {
  view ??= await mountCard(detail(2));
  const api = (view.home.window as unknown as { PollCard: { votingInstructionLines(p: Detail, v: Viewer, f: Face, pl?: string): string[] } }).PollCard;
  return api.votingInstructionLines(poll, viewer, face, place);
}

// A viewer who may not vote gets no "how" sentence, so the dates and who sentences stand alone.
const ONLOOKER: Viewer = { ...VOTER, mayVote: false };

describe("the order: how, dates, who", () => {
  it("puts how to vote first, then the dates, then who may vote", async () => {
    expect(await linesOf(detail(3, { startAt: START, endAt: END }))).toEqual([
      'Select one of the 3 Choices below. Then click "Cast this vote".',
      `Voting started ${start}, and ends ${end}.`,
      "This is a Public Poll: anybody may vote in or view this poll."
    ]);
  });

  it("leaves out empty sentences", async () => {
    expect(await linesOf(detail(3), ONLOOKER)).toEqual(["This is a Public Poll: anybody may vote in or view this poll."]);
  });
});

describe("the dates", () => {
  const cases: Array<[string, Partial<Detail>, string[]]> = [
    ["waiting, no end", { pollState: "WAITING TO OPEN", startAt: START }, [`Voting starts ${start}.`]],
    ["waiting, an end", { pollState: "WAITING TO OPEN", startAt: START, endAt: END }, [`Voting starts ${start}, and ends ${end}.`]],
    ["open, a start and an end", { startAt: START, endAt: END }, [`Voting started ${start}, and ends ${end}.`]],
    ["open, no start, an end", { endAt: END }, [`Voting ends ${end}.`]],
    ["open, no end", { startAt: START }, []]
  ];
  for (const [name, overrides, dates] of cases) {
    it(name, async () => {
      expect(await linesOf(detail(3, overrides), ONLOOKER)).toEqual([...dates, "This is a Public Poll: anybody may vote in or view this poll."]);
    });
  }

  it("closed: says only that voting has closed, to every viewer on both faces", async () => {
    const closed = { pollState: "CLOSED", startAt: START, endAt: END };
    const viewers: Viewer[] = [ONLOOKER, VOTER, { ...VOTER, signedIn: false, mayVote: false }];
    const polls = [
      detail(3, closed),
      detail(3, { ...closed, myChoiceIds: ["c1"] }),
      detail(3, { ...closed, pollVisibility: "Private Poll", pollSharingMode: "Invitation Only", ownPoll: true })
    ];
    for (const poll of polls) {
      for (const viewer of viewers) {
        for (const face of ["front", "voting"] as const) {
          expect(await linesOf(poll, viewer, face)).toEqual(["Voting has ended."]);
        }
      }
    }
  });

  it("reads an edited poll as open", async () => {
    expect((await linesOf(detail(3, { pollState: "EDITING", startAt: START, endAt: END }), ONLOOKER))[0]).toBe(`Voting started ${start}, and ends ${end}.`);
  });
});

describe("who may vote", () => {
  const cases: Array<[string, Partial<Detail>, string]> = [
    ["invited", { pollVisibility: "Private Poll", pollSharingMode: "Invitation Only" }, "This is a Private Poll: you have been invited. Only people who have been invited may view this poll or vote."],
    ["the creator of an invitation-only poll", { pollVisibility: "Private Poll", pollSharingMode: "Invitation Only", ownPoll: true }, "This is a Private Poll: only people you invite may vote in or view this poll."],
    ["anyone with the link", { pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link" }, "This is a Private Poll: only those who have been sent the link may vote in or view this poll."],
    ["public", {}, "This is a Public Poll: anybody may vote in or view this poll."]
  ];
  for (const [name, overrides, line] of cases) {
    it(name, async () => {
      expect((await linesOf(detail(3, overrides))).at(-1)).toBe(line);
    });
  }

  it("a logged-in viewer who may not vote is not told who may vote", async () => {
    const notInvited = { ...VOTER, mayVote: false, blockedReason: "You are not invited to this poll." };
    expect(await linesOf(detail(3, { pollVisibility: "Private Poll", pollSharingMode: "Invitation Only" }), notInvited))
      .toEqual(["You are not invited to this poll."]);
    const noPermission = { ...VOTER, mayVote: false, blockedReason: "You do not have permission to vote." };
    expect(await linesOf(detail(3, { pollVisibility: "Private Poll", pollSharingMode: "Invitation Only" }), noPermission))
      .toEqual(["You do not have permission to vote."]);
  });
});

describe("why a logged-in viewer may not vote comes first", () => {
  // The reason takes the who sentence's place.
  const reasons = [
    "You do not have permission to vote.",
    "You have been removed from this poll and cannot vote.",
    "You are not invited to this poll."
  ];
  for (const blockedReason of reasons) {
    it(blockedReason, async () => {
      const viewer = { ...VOTER, mayVote: false, blockedReason };
      for (const face of ["front", "voting"] as const) {
        expect(await linesOf(detail(3, { startAt: START, endAt: END }), viewer, face))
          .toEqual([blockedReason, `Voting started ${start}, and ends ${end}.`]);
      }
      expect(await linesOf(detail(3, { pollState: "WAITING TO OPEN", startAt: START }), viewer))
        .toEqual([blockedReason, `Voting starts ${start}.`]);
      expect(await linesOf(detail(3, { pollState: "CLOSED" }), viewer)).toEqual(["Voting has ended."]);
    });
  }
});

describe("how to vote", () => {
  const MULTI = { choiceMode: "Multiple-Choice Poll" };
  const FINAL = { voteMutability: "Final-Vote Poll" };
  const CHANGEABLE = "You may select more than one Choice. You may change your vote any number of times until voting ends.";
  const FIXED = "You may select more than one Choice. After voting you may not change your vote.";

  for (const touchOnly of [false, true]) {
    const verb = touchOnly ? "tap" : "click";
    const viewer = { ...VOTER, touchOnly };
    it(`not open, with ${verb}`, async () => {
      for (const pollState of ["WAITING TO OPEN", "EDITING"]) {
        for (const face of ["front", "voting"] as const) {
          expect(await linesOf(detail(3, { pollState }), viewer, face)).toEqual(["This is a Public Poll: anybody may vote in or view this poll."]);
        }
      }
    });
    it(`a guest, with ${verb}`, async () => {
      expect((await linesOf(detail(3), { ...viewer, signedIn: false, mayVote: false }))[0]).toBe("Log in to vote.");
    });
    it(`a viewer who may not vote, with ${verb}`, async () => {
      expect(await linesOf(detail(3), { ...viewer, mayVote: false })).toEqual(["This is a Public Poll: anybody may vote in or view this poll."]);
    });
    it(`a final vote already cast, with ${verb}`, async () => {
      expect((await linesOf(detail(3, { ...FINAL, myChoiceIds: ["c1"] }), viewer, "voting"))[0])
        .toBe('You voted: "Choice 1". This poll does not allow a vote to be changed.');
      expect((await linesOf(detail(3, { ...FINAL, myChoiceIds: ["c1"] }), viewer, "front"))[0])
        .toBe('You voted: "Choice 1". This poll does not allow a vote to be changed.');
    });
    it(`a changeable vote already cast, with ${verb}`, async () => {
      // TWEAK79/TWEAK84: with every bar shown, a single-choice poll's bar is the new selection; a multiple-choice bar joins the vote.
      expect((await linesOf(detail(3, { myChoiceIds: ["c1"] }), viewer, "front"))[0])
        .toBe(`You voted: "Choice 1". To change this, select a Choice below, followed by "Cast this vote". You may change your vote any number of times until voting ends.`);
      expect((await linesOf(detail(3, { ...MULTI, myChoiceIds: ["c1"] }), viewer, "front"))[0])
        .toBe(`You voted: "Choice 1". To change your vote, ${verb} a bar below. Then change your selections followed by "Cast this vote". You may change your vote any number of times until voting ends.`);
      // Under a More choices row the ballot opens on the recorded vote, which is then changed.
      expect((await linesOf(detail(3, { myChoiceIds: ["c1"] }), viewer, "front", "hidden"))[0])
        .toBe(`You voted: "Choice 1". To change your vote, ${verb} a bar below. Then change your selection followed by "Cast this vote". You may change your vote any number of times until voting ends.`);
      expect((await linesOf(detail(3, { myChoiceIds: ["c1"] }), viewer, "voting"))[0])
        .toBe(`Select one of the 3 Choices below. Then ${verb} "Cast this vote".`);
    });
    it(`names every voted choice in the poll's order, with ${verb}`, async () => {
      const voted = (myChoiceIds: string[]) => linesOf(detail(3, { ...MULTI, myChoiceIds }), viewer, "front");
      expect((await voted(["c2", "c1"]))[0]).toBe(`You voted: "Choice 1" and "Choice 2". To change your vote, ${verb} a bar below. Then change your selections followed by "Cast this vote". You may change your vote any number of times until voting ends.`);
      expect((await voted(["c3", "c1", "c2"]))[0]).toBe(`You voted: "Choice 1", "Choice 2" and "Choice 3". To change your vote, ${verb} a bar below. Then change your selections followed by "Cast this vote". You may change your vote any number of times until voting ends.`);
      expect((await voted(["gone"]))[0]).toBe(`You voted. To change your vote, ${verb} a bar below. Then change your selections followed by "Cast this vote". You may change your vote any number of times until voting ends.`);
    });
    it(`single choice, with ${verb}`, async () => {
      expect((await linesOf(detail(3), viewer, "front"))[0]).toBe(`Select one of the 3 Choices below. Then ${verb} "Cast this vote".`);
      expect((await linesOf(detail(3), viewer, "voting"))[0]).toBe(`Select one of the 3 Choices below. Then ${verb} "Cast this vote".`);
    });
    it(`multiple choice, with ${verb}`, async () => {
      expect((await linesOf(detail(3, MULTI), viewer, "front"))[0])
        .toBe(`Select one of the 3 Choices below. Then ${verb} "Cast this vote". ${CHANGEABLE}`);
      expect((await linesOf(detail(3, MULTI), viewer, "voting"))[0])
        .toBe(`Select one or more of the 3 Choices below. Then ${verb} "Cast these votes". ${CHANGEABLE}`);
    });
    it(`multiple choice, final vote, with ${verb}`, async () => {
      expect((await linesOf(detail(3, { ...MULTI, ...FINAL }), viewer, "front"))[0])
        .toBe(`Select one of the 3 Choices below. Then ${verb} "Cast this vote". ${FIXED}`);
      expect((await linesOf(detail(3, { ...MULTI, ...FINAL }), viewer, "voting"))[0])
        .toBe(`Select one or more of the 3 Choices below. Then ${verb} "Cast these votes". ${FIXED}`);
    });
  }
});

describe("the Voting Instruction on the card", () => {
  const front = (v: MountedCard) => v.el.querySelector<HTMLElement>(".card-front .voting-instruction")!;
  const back = (v: MountedCard) => v.el.querySelector<HTMLElement>(".card-back .voting-instruction")!;

  it("sits under the notes on the front and under the title on the voting face", async () => {
    view = await mountCard(detail(3));
    expect(front(view).previousElementSibling!.classList.contains("poll-notes")).toBe(true);
    expect(back(view).previousElementSibling!.classList.contains("poll-title-wrap")).toBe(true);
  });

  it("shows on both faces before and after a vote", async () => {
    view = await mountCard(detail(3));
    expect(front(view).hidden).toBe(false);
    expect(back(view).hidden).toBe(false);
    view.home.close();
    view = await mountCard(detail(3, { myChoiceIds: ["c1"] }));
    expect(front(view).hidden).toBe(false);
    expect(back(view).hidden).toBe(false);
    // TWEAK79: every bar is shown, so the bar clicked is the new selection.
    expect(front(view).querySelector(".voting-instruction-line")!.textContent).toBe('You voted: "Choice 1". To change this, select a Choice below, followed by "Cast this vote". You may change your vote any number of times until voting ends.');
  });

  it("puts each voted choice's quoted label in italics", async () => {
    view = await mountCard(detail(3, { choiceMode: "Multiple-Choice Poll", myChoiceIds: ["c1", "c3"] }));
    const labels = Array.from(front(view).querySelectorAll(".voting-instruction-line em.voting-instruction-choice")).map((em) => em.textContent);
    expect(labels).toEqual(['"Choice 1"', '"Choice 3"']);
    const css = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8");
    expect(css).toContain(".card-face .voting-instruction-choice{ font-style:italic; }");
  });

  it("bolds the Cast button's name, Private Poll, the vote of may vote in and view, but never inside a choice's label (TWEAK92)", async () => {
    const boldIn = (block: HTMLElement) => Array.from(block.querySelectorAll(".voting-instruction-line strong.voting-instruction-bold")).map((el) => el.textContent);
    view = await mountCard(detail(3));
    // TWEAK99: what to pick is bold as well, in any case.
    expect(boldIn(front(view))).toEqual(["Select one of the 3 Choices", "Cast this vote", "Public Poll", "vote", "view"]);
    expect(front(view).querySelector(".voting-instruction-line")!.textContent).toBe('Select one of the 3 Choices below. Then click "Cast this vote".');
    view.home.close();
    view = await mountCard(detail(3, { choiceMode: "Multiple-Choice Poll", pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link" }));
    expect(boldIn(front(view))).toEqual(["Select one of the 3 Choices", "Cast this vote", "Private Poll", "vote", "view"]);
    expect(boldIn(back(view))).toEqual(["Select one or more of the 3 Choices", "Cast these votes", "Private Poll", "vote", "view"]);
    view.home.close();
    view = await mountCard(detail(3, { myChoiceIds: ["c1"], choices: [{ id: "c1", label: "view", position: 0, pct: 10, count: 10 }, { id: "c2", label: "B", position: 1, pct: 10, count: 10 }, { id: "c3", label: "C", position: 2, pct: 10, count: 10 }] }));
    expect(front(view).querySelector("em.voting-instruction-choice")!.querySelector("strong")).toBeNull();
    expect(boldIn(front(view))).toEqual(["You voted", "select a Choice", "Cast this vote", "Public Poll", "vote", "view"]);
  });

  it("keeps the bold pattern's word boundaries, never a control character in pollCard.js (TWEAK97)", () => {
    const source = readFileSync(path.resolve("src/public/pollCard.js"), "utf8");
    expect(source).not.toMatch(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/);
  });

  it("bolds every phrase TWEAK99 names, in any case, through votingInstructionRuns", async () => {
    view = await mountCard(detail(3));
    const runs = (view.home.window as unknown as { PollCard: { votingInstructionRuns(...args: unknown[]): Array<Array<{ text: string; bold?: boolean; choice?: boolean }>> } }).PollCard.votingInstructionRuns;
    const bold = (poll: object, viewer: object, face: string, place?: string) =>
      Array.from(runs(poll, viewer, face, place)).flat().filter((run) => run.bold).map((run) => run.text);
    const choices = [{ id: "a", label: "A" }, { id: "b", label: "B" }, { id: "c", label: "C" }];
    const base = { pollState: "OPEN", choiceMode: "Single-Choice Poll", voteMutability: "Dynamic-Vote Poll", pollVisibility: "Public Poll", choices, myChoiceIds: [] as string[] };
    const mouse = { signedIn: true, mayVote: true, touchOnly: false };
    expect(bold({ ...base, myChoiceIds: ["a"] }, mouse, "front", "panel"))
      .toEqual(["You voted", "click one of the other Choices", "Cast this vote", "Remove this vote", "Public Poll", "vote", "view"]);
    expect(bold({ ...base, choiceMode: "Multiple-Choice Poll" }, { ...mouse, touchOnly: true }, "front", "hidden"))
      .toEqual(["Tap a bar", "select one or more of the 3 Choices", "Cast this vote", "Public Poll", "vote", "view"]);
    expect(bold({ ...base, choiceMode: "Multiple-Choice Poll", myChoiceIds: ["a"] }, mouse, "front"))
      .toEqual(["You voted", "click a bar", "Cast this vote", "Public Poll", "vote", "view"]);
    // TWEAK261: the invited viewer's sentence ends "may view this poll or vote.", its "vote" bold as well.
    expect(bold({ ...base, pollVisibility: "Private Poll", pollSharingMode: "Invitation Only" }, mouse, "front"))
      .toEqual(["Select one of the 3 Choices", "Cast this vote", "Private Poll", "view", "vote"]);
    const labelled = Array.from(runs({ ...base, myChoiceIds: ["a"] }, mouse, "front")).flat();
    expect(labelled.find((run) => run.choice)).toEqual({ text: '"A"', choice: true });
  });

  it("is not shown on a placeholder card", async () => {
    view = await mountCard(detail(3, { notPublished: true }));
    expect(front(view).hidden).toBe(true);
    expect(back(view).hidden).toBe(true);
  });

  it("is the question mark, a bold label and its sentences in one paragraph, built as text", async () => {
    view = await mountCard(detail(3));
    const label = front(view).querySelector("strong")!;
    expect(label.textContent).toBe("Voting Instructions:");
    expect(label.previousElementSibling!.classList.contains("voting-instruction-icon")).toBe(true);
    expect(label.nextSibling!.textContent).toBe(" ");
    const linesIn = (block: HTMLElement) => Array.from(block.querySelectorAll(".voting-instruction-line")).map((line) => line.textContent);
    expect(linesIn(front(view))).toEqual(['Select one of the 3 Choices below. Then click "Cast this vote".', "This is a Public Poll: anybody may vote in or view this poll."]);
    expect(linesIn(back(view))).toEqual(['Select one of the 3 Choices below. Then click "Cast this vote".', "This is a Public Poll: anybody may vote in or view this poll."]);
  });

  it("words both faces alike while maximized: after a vote, how to change it or remove it", async () => {
    const linesIn = (block: HTMLElement) => Array.from(block.querySelectorAll(".voting-instruction-line")).map((line) => line.textContent);
    view = await mountCard(detail(3, { choiceMode: "Multiple-Choice Poll", voteMutability: "Dynamic-Vote Poll", myChoiceIds: ["c1", "c2"] }));
    view.card.setMaximized(true);
    await view.home.settle();
    const how = 'You voted: "Choice 1" and "Choice 2". To change your vote, click one or more of the 3 Choices, followed by "Cast this vote". ' +
      'Or click "Remove this vote" if you are removing your selection. You may select more than one Choice. You may change your vote any number of times until voting ends.';
    expect(linesIn(front(view))[0]).toBe(how);
    expect(linesIn(back(view))[0]).toBe(how);
    view.card.setMaximized(false);
    await view.home.settle();
    expect(linesIn(front(view))[0]).toBe('You voted: "Choice 1" and "Choice 2". To change your vote, click a bar below. Then change your selections followed by "Cast this vote". You may change your vote any number of times until voting ends.');
  });

  it("leaves out the choice count of a final vote already cast while maximized, so both faces read alike", async () => {
    const linesIn = (block: HTMLElement) => Array.from(block.querySelectorAll(".voting-instruction-line")).map((line) => line.textContent);
    view = await mountCard(detail(3, { voteMutability: "Final-Vote Poll", myChoiceIds: ["c1"] }));
    view.card.setMaximized(true);
    await view.home.settle();
    const how = 'You voted: "Choice 1". This poll does not allow a vote to be changed.';
    expect(linesIn(front(view))[0]).toBe(how);
    expect(linesIn(back(view))[0]).toBe(how);
    view.card.setMaximized(false);
    await view.home.settle();
    expect(linesIn(back(view))[0]).toBe(how);
  });

  it("words a single-choice poll alike on both faces while maximized, before and after a vote", async () => {
    const linesIn = (block: HTMLElement) => Array.from(block.querySelectorAll(".voting-instruction-line")).map((line) => line.textContent);
    view = await mountCard(detail(3, { voteMutability: "Dynamic-Vote Poll" }));
    view.card.setMaximized(true);
    await view.home.settle();
    expect(linesIn(front(view))[0]).toBe('Select one of the 3 Choices. Then click "Cast this vote".');
    expect(linesIn(back(view))[0]).toBe('Select one of the 3 Choices. Then click "Cast this vote".');
    view.home.close();
    view = await mountCard(detail(3, { voteMutability: "Dynamic-Vote Poll", myChoiceIds: ["c2"] }));
    view.card.setMaximized(true);
    await view.home.settle();
    const how = 'You voted: "Choice 2". To change your vote, click one of the other Choices, followed by "Cast this vote". Or click "Remove this vote" if you are removing your selection.';
    expect(linesIn(front(view))[0]).toBe(how);
    expect(linesIn(back(view))[0]).toBe(how);
  });

  it("drops a sentence that is no longer needed, leaving no empty span", async () => {
    view = await mountCard(detail(3));
    view.card.applyPoll(detail(3, { pollState: "CLOSED", contentVersion: 2 }));
    await view.home.settle();
    const lines = Array.from(back(view).querySelectorAll(".voting-instruction-line")).map((line) => line.textContent);
    expect(lines).toEqual(["Voting has ended."]);
  });

  it("offers no read more when only glyphs reach past the last line, less than half a line", async () => {
    view = await mountCard(detail(3));
    const more = front(view).querySelector<HTMLButtonElement>(".voting-instruction-more")!;
    const text = front(view).querySelector<HTMLElement>(".voting-instruction-text")!;
    text.style.lineHeight = "16px";
    Object.defineProperty(text, "scrollHeight", { configurable: true, value: 36 });
    Object.defineProperty(text, "clientHeight", { configurable: true, value: 32 });
    view.card.applyPoll(detail(3, { countsVersion: 2 }));
    await view.home.settle();
    expect(more.hidden).toBe(true);
    expect(text.classList.contains("is-clipped")).toBe(false);
    Object.defineProperty(text, "scrollHeight", { configurable: true, value: 48 });
    view.card.applyPoll(detail(3, { countsVersion: 3 }));
    await view.home.settle();
    expect(more.hidden).toBe(false);
  });

  it("makes read more and read less 20px tall on a wide card, 4px less than before", () => {
    const css = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8");
    for (const button of [".card-face .voting-instruction-more{", ".card-face .poll-notes-more{"]) {
      const rule = css.slice(css.indexOf(button)).split("}")[0]!;
      expect(rule).toContain("min-height:20px;");
    }
  });

  it("makes read more and read less 4px shorter than a line on a phone", () => {
    const phone = readFileSync(path.resolve("src/public/phone-card-m3.css"), "utf8");
    for (const button of [".card-face .voting-instruction-more{", ".card-face .poll-notes-more{"]) {
      const rule = phone.slice(phone.indexOf(button)).split("}")[0]!;
      expect(rule).toContain("min-height:calc(var(--md-sys-typescale-body-medium-line-height) - 4px);");
    }
  });

  it("offers read more only when the text overflows, and opens the floating panel without turning the card (TWEAK115)", async () => {
    view = await mountCard(detail(3));
    const more = front(view).querySelector<HTMLButtonElement>(".voting-instruction-more")!;
    expect(more.hidden).toBe(true);
    const text = front(view).querySelector<HTMLElement>(".voting-instruction-text")!;
    Object.defineProperty(text, "scrollHeight", { configurable: true, value: 120 });
    Object.defineProperty(text, "clientHeight", { configurable: true, value: 60 });
    view.card.applyPoll(detail(3, { countsVersion: 2 }));
    await view.home.settle();
    expect(more.hidden).toBe(false);
    expect(more.textContent).toBe("read more...");
    expect(text.classList.contains("is-clipped")).toBe(true);
    await view.click(more);
    // TWEAK115: above phones too, the box keeps its lines and read more opens the floating panel.
    expect(front(view).classList.contains("is-expanded")).toBe(false);
    expect(text.classList.contains("is-clipped")).toBe(true);
    expect(more.textContent).toBe("read more...");
    const panel = view.card.element.querySelector<HTMLElement>(".voting-instruction-float")!;
    expect(panel.hidden).toBe(false);
    expect(view.isFlipped()).toBe(false);
    expect(view.maximizeCalls).toEqual([]);
    panel.querySelector<HTMLButtonElement>(".voting-instruction-float-close")!.click();
    expect(panel.hidden).toBe(true);
  });

  it("follows the poll's state", async () => {
    view = await mountCard(detail(3));
    view.card.applyPoll(detail(3, { pollState: "CLOSED", contentVersion: 2 }));
    await view.home.settle();
    expect(back(view).querySelector(".voting-instruction-line")!.textContent).toBe("Voting has ended.");
  });

  it("sits in the notes' box, flows as one paragraph, and lights read more and read less as the notes do", () => {
    const css = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8");
    const box = css.match(/.card-face .voting-instruction{([^}]*)}/)![1]!;
    expect(box).toContain("background:var(--poll-notes-background)");
    expect(box).toContain("border-radius:var(--md-sys-shape-corner-small)");
    expect(box).toContain("color:var(--md-sys-color-on-surface)");
    expect(css).not.toMatch(/.voting-instruction-line{[^}]*display:block/);
    // TWEAK94 as Option B (TWEAK96): on the front, the notes and the Voting Instruction have 8px less left padding, on every device.
    expect(css).toContain(".card-front :is(.poll-notes, .voting-instruction){ padding-left:6px; }");
    const phoneCss = readFileSync(path.resolve("src/public/phone-card-m3.css"), "utf8");
    expect(phoneCss).toContain("  .card-flip:not(.maximized-card-flip) .card-front .poll-notes:not([hidden]),\n  .card-front .voting-instruction:not([hidden]){ padding-left:8px; }");
    // TWEAK130: the Voting Instruction's text 6px clear of the box's right edge, on phones and above.
    expect(readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8")).toContain(".card-face .voting-instruction:not([hidden]){ padding-right:6px; }");
    expect(readFileSync(path.resolve("src/public/phone-card-m3.css"), "utf8")).toContain(".card-face .voting-instruction:not([hidden]){ padding:6px 6px 6px 16px; }");
    expect(css + phoneCss).not.toContain("margin-left:-8px");
    // Two lines on every card, as the notes: the phone sheet adds no clamp of its own.
    const text = css.slice(css.indexOf(".card-face .voting-instruction-text{")).split("}")[0]!;
    expect(text).toContain("-webkit-line-clamp:2;");
    expect(text).toContain("line-clamp:2;");
    expect(readFileSync(path.resolve("src/public/phone-card-m3.css"), "utf8")).not.toContain(".card-face .voting-instruction-text{");
    const more = css.match(/.card-face .voting-instruction-more{([^}]*)}/)![1]!;
    expect(more).toContain("position:absolute");
    expect(more).toContain("background:var(--poll-notes-background)");
    expect(more).toContain("font-weight:700");
    expect(css.match(/\.card-face \.poll-notes-more\{([^}]*)\}/)![1]).toContain("font-weight:700");
    expect(css).toContain(".card-face .voting-instruction-more:hover{ background:var(--crowdpoll-green-100-percent); color:#FFFFFF; }");
  });

  it("replaces the separate multiple-choice hint", async () => {
    view = await mountCard(detail(3, { choiceMode: "Multiple-Choice Poll" }));
    expect(view.el.querySelector(".multi-help")).toBeNull();
  });
});
