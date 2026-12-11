// Writes devScripts/VOTING-INSTRUCTIONS.md: every Voting Instruction the poll card can show, each under a title naming
// the poll state, the viewer state and the face and place. A grid card shows them in the panel its Voting Instructions
// button opens. The wording comes from src/public/pollCard.js itself,
// loaded into a bare jsdom window, so the file is never a copy that can drift from the card.
//
//   npm run voting-instructions

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";

export const OUTPUT_FILE = path.resolve("devScripts/VOTING-INSTRUCTIONS.md");
const POLL_CARD_FILE = path.resolve("src/public/pollCard.js");

type Face = "front" | "voting";
type Place = "grid" | "maximized" | "panel";
interface Viewer { signedIn: boolean; mayVote: boolean; blockedReason?: string; touchOnly: boolean }
interface Poll {
  pollState: string;
  choiceMode: string;
  voteMutability: string;
  pollVisibility: string;
  pollSharingMode?: string;
  ownPoll?: boolean;
  startAt?: string;
  endAt?: string;
  choices: { id: string; label: string }[];
  myChoiceIds: string[];
}
type Lines = (poll: Poll, viewer: Viewer, face: Face, place?: string) => string[];
interface Run { text: string; bold?: boolean; choice?: boolean }

const CHOICES = [{ id: "a", label: "Alpha" }, { id: "b", label: "Beta" }, { id: "c", label: "Gamma" }];
const START = "2026-12-01T15:00:00Z";
const END = "2026-12-31T15:00:00Z";

const FACES: Face[] = ["front", "voting"];
const PLACES: Place[] = ["grid", "maximized", "panel"];
const PLACE_NAMES: Record<Place, string> = {
  grid: "grid card",
  maximized: "maximized card (phone)",
  panel: "maximized panel (beside the card)"
};
const FACE_NAMES: Record<Face, string> = { front: "Front face", voting: "Voting face" };
const VIEWERS: { name: string; viewer: Viewer }[] = [
  { name: "Logged out", viewer: { signedIn: false, mayVote: false, touchOnly: false } },
  { name: "Logged in, no permission to vote", viewer: { signedIn: true, mayVote: false, blockedReason: "You do not have permission to vote.", touchOnly: false } },
  { name: "Logged in, removed from the poll", viewer: { signedIn: true, mayVote: false, blockedReason: "You have been removed from this poll and cannot vote.", touchOnly: false } },
  { name: "Logged in, not invited", viewer: { signedIn: true, mayVote: false, blockedReason: "You are not invited to this poll.", touchOnly: false } },
  { name: "May vote, mouse", viewer: { signedIn: true, mayVote: true, touchOnly: false } },
  { name: "May vote, touch only", viewer: { signedIn: true, mayVote: true, touchOnly: true } }
];
const CHOICE_MODES = ["Single-Choice Poll", "Multiple-Choice Poll"];
const MUTABILITIES = ["Dynamic-Vote Poll", "Final-Vote Poll"];

function votedStates(choiceMode: string): { name: string; ids: string[] }[] {
  const states = [{ name: "not voted", ids: [] as string[] }, { name: "voted for one choice", ids: ["b"] }];
  if (choiceMode === "Multiple-Choice Poll") states.push({ name: "voted for two choices", ids: ["a", "c"] });
  return states;
}

const shortName = (value: string) => value.replace(/ Poll$/, "");

/** One sentence's runs as Markdown, bold and italic where the card shows them so. */
function markdownOf(runs: Run[]): string {
  return runs.map((run) => run.bold ? "**" + run.text + "**" : run.choice ? "*" + run.text + "*" : run.text).join("");
}

/**
 * Loads pollCard.js the way a page runs it, with dates written in English and UTC so the output is the same everywhere.
 * Each sentence comes back as Markdown, its bold words and voted choices' labels marked as the card shows them.
 */
export function loadVotingInstructionLines(source = readFileSync(POLL_CARD_FILE, "utf8")): Lines {
  const dom = new JSDOM("<!doctype html><body></body>", { runScripts: "outside-only", pretendToBeVisual: true });
  dom.window.eval(
    "(() => { const Original = Intl.DateTimeFormat;" +
    " Intl.DateTimeFormat = function (locale, options) { return new Original('en-US', Object.assign({}, options, { timeZone: 'UTC' })); }; })();"
  );
  dom.window.eval(source);
  const api = (dom.window as unknown as { PollCard: { votingInstructionRuns(...args: unknown[]): Run[][] } }).PollCard;
  return (poll, viewer, face, place) => Array.from(api.votingInstructionRuns(poll, viewer, face, place), (runs) => markdownOf(Array.from(runs)));
}

function basePoll(overrides: Partial<Poll> = {}): Poll {
  return {
    pollState: "OPEN",
    choiceMode: "Single-Choice Poll",
    voteMutability: "Dynamic-Vote Poll",
    pollVisibility: "Public Poll",
    choices: CHOICES,
    myChoiceIds: [],
    ...overrides
  };
}

interface Entry { title: string; lines: string[] }

/** Every combination for one poll state and viewer; when they all read alike, one entry stands for them all. */
function viewerEntries(lines: Lines, state: string, viewerName: string, viewer: Viewer, pollOverrides: Partial<Poll>): Entry[] {
  const entries: Entry[] = [];
  for (const choiceMode of CHOICE_MODES) {
    for (const voteMutability of MUTABILITIES) {
      for (const voted of votedStates(choiceMode)) {
        for (const face of FACES) {
          for (const place of PLACES) {
            const poll = basePoll({ ...pollOverrides, pollState: state, choiceMode, voteMutability, myChoiceIds: voted.ids });
            entries.push({
              title: [state, viewerName, shortName(choiceMode), shortName(voteMutability), voted.name, FACE_NAMES[face], PLACE_NAMES[place]].join(" · "),
              lines: lines(poll, viewer, face, place === "grid" ? undefined : place)
            });
          }
        }
      }
    }
  }
  const first = entries[0]!.lines.join(" ");
  if (entries.every((entry) => entry.lines.join(" ") === first)) {
    return [{ title: [state, viewerName, "any poll, vote, face and place"].join(" · "), lines: entries[0]!.lines }];
  }
  return entries;
}

/** Writes one instruction under its number, counted through the whole file. */
function writeEntry(out: string[], entry: Entry): void {
  const number = out.filter((line) => line.startsWith("### ")).length + 1;
  out.push("### " + number + ". · " + entry.title, "");
  if (entry.lines.length === 0) out.push("*(no Voting Instruction)*");
  else out.push("> **Voting Instructions:** " + entry.lines.join(" "));
  out.push("");
}

/** The whole Markdown file. */
export function buildVotingInstructions(lines: Lines = loadVotingInstructionLines()): string {
  const out: string[] = [
    "# Every Voting Instruction",
    "",
    "Generated by `npm run voting-instructions` (`devScripts/generateVotingInstructions.ts`) from `src/public/pollCard.js`; do not edit by hand.",
    "",
    "Sample poll: the choices \"Alpha\", \"Beta\" and \"Gamma\"; one vote is for \"Beta\", two votes are for \"Alpha\" and \"Gamma\".  ",
    "Dates are written in English and UTC. In the maximized panel each sentence is a line of its own.  ",
    "A grid card keeps only the standing sentence in its box; the panel with every sentence opens by itself on its owner's poll that is not yet live.  ",
    "Bold and italics are as the card shows them: the bold words, and each voted choice's label in italics.",
    "",
    "## 1. How To Vote",
    "",
    "Every poll state, viewer, poll kind, vote, face and place. The poll is public with no end date, so the sentence after the how sentence is the who sentence.",
    ""
  ];
  for (const state of ["OPEN", "WAITING TO OPEN", "CLOSED"]) {
    const overrides: Partial<Poll> = state === "WAITING TO OPEN" ? { startAt: START } : {};
    for (const { name, viewer } of VIEWERS) {
      // A viewer who is not invited meets it on an Invitation Only poll.
      const invitationOnly: Partial<Poll> = viewer.blockedReason === "You are not invited to this poll."
        ? { pollVisibility: "Private Poll", pollSharingMode: "Invitation Only", ownPoll: false }
        : {};
      for (const entry of viewerEntries(lines, state, name, viewer, { ...overrides, ...invitationOnly })) writeEntry(out, entry);
    }
  }

  out.push("## 2. Dates", "", "Every poll state with and without a start and an end date, seen by a logged-in viewer with no how sentence, so only the dates and who sentences show.", "");
  // No reason and no how sentence: only the dates and who sentences are left.
  const mayNotVote: Viewer = { signedIn: true, mayVote: false, touchOnly: false };
  for (const state of ["OPEN", "WAITING TO OPEN", "CLOSED"]) {
    for (const startAt of [undefined, START]) {
      // A poll waiting to open always has a start date.
      if (state === "WAITING TO OPEN" && !startAt) continue;
      for (const endAt of [undefined, END]) {
        const title = [state, startAt ? "start date" : "no start date", endAt ? "end date" : "no end date"].join(" · ");
        writeEntry(out, { title, lines: lines(basePoll({ pollState: state, startAt, endAt }), mayNotVote, "front") });
      }
    }
  }

  out.push("## 3. Who May Vote", "", "Every visibility, on an open poll with no end date, with the how sentence left out.", "");
  const whos: { title: string; poll: Partial<Poll> }[] = [
    { title: "Public Poll", poll: { pollVisibility: "Public Poll" } },
    { title: "Private Poll · Anyone With The Link", poll: { pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link" } },
    { title: "Private Poll · Invitation Only · the owner", poll: { pollVisibility: "Private Poll", pollSharingMode: "Invitation Only", ownPoll: true } },
    { title: "Private Poll · Invitation Only · an invitee", poll: { pollVisibility: "Private Poll", pollSharingMode: "Invitation Only", ownPoll: false } }
  ];
  const invitee: Viewer = { signedIn: true, mayVote: true, touchOnly: false };
  for (const who of whos) {
    // An invitee who may vote has a how sentence; only the last sentence, the who sentence, is shown here.
    const viewer = who.poll.ownPoll === false ? invitee : mayNotVote;
    writeEntry(out, { title: who.title, lines: lines(basePoll(who.poll), viewer, "front").slice(-1) });
  }
  out.push("A logged-in viewer who may not vote (no permission, removed, or not invited) gets no who sentence.", "");

  return out.join("\n").replace(/\n+$/, "\n");
}

function main(): void {
  const text = buildVotingInstructions();
  writeFileSync(OUTPUT_FILE, text);
  const count = (text.match(/^### /gm) ?? []).length;
  console.log("Wrote " + path.relative(process.cwd(), OUTPUT_FILE) + " (" + count + " Voting Instructions)");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
