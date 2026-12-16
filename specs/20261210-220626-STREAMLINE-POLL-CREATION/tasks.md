---

description: "Task list for Streamlined Poll Creation"
---

# Tasks: Streamlined Poll Creation

**Input**: Design documents from `specs/20261210-220626-STREAMLINE-POLL-CREATION/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R24), data-model.md, contracts/ui.md (C1–C47), contracts/api.md
(A1–A10), quickstart.md

**Tests**: Included. The constitution (Principle IV, and Principle VI's "the suite is documentation") asks for them, and
research R24 lists them. Each story's tests are written first and fail before its implementation.

**Organization**: Tasks are grouped by user story so each can be implemented and tested on its own.

**Twin files**: `src/public/manageCard.js` and `adminCard.js` are near-identical, as are `manageList.js` and
`adminList.js`. A task that names "both card files" or "both list files" makes the same change in each; such tasks are
never marked [P] against each other. Most client tests load the admin twin; a task that says "and the creator's page"
adds the same assertion through `openManage` (`tests/client-admin-creator.test.ts`). Line numbers in research.md are
from commit `69716e8`; find the code by the names given. New code carries no spec, task or requirement ids in comments
(Principle VI).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US6)

## Path Conventions

- Client: `src/public/` (vanilla JS and CSS, no bundler); server: `src/`; tests: `tests/` (Vitest; jsdom via
  `tests/helpers/browser.ts`; embedded PostgreSQL via `tests/helpers/setup.ts`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Put the two new client files on both manage pages, and bring research.md in line with the four points confirmed after analysis.

- [X] T001 Create `src/public/setupChecklist.js` (an IIFE that sets `window.SetupChecklist = {}`) and an empty `src/public/setup-checklist-m3.css`
- [X] T002 In `src/public/manage.html` and `src/public/admin.html`, link `/setup-checklist-m3.css` directly after the page's card sheet (`manage-card-m3.css` / `admin-card-m3.css`) and add `<script src="/setupChecklist.js" defer></script>` directly before the page's card script
- [X] T003 [P] Add `"setup-checklist-m3.css"` to `LAYER_ORDER` (after the card sheets) and to the manage and admin entries of `PAGES` in `tests/m3-assets.test.ts`, with the check that the sheet holds only tokens and no literal font size
- [X] T004 [P] Add `setupChecklist.js` before `adminCard.js` / `manageCard.js` in the script lists of `tests/client-admin-wizard.test.ts`, `tests/client-admin-info.test.ts`, `tests/client-admin-creator.test.ts`, `tests/client-admin-invitees.test.ts`, `tests/client-admin-discard.test.ts`, `tests/client-admin-rows.test.ts`, `tests/client-admin-choices-field.test.ts` and `tests/client-card-dialog.test.ts`
- [X] T005 Add a short "Confirmed" note at the top of `specs/20261210-220626-STREAMLINE-POLL-CREATION/research.md` with the four points settled in plan.md's "Decisions After Analysis" (R3: the target is `/admin?create=1&signedIn=1`, built in three places; R11: the wordmark's colours are literals; R15: the per-message `ses` option, not headers; R19: Terraform with its own AWS key), and correct `contracts/api.md` A9 and A10, `data-model.md` and the "SES headers" bullet of the plan block in `CLAUDE.md` to match that section; this task is done before any other

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The column every wizard story reads, and the shared status functions.

**⚠️ CRITICAL**: US2, US3, US4 and US5 depend on this phase (US3, US4 and US5 through US2). US1 needs only T006–T008. US6's server tasks (T055–T063) do not depend on it.

- [X] T006 Create `src/db/migrations/025-setup-steps-seen.ts`: add `setup_steps_seen integer[]` (nullable) to `polls`, then set `'{}'` on every existing row; register it in `src/db/migrations/index.ts`
- [X] T007 Add `setup_steps_seen` to the `polls` table type in `src/db/schema.ts`, and `setupStepsSeen` to `FIELD_TO_COLUMN` and `NON_CONTENT_FIELDS` in `src/polls/store.ts`; a poll built by `createDefaultPoll` (`src/polls/service.ts`) carries `setupStepsSeen: null`; a copy made by the copy route (`insertPoll` of the copy in `src/routes/pollsApi.ts`) carries `setupStepsSeen: []`, so a copied poll is never discarded and passes each step once
- [X] T008 [P] In `src/polls/service.ts` add `mergeStepsSeen(stored, sent)` (union, only 1–6, sorted, distinct; `null` stored counts as empty) and `setupComplete(steps)` (true when the steps are exactly 1–6)
- [X] T009 [P] Write `tests/client-setup-checklist.test.ts` section "status": `SetupChecklist.statusOf({ seen, usable, valid })` returns `needs-input`, `default`, `done`, `problem` per the table in data-model.md; `SetupChecklist.reachable(n, seen, everLive)` is true for step 1, for a step whose earlier steps are all seen, and for every step when `everLive`
- [X] T010 Implement `statusOf`, `reachable`, `STATUS_WORDS` (`Needs input`, `Default`, `Done`, `Problem`) and `firstNotDone(statuses)` in `src/public/setupChecklist.js` so T009 passes

**Checkpoint**: migrations run; the suite is green.

---

## Phase 3: User Story 1 - Find Create Poll and start at once (Priority: P1) 🎯 MVP

**Goal**: one brandmark per kind of page, and every one opens the wizard on a new poll.

**Independent Test**: at 400, 600 and 1200 px, the home page's Tab Bar holds the brandmark and the header has no Create
Poll link; tapping it lands in the wizard's first step; Cancel leaves no new poll (quickstart 1).

### Tests for User Story 1

- [X] T011 [P] [US1] In `tests/client-create-poll-item.test.ts`: the header renders no `.header-nav` (C3); the Tab Bar link, its kebab copy and the menu item have `href` ending `?create=1` (`/admin?create=1` for an administrator, `/manage?create=1` for a creator) (C5); a guest's menu item links to `/login?create=1` (C6); a member without the permission keeps the greyed item (C7)
- [X] T012 [P] [US1] In `tests/phone-sheets.test.ts` and `tests/single-column-sheets.test.ts`: `.tab-create-poll` is displayed by a rule outside any media query in `header-tab-bar-m3.css`, and no sheet holds `.has-tab-bar .site-header .header-nav` (C1); update the assertions of `tests/client-home.test.ts`, `tests/client-header-fit.test.ts`, `tests/pages.test.ts` and `tests/m3-assets.test.ts` that expect the header link
- [X] T013 [P] [US1] In `tests/client-admin-rows.test.ts` and `tests/client-admin-creator.test.ts`: the manage page opened at `?create=1` removes the parameter, posts `POST /api/admin/polls` once and shows the wizard with step 1 open (C8); `#createPollBtn` has the accessible name "Create new poll", contains the wordmark, has no `btn-primary` class, and starts a new poll (C9)
- [X] T014 [P] [US1] Write `tests/polls-setup-progress.test.ts` section "discard": a new poll has `setup_steps_seen` NULL; `DELETE …/edit-session` on it answers `{ released: true, discarded: true }` and the poll is gone; the stale-session sweep does the same; a poll with `'{}'` is restored, not deleted (A1, A4, C10); a poll saved once with `/save` (no `stepsSeen` sent) holds an array and is restored, not deleted, when a later edit is cancelled; a copied poll holds `'{}'` and is not discarded
- [X] T015 [P] [US1] Write `tests/auth-create-return.test.ts` and `tests/client-login-create.test.ts`: a sign-in carrying `create: true` and no `pid` ends at `/admin?create=1&signedIn=1` for the emailed link, the verification code and OAuth (`/admin` passes a creator on to `/manage` with the query kept); the create-account link carries `create=1`; the login page opened at `?create=1` sends `create: true`; a new account that must first accept the Terms is sent to `/accept-terms?next=` holding `/admin?create=1` and arrives in the wizard after accepting (A9, C6)

### Implementation for User Story 1

- [X] T016 [US1] In `src/public/app.js`: remove `CREATE_POLL_NAV` and its insertion in `renderSiteHeader`; add `createPath(me)` beside `managePath(me)`; use it for `renderTabBarCreatePoll` and the menu's Create Poll item (a guest's is `/login?create=1`); export the mark's markup so the manage pages can fill `#createPollBtn`
- [X] T017 [P] [US1] In `src/public/header-tab-bar-m3.css` show `.tab-create-poll` at every width (the declarations now inside `@media (max-width:480px)` in `src/public/phone-m3.css`), remove the phone block's header-link rule, and remove from `header-single-row-m3.css`, `phone-m3.css` and `site.css` the rules that style only `.header-nav` or `.header-nav-link`; leave any rule another element uses
- [X] T018 [US1] Create `src/polls/editSession.ts` with `releaseOrDiscard(store, poll)`: delete the poll with `deletePoll` when its state before the edit is `INITIALIZED` and `setupStepsSeen` is null, else restore as today; call it from the release route in `src/routes/pollsApi.ts` and from `staleEditUpdateSweep` in `src/polls/sweeps.ts`; in the same task make every `/save` and `/publish` write in `src/routes/pollsApi.ts` store a non-NULL `setup_steps_seen` (`mergeStepsSeen` of the stored value and an empty list), so a draft that was saved is never discarded
- [X] T019 [US1] In both list files (`src/public/manageList.js`, `adminList.js`): extract the create button's handler as `startNewPoll()`; read `create` beside `PID` and `edit`; after the first list load, when `create=1`, remove it with `history.replaceState` and call `startNewPoll()`
- [X] T020 [US1] In both card files: after a release that answers `discarded: true`, the card closes and the list refreshes without the row (Cancel path and `pagehide` path)
- [X] T021 [US1] In `src/public/manage.html` and `admin.html` change `#createPollBtn` to `class="admin-create-btn create-poll-mark"` with `aria-label="Create new poll"` and no text; fill it with the mark from `app.js`; style `.create-poll-mark` in `src/public/setup-checklist-m3.css` (no fill, 44 px minimum block size, the Tab Bar link's focus ring), on the ground token `--tab-bar-background`: the wordmark's colours are literals in its SVG (`CREATE_POLL_WORDMARK` in `src/public/app.js`), so it keeps the ground it already has on the Tab Bar and no contrast row is added
- [X] T022 [US1] Carry `create` through sign-in: in `src/public/cardShell.js` `withSharedLink` adds `create: true` when the page has `?create=1` and no `PID`; in `src/routes/api.ts` the post-sign-in target (the function that returns `/?signedIn=1` today) returns `/admin?create=1&signedIn=1` when `create` was carried and no `pid`, and the create-account link gains `&create=1`; in `src/public/loginCard.js` the OAuth `callbackURL` is `/admin?create=1&signedIn=1` in the same case. The target is `/admin`, not `/manage`, because `/admin` is a page the terms gate covers (`PAGE_ROUTES` in `src/legal/termsGate.ts`), so a new account returns to it after accepting the Terms

**Checkpoint**: US1 works alone; the wizard itself is unchanged.

---

## Phase 4: User Story 2 - Set up a new poll with one button forward (Priority: P2)

**Goal**: the checklist, the four statuses, strict order, save on Next, Finish set-up, Go Live only when all are Done.

**Independent Test**: a new poll reaches Go Live with the primary button alone; each row left reads Done with its value;
a reload keeps values and statuses; Go Live is absent until the sixth step is left (quickstart 2).

### Tests for User Story 2

- [X] T023 [P] [US2] In `tests/polls-setup-progress.test.ts` section "save and publish": `/save` with `keepSession` writes the fields, leaves the poll `EDITING` and answers no `message`; `stepsSeen` is merged and values outside 1–6 dropped; `/save` without `keepSession` behaves as before; `/publish` of a never-published poll answers `409 setup-incomplete` with `missing` unless steps 1–6 are seen, and writes nothing; the detail and the list row carry `setupStepsSeen`; no card, tab or delta payload does (A2, A3, A5)
- [X] T024 [P] [US2] In `tests/client-setup-checklist.test.ts` section "wizard": six `li.setup-row` in order, no `.wizard-summary`, no `.wizard-steps` (C11); head shows name, value lines, `strong.setup-tag`, `data-status` (C12); one open row with `aria-expanded` (C13); a new poll's statuses (C14, C15); a later row is `aria-disabled` and does not open, a seen row does (C17); a draft with `setupStepsSeen: []` and a title reads Default (C18); a Done row whose step a later change makes invalid (a Start moved after the End) reads Problem and Go Live is withdrawn; each assertion also through the creator's page (`openManage`)
- [X] T025 [US2] In `tests/client-setup-checklist.test.ts` section "footer": Prev and the primary are in `.wizard-footer` and nothing navigates above the step (C19); the primary's labels on steps 1–5 and that it is the only `btn-header-primary` (C20); a press posts one `/save` with `keepSession: true` and `stepsSeen`, keeps the wizard open and opens the next row (C21); a failed save keeps the row open and the answers (C22); "Finish set-up" on step 6 closes every row (C23); Go Live only with six Done, "Go to: <name>" with a Problem (C24); "Finish later" saves and closes, and no button reads "Save" (C25); Cancel still asks (C26); each assertion also through the creator's page (`openManage`); a Next answered 404 (the poll was discarded while the wizard stood open) shows "This poll was discarded, so a new one was started.", posts `POST /api/admin/polls` once, and keeps every answer in the new poll's wizard
- [X] T026 [P] [US2] Rewrite the parts of `tests/client-admin-wizard.test.ts`, `tests/client-admin-info.test.ts`, `tests/client-admin-discard.test.ts`, `tests/client-admin-choices-field.test.ts` and `tests/client-admin-creator.test.ts` that expect the circles, the summary paragraph, the top Prev/Next and the Save button, to the checklist's equivalents; keep every assertion about step bodies and validation
- [X] T027 [P] [US2] Add four Required rows to `devScripts/COLOR-CONTRAST.md` (`--setup-tag-on-done` on `--setup-tag-done-background`, and the same for `default`, `needs-input`, `problem`; minimum 4.5; schemes both; why: "a set-up row's status tag"), so `tests/color-contrast.test.ts` fails until T033

### Implementation for User Story 2

- [X] T028 [US2] In `src/routes/pollsApi.ts` `/save`: accept `keepSession` and `stepsSeen`; merge the body's `stepsSeen` into the stored value (the non-NULL write itself is T018's); with `keepSession` omit `pollState` and `CLEAR_SESSION` from the write and `message` from the response. In `/publish`: accept `stepsSeen`, and refuse with `409 setup-incomplete` and `missing` when the effective state is `INITIALIZED` and `setupComplete` is false. Add `setupStepsSeen` to the admin detail and to `adminListRow`
- [X] T029 [US2] In `src/public/setupChecklist.js` add `render({ rows, openStep, statuses, reachable, onOpen, body })`: builds `ol.setup-list > li.setup-row[data-status]` with `button.setup-row-head` (`span.setup-row-name`, `span.setup-row-value` lines, `strong.setup-tag` with the status word, a `span.setup-row-problem` when given), `aria-expanded`, `aria-disabled` for unreachable rows, and the open row's `div.setup-row-body`; scrolls an opened head into view
- [X] T030 [US2] In both card files add `settingsRows(state)` returning six `{ n, name, valueLines }` from the existing phrase helpers (`howPhrase`, `whenPhrases`, `buildColorsSummaryLine`, the who sentences, the choices list with `SUMMARY_CHOICES_NAMED`), and `stepUsable(n)` / `stepValid(n)` from `titleIsSet`, `choicesProblem`, `duplicateMessage`, `scheduleProblem`, with a one-line problem text per step
- [X] T031 [US2] In both card files replace the wizard's summary, `buildCircles` and the panel's top bar: `renderWizard` draws status, `SetupChecklist.render(…)` with the open step's body from `buildStep1` … `buildStep6`, the review note, the footer; `wizard.seen` comes from `setupStepsSeen`; remove `wizardSaved`, `keepWizardProgress`, `hasSavedProgress`, `answered`, `visited`, `summaryPart`, `buildSummary` and `buildCircles`
- [X] T032 [US2] In both card files rebuild `buildFooter` for a never-published poll: Cancel, "Finish later" (today's `saveWizard`, sending `stepsSeen`), Prev, and one primary whose label and action follow research R9 (`Next: <short name>` → save with `keepSession`, add the step to `seen`, open the next row; "Finish set-up" on step 6; "Go to: <short name>"; Go Live through `publishWizard`, sending `stepsSeen`); on a failed save keep the row open and show the reason in a footer notice line; when a save answers 404, create a new poll, carry the answers and the open step over to its wizard, and say so in the footer notice line
- [X] T033 [US2] Add the eight `--setup-tag-*` tokens to the Light and Dark blocks of `src/public/m3-tokens.css` (starting values in research R21, adjusted until T027's rows pass), and write the rows', tags', bodies' and footer's rules in `src/public/setup-checklist-m3.css`, with the phone layout of the footer in `src/public/phone-manage-m3.css` and `phone-admin-m3.css`; remove the circles', summary's and top bar's rules from `manage-card-m3.css` and `admin-card-m3.css`

**Checkpoint**: a new poll is set up end to end with the checklist; the read view still shows its old sentences.

---

## Phase 5: User Story 3 - Read settings as a list, and pick up where you left off (Priority: P3)

**Goal**: the same six rows on every poll's read view, Continue set-up, and free-order editing of a live poll.

**Independent Test**: the read views of an unfinished, a live and an ended poll show the list; Continue set-up reopens
at the first row not Done; an edit of a live poll changes nothing for voters until Save changes (quickstart 3).

### Tests for User Story 3

- [X] T034 [P] [US3] Write `tests/client-setup-read-view.test.ts`: the read view shows six rows with values and no `.wizard-summary`, for `INITIALIZED`, `OPEN` and `CLOSED` polls (C28); a row with a changeable field is a button that opens the wizard at that row, others are plain (C29); "Continue set-up" opens the first row that is not Done, including a Default row; no `.card-publish-step-lead`; Go Live when all are Done (C30); a live poll opens with six Done rows, all reachable, Next and Prev send no request, and the footer is Cancel, Prev, Next, "Save changes" (C27); the read view's rows and the wizard's rows show the same value lines for the same poll; each assertion also through the creator's page (`openManage`)
- [X] T035 [P] [US3] In `tests/polls-admin-wizard.test.ts`: while a live poll is `EDITING`, the voter-facing projection is unchanged until `/publish`

### Implementation for User Story 3

- [X] T036 [US3] In both card files, `renderReadOnly` draws `SetupChecklist.render` with `settingsRows(pollAnswers())`, no open row, and `onOpen: n => requestEdit(n)` only for rows where `canOpenEditor()` and `canChange` holds for a field of that step; remove `readOnlyPart` and the phone's brief summary
- [X] T037 [US3] In both card files replace `buildPublishStep` and `nextPublishStep`: one `button.card-continue-setup` "Continue set-up" that calls `requestEdit(SetupChecklist.firstNotDone(…))`, or the existing Go Live button when every row is Done; `rowStateWords` adds ". Last step: (Go Live)" only when every row is Done
- [X] T038 [US3] In both card files, for a poll that has gone live: every row reachable and Done or Problem; `buildChangesFooter` builds Cancel, Prev, Next (ghost, opening the neighbouring row without a request) and "Save changes" as today

**Checkpoint**: the summary paragraph is gone everywhere.

---

## Phase 6: User Story 4 - Understand each step without help (Priority: P4)

**Goal**: questions as headings, the usual option labelled, optional fields marked, rare settings folded.

**Independent Test**: read all six steps (quickstart 4).

### Tests for User Story 4

- [X] T039 [P] [US4] Write `tests/client-setup-wording.test.ts`: the six headings (C31); exactly one `span.setup-usual` per setting, on the option pre-set for the viewer, for an administrator and for a creator (C32); "Optional" on subtitle, notes, Link Preview Message, Custom Email Message (C33); "More options" holds the listed settings, has `aria-expanded`, is open when a folded setting differs from its default, and the row's value lines show folded settings while it is closed (C34); every (?) button still opens its text (C35)

### Implementation for User Story 4

- [X] T040 [US4] In both card files add `question` to each entry of `WIZARD_STEPS` and use it as the open row's heading in place of `"Step n · name"`; update the headings the tests of `tests/client-admin-info.test.ts` pin
- [X] T041 [US4] In both card files add the "Most polls use this" label to the option builders of steps 1, 3, 4, 5 and 6, on the option equal to the default `createDefaultPoll` gives this viewer, and "Optional" to the four optional fields
- [X] T042 [US4] In both card files add `moreOptions(stepNumber, children, differsFromDefault)` (a `button.setup-more` with `aria-expanded` and a region) and move into it: step 1, the Link Preview Message, the Custom Email Message and `buildVotersSwitch`; step 3, `buildEnteredOrderSwitch` and `buildAddChoicesSwitch`; step 4, the colours; style it in `src/public/setup-checklist-m3.css`

**Checkpoint**: wording done; no behaviour of a setting changed.

---

## Phase 7: User Story 5 - Invite people while setting up the poll (Priority: P5)

**Goal**: the Invitees panel inside step 1, and a Go Live that says how many it invites.

**Independent Test**: add addresses in step 1, see the count on Go Live, and get asked when nobody is invited
(quickstart 5).

### Tests for User Story 5

- [X] T043 [P] [US5] Write `tests/client-setup-invitees.test.ts`: the panel is inside step 1 under "Only people you invite" and absent for other options (C36); the line about when emails go out, with the date for a scheduled poll (C37); Invite on a never-published poll first posts `/save` with `keepSession`, then `{ add }`, and the invitees read Waiting with no mail captured (C38); "Go Live and invite 3" (C39); with nobody invited, Go Live asks, "Invite people" opens row 1, "Go Live anyway" publishes (C40); a poll that is not invitation-only shows no panel and a plain Go Live; changing the audience away from "Only people you invite" keeps the invitees (no request removes them), and choosing it again shows the same list
- [X] T044 [P] [US5] Update `tests/client-admin-invitees.test.ts` for the panel's new place in the wizard

### Implementation for User Story 5

- [X] T045 [US5] In both card files move `inviteesPanel()` from after the step panel into step 1's body under the invite option; for a never-published poll make its Invite action save step 1 with `keepSession` before posting `{ add }`; for a live poll whose stored audience is not invitation-only show the line "Save this change, then invite people."
- [X] T046 [US5] In both card files add the "when emails go out" line under the box (from the poll's state and start date), and make the Go Live label "Go Live and invite N" for an invitation-only poll with invitees; with none, ask through `window.DiscardDialog.ask` ("Nobody is invited yet", "Invite people", "Go Live anyway") before `publishWizard`

**Checkpoint**: inviting is part of the wizard; statuses still read as before.

---

## Phase 8: User Story 6 - See what became of each invitation (Priority: P6)

**Goal**: seven statuses with counts, failed addresses first with Fix, delivery results and "Seen" from the mail
service, and no further invitation to an address that complained.

**Independent Test**: feed events with `npm run email-event` and watch each invitee's status, the counts and the list
row (quickstart 6).

### Tests for User Story 6

- [X] T047 [P] [US6] Write `tests/invitations-status.test.ts`: `statusOf` for every row of data-model.md's table, including that Opened and Voted outrank a bounce or complaint; `counts` sum to `invitationCount`; `pendingSend` for each `when`; invitees ordered failed first then by position; `acceptedCount` is opened plus voted (A5, A6); the list row's `invitationCounts` equal the invitee list's `counts`; no card, tab or delta payload carries a delivery result, a Seen time or invitation counts
- [X] T048 [US6] In `tests/invitations-status.test.ts` section "declines and fix": a declined address is refused on add with outcome `declined` while the others are added; resend answers `409 declined`; the sender skips a Waiting declined row; Fix refusals (`not-failed`, `invalid`, `duplicate`, `banned`, `not-launched`, `declined`); a successful Fix keeps position and count, clears the send and token columns, remembers the old address in `invitation_history`, sends at once when `OPEN` and counts against the daily cap (A7); a Fix made at the daily email limit answers `200` with the row fixed and Waiting and `pendingSend.when` equal to `daily-limit`
- [X] T049 [P] [US6] Write `tests/sns-signature.test.ts`: a message signed by a test key verifies; a changed field, a certificate URL on another host or scheme, and a missing field do not; the certificate is fetched once and cached
- [X] T050 [P] [US6] Write `tests/email-events.test.ts` with an injected verifier: 404 without the setting; 400 for another topic, bad JSON and an oversized body; 403 when the verifier refuses; a subscription confirmation fetches the `SubscribeURL` only on an SNS host; Delivery, permanent Bounce, transient Bounce, Complaint and Open each have the effect in A8; a complaint for an unknown tag still declines the address; Delivered never overwrites Bounced; an unknown tag answers 200 and writes nothing; no log line holds a full address; a message for another topic never reaches the verifier; requests over the per-IP limit answer 429
- [X] T051 [P] [US6] In `tests/mailer.test.ts` and `tests/invitations-send.test.ts`: with both settings set, the `SendEmailCommand` of an invitation (first send, resend, after Fix) has `ConfigurationSetName` equal to the setting and `EmailTags` `[{ Name: "invitation", Value: <32 hex> }]` equal to the row's `delivery_ref`, and a sign-in email's command has neither; with neither setting, no command has them (A10)
- [X] T052 [P] [US6] In `tests/config.test.ts`: exactly one of the two settings stops the app; either with `ENV_EMAIL_TRANSPORT` not `ses` stops the app; both or neither load
- [X] T053 [P] [US6] Write `tests/client-invitee-status.test.ts`: chip text and `data-status` for the seven statuses and the four reasons (C41); `ul.invitee-counts` shows only counts above zero, they add up, and Seen is followed by "at least" (C42); failed rows first with Fix and Resend, Resend unavailable with its reason for a decline or complaint (C43); Fix's inline field, success on the same row, refusal with reason (C44); the pending line for each `when` (C45); the list row's counts (C46)
- [X] T054 [P] [US6] In `tests/privacy-minimization.test.ts` and `tests/legal-pages.test.ts`: the `#invitations`, `#tracking` and `#retention` phrases of C47, and `PRIVACY_UPDATED` later than `2026-11-06`; update `tests/invitations-api.test.ts`, `tests/invitations-store.test.ts` and `tests/client-admin-invitees.test.ts` for the renamed statuses

### Implementation for User Story 6

- [X] T055 [US6] Create `src/db/migrations/026-invitation-delivery.ts` per data-model.md (five columns on `poll_invitations` with a partial unique index on `delivery_ref`, the table `invitation_declines`); register it in `src/db/migrations/index.ts`; add the types to `src/db/schema.ts`
- [X] T056 [P] [US6] In `src/config.ts` add the optional `ENV_SES_CONFIGURATION_SET` and `ENV_EMAIL_EVENTS_TOPIC_ARN` with the both-or-neither and `ses`-only rules, and add them to `.claude/rules/environment.md`, `launch.json.example` and `devScripts.example/launch-dev.ps1` (commented, unset)
- [X] T057 [P] [US6] Create `src/invitations/declines.ts`: `isDeclined(db, emailKeys)` and `declineAddresses(db, addresses)` (keys by `emailKeyOf`, insert-if-absent)
- [X] T058 [US6] In `src/invitations/invitations.ts`: the new `InviteeStatus`, `statusOf` and `statusReason`; the decline join in `listInvitees`; `counts`, `pendingSend`, `canFix` and the failed-first order; `resendBlockedReason` refuses a decline or complaint first; `addInvitees` gains the `declined` outcome; `invitationCounts()` replaces `acceptedCounts()`; add `fixInvitee(db, pid, email, to)` per research R20, calling `forgetTabs` after commit
- [X] T059 [US6] In `src/email/mailer.ts` let `send()` take an optional `ses` object and pass it to `sendMail` as the message's `ses` option (nodemailer's SES transport copies its keys onto the `SendEmailCommand`); in `src/invitations/sender.ts` write a fresh `delivery_ref` when a send is claimed (and clear `delivery_result`, `delivery_reason`, `delivery_at`, `seen_at`), pass `{ ConfigurationSetName, EmailTags: [{ Name: "invitation", Value: delivery_ref }] }` when the settings are set, and skip Waiting rows whose address has declined
- [X] T060 [P] [US6] Create `src/email/snsSignature.ts`: `verifySnsMessage(message, fetchCertificate)` (certificate URL must be `https://sns.<region>.amazonaws.com/…pem`; canonical string per message type; `SignatureVersion` 1 and 2; certificates cached in memory)
- [X] T061 [US6] Create `src/invitations/delivery.ts` with `recordDeliveryEvent(db, event, deps)` per research R17 (idempotent updates, `forgetTabs` after commit, one masked log line)
- [X] T062 [US6] Create `src/routes/emailEvents.ts` (`POST /api/email-events` per A8, with `express.text({ type: "*/*", limit: "150kb" })` on this route only and the verifier taken from the app context) and mount it in `src/server.ts`; make the verifier injectable through `startTestContext` in `tests/helpers/setup.ts`; compare `TopicArn` before any signature work, and limit the route per IP with `consumeRateLimit` (a new `RATE_LIMITED` entry in `src/auth/auth.ts`), answering 429 over the limit
- [X] T063 [US6] In `src/routes/pollsApi.ts`: the invitee routes return the new fields; `POST …/invitees` accepts `{ fix }` with A7's answers and sends in the background when `OPEN`; `adminListRow` carries `invitationCounts` for invitation-only polls; a Fix made at the daily email limit answers `200` and leaves the row Waiting
- [X] T064 [US6] In both card files: chips from the new statuses with the reason text; `ul.invitee-counts` above the list; the pending line; "Fix" in the row's menu when `canFix`, with an inline field (the pattern of the `invitee-confirm` strip) posting `{ fix }`; "Invitation Count" and "Accepted Count" replaced by the counts; chip rules by `data-status` in `manage-card-m3.css` and `admin-card-m3.css`, the counts' rules in `setup-checklist-m3.css`
- [X] T065 [US6] In both list files show an invitation-only poll's counts on its row (`span.admin-result-invitations`, for example "12 invited · 3 voted · 1 couldn't deliver")
- [X] T066 [P] [US6] Create `devScripts/email-event.ts` (`npm run email-event -- <pid> <address> delivered|opened|bounced|complaint`, calling `recordDeliveryEvent` against the development database), add the script to `package.json` and `!devScripts/email-event.ts` to `.gitignore`; an invitee that was never sent is first given a `delivery_ref`
- [X] T067 [P] [US6] Update `src/public/privacy.html` (`#collect`, `p#invitations`, `#tracking`, the `#retention` table) per research R22 and set `PRIVACY_UPDATED` in `src/legal/version.ts` to the date this task is done; the `#retention` row for declined addresses says an address is erased on request
- [X] T068 [P] [US6] Create `infra/email-events.tf` (the `aws` provider, the SES configuration set, the SNS topic, its HTTPS subscription to the app's `/api/email-events`, the event destination for Delivery, Bounce, Complaint and Open, never Click); the provider uses its own key, variables `aws_admin_access_key_id` and `aws_admin_secret_access_key` in `infra/variables.tf`, set in the git-ignored `infra/secrets.auto.tfvars` and named in `infra/secrets.auto.tfvars.example` (the sending key `ses_access_key_id` is not widened); pass the two settings in `infra/app.tf`

**Checkpoint**: every story is in place.

---

## Phase 9: Polish & Cross-Cutting Concerns

- [X] T069 [P] Update `postman/openapi.json`: `/save` and `/publish` bodies and the `setup-incomplete` answer, the release answer, `setupStepsSeen` and `invitationCounts`, `Invitee` and `InviteeList`, the `{ fix }` body and answers, `POST /api/email-events`, and `create` on the sign-in bodies
- [X] T070 [P] Run `npm run build && npm run test:built`: `setupChecklist.js` and `setup-checklist-m3.css` survive the asset transform and both manage pages reference the built files
- [X] T071 Run `npx tsc --noEmit` and `npm test`; fix what fails; remove dead code left by the removed summary, circles and header link in the sheets and both card files
- [ ] T072 Walk `quickstart.md` sections 1–6 by hand in both colour schemes at 400, 600 and 1200 px, as an administrator and as a creator
- [X] T073 Update `README.md` ("Create new poll", "Who can vote", "Help icons", "Editing a poll", "Inviting people" and the header description): the brandmark's places, the checklist and its statuses, the one forward button, Continue set-up, invitees in step 1, the seven invitation statuses, Fix; no reference to other project documents
- [X] T074 Update `ARCHITECTURE.md`: the delivery-event path (SES configuration set → SNS → `POST /api/email-events` → `recordDeliveryEvent`), the two settings, the discard rule for never-saved polls; and how a declined address is erased on request, by hand: `DELETE FROM invitation_declines WHERE email_key = <the address's emailKey>`
- [X] T075 Update `CLAUDE_COMPLETE.md` with this feature's decisions, and add to `CLAUDE.md`'s cross-feature invariants: a delivery event never lowers the site's own Opened or Voted; only invitation emails name the SES configuration set and tag, and click tracking is never enabled; invitations consult `invitation_declines`, sign-in email never does

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none.
- **Foundational (Phase 2)**: after Setup. T006–T008 block US1's discard rule and all of US2; T009–T010 block US2, US3.
- **US1 (Phase 3)**: after T006–T008.
- **US2 (Phase 4)**: after Phase 2. Independent of US1.
- **US3 (Phase 5)**: after US2 (it reuses `settingsRows` and the checklist).
- **US4 (Phase 6)**: after US2 (it changes the step bodies the checklist hosts).
- **US5 (Phase 7)**: after US2; best after US4 (both touch step 1's body).
- **US6 (Phase 8)**: server tasks T055–T063 need nothing but Phase 1; T064 is best after US5 (the panel's place).
- **Polish (Phase 9)**: after the stories that are being released.

### Within Each User Story

- Tests first, failing; then server, then shared client, then the twin files, then sheets.
- Tasks that name "both card files" run one after another, never in parallel.

### Parallel Opportunities

- Setup: T003, T004 together.
- US1: T011–T015 together; T017 beside T016.
- US2: T023, T024, T026, T027 together; T025 after T024 (same file).
- US6: T047 and T049–T054 together, T048 after T047 (same file); then T056, T057, T060, T066, T067, T068 together while T055 → T058 → T059 → T061 → T062 → T063 run in order.
- US6's server work can proceed beside US2–US5's client work.

---

## Parallel Example: User Story 6

```text
Tests together:    T047  T049  T050  T051  T052  T053  T054     (T048 after T047: same file)
Then together:     T056 (settings)   T057 (declines)   T060 (signature)   T066 (dev script)   T067 (privacy)   T068 (infra)
In order:          T055 → T058 → T059 → T061 → T062 → T063 → T064 → T065
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1, then T006–T008 of Phase 2.
2. Phase 3. Stop and validate with quickstart section 1: Create Poll is found and starts in one tap.

### Incremental Delivery

1. US1: the brandmark and the direct start.
2. US2: the checklist wizard. This is the release the testers' sessions asked for.
3. US3 and US4: the read view and the wording.
4. US5: invitees in step 1.
5. US6: invitation status. It needs the production mail set-up (T068) and changes the privacy page (T067), which asks
   every account to accept the Terms again; it can be released on its own date.

### Notes

- A task is done when its tests pass and `npx tsc --noEmit` is clean.
- Commit after each task or logical group; do not commit `infra/secrets.auto.tfvars`.
