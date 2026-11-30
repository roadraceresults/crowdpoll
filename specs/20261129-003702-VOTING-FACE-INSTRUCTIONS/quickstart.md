# Quickstart: Voting Face and Voting Instructions

How to prove the feature works. The rules being checked are in [data-model.md](data-model.md); the selectors in
[contracts/ui.md](contracts/ui.md).

## Prerequisites

- Node ≥ 22, `npm install` done; PostgreSQL only for running the site by hand (the tests embed their own).
- A local site with polls of every kind: `devScripts/launch-dev.ps1` (from `devScripts.example/launch-dev.ps1`), then the
  populate scripts for test polls.

## Automated checks

```text
npx tsc --noEmit
npx vitest run tests/client-bar-opens-ballot.test.ts
npx vitest run tests/client-voting-instruction.test.ts
npx vitest run tests/client-discard-choices.test.ts
npx vitest run tests/color-contrast.test.ts tests/m3-assets.test.ts
npx vitest run tests/add-choice.test.ts tests/client-add-choice.test.ts
npm test
```

Expected: all pass. `client-voting-instruction` covers every row of the three instruction tables (SC-003);
`color-contrast` checks white on every palette colour's selected fill, Light and Dark (SC-004).

## By hand (wide layout, then a phone-width window or device)

1. **Bar opens the ballot** — signed in, on Home, click a bar of an open poll you have not voted in: the card turns,
   that choice is selected, Cast is enabled. No card anywhere shows "Cast Your Vote" (V1).
2. **Long ballot** — a poll with 11 or more choices: a bar click opens the poll maximized on its voting face, scrolled
   to the clicked row (V6, V7); Cast, or turning back, returns to the grid, with the card in view (V25).
3. **After a vote** — on a card showing every choice, click another bar of a poll you voted in: that choice is
   selected and Cast enabled; click your voted bar: it is selected and Cast disabled (FR-004). On a card with **More
   choices**, a bar opens the ballot at its top with nothing new selected, voted or not (FR-005).
4. **Guest** — signed out, click a bar: you land on `/login` (V4).
5. **Keyboard** — Tab to a bar, press Enter: the ballot opens (V3, V4).
6. **Instruction** — compare the paragraph on a waiting, an open-with-end, an open-without-end and a closed poll; on a
   public, a link-shared and an invitation-only poll (as voter and as creator); on single and multiple choice; voted
   and not. The "how" sentence comes first; on a multiple-choice poll the front says "Select one of …" and the voting face
   "Select one or more of …"; an open poll with no end date has no dates sentence. Long text shows "read more"; it expands in place and "read less" collapses it (V8–V11).
7. **Discard dialog** — change a selection, then try each way off: flip back, top back, phone bar back, Minimize, the
   page's back arrow, Escape, the browser's back (maximized). Each asks; Discard restores your recorded vote; Cast
   records and then leaves; Escape keeps you on the ballot (V14–V17). Reload the page with an unsaved selection: the
   browser asks (FR-021).
8. **Admin dialog** — on `/admin`, edit a poll and cancel: the "Discard changes?" dialog is as before (V18).
9. **Selected rows** — select choices with pale colours in Light and Dark: white text, deeper fill (V19).
10. **Touches** — the add-your-own placeholder wording on touch and keyboard (V20); a refused word shows "The added
    choice uses language that is not permitted." (V21); phone ballot rows measure 48px (V22); the add-your-own field's
    corners match the bars (V23).
11. **Instructions panel** — at more than 640 px, maximize a poll: the right column starts with the Voting Instructions
    panel, its title on its own line and one sentence a line, without "below"; the card has no instruction box. Turn
    to vote: the panel shows the voting face's wording. Minimize: the box is back on the card (V26).
12. **Panels under the card** — maximize a poll with notes: a panel starting in the card's bottom quarter, or below
    the card, spans both columns under it, with the panels after it. Turn a long poll to vote: the panels move back beside the taller card (V27).
