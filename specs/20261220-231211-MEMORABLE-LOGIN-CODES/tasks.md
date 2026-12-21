# Tasks: Memorable Log In Codes

**Input**: Design documents from `/specs/20261220-231211-MEMORABLE-LOGIN-CODES/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: included, since the constitution (Principles IV and VI) and quickstart §1 call for them. Write each story's tests
first and see them fail.

**Organization**: by user story. Stories 1 and 3 must be released together (spec, Story 3).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- New comments follow constitution Principle VI: none that name requirements, contracts or tasks.

## Phase 1: Setup

- [X] T001 Run `npx tsc --noEmit` and `npx vitest run tests/login-codes.test.ts tests/login-code.test.ts tests/email-layout.test.ts tests/client-code-entry.test.ts tests/client-login-code.test.ts tests/client-create-account-code.test.ts tests/auth-create-return.test.ts` and record in `specs/20261220-231211-MEMORABLE-LOGIN-CODES/tasks.md` any failure that is there before the change — none: type-check clean, 91 of 91 passed

---

## Phase 2: Foundational (Blocking Prerequisites)

- [X] T002 Create `src/auth/loginCodeWords.ts` exporting `FOUR_LETTER_WORDS`, `THREE_LETTER_WORDS` and `THREE_LETTER_ACRONYMS` in lower case, taken from the three files in `requirements/20261220-231211-memorable-login-codes/` without the blocked entries of spec FR-003 (1,943, 563 and 801 entries; data-model.md, Word lists)
- [X] T003 [P] Create `tests/login-code-words.test.ts`: each list's size, every entry lower-case letters of its list's length, no duplicate inside a list, none of the 57 blocked entries in any list, every entry present in its supplied file, and no file under `src/public` names `loginCodeWords` or holds a run of the lists (FR-006)

**Checkpoint**: the lists are ready.

---

## Phase 3: User Story 1 - Log in with a code that is a word (Priority: P1) 🎯 MVP

**Goal**: emailed codes are words, or three letters with a digit from 2 to 9, and can be typed on the page.

**Independent Test**: request a Log in email, type its code in lower case on the open page, and be logged in there.

### Tests for User Story 1

- [X] T004 [P] [US1] In `tests/login-codes.test.ts` replace the random-alphabet test: 10,000 generated codes are each a listed four-letter word, or a listed three-letter entry with one digit 2–9 before or after it; the number of possible codes is 22,791; with `randomInt` stubbed, the first and last numbers of each kind give the expected codes and an entry in both three-letter lists occurs once; `codeMatches` accepts codes holding `o`, `i` and `l` and still accepts an old code such as `a2b3` (SC-001, FR-004, FR-005, research R9)
- [X] T005 [P] [US1] In `tests/client-code-entry.test.ts` update the filter test: every letter `A–Z` and `2–9` are kept in capitals, `0`, `1`, spaces, dashes and symbols are dropped, `book` completes as `BOOK` (contracts/ui.md C1, SC-004)
- [X] T006 [P] [US1] In `tests/login-code.test.ts`, `tests/helpers/code-pages.ts` and `tests/auth-create-return.test.ts` widen `codeOf` to `[A-Z2-9]{4}`; in `tests/login-code.test.ts` make `otherCode` return a code that is never the right one; add a login in lower case with a code holding `O`, `I` or `L`, and check that the create-account email's code has the same form

### Implementation for User Story 1

- [X] T007 [US1] In `src/auth/loginCodes.ts` rewrite `generateLoginCode` with one `randomInt` over all codes (research R2), replace `CODE_ALPHABET` and `CODE_PATTERN` by the pattern `^[a-z2-9]{4}$`, and remove what is no longer used
- [X] T008 [P] [US1] In `src/public/codeEntry.js` change the filter `NOT_IN_CODE` to `/[^A-Z2-9]/g` (C1)

**Checkpoint**: word codes log in. Do not release before Phase 5.

---

## Phase 4: User Story 2 - Emails that lead to the code (Priority: P1)

**Goal**: the code reads as a word to remember; the link is a quiet last line.

**Independent Test**: inspect both emails, HTML and plain text, against contracts/email.md E1–E3.

### Tests for User Story 2

- [X] T009 [P] [US2] In `tests/email-layout.test.ts` update the E1 and E2 tests to contracts/email.md E1–E3: 2px letter spacing, the "Remember this code…" line, the paragraphs, the fallback line last in the body in muted 13px with no visible web address, the plain-text line and address last before the footer, unchanged subjects and previews, and the code in neither

### Implementation for User Story 2

- [X] T010 [US2] In `src/email/templates.ts` change `CODE_COPY_LINE` and the letter spacing, add a fallback-link part to `layout()` drawn after the closing, and use it in `loginLinkMessage` and `createAccountMessage` (E1–E3)

**Checkpoint**: both emails match E1–E3, and their links still work (`tests/login-code.test.ts`, `tests/signin-binding.test.ts`).

---

## Phase 5: User Story 3 - Guessing is held back (Priority: P1)

**Goal**: wrong tries are limited per code and per address; the link always works.

**Independent Test**: use up a code with four wrong tries; make ten for one address; the right code is refused and the link
logs in.

### Tests for User Story 3

- [X] T011 [P] [US3] In `tests/config.test.ts`: `ENV_LOGIN_TRY_LIMIT` defaults to 4, accepts 1 and 10, and `0`, `11`, `2.5` and `abc` stop with a `ConfigError` naming the setting
- [X] T012 [P] [US3] In `tests/login-codes.test.ts` replace the `recordWrongTry` tests with tests of `checkLoginCode` for each row of the data-model.md table, plus: parallel wrong tries on one code and on several codes of one address are never counted short and never exceed the limits; two spellings of one Gmail address share one count; times over 24 hours old do not count; when the address's tenth wrong try is also the code's last, the code's `tries` is unchanged and the next attempt still answers `address-limited`; refused attempts add nothing; the row holds no readable address and starts neither `{"email":` nor `{"loginCode":`; `supersedeLoginLinks` leaves it alone
- [X] T013 [P] [US3] In `tests/login-code.test.ts`: the fourth wrong try answers `code-used-up` and the email's link still logs in; ten wrong tries over several emails and client addresses answer `address-limited`, also for the right code; the link logs in then; a login does not reset the count; a send at the limit answers with `notice`, sets the cookie, stores no code and sends E4 or E5; the answers match for addresses with and without an account; `pending` answers 404 at the limit; the create-account route sends the same way; reaching the address limit writes the log line of A3 with the address masked (FR-015); logs hold no code or full address (contracts/api.md A1–A4)
- [X] T014 [P] [US3] In `tests/email-layout.test.ts` add the emails without a code (E4, E5): subject, preview, text, visible link, closing, and no code block or fallback line
- [X] T015 [P] [US3] In `tests/client-code-entry.test.ts` test `close()` and reopening with `clear()` (C3); in `tests/client-login-code.test.ts` and `tests/client-create-account-code.test.ts` test `code-used-up`, `address-limited`, a send answered with `notice`, editing the address afterwards, and sending again (C5–C7; for C7 only that the boxes are open and empty, since T022 tests the status text)

### Implementation for User Story 3

- [X] T016 [US3] In `src/config.ts` add `loginTryLimit` from `ENV_LOGIN_TRY_LIMIT` (`read.int`, default 4, at most 10; research R7)
- [X] T017 [US3] In `src/auth/loginCodes.ts` add the address-tries row, `addressAtTryLimit` and `checkLoginCode` as in data-model.md, pass the try limit to `findLoginCode`, and remove `recordWrongTry` and `MAX_CODE_TRIES`
- [X] T018 [US3] In `src/email/templates.ts` and `src/email/mailer.ts` let `loginLinkMessage`, `createAccountMessage`, `sendLoginLink` and `sendCreateAccountInvitation` take no code, giving E4 and E5 (after T010)
- [X] T019 [US3] In `src/routes/api.ts` and `src/auth/auth.ts`: check the address limit before making a code in `issueLoginLink` and the no-account branch, send without a code and answer with `notice` at the limit; use `checkLoginCode` in `verify-code` with the answers and logs of A3; answer 404 from `pending` at the limit (after T016–T018)
- [X] T020 [US3] In `src/public/codeEntry.js` add `close()` and let `clear()` reopen; in `src/public/code-entry-m3.css` style `is-closed` like `is-busy` (C3, after T008)
- [X] T021 [US3] In `src/public/loginCard.js` and `src/public/createAccountCard.js` handle `code-used-up`, `address-limited` and `notice` (C5–C7, after T020)

**Checkpoint**: Stories 1 to 3 can be released.

---

## Phase 6: User Story 4 - Pages that point to the code (Priority: P2)

**Goal**: the pages tell people to come back and type the code.

**Independent Test**: read the page after sending, and the Confirm sign-in page in another browser.

### Tests for User Story 4

- [X] T022 [P] [US4] Update the help and status texts (C2, C4) in `tests/client-code-entry.test.ts`, `tests/client-login-code.test.ts`, `tests/client-create-account-code.test.ts` and `tests/client-login-card.test.ts`
- [X] T023 [P] [US4] Create `tests/client-confirm-signin.test.ts`: the reminder line of C8 is after the "requested on" line and above the button, the button still posts, and an invalid link does not show the line

### Implementation for User Story 4

- [X] T024 [US4] Change `HELP` in `src/public/codeEntry.js` and `CODE_SENT` in `src/public/loginCard.js` and `src/public/createAccountCard.js` (C2, C4)
- [X] T025 [P] [US4] Add the reminder paragraph to `src/public/confirmSigninCard.js` (C8)

**Checkpoint**: all stories work.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T026 [P] Update `postman/openapi.json` for A1–A4: the code's description, `notice`, the two new `400` codes and the pending answer; run `npx vitest run tests/openapi-contract.test.ts`
- [X] T027 [P] Add the retention row for wrong log in codes to `src/public/privacy.html` §8, without changing `src/legal/version.ts` (FR-028, research R8)
- [X] T028 [P] Add `ENV_LOGIN_TRY_LIMIT` to the settings tables in `.claude/rules/environment.md`, `CLAUDE_COMPLETE.md` and `README.md`
- [X] T029 Update the code, limits and email descriptions in `README.md` (no reference to specs) and in `ARCHITECTURE.md` "Verification codes", and the login-code notes in `CLAUDE_COMPLETE.md` (after the implementation)
- [X] T030 Run `npx tsc --noEmit` and `npm test`; compare with T001
- [X] T031 Run quickstart.md §3 and §4 on a running app: 360px and 640px wide, light and dark
- [X] T032 The developer runs the try-out of quickstart.md §5 with at least five people on their own phones, and records the results in `specs/20261220-231211-MEMORABLE-LOGIN-CODES/quickstart.md` (SC-002, SC-003)
- [X] T033 Reword the Log in card in `src/public/loginCard.js`, naming the providers that are on, with its tests in `tests/client-login-card.test.ts` and `tests/client-login-code.test.ts` (FR-026a, C9; TWEAK01)
- [X] T034 Reword the sent status, the code help text, the line under the code and the log in email's heading in `src/public/loginCard.js`, `src/public/createAccountCard.js`, `src/public/codeEntry.js` and `src/email/templates.ts`, with their tests (FR-017, FR-020, FR-022; TWEAK02)

---

## Dependencies & Execution Order

- T001 → T002 → T003 and Phase 3.
- **US1** (T004–T008) needs Phase 2. **US2** (T009, T010) needs nothing from US1. **US3** (T011–T021) needs US1's T007 and
  T008 and US2's T010. **US4** (T022–T025) needs US3's T020 and T021 only because it edits the same files.
- Phase 7 comes after the stories; T032 needs a deployed or reachable build.

## Parallel Examples

- US1: T004, T005 and T006 together; then T007 and T008 together.
- US3: T011 to T015 together (T012 and T004 share a file, as do T013 and T006, T014 and T009, T015 and T005: finish the earlier
  story's task first); then T016 and T018, then T017, T019, T020, T021.
- Polish: T026, T027 and T028 together.

## Implementation Strategy

1. Phases 1 to 3 give the smallest demonstration: a word code that logs in.
2. The smallest release is Phases 1 to 5, because word codes without the limits are easier to guess.
3. Phase 6 can follow at once or in a later release.
