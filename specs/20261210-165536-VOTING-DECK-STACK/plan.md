# Implementation Plan: Voting Deck Stack

**Branch**: `voting-deck` | **Date**: 2026-12-10 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/20261210-165536-VOTING-DECK-STACK/spec.md`

## Summary

The voting deck shows one poll card under Skip and Full view buttons and moves on 3 s after a vote. Nothing shows
that more polls are waiting, and passing a poll over is a button apart from the cards.

After this feature:

- **The deck is a stack of up to four cards.** The top card is an ordinary poll card with every choice; up to three
  under-cards peek out above and to its right, each a button showing the first line of its poll's title.
- **A vote deals the next card.** The vote's message shows for the Advance time (3 s); the card then spins clockwise
  and shrinks for the Spin duration (2 s), and the card under it becomes the top card.
- **A press on an under-card passes the top card over.** It flips left and shrinks for the Flip duration (1 s), or
  spins if it already holds the voter's vote; the pressed card comes to the top and the cards between stay.
- **The deck ends by returning to the tab**, with no end message.
- **Deck cards follow the grid's card width**, 50 px less when the grid has one column.
- **The top card has Show Poll Details, Share and Follow.**
- **Every card**: a bar's tooltip says what a click does, and the Voting Instructions (?) button is gone.

The approach keeps `votingDeck.js` as the sequencer of ordinary cards. Its position counter becomes a queue (R2);
only the top card is mounted, the under-cards are buttons (R1); a ruler with the grid's own class gives the card
width (R3); three constants drive both the timers and the CSS durations (R5); one `leave(kind)` function owns the
animations and the queue change (R6). `pollCard.js` gains one option (`voteMessageMs`), one function (`barTooltip`),
lets deck mode show Share, Follow and Show Poll Details, and loses the (?) button (R7, R10, R13, R14).
`tooltip-m3.js` learns to show a vote tooltip by the pointer (R13). No server code changes.

## Technical Context

**Language/Version**: browser JavaScript (ES2022, no framework, no bundler) and CSS; TypeScript (Node ≥ 22, ESM)
for the tests only.

**Primary Dependencies**: none new. The existing `votingDeck.js`, `pollCard.js`, `tabs.js`, `tooltip-m3.js`,
`sharePoll.js` (snackbar), `deltaClient.js`, `backArrow.js` (`window.SiteBack`) and the M3 token sheets.

**Storage**: none. No table, column, cookie or browser storage key (see [data-model.md](data-model.md)).

**Testing**: Vitest with jsdom for client scripts (`tests/helpers/browser.ts`), fake timers for the Advance time and
the leaving animations, stubs for layout (`ResizeObserver`, the ruler's width, `matchMedia`, `scrollTo`).

**Target Platform**: current mobile and desktop browsers. `inert`, `:has()`, `lh` units and `ResizeObserver` are in
all of them.

**Project Type**: web application (Express server and static client). The feature is client-only.

**Performance Goals**:
- One mounted `PollCard` in the deck, as today; an under-card is one button.
- No request is added: under-cards take their titles from the tab's state already in the page.
- Timers exist only while a vote's Advance time runs or a card is leaving; one `ResizeObserver` while the deck is
  open.

**Constraints**:
- A way off the voting face awaits the card's `confirmLeave()`: the under-card press does (FR-016).
- The deck's exit stays `leaveDeck` through `window.SiteBack`; no new history step.
- M3 layers hold tokens only, no literal font sizes; `voting-deck-m3.css` is already in `LAYER_ORDER`.
- Colours keep every Required pair and Frozen colour of `devScripts/COLOR-CONTRAST.md`: the under-cards reuse the
  card header's tokens; the tooltip reuses the M3 tooltip's.
- A client script must not depend on its own internal names or source text at run time (the build transforms it).
- Titles reach the DOM as `textContent` and `aria-label` only.
- No tracking comments (spec, task, finding ids) in code.

**Scale/Scope**:
- 0 new source files; 1 new test file (`tests/client-bar-tooltip.test.ts`).
- 4 changed scripts (`votingDeck.js`, `pollCard.js`, `tabs.js`, `tooltip-m3.js`), 1 page (`index.html`), 3
  stylesheets (`voting-deck-m3.css`, `pollCard-m3.css`, `phone-card-m3.css`).
- About 6 changed test files (R17); 4 documents (R18).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|---|---|---|
| I. Think Before Coding | ✅ | 14 requirements findings and 3 clarifications resolved. Each design choice is recorded with its alternatives (R1–R18). The 11 analysis findings are resolved in the spec, the contract and the tasks. Two points are to be read during implementation: how `floatOpen()` comes to see Share's dialog (R7), and the other users of `VOTING_HELP_ICON` (R14). |
| II. Simplicity First | ✅ | Under-cards are buttons, not cards (R1). The queue is one array (R2). Geometry is CSS; the only measured value is the card width (R3, R4). The exit is the existing one (R9). No setting is added: the timings are constants, as asked. |
| III. Surgical Changes | ✅ | The deck's list, the Keep Voting rule, the history step, the vote path and the server are untouched (R16). `VOTE_MESSAGE_MS` keeps its value outside the deck. The instructions float and the notes float stay (R14). |
| IV. Goal-Driven Execution | ✅ | Each contract item (C1–C45) maps to a test file (R17) and a quickstart step; SC-001 to SC-009 are covered by them. |
| V. Code Quality | ✅ | Single-purpose functions (`deckCardWidth`, `leave`, `passTo`, `renderStack`, `barTooltip`). One place changes the queue. A declined `confirmLeave` leaves everything as it was. No logging is added. |
| VI. Self-Documenting Code | ✅ | New code carries no spec, requirement, task or finding ids. A comment may cite an external document only (the M3 tooltip guideline already cited, WCAG 2.3.3 for the reduced-motion rule). |
| Security & privacy | ✅ | No new cookie, storage or request. Poll titles are set with `textContent` and `setAttribute`; nothing new is assigned to `innerHTML`. |
| Performance | ✅ | See Performance Goals: one card, no request, short-lived timers. |
| Documentation deliverables | ✅ | `README.md` and `ARCHITECTURE.md` are updated after implementation, in the last phase of `tasks.md`. |

Post-design re-check: still passes. No violation to justify.

## Project Structure

### Documentation (this feature)

```text
specs/20261210-165536-VOTING-DECK-STACK/
├── plan.md              # This file
├── research.md          # R1–R18
├── data-model.md        # the deck's page state, constants, CSS properties
├── quickstart.md        # automated checks and a 17-step walkthrough
├── contracts/
│   └── ui.md            # C1–C45
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
src/public/
├── votingDeck.js        # constants; queue; renderStack (top card + under-card buttons); ruler and deckCardWidth;
│                        #   leave(kind) with spin, flip, reduced-motion fade; passTo; end through onLeave;
│                        #   resume after a vote in the full view; scroll and focus on promotion; refresh prunes
├── index.html           # #votingDeckTemplate: .deck-stack (.deck-card) and .deck-ruler; no .deck-actions, .deck-end
├── voting-deck-m3.css   # stack geometry, under-card look, keyframes, reduced-motion rule; the old buttons' and
│                        #   end message's rules removed (.maximized-keep-voting keeps its own)
├── pollCard.js          # option voteMessageMs; barTooltip and data-vote-tip; deck mode shows Share, Follow and
│                        #   Show Poll Details; the (?) button, its handler and icon removed
├── pollCard-m3.css      # the (?) button's rules and reserved space removed; the hint hidden over a vote row;
│                        #   the rule hiding .maximize-btn in the deck removed
├── phone-card-m3.css    # the (?) button's reserved space removed
├── tooltip-m3.js        # a data-vote-tip row: always shown, placed at the pointer, not on long-press
└── tabs.js              # onLeave when the deck empties (no change expected beyond what the deck's API needs)

tests/
├── client-voting-deck.test.ts               # rewritten in place: C1–C37
├── client-bar-tooltip.test.ts               # NEW: C38–C42
├── client-voting-instruction-float.test.ts  # C43, C44
├── client-voting-instruction.test.ts        # C43–C45
├── voting-instructions-script.test.ts       # C43
├── client-card-foot.test.ts, client-phone-card.test.ts   # header spacing, where they pin the button's space
└── m3-assets.test.ts                        # unchanged list; still passes

README.md, ARCHITECTURE.md, CLAUDE_COMPLETE.md, CLAUDE.md
```

**Structure Decision**: the existing single web application. Client files sit flat under `src/public/`, tests flat
under `tests/`. No file is added to `src/`.

## Complexity Tracking

No constitution violations to justify.
