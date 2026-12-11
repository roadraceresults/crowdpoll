# UI Contract: Voting Deck Stack

What a test, or a person with the page open, can observe. Selectors and texts are exact. There is no API contract:
the feature adds and changes no route.

**Words**: an under-card's *strip* is its visible top, the `button.deck-under`; to *pass over* a poll is to press a
strip, which sends the top card away without a vote on it. The strip's accessible name says "Skip to:" by decision of
the requirements report (UA5).

**Superseded items of `specs/20261209-121846-STREAMLINE-VOTING/contracts/ui.md`**: C20 (the (?) button), C26 (Skip
and Full view), C27 (the reduced deck card), C28 (3000 ms, Next), C30 (Skip), C31 (the Full view button), C32 (the
end), C34 (slide-in). C24, C25, C29, C33 and C35 stand, as restated below.

## The stack

- **C1. The view.** `#votingDeck.voting-deck` replaces the grid under the tab bar. It holds `.deck-stack` and the
  ruler (C9). It holds no `.deck-actions`, `.deck-skip`, `.deck-full-view`, `.deck-end` or `.deck-back`.
- **C2. The list.** As Streamlined Voting C25: the tab's polls in its order, starting after the poll voted in and
  wrapping round; open, published, votable by the viewer, not voted in by them.
- **C3. Cards shown.** `.deck-stack` holds one `.deck-card` (the top card) and `min(STACK_SIZE - 1, polls waiting)`
  `button.deck-under`, in that order in the document. While the top card leaves, one `.deck-incoming` stands
  between them (C46).
- **C4. The top card.** One `.poll-card` mounted with `deck: true` on the first poll of the list, listing every
  choice; no "Show all" row. `VotingDeck.card()` is its handle.
- **C5. An under-card.** `button.deck-under[type=button]` with `data-pid`, `aria-label="Skip to: <title>"` and one
  `.deck-under-title` whose text is the poll's title. Its title is one line; overflow ends in an ellipsis. The title
  stands at the top of the button (12 px under its edge), never centred in its height. No other content.
- **C6. Promotion.** When the top card has left, the first under-card's poll is mounted as the top card and the next
  waiting poll, if any, is appended as the last under-card.
- **C7. Count.** `--deck-under-count` on `.deck-stack` equals the number of `.deck-under` elements.

## Size and position

- **C8. Width.** `--deck-card-width` on `.voting-deck` is the ruler's column width in px when the ruler has two or
  more columns, and that width less 50 px when it has one. `.deck-card` and `.deck-under` are that wide.
- **C9. The ruler.** `.deck-ruler.card-grid[aria-hidden=true]` with one empty child; it has no height and takes no
  focus. `deckCardWidth(columnWidth, columns)` returns `columnWidth - 50` for `columns === 1`, else `columnWidth`.
- **C10. Shifts.** Each `.deck-under` carries `--deck-slot` (1 the nearest) and is one `--deck-step` to the right of
  the card above it and one `--deck-shift` above it, for any number of under-cards; `--deck-step` on `.deck-stack` is
  `min(16, 48 / under-cards)` px, so the under-cards never take more room sideways than three of 16 px;
  `--deck-shift` is the under-card's top padding plus one title line less 4 px. The top card is the leftmost and
  lowest; the stack is centred in the deck.
- **C11. Under-card height.** `min(400px, height of the top card)`.
- **C12. No horizontal scrolling** at any width from 320 px.

## After a vote

- **C13. The message.** In the deck the vote's message and the removal's message are shown for `ADVANCE_MS`
  (3000 ms); outside the deck they keep 6000 ms.
- **C14. Advance.** `ADVANCE_MS` after a cast vote's answer, with nothing holding it, `.deck-card` gets
  `is-leaving-spin` and `.deck-stack` gets `inert`.
- **C15. Spin.** `SPIN_MS` (2000 ms) later the card is unmounted, the poll that was coming (C46) is the top card and `inert`
  is removed.
- **C16. Holding.** `pointermove`, `pointerdown`, `touchstart` or `keydown` on the top card restarts `ADVANCE_MS`. An
  open panel of the card holds it until the panel closes, then it restarts. A pointer or focus that only rests does
  nothing.
- **C17. Undo and removal.** `Undo`, or a tap that removes the vote, cancels the advance; the card stays.
- **C18. A changed vote** restarts `ADVANCE_MS` from its answer.
- **C19. A refused or failed vote** starts nothing.
- **C20. A vote answered after its card left** is applied to the page and does not move the deck again.

## Passing over

- **C21. Press.** A click, Enter or Space on `.deck-under` for poll *p*: the top card leaves and *p* becomes the top
  card. Polls that were between them stay, in order, as under-cards.
- **C22. Flip.** When the top card's poll holds no vote of the viewer, the card gets `is-leaving-flip` and is gone
  after `FLIP_MS` (1000 ms).
- **C23. Spin on a voted card.** When it holds the viewer's vote (the Advance time is running), the press cancels the
  wait and the card gets `is-leaving-spin` at once, gone after `SPIN_MS`.
- **C24. Uncast choices.** When the top card has unsaved choices, the press awaits `confirmLeave()`; declined, nothing
  changes.
- **C25. No return.** A poll that left, by a vote or a press, is not shown again while the deck is open.
- **C26. While leaving.** `.deck-stack` is `inert`: no click or key reaches the leaving card or an under-card. The
  vote's message is dismissed (`SharePoll.dismiss`) when the card starts leaving, so its Undo cannot be pressed then.

## The end

- **C27. Empty.** When a card has left and no poll waits, the deck calls its `onLeave`: the page shows the tab's grid
  where it was scrolled, with the votes cast in the deck on its cards. No sentence and no Back button are shown.

## Keep Voting, history, full view

- **C28. Keep Voting** is offered as today (Streamlined Voting C24), and opening the deck pushes one history step.
- **C29. Leaving.** Back, Escape, a press on the open tab and a change of tab close the deck as today (C33 there),
  asking `confirmLeave()` first for unsaved choices.
- **C30. Top-card header.** The top card shows `button.maximize-btn` named `Show Poll Details`, and `button.share-btn`
  and `button.bookmark-btn` under the rules a grid card applies to that poll and viewer. It shows no Live Results
  button.
- **C31. Full view.** A press on the top card's `maximize-btn` opens the poll's maximized view and cancels a running
  advance. Leaving that view shows the deck with the same poll on top.
- **C32. A vote in the full view.** When the poll gained the viewer's vote there, `ADVANCE_MS` starts on return and
  the card then leaves by C14–C15. Otherwise the card stays.
- **C33. No pressure.** No streak, countdown or count of polls left.

## Motion, focus, scroll

- **C34. Reduced motion.** Under `(prefers-reduced-motion: reduce)` a leaving card fades for `REDUCED_FADE_MS`
  (200 ms) and is then gone; it has no rotation, flip or scale. `ADVANCE_MS` is unchanged.
- **C35. Durations.** `--deck-spin-ms`, `--deck-flip-ms` and `--deck-fade-ms` on `.voting-deck` are the constants;
  the stylesheet's animation durations use them and state no time of their own.
- **C36. Focus.** After a promotion, when focus was inside the deck or on nothing, the top card's element has focus.
  Tab order: the top card's controls, then each `.deck-under` from nearest to farthest.
- **C37. Scroll.** When the deck opens (at once, never smoothly) and after a promotion, when the stack's top is above the area under the fixed header or below the
  viewport, the window scrolls: to the page's top when the stack is in view there, else so the stack's top is just
  under the header; otherwise `scrollTo` is not called.

## The bar tooltip (every card)

- **C38. Vote.** Where a click on a result row casts the vote and the row is not the viewer's choice, the row's
  tooltip is `Click to vote`.
- **C39. Remove.** On the viewer's own choice of such a poll: `Click to remove your vote`.
- **C40. Select.** On a ballot row the viewer may select: `Click to select`. A result row that opens the ballot also
  reads `Click to select`.
- **C41. Otherwise** the tooltip is as today: label and percentage on a result row, the label on a ballot row, shown
  only when the label is cut short.
- **C42. Showing.** A row with one of the three texts carries `data-vote-tip`; its tooltip is shown whether or not
  the label is cut short, at the pointer's horizontal position, and not on a touch long-press. While the pointer is
  over such a row, `.maximize-hint` of that card is not displayed. The row's `aria-label` is unchanged.

## The Voting Instructions button (every card)

- **C43. Gone.** No card has `button.instruction-help-btn`, on either face; Edit, Share and Follow sit where they do
  on a card without it.
- **C44. Kept.** `.voting-instruction-float` still opens by itself on an owner's unpublished poll and closes as
  today; the notes float, the standing sentences and the first-vote hint are unchanged.
- **C45. Maximized.** `.maximized-instruction` shows the full instructions as today.
- **C46. The poll taking the top.** When the top card starts to leave and a poll is to follow it, that poll's card is
  mounted in `.deck-stack > .deck-incoming`, right after `.deck-card`; `.deck-stack` gets `is-leaving`, the
  under-cards are rendered for the stack to come, and `--deck-leave-ms` on `.voting-deck` is the leaving time. The
  leaving `.deck-card` is out of the flow at the place it had (`--deck-leave-rows`, `--deck-leave-x`).
  `.deck-incoming` and each under-card that was shown before carry `--deck-from-x` and `--deck-from-rows`, the
  place they move from (`is-stepping` on the under-card); an under-card not shown before has `is-arriving`. Where
  heights can be measured, `.deck-incoming` has `is-growing` and grows from the strip's height
  (`--deck-from-height`) to its own (`--deck-to-height`). When the leaving time ends, `.deck-card` is removed and
  the same element, card still mounted, becomes `.deck-card`. `VotingDeck.card()` is the leaving card until then.
  The full view, or closing the deck, unmounts it. Under reduced motion nothing moves or grows.
