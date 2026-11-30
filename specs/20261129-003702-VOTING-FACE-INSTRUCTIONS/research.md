# Research: Voting Face and Voting Instructions

**Feature**: [spec.md](spec.md) · **Requirements report**: `requirements/20261129-003702-voting-face-instructions/requirements-report.md`

Every decision below was taken from the code as it stands on `voting2` (commit `444985d`) and from the 24 resolved
findings and 2 clarifications. No Technical Context item was left open, so no external research was needed.

## R1. Almost all client-side; one server string

- **Decision**: the feature lives in `src/public/` (`pollCard.js`, `tabs.js`, a new `discardDialog.js`, `adminCard.js`,
  `index.html`, `admin.html`, the `*-m3.css` layers, `site.css`, `m3-tokens.css`). The one server change is the
  refusal text in `src/routes/pollsApi.ts:258`, with its example in `postman/openapi.json` and its two tests.
- **Rationale**: the card's poll detail (`src/polls/versions.ts`) already carries `startAt`, `endAt`, `pollState`,
  `pollVisibility`, `pollSharingMode`, `choiceMode`, `voteMutability`, `ownPoll`, `myChoiceIds`, `canVote` and
  `voteBlockedReason`, everything the instruction needs.
- **Alternatives considered**: composing the instruction on the server — rejected: it depends on the viewer's device
  ("press"/"click") and locale (dates), and would add a field to every card payload.

## R2. One way into the ballot: `openBallot(choiceId)`

- **Decision**: the `.vote-btn` click handler (`pollCard.js:1832`) becomes a card function `openBallot(choiceId)` with
  the same checks in the same order: `requireSignIn()` (a guest goes to `/login`), `isEditing()` (show the editing
  message, stay), `viewerBlockedReason()` (show it, stay), the post-vote hold (R9), then either
  `requestMaximize({ face: 'vote', choice: choiceId })` or `showVoteFace(choiceId)`.
  The results list's click handler (`pollCard.js:1736`) calls it for a `.result-row` when a vote can be cast
  (`mayOpenBallot()`, below), on every card, compact or maximized; otherwise the bar keeps today's behaviour (on the
  phone layout it opens the maximized results; elsewhere nothing). `.show-all-row`, `.more-row` and `.add-own-item`
  keep their handlers and never open the ballot.
- **`mayOpenBallot()`**: the conditions under which `.vote-btn` was visible and enabled today: not
  `opts.showVote === false` (the Search tab), state not CLOSED / not in `NOT_VOTABLE_STATES` / not EDITING, no
  `viewerBlockedReason()`. A guest passes this test (the bar then sends them to log in, as the button did).
- **Opening maximized**: `ballotOpensMaximized()` gains the 10-row rule as an "or":
  `ballotRows() > 10 || <today's rule>`, where `ballotRows()` = `data.length + (showsAddOwnRow() ? 1 : 0)`, the count
  today's rule already uses. It still returns false once maximized.
- **The maximized path**: `tabs.js` `maximize()` already calls `card.showVoteFace()` for `how.face === 'vote'`
  (`tabs.js:429`); it passes `how.choice` through: `card.showVoteFace(how.choice)`.
- **Rationale**: one function keeps the guest, editing and blocked rules that the button enforced; the bar inherits
  them without a second copy.

## R3. A votable bar is a button

- **Decision**: when `mayOpenBallot()` holds, each `.result-row` gets `role="button"`, `tabindex="0"`,
  `aria-label="Vote: <label>"` and the class `is-votable`; Enter or Space on it calls `openBallot(id)`. When it does
  not hold, the attributes are removed (the row is plain text again). The pointer cursor moves from
  `.card-front:has(.vote-btn…) .result-row` (`pollCard-m3.css:148`) to `.result-row.is-votable`.
- **Rationale**: the removed button was the keyboard and screen-reader way into voting (FR-008, SC-006).
- **Alternatives considered**: a visually hidden "Vote" button — rejected: two controls for one action.

## R4. The clicked choice is selected, scrolled to and focused

- **Decision**: `openBallot(choiceId)` drops the choice while the results list leaves choices out (it ends in More
  choices or a collapsed Show all row, `resultsHideChoices()`). Otherwise `showVoteFace(choiceId)` selects it, voted or
  not: a single-choice poll selects just `choiceId`; a multiple-choice poll adds `choiceId` to the pending selection
  (kept by a forced flip, `pendingSelection`) or, without one, to the recorded vote. After the ballot renders, the clicked row is
  scrolled into view only when it is out of sight: the compact ballot scrolls its own `.voting-scroll-wrap`; the
  maximized one scrolls the window so the row ends below `FixedChrome.height()`. The row is given `tabindex="-1"` and
  focused with `preventScroll`. Without a choice the ballot opens at the card's top as today
  (`scrollToCardTop`).
- **Rationale**: FR-004 / FR-005, AM5 / UA7; `preventScroll` keeps the scroll exactly where the rule put it.

## R5. Cast is enabled by a change, not by a selection

- **Decision**: the **baseline** is the recorded vote, `poll.myChoiceIds` (empty before a first vote), compared as a
  set. `selectionChanged()` = the selected ids differ from the baseline. `updateSubmitState()` (`pollCard.js:1178`)
  sets `submitBtn.disabled = !selectionChanged() || Boolean(viewerBlockedReason())`; the label rule is unchanged
  ("Remove this vote", or "Remove these votes" when the recorded vote has two or more choices, for an empty selection on a held vote, else "Cast these votes" for two or more, else
  "Cast this vote"). `syncTopRow()` copies the state to `.top-submit-btn`, and `tabs.js` `syncVoteBar()` to the phone
  bar's submit button, as today.
- **Consequences**: a bar-click selection before a first vote differs from the empty baseline, so Cast opens enabled;
  a selection restored by a forced flip (`pendingSelection`) also differs, and is protected by the dialog.
- **Rationale**: one definition serves FR-017 (Cast) and FR-018 (the dialog): they can never disagree (IN5).

## R6. The Voting Instruction is composed in the card

- **Decision**: a pure function `votingInstructionLines(poll, viewer, face)` in `pollCard.js` returns the non-empty
  sentences, how to vote first, then the dates, then who may vote, for the front or the voting face
  ([data-model.md](data-model.md) gives the full table). `viewer` = `{ signedIn, mayVote, touchOnly }`:
  `signedIn` from `opts.isSignedIn()`; `mayVote` = signed in and no `viewerBlockedReason()`; `touchOnly` from the
  test `addOwnPlaceholder()` already uses, moved into a shared `isTouchOnly()`.
  Dates use `Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })` (viewer's locale and time
  zone, e.g. "Dec 3, 2026, 5:00 PM").
- **Rendering**: the paragraph is built with DOM nodes (`<strong>Voting Instruction:</strong>`, then one `<span>` per
  line, each on its own line), never `innerHTML` (CLAUDE.md's `innerHTML` rule); `textContent` is assigned only when the
  text changed, so a render does not reset an expanded box or the reader's selection.
- **The function is exposed** as `window.PollCard.votingInstructionLines` so a client test can check every combination
  (SC-003) without building cards.
- **Rationale**: the paragraph is never stored (spec Key Entities); a pure function is testable on its own.

## R7. Where the paragraph sits and how it is clamped

- **Decision**: a `.voting-instruction` block in the template on both faces: on the front, right after `.poll-notes`;
  on the back, right after `.poll-title-wrap` (under the title, before the top action row). It holds
  `.voting-instruction-text` and a `.voting-instruction-more` button whose label toggles "read more" / "read less".
- **Visibility**: always on the back face; on the front only when `myChoiceIds` is empty (FR-013). A poll in the
  placeholder (`notPublished`) state shows none.
- **Clamp**: the notes' clamp: 2 lines (`-webkit-line-clamp` / `line-clamp`) on every card, wide or phone, compact or
  maximized, set once in `pollCard-m3.css`. Whether "read more" shows is measured as
  `decideNotesMore()` measures the notes (`scrollHeight > clientHeight` with the clamp on), from the same
  `ResizeObserver`. "read more" adds `is-expanded` (no clamp) and puts "read less" at the end of the text;
  "read less" removes it. The block's state survives re-renders; a new poll detail does not collapse it.
- **Look**: the notes' typography tokens (`--crowdpoll-notes-*`), no background box, so it reads as guidance, not as
  the creator's notes; colours and sizes from tokens only (`m3-assets.test.ts`: no literal font sizes in M3 layers).
- **The bars**: the instruction takes height from the front's bar area, which the existing `ResizeObserver`
  (`pollCard.js:1232`) already handles by re-laying the bars; expanding it shows fewer bars until "read less".
- **Rationale**: IN4 (expand in place), UA4 (under the notes, own box, same clamp).

## R8. The ballot's help line goes

- **Decision**: both `p.multi-help` elements ("You may select more than one choice."), their handling in `syncTopRow()`
  and their CSS are removed; `.poll-ballot-rules` stays.
- **Rationale**: FR-016 / UA5; the instruction's third line says the same.

## R9. What replaces `.vote-btn`

- **Decision**: removed from the template, with `voteBtn` and every use: `WIDTH_SETTING_LABELS` and the front sizers in
  `setText()`, `fitLabel(voteBtn)`, the `voteBtn.hidden` lines in `updateBlockedState` / `updateEditingState` /
  `updateClosedState` / `updateStateMessage` / `updateActionButtons`, the `.vote-btn[hidden]` and `.vote-btn` grid rules
  in `site.css`, and the maximized bar delegation `voteBtn.click()`. The front action row keeps Live Results and the
  four messages.
- **The post-vote hold**: `holdVoteButton(ms)` becomes `holdBallot(ms)`, setting `ballotHeldUntil = Date.now() + ms`;
  `openBallot` returns at once while `Date.now() < ballotHeldUntil` (FR-009).
- **`mayOpenBallot()`** (R2) replaces the `voteOffered` test (`voteBtn && !voteBtn.hidden && !voteBtn.disabled`).
- **CLAUDE.md**: the decision "the front button's sizers keep today's labels" no longer applies; the SPECKIT block is
  replaced by this feature's (Phase 1, agent context).

## R10. One discard dialog for the admin page and the card

- **Decision**: `askToDiscard()` (`adminCard.js:85`) moves into a new top-level script `discardDialog.js` as
  `window.DiscardDialog.ask({ headline, text, actions: [{ label, value, primary? }], escapeValue, backdropValue? })`, returning a
  Promise of the chosen `value` (or `escapeValue` on Escape). It keeps today's markup (`.modal-backdrop`, `.modal`
  `role="alertdialog"`, `.modal-headline`, `.modal-text`, `.modal-actions`, `.modal-action`), focus trap (focus
  starts on the first action), focus return and single-instance guard. `adminCard.js` calls it with "Keep editing" / "Discard" and `escapeValue: false` and `backdropValue: false`
  (a backdrop click means "Keep editing", as today), so the admin dialog is unchanged.
- **The card's dialog**: headline "Discard vote?" / "Discard votes?", text per spec FR-019, actions
  `Discard vote(s)` (value `discard`) and the Cast label (value `cast`, primary); for a removal (nothing selected)
  "Discard change?", "Your vote has not been removed yet. Do you want to remove it?", `Keep my vote` (value
  `discard`) and `Remove vote` (value `cast`, primary); `escapeValue: 'stay'`. No
  `backdropValue`, so a click on the backdrop does nothing.
- **Pages**: `index.html` loads `discardDialog.js` (before `pollCard.js`) and `discard-dialog-m3.css` (after
  `tabs-modal-m3.css`, as `admin.html` orders them); `admin.html` loads `discardDialog.js` before `adminCard.js`.
  `m3-assets.test.ts`'s `LAYER_ORDER` for the index page gains `discard-dialog-m3.css`. The build transforms every
  top-level client file, and the new one reads none of its own names at run time.
- **Rationale**: FR-019 "the look of the Discard changes dialog"; one implementation (UA8), Principle II.

## R11. The ways off the voting face ask first

- **Decision**: the card exposes `hasUnsavedChoices()` (= flipped and `selectionChanged()`) and
  `confirmLeave()` → `Promise<boolean>`: resolves `true` at once when nothing is unsaved; otherwise opens the dialog:
  `discard` restores the baseline selection (the recorded vote, or none; clarification Q1), clears `pendingSelection`,
  resolves `true`; `cast` runs the same submit as the Cast button and resolves `true` once recorded, or `false` when
  refused (the error shows on the voting face as today); `stay` resolves `false`.
  Guarded paths, each awaiting `confirmLeave()` before acting:
  - `.back-btn` and `.top-back-btn` (the phone bar's back clicks `.back-btn`, `tabs.js:1533`);
  - the minimize button (`onMinimize`), `#maximizedBack .maximized-back`, and Escape on the maximized view
    (`tabs.js:1535-1541`), through one `tabs.js` `leaveMaximized()` that asks the maximized card, then
    `closeMaximized()`;
  - the browser's back on the maximized view: `onHistoryStep()` (`tabs.js:219`) sees the step gone while the card has
    unsaved choices; it puts the step back (`setMaximizedStep(pid)`, a `pushState` of the same address) and asks;
    `true` → `closeMaximized()` (which goes back again), `false` → stays.
- **Not guarded**: flips the site forces (render on a layout change, `setMaximized`, editing, closing, a successful
  vote) keep `pendingSelection` as today (FR-022).
- **Rationale**: FR-018, FR-020, UA9 A.

## R12. Leaving the page

- **Decision**: `pollCard.js` adds one `beforeunload` listener while any card instance `hasUnsavedChoices()`, and
  removes it when none does (checked in `updateSubmitState()`), calling `preventDefault()` for the browser's own
  prompt.
- **Rationale**: FR-021; adding it only while needed keeps the page eligible for the back/forward cache otherwise.

## R13. White text on selected rows

- **Decision**: `barColorsOf(hex)` gains `selectedFill` per scheme: the scheme's fill darkened in HSL lightness, in
  steps of 0.01, until `#FFFFFF` reaches 4.5:1 (the fill itself when it already does). The vote row sets
  `--bar-fill-selected` and `--bar-fill-selected-dark`; `pollCard-m3.css` draws a selected row with that fill and a
  new token `--crowdpoll-on-selected-choice` (`#FFFFFF` in both schemes, `m3-tokens.css`) for its label, radio border,
  dot and check mark.
- **COLOR-CONTRAST.md**: the "text on the fill" rule for a selected vote row becomes "white, on the fill darkened until
  white reaches 4.5:1"; the Required pair `--crowdpoll-on-selected-choice` / a selected fill, 4.5:1, both schemes.
  `tests/color-contrast.test.ts` checks `#FFFFFF` on `selectedFill` ≥ 4.5 for every palette colour, Light and Dark.
- **Rationale**: IN2 A, FR-023, SC-004.

## R14. Wording

- **Placeholder**: `addOwnPlaceholder()` → "You may enter your own choice, then press ↵." when `isTouchOnly()`,
  else "You may enter your own choice, then press Enter." (FR-024, AM4 A).
- **Refusal**: `pollsApi.ts:258` → "The added choice uses language that is not permitted." (code
  `UNACCEPTABLE_LANGUAGE` unchanged); `postman/openapi.json:7464`, `tests/add-choice.test.ts:267`,
  `tests/client-add-choice.test.ts:307`.

## R15. Phone ballot rows and the add-your-own corners

- **Decision**: `PHONE_VOTE_ROW_HEIGHT` 52 → 48 (`pollCard.js:252`); the phone layout's ballot capacity follows from it.
  The phone add-your-own row on the voting face is a ballot row and follows it. The wide layout is unchanged (AM8 C).
- **Corners**: `.add-own-item` takes the radius of the rows beside it: 8px (`--md-sys-shape-corner-small`, as the wide
  rows) everywhere, and 10px in the phone layout, as `.result-row.is-phone` (`phone-card-m3.css:77`).
- **Rationale**: FR-026, FR-027.

## R16. Tests

- **New suites** (jsdom, `tests/helpers/browser.ts`):
  - `client-bar-opens-ballot.test.ts`: FR-001 – FR-009 (bar → compact or maximized ballot, the 10-row rule, selection,
    scroll and focus, after a vote, guest, not votable, keyboard, hold);
  - `client-voting-instruction.test.ts`: every row of the data-model table through `votingInstructionLines`, and the
    block's placement, front visibility, clamp and read more / read less (FR-010 – FR-016);
  - `client-discard-choices.test.ts`: Cast enablement and each guarded path, the dialog's three outcomes, forced flips,
    `beforeunload` (FR-017 – FR-022).
- **Changed suites**: every suite that clicks `.vote-btn` opens the ballot through a bar instead
  (`client-home`, `client-maximized`, `client-phone-card`, `client-phone-view`, `client-remove-vote`,
  `client-tabs-026`, `client-wide-card`, `poll-card-assets`, `phone-sheets`); `color-contrast`, `m3-assets`,
  `add-choice`, `client-add-choice` (wording); the admin suites keep passing on the shared dialog.

## R17. Documentation

- `README.md` (Voting Center; "A bar opens the poll, then votes"), `COLOR-CONTRAST.md` (R13) and `postman/openapi.json`
  (R14) change with the code; `ARCHITECTURE.md` gains `discardDialog.js` in the client scripts if it lists them.
