---

description: "Task list for Streamlined Voting"
---

# Tasks: Streamlined Voting

**Input**: Design documents from `specs/20261209-121846-STREAMLINE-VOTING/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R16), data-model.md, contracts/ui.md (C1–C35), contracts/api.md,
quickstart.md

**Tests**: Included. The constitution (Principle IV, and Principle VI's "the suite is documentation") asks for them, and
research R16 lists them. Each story's tests are written first and fail before its implementation.

**Organization**: Tasks are grouped by user story so each can be implemented and tested on its own.

**One large file**: most client work is in `src/public/pollCard.js`. Tasks that touch it are never marked [P] against
each other. Line numbers in research.md are from commit `11274d8`; find the code by the names given. New code carries no
spec, task or requirement ids in comments (Principle VI).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)

## Path Conventions

- Client: `src/public/` (vanilla JS and CSS, no bundler); server: `src/`; tests: `tests/` (Vitest; jsdom via
  `tests/helpers/browser.ts`; embedded PostgreSQL via `tests/helpers/setup.ts`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Put the two new client files on the home page, so later phases only fill them in.

- [X] T001 Create `src/public/votingDeck.js` (an IIFE that sets `window.VotingDeck = {}`) and an empty `src/public/voting-deck-m3.css` (no comment, or one header comment that only links to the [Material 3 cards guideline](https://m3.material.io/components/cards/guidelines))
- [X] T002 In `src/public/index.html`, link `/voting-deck-m3.css` after `/snackbar-m3.css` and before the footer and phone sheets, and add `<script src="/votingDeck.js" defer></script>` after `/pollCard.js` and before `/tabs.js`
- [X] T003 [P] Add `"voting-deck-m3.css"` to `LAYER_ORDER` (after `snackbar-m3.css`) and to the home page's entry of `PAGES` in `tests/m3-assets.test.ts`
- [X] T004 [P] Add `votingDeck.js` to the default script list of `openPage` in `tests/helpers/browser.ts`, after `pollCard.js` and before `tabs.js`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The vote queue and the snackbar's actions, which every story's voting uses (R6, R7).

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

### Tests for the foundation ⚠️ write first, they must fail

- [X] T005 [P] Write `tests/client-vote-queue.test.ts` for contract C16–C17 with fake timers and a stubbed `fetch`: `VoteClient.enqueue(pid, ids)` sends at once when `canVote()`; a second vote waits until `nextAllowedAt` (from the first response's `nextRefreshMs`) and is then sent without being refused; two entries for the same `pid` while waiting send only the later one and the earlier promise resolves `{ ok: false, replaced: true }`; entries for different `pid`s are sent in the order made, one in flight at a time; `VoteClient.pending()` counts waiting plus in-flight; a 429 keeps the existing single retry of `submit`
- [X] T006 [P] Write `tests/client-vote-snackbar.test.ts` for contract C11 and C15: `SharePoll.snackbar("x")` shows `.m3-snackbar-text` with the text for 3000 ms and no button, as before; `SharePoll.snackbar("x", { actions: [{ label: "Undo", onPress }] })` adds one `button.m3-snackbar-action` per action in order, stays 6000 ms, calls `onPress` on click and hides; a second call replaces text, actions and timer; the bar keeps `role="status"`

### Implementation of the foundation

- [X] T007 In `src/public/voteClient.js`, add the queue of data-model.md (entries `{ pid, choiceIds, resolve }`, first in first out, at most one per `pid`, one request in flight, each send waiting for `nextAllowedAt` and then calling the existing `submit`), and export `enqueue` and `pending` on `window.VoteClient` beside the existing members
- [X] T008 [P] In `src/public/sharePoll.js`, make `snackbar(message, options)` build `span.m3-snackbar-text` and, for `options.actions`, `button.m3-snackbar-action` elements (`type="button"`, `textContent` only); use `options.duration`, else 6000 ms with actions and 3000 ms without; clear the previous actions and timer on every call
- [X] T009 [P] In `src/public/snackbar-m3.css`, style `.m3-snackbar-action` as an M3 text button on the inverse surface (existing tokens only: `--md-sys-color-inverse-primary`, the label-large type scale), give it a 48 px minimum target, a gap from the text, and `pointer-events: auto` on the bar while `.is-shown`

**Checkpoint**: T005 and T006 pass; every existing suite still passes (`npm test`)

---

## Phase 3: User Story 1 - Vote with one tap (Priority: P1) 🎯 MVP

**Goal**: On a single-choice poll whose vote may be changed, a tap on a bar casts, changes or removes the vote in place,
with a message and Undo.

**Independent Test**: quickstart step 1; `npx vitest run tests/client-tap-vote.test.ts`

### Tests for User Story 1 ⚠️ write first, they must fail

- [X] T010 [P] [US1] Write `tests/client-tap-vote.test.ts` for contract C1, C3–C7 and C10, mounting a card with `PollCard.mount` on a `Single-Choice Poll` + `Dynamic-Vote Poll` detail and a stubbed vote response: a click on a `.result-row.is-votable` posts `{ choiceIds: [id] }`, leaves `cardFlip` without `is-flipped`, and does not call `onMaximize`; the row has `is-mine` and a `.result-mark` synchronously after the click, before the response; after the response `onVoted` was called with the outcome; a click on another row posts that id; a click on the voter's own row posts `[]`; the same with Enter and Space on a focused row; a row of a card with hidden choices (a "Show all" foot button present) votes for its own choice; a refused vote (status 409 with `error`) restores the earlier `is-mine` rows, writes the error into `.poll-vote-notice` and shows no snackbar; a poll with empty `myChoiceIds` renders no `is-mine` row; `aria-label` is `Vote: <label>` and, on the own row, `Your vote: <label>. Press to remove.`; a guest's click sets `location.href` to `/login` and posts nothing; a `CLOSED` poll's and a `showVote: false` card's rows post nothing; the foot's "Show all" button calls `onMaximize` without `face: 'vote'`, posts nothing and leaves the selection unchanged (FR-008); while a tap's vote is waiting or in flight a `beforeunload` event is prevented, and it is not once the vote has settled (C18)
- [X] T011 [P] [US1] Extend `tests/client-vote-snackbar.test.ts` for contract C12–C14: after a tap vote the snackbar text is `You voted for "<label>"` with an `Undo` action; after a removal `Your vote was removed.` with `Undo`; pressing Undo after a first vote posts `[]` and shows `Your vote was removed.` without action; pressing Undo after changing A to B posts `[A]` and shows `Your vote was restored.` without action
- [X] T012 [P] [US1] Update `tests/client-remove-vote.test.ts` so that removal on a single-choice Dynamic-Vote poll is the tap on the own bar (C1), keeping its multiple-choice cases (untick everything, "Remove this vote") as they are

### Implementation for User Story 1

- [X] T013 [US1] In `src/public/pollCard.js`, add `voteGesture(poll)` returning `'tap'` when `poll.choiceMode === 'Single-Choice Poll'` and `poll.voteMutability === 'Dynamic-Vote Poll'`, else `'select'` (R1)
- [X] T014 [US1] In `renderPollResults` of `src/public/pollCard.js`, give rows of the voter's choices the class `is-mine` and a `.result-mark` check-mark element (inline SVG, `currentColor`, `aria-hidden="true"`), and remove both from rows no longer chosen on a re-render that reuses rows (R3, C3); pass the own choice ids into the function from its callers
- [X] T015 [US1] In `syncVotableBars` of `src/public/pollCard.js`, set the own row's `aria-label` to `Your vote: <label>. Press to remove.` on a `'tap'` poll, and `Vote: <label>` otherwise (C4)
- [X] T016 [US1] In `src/public/pollCard.js`, add `castTap(choiceId)` per R2: run the sign-in, editing and blocked checks that `openBallot` runs; remember `recordedChoiceIds()`; compute the new choices (`[]` when `choiceId` is the only recorded choice, else `[choiceId]`); set `poll.myChoiceIds` and call `render()`; await `VoteClient.enqueue(opts.pid, ids)`; on `ok` call `opts.onVoted(opts.pid, outcome)`, `showVoteNotice` with the queued notice when `outcome.status === 'queued'`, and the vote message of T018; on `replaced` do nothing; otherwise restore the remembered choices, `render()` and `showVoteNotice(result.error)`
- [X] T017 [US1] In the `resultsList` click and keydown handlers of `src/public/pollCard.js`, call `castTap(row.dataset.choiceId)` when `mayOpenBallot()` and `voteGesture(poll) === 'tap'`, and keep `openBallot` for `'select'` polls and `requestMaximize` for non-votable phone cards
- [X] T018 [US1] In `src/public/pollCard.js`, add `announceVote(before, after)` that calls `SharePoll.snackbar` with `You voted for …` (labels joined as `votedForParts` joins them) or `Your vote was removed.`, always with `duration: 6000`, with an `Undo` action on a `Dynamic-Vote Poll` followed by the actions `opts.voteMessageActions(opts.pid)` returns (an array of `{ label, onPress }`, absent or empty when the option is not given); Undo sets the choices back to `before`, renders, enqueues `before`, and on success calls `opts.onVoted` and shows `Your vote was restored.` or `Your vote was removed.` without action, and calls `opts.onVoteUndone(opts.pid)` when given (R6, R8)
- [X] T019 [US1] In `hasUnsavedChoices` and `syncLeavePrompt` of `src/public/pollCard.js`, also report a vote of this card that is waiting or in flight, so `beforeunload` asks (C18); call `syncLeavePrompt()` when a tap is queued and when it settles
- [X] T020 [P] [US1] In `src/public/pollCard-m3.css`, style `.result-row.is-mine` and `.result-mark` (a check mark at the row's end, sized from the label's type scale, `currentColor`), and confirm against `devScripts/COLOR-CONTRAST.md` that no Required pair or Frozen colour changes; if a reduced-motion rule switches off the width transition of `.result-fill`, narrow it so the fill's width still moves (R14, C5)
- [X] T021 [US1] In `tokenBarLayout`, `phoneBarLayout` and `phoneVoteLayout` of `src/public/pollCard.js`, return a bar height of at least 44 when `isTouchOnly()` and the card's bars are votable; set `PHONE_GRID_VOTE_ROW_HEIGHT` and `PHONE_VOTE_ROW_HEIGHT` to 44 (R10, C9), citing [WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) in a comment
- [X] T022 [P] [US1] Update `tests/client-phone-card.test.ts` and `tests/client-wide-card.test.ts` for the 44 px rows on a touch-only device (stub `matchMedia` for `(pointer: coarse)`), keeping the existing heights for a fine pointer
- [X] T061 [P] [US1] Add to `tests/client-maximized.test.ts`: in the maximized view of a `Single-Choice Poll` + `Dynamic-Vote Poll` the tab `.extras-tab[data-extra="vote"]` is hidden and a bar click posts the vote without `is-flipped`; on a multiple-choice and on a Final-Vote poll the tab is shown and opens the ballot as before (FR-001a)
- [X] T062 [US1] Expose the card's gesture on its handle in `src/public/pollCard.js` (a getter `gesture` returning `voteGesture(poll)`), and in `src/public/tabs.js` hide `.extras-tab[data-extra="vote"]` of the maximized view while the maximized card's `gesture` is `'tap'`, re-evaluated when the card's poll is re-applied
- [X] T063 [P] [US1] Add to `tests/polls-vote.test.ts`: on a Dynamic-Vote poll, a vote for A followed by a removal (`choiceIds: []`) and by a vote for A again leaves three `vote_history` rows for that voter and a line-graph tally that agrees with them, once the consumer has written the batch (FR-016)
- [X] T064 [P] [US1] Add to `tests/client-tap-vote.test.ts` a check that reads `src/public/pollCard-m3.css` and its phone sheet: no rule inside `@media (prefers-reduced-motion: reduce)` removes the width transition of `.result-fill` (FR-012)

**Checkpoint**: T010–T012 and T022 pass; quickstart steps 1, 3, 4, 5 and 9 work on tap polls

---

## Phase 4: User Story 2 - Select and cast in place (Priority: P2)

**Goal**: A multiple-choice or final-vote poll always opens its ballot on the tapped choice, on the same card, casts
through the queue, and tells the voter what they voted.

**Independent Test**: quickstart step 2; `npx vitest run tests/client-discard-choices.test.ts tests/client-maximized.test.ts`

### Tests for User Story 2 ⚠️ write first, they must fail

- [X] T023 [P] [US2] Add to `tests/client-tap-vote.test.ts` a `describe` for contract C2 and C8: on a `Multiple-Choice Poll` and on a `Single-Choice Poll` + `Final-Vote Poll`, a click on a front row adds `is-flipped`, posts nothing, and the ballot's `.vote-row` of that choice has `is-selected`, also when the front hides choices; `.vote-radio` has `vote-radio--box` on the multiple-choice ballot and not on the single-choice one; clicking Cast posts the selection, removes `is-flipped`, and the snackbar reads `You voted for "A" and "B"` with `Undo` (multiple-choice, Dynamic) or without it (Final-Vote); Cast pressed right after another card's vote (inside `nextAllowedAt`) is sent later and shows no "Please wait" text (C17)
- [X] T024 [P] [US2] Update `tests/client-discard-choices.test.ts` so the ballot of a select poll is reached by the always-selecting bar, and add a case that a tap poll's bar never raises `DiscardDialog.ask`
- [X] T025 [P] [US2] Update `tests/client-maximized.test.ts`: a ballot whose rows do not fit still calls `onMaximize` with `face: 'vote'` and the tapped choice, and Cast returns to the grid (C2)

### Implementation for User Story 2

- [X] T026 [US2] In `openBallot` of `src/public/pollCard.js`, pass `barChoiceId` through unconditionally (remove the `resultsHideChoices()` test there, and the function itself if nothing else calls it) and remove the `ballotHeldUntil` early return together with `holdBallot`, its variable and its call in `castSelection` (R4)
- [X] T027 [US2] In `castSelection` of `src/public/pollCard.js`, replace the `canVote()` refusal and the direct `VoteClient.submit` with `VoteClient.enqueue`, keep its `POLL_EDITING` and error branches, and call `announceVote(before, ids)` on success, where `before` is `recordedChoiceIds()` read before sending (R7, C12)
- [X] T028 [US2] In `renderVotingOptions` of `src/public/pollCard.js`, add the class `vote-radio--box` to each `.vote-radio` of a multiple-choice poll; on the front of a votable multiple-choice poll draw `.result-box` in each row, ticked on the voter's choices, in `renderPollResults` (R3, R5)
- [X] T029 [P] [US2] In `src/public/pollCard-m3.css` (and `src/public/phone-card-m3.css` where the phone sizes the mark), style `.vote-radio--box` and `.result-box` as squares with the existing corner token, ticked state by a check mark and not by colour alone (C3, C8)

**Checkpoint**: T023–T025 pass; quickstart step 2 works

---

## Phase 5: User Story 3 - Instructions when asked for, and one hint for a newcomer (Priority: P3)

**Goal**: Grid cards show only the sentences that change what the visitor can do; (?) opens the full instructions; an
account that never voted sees one hint.

**Independent Test**: quickstart steps 6 and 7; `npx vitest run tests/client-voting-instruction.test.ts tests/client-first-vote-hint.test.ts tests/ever-voted.test.ts`

### Tests for User Story 3 ⚠️ write first, they must fail

- [X] T030 [P] [US3] Update `tests/client-voting-instruction.test.ts` for contract C19, C21 and C22: on a card that is not maximized, `.voting-instruction` is hidden for a voter who may vote in an open Dynamic-Vote poll; it shows exactly `Log in to vote.` for a guest, the blocked reason for a blocked voter, `After voting you may not change your vote.` on a Final-Vote poll the viewer has not voted in, and the unpublished line for the owner; no `.voting-instruction-more` is shown there; the maximized panel still lists how, dates and who; `PollCard.votingInstructionLines` returns the new tap-poll wording of C22 (Tap / Click by viewer) and no longer returns the "a bar below. Then select" wording; for a tap poll the `panel` and `maximized` places return the same tap wording and never contain `Cast this vote`
- [X] T031 [P] [US3] Update `tests/client-voting-instruction-float.test.ts` for contract C20: `button.instruction-help-btn` with `aria-label="Voting Instructions"` exists on every card, opens `.voting-instruction-float` holding the full sentences, and the float closes by its Close button, Escape and an outside press
- [X] T032 [P] [US3] Update `tests/voting-instructions-script.test.ts` for the reworded lines and the removed `hidden` place
- [X] T033 [P] [US3] Write `tests/ever-voted.test.ts` for contracts/api.md with `startTestContext`: `GET /api/me` answers `everVoted: false` for a new account, `true` after a vote has been written by the consumer, still `true` after that vote is removed on a Dynamic-Vote poll; a guest's body is `null`; the migration created an index named `votes_email`
- [X] T034 [P] [US3] Write `tests/client-first-vote-hint.test.ts` for contract C23: with `/api/me` answering `everVoted: false`, exactly one `.first-vote-hint` exists, in the first card of the tab shown whose rows are votable, reading `Click a choice to vote` (and `Tap a choice to vote` with a coarse-pointer `matchMedia` stub); its close button (`aria-label="Close hint"`) removes it and it does not return when the grid re-renders; a successful vote removes it; with `everVoted: true`, or for a guest, none exists; when no card is votable none exists; a votable poll shown maximized (as after following a poll link) carries the hint while the grid is hidden; at most one `.first-vote-hint` exists at any time

### Implementation for User Story 3

- [X] T035 [US3] In `src/public/pollCard.js`, add `standingInstructionSentences(poll, viewer)` returning, in this order and only when they apply: the unpublished line (existing `unpublishedSentence`), `Log in to vote.`, the viewer's `blockedReason`, and `After voting you may not change your vote.` for a Final-Vote poll the viewer may vote in and has not (R11, C19)
- [X] T036 [US3] In `syncVotingInstruction` of `src/public/pollCard.js`, write `standingInstructionSentences` into the front and ballot boxes when the card is not maximized, hide a box with no sentence, and never show Read more there; leave the maximized panel and `fillInstructionFloat` on the full `votingInstructionSentences`
- [X] T037 [US3] In `POLL_CARD_TEMPLATE` of `src/public/pollCard.js`, add `button.instruction-help-btn` (the existing (?) icon, `type="button"`, `aria-label="Voting Instructions"`) among the card's head actions on both faces, and wire its click to `openInstructionFloat()`; remove the Read more wiring that only the grid boxes used if nothing else calls it
- [X] T038 [US3] Reword `votingHowLine` in `src/public/pollCard.js` for `'tap'` polls per C22, in every place it writes for (the grid box, the float, and the `panel` and `maximized` places, which must no longer mention "Cast this vote" for a tap poll) (not voted: `Tap a Choice to vote. Tap your Choice again to remove your vote.`; voted: `You voted: "X". Tap another Choice to change it, or the same Choice to remove it.`; `Click` for a non-touch viewer), remove the `'hidden'` place and its callers' argument, and keep the select-poll sentences
- [X] T039 [US3] Run `npm run voting-instructions` and commit the regenerated `devScripts/VOTING-INSTRUCTIONS.md`
- [X] T040 [P] [US3] In `src/public/pollCard-m3.css`, style `.instruction-help-btn` as the card's other icon buttons (48 px target) and `.first-vote-hint` (a tonal row above the bars: text, then a close icon button), with existing tokens only
- [X] T041 [P] [US3] Add `src/db/migrations/024-votes-email-index.ts` (`up`: `create index "votes_email" on "votes" ("email")`; `down`: drop it) and register it in `src/db/migrations/index.ts`
- [X] T042 [US3] In the `GET /api/me` handler of `src/routes/api.ts`, add `everVoted` to the signed-in body: one Kysely `EXISTS` on `votes` by the email value `castVote` records votes under (read it from `src/votes/votePath.ts`); put the query in a single-purpose function beside the vote path's other queries
- [X] T043 [P] [US3] Add `everVoted` (boolean, required, described as in contracts/api.md) to the `Profile` schema of `postman/openapi.json`, and add it to the expected body in `tests/profile.test.ts`
- [X] T044 [US3] In `src/public/pollCard.js`, add the handle method `setHint(shown)` that draws or removes `.first-vote-hint` above the front's bars (text by `isTouchOnly()`, close button calling `opts.onHintClosed`), and export it on the handle
- [X] T045 [US3] In `src/public/tabs.js`, after a grid renders and after `applyVote`, place the hint: when `Session.getSession()?.everVoted === false` and neither `hintClosed` nor `votedThisPage` is set, call `setHint(true)` on the maximized card when one is shown and its `mayVote()` is true, otherwise on the first mounted card of the tab shown, in its order, whose `mayVote()` is true, and `setHint(false)` on every other; re-place it on maximize and restore; set `votedThisPage` in `applyVote`, and `hintClosed` from the card's `onHintClosed`

**Checkpoint**: T030–T034 pass; `tests/cookie-use-list.test.ts` passes with `privacy.html` untouched; quickstart steps 6 and 7 work

---

## Phase 6: User Story 4 - Vote on one poll after another in a voting deck (Priority: P4)

**Goal**: "Keep voting" opens a deck of the tab's remaining polls, one lean card at a time, advancing 3 seconds after
each vote.

**Independent Test**: quickstart step 8; `npx vitest run tests/client-voting-deck.test.ts`

### Tests for User Story 4 ⚠️ write first, they must fail

- [X] T046 [P] [US4] Write `tests/client-voting-deck.test.ts` for contract C24–C35 with fake timers, on a tab of five polls (two already voted, one closed): after a vote on a grid card the snackbar has a `Keep voting` action, and has none when no other poll qualifies; `button.maximized-keep-voting` is shown or hidden by the same rule; pressing Keep voting shows `#votingDeck` with one `.poll-card`, hides the grid, and pushes a history step; the list starts after the voted poll, wraps round, and leaves out voted, closed, unpublished and blocked polls; the deck card has every choice, an `.instruction-help-btn`, and no share, bookmark or live button and no "Show all"; a vote advances after 3000 ms and not before; `pointermove` on the card at 2000 ms postpones the advance to 5000 ms, while no event (a resting pointer) does not; an open `.voting-instruction-float` holds it until closed; Undo cancels it; `deck-skip` reads `Skip` before a vote and `Next` after it, and both advance at once without posting; a skipped poll is not shown again; `deck-full-view` calls the grid's maximize for that poll, cancels the advance, and restoring shows the deck on the same poll; after the last poll the deck reads `No more polls to vote on here.` with a Back button; `popstate` closes the deck and shows the grid with the votes applied; an uncast selection on a select poll asks `DiscardDialog.ask` before closing; the deck renders no text matching a count of polls left; for an account with `everVoted: false` the deck's card carries the `.first-vote-hint` while the deck is open, no grid card carries one then, and after the deck closes without a vote the hint is back on the first votable card of the tab shown (C23)

### Implementation for User Story 4

- [X] T047 [US4] In `src/public/index.html`, add `<template id="votingDeck">` (a `section#votingDeck` with a card holder, `button.deck-skip`, `button.deck-full-view`, and an end block with the text of C32 and a Back button) and `button.maximized-keep-voting` among `.maximized-actions` of `<template id="maximizedCardGrid">`
- [X] T048 [US4] In `src/public/pollCard.js`, honour `opts.deck`: list every choice with no "Show all" row or foot button, draw no Share, Follow or Live Results button, never call `onMaximize` from a bar, and keep the Read Me notes button and the (?) button (C27)
- [X] T049 [US4] In `src/public/votingDeck.js`, implement `wouldHold(controller, afterPid)` and the list builder of data-model.md (the controller's `state.order` rotated to start after `afterPid`; polls that are `OPEN`, published, votable and without `myChoiceIds`, read through `DeltaClient.toPollDetail`)
- [X] T050 [US4] In `src/public/votingDeck.js`, implement `open({ controller, afterPid, cardOpts, grid })` and `close()`: clone the template after the grid, hide the grid, mount the current poll with `PollCard.mount(holder, pid, { ...cardOpts, deck: true, onVoted })`, unmount the previous card on each step, show the end block after the last poll, and expose `isOpen()`
- [X] T051 [US4] In `src/public/votingDeck.js`, implement the advance (C28–C30): a 3000 ms timer started by the deck's `onVoted` after it has called the controller's vote application; restarted by `pointermove`, `pointerdown`, `touchstart` and `keydown` on the deck card; held while a float (`.voting-instruction-float`, the notes float, `.add-own-float`) is open in the card; cancelled by the snackbar's Undo (the deck passes `onVoteUndone` in the card's options) and by Full view; `deck-skip` advancing at once and reading `Next` while a result is shown
- [X] T052 [US4] In `src/public/tabs.js`, wire the deck: give every grid card the option `voteMessageActions(pid)`, returning `[{ label: 'Keep voting', onPress }]` when `VotingDeck.wouldHold` is true and the deck is not open, and `[]` otherwise; show or hide and wire `button.maximized-keep-voting` on maximize, restore and `applyVote`; open the deck with the shown tab's controller; push `history.state.votingDeck` as `setMaximizedStep` pushes `maximizedPid`, and in `onHistoryStep` close the deck when the step is gone, awaiting the deck card's `confirmLeave()` first; route Escape and the end block's Back button through `window.SiteBack`; re-run the hint placement of T045 when the deck opens, on each advance and when it closes, with the deck's card taking the hint while the deck is open
- [X] T053 [US4] In `src/public/tabs.js` and `src/public/votingDeck.js`, implement Full view (C31): the deck hides and remembers its poll, the grid's `maximize(pid)` opens, and `restore` shows the deck again on that poll with its current detail
- [X] T054 [P] [US4] In `src/public/voting-deck-m3.css`, lay out the deck under the tab bar at every width (the card centred at the grid card's maximum width, the two buttons under it with 48 px targets, the end block), and slide the incoming card in only inside `@media (prefers-reduced-motion: no-preference)` (C34), with existing tokens only
- [X] T055 [US4] Read how a logged-in visitor's linked poll (`?PID=`) is mounted in `src/public/tabs.js` and confirm Keep voting takes the controller of the tab that view sits over (research R13's open point); add a case for it to `tests/client-voting-deck.test.ts`

**Checkpoint**: T046 passes; quickstart step 8 works

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Documentation deliverables and whole-suite checks

- [X] T056 [P] Update `README.md`: how a vote is cast, changed, removed and undone on each kind of poll; the (?) button and the sentences that stay on a card; the first-vote hint; the voting deck and Keep voting; remove the passages that describe the instruction box on grid cards and the "wait before voting again" message; no reference to specs or requirements
- [X] T057 [P] Update `ARCHITECTURE.md`: the page's vote queue on the vote path (with the existing vote-path diagram extended), `everVoted` on `GET /api/me` and its index, and the voting deck as a client component
- [X] T058 [P] Add this feature's decisions to `CLAUDE_COMPLETE.md`, as earlier features did
- [X] T059 Run `npx tsc --noEmit` and `npm test`; fix what this feature broke, including `tests/client-card-foot.test.ts`, `tests/client-home.test.ts`, `tests/color-contrast.test.ts` and `tests/openapi-contract.test.ts` if they fail
- [ ] T060 Walk through `specs/20261209-121846-STREAMLINE-VOTING/quickstart.md` steps 1–9 in a browser at 1280 × 800 and in a 390 × 844 touch emulation, in both colour schemes

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies
- **Foundational (Phase 2)**: after Setup; blocks every story
- **US1 (Phase 3)**: after Foundational
- **US2 (Phase 4)**: after US1 (it reuses `announceVote` from T018 and the marks of T014)
- **US3 (Phase 5)**: after Foundational; independent of US1 and US2 except that T038's wording describes US1's gesture, so it ships with or after US1
- **US4 (Phase 6)**: after US1 and US2 (the deck votes with their gestures) and after T037 (the (?) button on the deck card)
- **Polish (Phase 7)**: after every story that is being shipped

### Within Each User Story

- Tests are written first and fail
- In US1, T061, T063 and T064 are tests and are written with T010–T012; T062 follows T017
- `pollCard.js` tasks run in their numbered order
- CSS and test-file tasks marked [P] can run beside them

### Parallel Opportunities

- T003 and T004; T005 and T006; T008 and T009 beside T007
- Each story's test tasks together
- US3's server tasks (T041–T043) beside its client tasks (T035–T040, T044–T045)
- T056, T057 and T058

---

## Parallel Example: User Story 3

```text
Together, first:   T030  T031  T032  T033  T034          (tests)
Server track:      T041 → T042, with T043 beside them
Client track:      T035 → T036 → T037 → T038 → T039 → T044 → T045, with T040 beside them
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 and Phase 2
2. Phase 3
3. **Stop and validate**: one-tap voting with Undo works on its own; every other poll votes as before

### Incremental Delivery

1. Add US2: every poll casts through the queue and announces the vote
2. Add US3: the instruction paragraph leaves the grid, the hint appears for newcomers
3. Add US4: the voting deck
4. Polish: documents, full suite, quickstart

---

## Notes

- [P] tasks touch different files and do not wait on an unfinished task
- Every task names its file; where a function is named, find it by name, not by the line numbers of research.md
- Commit after each task or logical group
- Two points of research are unconfirmed and are settled by a task: the reduced-motion rule on the bar fill (T020) and a logged-in visitor's linked poll (T055)
