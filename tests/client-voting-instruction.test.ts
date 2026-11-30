/**
 * The Voting Instruction: its three lines, rule by rule, and the block on both faces
 * (specs/20261129-003702-VOTING-FACE-INSTRUCTIONS/data-model.md, contracts/ui.md V8 to V12).
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { detail, mountCard, type Detail, type MountedCard } from "./helpers/mounted-card.js";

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

interface Viewer { signedIn: boolean; mayVote: boolean; touchOnly: boolean }
const VOTER: Viewer = { signedIn: true, mayVote: true, touchOnly: false };

type Face = "front" | "voting";

async function linesOf(poll: Detail, viewer: Viewer = VOTER, face: Face = "voting"): Promise<string[]> {
  view ??= await mountCard(detail(2));
  const api = (view.home.window as unknown as { PollCard: { votingInstructionLines(p: Detail, v: Viewer, f: Face): string[] } }).PollCard;
  return api.votingInstructionLines(poll, viewer, face);
}

// A viewer who may not vote gets no "how" sentence, so the dates and who sentences stand alone.
const ONLOOKER: Viewer = { ...VOTER, mayVote: false };

describe("the order: how, dates, who", () => {
  it("puts how to vote first, then the dates, then who may vote", async () => {
    expect(await linesOf(detail(3, { startAt: START, endAt: END }))).toEqual([
      'Select one of the 3 choices below. Then click "Cast this vote".',
      `Voting opened on ${start}, and closes on ${end}.`,
      "Anybody may vote in this poll."
    ]);
  });

  it("leaves out empty sentences", async () => {
    expect(await linesOf(detail(3), ONLOOKER)).toEqual(["Anybody may vote in this poll."]);
  });
});

describe("the dates", () => {
  const cases: Array<[string, Partial<Detail>, string[]]> = [
    ["waiting, no end", { pollState: "WAITING TO OPEN", startAt: START }, [`Voting opens on ${start}.`]],
    ["waiting, an end", { pollState: "WAITING TO OPEN", startAt: START, endAt: END }, [`Voting opens on ${start}, and closes on ${end}.`]],
    ["open, a start and an end", { startAt: START, endAt: END }, [`Voting opened on ${start}, and closes on ${end}.`]],
    ["open, no start, an end", { endAt: END }, [`Voting closes on ${end}.`]],
    ["open, no end", { startAt: START }, []]
  ];
  for (const [name, overrides, dates] of cases) {
    it(name, async () => {
      expect(await linesOf(detail(3, overrides), ONLOOKER)).toEqual([...dates, "Anybody may vote in this poll."]);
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
          expect(await linesOf(poll, viewer, face)).toEqual(["Voting has closed."]);
        }
      }
    }
  });

  it("reads an edited poll as open", async () => {
    expect((await linesOf(detail(3, { pollState: "EDITING", startAt: START, endAt: END }), ONLOOKER))[0]).toBe(`Voting opened on ${start}, and closes on ${end}.`);
  });
});

describe("who may vote", () => {
  const cases: Array<[string, Partial<Detail>, string]> = [
    ["invited", { pollVisibility: "Private Poll", pollSharingMode: "Invitation Only" }, "You have been invited to vote in this poll."],
    ["the creator of an invitation-only poll", { pollVisibility: "Private Poll", pollSharingMode: "Invitation Only", ownPoll: true }, "Only the people you invite may vote in this poll."],
    ["anyone with the link", { pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link" }, "Anyone with the link may vote in this poll."],
    ["public", {}, "Anybody may vote in this poll."]
  ];
  for (const [name, overrides, line] of cases) {
    it(name, async () => {
      expect((await linesOf(detail(3, overrides))).at(-1)).toBe(line);
    });
  }
});

describe("how to vote", () => {
  const MULTI = { choiceMode: "Multiple-Choice Poll" };
  const FINAL = { voteMutability: "Final-Vote Poll" };
  const CHANGEABLE = "This is a multiple-choice poll. You may change your vote any number of times until voting closes.";
  const FIXED = "This is a multiple-choice poll. After voting you may not change your vote.";

  for (const touchOnly of [false, true]) {
    const verb = touchOnly ? "press" : "click";
    const viewer = { ...VOTER, touchOnly };
    it(`not open, with ${verb}`, async () => {
      for (const pollState of ["WAITING TO OPEN", "EDITING"]) {
        for (const face of ["front", "voting"] as const) {
          expect(await linesOf(detail(3, { pollState }), viewer, face)).toEqual(["Anybody may vote in this poll."]);
        }
      }
    });
    it(`a guest, with ${verb}`, async () => {
      expect((await linesOf(detail(3), { ...viewer, signedIn: false, mayVote: false }))[0]).toBe("Log in to vote.");
    });
    it(`a viewer who may not vote, with ${verb}`, async () => {
      expect(await linesOf(detail(3), { ...viewer, mayVote: false })).toEqual(["Anybody may vote in this poll."]);
    });
    it(`a final vote already cast, with ${verb}`, async () => {
      expect((await linesOf(detail(3, { ...FINAL, myChoiceIds: ["c1"] }), viewer, "voting"))[0])
        .toBe('You have already voted for "Choice 1". This poll does not allow a vote to be changed. There are 3 choices.');
      expect((await linesOf(detail(3, { ...FINAL, myChoiceIds: ["c1"] }), viewer, "front"))[0])
        .toBe('You have already voted for "Choice 1". This poll does not allow a vote to be changed.');
    });
    it(`a changeable vote already cast, with ${verb}`, async () => {
      for (const choiceMode of ["Single-Choice Poll", "Multiple-Choice Poll"]) {
        expect((await linesOf(detail(3, { choiceMode, myChoiceIds: ["c1"] }), viewer, "front"))[0])
          .toBe(`You have voted for "Choice 1". Select a choice below to change your vote.`);
      }
      expect((await linesOf(detail(3, { myChoiceIds: ["c1"] }), viewer, "voting"))[0])
        .toBe(`Select one of the 3 choices below. Then ${verb} "Cast this vote".`);
    });
    it(`names every voted choice in the poll's order, with ${verb}`, async () => {
      const voted = (myChoiceIds: string[]) => linesOf(detail(3, { ...MULTI, myChoiceIds }), viewer, "front");
      expect((await voted(["c2", "c1"]))[0]).toBe(`You have voted for "Choice 1" and "Choice 2". Select a choice below to change your vote.`);
      expect((await voted(["c3", "c1", "c2"]))[0]).toBe(`You have voted for "Choice 1", "Choice 2" and "Choice 3". Select a choice below to change your vote.`);
      expect((await voted(["gone"]))[0]).toBe(`You have voted. Select a choice below to change your vote.`);
    });
    it(`single choice, with ${verb}`, async () => {
      expect((await linesOf(detail(3), viewer, "front"))[0]).toBe(`Select one of the 3 choices below. Then ${verb} "Cast this vote".`);
      expect((await linesOf(detail(3), viewer, "voting"))[0]).toBe(`Select one of the 3 choices below. Then ${verb} "Cast this vote".`);
    });
    it(`multiple choice, with ${verb}`, async () => {
      expect((await linesOf(detail(3, MULTI), viewer, "front"))[0])
        .toBe(`Select one of the 3 choices below. Then ${verb} "Cast this vote". ${CHANGEABLE}`);
      expect((await linesOf(detail(3, MULTI), viewer, "voting"))[0])
        .toBe(`Select one or more of the 3 choices below. Then ${verb} "Cast these votes". ${CHANGEABLE}`);
    });
    it(`multiple choice, final vote, with ${verb}`, async () => {
      expect((await linesOf(detail(3, { ...MULTI, ...FINAL }), viewer, "front"))[0])
        .toBe(`Select one of the 3 choices below. Then ${verb} "Cast this vote". ${FIXED}`);
      expect((await linesOf(detail(3, { ...MULTI, ...FINAL }), viewer, "voting"))[0])
        .toBe(`Select one or more of the 3 choices below. Then ${verb} "Cast these votes". ${FIXED}`);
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
    expect(front(view).querySelector(".voting-instruction-line")!.textContent).toBe('You have voted for "Choice 1". Select a choice below to change your vote.');
  });

  it("puts each voted choice's quoted label in italics", async () => {
    view = await mountCard(detail(3, { choiceMode: "Multiple-Choice Poll", myChoiceIds: ["c1", "c3"] }));
    const labels = Array.from(front(view).querySelectorAll(".voting-instruction-line em.voting-instruction-choice")).map((em) => em.textContent);
    expect(labels).toEqual(['"Choice 1"', '"Choice 3"']);
    const css = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8");
    expect(css).toContain(".card-face .voting-instruction-choice{ font-style:italic; }");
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
    expect(linesIn(front(view))).toEqual(['Select one of the 3 choices below. Then click "Cast this vote".', "Anybody may vote in this poll."]);
    expect(linesIn(back(view))).toEqual(['Select one of the 3 choices below. Then click "Cast this vote".', "Anybody may vote in this poll."]);
  });

  it("words both faces alike while maximized: after a vote, how to change it or remove it", async () => {
    const linesIn = (block: HTMLElement) => Array.from(block.querySelectorAll(".voting-instruction-line")).map((line) => line.textContent);
    view = await mountCard(detail(3, { choiceMode: "Multiple-Choice Poll", voteMutability: "Dynamic-Vote Poll", myChoiceIds: ["c1", "c2"] }));
    view.card.setMaximized(true);
    await view.home.settle();
    const how = 'You have voted for "Choice 1" and "Choice 2". Select one or more of the 3 choices to change your vote. Then click "Cast this vote". ' +
      'Or "Remove this vote" if you are removing your vote. This is a multiple-choice poll. You may change your vote any number of times until voting closes.';
    expect(linesIn(front(view))[0]).toBe(how);
    expect(linesIn(back(view))[0]).toBe(how);
    view.card.setMaximized(false);
    await view.home.settle();
    expect(linesIn(front(view))[0]).toBe('You have voted for "Choice 1" and "Choice 2". Select a choice below to change your vote.');
  });

  it("leaves out the choice count of a final vote already cast while maximized, so both faces read alike", async () => {
    const linesIn = (block: HTMLElement) => Array.from(block.querySelectorAll(".voting-instruction-line")).map((line) => line.textContent);
    view = await mountCard(detail(3, { voteMutability: "Final-Vote Poll", myChoiceIds: ["c1"] }));
    view.card.setMaximized(true);
    await view.home.settle();
    const how = 'You have already voted for "Choice 1". This poll does not allow a vote to be changed.';
    expect(linesIn(front(view))[0]).toBe(how);
    expect(linesIn(back(view))[0]).toBe(how);
    view.card.setMaximized(false);
    await view.home.settle();
    expect(linesIn(back(view))[0]).toBe(how + " There are 3 choices.");
  });

  it("words a single-choice poll alike on both faces while maximized, before and after a vote", async () => {
    const linesIn = (block: HTMLElement) => Array.from(block.querySelectorAll(".voting-instruction-line")).map((line) => line.textContent);
    view = await mountCard(detail(3, { voteMutability: "Dynamic-Vote Poll" }));
    view.card.setMaximized(true);
    await view.home.settle();
    expect(linesIn(front(view))[0]).toBe('Select one of the 3 choices. Then click "Cast this vote".');
    expect(linesIn(back(view))[0]).toBe('Select one of the 3 choices. Then click "Cast this vote".');
    view.home.close();
    view = await mountCard(detail(3, { voteMutability: "Dynamic-Vote Poll", myChoiceIds: ["c2"] }));
    view.card.setMaximized(true);
    await view.home.settle();
    const how = 'You have voted for "Choice 2". Select one of the 3 choices to change your vote. Then click "Cast this vote". Or "Remove this vote" if you are removing your vote.';
    expect(linesIn(front(view))[0]).toBe(how);
    expect(linesIn(back(view))[0]).toBe(how);
  });

  it("drops a sentence that is no longer needed, leaving no empty span", async () => {
    view = await mountCard(detail(3));
    view.card.applyPoll(detail(3, { pollState: "CLOSED", contentVersion: 2 }));
    await view.home.settle();
    const lines = Array.from(back(view).querySelectorAll(".voting-instruction-line")).map((line) => line.textContent);
    expect(lines).toEqual(["Voting has closed."]);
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

  it("offers read more only when the text overflows, and turns it to read less without turning the card", async () => {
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
    expect(front(view).classList.contains("is-expanded")).toBe(true);
    expect(text.classList.contains("is-clipped")).toBe(false);
    expect(more.textContent).toBe("read less");
    expect(view.isFlipped()).toBe(false);
    expect(view.maximizeCalls).toEqual([]);
    await view.click(more);
    expect(front(view).classList.contains("is-expanded")).toBe(false);
    expect(more.textContent).toBe("read more...");
    expect(text.classList.contains("is-clipped")).toBe(true);
  });

  it("follows the poll's state", async () => {
    view = await mountCard(detail(3));
    view.card.applyPoll(detail(3, { pollState: "CLOSED", contentVersion: 2 }));
    await view.home.settle();
    expect(back(view).querySelector(".voting-instruction-line")!.textContent).toBe("Voting has closed.");
  });

  it("sits in the notes' box, flows as one paragraph, and lights read more and read less as the notes do", () => {
    const css = readFileSync(path.resolve("src/public/pollCard-m3.css"), "utf8");
    const box = css.match(/.card-face .voting-instruction{([^}]*)}/)![1]!;
    expect(box).toContain("background:var(--poll-notes-background)");
    expect(box).toContain("border-radius:var(--md-sys-shape-corner-small)");
    expect(box).toContain("color:var(--md-sys-color-on-surface)");
    expect(css).not.toMatch(/.voting-instruction-line{[^}]*display:block/);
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
    expect(css).toMatch(/.card-face .voting-instruction-more:hover{ background:var(--crowdpoll-green-100-percent); color:#FFFFFF; }/);
  });

  it("replaces the separate multiple-choice hint", async () => {
    view = await mountCard(detail(3, { choiceMode: "Multiple-Choice Poll" }));
    expect(view.el.querySelector(".multi-help")).toBeNull();
  });
});
