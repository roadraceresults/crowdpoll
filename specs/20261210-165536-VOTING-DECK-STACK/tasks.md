---

description: "Task list for Voting Deck Stack"
---

# Tasks: Voting Deck Stack

**Input**: Design documents from `specs/20261210-165536-VOTING-DECK-STACK/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R18), data-model.md, contracts/ui.md (C1–C45), quickstart.md

**Tests**: Included. The constitution (Principle IV, and Principle VI's "the suite is documentation") asks for them, and
research R17 lists them. Each story's tests are written first and fail before its implementation.

**Organization**: Tasks are grouped by user story so each can be implemented and tested on its own.

**Shared files**: the deck's work is in `src/public/votingDeck.js`, `src/public/voting-deck-m3.css` and
`tests/client-voting-deck.test.ts`; the card's in `src/public/pollCard.js` and `src/public/pollCard-m3.css`. Tasks that
touch the same file are never marked [P] against each other. Find code by the names given, not by line number. New code
carries no spec, task, requirement or finding ids in comments (Principle VI).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US6)

## Path Conventions

- Client: `src/public/` (vanilla JS and CSS, no bundler); tests: `tests/` (Vitest; jsdom via
  `tests/helpers/browser.ts`). No server file changes.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Know the starting point before anything changes.

- [X] T001 Run `npx tsc --noEmit` and `npx vitest run tests/client-voting-deck.test.ts tests/client-voting-instruction-float.test.ts tests/client-voting-instruction.test.ts tests/voting-instructions-script.test.ts tests/m3-assets.test.ts` and note any failure that exists before this feature, so it is not mistaken for a regression (no file is changed)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The deck's new skeleton: template, queue and constants. Every deck story (US1–US4) builds on it. US5 and
US6 do not depend on it.

**⚠️ CRITICAL**: No deck story work can begin until this phase is complete.

- [X] T002 In `src/public/index.html`, change `<template id="votingDeckTemplate">`: remove `.deck-actions` (with `.deck-skip`, `.deck-full-view`) and `.deck-end` (with `.deck-end-text`, `.deck-back`); `section#votingDeck.voting-deck` now holds `<div class="deck-stack"><div class="deck-card"></div></div>` and, after it, `<div class="deck-ruler card-grid" aria-hidden="true"><div></div></div>` (contracts C1, C9)
- [X] T003 In `src/public/votingDeck.js`, put the constants at the top of the IIFE (`ADVANCE_MS = 3000`, `SPIN_MS = 2000`, `FLIP_MS = 1000`, `REDUCED_FADE_MS = 200`, `STACK_SIZE = 4`), replacing the single `ADVANCE_MS`; replace `deck.pids` and `deck.position` by `deck.queue` (the result of `listAfter`), with the top card always `deck.queue[0]`; add the state fields `leaving`, `leaveTimer`, `sizer`, `votedBeforeFullView` of data-model.md; remove `syncSkip`, `next`, the `.deck-skip`, `.deck-full-view` and `.deck-back` listeners and every `part()` lookup of a removed element; on `open`, write `--deck-spin-ms`, `--deck-flip-ms` and `--deck-fade-ms` (the constants with `ms`) on `deck.el` (research R2, R5; contract C35). `show()` mounts `queue[0]` into `.deck-card` exactly as today; the public API (`wouldHold`, `open`, `close`, `hide`, `resume`, `refresh`, `isOpen`, `isShown`, `card`) keeps its names
- [X] T004 [P] In `src/public/voting-deck-m3.css`, remove the rules for `.deck-actions`, `.deck-skip`, `.deck-full-view`, `.deck-back`, `.deck-end`, `.deck-end-text`, the `voting-deck-in` keyframes and the slide-in rule, and the literal `max-width:417px`; keep every `.maximized-keep-voting` rule working by giving it the declarations it shared with the removed selectors; `.voting-deck .deck-ruler` gets `height:0; overflow:hidden; visibility:hidden; width:100%` (contracts C1, C9)
- [X] T005 In `tests/client-voting-deck.test.ts`, remove the tests of what no longer exists ("moves on at once from Skip and from Next", "ends with its one sentence and a Back button", the `describe`s "the deck's parts that are hidden" and "the deck's Skip and Full view", and the Skip half of "stays on the poll after Undo"), keep "moves the first-vote hint to the deck's card while the deck is open, and back when it closes without a vote" (the hint belongs on the top card only), changed only where it used a removed button; and add the shared helpers the later tasks use: opening the deck on *n* qualifying polls, reading the under-cards' poll ids, stubbing the ruler's column width and track count, stubbing `matchMedia('(prefers-reduced-motion: reduce)')`, and spying on `window.scrollTo`

**Checkpoint**: the deck opens on one card with no buttons; the remaining deck tests that assert Skip, Full view or the end are gone, and the others are rewritten story by story below.

---

## Phase 3: User Story 1 - Vote through a stack of polls (Priority: P1) 🎯 MVP

**Goal**: A stack of up to four cards; a vote shows its message for the Advance time, the card spins away, the next
card is on top, a waiting poll joins the bottom, and the last vote returns to the tab.

**Independent Test**: On a tab with at least five votable polls, vote, press Keep Voting, and vote on each top card in
turn without touching anything else (quickstart steps 1, 3, 4, 5, 12).

### Tests for User Story 1

> Write these first; they must fail before the implementation tasks.

- [X] T006 [US1] In `tests/client-voting-deck.test.ts`, write the stack tests: with six qualifying polls the deck holds one `.deck-card` with a mounted card on the first poll of the list and three `button.deck-under` in list order, each with `data-pid`, `aria-label="Skip to: <title>"` and a `.deck-under-title` whose text is the title; `--deck-under-count` is `3`; with two polls there is one under-card, with one poll none; the top card lists every choice and has no "Show all" row; no `.deck-actions`, `.deck-skip`, `.deck-full-view`, `.deck-end` or `.deck-back` exists (contracts C1–C5, C7; replaces "takes the grid's place with one card" and "shows an ordinary card with every choice…")
- [X] T007 [US1] In `tests/client-voting-deck.test.ts`, write the advance tests with fake timers: the vote's message is asked for with a duration of 3000 ms in the deck; 3000 ms after a cast vote's answer `.deck-card` has `is-leaving-spin` and `.deck-stack` has `inert`, and not at 2999 ms; 2000 ms later the first under-card's poll is the mounted top card, the fifth poll is the last under-card and `inert` is gone; activity on the card restarts the 3000 ms and a resting pointer does not; an open float holds it; Undo and a removing tap cancel it; a changed vote restarts it; a refused vote starts nothing; a vote answered after its card left is applied without moving the deck; when the card starts leaving, by the Advance time or by an early press on a strip, `SharePoll.dismiss` has been called, so the message and its Undo are gone; `--deck-spin-ms`, `--deck-flip-ms` and `--deck-fade-ms` on `#votingDeck` are `2000ms`, `1000ms` and `200ms`, and the text of `src/public/voting-deck-m3.css` gives every `animation` its duration as one of those three properties, with no time literal; after the last poll's spin the deck's `onLeave` is called once and no end sentence exists (contracts C6, C13–C20, C26, C27, C35; rewrites "moves on 3000 ms after a vote", "starts the wait over on activity", "waits while the Voting Instructions are open" using the notes or add-own float, "stays on the poll after Undo", "does not move on when a tap removes the vote", "applies a vote whose answer comes after the deck has moved on")
- [X] T008 [US1] In `tests/client-voting-deck.test.ts`, write the refresh test: when the tab's state drops or closes a poll that is an under-card, `VotingDeck.refresh()` removes its button and the next waiting poll takes the freed place; the top card is not replaced by a refresh (research R15)

- [X] T043 [US1] In `tests/client-voting-deck.test.ts`, write the stylesheet test: the text of `src/public/voting-deck-m3.css` gives `.deck-under` a height of `min(400px, calc(100% - var(--deck-under-count) * var(--deck-shift)))`, places the first, second and third under-card at `left` 16px, 32px and 48px, defines `--deck-shift` with `1lh - 4px`, and gives `.deck-card` and `.deck-under` the width `var(--deck-card-width` (contracts C10, C11); the layout itself is checked by hand in T025 and T042

### Implementation for User Story 1

- [X] T009 [US1] In `src/public/votingDeck.js`, add `renderStack()`: after the top card is mounted, rebuild the `button.deck-under` elements after `.deck-card` for `deck.queue.slice(1, STACK_SIZE)`, each `type="button"`, `data-pid`, `aria-label` set with `setAttribute('aria-label', 'Skip to: ' + title)` and a `span.deck-under-title` set with `textContent` (title from `detailOf(controller, pid).title`), and set `--deck-under-count` on `.deck-stack`; call it from `show()` (research R1; contracts C3, C5, C7)
- [X] T010 [P] [US1] In `src/public/pollCard.js`, add the card option `voteMessageMs`: where the vote's message and the "Your vote was removed." / "Your vote was restored." messages pass `duration: VOTE_MESSAGE_MS` to `SharePoll.snackbar`, pass `opts.voteMessageMs || VOTE_MESSAGE_MS` (research R7; contract C13)
- [X] T011 [US1] In `src/public/votingDeck.js`, add `leave(kind, nextPid)`: return when `deck.leaving`; set `deck.leaving = true`, cancel the advance, dismiss the vote's message with `window.SharePoll.dismiss()` when `SharePoll` is present, add `is-leaving-spin` or `is-leaving-flip` to `.deck-card`, set `inert` on `.deck-stack`, and start `deck.leaveTimer` for `SPIN_MS` or `FLIP_MS` (`REDUCED_FADE_MS` when `matchMedia('(prefers-reduced-motion: reduce)').matches`); when it fires: `dropCard()`, remove the class, `deck.queue.shift()`, move `nextPid` to the front when given, clear `inert` and `deck.leaving`, then `show()` when the queue is not empty, else call `deck.options.onLeave()`; make the advance timer's callback call `leave('spin')` in place of the removed `next()`; pass `voteMessageMs: ADVANCE_MS` in the top card's `PollCard.mount` options; clear `leaveTimer` in `close()` and `hide()` (research R6, R9; contracts C6, C14, C15, C26, C27)
- [X] T012 [US1] In `src/public/votingDeck.js`, extend `refresh(pid)`: besides updating the top card, when called without a `pid` or for a poll in `deck.queue.slice(1)`, drop from `deck.queue.slice(1)` every poll with no detail or that no longer `qualifies`, and call `renderStack()` when the shown under-cards changed; never drop `queue[0]`; do nothing while `deck.leaving` except update the queue (research R15)
- [X] T013 [US1] In `src/public/voting-deck-m3.css`, lay out the stack: `.voting-deck` centres `.deck-stack`; `.deck-stack` is `position:relative`, `padding-top: calc(var(--deck-under-count, 0) * var(--deck-shift))`, `padding-right: calc(var(--deck-under-count, 0) * 16px)`; `.deck-card` has `position:relative`, `z-index:4` and `width: var(--deck-card-width, 100%)`; `.deck-under` is absolutely placed by `:nth-of-type` (first: `left:16px`, `top: calc((var(--deck-under-count) - 1) * var(--deck-shift))`, `z-index:3`; second: `32px`, `count - 2`, `z-index:2`; third: `48px`, `count - 3`, `z-index:1`), `width: var(--deck-card-width, 100%)`, `height: min(400px, calc(100% - var(--deck-under-count) * var(--deck-shift)))`, with the poll card's header background, border, corner shape and top padding taken from the same tokens the card's `.poll-title-wrap` uses, `text-align:left`, `cursor:pointer`, and a `:focus-visible` outline as the deck's former buttons had; `.deck-under-title` uses the card title's typescale tokens (no literal font size), `display:block`, `white-space:nowrap`, `overflow:hidden`, `text-overflow:ellipsis`; `--deck-shift` is defined on `.deck-stack` as the under-card's top padding plus `1lh - 4px` in the title's font (research R4; contracts C10, C11)
- [X] T014 [US1] In `src/public/voting-deck-m3.css`, add the spin: `@keyframes deck-spin` from `rotate(0) scale(1)` to `rotate(360deg) scale(0)` with opacity falling to 0 at the end, and `.deck-card.is-leaving-spin{ animation: deck-spin var(--deck-spin-ms) ease-in both; }`, both inside `@media (prefers-reduced-motion: no-preference)`; state no duration literal (research R5, R6; contracts C14, C35)
- [X] T015 [US1] In `src/public/tabs.js`, check `leaveDeck()` when called by the deck with no card mounted (`VotingDeck.card()` is `null` after the last card left): it must reach `finishDeck` or `SiteBack.leave()` without awaiting a card; change only what that needs, and remove any use of a removed deck element (research R9; contract C27)

**Checkpoint**: US1 works on its own: `npx vitest run tests/client-voting-deck.test.ts` passes for T006–T008 and T043.

---

## Phase 4: User Story 2 - Pass over a poll by choosing another (Priority: P2)

**Goal**: A press on an under-card's strip discards the top card (flip, or spin when it holds a vote) and brings the
pressed card to the top; no other card is discarded.

**Independent Test**: Open the deck with four cards, press the third strip, check the top card, the remaining cards and
that the passed-over poll does not return (quickstart steps 6, 7, 8).

### Tests for User Story 2

- [X] T016 [US2] In `tests/client-voting-deck.test.ts`, write the pass-over tests with fake timers: with polls A, B, C, D shown, a click on C's button gives `.deck-card` the class `is-leaving-flip`; 1000 ms later C is the mounted top card and the under-cards are B, D and the next waiting poll, in that order; A is never shown again; Enter and Space on the button do the same; a click during the Advance time of a voted card gives `is-leaving-spin` at once and the next card after 2000 ms, with the vote still applied to the page; with unsaved choices on a ballot the click awaits the discard question, and declining leaves the stack unchanged; a click while a card is leaving does nothing (contracts C21–C26)

### Implementation for User Story 2

- [X] T017 [US2] In `src/public/votingDeck.js`, add `passTo(pid)` and one delegated `click` listener on `.deck-stack` for `button.deck-under` (a `<button>` already turns Enter and Space into `click`): return when `deck.leaving` or the pid is not in `deck.queue.slice(1)`; `await deck.card.confirmLeave()` and return when declined or when the deck closed, hid or changed its top card meanwhile; then `leave(deck.voted ? 'spin' : 'flip', pid)` (research R8; contracts C21–C26)
- [X] T018 [US2] In `src/public/voting-deck-m3.css`, add the flip: `.deck-stack{ perspective: 1200px; }`, `@keyframes deck-flip` from `rotateY(0) scale(1)` to `rotateY(-90deg) scale(0)` with opacity falling to 0, `.deck-card.is-leaving-flip{ transform-origin:left center; animation: deck-flip var(--deck-flip-ms) ease-in both; }`, inside `@media (prefers-reduced-motion: no-preference)` (research R6; contract C22)

**Checkpoint**: US1 and US2 pass together.

---

## Phase 5: User Story 3 - A deck sized to the page, with the poll's own controls (Priority: P3)

**Goal**: Deck cards take the grid's card width (50 px less in one column); the top card has Show Poll Details, Share
and Follow; a vote cast in the full view sends the card away on return.

**Independent Test**: Compare the top card's width with a grid card's at a phone, a two-column and a three-column
width; use Show Poll Details from the top card and return (quickstart steps 2, 10, 11).

### Tests for User Story 3

- [X] T019 [US3] In `tests/client-voting-deck.test.ts`, write the size tests: `deckCardWidth(417, 3)` is `417`, `deckCardWidth(493, 2)` is `493`, `deckCardWidth(612, 1)` is `562`; with the ruler stubbed to one 352 px column the deck sets `--deck-card-width: 302px` on `#votingDeck`, and with three 417 px columns `417px`; a ruler resize updates it; the ruler is `aria-hidden`, has the class `card-grid` and one empty child (contracts C8, C9)
- [X] T020 [US3] In `tests/client-voting-deck.test.ts`, write the header and full-view tests: the top card shows `button.maximize-btn` named `Show Poll Details`, and `button.share-btn` and `button.bookmark-btn` whenever a grid card of that poll would, and no Live Results button; a press on `maximize-btn` calls the deck's `onFullView` with the poll and cancels a running advance; on the home page the full view opens and leaving it shows the deck on the same poll; when the poll was voted in the full view, 3000 ms after the return `.deck-card` has `is-leaving-spin`; when it was not, the card stays; while the Share dialog opened from the top card is open the advance is held, and it starts over when the dialog closes (contracts C16, C30–C32; rewrites "hands Full view its poll…" and "opens Full view on the deck's poll and comes back…")

### Implementation for User Story 3

- [X] T021 [US3] In `src/public/votingDeck.js`, add the pure function `deckCardWidth(columnWidth, columns)` (`columns === 1 ? columnWidth - 50 : columnWidth`) and `syncWidth()`, which reads the ruler child's `getBoundingClientRect().width` and the number of tracks in `getComputedStyle(ruler).gridTemplateColumns` and sets `--deck-card-width` in px on `deck.el`; call it on `open` and `resume`, and from a `ResizeObserver` on the ruler kept in `deck.sizer` (skipped when `ResizeObserver` is not defined) and disconnected in `close()`; expose `deckCardWidth` on `window.VotingDeck` for the test (research R3; contracts C8, C9)
- [X] T022 [US3] In `src/public/pollCard.js`, let the deck's card show its header controls: stop forcing `showBookmark: false` in deck mode (keep `showLive: false`); drop `!opts.deck` from `syncShare`; in deck mode keep the maximize button as "Show Poll Details" (name, `title`, maximize icon) although the card is laid out as maximized, and make its click call `opts.onMaximize(opts.pid)` without the `isMaximized` early return of `requestMaximize`; update the comment above the deck option to say what the deck card now omits (research R10; contract C30)
- [X] T023 [US3] In `src/public/pollCard-m3.css`, remove the rule that hides `.maximize-btn` in `.card-viewport.is-deck` and its comment, keeping `.maximize-hint` hidden there; check that the header's icon positions for a deck card are those of a grid card with the same buttons (research R10; contract C30)
- [X] T024 [US3] In `src/public/votingDeck.js`, pass `onMaximize: (pid) => deck.options.onFullView && deck.options.onFullView(pid)` to the top card in place of the empty `onMaximize`; in `hide()` record `deck.votedBeforeFullView = deck.voted`; in `resume()`, after `show()`, when the top card's poll now holds a vote and `votedBeforeFullView` was false, set `deck.advancing = true` and `arm()`; move `resume()`'s focus from the removed `.deck-full-view` to the top card's element; make `floatOpen()` true while the Share dialog opened from the top card is open, and make its closing restart the wait as a closing float does (read how the dialog is shown: extend `OPEN_FLOAT` when it is inside the card's element, otherwise test for the dialog itself); the Follow message is not a panel and holds nothing (research R7, R10, R11; contracts C16, C31, C32)
- [X] T025 [US3] In `src/public/voting-deck-m3.css`, check at 320 px, 640 px, 700 px and 1280 px (browser or computed values) that `.deck-card` and `.deck-under` are `--deck-card-width` wide and the stack does not overflow its container; fix the stack's centring or `max-width` if it does (contracts C8, C12)

**Checkpoint**: US1–US3 pass together.

---

## Phase 6: User Story 4 - Use the deck without a mouse, and without motion (Priority: P4)

**Goal**: Keyboard and screen-reader access to the under-cards, focus and scroll on promotion, and a fade in place of
the spin and flip under reduced motion.

**Independent Test**: With the keyboard only, tab to an under-card, press Enter, and see where focus lands; with
reduced motion requested, vote and pass over (quickstart steps 9, 13, 14).

### Tests for User Story 4

- [X] T026 [US4] In `tests/client-voting-deck.test.ts`, write the access tests: in document order the top card's holder comes before every `.deck-under`, and the under-cards follow the queue's order; after a promotion with focus inside the deck, `document.activeElement` is the top card's element, and with focus on an element outside the deck it is left there; with `matchMedia` reporting reduced motion, a vote's card is gone 200 ms after the Advance time and a passed-over card 200 ms after the press, and the Advance time is still 3000 ms; after a promotion `window.scrollTo` is called when the stack's top (stubbed `getBoundingClientRect`) is above the fixed header's height or below the viewport, and not called otherwise (contracts C34, C36, C37)

### Implementation for User Story 4

- [X] T027 [US4] In `src/public/votingDeck.js`, in `leave`'s completion: note before the change whether `document.activeElement` is inside `deck.el` or is `document.body`; after `show()`, call `revealStack()`, which reads `.deck-stack`'s `getBoundingClientRect().top` and the `--fixed-chrome-height` of `document.documentElement`, and when the top is above that height or below `window.innerHeight` calls `window.scrollTo({ top: window.scrollY + top - chrome - 8, behavior: reduced ? 'auto' : 'smooth' })`; then, when focus was inside or on nothing, give the top card's element `tabindex="-1"` and `focus({ preventScroll: true })` (research R12; contracts C36, C37)
- [X] T028 [US4] In `src/public/voting-deck-m3.css`, add under `@media (prefers-reduced-motion: reduce)`: `@keyframes deck-fade` from opacity 1 to 0 and `.deck-card:is(.is-leaving-spin, .is-leaving-flip){ animation: deck-fade var(--deck-fade-ms) linear both; }`, with no transform; a comment may cite WCAG 2.3.3 Animation from Interactions by URL only (research R6; contract C34)

**Checkpoint**: US1–US4 pass together; the whole of `tests/client-voting-deck.test.ts` passes.

---

## Phase 7: User Story 5 - A tooltip that says what a click on a bar does (Priority: P5)

**Goal**: On every card whose bars take a vote, the bar's tooltip reads "Click to vote", "Click to remove your vote" or
"Click to select", shown by the pointer, and the "Show Poll Details" hint steps aside.

**Independent Test**: Rest the pointer on a bar of a grid card, a deck card and a maximized card in the four situations
of the spec (quickstart step 16). Independent of the deck stories.

### Tests for User Story 5

- [X] T029 [P] [US5] Create `tests/client-bar-tooltip.test.ts` (jsdom, loading `pollCard.js` and `tooltip-m3.js` through `tests/helpers/browser.ts`): on a one-tap poll the viewer may vote in, a result row that is not their choice has the tooltip text `Click to vote` and `data-vote-tip`, and their own choice `Click to remove your vote`; on a select-and-cast poll a result row and a ballot row have `Click to select`; for a signed-out viewer, a closed poll and a viewer who may not vote, the row's tooltip is label and percentage (label on a ballot row) and it has no `data-vote-tip`; the texts follow a vote, a removal and a refresh; the row's `aria-label` is the same with and without the tooltip; `tooltip-m3.js` shows a `data-vote-tip` row's tooltip when the label is not cut short and does not show a plain row's; it does not show a `data-vote-tip` tooltip on a touch long-press; the stylesheet `pollCard-m3.css` contains a rule that sets `display:none` on `.maximize-hint` for `.card-face:has(.result-row[data-vote-tip]:hover)` (contracts C38–C42)

### Implementation for User Story 5

- [X] T030 [US5] In `src/public/pollCard.js`, add `barTooltip(item, kind)` returning `Click to vote`, `Click to remove your vote`, `Click to select` or the row's present text, decided from `mayOpenBallot()` (or the ballot row's own "may select" condition), `voteGesture(poll)` and whether the item is one of the viewer's recorded choices; use it at the three places that set `row.title` (the result-row update, the result-row creation, the ballot-row creation), and set or remove `row.dataset.voteTip` with it; make sure the rows are updated when the viewer's vote or right to vote changes (research R13; contracts C38–C41)
- [X] T031 [P] [US5] In `src/public/tooltip-m3.js`, treat a row with `data-vote-tip`: `textFor` returns its text without the "label cut short" test; `place()` centres the tooltip on the last pointer `clientX` (kept from the hover's pointer events, clamped to the viewport as today) when the anchor has `data-vote-tip` and the tooltip was opened by a pointer, and as today when opened by the keyboard; the long-press path does not show a `data-vote-tip` tooltip (research R13; contract C42)
- [X] T032 [P] [US5] In `src/public/pollCard-m3.css`, inside the existing `@media (hover:hover)` block, add `.card-flip:not(.maximized-card-flip) .card-face:has(.result-row[data-vote-tip]:hover) .maximize-hint{ display:none; }` (research R13; contract C42)

**Checkpoint**: `npx vitest run tests/client-bar-tooltip.test.ts` passes.

---

## Phase 8: User Story 6 - A card header without the Voting Instructions icon (Priority: P6)

**Goal**: No `(?)` button on any card; everything else about instructions stays.

**Independent Test**: Look at both faces of a grid card and the deck's top card; open a maximized view; view an
unpublished poll as its owner (quickstart step 17). Independent of the deck stories.

### Tests for User Story 6

- [X] T033 [P] [US6] In `tests/client-voting-instruction-float.test.ts`, `tests/client-voting-instruction.test.ts` and `tests/voting-instructions-script.test.ts`, replace the tests that open the float with the (?) button by: no card face has `.instruction-help-btn`; the float still opens by itself on an owner's unpublished poll and closes by its Close button, Escape and a press outside; the notes float opens and closes as before; the maximized view shows `.maximized-instruction` in full; the standing sentences are unchanged (contracts C43–C45). Remove the (?) button assertions from `tests/client-voting-deck.test.ts` if any remain

### Implementation for User Story 6

- [X] T034 [US6] In `src/public/pollCard.js`, remove `button.instruction-help-btn` from both faces of the card template, the `querySelectorAll('.instruction-help-btn')` click handler, and `VOTING_HELP_ICON` when no other code uses it (search first); keep `openInstructionFloat`, `closeInstructionFloat`, the unpublished poll's self-opening, the notes float and `instructionCloseButton`; update the focusable-controls selector list near the end of the file if it names the button (research R14; contracts C43, C44)
- [X] T035 [US6] In `src/public/pollCard-m3.css`, remove the `.instruction-help-btn` rules, the `--help-box-height`, `--help-icon-height`, `--help-icon-width` and `--help-icon-extra` properties, the `translate` that moves Edit, Share and Follow inward for the button, and the `+ var(--help-icon-extra)` and fixed steps in the subtitle's `padding-right` that reserved the button's place, so the header's buttons sit as on a card that never had it; rewrite the comment that describes the button (research R14; contract C43)
- [X] T036 [P] [US6] In `src/public/phone-card-m3.css`, remove the `var(--help-icon-extra)` terms and the reserved steps for the button from the subtitle's `padding-right` rules, so they match the buttons actually shown (research R14; contract C43)
- [X] T037 [US6] Run `npx vitest run tests/client-card-foot.test.ts tests/client-phone-card.test.ts tests/client-maximized.test.ts tests/voting-instructions-script.test.ts` and update any assertion that pinned the button or its reserved space; when the instructions script's output changed, regenerate `devScripts/VOTING-INSTRUCTIONS.md` with its script

**Checkpoint**: all six stories pass their own tests.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Documents, the whole suite, and the walkthrough.

- [X] T038 [P] Update `README.md`: the voting deck is a stack of up to four cards, a vote spins the card away, a press on a strip passes a poll over, the deck returns to the tab when it is empty; no (?) button on cards; the bar tooltip
- [X] T039 [P] Update `ARCHITECTURE.md`: the `votingDeck.js` node's label and the "The voting deck" paragraph (queue, one mounted card, under-card buttons, the three constants, the ruler, `leave`), and `tooltip-m3.js`'s vote tooltip
- [X] T040 [P] Update `CLAUDE_COMPLETE.md` (the deck decision: no Skip, Full view or end message; Share, Follow and Show Poll Details on the deck card; the constants) and the "Decisions that are easy to get wrong" lines of `CLAUDE.md` if implementation changed any of them
- [X] T041 Run `npx tsc --noEmit` and `npm test`; every suite passes, including `tests/m3-assets.test.ts` (no literal font size in `voting-deck-m3.css`) and `tests/color-contrast.test.ts`
- [X] T044 In `src/public/votingDeck.js` and `src/public/voting-deck-m3.css`, mount the poll taking the top in `.deck-incoming` when the top card starts to leave, grow it from its strip and step the under-cards in the leaving time (contract C46), with tests in `tests/client-voting-deck.test.ts` (TWEAK02; tests written, not yet run)
- [X] T042 Walk through `specs/20261210-165536-VOTING-DECK-STACK/quickstart.md` steps 1–17 in a browser at 1300 px, 600 px and 380 px, in light and dark schemes, and fix what differs from the contract

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none.
- **Foundational (Phase 2)**: after Setup. Blocks US1–US4.
- **US1 (Phase 3)**: after Foundational.
- **US2 (Phase 4)**: after US1 (`leave` and `renderStack`).
- **US3 (Phase 5)**: after US1; independent of US2.
- **US4 (Phase 6)**: after US1 and US2 (it changes `leave`'s completion and covers both animations).
- **US5 (Phase 7)**: its test and one of its three implementation tasks (T029, T031) are independent of every other phase and may start after Setup; T030 edits `pollCard.js` and waits for T022, and T032 edits `pollCard-m3.css` and waits for T023.
- **US6 (Phase 8)**: independent of the deck phases; shares `pollCard.js` and `pollCard-m3.css` with US3 and US5, so it is done after them, not beside them.
- **Polish (Phase 9)**: after all stories.

### Within Each User Story

- Tests first, failing; then implementation; then the story's checkpoint.
- In `votingDeck.js`: T003 → T009 → T011 → T012 → T017 → T021 → T024 → T027.
- In `voting-deck-m3.css`: T004 → T013 → T014 → T018 → T025 → T028.
- In `pollCard.js`: T010 → T022 → T030 → T034. In `pollCard-m3.css`: T023 → T032 → T035.
- In `tests/client-voting-deck.test.ts`: T005 → T006 → T007 → T008 → T043 → T016 → T019 → T020 → T026.

### Parallel Opportunities

- T004 beside T003 and T005 (three different files).
- T010 (`pollCard.js`) and T013 (`voting-deck-m3.css`) beside T009 (`votingDeck.js`).
- T029 and T031 of US5 beside US1–US4 by a second developer; T030 after T022, T032 after T023; T030, T031 and T032 beside each other (three files).
- T033 and T036 beside T034.
- T038, T039 and T040 together.

## Parallel Example: User Story 5

```text
T029 tests/client-bar-tooltip.test.ts          (first, failing)
then together (T030 only once T022 is done, T032 only once T023 is done):
T030 src/public/pollCard.js      barTooltip
T031 src/public/tooltip-m3.js    data-vote-tip
T032 src/public/pollCard-m3.css  hint hidden over a vote row
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 and Phase 2.
2. Phase 3 (US1): the stack, the spin, the end.
3. **Stop and validate**: quickstart steps 1, 3, 4, 5, 12. At this point a poll can be passed only by leaving the
   deck, so US2 should follow before the feature is shown to testers.

### Incremental Delivery

1. US1 → the stack deals cards.
2. US2 → polls can be passed over; the deck is usable end to end.
3. US3 → sizes follow the grid; the top card has its controls.
4. US4 → keyboard, focus, scroll, reduced motion.
5. US5 and US6 → the two minor requirements, in either order.
6. Polish.

## Notes

- 43 tasks: Setup 1, Foundational 4, US1 11 (T043 is numbered last and sits with US1's tests), US2 3, US3 7, US4 3, US5 4, US6 5, Polish 5.
- No task adds a file under `src/`; one test file is new (`tests/client-bar-tooltip.test.ts`).
- Commit after each story's checkpoint.
