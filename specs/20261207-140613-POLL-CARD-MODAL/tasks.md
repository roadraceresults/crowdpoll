---

description: "Task list for the Poll Card Dialog on Phones"
---

# Tasks: Poll Card Dialog on Phones

**Input**: Design documents from `specs/20261207-140613-POLL-CARD-MODAL/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R16), data-model.md, contracts/ui.md (C1–C14), quickstart.md

**Tests**: Included. The constitution (Principle IV, and Principle VI's "the suite is documentation") asks for them, and
plan R15 lists them. Each story's tests are written first and fail before its implementation.

**Organization**: Tasks are grouped by user story so each can be implemented and tested on its own.

**Two copies**: `adminList.js`/`manageList.js` and `adminCard.js`/`manageCard.js` are near-identical copies. Every
change to one is made to the other in a task of its own, marked [P], because the files are different. New code carries
no spec, task or requirement ids in comments (Principle VI).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US6)

## Path Conventions

- Client: `src/public/` (vanilla JS and CSS, no bundler); tests: `tests/` (Vitest, jsdom via `tests/helpers/browser.ts`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Load the new script and stylesheet on both pages, so later phases only fill them in.

- [X] T001 Create empty `src/public/cardDialog.js` (an IIFE that sets `window.CardDialog = {}`) and empty `src/public/card-dialog-m3.css` (header comment pointing to [WAI-ARIA APG — Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) only)
- [X] T002 [P] Link `/card-dialog-m3.css` after `/snackbar-m3.css` and before `/footer-m3.css` / `/phone-m3.css`, and add `<script src="/cardDialog.js" defer></script>` after `/discardDialog.js` and before `/manageCard.js` in `src/public/manage.html`
- [X] T003 [P] Make the same two additions in `src/public/admin.html` (before `/adminCard.js`)
- [X] T004 [P] Add `"card-dialog-m3.css"` to `LAYER_ORDER` (after `snackbar-m3.css`) and to the `manage` and `admin` entries of `PAGES` in `tests/m3-assets.test.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: `window.CardDialog`, the poll-agnostic mechanics every story uses (research R1–R7, R16; contract C1–C6).

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T005 Write failing unit tests for `window.CardDialog` in a new `tests/client-card-dialog.test.ts` (describe "CardDialog"), loading a page through `tests/helpers/browser.ts` with `matchMedia` stubbed to phone (as `tests/client-admin-wizard.test.ts` does) and `ResizeObserver` stubbed to a controllable fake:
  - `open(element, { labelledBy, onDismiss })` appends `.card-dialog-scrim` and `.card-dialog[role=dialog][aria-modal=true][aria-labelledby]` (holding `element`) to `body` after `.tab-bar-wrap`
  - it sets `inert` on every other `body` child except `#site-header`, `.m3-snackbar` and `.modal-backdrop`, and adds `card-dialog-open` to `html`
  - `close()` undoes all of it and returns focus to the `returnFocus` element passed to `open`
  - `--card-dialog-grown` on the dialog equals the largest card height reported by the fake observer since open, and resets on the next open
  - `history.pushState` is called once with `cardDialogPid` on open, and `close()` calls `history.back()` and ignores the next `popstate`
  - a `popstate` while open calls `onDismiss("back")`, and if the dialog is still open afterwards the entry is pushed again
  - a click on the scrim calls `onDismiss("scrim")`; Escape calls `onDismiss("escape")` unless `defaultPrevented` or a `.modal-backdrop` exists
  - a page loaded with `history.state.cardDialogPid` has it removed by `replaceState`
- [X] T006 Implement `open`, `close` and `isOpen` in `src/public/cardDialog.js`: build the scrim and dialog, insert both after `.tab-bar-wrap` (or at the end of `body`), apply and restore `inert` (remember which elements were set), toggle `card-dialog-open` on `document.documentElement`, move focus to the first focusable element inside the card on open and back to `returnFocus` on close (R2, R3, R6)
- [X] T007 Implement the grow-only height in `src/public/cardDialog.js`: on open, reset `grown` to 0 and observe the card with `ResizeObserver`; on each callback set `grown = Math.max(grown, card.offsetHeight)` and write it as `--card-dialog-grown` (px) on the dialog; disconnect on close (R4)
- [X] T008 Implement history and dismissals in `src/public/cardDialog.js`: `pushState({ ...history.state, cardDialogPid })` on open; a `popstate` listener that, while open and not `closingByCode`, calls `onDismiss("back")` and re-pushes when the dialog is still open; `close()` that pops its own entry with `history.back()` unless the close came from "back"; scrim `click` → `onDismiss("scrim")`; document `keydown` Escape → `onDismiss("escape")` unless prevented or a `.modal-backdrop` is present; on script load, drop a stale `cardDialogPid` with `replaceState` (R7, R8)
- [X] T009 [P] Write `src/public/card-dialog-m3.css` (M3 tokens only, no literal font sizes):
  - `.card-dialog-scrim{position:fixed; top:var(--fixed-chrome-height-header); left:0; right:0; bottom:0; z-index:40}` using the scrim token of `tabs-modal-m3.css`
  - `.card-dialog{position:fixed; top:var(--fixed-chrome-height-header); left:0; right:0; z-index:40; overflow-y:auto; height:min(var(--card-dialog-grown, 0px), calc(100dvh - var(--fixed-chrome-height-header)))}`
  - `.card-dialog > .poll-admin-card{margin:0}`
  - `html.card-dialog-open{overflow:hidden}`
  - (R3, R4, R16; C2, C3)
- [X] T010 Run `npx vitest run tests/client-card-dialog.test.ts tests/m3-assets.test.ts` and make the T005 tests pass

**Checkpoint**: `window.CardDialog` works on its own; the lists do not use it yet.

---

## Phase 3: User Story 1 - Open a poll card as a dialog on a phone (Priority: P1) 🎯 MVP

**Goal**: A row tap on a phone shows the card in the dialog under the header; wide screens are unchanged (FR-001 – FR-011, FR-032; C1–C4).

**Independent Test**: At ≤ 640px, tap a row of `/admin` and `/manage`; the card is in `.card-dialog`, the row keeps its open highlight, the header is not inert. At > 640px, the card is inline as before.

### Tests for User Story 1

- [X] T011 [P] [US1] Add failing tests to `tests/client-card-dialog.test.ts` (describe "row opens the dialog", run for `/admin` and `/manage`):
  - phone: a row click puts the card in `.card-dialog`; the row has `admin-result--open` and `aria-haspopup="dialog"` and no `aria-expanded="true"`; its panel stays hidden
  - `aria-labelledby` names the card's title
  - `#site-header` is not inert and `.tab-bar-wrap` and `#pollList` are
  - wide: a row click opens the panel inline and no `.card-dialog` exists
- [X] T012 [P] [US1] Add a phone case to `tests/client-admin-rows.test.ts`: only one card open at a time; the existing wide-screen cases keep passing unchanged

### Implementation for User Story 1

- [X] T013 [P] [US1] In `src/public/adminList.js`:
  - add `const phoneQuery = window.matchMedia("(max-width: 640px)")`
  - add `showInDialog(result, controller)` and `showInPanel(result, controller)`; `openResult` calls one of them by `phoneQuery.matches`
  - `showInDialog` calls `CardDialog.open(controller.element, { labelledBy, returnFocus: result.button, onDismiss })`, sets `aria-haspopup="dialog"`, removes `aria-expanded`, adds `admin-result--open`
  - `closeResult` closes the dialog when it is open (else hides the panel as today)
  - `toggleResult` skips `makeRoomFor` and `scrollIntoView` when the card went to the dialog
  - give `onDismiss` a temporary body that calls `closeResult()` (US3 completes it)
- [X] T014 [P] [US1] Make the same changes in `src/public/manageList.js`
- [X] T015 [P] [US1] Give the card's title element a stable id (e.g. `"card-title-" + pid`) in `src/public/adminCard.js`, on the read-only face and the edit face, for `aria-labelledby`
- [X] T016 [P] [US1] Make the same title-id change in `src/public/manageCard.js`
- [X] T017 [US1] Run `npx vitest run tests/client-card-dialog.test.ts tests/client-admin-rows.test.ts` until T011–T012 pass

**Checkpoint**: The MVP. On a phone, a card opens in the dialog and closes by its row-less paths still to come (a tap outside already closes the read-only face).

---

## Phase 4: User Story 2 - Edit a poll in the dialog without it jumping (Priority: P1)

**Goal**: Editing in the dialog grows it, never shrinks it; the row is not scrolled behind the dialog (FR-006 – FR-008; C3).

**Independent Test**: Open a card on a phone, start editing, move through the steps with the fake `ResizeObserver` reporting heights 400 → 700 → 500; `--card-dialog-grown` reads 400, 700, 700.

### Tests for User Story 2

- [X] T018 [P] [US2] Add failing tests to `tests/client-card-dialog.test.ts` (describe "editing in the dialog"):
  - starting edit (a summary link) keeps the card in the same dialog and the dialog's history entry count unchanged
  - step changes reported as taller grow `--card-dialog-grown`; shorter ones leave it
  - `deps.onStepChange` does not call `scrollIntoView` on the row while the dialog is open

### Implementation for User Story 2

- [X] T019 [P] [US2] In `src/public/adminList.js`, make `rowToTop` return at once when `CardDialog.isOpen()`
- [X] T020 [P] [US2] Make the same change in `src/public/manageList.js`
- [X] T021 [US2] Run `npx vitest run tests/client-card-dialog.test.ts` until T018 passes

**Checkpoint**: Editing works in the dialog with a stable height.

---

## Phase 5: User Story 3 - Close the dialog (Priority: P1)

**Goal**: Save, Go Live, Cancel, confirmed Delete, Duplicate, Hide / archive, tap outside, Escape and Back close the dialog as C5–C7 say; state buttons and Re-attempt screening keep it open (FR-012 – FR-019b).

**Independent Test**: Run each close path of C7 on a phone, with and without unsaved edits.

### Tests for User Story 3

- [X] T022 [P] [US3] Add failing tests to `tests/client-card-dialog.test.ts` (describe "closing", `/admin`; the main paths again on `/manage`), with `fetch` stubbed:
  - read-only face: scrim click, Escape and a `popstate` close the dialog; focus is on the row's button
  - with an actions menu open: a scrim click closes only the menu, and Escape closes only the menu
  - edit face with edits: scrim, Escape, `popstate` and Cancel show "Discard changes?"; "Keep editing" leaves it open (and after `popstate` the history entry is back); "Discard" closes it
  - edit face without edits: each closes it at once and releases the session (`DELETE`/release request seen)
  - Save success: dialog closed, row focused, `.m3-snackbar` shows "Saved: you can finish later."; Save failure (`500`): dialog open, the card's status line shows the error
  - Go Live from the button row and from the read-only face's Go Live: closed, snackbar shows the server's message
  - Delete confirmed: closed, row gone, snackbar "Poll deleted."; Delete cancelled: still open
  - Duplicate: closed, the copy's row (pid from the `201` body) is scrolled into view
  - Hide Poll (`/manage`) / archive from the menu (`/admin`): closed
  - the Close-voting state button and Re-attempt screening: still open, the card shows the new state; a state change whose refreshed list no longer holds the poll: closed
  - an automatic refresh whose list no longer holds the open poll (deleted elsewhere): a read-only card's dialog closes; an editing card's dialog stays open
  - a click on a header button while the dialog is open does not call `onDismiss`, and the dialog stays open

### Implementation for User Story 3

- [X] T023 [P] [US3] In `src/public/adminCard.js`, move `snackbar(message)` from inside `create()` to module scope (unchanged body) and export it as `window.AdminCard.snackbar`; the card's own calls keep working
- [X] T024 [P] [US3] Make the same change in `src/public/manageCard.js`
- [X] T025 [P] [US3] In `src/public/adminList.js`:
  - replace the temporary `onDismiss` with `dismissOpenCard(reason)`: an open menu → `closeMenu()` only; an editing card → `await controller.requestCancel()` (closing happens through `finishCard`); else `closeResult()` (R8)
  - replace `deps.refresh` with `finishCard(options)`: when the dialog shows `options.focusPid`, `closeResult()`, `await loadList()`, scroll that row into view, focus it, and `AdminCard.snackbar(options.message)` when there is a message; otherwise `loadList(options)` (R9)
- [X] T026 [P] [US3] Make the same two changes in `src/public/manageList.js`
- [X] T027 [P] [US3] In `src/public/adminList.js`:
  - `actDelete`: on success `closeResult()`, then `loadList()`, then `AdminCard.snackbar("Poll deleted.")`
  - `actDuplicate`: on success read `{ pid }` from the response, `closeResult()`, `await loadList()`, scroll the copy's row into view when it is in the list (otherwise scroll nothing)
  - `actArchive`: on a confirmed, successful change `closeResult()` before `loadList()` (move the fetch result check so `changeState` reports success, e.g. return `true`/`false`)
  - `changeState` with a button and `actRescreen` unchanged (R10)
- [X] T028 [P] [US3] Make the same changes in `src/public/manageList.js` (its `actArchive` is "Hide Poll")
- [X] T029 [US3] Run `npx vitest run tests/client-card-dialog.test.ts tests/client-admin-discard.test.ts tests/client-admin-rows.test.ts` until T022 passes and nothing else regresses

**Checkpoint**: Every close path of C7 works; US1–US3 together are the whole phone dialog.

---

## Phase 6: User Story 4 - See every step as clickable, and which ones are done (Priority: P2)

**Goal**: Step tabs `is-current` / `is-complete` / `is-incomplete`, all clickable, ✓ by completeness, at every width (FR-024 – FR-028; C10–C12).

**Independent Test**: Open the editor of an existing ready poll at step 2: steps 1, 3, 4, 5, 6 are `is-complete` with ✓; of a new poll at step 1: 4 and 5 are `is-complete`, 2, 3, 6 `is-incomplete`; no step button is disabled.

### Tests for User Story 4

- [X] T030 [P] [US4] Update `tests/client-admin-wizard.test.ts`: replace the `is-visited` / `is-unvisited` / disabled-button expectations (around lines 178–180, 218, 344, 363, 1396) with the C10–C12 classes, ✓ text and aria-labels; add cases for an existing ready poll, a new poll, a title cleared (Title loses ✓ once left), too few choices and a duplicated choice (Choices loses ✓), an end in the past on a new poll (When loses ✓), a closed existing poll whose past end is unchanged (When keeps ✓), and a click on any non-current step going there
- [X] T031 [P] [US4] Update `tests/color-contrast.test.ts` (around line 588) and the matching row of `devScripts/COLOR-CONTRAST.md` from `.is-visited` to `.is-complete`; add the `.is-incomplete` circle number and label (control on the card surface) where the file lists the current step's pair

### Implementation for User Story 4

- [X] T032 [P] [US4] In `src/public/adminCard.js`, add `stepComplete(n)` (1, 4, 5 → true; 2 → `titleIsSet()`; 3 → `choicesProblem() === "" && duplicateMessage() === ""`; 6 → `scheduleProblem() === ""`) and change `buildCircles` to class each step `is-current` / `is-complete` / `is-incomplete`, show ✓ for `is-complete`, never disable a button, attach `goToStep` to every non-current step, and end `aria-label` with "(current)", "(complete)" or "(not complete)" (R13)
- [X] T033 [P] [US4] Make the same change in `src/public/manageCard.js`
- [X] T034 [P] [US4] In `src/public/admin-card-m3.css`, rename `.is-visited` rules to `.is-complete` (label colour becomes `--crowdpoll-color-control`, regular weight), replace the `.is-unvisited` 38% rules with `.is-incomplete` (2px control ring, number and label in control, regular weight), drop the `:disabled` cursor and hover exclusions that no longer apply (C11)
- [X] T035 [P] [US4] Make the same CSS change in `src/public/manage-card-m3.css`
- [X] T036 [P] [US4] In `src/public/phone-admin-m3.css` and `src/public/phone-manage-m3.css`, rename any `.is-visited` / `.is-unvisited` selector to the new classes (sizes unchanged); update `tests/phone-sheets.test.ts` if it names them
- [X] T037 [US4] Run `npx vitest run tests/client-admin-wizard.test.ts tests/color-contrast.test.ts tests/phone-sheets.test.ts` until T030–T031 pass

**Checkpoint**: Step tabs follow C10–C12 inline and in the dialog.

---

## Phase 7: User Story 5 - The button row at the bottom (Priority: P2)

**Goal**: One Cancel / Save / Go Live row, last in the card, pinned in the phone dialog (FR-029 – FR-031; C13–C14).

**Independent Test**: Edit a new invitation-only poll at phone and wide widths: one `.wizard-footer`, after the invitees panel; in the dialog its computed `position` is `sticky`.

### Tests for User Story 5

- [X] T038 [P] [US5] Update `tests/client-admin-wizard.test.ts`: replace the phone two-footer test (around lines 281–300) with "one footer, last in the card, at every width"; add the order status → summary → steps → panel → invitees → review note → footer for a new invitation-only poll and for an existing poll needing review
- [X] T039 [P] [US5] Add to `tests/client-card-dialog.test.ts`: in the dialog, the card's `.wizard-footer` matches `.card-dialog .wizard-footer` (the sticky rule is present in `card-dialog-m3.css`)

### Implementation for User Story 5

- [X] T040 [P] [US5] In `src/public/adminCard.js`, delete `buildTopFooter`, make `renderWizard` build `status, summary (new polls), circles, step panel, invitees panel (when listed), review note (when needed), footer`, and simplify `refreshWizardChrome`'s footer lookup to `.wizard-footer` (R14)
- [X] T041 [P] [US5] Make the same change in `src/public/manageCard.js`
- [X] T042 [P] [US5] Remove the `.wizard-footer--top` rules from `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `src/public/phone-admin-m3.css` and `src/public/phone-manage-m3.css` (and from `tests/phone-sheets.test.ts` if it pins them)
- [X] T043 [US5] Add to `src/public/card-dialog-m3.css`: `.card-dialog .wizard-footer{position:sticky; bottom:0; background:var(--paper-raised)}` with a negative bottom margin and matching padding equal to the card's bottom padding, so the row meets the dialog's edge (C14)
- [X] T044 [US5] Run `npx vitest run tests/client-admin-wizard.test.ts tests/client-card-dialog.test.ts tests/phone-sheets.test.ts tests/m3-assets.test.ts` until T038–T039 pass

**Checkpoint**: One bottom row everywhere, always reachable in the dialog.

---

## Phase 8: User Story 6 - Other ways a card opens on a phone (Priority: P3)

**Goal**: Create new poll and `?PID=` links open the dialog; a one-poll list does not auto-open on a phone; crossing 640px moves an open card (FR-020 – FR-023; C1, C8, C9).

**Independent Test**: On a phone: Create new poll → Step 1 in the dialog; load `?PID=<pid>&edit=1` → edit face in the dialog; a one-result search → no card open; switch the stubbed media query to wide with a dirty card open → the card is in its row's panel with its edits.

### Tests for User Story 6

- [X] T045 [P] [US6] Add failing tests to `tests/client-card-dialog.test.ts` (describe "other openings"): Create new poll, `?PID=` with and without `&edit=1`, a fresh list of one poll on a phone (no card) and on wide (card opens, as today), and a media-query `change` both ways with an editing, dirty card (the same controller element, the same step, `isDirty()` still true; the dialog's history entry popped when leaving the dialog)

### Implementation for User Story 6

- [X] T046 [P] [US6] In `src/public/adminList.js`: skip `revealRow` in `openLinkedPoll` and the Create new poll handler when the card went to the dialog; add `&& !phoneQuery.matches` to the one-poll auto-open in `loadList`; add a `phoneQuery` `change` listener that, when `openPid` is set, closes the dialog without dismissing (`CardDialog.close()`) and calls `showInPanel`, or hides the panel and calls `showInDialog` (R11)
- [X] T047 [P] [US6] Make the same changes in `src/public/manageList.js`
- [X] T048 [US6] Run `npx vitest run tests/client-card-dialog.test.ts tests/client-admin-creator.test.ts` until T045 passes

**Checkpoint**: All six stories complete.

---

## Phase 9: Polish & Cross-Cutting Concerns

- [X] T049 Run `npx tsc --noEmit` and `npm test`; fix any regression in the touched files only
- [X] T050 Check `git diff` for orphans the changes left (e.g. an unused `buildTopFooter` helper, unused `.is-unvisited` tokens, `aria-expanded` handling no longer reached on phones) and for comments that cite specs, tasks or requirements (Principle VI); remove only the feature's own leftovers
- [ ] T051 Walk through `specs/20261207-140613-POLL-CARD-MODAL/quickstart.md` manual checks 1–6 at 412 × 915 and 1280 × 800, and check SC-001 at a 640 × 900 layout with the header on one line: for a typical draft poll, the Step tabs, the step panel and the button row are all on screen at once at Steps 1, 2, 4, 5 and 6
- [X] T052 [P] Update `README.md`: on phones a poll's card in Manage Your Polls / Poll Administration opens over the page under the header and how it closes; every Step tab is clickable and ✓ marks complete steps; Cancel / Save / Go Live are at the card's bottom (no references to specs or other project documents)
- [X] T053 [P] Update `ARCHITECTURE.md`: the client's card dialog (`cardDialog.js`, `card-dialog-m3.css`), how the lists present a card in the dialog or the panel, its history entry, and a Mermaid state diagram of open / dismiss / close
- [X] T054 [P] Confirm no change is needed to `postman/openapi.json`, `src/public/privacy.html` (no cookie or storage key) or any server file; note it in the implementation summary
- [X] T055 [P] TWEAK01: add the read-only face's "X" (end of `.card-actions`) and "Close" button (`.card-readonly-footer`) in `src/public/manageCard.js` and `src/public/adminCard.js`, styled in `manage-card-m3.css` / `admin-card-m3.css`, closing through `deps.onClose` in `manageList.js` / `adminList.js`; tests in `tests/client-card-dialog.test.ts`
- [X] T056 [P] TWEAK02: in `buildSummary` of `src/public/manageCard.js` and `src/public/adminCard.js`, show the keywords, choices, add-choices / order, colours, how-to-vote and when-to-vote lines whatever steps are answered; tests in `tests/client-admin-wizard.test.ts`
- [X] T057 [P] TWEAK03: drop `overscroll-behavior:contain` from `.card-dialog` in `src/public/card-dialog-m3.css` so pull-to-refresh works with the dialog open; stylesheet test in `tests/client-card-dialog.test.ts`; phone check in `quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none.
- **Foundational (Phase 2)**: after Setup; blocks every story.
- **US1 (Phase 3)**: after Foundational. **US2, US3, US6** depend on US1's presenter (`showInDialog` / `closeResult`).
- **US4 (Phase 6)**: after Setup; it does not depend on US1–US3 and can run beside them.
- **US5 (Phase 7)**: T038 and T040–T042 need Setup only and can run beside US1–US3; T039 and T043 test and style the row inside the dialog, so they need Phase 2 and US1.
- **Polish (Phase 9)**: after every story.

### User Story Dependencies

- US1 → US2, US3, US6 (same list files, sequential within each list copy).
- US4 and US5 both change `buildCircles` / `renderWizard` in the card files: run US4 before US5 to avoid edit conflicts in the same functions.

### Within Each User Story

- Tests first (they fail), then the admin copy and the manage copy in parallel, then the run task.

### Parallel Opportunities

- T002, T003, T004 together.
- T009 beside T006–T008.
- In every story, the `admin*` and `manage*` tasks are [P] pairs.
- US4/US5 (card files) beside US1–US3 (list files).
- T052, T053, T054 together.

---

## Parallel Example: User Story 3

```text
Task: "T023 [US3] export AdminCard.snackbar in src/public/adminCard.js"
Task: "T024 [US3] export AdminCard.snackbar in src/public/manageCard.js"
Task: "T025 [US3] dismissOpenCard + finishCard in src/public/adminList.js"
Task: "T026 [US3] dismissOpenCard + finishCard in src/public/manageList.js"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 and Phase 2.
2. Phase 3 (US1): the card opens in the dialog on a phone; a tap outside closes the read-only face.
3. Stop and validate with quickstart check 1.

### Incremental Delivery

1. US1 → US2 → US3: the complete phone dialog (all P1).
2. US4 and US5: the every-width Step tab and button row changes (P2).
3. US6: the remaining openings and the breakpoint move (P3).
4. Polish: full test run, quickstart, README and ARCHITECTURE.md.

---

## Notes

- [P] tasks touch different files and depend on no unfinished task.
- Keep the two copies in step: after each pair, diff `adminList.js` against `manageList.js` (and the card pair) to confirm only the known differences remain.
- Commit after each phase.
