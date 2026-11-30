# UI Contract: Voting Face and Voting Instructions

What the pages, the test suites and other scripts may rely on. Every item is checked by a client suite
([research.md](../research.md) R16). V-numbers are stable references for tasks and tests.

## Poll card front face

- **V1** No element `.vote-btn` exists in any card, on any page.
- **V2** `.card-front .actions` holds `.live-link` and the four messages (`.poll-closed-message`,
  `.poll-editing-message`, `.poll-state-message`, `.poll-blocked-message`) and nothing else.
- **V3** When a vote can be cast (`mayOpenBallot()`), every `.results-list > .result-row` has `role="button"`,
  `tabindex="0"`, `aria-label="Vote: <label>"` and class `is-votable`; otherwise it has none of them.
  `.more-row`, `.show-all-row` and `li.add-own-item` never have them.
- **V4** A click, Enter or Space on an `.is-votable` row runs `openBallot(<its choice id>)`
  ([data-model.md](../data-model.md), *Opening*). A guest goes to `/login`.
- **V5** On a non-votable card a `.result-row` click does what it does today (phone layout: open the maximized
  results; wide: nothing).

## Opening the voting face

- **V6** `opts.onMaximize(pid, { face: 'vote', choice: <id> })` when the ballot opens maximized (`choice: null` when the
  results list leaves choices out);
  `tabs.js` passes `choice` to `card.showVoteFace(choice)`.
- **V7** `card.showVoteFace(choiceId?)`: with `choiceId`, voted or not, the row
  `.voting-list > .vote-row[data-choice-id="<id>"]` is `.is-selected`, is `document.activeElement`, and lies inside the
  visible part of its scroll area (compact) or of the window below the fixed chrome (maximized). A bar click passes no
  `choiceId` while the results list ends in `.more-row` or `.show-all-row[aria-expanded="false"]`.

## Voting Instruction

- **V8** Each face has one `.voting-instruction` block: on `.card-front` immediately after `.poll-notes`; on
  `.card-back` immediately after `.poll-title-wrap`. It is drawn as the notes' box (`--poll-notes-background`, small
  corners, on-surface text). Its `.voting-instruction-text` holds `svg.voting-instruction-icon` (the FAQ question mark),
  `strong` ("Voting Instructions:"), a space, and one inline `span.voting-instruction-line` per sentence (a voted choice's quoted label inside it is an
  `em.voting-instruction-choice`, in italics); then a
  `button.voting-instruction-more`.
- **V9** `.card-front .voting-instruction` and `.card-back .voting-instruction` are shown whenever the card is not a
  placeholder, before and after a vote; after a vote the front's "how" sentence speaks to a voter (data-model row 4a/4).
- **V10** `button.voting-instruction-more` is `hidden` unless the text overflows its clamp or the block is
  `.is-expanded`; its text is `read more...` when collapsed and `read less` when expanded; a click toggles
  `.is-expanded` and never maximizes or flips the card. While collapsed and overflowing the text carries `.is-clipped`
  (last line cut to half its width, as the notes). The button is styled as `.poll-notes-more` (both bold, weight 700), hover white on
  `--crowdpoll-green-100-percent`.
- **V11** `window.PollCard.votingInstructionLines(poll, viewer, face)` (`face` is `'front'` or `'voting'`) returns the
  non-empty sentences of the data-model tables, as strings, in the order how to vote, dates, who may vote; each face
  holds one `span.voting-instruction-line` per returned sentence and no more.
- **V12** No `.multi-help` element exists.

## Cast

- **V13** `.submit-vote-btn`, `.top-submit-btn` and `#voteBar .vote-bar-submit` are `disabled` exactly when the
  selection equals the baseline or a blocked reason applies.

## Discard dialog

- **V14** `window.DiscardDialog.ask({ headline, text, actions, escapeValue, backdropValue })` → `Promise<value>`; it renders
  `.modal-backdrop > .modal[role="alertdialog"][aria-modal="true"]` with `.modal-headline`, `.modal-text`,
  `.modal-actions > button.modal-action` in the order given; Tab cycles inside it; Escape resolves `escapeValue`;
  a backdrop click resolves `backdropValue` when given and otherwise does nothing; focus starts on
  the first action and returns to the opener. A second `ask` while one is open returns the same
  promise.
- **V15** The card's dialog: headline `Discard vote?` (one selected) / `Discard votes?`; text
  `Your new vote has not been cast yet. Do you want to cast this vote?` / `Your new votes have not been cast yet. Do
  you want to cast these votes?`; actions `Discard vote` / `Discard votes` then the Cast button's current label
  (`Cast this vote` or `Cast these votes`), the latter with class `modal-primary`. When nothing is selected (the Cast
  label is `Remove vote`): headline `Discard change?`, text `Your vote has not been removed yet. Do you want to remove
  it?`, actions `Keep my vote` (value `discard`) then `Remove vote` (`modal-primary`).
- **V16** `card.hasUnsavedChoices()` and `card.confirmLeave()` → `Promise<boolean>` (true: go on leaving).
- **V17** The dialog opens from `.back-btn`, `.top-back-btn`, `#voteBar .vote-bar-back`, the maximize button while
  maximized (Minimize), `#maximizedBack .maximized-back`, Escape on the maximized view, and the browser's back on the
  maximized view; never from a flip the site forces.
- **V18** The admin page's dialog is unchanged: `Discard changes?`, `Your edits will be lost.`, `Keep editing`,
  `Discard`.

## Selected rows

- **V19** A `.vote-row.is-selected` has a background of `--bar-fill-selected` (Light) / `--bar-fill-selected-dark`
  (Dark) and its label, radio border, dot and check use `--crowdpoll-on-selected-choice` (`#FFFFFF`).

## Wording and sizes

- **V20** The add-your-own placeholder is `You may enter your own choice, then press ↵.` on a touch-only device, else
  `You may enter your own choice, then press Enter.`
- **V21** `POST /api/polls/:pid/choices` refused for language answers `422`
  `{ "error": "The added choice uses language that is not permitted.", "code": "UNACCEPTABLE_LANGUAGE" }`.
- **V22** Phone layout: every `.vote-row.is-phone` is 48px tall; wide-layout rows are sized as today.
- **V23** `li.add-own-item` has an 8px corner radius, 10px in the phone layout.
- **V25** After a bar click on a grid card opened its ballot maximized, a successful Cast (any Cast copy) or a turn back
  (any `.back-btn` copy, once `confirmLeave()` lets it go) calls `onMinimize`, so the card is back in the grid; a card maximized by the viewer first stays maximized. A refused cast
  stays on the ballot.
- **V26** On a maximized card outside the phone layout, `.maximized-space-right > .maximized-instruction` (first after
  the extras tabs) is shown and holds `.maximized-instruction-title` (the icon and "Voting Instructions:") and one
  `.maximized-instruction-line` per sentence, split after a sentence-ending period and never inside a choice label,
  built from DOM nodes (`panelInstructionLines`), worded with `place = 'panel'` (no "below"); a flip rewrites it for
  the face shown; both card `.voting-instruction` boxes are hidden. Minimizing empties and hides it; the phone sheet
  hides it.
- **V27** Outside the phone layout, measured with every panel in `.maximized-space-right` (order: instruction, voters,
  graph, notes), the first panel with the card's part beside it (`card bottom − panel top`, within 0 and the card's
  height) ≤ 25% of the card's height, and all panels after it, are children of `.maximized-space-below` (full width, hidden while
  empty); the rest stay in the right column. A right column already wrapped under the card moves nothing. Minimizing
  leaves `.maximized-space-below` empty.
- **V30** On a grid card, `syncVotingInstruction` passes `place` `'hidden'` for the front when `resultsHideChoices()` (a
  `.more-row` is drawn); `votingHowLine` then gives FR-032's wording before a vote, and the usual wording after one.
- **V29** Maximized outside the phone layout, `.results-list` holds one `.result-row` per choice and no `.show-all-row`
  or `.more-row`, whatever the count, the shares or `{ choices: 'voted' }`.
- **V28** While maximized, `votingHowLine(…, place)` with `place` `'panel'` or `'maximized'` gives both faces the same how
  sentence (FR-030); the Cast button's removal label is `Remove this vote` for a one-choice recorded vote and
  `Remove these votes` for more (`BALLOT_WIDTH_LABELS.removal` is the longer); the discard dialog's action keeps
  `Remove vote`. A final vote already cast reads alike on both faces there too: "There are <n> choices." is given only on
  the grid's voting face.

## Pages

- **V24** `index.html` loads `discard-dialog-m3.css` right after `tabs-modal-m3.css`, and `discardDialog.js` before
  `pollCard.js`; `admin.html` loads `discardDialog.js` before `adminCard.js`.
