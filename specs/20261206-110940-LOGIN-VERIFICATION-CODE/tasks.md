---

description: "Task list for Log In With a Verification Code"
---

# Tasks: Log In With a Verification Code

**Input**: Design documents from `specs/20261206-110940-LOGIN-VERIFICATION-CODE/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R14), data-model.md, contracts/api.md (A1–A5), contracts/ui.md
(C1–C19), contracts/email.md (E1–E3), quickstart.md (Q1–Q16)

**Tests**: included — the constitution (IV, VI) treats the suite as the definition of done, and research R14 names the
suites. Within each story, write the tests first and see them fail.

**Organization**: by user story. US2 (the emails) comes before US1 because the code must be in the email before it can
be entered; both are P1.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1–US5 from spec.md

---

## Phase 1: Setup

- [X] T001 Bring `origin/voting2` into `login-code` with `git merge --ff-only origin/voting2` (research R1), then run `npm test` and `npx tsc --noEmit` to record a green baseline; every later path and string is as on `voting2` (repository root)

---

## Phase 2: Foundational (blocks every story)

**Purpose**: issue a code with every log in email and create-account email, stored as data-model.md describes.

- [X] T002 [P] Write `tests/login-codes.test.ts`: `generateLoginCode` gives six digits (zero-padded); `storeLoginCode` writes identifier `login-code:<hashToken(binding)>` with a value starting `{"loginCode":` and no readable code; `findLoginCode` returns null when expired, when the `linkId` row is missing or expired, or after 5 tries; `codeMatches` is true only for the right code and binding; `recordWrongTry` increments under a row lock and deletes the row on the 5th; `supersedeLoginCodes` removes an address's rows and the binding's row; `supersedeLoginLinks` leaves code rows alone
- [X] T003 Create `src/auth/loginCodes.ts` with `generateLoginCode` (`crypto.randomInt`), `loginCodeMac` (HMAC-SHA256 with the auth secret over `hashToken(binding) + ":" + code`, research R6), `storeLoginCode`, `supersedeLoginCodes` (LIKE on `{"loginCode":<JSON address>` escaped as `createAccountLinks.ts` does), `findLoginCode` (validity rules 1–3 of data-model.md), `codeMatches` (`timingSafeEqual`), `recordWrongTry` (transaction, `SELECT … FOR UPDATE`, delete at 5), `deleteLoginCode`; make T002 pass
- [X] T004 [P] Add `createAccountIdentifier(token)` (the `create-account:` + `hashToken` identifier) and `useCreateAccountRow(db, identifier)` to `src/auth/createAccountLinks.ts`, reusing them inside the existing functions without changing their behaviour
- [X] T005 In `src/auth/auth.ts`: `sendMagicLink` — when `metadata.code` and `metadata.bind` are strings, call `storeLoginCode` with `kind: "login"`, `linkId: hashToken(token)`, the metadata's `stay`/`pid`/`tab` and the link's expiry, before mailing; pass the code to `mailer.sendLoginLink(email, url, code)`; the `metadata.mint` path stores nothing. Add `RATE_LIMITED.verifyCode = "/verify-code"` and its custom rule `{ window: emailRateLimit(config).window, max: VERIFY_CODE_CHECKS_PER_WINDOW }` with the constant 10 (research R7)
- [X] T006 In `src/routes/api.ts` `issueLoginLink`: call `supersedeLoginCodes`, generate the code, add `code` to the magic-link metadata (research R5). In the no-account branch of `POST /api/auth/request-login-link`: generate a binding, supersede codes, issue the create-account token, `storeLoginCode` with `kind: "create"`, `linkId: createAccountIdentifier(token)`, set the `signin_binding` cookie (research R11), and pass the code to `mailer.sendCreateAccountInvitation(email, url, code)`; the honeypot branch is unchanged
- [X] T007 [P] Add `POST /api/auth/verify-code` and `GET /api/auth/verify-code/pending` to `ALLOWED_API` in `src/legal/termsGate.ts`

**Checkpoint**: every send writes a code row; nothing reads it yet.

---

## Phase 3: User Story 2 — The new emails (P1)

**Goal**: both emails show the code under the heading, no button, one link line (contracts/email.md).

**Independent Test**: request each email and compare it with E1/E2/E3 (quickstart Q2).

- [X] T008 [P] [US2] Update `tests/email-layout.test.ts`: E1 and E2 subjects, preheaders, headings, code block directly under the heading with the copy line, paragraph, link line as an `<a href>`, closing, no button, footer Privacy/Terms links present, the code absent from subject and preheader, the plain-text order of E3; other messages unchanged
- [X] T009 [P] [US2] Update `tests/mailer.test.ts` and `tests/fixtures/email-messages-before-heading-line-2.json` for `sendLoginLink(to, url, code)` and `sendCreateAccountInvitation(to, url, code)`
- [X] T010 [US2] In `src/email/templates.ts`: add `code?: string` and `link?: { label: string; url: string }` to `LayoutInput`; render the code block right after the `<h1>` (32px, bold, letter-spaced, selectable as one word) followed by "Copy this code into the CrowdPoll.vote log in page."; render the link line as normal-size text with an `<a href>`; show `policyLinksHtml` when `action || link`; text part per E3; rewrite `loginLinkMessage(url, code, logoOrigin?)` and `createAccountMessage(url, code, logoOrigin?)` to E1/E2 with `code` and `link`, no `action`
- [X] T011 [US2] In `src/email/mailer.ts`: `sendLoginLink(to, url, code)` and `sendCreateAccountInvitation(to, createAccountUrl, code)` pass the code to the templates; make T008–T009 pass

**Checkpoint**: emails match contracts/email.md.

---

## Phase 4: User Story 1 — Log in with the code (P1) 🎯 MVP

**Goal**: an existing account logs in by entering the code in the same tab (contracts/api.md A3/A4, ui.md C1–C11, C13).

**Independent Test**: quickstart Q1, Q3–Q7, Q10, Q13.

- [X] T012 [P] [US1] Write `tests/login-code.test.ts` (supertest): a send then `POST /api/auth/verify-code` with the emailed code logs in (session cookie, `signin_binding` cleared, redirect with `PID`/`tab` and the stay choice applied); wrong code → 400 `wrong-code`, 5th → `code-expired` and the right code refused after; expired row → `code-expired`; using the link first → `code-expired`; using the code first → the link redirects to `?error=invalid-link`; a second send → the first code refused; no or another browser's cookie → `code-expired`; a correct code for a `kind: "create"` row → `code-expired` (until T024); foreign `Origin` → 403; the 11th check in a window → 429; allowlist refusal → 403; `pending` → 200 `{email}` while valid, 404 otherwise; `oauth` mode → 404 for both routes; no log line contains the code
- [X] T013 [P] [US1] Write `tests/client-code-entry.test.ts` (jsdom): C1–C6 — attributes, non-digits dropped, `123 456` and `123-456` give `123456`, boxes mirror digits, `onComplete` called once at six digits and not while busy, `clear`, `showError`, `setBusy`
- [X] T014 [P] [US1] Write `tests/client-login-code.test.ts` (jsdom): C8 after a 200 send (status, entry placed after the Email address input, hint hidden, **Send again**, focus); C9; C10; C11 for redirect, `wrong-code`, `code-expired`, 429, not-launched, network failure; C13 restore on a 200 `pending` without calling `HumanCheck.gate`, the gate on 404; **Send again** from a restored card refused with `challenge-required` → the gate
- [X] T015 [US1] In `src/routes/api.ts` add `POST /api/auth/verify-code` (`nativeOnly`): same-origin check, consume `RATE_LIMITED.verifyCode` (429 via `respondRateLimited`), read the binding cookie, `findLoginCode`, normalise the body's code (drop spaces/dashes), `codeMatches` or `recordWrongTry` → A3 rows 2–3; `isAllowed` → row 4; for `kind: "login"`: `deleteLoginCode`, `mintLoginToken(email)`, `completeSignIn(req, res, token, row.stay, row.pid, row.tab)` → `{redirect}`; for `kind: "create"` answer A3 row 2 (`code-expired`) and leave the row, until T024 replaces it; masked logs as in A3; make T012's login cases pass
- [X] T016 [US1] In `src/routes/api.ts` add `GET /api/auth/verify-code/pending` (`nativeOnly`, `Cache-Control: no-store`): `200 {email}` for a valid row of the binding cookie, else `404`
- [X] T017 [P] [US1] Create `src/public/codeEntry.js` exposing `window.CodeEntry.create({ onComplete })` per C1–C6 (one input over six presentational boxes, help text "Paste or type the 6 digit verification code from the email here.", error line `role="alert"`, hourglass while busy); make T013 pass
- [X] T018 [P] [US1] Create `src/public/code-entry-m3.css` per C19 (M3 tokens only, no literal font sizes); add it to `LAYER_ORDER` after `human-check-m3.css` and to the `login.html` and `create-account.html` entries in `tests/m3-assets.test.ts`; link it and `codeEntry.js` (before `loginCard.js` / `createAccountCard.js`) in `src/public/login.html` and `src/public/create-account.html`
- [X] T019 [US1] In `src/public/loginCard.js`: after a 200 send show the code entry per C8 (after the field error), hide the hint, relabel the action **Send again** without settling it; C9 clears the entry; C10 on address input, restoring the action's label from the one constant that holds it (T028 changes only its value); C11 handling via `POST /api/auth/verify-code` with `CardShell` same-origin `fetch`; C13 `pending` call on load in native modes, before `HumanCheck.gate` (on 200 draw the restored card without the gate; **Send again** keeps the existing `refused` → `gated()` path); make T014 pass
- [X] T020 [US1] Update `tests/signin-binding.test.ts`: the create-account invitation now sets `signin_binding` (research R11), the honeypot still sets none

**Checkpoint**: MVP — an existing account logs in with the code; the link still works.

---

## Phase 5: User Story 3 — Create an account with the code (P2)

**Goal**: a correct code for a new address opens the Create Account step; agreement creates the account (A3 rows 5–7, C12).

**Independent Test**: quickstart Q8, Q9.

- [X] T021 [P] [US3] Extend `tests/login-code.test.ts`: `kind: "create"` correct code without Terms → 200 `{step: "create-account", email: <masked>, termsVersion}` and nothing used up (the same code works again; `pending` still 200); with `acceptedTerms` + current version → account created with agreement recorded, logged in, create-account link then invalid; stale `termsVersion` → `terms-required`; an address that gained an account meanwhile → logged in; the create-account link used first → `code-expired`
- [X] T022 [P] [US3] Extend `tests/client-login-code.test.ts`: C12 — the step replaces the card body with "Create your account as <masked>", the Terms box, **Create Account** enabled only when ticked; posting sends `{code, acceptedTerms: true, termsVersion}`; an error returns to the code entry with the message
- [X] T023 [US3] In `src/routes/api.ts` extract the shared tail of `createAccountFromLink` (rate limit, `isAllowed`, create the user if the email key has no account, `recordAgreement`, end any session, mint, `completeSignIn`) into `finishCreateAccount(req, res, link, useLink)` with `useLink` using up the create-account row, and call it from `createAccountFromLink` unchanged in behaviour (`tests/create-account-link.test.ts` stays green)
- [X] T024 [US3] In `POST /api/auth/verify-code` handle `kind: "create"`, replacing T015's interim `code-expired` answer: no Terms and no account for the key → row 5; stale version → row 6; otherwise `finishCreateAccount` with `useCreateAccountRow(db, row.linkId)` and `deleteLoginCode`; make T021 pass
- [X] T025 [US3] Add `window.CodeEntry.createStep` (C1, C12) to `src/public/codeEntry.js`, using `CardShell.termsBox` and an action, and in `src/public/loginCard.js` render it on `{step: "create-account"}`; make T022 pass

**Checkpoint**: newcomers finish in the same tab.

---

## Phase 6: User Story 4 — The Create Account page uses the code (P3)

**Goal**: C14–C16.

**Independent Test**: quickstart Q11, Q15, Q16.

- [X] T026 [P] [US4] Write a new jsdom suite `tests/client-create-account-code.test.ts`: after a 200 **Create Account** the status reads "Check your inbox for your 6 digit code." and the code entry appears after the Terms box; a correct code redirects; `pending` 200 on load restores it without calling `HumanCheck.gate`; a restored code answering `{step: "create-account"}` draws the C12 step
- [X] T027 [US4] In `src/public/createAccountCard.js` (form mode only): subtitle C14; on success show the code entry per C15 reusing the C11 handling; `pending` on load before `HumanCheck.gate` per C16; on `{step: "create-account"}` draw the step with `CodeEntry.createStep` (C15); make T026 pass

---

## Phase 7: User Story 5 — Consistent wording (P3)

**Goal**: C7, C17, C18.

**Independent Test**: open `/login` in `both` and `native` modes, `/create-account`, `/privacy`, and the cookie banner.

- [X] T028 [US5] In `src/public/loginCard.js` apply C7: button **Send Log in email** (the value of the label constant T019 restores from), both-mode subtitle second line "or enter your email address and we will send you a Log in email.", email-only subtitle "We will send you a Log in email.", hints "…and we will send you an email to create your account."; update `tests/client-login-card.test.ts`, `tests/client-not-launched.test.ts`, `tests/client-honeypot.test.ts`, `tests/client-login-pid.test.ts` and `tests/pages.test.ts` where they pin the old strings
- [X] T029 [P] [US5] Apply C17 in `src/public/privacy.html` (the `signin_binding` row) and `src/public/app.js` (the cookie banner sentence); update `tests/legal-pages.test.ts` and `tests/cookie-use-list.test.ts` if they pin the text; leave C18's strings unchanged

---

## Phase 8: Polish & Cross-Cutting

- [X] T030 [P] Describe `POST /api/auth/verify-code` (A3, every response row) and `GET /api/auth/verify-code/pending` (A4) in `postman/openapi.json`, and note on `/api/auth/request-login-link` that both branches set `signin_binding`; keep `tests/openapi-contract.test.ts` green
- [X] T031 [P] Update `README.md`: the login email and create-account email carry a code and a link (section around line 620), how the code is used (around line 637), the "email login link" wording of the `ENV_SIGNIN_METHOD` row
- [X] T032 [P] Check the code-entry colours against `devScripts/COLOR-CONTRAST.md` in Light and Dark; add any new Required pair there and keep `tests/color-contrast.test.ts` green
- [ ] T033 Run `npx tsc --noEmit` and `npm test`; walk quickstart Q1–Q16 in a dev server (Q14 on a phone)
- [X] T034 After T033, update the "Email and login links" section of `ARCHITECTURE.md` (constitution, Documentation Deliverables): the code row in `verification` and its `linkId` tie to the link row, `POST /api/auth/verify-code` and `GET /api/auth/verify-code/pending`, the card restoring before the human check, the Create Account step, and a Mermaid sequence diagram from **Send Log in email** to the code logging in; keep the rest of the file as it is
- [X] T035 TWEAK02: four-character codes (a–z and 2–9 without `0`, `o`, `1`, `l` and `i`) in place of six digits: `generateLoginCode`, `normalizeLoginCode` and `codeMatches` in `src/auth/loginCodes.ts`, the verify-code route in `src/routes/api.ts`, four upper-case boxes in `src/public/codeEntry.js` and `code-entry-m3.css`, the code in upper case in `src/email/templates.ts`, "Check your inbox for your code." in `loginCard.js` and `createAccountCard.js`; the suites of T002, T007, T013, T014, T026, `email-layout` and `mailer` updated
- [X] T036 TWEAK04: the code entry's help text reads "Type or Paste the verification code from the email here." in `src/public/codeEntry.js`, `tests/client-code-entry.test.ts`, `spec.md` (User Story 1, FR-019) and `contracts/ui.md` (C1)
- [X] T037 TWEAK05: the Log in card's **Send Log in email** under the Email address field in a `.login-send` slot, full width with round ends, the both-mode hint "To create an account, use one of the provider buttons above to create," / "OR enter …", after a send the status under the field and **Send again** beside the boxes, the help text within the boxes' width, no gap above Stay logged in (the stray `.card-shell-bo` removed): `src/public/loginCard.js`, `card-shell-m3.css`, `code-entry-m3.css`; `tests/client-login-card.test.ts`, `tests/client-login-code.test.ts`, `tests/helpers/code-pages.ts`; `spec.md` (User Story 1, FR-018, FR-020), `contracts/ui.md` (C7, C8, C19)
- [X] T038 TWEAK06: the both-mode hint's second line reads "To Create an Account, use one of the provider buttons above." in `src/public/loginCard.js`, `tests/client-login-card.test.ts` and `contracts/ui.md` (C7)
- [X] T039 TWEAK01 (tweaks.md of 2026-12-08): after a code is sent, the Log in card's Email address label and line in `--crowdpoll-green-100-percent` instead of the field-error red set off by the code entry's empty error line, and "Check your inbox for your code." in Body Medium: `src/public/card-shell-m3.css`, `tests/client-login-card.test.ts`, `contracts/ui.md` (C8)
- [X] T040 TWEAK02 (tweaks.md of 2026-12-08): "Check your inbox for your code." in Body Large (size and line height) on every device: `src/public/card-shell-m3.css`, `tests/client-login-card.test.ts`, `contracts/ui.md` (C8)
- [X] T041 TWEAK03 (tweaks.md of 2026-12-08): the poll editor's numbered circles are never greyed out: a step not yet visited draws its number and name in on-surface (38% before), its ring still outline-variant; every circle but the current one already opens its step in any order (TWEAK331): `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `tests/client-admin-wizard.test.ts`
- [X] T042 TWEAK04 (tweaks.md of 2026-12-08): the `/admin` archive dialog reads "Hide this poll?" / "This poll will be hidden from CrowdPoll users.", its button still "Archive this poll": `src/public/adminList.js`, `tests/client-admin-creator.test.ts`, `tests/polls-editing-eligibility.test.ts`
- [X] T043 TWEAK05 (tweaks.md of 2026-12-08, Option A+): no "Archive" left in the UI: the `/admin` menu item "Hide Poll" (label "Hide Poll: <title>"), the dialog button "Hide poll" (T042's "Archive this poll" replaced), and the refusals "This poll is hidden." and "A poll can only be hidden once voting has ended."; the `ARCHIVED` value, routes and `canArchive` unchanged: `src/public/adminCard.js`, `src/public/adminList.js`, `src/polls/service.ts`, `tests/client-admin-creator.test.ts`, `tests/polls-admin-crud.test.ts`, `tests/polls-editing-eligibility.test.ts`
- [X] T044 TWEAK07 (tweaks.md of 2026-12-08): the "Next step to "Go Live":" step link drawn as the Settings Summary's links: on-surface (control on hover and focus), a 2px control underline 3px below, the labels font, and on a phone the Summary sentences' Body Small with an 18px line: `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`, `tests/phone-sheets.test.ts`
- [X] T045 TWEAK08 (tweaks.md of 2026-12-08): the line graph's Yes answer reads "Yes: the line graph is shown on the Poll Details view.": `src/public/adminCard.js`, `src/public/manageCard.js`, `tests/client-admin-info.test.ts`
- [X] T046 TWEAK09 (tweaks.md of 2026-12-08, by the developer): the info dialog's headings (`.modal--info .modal-text .modal-info-heading`) in Title Medium at weight 900, on-surface: `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`; the rule pinned in `tests/client-admin-info.test.ts`
- [X] T047 (superseded by T049) TWEAK10 (tweaks.md of 2026-12-08): each answer of Steps 3, 5 and 6 in its own bordered `.wizard-option-section`, drawn as Step 1's `.wizard-who-section` (TWEAK349), via `boxRows` and `yesNoGroup({ boxed })`; Step 4's switches and Step 1's anonymity pair unchanged: `src/public/adminCard.js`, `src/public/manageCard.js`, `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `tests/client-admin-wizard.test.ts`
- [X] T048 TWEAK11 (tweaks.md of 2026-12-08, Option B): while a poll edit is unsaved, a keyboard reload (F5, Ctrl+R, Ctrl+Shift+R, Cmd+R) asks with the app's discard dialog (`onReloadKey`, armed and disarmed with `onBeforeUnload`); the toolbar reload, closing the tab and a typed address keep the browser's box: `src/public/adminCard.js`, `src/public/manageCard.js`, `tests/polls-editing-eligibility.test.ts`
- [X] T049 TWEAK12 (tweaks.md of 2026-12-08, replacing T047): one bordered `.wizard-option-group` box per question of Steps 3, 5 and 6, holding the question and its answers (Step 6: the start box also holds its schedule error and in-the-past note), drawn as Step 1's sections; TWEAK10's per-answer `.wizard-option-section` removed: `src/public/adminCard.js`, `src/public/manageCard.js`, `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `tests/client-admin-wizard.test.ts`
- [X] T050 TWEAK13 (tweaks.md of 2026-12-08): the TWEAK12 box also on Step 4's questions (Show the line graph, and on `/admin` Select colors for the poll choices) and around Step 3's Choices field (`.m3-field--choices`), with no wrapper added: `src/public/adminCard.js`, `src/public/manageCard.js`, `tests/client-admin-wizard.test.ts`
- [X] T051 TWEAK14 (tweaks.md of 2026-12-08): the bordered boxes of Steps 3 to 6 12px apart, as Step 1's, on every device (`.wizard-step-body:has(> .wizard-option-group){ row-gap:12px; }` replacing TWEAK12's 6px margin): `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `tests/client-admin-wizard.test.ts`
- [X] T052 TWEAK15 (tweaks.md of 2026-12-08): no line above Step 3's choices preview (the `border-top` of `.wizard-choices-preview` removed): `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `tests/client-admin-wizard.test.ts`
- [X] T053 TWEAK16 (tweaks.md of 2026-12-08): the Choices field's help line reads "Enter each Choice on a new line." (empty since TWEAK300; an error still takes its place): `src/public/adminCard.js`, `src/public/manageCard.js`, `tests/client-admin-choices-field.test.ts`
- [X] T054 TWEAK17 (tweaks.md of 2026-12-08): a list row of a poll in setup whose only step left is Go Live reads "Poll setup incomplete. Last step: (Go Live)" (`rowStateWords`); the closed card's Go Live drawn as the Summary's Copy poll link (colours, outline, height) to the right of its words on the same line: `src/public/adminCard.js`, `src/public/manageCard.js`, `src/public/adminList.js`, `src/public/manageList.js`, `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`, `tests/client-admin-creator.test.ts`, `tests/client-admin-wizard.test.ts`
- [X] T055 TWEAK18 (tweaks.md of 2026-12-08): the `/manage` "Hide this poll?" dialog reads "Confirm that you want to hide this poll." (`/admin` keeps TWEAK04's sentence): `src/public/manageList.js`, `tests/client-admin-creator.test.ts`
- [X] T056 TWEAK19 (tweaks.md of 2026-12-08): a hidden poll's card offers "Un-Hide/Show Poll", which returns it to CLOSED with its closing date kept (`canUnhide`; ARCHIVED is no longer terminal, 011 FR-050): `src/polls/service.ts`, `src/polls/store.ts`, `src/public/adminCard.js`, `src/public/manageCard.js`, `postman/openapi.json`, `tests/polls-service.test.ts`, `tests/polls-state-machine.test.ts`, `tests/poll-lifecycle-e2e.test.ts`, `tests/polls-admin-crud.test.ts`, `tests/openapi-contract.test.ts`, `tests/client-admin-creator.test.ts`
- [X] T057 TWEAK20 (tweaks.md of 2026-12-08): the cannot-delete dialog's title reads "This poll can not be deleted": `src/public/adminList.js`, `src/public/manageList.js`, `tests/client-admin-creator.test.ts`
- [X] T058 TWEAK21 (tweaks.md of 2026-12-08): every Close X has a 1px --crowdpoll-green-100-percent ring; the card pages' X is a circle: `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `src/public/header-tab-bar-m3.css`, `src/public/single-column-m3.css`, `src/public/pollCard-m3.css`, `src/public/card-shell-m3.css`, `tests/m3-assets.test.ts`
- [X] T059 TWEAK22 (tweaks.md of 2026-12-08): the Voting Notes open in a floating panel over the card (grid and maximized, every device; the whole notes via `loadNotesHtml`); the Articles tab and the maximized Notes panel removed: `src/public/pollCard.js`, `src/public/tabs.js`, `src/public/index.html`, `src/public/pollCard-m3.css`, `src/public/phone-card-m3.css`, `tests/client-poll-notes.test.ts`, `tests/client-phone-view.test.ts`, `tests/client-phone-card.test.ts`, `tests/client-wide-card.test.ts`, `tests/client-maximized.test.ts`, `tests/client-who-voted.test.ts`, `tests/m3-assets.test.ts`, `tests/phone-sheets.test.ts`
- [X] T060 TWEAK26 (tweaks.md of 2026-12-08): a trial switch, `LIGHT_BARS_AS_DARK` (true), draws Light's bars with Dark's colours: `src/public/pollCard.js`, `tests/client-line-colors.test.ts`, `devScripts/COLOR-CONTRAST.md`
- [X] T061 TWEAK27 (tweaks.md of 2026-12-08): TWEAK26's trial reversed: `LIGHT_BARS_AS_DARK` false, a new trial switch `DARK_BARS_AS_LIGHT` (true) draws Dark's bars with Light's colours: `src/public/pollCard.js`, `tests/client-line-colors.test.ts`, `devScripts/COLOR-CONTRAST.md`
- [X] T062 TWEAK28 (tweaks.md of 2026-12-08): `DARK_BARS_AS_LIGHT` kept; Dark bar tests and rules rewritten: `src/public/pollCard.js`, `tests/color-contrast.test.ts`, `tests/client-bar-colours.test.ts`, `tests/client-line-colors.test.ts`, `devScripts/COLOR-CONTRAST.md`, `README.md`
- [X] T063 TWEAK29 (tweaks.md of 2026-12-08): Start voting, End voting, Hide poll and Un-Hide/Show Poll styled like Invite (tan-light, black text): `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `tests/m3-assets.test.ts`
- [X] T064 TWEAK30 (tweaks.md of 2026-12-08): "Natural order" renamed "Order entered above" (radio) and "Order entered in Choices" (help dialog): `src/public/adminCard.js`, `src/public/manageCard.js`, `tests/client-admin-choices-field.test.ts`, `tests/client-admin-info.test.ts`, `README.md`
- [X] T065 TWEAK31 (tweaks.md of 2026-12-08): the hidden poll's button reads "Un-hide/Show poll": `src/public/adminCard.js`, `src/public/manageCard.js`, `tests/client-admin-creator.test.ts`
- [X] T066 TWEAK32 (tweaks.md of 2026-12-08): the Choices help line only while the editor is open: `src/public/adminCard.js`, `src/public/manageCard.js`, `tests/client-admin-choices-field.test.ts`
- [X] T067 TWEAK33 (tweaks.md of 2026-12-08): the Voting Notes panel's prefix is "(?) Read Me:": `src/public/pollCard.js`, `tests/client-poll-notes.test.ts`, `tests/client-wide-card.test.ts`, `tests/client-phone-card.test.ts`, `README.md`
- [X] T068 TWEAK34 (tweaks.md of 2026-12-08): the card's notes open with "(?) Read Me:": `src/public/pollCard.js`, `src/public/pollCard-m3.css`, `tests/client-poll-notes.test.ts`, `README.md`
- [X] T069 TWEAK35 (tweaks.md of 2026-12-08): a press outside the open floating panel closes it: `src/public/pollCard.js`, `tests/client-poll-notes.test.ts`
- [X] T070 TWEAK36 (tweaks.md of 2026-12-08): the Voting Notes panel's notes start on the `(?) Read Me:` line: `src/public/pollCard-m3.css`, `src/public/pollCard.js`, `tests/client-poll-notes.test.ts`
- [X] T071 TWEAK37 (tweaks.md of 2026-12-08): the press outside a floating panel only closes it; its click is dropped: `src/public/pollCard.js`, `tests/client-poll-notes.test.ts`
- [X] T072 TWEAK38 (tweaks.md of 2026-12-08): the Voting Notes limit is 400 characters (`NOTES_MAX`, editor and server): `src/polls/notes.ts`, `src/public/notesEditor.js`, `tests/field-limits.test.ts`, `tests/poll-notes.test.ts`, `tests/populate-poll.test.ts`, `tests/client-notes-editor.test.ts`, `tests/client-admin-wizard.test.ts`
- [X] T073 TWEAK40 (tweaks.md of 2026-12-08): in the phone card dialog the editors' Done bar sticks to the dialog's top: `src/public/card-dialog-m3.css`, `tests/m3-assets.test.ts`
- [X] T074 TWEAK41 (tweaks.md of 2026-12-08): on phones a second Choices `Done` row under the help line: `src/public/adminCard.js`, `src/public/manageCard.js`, `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`, `tests/client-admin-choices-field.test.ts`, `tests/m3-assets.test.ts`
- [X] T075 TWEAK42 (tweaks.md of 2026-12-08): the Voting Instructions write `Choice`/`Choices`: `src/public/pollCard.js`, `devScripts/VOTING-INSTRUCTIONS.md`, `devScripts/COLOR-CONTRAST.md`, `tests/client-voting-instruction.test.ts`, `tests/client-maximized.test.ts`, `tests/client-wide-card.test.ts`, `tests/voting-instructions-script.test.ts`
- [X] T076 TWEAK43 (tweaks.md of 2026-12-08): the phone's second Choices `Done` row tinted as the top bar: `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`, `tests/m3-assets.test.ts`
- [X] T077 TWEAK44 (tweaks.md of 2026-12-08): the poll list's title and subtitle in the card subtitle face: `src/public/admin-search-m3.css`, `src/public/manage-search-m3.css`, `tests/m3-assets.test.ts`
- [X] T078 TWEAK45 (tweaks.md of 2026-12-08): the poll list's title (label-large, 400) and subtitle (body-small, 300) on every device: `src/public/admin-search-m3.css`, `src/public/manage-search-m3.css`, `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`, `tests/m3-assets.test.ts`
- [X] T079 TWEAK46 (tweaks.md of 2026-12-08): the summary's Voting Notes line in the labels font, like the sharing paragraph: `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `tests/phone-sheets.test.ts`
- [X] T080 TWEAK47 (tweaks.md of 2026-12-08): wider than a phone, the Link Preview Message in the phone's type with a line above it: `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `tests/m3-assets.test.ts`
- [X] T081 TWEAK48 (tweaks.md of 2026-12-08): the hand edits to the /admin sheets copied to /manage (typed fields 18px; phone typed fields on 16px lines; TWEAK47 at 14px+ on 16px lines): `src/public/manage-card-m3.css`, `src/public/phone-manage-m3.css`, `src/public/admin-card-m3.css`, `tests/m3-assets.test.ts`, `tests/phone-sheets.test.ts`, `tests/poll-card-assets.test.ts`
- [X] T082 TWEAK49 (tweaks.md of 2026-12-08): the line above the Link Preview Message on phones too: `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `tests/m3-assets.test.ts`
- [X] T083 TWEAK50 (tweaks.md of 2026-12-08): the Custom Email Message styled exactly as the Link Preview Message, line above included: `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`, `tests/m3-assets.test.ts`, `tests/phone-sheets.test.ts`
- [X] T084 TWEAK51 (tweaks.md of 2026-12-08): /manage's plain Link Preview Message text area styled as the rich message fields, line above included: `src/public/manage-card-m3.css`, `tests/m3-assets.test.ts`
- [X] T085 TWEAK52 (tweaks.md of 2026-12-08): the Voting Notes styled as the Custom Email Message on /admin and /manage, help under the label and line above included: `src/public/adminCard.js`, `src/public/manageCard.js`, `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `tests/m3-assets.test.ts`, `tests/poll-card-assets.test.ts`, `tests/phone-sheets.test.ts`, `tests/client-admin-wizard.test.ts`
- [X] T086 TWEAK53 (tweaks.md of 2026-12-08): /manage's Link Preview Message is the rich text field, as on /admin (TWEAK213's text area and TWEAK51's rules removed): `src/public/manageCard.js`, `src/public/manage-card-m3.css`, `src/public/phone-manage-m3.css`, `tests/client-admin-creator.test.ts`, `tests/phone-sheets.test.ts`, `tests/m3-assets.test.ts`
- [X] T087 TWEAK54 (tweaks.md of 2026-12-08): /manage styled exactly as /admin, each pair of sheets identical but for comments: `src/public/phone-manage-m3.css`, `src/public/manage.css`, `src/public/admin-card-m3.css`, `tests/phone-sheets.test.ts`, `tests/poll-card-assets.test.ts`, `tests/client-admin-creator.test.ts`
- [X] T088 TWEAK55 (tweaks.md of 2026-12-08): on a phone, the Choices preview on 20px lines (the typed fields on 18px): `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`, `tests/phone-sheets.test.ts`
- [X] T089 TWEAK56 (tweaks.md of 2026-12-08): device evidence switched on in production by the developer (`ENV_DEVICE_EVENTS_ENABLED = "true"`, applied): `infra/app.tf`
- [X] T090 TWEAK57 (tweaks.md of 2026-12-08): a CreatePoll brand mark sample in the wordmark's letters (Oswald 700, slanted), no site change: `specs/20261206-110940-LOGIN-VERIFICATION-CODE/createpoll-brand-mark-sample.svg`, `createpoll-brand-mark-preview.png`
- [X] T091 TWEAK58 (tweaks.md of 2026-12-08): the header's Create Poll words drawn as the CreatePoll mark, half the wordmark's height: `src/public/app.js`, `src/public/header-tab-bar-m3.css`, `src/public/phone-m3.css`, `tests/client-create-poll-item.test.ts`, `tests/phone-sheets.test.ts`
- [X] T092 TWEAK59 (tweaks.md of 2026-12-08): the phone header (480px or less) squeezed by 2px in three places, the CreatePoll mark at 95% width and with its TM: `src/public/app.js`, `src/public/phone-m3.css`, `src/public/header-tab-bar-m3.css`, `tests/phone-sheets.test.ts`, `tests/client-create-poll-item.test.ts`
- [X] T093 TWEAK60 (tweaks.md of 2026-12-08): the phone CreatePoll mark 5% larger, same proportions (61.39 x 13.65px): `src/public/phone-m3.css`, `tests/phone-sheets.test.ts`
- [X] T094 TWEAK61 (tweaks.md of 2026-12-08): TWEAK60 undone; the phone CreatePoll mark 10% larger, same proportions (64.32 x 14.3px): `src/public/phone-m3.css`, `tests/phone-sheets.test.ts`
- [X] T095 TWEAK62 (tweaks.md of 2026-12-08): TWEAK61 undone; the phone CreatePoll mark 20% larger, same proportions (70.16 x 15.6px): `src/public/phone-m3.css`, `tests/phone-sheets.test.ts`
- [X] T096 TWEAK63 (tweaks.md of 2026-12-08): a 2px --crowdpoll-red underline 2px below the CreatePoll mark, every screen: `src/public/header-tab-bar-m3.css`, `tests/phone-sheets.test.ts`
- [X] T097 TWEAK64 (tweaks.md of 2026-12-08): the CreatePoll underline under the words only, not the TM (88.35%): `src/public/header-tab-bar-m3.css`, `tests/phone-sheets.test.ts`
- [X] T098 TWEAK65 (tweaks.md of 2026-12-08): the brand marks' instructions, one source of truth for the logo, the wordmark and the CreatePoll mark: `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md`, `.gitignore`
- [X] T099 TWEAK66 (tweaks.md of 2026-12-08): SQL listing device events with the account's name and email; no project change
- [X] T100 TWEAK67 (tweaks.md of 2026-12-08): on phones of 480px or less, the main tab bar's left padding 8px and each item's sides 8px: `src/public/phone-m3.css`, `tests/phone-sheets.test.ts`
- [X] T101 TWEAK68 (tweaks.md of 2026-12-08): on phones of 480px or less, Create Poll moves from the home page's header to the end of its tab bar: `src/public/app.js`, `src/public/header-tab-bar-m3.css`, `src/public/phone-m3.css`, `tests/client-create-poll-item.test.ts`, `tests/phone-sheets.test.ts`, `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md`
- [X] T102 TWEAK69 (tweaks.md of 2026-12-08): small phones' tab bar shows Home's icon alone, icons 2px closer to their words; the hamburger and kebab menus show the CreatePoll mark; a guest's Your Polls menu items not greyed: `src/public/index.html`, `src/public/pageTabBar.js`, `src/public/phone-m3.css`, `src/public/app.js`, `src/public/tabBarScroll.js`, `src/public/single-column-m3.css`, `tests/client-create-poll-item.test.ts`, `tests/phone-sheets.test.ts`, `tests/client-tab-bar-scroll.test.ts`, `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md`
- [X] T103 TWEAK71 (tweaks.md of 2026-12-08): guests see the Home tab, which opens Trending as a grid: `src/public/tabs.js`, `src/public/pageTabBar.js`, `tests/client-home-tab.test.ts`, `tests/client-page-tab-bar.test.ts`
- [X] T104 TWEAK72 (tweaks.md of 2026-12-08): the Tab Bar menu's group titles and the poll cards' ⋮ menu items in the title font: `src/public/single-column-m3.css`, `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `tests/single-column-sheets.test.ts`, `tests/client-tab-bar-scroll.test.ts`
- [X] T105 TWEAK70 (tweaks.md of 2026-12-08): the Contact Us page, styled as the Terms of Service, with its three addresses in the mono font: `src/public/contact.html`, `src/public/legal-m3.css`, `tests/legal-pages.test.ts`
- [X] T106 TWEAK73 (tweaks.md of 2026-12-08): the phone card dialog mounts inside .page, the header's stacking context, so the header's menus open above it: `src/public/cardDialog.js`, `src/public/card-dialog-m3.css`, `tests/client-card-dialog.test.ts`
- [X] T107 TWEAK74 (tweaks.md of 2026-12-08): the remaining contractions in user-facing text expanded (pages, client scripts, emails, API errors): `src/auth/allowlist.ts`, `src/email/templates.ts`, `src/public/{adminCard,adminList,loginCard,manageCard,manageList,profileCard,tabs}.js`, `src/routes/pollsApi.ts`, `src/votes/votePath.ts`, `postman/openapi.json`, 12 test files and `tests/fixtures/email-messages-before-heading-line-2.json`
- [X] T108 TWEAK75 (tweaks.md of 2026-12-08): the footer links to Contact Us in place of its email addresses: `src/public/app.js`, `tests/client-footer.test.ts`, `tests/legal-pages.test.ts`
- [X] T109 TWEAK76 (tweaks.md of 2026-12-08): the CreatePoll mark 1.2 times larger at every width: `src/public/header-tab-bar-m3.css`, `src/public/phone-m3.css`, `tests/phone-sheets.test.ts`
- [X] T110 TWEAK77 (tweaks.md of 2026-12-08): the poll card's Edit poll pencil drawn as an outline, like Share and Follow, with no disc: `src/public/pollCard.js`, `src/public/pollCard-m3.css`, `tests/client-card-foot.test.ts`
- [X] T111 TWEAK78 (tweaks.md of 2026-12-09): a thin outline ring around the poll card's outline pencil: `src/public/pollCard.js`, `src/public/pollCard-m3.css`, `tests/client-card-foot.test.ts`
- [X] T112 TWEAK79 (tweaks.md of 2026-12-09): the poll card's ringed pencil the size of Share's drawing and level with Share and Follow on a phone: `src/public/pollCard.js`, `src/public/pollCard-m3.css`, `src/public/phone-card-m3.css`, `tests/client-card-foot.test.ts`
- [X] T113 TWEAK80 (tweaks.md of 2026-12-09): the poll card's ringed pencil a tenth larger, to look as big as Share: `src/public/pollCard.js`, `src/public/pollCard-m3.css`, `tests/client-card-foot.test.ts`
- [X] T114 TWEAK81 (tweaks.md of 2026-12-09): half the space between the pencil, Share and Follow on a phone (46px step): `src/public/phone-card-m3.css`, `tests/phone-sheets.test.ts`, `tests/client-card-foot.test.ts`
- [X] T115 TWEAK82 (tweaks.md of 2026-12-09): the hamburger menu's items at the phone's 18px, and the menu 280px wide, at every width; Create Poll's mark unchanged: `src/public/m3-tokens.css`, `src/public/header-tab-bar-m3.css`, `tests/header-fixed-sheet.test.ts`
- [X] T116 TWEAK83 (tweaks.md of 2026-12-09): black hamburger items and icons; the kebab menu's group titles (at the items' size), Create Poll's (+) and current item black: `src/public/header-tab-bar-m3.css`, `src/public/single-column-m3.css`, `src/public/phone-m3.css`, `tests/single-column-sheets.test.ts`
- [X] T117 TWEAK84 (tweaks.md of 2026-12-09): the /admin and /manage card menu styled as the hamburger menu, with round icons: `src/public/adminCard.js`, `src/public/manageCard.js`, `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`, `tests/client-admin-wizard.test.ts`, `tests/single-column-sheets.test.ts`
- [X] T118 TWEAK85 (tweaks.md of 2026-12-09): one rounded hover highlight for the hamburger, kebab and card menus; pressed on a touch screen: `src/public/header-tab-bar-m3.css`, `tests/single-column-sheets.test.ts`
- [X] T119 TWEAK86 (tweaks.md of 2026-12-09): an empty tab shows a card (the tab's icon, a headline, the line, Create Poll or See Trending polls): `src/public/tabs.js`, `src/public/empty-tab-line-m3.css`, `tests/client-tabs-026.test.ts`
- [X] T120 TWEAK87 (tweaks.md of 2026-12-10): the decisions needed to fix the older test failures, D1–D22, listed in tweaks.md; no code or test changed
- [X] T121 TWEAK89 (tweaks.md of 2026-12-10): answered: making TWEAK27 permanent (D2 a) does not resolve D1; darkcyan and teal stay ΔE 4.4 apart in both schemes
- [X] T122 TWEAK90 (tweaks.md of 2026-12-10): answered: the palette with #387000 passes the ΔE and Dark-list checks; poll-card-assets still pins the old list, PALETTE_PREVIEW_FILL is still true
- [X] T123 TWEAK88 (tweaks.md of 2026-12-10): the older test failures settled: Un-hide from canUnhide (adminCard.js, manageCard.js); the 480px block allowed in phone-m3.css; eleven test files brought up to the code (D3–D21); tests written, not run
- [X] T124 TWEAK91 (tweaks.md of 2026-12-10): #387000 named olivedrab in both palettes (pollCard.js, barPalette.ts), its text-on-fill entries in darkcyan's place, PALETTE_PREVIEW_FILL off and its guard renamed; poll-card-assets pins the new list; tests written, not run
- [X] T125 TWEAK92 (tweaks.md of 2026-12-10): answered: only the three extractPolitico reference-page tests (D22) remain unfixed; the other 34 await a full run
- [X] T126 TWEAK93 (tweaks.md of 2026-12-10): politicoGraph.ts dates month ticks by the year label to their left, so an axis running on to December extracts in full; politicoGraph unit test added, extractPolitico reference tests re-recorded; tests written, not run
- [X] T127 TWEAK94 (tweaks.md of 2026-12-10): the six failures of the full run settled (1, 2a, 3a, 4, 5a, 6): Dark Yes #006120 in pollCard.js; client-admin-creator, polls-editing-eligibility, line-graph-ui, phone-sheets, client-phone-view updated; tests written, not run
- [X] T128 TWEAK97 (tweaks.md of 2026-12-10): a Grid card is at most 370px wide up to 480px (phone-m3.css, temporary design experiment); phone-sheets test added; tests written, not run
- [X] T129 TWEAK98 (tweaks.md of 2026-12-10): brushed-metal page background in Light on .page-decor (m3-tokens.css, design experiment); m3-assets test added, TWEAK97 test removed with its reverted rule; tests written, not run
- [X] T130 TWEAK99 (tweaks.md of 2026-12-10): the brushed-metal page background in brand green (the CrowdPoll green tints as its stops, m3-tokens.css); m3-assets test updated; tests written, not run
- [X] T131 TWEAK100 (tweaks.md of 2026-12-10): the developer's brushed-metal stops final for Light; m3-tokens.css comment, m3-assets test and COLOR-CONTRAST.md change log in line; tests written, not run

---

## Dependencies & Execution Order

- **Setup (T001)** → **Foundational (T002–T007)** → stories.
- **US2 (T008–T011)** after Foundational; **US1 (T012–T020)** after US2 for end-to-end use (its server tests read the
  code from the captured email).
- **US3 (T021–T025)** after US1 (shares `verify-code` and the card's code entry).
- **US4 (T026–T027)** after US3 (needs `codeEntry.js` with `createStep`, `verify-code`, `pending`).
- **US5 (T028–T029)** after US1 (T028 edits `loginCard.js` after T019/T025).
- **Polish** last; T034 after T033.

Within a phase: tests marked [P] first; same-file tasks in order (`api.ts`: T006 → T015 → T016 → T023 → T024;
`loginCard.js`: T019 → T025 → T028).

## Parallel Examples

- Foundational: T002, T004, T007 together; then T003; then T005, T006.
- US2: T008 and T009 together, then T010 → T011.
- US1: T012, T013, T014, T017, T018 together; then T015 → T016 and T019; then T020.
- US3: T021 and T022 together; then T023 → T024 → T025.
- Polish: T030, T031, T032 together.

## Implementation Strategy

1. **MVP**: T001–T020 (Setup, Foundational, US2, US1): existing accounts log in with the code; newcomers still finish
   through the create-account link, which keeps working; a newcomer's code is refused as expired until US3 (T015).
2. Add US3 (newcomers by code), then US4 (Create Account page), then US5 (wording) and Polish.
3. Each checkpoint leaves `npm test` green and every emailed link working.
