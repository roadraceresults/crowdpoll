# UI Contract: Streamlined Voting

"Tap" means a tap, a click, or Enter / Space on a focused bar. "Touch device" means `isTouchOnly()` is true. "Phone"
means `(max-width: 640px)`. A "tap poll" is a `Single-Choice Poll` that is a `Dynamic-Vote Poll`; every other votable
poll is a "select poll". Each item applies to grid cards, the maximized view and the deck unless it says otherwise.

## Voting

- **C1. Tap poll.** A tap on a `.result-row.is-votable` casts the vote for that row's choice. No ballot opens, the view
  and the scroll position do not change. A tap on another row changes the vote. A tap on the voter's own row removes it.
- **C1a. No Vote tab.** In the maximized view of a tap poll `.extras-tab[data-extra="vote"]` is hidden; the bars are
  the only way to vote. A select poll keeps the tab, and it opens the ballot as today.
- **C2. Select poll.** A tap on a votable row flips the same card to its ballot with that choice ticked, whether or not
  other choices are hidden. The vote is cast by Cast. The ballot opens in the maximized view only when its rows do not
  fit the card, and Cast from there returns to where the voter started.
- **C2a. Show all.** A grid card's "Show all n choices" button opens the maximized view on its results face with every
  choice listed. It opens no ballot, casts nothing and changes no selection. In the maximized view on a phone, Show all
  and Show fewer expand and collapse the list in place.
- **C3. The mark.** In the same task as the tap the row has the class `is-mine` and shows `.result-mark` (a check
  mark). Rows of choices the voter no longer holds lose both. A votable multiple-choice poll's rows show `.result-box`
  (square), ticked on the voter's choices. A single-choice poll's rows show nothing before the vote.
- **C4. Row labels.** A votable row has `role="button"`, `tabindex="0"` and `aria-label="Vote: <label>"`; the voter's
  own row on a tap poll has `aria-label="Your vote: <label>. Press to remove."`.
- **C5. Counts.** The fills and percentages move when the vote's answer arrives, also under
  `prefers-reduced-motion: reduce`.
- **C6. Refusal.** The row marks return to the choices before the tap, and the card's notice line
  (`.poll-vote-notice`) shows the reason. No snackbar is shown.
- **C7. Never pre-selected.** A card of a poll the visitor has not voted in has no `is-mine` row and no ticked box.
- **C8. Ballot marks.** `.vote-radio` is square (`vote-radio--box`) on a multiple-choice ballot and round on a
  single-choice one.
- **C9. Bar height.** On a touch device every votable front row and every ballot row is at least 44 px high.
- **C10. Not votable.** Closed polls, polls not open yet, the Search tab's cards and a guest's cards behave as today (a
  guest's tap leads to `/login`).

## The message

- **C11. Element.** `div.m3-snackbar[role="status"]` holds `span.m3-snackbar-text` and, when there are actions,
  `button.m3-snackbar-action` elements in the order given. It stays `options.duration` ms when given; otherwise 6000 ms with
  actions and 3000 ms without. With `options.anchor` (a function returning an element on the page) it also has the class
  `m3-snackbar--anchored` and inline `left`, `top` and `width` that put it 4 px under that element at its width, in page
  coordinates; with none, or when the function returns nothing, it is at the bottom of the window. `SharePoll.dismiss(root)`
  hides a message whose anchor is inside `root`.
- **C12. After a vote.** Text `You voted for "X"`; for several choices `You voted for "X", "Y" and "Z"`. Actions: `Undo`
  on a Dynamic-Vote poll; then `Keep voting` when C24 offers it. A Final-Vote poll's message has no `Undo`. Every vote message
  stays 6000 ms, with or without actions. Every vote message, and the message after `Undo`, is anchored (C11) under a
  bar of the card's front: the lowest bar shown of the choices voted for (after a removal, of the choices removed), else
  the last bar shown. A card taken off the page takes its message with it.
- **C13. After a removal.** Text `Your vote was removed.` with `Undo`.
- **C14. Undo.** Restores the choices before the tap through the same vote path. The message becomes
  `Your vote was restored.` or `Your vote was removed.`, with no action.
- **C15. One at a time.** A new message replaces the one shown, with its actions and its timer.

## Waiting votes

- **C16. Queue.** A tap during the wait between votes is marked at once (C3) and sent when the wait ends. A second tap
  on the same poll before sending replaces the first. Votes on different polls are sent in the order made.
- **C17. No refusal for waiting.** "Please wait a moment before voting again." is never shown.
- **C18. Leaving.** While a vote is waiting or in flight, `beforeunload` asks before the page is left.

## Instructions and the hint

- **C19. Standing sentences.** On a card that is not maximized, `.voting-instruction` shows only: `Log in to vote.`;
  the viewer's blocked reason; `After voting you may not change your vote.` (Final-Vote poll the viewer may still vote
  in); the owner's unpublished line. With none of them the box is hidden. There is no Read more there.
- **C20. The (?) button.** Every card has `button.instruction-help-btn` with `aria-label="Voting Instructions"`. It
  opens `.voting-instruction-float` with the poll's full instructions (how, dates, who). The float closes by its Close
  button, Escape or a press outside, as today.
- **C21. Maximized.** `.maximized-instruction` shows the full instructions as today.
- **C22. Wording.** The "how" sentence of a tap poll: `Tap a Choice to vote. Tap your Choice again to remove your vote.`
  (`Click` with a mouse); after a vote it starts `You voted: "X".` and continues `Tap another Choice to change it, or
  the same Choice to remove it.`. Select polls keep the "Select … Then tap "Cast this vote"" wording.
  A tap poll's sentence is the same in every place it is written (the float, the maximized box and its panel) and never
  mentions "Cast this vote".
- **C23. The hint.** When the session's `everVoted` is `false`, the first card of the tab shown whose bars are votable
  holds `.first-vote-hint`: `Tap a choice to vote` on a touch device, `Click a choice to vote` otherwise, with a close
  button (`aria-label="Close hint"`). No other card holds one. While a votable poll is shown maximized or in
  the deck, that card holds the hint instead, so at most one exists. It is removed at the first successful vote and when
  closed, for the life of the page. A guest never has one.

## The voting deck

- **C24. Keep voting.** Offered as an action of the vote's message (C12) after a vote cast outside the deck, and as
  `button.maximized-keep-voting` in the maximized view, only when the deck would hold at least one poll.
- **C25. The list.** The polls of the tab shown, in its order, starting after the poll voted in (or maximized) and
  wrapping round; only polls that are open, published, votable by the viewer and not yet voted in by them.
- **C26. The view.** `#votingDeck` replaces the grid under the tab bar; the header and the tab bar stay usable. It holds
  `button.deck-skip` and `button.deck-full-view` and, under them, one `.poll-card` in deck mode (TWEAK14: the buttons
  are above the card, so a long card cannot push them out of view).
- **C27. The deck card.** Title, Read Me notes button (when the poll has notes), every choice, the (?) button. No
  Share, Follow or Live Results button, no Who Voted, no line graph, no "Show all" row.
- **C28. Advance.** 3000 ms after a vote's answer the next poll replaces the card. While the result is shown
  `deck-skip` reads `Next` and advances at once.
- **C29. Holding the advance.** `pointermove`, `pointerdown`, `touchstart` or `keydown` on the deck card restarts the
  3000 ms. An open float on the card holds it until the float closes. A pointer or focus that only rests does nothing.
  `Undo` cancels it: the deck stays until the voter votes again or presses Skip.
- **C30. Skip.** Shows the next poll at once; no vote is cast; the skipped poll does not return while the deck is open.
- **C31. Full view.** Opens the poll's maximized view and cancels the advance. Leaving that view shows the deck on the
  same poll.
- **C32. End.** After the last poll: `No more polls to vote on here.` and a Back button.
- **C33. Leaving.** Opening pushes one history step. Back, Escape and the end's Back button close the deck through
  `window.SiteBack`; the grid is shown where it was, with the votes cast in the deck on its cards. An uncast selection
  asks `confirmLeave()` first.
- **C34. Motion.** The incoming card slides in only under `prefers-reduced-motion: no-preference`.
- **C35. No pressure.** The deck shows no streak, countdown or count of polls left.
