import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { OUTPUT_FILE, buildVotingInstructions, loadVotingInstructionLines } from "../devScripts/generateVotingInstructions.js";
// TWEAK42: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The instructions write "Choice" and "Choices".

describe("npm run voting-instructions", () => {
  const text = buildVotingInstructions(loadVotingInstructionLines());
  // The titles without their numbers, and the text without its Markdown emphasis.
  const unnumbered = text.replace(/^### \d+\. · /gm, "### ");
  const plain = text.replace(/\*/g, "");

  it("has the three sections", () => {
    expect(text).toMatch(/^## 1\. How To Vote$/m);
    expect(text).toMatch(/^## 2\. Dates$/m);
    expect(text).toMatch(/^## 3\. Who May Vote$/m);
  });

  it("titles each instruction with the poll state, the viewer, the face and the place", () => {
    expect(unnumbered).toContain("### OPEN · May vote, mouse · Single-Choice · Final-Vote · not voted · Front face · grid card\n\n" +
      "> **Voting Instructions:** **Select one of the 3 Choices** below. Then click \"**Cast this vote**\". This is a **Public Poll**: anybody may **vote** in or **view** this poll.");
    expect(unnumbered).toContain("### OPEN · May vote, mouse · Single-Choice · Dynamic-Vote · not voted · Front face · grid card\n\n" +
      "> **Voting Instructions:** **Click a Choice** to vote. Click your Choice again to remove your vote. This is a **Public Poll**: anybody may **vote** in or **view** this poll.");
    expect(unnumbered).toContain("### OPEN · May vote, touch only · Multiple-Choice · Final-Vote · voted for two choices · Voting face · maximized panel (beside the card)");
    expect(unnumbered).toContain("### OPEN · Logged out · any poll, vote, face and place\n\n> **Voting Instructions:** Log in to vote.");
    expect(unnumbered).toContain("### OPEN · Logged in, removed from the poll · any poll, vote, face and place\n\n" +
      "> **Voting Instructions:** You have been removed from this poll and cannot vote.\n");
  });

  it("covers every combination a viewer who may vote can meet on an open poll", () => {
    // 2 pointers × (Single: 2 votes + Multiple: 3 votes) × 2 mutabilities × 2 faces × 3 places
    const open = unnumbered.match(/^### OPEN · May vote, /gm) ?? [];
    expect(open).toHaveLength(2 * (2 + 3) * 2 * 2 * 3);
  });

  it("writes dates in English and UTC, so the file is the same on every machine", () => {
    expect(plain).toContain("Voting started Dec 1, 2026, 3:00 PM, and ends Dec 31, 2026, 3:00 PM.");
  });

  it("lists every who sentence", () => {
    for (const who of ["This is a Public Poll: anybody may vote in or view this poll.", "This is a Private Poll: only those who have been sent the link may vote in or view this poll.",
      "This is a Private Poll: only people you invite may vote in or view this poll.", "This is a Private Poll: you have been invited. Only people who have been invited may view this poll or vote."]) {
      expect(plain).toContain(who);
    }
  });

  it("numbers every instruction through the whole file (TWEAK99)", () => {
    const numbers = (text.match(/^### \d+\. · /gm) ?? []).map((title) => parseInt(title.slice(4), 10));
    expect(numbers.length).toBe((text.match(/^### /gm) ?? []).length);
    expect(numbers).toEqual(numbers.map((_, i) => i + 1));
    expect(text).toContain("### 1. · OPEN · Logged out · any poll, vote, face and place");
  });

  it("marks bold words and voted choices as the card shows them (TWEAK99)", () => {
    expect(text).toContain("> **Voting Instructions:** **You voted**: *\"Beta\"*. **Tap another Choice** to change it, or the same Choice to remove it.");
    expect(text).toContain("**tap a bar** below. Then change your selections");
    expect(text).toContain("\"**Remove this vote**\"");
  });

  it("words a poll whose bar casts the vote alike in every place, with no Cast button", () => {
    const tapPoll = unnumbered.split(/^### /m).filter((entry) => entry.startsWith("OPEN · May vote, ") && entry.includes(" · Single-Choice · Dynamic-Vote · "));
    expect(tapPoll).toHaveLength(2 * 2 * 2 * 3);
    for (const entry of tapPoll) {
      expect(entry).not.toContain("Cast this vote");
      expect(entry).toMatch(/\*\*(?:Click|Tap) a(?:nother)? Choice\*\*/);
    }
  });

  it("matches the committed VOTING-INSTRUCTIONS.md (run npm run voting-instructions after a wording change)", () => {
    expect(readFileSync(OUTPUT_FILE, "utf8")).toBe(text);
  });
});
