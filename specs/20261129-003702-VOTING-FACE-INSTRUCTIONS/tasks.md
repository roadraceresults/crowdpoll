---

description: "Task list for the Voting Face and Voting Instructions feature"
---

# Tasks: Voting Face and Voting Instructions

**Input**: Design documents from `specs/20261129-003702-VOTING-FACE-INSTRUCTIONS/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R17), data-model.md, contracts/ui.md (V1–V24), quickstart.md

**Tests**: included — the plan's R16 names three new client suites and the suites each change touches.

**Organization**: grouped by user story so each can be implemented and tested on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task belongs to (US1–US5)

## Path Conventions

Single web application: client code in `src/public/`, server in `src/`, tests in `tests/`. Comments in code follow
Constitution Principle VI: no requirement, FR, task or feature references, no comments that restate the code.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: the two shared pieces the stories build on: the touch-only test and the shared discard dialog.

- [X] T001 [P] In `src/public/pollCard.js`, move the touch-only test out of `addOwnPlaceholder()` (line 875) into a module-level `isTouchOnly()` (`(pointer: coarse)` matches and `(any-pointer: fine)` does not, `false` without `window.matchMedia`), and make `addOwnPlaceholder()` call it. No behaviour change (R6, R14)
- [X] T002 [P] Create `src/public/discardDialog.js` exposing `window.DiscardDialog = { ask }`. Move the body of `askToDiscard()` from `src/public/adminCard.js` (lines 85–~130) into `ask({ headline, text, actions, escapeValue, backdropValue })`: it builds `.modal-backdrop > .modal[role="alertdialog"][aria-modal="true"]` with `.modal-headline` (id), `.modal-text` (id), `.modal-actions` holding one `button.tab-refresh.modal-action` per `actions` entry (`{ label, value, primary }`; `primary` adds class `modal-primary`), appended to `document.body`; Tab cycles through the action buttons; Escape resolves `escapeValue`; a backdrop click resolves `backdropValue` when the caller gives one and does nothing otherwise; each button resolves its `value`; on close the backdrop is removed and focus returns to the opener. A second `ask` while one is open returns the pending promise. Focus the first action on open, as the admin dialog does today (R10, V14)
- [X] T003 In `src/public/adminCard.js`, replace `askToDiscard()`'s body with a call to `window.DiscardDialog.ask({ headline: DISCARD_HEADLINE, text: DISCARD_TEXT, actions: [{ label: 'Keep editing', value: false }, { label: 'Discard', value: true }], escapeValue: false, backdropValue: false })`, keeping the old class names on the two buttons that admin tests or CSS select (`modal-keep`, `modal-discard`) — add an optional `className` to each action in T002 for this. Delete the now-unused locals (`pendingDiscardAnswer`, the helpers only it used). Depends on T002 (R10, V18)
- [X] T004 Load the dialog on both pages: in `src/public/admin.html` add `<script src="/discardDialog.js" defer></script>` before `/adminCard.js`; in `src/public/index.html` add it before `/pollCard.js` and add `<link rel="stylesheet" href="/discard-dialog-m3.css">` right after `/tabs-modal-m3.css`. In `tests/m3-assets.test.ts`, add `discard-dialog-m3.css` after `tabs-modal-m3.css` in the index page's `layers`. Confirm `devScripts/build-assets.ts` picks up the new top-level script without a list change (R10, V24)
- [X] T005 Run `npx vitest run tests/m3-assets.test.ts` and the admin dialog suites (`npx vitest run tests/client-admin-discard.test.ts tests/client-admin-choices-field.test.ts`); all pass unchanged, proving the admin dialog is unchanged (V18)

**Checkpoint**: the dialog is shared and the admin page behaves as before.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: the ballot's baseline, used by US1 (after-vote opening) and US3 (Cast, dialog).

- [X] T006 In `initPollCard` in `src/public/pollCard.js`, add `recordedChoiceIds()` (`poll.myChoiceIds` or `[]`) and `selectionChanged()` (the selected ids, as a set, differ from `recordedChoiceIds()`). No caller yet (R5)

**Checkpoint**: foundation ready.

---

## Phase 3: User Story 1 - A bar opens the voting face (Priority: P1) 🎯 MVP

**Goal**: "Cast Your Vote" is gone from every card; a bar of a votable poll opens the voting face, compact or maximized, with the clicked choice selected and in view before a first vote.

**Independent Test**: on Home, click a bar of an open poll not yet voted in: the voting face opens with it selected and Cast enabled; no `.vote-btn` exists on any tab (quickstart 1–5).

### Tests for User Story 1

- [X] T007 [P] [US1] Create `tests/client-bar-opens-ballot.test.ts` (jsdom, `tests/helpers/browser.ts`), covering: no `.vote-btn` on any card (V1); front `.actions` children (V2); `role`/`tabindex`/`aria-label`/`is-votable` present on a votable card's `.result-row`s and absent on a closed one and on `.more-row`, `.show-all-row`, `li.add-own-item` (V3); a bar click opens the compact voting face with that row `.is-selected` and focused, single-choice replacing and multiple-choice adding to `pendingSelection` (V4, V7); a poll of 11 choices calls `onMaximize(pid, { face: 'vote', choice })` (V6); after a vote the click opens at the top with the recorded vote and selects nothing new (FR-005); a guest is sent to `/login`; an editing poll shows the editing message and stays on the front; a blocked viewer stays; Enter and Space on a focused bar open the ballot (FR-008); a click during the post-vote hold does nothing (FR-009); a closed poll's bar on the phone layout opens the maximized results (V5); SC-002 in the phone layout: a voted compact phone card's front `.actions` holds no button row and `phone-card-m3.css` keeps `.card-flip{ min-height:0 }` (jsdom does no layout, so the height itself is measured by hand in a phone-width window)
- [X] T008 [P] [US1] Update every suite that clicks or checks `.vote-btn` to open the ballot through a `.result-row` click and drop `.vote-btn` assertions: `tests/client-home.test.ts`, `tests/client-maximized.test.ts`, `tests/client-phone-card.test.ts`, `tests/client-phone-view.test.ts`, `tests/client-remove-vote.test.ts`, `tests/client-tabs-026.test.ts`, `tests/client-wide-card.test.ts`, `tests/poll-card-assets.test.ts` (template and `site.css` sizing cases: remove the `.vote-btn` and front-sizer expectations, keep `.submit-vote-btn` / `.top-submit-btn`), `tests/phone-sheets.test.ts` (find each with `grep -rn "vote-btn\|Cast Your Vote" tests`; leave `submit-vote-btn` alone)

### Implementation for User Story 1

- [X] T009 [US1] In `POLL_CARD_TEMPLATE` in `src/public/pollCard.js` (line ~2074), remove the front `.vote-btn` button and the sizer comment above it. In `src/public/site.css` (lines ~300–312) remove `.vote-btn` from the `[hidden]` rule and from the grid rule and correct the comment block so it no longer mentions `.vote-btn`. `src/public/pollCard-m3.css` line 148 is replaced in T015 (R9, V1, V2)
- [X] T010 [US1] In `src/public/pollCard.js`, remove `voteBtn` and every use: `WIDTH_SETTING_LABELS` and the front entry in `setText()`'s sizer loop (keep `BALLOT_WIDTH_LABELS` for `submitBtn`), `fitLabel(voteBtn)` in `render()`, and the `voteBtn.hidden = …` lines in `updateBlockedState`, `updateEditingState`, `updateClosedState`, `updateStateMessage` and `updateActionButtons`. Replace `holdVoteButton(ms)` with `holdBallot(ms)` setting `ballotHeldUntil = Date.now() + ms` (call site in the submit handler, line ~1898) (R9)
- [X] T011 [US1] In `src/public/pollCard.js`, add `mayOpenBallot()` (`opts.showVote !== false`, poll not `notPublished`, state not `CLOSED`, not in `NOT_VOTABLE_STATES`, not `isEditing()`, no `viewerBlockedReason()`) and `openBallot(choiceId)` holding the old `.vote-btn` handler's steps in order: `requireSignIn()`; `isEditing()` → `updateEditingState()`, return; `viewerBlockedReason()` → `updateBlockedState()`, return; `Date.now() < ballotHeldUntil` → return; `ballotOpensMaximized() && opts.onMaximize` → `requestMaximize({ face: 'vote', choice: choiceId })`, return; else `showVoteFace(choiceId)`. In the `resultsList` click handler (line ~1736), replace the `voteOffered` lines: a `.result-row` click calls `openBallot(row.dataset.choiceId)` when `mayOpenBallot()` (also for a guest: `mayOpenBallot()` does not test sign-in), else keeps today's `isPhoneLayout() → requestMaximize()`. In `renderPollResults` (line ~743), set `row.dataset.choiceId = item.id` on each `.result-row`; today it has none (R2, V4, V5)
- [X] T012 [US1] In `ballotOpensMaximized()` in `src/public/pollCard.js` (line 1076), add the 10-row rule: return `true` when `data.length + (showsAddOwnRow() ? 1 : 0) > 10`, before today's phone / capacity test; keep the `!data || isMaximized` guard first (R2, FR-003)
- [X] T013 [US1] Change `showVoteFace()` in `src/public/pollCard.js` to `showVoteFace(choiceId)`: when `choiceId` is given and `recordedChoiceIds()` is empty, set the selection to `[choiceId]` (single-choice) or `pendingSelection ∪ {choiceId}` (multiple-choice) before `rebuildData`; after `render()`, find `.voting-list > .vote-row[data-choice-id]`, scroll it into view only if outside its area (compact: adjust `votingWrap.scrollTop`; maximized: `window.scrollTo` so its top is below `FixedChrome.height()`), give it `tabindex="-1"` and `focus({ preventScroll: true })`; otherwise keep `scrollToCardTop()`. Export it on the instance as today (R4, V7)
- [X] T014 [P] [US1] In `src/public/tabs.js` `maximize()` (line ~429), call `card.showVoteFace(how.choice)` for `how.face === "vote"` (R2, V6)
- [X] T015 [US1] In `src/public/pollCard.js`, after `renderPollResults` in `render()`, set or remove on each `.results-list > .result-row` `role="button"`, `tabindex="0"`, `aria-label="Vote: " + label` and class `is-votable` according to `mayOpenBallot()`; add one `keydown` listener on `resultsList` that, on Enter or Space on an `.is-votable` row, prevents default and calls `openBallot(row.dataset.choiceId)`. In `src/public/pollCard-m3.css` replace line 148's `.card-front:has(.vote-btn…) .result-row{ cursor:pointer; }` with `.result-row.is-votable{ cursor:pointer; }` and add a `:focus-visible` outline using `--crowdpoll-color-control`, as other card controls do (R3, V3)
- [X] T016 [US1] Run `npx vitest run tests/client-bar-opens-ballot.test.ts` and the suites of T008; fix until green

**Checkpoint**: voting through the bars works on every tab, compact and maximized.

---

## Phase 4: User Story 2 - The voter is told how to vote (Priority: P1)

**Goal**: a "Voting Instruction" paragraph on the voting face and, before a vote, on the front face, clamped like the notes, with read more / read less in place.

**Independent Test**: compare the paragraph on polls of every kind with data-model.md's tables (quickstart 6).

### Tests for User Story 2

- [X] T017 [P] [US2] Create `tests/client-voting-instruction.test.ts`: drive `window.PollCard.votingInstructionLines(poll, viewer, now)` through every row of the three tables in `data-model.md` (line 1: six rows; line 2: four rows; line 3: six rows with `touchOnly` true and false), asserting exact strings (dates formatted by the same `Intl.DateTimeFormat` options in the test); then on mounted cards: block placement on both faces (V8), front hidden when `myChoiceIds` is set and shown otherwise, back always shown, none on a `notPublished` card (V9), the `strong` text, one `.voting-instruction-line` per line, read more hidden when the text fits, shown when `scrollHeight > clientHeight` is stubbed, toggling `is-expanded` and its label, and a click on it neither flips nor maximizes (V10); the text updates after `applyPoll` with a new state; no `.multi-help` (V12)

### Implementation for User Story 2

- [X] T018 [US2] In `src/public/pollCard.js`, add the pure function `votingInstructionLines(poll, viewer, now)` returning `[datesLine, whoLine, howLine]` exactly per `data-model.md` (`viewer = { signedIn, mayVote, touchOnly, }`; `ownPoll` read from `poll`; dates via one module-level `Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })`). Expose it as `window.PollCard.votingInstructionLines` beside the existing exports (R6, V11)
- [X] T019 [US2] In `POLL_CARD_TEMPLATE` in `src/public/pollCard.js`, add on the front, right after `.poll-notes`, and on the back, right after `.poll-title-wrap`: `<div class="voting-instruction" hidden><div class="voting-instruction-text"><strong>Voting Instruction:</strong></div><button type="button" class="voting-instruction-more" hidden>read more</button></div>` (line spans are added by T020) (R7, V8)
- [X] T020 [US2] In `initPollCard` in `src/public/pollCard.js`, add `syncVotingInstruction()`, called from `render()`: compute the lines with `viewer = { signedIn: !opts.isSignedIn || opts.isSignedIn(), mayVote: signed in && !viewerBlockedReason(), touchOnly: isTouchOnly() }`; for each face's block, keep one `span.voting-instruction-line` per line after the `strong`, setting `textContent` only when it differs; show the back block unless `poll.notPublished`; show the front block only when also `recordedChoiceIds()` is empty; then measure its "read more" (T021) (R6, R7, V9)
- [X] T021 [US2] In `src/public/pollCard.js`, add `decideInstructionMore(block)` mirroring `decideNotesMore()`: skip when hidden or `is-expanded`; with the clamp on, show the button when `text.scrollHeight > text.clientHeight`. Observe both `.voting-instruction-text` elements with the existing-style `ResizeObserver`. A click on `.voting-instruction-more` calls `stopPropagation()`, toggles `is-expanded` on its block, sets the label to `read less` / `read more`, keeps the button visible while expanded, and calls `decideInstructionMore` after collapsing (R7, V10)
- [X] T022 [P] [US2] In `src/public/pollCard-m3.css` add the block's rules with tokens only: `.card-face .voting-instruction` margin like `.poll-notes` (`0 0 8px`), notes typography (`--crowdpoll-notes-font`, `-weight`, `-size`, `-tracking`, `--md-sys-typescale-body-medium-line-height`), `color: var(--md-sys-color-on-surface)`, `[hidden]{display:none}`; `.voting-instruction-text` 3-line clamp (`display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:3; line-clamp:3; overflow:hidden; overflow-wrap:anywhere`); `.voting-instruction-line{ display:block; }`; `.is-expanded .voting-instruction-text{ display:block; -webkit-line-clamp:unset; line-clamp:none; overflow:visible; }`; `.voting-instruction-more` styled as a text link like `.poll-notes-more` but without its background box. In `src/public/phone-card-m3.css`, inside the phone media block, clamp `.card-face .voting-instruction-text` to 2 lines, with the same selector form as the notes' `.card-face .poll-notes-text` (line 64), so compact and maximized phone cards match the notes (R7)
- [X] T023 [US2] In `src/public/pollCard.js`, remove both `<p class="multi-help">` elements from the template, the `multiHelps` query and its loop in `syncTopRow()`; remove `.multi-help` rules from `src/public/pollCard-m3.css`, `src/public/pollCard.css`, `src/public/phone-card-m3.css` and `src/public/site.css` (find with `grep -rn multi-help src/public`); update any test asserting it (`grep -rn multi-help tests`) (R8, V12)
- [X] T024 [US2] Run `npx vitest run tests/client-voting-instruction.test.ts` and the suites T023 touched; fix until green

**Checkpoint**: every card explains how to vote.

---

## Phase 5: User Story 3 - Cast only when something changed, and no choices lost by accident (Priority: P2)

**Goal**: Cast is enabled only by a change from the recorded vote; every listed way off a changed ballot asks first.

**Independent Test**: change a selection, flip back: the dialog appears; Discard restores the recorded vote, Cast records then leaves, Escape stays (quickstart 7).

### Tests for User Story 3

- [X] T025 [P] [US3] Create `tests/client-discard-choices.test.ts`: Cast (`.submit-vote-btn`, `.top-submit-btn`, `#voteBar .vote-bar-submit`) disabled when the face opens on the recorded vote, enabled after a change, disabled after changing back, enabled for "Remove vote", enabled when opened by a bar click before a first vote (V13); `hasUnsavedChoices()` (V16); the dialog from `.back-btn`, `.top-back-btn`, `#voteBar .vote-bar-back`, Minimize, `#maximizedBack .maximized-back`, Escape on the maximized view and a `popstate` back on the maximized view (V17); its headline, text and button labels singular, plural and for a removal ("Discard change?", "Keep my vote", "Remove vote") (V15); Discard restores `myChoiceIds` and completes the action; Cast with a stubbed `VoteClient.submit` ok completes it, refused keeps the voting face with the error; Escape stays; a backdrop click does nothing; no dialog on a forced flip (poll goes `EDITING`) and the selection is kept; a `beforeunload` listener exists only while a card has unsaved choices (FR-021)

### Implementation for User Story 3

- [X] T026 [US3] In `updateSubmitState()` in `src/public/pollCard.js` (line ~1178), set `submitBtn.disabled = !selectionChanged() || Boolean(viewerBlockedReason())`; keep the label rule. `syncTopRow()` and `tabs.js` `syncVoteBar()` already copy the state (R5, V13)
- [X] T027 [US3] In `src/public/pollCard.js`, add `hasUnsavedChoices()` (card flipped and `selectionChanged()`) and `confirmLeave()` → `Promise<boolean>`: `true` at once when nothing is unsaved; else `window.DiscardDialog.ask` with the headline, text and actions of V15 (plural when `selectedIds().length > 1`, the removal wording when `selectedIds()` is empty; the Cast action's label is the submit button's current label, `primary: true`) and `escapeValue: 'stay'`. `discard` → `rebuildData(recordedChoiceIds())`, `pendingSelection = null`, `renderBallot()`, `updateSubmitState()`, resolve `true`; `cast` → run the submit handler's work (extract it into `castSelection()` returning whether the vote was recorded, used by the Cast button too) and resolve its result; `stay` → `false`. Add both to the instance (R11, V15, V16)
- [X] T028 [US3] In `src/public/pollCard.js`, make the `.back-btn` handler (line ~1864) `async` and return unless `await confirmLeave()`; `.top-back-btn` already clicks `.back-btn`. In the maximize button handler (line ~1773), when `isMaximized`, await `confirmLeave()` before `opts.onMinimize` (R11, V17)
- [X] T029 [US3] In `src/public/tabs.js`, add `async leaveMaximized()`: when `maximizedCard()` and `!(await card.confirmLeave())`, return; else `closeMaximized()`. Use it for `#maximizedBack .maximized-back` (line ~1535) and the Escape handler (line ~1537; skip when a `[aria-modal="true"]` is open, as today); `onMinimize` keeps `closeMaximized()` since T028 asks first (R11, V17)
- [X] T030 [US3] In `onHistoryStep()` in `src/public/tabs.js` (line 219), before `maximized.grid.restore({ viaHistory: true })` when the step is gone: if `maximizedCard()?.hasUnsavedChoices()`, call `setMaximizedStep(maximized.pid)` (re-push the same step), then `if (await card.confirmLeave()) closeMaximized()`; make the function `async` and keep the `droppingStep` branch first and synchronous (R11, V17)
- [X] T031 [US3] In `src/public/pollCard.js`, add a module-level `syncLeavePrompt()` called at the end of `updateSubmitState()`: add one `beforeunload` listener (calling `event.preventDefault()`; https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event) when any instance in `pollCardInstances` `hasUnsavedChoices()`, remove it when none does (R12, FR-021)
- [X] T032 [P] [US3] In `src/public/discard-dialog-m3.css`, add `.modal .modal-action.modal-primary` as the dialog's filled action, using the filled-button tokens the site already uses (`--crowdpoll-filled-button`, `--crowdpoll-on-filled-button`), state layer as the other actions (R10, V15)
- [X] T033 [US3] Run `npx vitest run tests/client-discard-choices.test.ts tests/client-remove-vote.test.ts tests/client-maximized.test.ts`; fix until green

**Checkpoint**: no unsaved choice is lost without asking.

---

## Phase 6: User Story 4 - Easier-to-read selected choices (Priority: P2)

**Goal**: white text on every selected row, on a fill deep enough for 4.5:1.

**Independent Test**: select pale choices in Light and Dark: white text, deeper fill, ≥ 4.5:1 (quickstart 9).

### Tests for User Story 4

- [X] T034 [P] [US4] In `tests/color-contrast.test.ts`, in the result-colours section (line ~300), assert for every palette colour, Light and Dark, that `barColorsOf(hex)[scheme].selectedFill` gives `#FFFFFF` a contrast ≥ 4.5 and has the fill's hue; that `selectedFill` equals `fill` when white already reaches 4.5; and resolve `--crowdpoll-on-selected-choice` to `#FFFFFF` in both schemes. Add the new Required pair to the table it reads (T037)

### Implementation for User Story 4

- [X] T035 [US4] In `src/public/pollCard.js`, add `whiteTextFillOf(hex)`: lower the HSL lightness in 0.01 steps (with `hexToHsl` / `hslToHex`) until `contrastRatio('#FFFFFF', fill) >= RESULTS_TEXT_ON_FILL_CONTRAST`; add `selectedFill` to each scheme in `barColorsOf()`; in `renderVotingOptions` (line ~941) set `--bar-fill-selected` and `--bar-fill-selected-dark` on each `.vote-row` (R13)
- [X] T036 [US4] In `src/public/m3-tokens.css` add `--crowdpoll-on-selected-choice:#FFFFFF;` in the Light and Dark blocks. In `src/public/pollCard-m3.css` (lines 252–267) set `--vote-selected-fill: var(--bar-fill-selected)` (Dark: `var(--bar-fill-selected-dark)`) and `--vote-selected-ink: var(--crowdpoll-on-selected-choice)` in both schemes, and rewrite the comment above them to state the new rule without restating the code (R13, V19)
- [X] T037 [US4] In `COLOR-CONTRAST.md`, change the "Text on the fill" rule for a selected vote row (line ~14 and line ~92) to white on the fill darkened until white reaches 4.5:1, and add the Required pair `--crowdpoll-on-selected-choice` / a selected vote row's fill, 4.5:1, Light and Dark; then run `npx vitest run tests/color-contrast.test.ts` (R13)

**Checkpoint**: selected rows read in white everywhere.

---

## Phase 7: User Story 5 - Wording and size touches (Priority: P3)

**Goal**: the new placeholder and refusal wording, matching corners, 48px phone ballot rows.

**Independent Test**: quickstart 10.

### Tests for User Story 5

- [X] T038 [P] [US5] Update the wording assertions: `tests/add-choice.test.ts:267` to `"The added choice uses language that is not permitted."`; `tests/client-add-choice.test.ts:307` likewise, and its placeholder cases to "You may enter your own choice, then press ↵." (touch-only) and "…then press Enter." (keyboard). In the phone suites (`tests/client-phone-card.test.ts`, `tests/client-phone-view.test.ts`) assert a `.vote-row.is-phone` is 48px tall; in `tests/poll-card-assets.test.ts` assert the add-your-own radius rules (V20–V23)

### Implementation for User Story 5

- [X] T039 [P] [US5] In `addOwnPlaceholder()` in `src/public/pollCard.js`, return `'You may enter your own choice, then press ' + (isTouchOnly() ? '↵' : 'Enter') + '.'` (R14, V20)
- [X] T040 [P] [US5] In `src/routes/pollsApi.ts:258`, change the message to `"The added choice uses language that is not permitted."` (code unchanged); in `postman/openapi.json:7464`, update the description to match (R14, V21)
- [X] T041 [P] [US5] In `src/public/pollCard.js:252`, set `PHONE_VOTE_ROW_HEIGHT = 48`; check `src/public/phone-card-m3.css` for ballot-row heights tied to 52 (line 99's `min-height:52px` belongs to another control — leave it unless it is a vote row) (R15, V22)
- [X] T042 [P] [US5] In `src/public/add-own-m3.css` keep `border-radius: var(--md-sys-shape-corner-small)` (8px) for `.add-own-item`, and in `src/public/phone-card-m3.css`'s phone block add `.card-face .add-own-item{ border-radius:10px; }` beside `.result-row.is-phone` (line 77) (R15, V23)
- [X] T043 [US5] Run `npx vitest run tests/add-choice.test.ts tests/client-add-choice.test.ts tests/client-phone-card.test.ts tests/client-phone-view.test.ts tests/poll-card-assets.test.ts`; fix until green

**Checkpoint**: all stories complete.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T044 [P] Update `README.md`: the Voting Center section (line ~62: a bar opens the voting face, no "Cast Your Vote"), "A bar opens the poll, then votes" (lines ~189–194), the Voting Instruction, Cast enabled by a change, the discard dialog; no references to specs or requirements (Constitution, README rules)
- [X] T045 [P] Update `ARCHITECTURE.md` if it lists the client scripts: add `discardDialog.js` (shared by the home and admin pages)
- [X] T046 Review every region changed by T001–T042 for Principle VI: no comment cites a requirement, FR, task or feature; none restates the code; remove orphaned code left by the `.vote-btn` and `.multi-help` removals (`grep -rn "vote-btn\b\|multi-help\|WIDTH_SETTING_LABELS\|holdVoteButton" src tests`)
- [X] T047 Run `npx tsc --noEmit` and `npm test`; all pass
- [X] T049 [US2] Restyle the Voting Instruction as the notes' box: the FAQ question mark and "Voting Instructions:" before one flowing paragraph, read more... beside a half-width last line, read more / read less styled and lit as the notes' read more, in `src/public/pollCard.js`, `src/public/pollCard-m3.css`, `src/public/phone-card-m3.css`, `tests/client-voting-instruction.test.ts`
- [X] T050 Put the sign-in cards' title on their top row: lock badge, title, close link in one `.card-shell-title-row` in `src/public/cardShell.js`; drop the `.card-shell-top-row` rules from `src/public/card-shell-m3.css` and `src/public/phone-m3.css`; update `tests/client-login-card.test.ts` and `tests/phone-sheets.test.ts`
- [X] T051 [US2] Make `.poll-notes-more` and `.voting-instruction-more` bold (`font-weight:700`) in `src/public/pollCard-m3.css`; assert it in `tests/client-voting-instruction.test.ts`
- [X] T052 [US2] Document how the Voting Instructions are built, with every exact sentence and the test that checks it, in `specs/20261129-003702-VOTING-FACE-INSTRUCTIONS/voting-instructions.md`
- [X] T053 Rename the classes `.question` → `.poll-title`, `.question-row` → `.poll-title-row`, `.question-wrap` → `.poll-title-wrap`, `.subtitle` → `.poll-subtitle` in every stylesheet, client script and test under `src/public/` and `tests/` (the `subtitle` data field is unchanged)
- [X] T054 Reword and reorder the Voting Instruction in `src/public/pollCard.js`: `votingInstructionLines(poll, viewer, face)` returns the non-empty sentences in the order how, dates, who, per face, with the wording of `data-model.md`; `writeInstruction()` removes leftover spans; `tests/client-voting-instruction.test.ts` and `tests/client-maximized.test.ts` follow
- [X] T055 Hold a grid card's lift edge under a mouse: split `cardEdgeGrow` at its peak into `cardEdgeRise` (`.is-held`, while the mouse is over the card) and `cardEdgeFall` (`.is-settling`, after it leaves) in `src/public/pollCard-m3.css`; `src/public/pollCard.js` sets the classes on mouse enter and leave; a press and the post-maximize replay keep `cardEdgeGrow`; `tests/client-maximized.test.ts` follows
- [X] T056 Show the Voting Instruction on the front face after a vote too, in `src/public/pollCard.js` (`syncVotingInstruction()`), with the front's voted "how" sentence (`votingHowLine`): "You have voted. <Verb> a choice below to change your vote." or, on a Final-Vote poll, "You have already voted. This poll does not allow a vote to be changed."; `tests/client-voting-instruction.test.ts` follows
- [X] T057 Clamp the poll notes to two lines on every card and face: `.card-face .poll-notes-text` in `src/public/pollCard-m3.css` (`line-clamp:2`), and drop the now-redundant phone clamp in `src/public/phone-card-m3.css`; `tests/client-poll-notes.test.ts` follows
- [X] T058 List every choice of a poll with five or fewer on a maximized card, with no Show all row: `SMALL_POLL_CHOICES` and `rankedView()` in `src/public/pollCard.js`; `tests/client-wide-card.test.ts` follows
- [X] T059 Name the voted choices in the Voting Instruction: "You have voted for <voted>." and "You have already voted for <voted>.", each label quoted and in an `em.voting-instruction-choice` (italic), via `votedForParts()` and `votingInstructionSentences()` in `src/public/pollCard.js`, the italic rule in `src/public/pollCard-m3.css`; `tests/client-voting-instruction.test.ts` follows
- [X] T060 A closed poll's Voting Instruction is "Voting has closed." alone: `votingInstructionSentences()` in `src/public/pollCard.js`; `tests/client-voting-instruction.test.ts` follows
- [X] T061 The front face's sentence after a changeable vote reads "Select a choice below to change your vote." on every device (no Click / Press), in `votingHowLine()` of `src/public/pollCard.js`; `tests/client-voting-instruction.test.ts` follows
- [X] T062 The front face's sentence before a vote opens "Select one of the <n> choices below." on every device (no Click / Press), in `votingHowLine()` of `src/public/pollCard.js`; `tests/client-voting-instruction.test.ts` follows
- [X] T063 Return to the grid after Cast when a grid bar opened the ballot maximized: `castReturnsToGrid`, set in `openBallot()` and checked by the `.submit-vote-btn` handler, which calls `opts.onMinimize()`, in `src/public/pollCard.js`; `tests/client-maximized.test.ts` follows
- [X] T064 A bar click selects its choice whenever the card shows every choice, voted or not (multiple choice: added to the selection), and nothing while More choices or a collapsed Show all leaves choices out: `resultsHideChoices()`, `openBallot()`, `selectionFor()`, `showVoteFace()` in `src/public/pollCard.js`; `tests/client-bar-opens-ballot.test.ts` follows
- [X] T065 Return to the grid when the flip-back button turns back a ballot that a grid bar opened maximized: the `.back-btn` handler calls `opts.onMinimize()` when `castReturnsToGrid` is set, in `src/public/pollCard.js`; `tests/client-maximized.test.ts` follows
- [X] T066 Clamp the Voting Instructions to two lines on every card, as the notes: `.card-face .voting-instruction-text` in `src/public/pollCard-m3.css` (`line-clamp:2`), and drop the phone clamp in `src/public/phone-card-m3.css`; `tests/client-voting-instruction.test.ts` follows
- [X] T067 Tighten the card's spacing: 10px under the title section (and over the ballot's top Cast row), 6px under the notes and under the Voting Instructions, 8px between the front's last row and its foot, 12px padding below the foot, in `src/public/pollCard-m3.css`; `tests/client-maximized.test.ts` and `tests/m3-assets.test.ts` follow
- [X] T068 Space the notes and Voting Instruction boxes' lines by two card tokens, `--crowdpoll-notes-poll-grid-line-height` and `--crowdpoll-notes-maximized-line-height` (both 1, a multiple of the font size) in `src/public/m3-tokens.css`, through `--notes-line` in `src/public/pollCard-m3.css`; `tests/m3-assets.test.ts` follows
- [X] T069 Answer a guest's `GET /api/me` with 200 and null instead of 401, so the console shows no failed request: `src/routes/api.ts`; `src/public/acceptTermsCard.js`, `adminCard.js`, `adminList.js` read null as no user; `postman/openapi.json`, `ARCHITECTURE.md`; `tests/session.test.ts`, `session-cache.test.ts`, `profile.test.ts`, `page-loads.test.ts`, `account-deletion.test.ts` follow
- [X] T070 Show the Voting Instruction in a panel first in the maximized view's right column outside the phone layout, in full, one sentence a line, without "below", following the face shown, the card's box hidden meanwhile: `src/public/index.html`, `src/public/pollCard.js` (`panelInstructionLines`, `writeInstructionPanel`, `votingHowLine(…, place)`), `src/public/tabs.js`, `src/public/pollCard-m3.css`, `src/public/phone-card-m3.css`; `tests/client-maximized.test.ts` follows
- [X] T071 Make each item of the maximized view's right column a bordered panel of its own outside the phone layout, in the order Voting Instructions, Who voted, line graph, notes, and scroll the notes into view when the notes line opens the poll: `src/public/index.html`, `src/public/pollCard-m3.css`, `src/public/phone-card-m3.css`, `src/public/tabs.js` (`revealNotes`); `tests/m3-assets.test.ts`, `client-maximized.test.ts`, `client-poll-notes.test.ts`, `client-who-voted.test.ts` follow
- [X] T072 Show read more only when the clamp hides at least half a line (`clampHidesText`, for the Voting Instruction and the notes) in `src/public/pollCard.js`, and make the phone's read more and read less 4px shorter in `src/public/phone-card-m3.css`; `tests/client-voting-instruction.test.ts` follows
- [X] T073 Give the notes and the Voting Instruction boxes equal space above and below their text on wide cards (5px each, was 4px and 6px) in `src/public/pollCard-m3.css`; `tests/client-poll-notes.test.ts` follows
- [X] T074 Make the wide layout's read more and read less 20px tall (was 24px), for the notes and the Voting Instruction, in `src/public/pollCard-m3.css`; `tests/client-voting-instruction.test.ts` follows
- [X] T075 Split the maximized panel's Voting Instruction only after a sentence's period (`panelInstructionLines`: the pattern had lost its escapes, splitting at any "s") in `src/public/pollCard.js`; `tests/client-maximized.test.ts` follows
- [X] T076 Move a maximized view's panel with 25% or less of it beside the card, and every panel after it, under the card across both columns: `.maximized-space-below` in `src/public/index.html` and `src/public/tabs.css`, `arrangePanels` with a `ResizeObserver` in `src/public/tabs.js`, the panel rules in `src/public/pollCard-m3.css`, `panelSlot` in `src/public/pollCard.js`; `tests/client-maximized.test.ts` and `tests/m3-assets.test.ts` follow
- [X] T077 Measure the move under the card by the card's part beside a panel (25% or less of the card's height), not the panel's, in `arrangePanels` in `src/public/tabs.js`; `tests/client-maximized.test.ts` follows
- [X] T078 Word both faces alike in the maximized view (before a vote; after a vote, how to change or remove it) through `votingHowLine(…, 'panel' | 'maximized')`, and label the removal button Remove this vote / Remove these votes, in `src/public/pollCard.js`; `tests/client-voting-instruction.test.ts`, `client-maximized.test.ts`, `client-remove-vote.test.ts`, `client-discard-choices.test.ts`, `client-home.test.ts`, `poll-card-assets.test.ts` follow
- [X] T079 List every choice on the front of a maximized card outside the phone layout, with no Show all, Show fewer or More choices row (`rankedView` in `src/public/pollCard.js`); `tests/client-wide-card.test.ts`, `client-maximized.test.ts`, `client-entered-order.test.ts` follow
- [X] T080 Leave out "There are <n> choices." of a final vote already cast while maximized, so both faces read alike (`votingHowLine` in `src/public/pollCard.js`); `tests/client-voting-instruction.test.ts` follows
- [X] T081 Word a grid card's front with a More choices row as "<Verb> one of the bars below. Then select one [or more] of the <n> choices. Followed by \"Cast this vote\". …" before a vote (`votingHowLine(…, 'hidden')`, `syncVotingInstruction` in `src/public/pollCard.js`); `tests/client-wide-card.test.ts` follows
- [ ] T048 Walk through `quickstart.md` "By hand" steps 1–10 in the wide and phone layouts, Light and Dark

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none; T003 depends on T002, T004 on T002, T005 on T003–T004.
- **Foundational (Phase 2)**: none; blocks US1 (T013) and US3.
- **US1 (Phase 3)**: after Phase 2. MVP.
- **US2 (Phase 4)**: after Phase 1 (T001 `isTouchOnly`); independent of US1 except that both edit `POLL_CARD_TEMPLATE` and `render()` — do them in sequence if one person.
- **US3 (Phase 5)**: after Phases 1–2 (dialog, baseline); its bar-click case needs US1.
- **US4 (Phase 6)**: independent.
- **US5 (Phase 7)**: after T001 for the placeholder; otherwise independent.
- **Polish (Phase 8)**: after the stories wanted.

### Within Each Story

Tests first (expect them to fail), then implementation in the order listed, then the story's run task.

### Parallel Opportunities

- T001 ∥ T002 (different files).
- T007 ∥ T008; T014 ∥ T009–T013 (`tabs.js` vs `pollCard.js`).
- T017 ∥ T022 (test vs CSS).
- T025 ∥ T032.
- US4 (T034–T037) ∥ US5 (T038–T042) ∥ US2, given separate people: they touch different regions.
- T039 ∥ T040 ∥ T041 ∥ T042.
- T044 ∥ T045.

### Parallel Example: User Story 1

```text
T007 tests/client-bar-opens-ballot.test.ts
T008 existing suites off .vote-btn
T014 src/public/tabs.js how.choice
```

### Parallel Example: User Story 5

```text
T039 src/public/pollCard.js placeholder
T040 src/routes/pollsApi.ts + postman/openapi.json
T042 src/public/add-own-m3.css + phone-card-m3.css
```

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1 and Phase 2.
2. Phase 3 (US1); validate with T016 and quickstart 1–5.
3. Ship only together with US2 if possible: without the instruction, a first-time voter has no hint that bars open the ballot.

### Incremental Delivery

US1 + US2 (P1) → US3 → US4 → US5 → Polish, each validated by its run task before the next.
