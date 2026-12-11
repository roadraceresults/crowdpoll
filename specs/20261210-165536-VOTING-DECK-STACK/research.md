# Research: Voting Deck Stack

Each entry is a decision the plan rests on, read from the code as it is on `voting-deck` after the merge of `main`
(`fdc7bb5`). Nothing in the Technical Context was left as NEEDS CLARIFICATION.

## R1. The stack is one mounted card and up to three buttons

- **Decision**: only the top card is a `PollCard` (`PollCard.mount` with `deck: true`, as today); while it leaves,
  the poll that follows is mounted under it as a second one, so it can grow into place (TWEAK02). Each under-card is a
  `<button class="deck-under">` holding one `<span class="deck-under-title">` with the poll's title as `textContent`.
  DOM order inside `.deck-stack`: the top card's holder first, then the under-cards from nearest to farthest, so tab
  order and reading order are the stack's order (FR-023).
- **Rationale**: an under-card shows one line of text; mounting a card for it would run its layout, observers and
  refresh handling three more times for nothing visible. A real `<button>` gives focus, Enter/Space and the accessible
  role without extra code; `aria-label` is `Skip to: <title>`.
- **Alternatives considered**: mounting four cards and clipping three (four times the work, and four first-vote hint
  candidates); a `<div role="button">` (re-implements what `<button>` does).

## R2. The deck's list becomes a queue

- **Decision**: `deck.pids` + `deck.position` are replaced by one array, `deck.queue`: the polls still to show, in
  order. `queue[0]` is the top card; `queue.slice(1, 4)` are the under-cards. A vote or a discard removes `queue[0]`.
  A press on an under-card removes `queue[0]` and moves the pressed poll to the front; the polls between keep their
  order behind it (FR-013). A discarded or voted poll is not put back (FR-014).
- **Rationale**: "the fourth card joins the bottom" and "no other card is discarded" both fall out of one array
  operation; nothing else has to track positions.
- **Alternatives considered**: keeping `position` and a separate "promoted" pointer (two sources of truth for what is
  on top).

## R3. Card width comes from the grid's own CSS, through a ruler

- **Decision**: the deck holds a zero-height, `aria-hidden` element with the class `card-grid` and one empty child
  (`.deck-ruler`). The grid's rule (`repeat(auto-fill, minmax(350px, 1fr))`, one column at 640 px and less) lays it
  out exactly as it lays out the hidden grid. The deck reads the child's width and the number of tracks in the ruler's
  computed `grid-template-columns`, and sets `--deck-card-width` on `.voting-deck`: the column width, less 50 px when
  there is one track (FR-006). A `ResizeObserver` on the ruler repeats this on resize and rotation.
  The arithmetic is one pure function, `deckCardWidth(columnWidth, columns)`.
- **Rationale**: the grid is hidden while the deck is open, so its cards cannot be measured, and the grid has one
  column in three different ways (the 640 px media query, and `auto-fill` under about 714 px). The ruler follows
  whatever the grid's rule is, so the two cannot drift apart (requirements report, TD1).
- **Alternatives considered**: repeating the breakpoints in the deck's CSS (drifts when the grid changes); CSS
  `round()` over a container query (needs the grid's numbers copied into a formula); measuring a grid card before
  hiding the grid (wrong after a resize).
- **Fit on a phone**: at 320 px the container is 292 px, the deck card 242 px, and three 16 px shifts make the stack
  290 px: it fits with 2 px to spare, so there is no horizontal scrolling (SC-004).

## R4. Geometry is CSS custom properties; the strip includes the header's top padding

- **Decision**: `.deck-stack` is `position:relative` with `padding-top: calc(var(--deck-under-count) * var(--deck-shift))`
  and `padding-right: calc(var(--deck-under-count) * 16px)`. Under-card *k* (1 = nearest) is absolutely placed at
  `left: calc(k * 16px)`, `top: calc((var(--deck-under-count) - k) * var(--deck-shift))`, with a lower `z-index` than
  the card above it, `width: var(--deck-card-width)` and
  `height: min(400px, calc(100% - var(--deck-under-count) * var(--deck-shift)))` (FR-007: the stack's padding box
  less its top padding is the top card's height). `--deck-under-count` is set by the deck as cards come and go.
- **`--deck-shift`**: the under-card's own top padding (the card header's) plus `1lh - 4px` in the title's font.
- **Rationale**: FR-008 first said only "one title line less 4 px"; the requirement behind it is "just enough … that the first
  line of the title is visible, with just a few pixels of the bottom of the first line covered". A card's title does
  not start at the card's top edge: the header has top padding (12 px in the phone layout). A shift of exactly one
  line less 4 px would cover the lower part of the title by the padding's height as well. Counting the padding keeps
  the result the requirement describes. FR-008 was reworded to say so (analysis finding I1).
- **Alternatives considered**: an under-card with no top padding, so the literal shift works (the title would touch
  the rounded top edge); computing positions in JavaScript (nothing here needs it).

## R5. Three timing constants, defined once, drive both the timers and the CSS

- **Decision**: `votingDeck.js` starts with `ADVANCE_MS = 3000`, `SPIN_MS = 2000`, `FLIP_MS = 1000` and
  `REDUCED_FADE_MS = 200`. On opening, the deck writes `--deck-spin-ms`, `--deck-flip-ms` and `--deck-fade-ms` on its
  root element; the keyframe rules in `voting-deck-m3.css` take their `animation-duration` from them. The end of a
  leaving animation is a `setTimeout` of the same constant, not `animationend`.
- **Rationale**: one edit changes both the wait and the animation (FR-018, SC-003). A timer ends the animation the
  same way under reduced motion, in a hidden tab and in jsdom, where `animationend` never fires.
- **Alternatives considered**: durations written in the CSS and read back with `getComputedStyle` (two places to
  read, one to write, and jsdom returns nothing); `animationend` (does not fire when the element is not rendered).

## R6. Leaving is one state with two looks

- **Decision**: `leave(kind)` sets `deck.leaving = true`, adds `is-leaving-spin` or `is-leaving-flip` to the top
  card's holder, sets `inert` on `.deck-stack`, and after the duration unmounts the card, updates the queue, renders
  the stack and clears `inert`. `kind` is `spin` when the top card's poll holds the voter's vote, `flip` otherwise
  (FR-009, FR-013, FR-015). Under `(prefers-reduced-motion: reduce)` the CSS replaces both keyframes by a fade and the
  timer uses `REDUCED_FADE_MS` (FR-025).
- **Keyframes**: spin: `rotate(0) scale(1)` to `rotate(360deg) scale(0)`, opacity 1 to 0 over the last part; flip:
  `transform-origin: left center`, `rotateY(0) scale(1)` to `rotateY(-90deg) scale(0)` with a `perspective` on the
  stack. The under-cards do not move during the animation; the stack is re-laid when it ends.
- **The vote's message**: it is outside `.deck-stack`, so `inert` does not reach it. `leave` calls
  `SharePoll.dismiss()` first, so Undo cannot remove a vote from a card that is leaving (FR-017).
- **Rationale**: `inert` makes the leaving card and the under-cards take no input and no focus in one attribute
  (FR-017). One function owns the only place where the queue changes after opening.
- **Alternatives considered**: `pointer-events:none` (does not stop the keyboard); animating the under-cards into
  place as well (not asked for; more moving parts under reduced motion).

## R7. The advance keeps today's logic, with the message's duration as a card option

- **Decision**: `arm`, `onActivity`, `onCardChange`, `onVoted`, `onVoteUndone` and `floatOpen` stay; `next()` is
  replaced by `leave('spin')`. `pollCard.js` gains one option, `voteMessageMs`, used in place of `VOTE_MESSAGE_MS`
  where the vote's and the removal's messages are shown; the deck passes `ADVANCE_MS` (FR-009, FR-010). Outside the
  deck the message keeps its 6 s.
- **What already matches the spec**: activity restarts the wait and a resting pointer does not; an open float holds
  it; `Undo` cancels it; a changed vote arrives as another `onVoted` and re-arms; a removal (`myChoiceIds` empty)
  cancels; a refused vote never reaches `onVoted` (FR-010 to FR-012).
- **Share's dialog holds the advance**: the spec counts it as "an open panel". `floatOpen()` is made true while it is
  open, and its closing restarts the wait; how (through `OPEN_FLOAT` or a test for the dialog itself) is read from the
  code during implementation. The Follow message is not a panel and holds nothing.

## R8. Passing over

- **Decision**: a press on `.deck-under` runs `passTo(pid)`: when `deck.leaving`, return; await the top card's
  `confirmLeave()` and return if declined or if the deck changed meanwhile; cancel the advance; `leave(kind)` with the
  pressed poll as the next top. `kind` is `spin` when `deck.voted`, else `flip`.
- **Rationale**: `confirmLeave()` is the rule for every way off the voting face (`CLAUDE.md`; FR-016); it resolves at
  once when nothing is selected.

## R9. The end of the deck

- **Decision**: when a card has left and the queue is empty, the deck calls `options.onLeave()`, which is
  `leaveDeck()` in `tabs.js`: the existing exit through `window.SiteBack`, restoring the grid and its scroll position
  (FR-021). `.deck-end`, `.deck-end-text`, `.deck-back` and `.deck-actions` leave the template and the stylesheet.
- **Rationale**: one exit path, already tested for history and scroll; no new message.

## R10. The top card's header

- **Decision**: in `pollCard.js`, deck mode stops forcing `showBookmark: false` (it keeps `showLive: false`), and
  `syncShare` stops excluding the deck. The deck card stays in the maximized layout (every choice), so its
  Show Poll Details button is made to behave as on a grid card: in deck mode `setMaximized` leaves the button's name,
  tooltip and icon as "Show Poll Details", and its click calls `opts.onMaximize(pid)` (the deck passes
  `options.onFullView`, which is `deckFullViewOf`). The CSS rule that hides `.maximize-btn` in `.is-deck` is removed;
  `.maximize-hint` stays hidden there, since the deck card is laid out as maximized.
- **Rationale**: FR-019 and FR-020 ask for the grid card's controls; the handlers (`onBookmark`, share) already
  arrive in `controller.grid.cardOptions()`, which the deck passes on.
- **Alternatives considered**: a deck-only button outside the card (a second control for the same action, which the
  requirements removed).

## R11. A vote cast in the full view

- **Decision**: `resume()` shows the same poll; when its detail now holds the voter's vote and it did not before the
  full view opened, the deck sets `advancing` and arms the wait, so the card leaves as after any vote (clarification
  of 2026-12-10; FR-019). A poll that already held a vote when the full view opened (after `Undo` is not the case, a
  removal empties it) cannot occur, since a voted top card is already leaving.
- **Rationale**: the deck must not stall on a voted card now that there is no Next button.

## R12. Scrolling and focus when a card comes to the top

- **Decision**: after the stack is rendered for a new top card, the deck compares the stack's top with the visible
  area under the fixed header (`--fixed-chrome-height`, as `tooltip-m3.js` reads it). When the stack's top is above
  that line or below the viewport's bottom, it scrolls the window so the stack's top sits just under the header;
  otherwise it does not scroll (FR-005). The scroll is instant under reduced motion and smooth otherwise.
  Then, when focus was inside the deck or on nothing, the top card's element (given `tabindex="-1"`) is focused with
  `preventScroll` (FR-024).
- **Rationale**: a tall card leaves the voter scrolled down; the next card's title and the strips are what they need
  next. Focus is not taken from the header or the tab bar when the voter is there.

## R13. The bar tooltip goes through the site's tooltip script

- **Finding**: the browser's own tooltip is never shown on this site. `tooltip-m3.js` moves every `title` into
  `data-tooltip` and shows a Material 3 tooltip, centred above its element after 500 ms; for `.result-row` and
  `.vote-row` it shows the text only when the row's label is cut short. While a tooltip is open the page has the class
  `m3-tooltip-open`, which already hides `.maximize-hint`.
- **Decision**:
  - `pollCard.js` sets a row's `title` from one function, `barTooltip(item)`: `Click to vote`,
    `Click to remove your vote`, `Click to select`, or today's text (label and percentage on a result row, the label on
    a ballot row) wherever the viewer may not vote (FR-026). A row whose tooltip is one of the three carries
    `data-vote-tip`.
  - `tooltip-m3.js`: a row with `data-vote-tip` skips the "only when cut short" test, and is placed at the pointer's
    horizontal position (clamped to the viewport), just above the row; that is the "by the cursor" of the
    requirements. Touch long-press does not show a `data-vote-tip` tooltip, so the wording stays "Click".
  - `pollCard-m3.css`: `.card-face:has(.result-row[data-vote-tip]:hover) .maximize-hint{ display:none }`, so the hint
    steps aside at once and not only after the tooltip's 500 ms (FR-027).
  - The row's `aria-label` is not touched (FR-028).
- **Rationale**: a native `title` cannot be used; the script would adopt it anyway. Keeping `title` as the way a card
  states its tooltip keeps `pollCard.js` independent of the tooltip script.
- **Difference from the requirements report (UA6)**: the report says "the browser shows it by the cursor". The effect
  is the same; the means is the site's tooltip.

## R14. Removing the Voting Instructions button

- **Decision**: remove `button.instruction-help-btn` from both faces of the card template, its click handler, the
  `VOTING_HELP_ICON` constant when nothing else uses it, and its CSS: the button's own rules and the space the other
  header buttons leave for it (`--help-icon-extra`, the `translate` of Edit, Share and Follow, the subtitle's
  `padding-right` steps in `pollCard-m3.css` and `phone-card-m3.css`). `openInstructionFloat`, the float, the notes
  float and the standing sentences stay (FR-029, FR-030).
- **Rationale**: the float still opens by itself on an owner's unpublished poll, and the notes float shares its
  classes and close button (requirements report, TD4).
- **To read during implementation**: every other caller of `VOTING_HELP_ICON` and of the float's "icon" lookups
  (`instructionFront.querySelector('.voting-instruction-icon')` is a different icon and stays).

## R15. Polls that stop qualifying while the deck is open

- **Decision**: `VotingDeck.refresh(pid)` keeps updating the top card from the tab's state. In addition it drops from
  `queue.slice(1)` every poll that no longer has a detail or no longer qualifies, and re-renders the under-cards when
  that changed what is shown. The top card is never dropped by a refresh: it shows its new state, as any card does.
- **Rationale**: an under-card for a deleted or closed poll would become a top card nobody can vote on.

## R16. What is not changed

- The server, the API, the database, `voteClient.js`, the vote floor, cookies and browser storage (FR-031).
- `listAfter`, `qualifies`, `wouldHold`: the deck's list and the Keep Voting rule (FR-004).
- The deck's history step, `followDeckStep`, Escape, the tab-change exit and `confirmLeave` on them (FR-022).
- The first-vote hint: `placeHint` already targets `VotingDeck.card()`, which stays "the top card".
- The maximized view and its instructions panel.

## R17. Tests

| Area | File | What it checks |
|---|---|---|
| The stack, the queue, widths | `tests/client-voting-deck.test.ts` (rewritten in place) | UI contract C1–C12 |
| Advance, spin, flip, pass over, end | same file, fake timers | C13–C27 |
| Keep Voting on the home page, history, full view and back, vote in full view | same file, second `describe` | C28–C33 |
| Reduced motion, focus, scroll | same file, `matchMedia` and `scrollTo` stubs | C34–C37 |
| Bar tooltip | `tests/client-bar-tooltip.test.ts` (new) | C38–C42 |
| The (?) button gone, float kept | `tests/client-voting-instruction-float.test.ts`, `tests/client-voting-instruction.test.ts`, `tests/voting-instructions-script.test.ts` | C43–C45 |
| Header spacing rules | `tests/client-card-foot.test.ts`, `tests/client-phone-card.test.ts` where they pin the button's space | C43 |
| Stylesheet layers | `tests/m3-assets.test.ts` | no new sheet; `voting-deck-m3.css` holds tokens only |

jsdom has no layout: the ruler's width and track count are stubbed, and `deckCardWidth` is tested as a function.

## R18. Documents that follow the code

`README.md` (the deck's description), `ARCHITECTURE.md` (the `votingDeck.js` node and paragraph), `CLAUDE_COMPLETE.md`
(the deck decision), `CLAUDE.md` (the plan pointer and the "3-second advance" line), `devScripts/VOTING-INSTRUCTIONS.md`
when the instructions script's output changes. The Streamlined Voting contract `contracts/ui.md` is left as the record
of that feature; this feature's `contracts/ui.md` says which of its items are superseded.
