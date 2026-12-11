# Quickstart: Voting Deck Stack

How to check the feature once it is implemented. Contract items are in [contracts/ui.md](contracts/ui.md); the deck's
state and constants are in [data-model.md](data-model.md).

## Prerequisites

- Node ≥ 22 and the repository's dependencies (`npm install`). No local service is needed for the tests.
- For the browser walkthrough: the development server from the local launch script (`devScripts/launch-dev.ps1`,
  made from `devScripts.example/launch-dev.ps1`), a signed-in account, and a tab with at least six open polls the
  account has not voted in. `npm run populate-test-poll` style scripts in `devScripts/` can provide them.

## Automated checks

```
npx tsc --noEmit
npx vitest run tests/client-voting-deck.test.ts
npx vitest run tests/client-bar-tooltip.test.ts
npx vitest run tests/client-voting-instruction-float.test.ts tests/client-voting-instruction.test.ts tests/voting-instructions-script.test.ts
npx vitest run tests/m3-assets.test.ts tests/color-contrast.test.ts
npm test
```

Expected: all pass. `client-voting-deck.test.ts` covers C1–C37 with fake timers; `client-bar-tooltip.test.ts` covers
C38–C42; the instruction tests cover C43–C45.

## Browser walkthrough

Use a desktop window about 1300 px wide unless a step says otherwise.

1. **Open the deck.** Vote on a poll in the grid and press Keep Voting in the vote's message.
   Expect a stack: one full card and three strips above and to its right, no Skip or Full view button (C1–C5).
2. **Width.** Compare the top card's width with a grid card's before opening the deck: equal (C8).
   Narrow the window to 600 px, then to 380 px: the top card is 50 px narrower than a grid card at that width, and
   nothing scrolls sideways (C8, C12).
3. **Vote.** Tap a choice and keep still. The message shows for 3 s, the card spins clockwise and shrinks for 2 s,
   and the first strip's poll is now the full card; a new strip has joined at the back (C13–C15, C6).
4. **Hold.** Vote, then keep moving the pointer over the card: it stays. Stop: it leaves 3 s later (C16).
5. **Undo.** Vote and press Undo: the card stays. Tap your choice twice (vote, then remove): the card stays (C17).
6. **Pass over.** With four cards, click the third strip. The top card flips left and shrinks for 1 s; the clicked
   poll is on top, and the poll whose strip was first is still there, now nearest (C21, C22).
7. **Pass over a voted card.** Vote and, within 3 s, click a strip: the card spins away at once (C23).
8. **A ballot poll.** On a poll that selects and casts, tick a choice without casting and click a strip: the discard
   question appears; "stay" keeps the card (C24).
9. **Tall card.** Reach a poll with many choices, scroll down and vote on a low choice. When the next card arrives the
   page has scrolled so the strips and the new title are in view (C37).
10. **Full view.** Press Show Poll Details on the top card, vote there, and go back: the deck shows the same poll, and
    3 s later it spins away (C31, C32). Repeat without voting: it stays.
11. **Share and Follow** are on the top card and work as on a grid card (C30).
12. **The end.** Vote or pass over until one card is left, then vote on it: after the spin the grid is back where it
    was scrolled, with the votes shown, and no message (C27). Repeat and leave the last card with Escape (C29).
13. **Keyboard.** Open the deck and use Tab: after the card's controls, each strip is reached and announced as
    "Skip to: <title>"; Enter passes over; focus is then on the new top card (C36).
14. **Reduced motion.** Turn on the system's reduce-motion setting and repeat steps 3 and 6: the card fades, with no
    spin, flip or shrink (C34).
15. **Timing constants.** In `src/public/votingDeck.js` set `SPIN_MS` to 500 and reload: the spin takes half a second
    and the next card appears as it ends. Put the value back (C35, SC-003).
16. **Tooltip.** On a grid card of a one-tap poll, rest the pointer on a bar: "Click to vote" appears by the pointer
    and the "Show Poll Details" hint is not shown; on your own choice, "Click to remove your vote"; on a ballot poll,
    "Click to select"; signed out, the label and percentage only when the label is cut short (C38–C42).
17. **No (?) button** on any card, either face, grid or deck; the maximized view shows the instructions; an
    unpublished poll of your own still opens its explanation (C43–C45).

## After implementation

`README.md`, `ARCHITECTURE.md`, `CLAUDE_COMPLETE.md` and the "3-second advance" line of `CLAUDE.md` describe the
stack.
