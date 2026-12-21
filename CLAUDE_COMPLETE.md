# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan:
`specs/20261211-152453-USER-INTERACTION-LOGGING/plan.md` (research R1–R16, `data-model.md` — store layout and JSONL
lines, no database; the contracts `contracts/api.md` A1–A4 and `contracts/recorder.md` C1–C8, and the quickstart live
alongside it).
The requirements report is `requirements/20261211-152453-user-interaction-logging/requirements-report.md`: 21 findings,
all resolved; `requirements.md` beside it is the accurate record where the report's prose still mentions the withdrawn
Site Settings switch.
Decisions that are easy to get wrong:
- **Inclusion is decided by the build only** (R2): `ENV_VERBOSE_TEST_LOGGING=true` makes `buildAssets` copy
  `src/testRecording/client/testRecorder.js` (`__BUILD_VERSION__` stamped) and `@rrweb/record`'s UMD bundle as
  `rrwebRecord.js` (in `LIGHTER_SCRIPTS`: minified, not obfuscated) into `dist/public`, and insert
  `<script src="/testRecorder.js"></script>` right after each top-level page's `<head>`. With it off or unset the output
  is byte for byte unchanged (`build-assets.test.ts`). The recorder never lives in `src/public`.
- **Active = the switch on and the manifest lists `/testRecorder.js`** (R5, `testRecordingState` in
  `src/testRecording/activation.ts`). Only then is `createTestRecordingRouter` mounted, after `shedOther`, and only then
  does `GET /api/me` add `testRecording: { rrwebUrl }` for an address in `ENV_TEST_LOGGING_EMAILS`
  (`isTester`, by `emailKeyOf`). Start-up logs exactly one `[test-recording]` line (`testRecordingLine`): available,
  off, or the mismatch.
- **The store does not depend on the switch** (R8, `recordingStoreFor` in `src/server.ts`): Spaces whenever configured;
  else, outside production, `.recordings/` when the switch is on or the folder exists; else none. `AppContext` carries
  `recordingStore`, so `recordingRetentionSweep` (daily, lock 14) and the removal in `DELETE /api/me` keep working
  after recording is switched off. The folder store throws in production.
- **No existing client script changes** (R10, R11): the recorder wraps `fetch` (saving the original for its own
  sends, which it never reports), `pushState` and `replaceState`; it reads `/api/me` from a clone of the page's own
  answer or calls it once 3 s after `load`; it never touches cookies, storage or the console, and adds no global.
  Named moments: `vote_accepted`/`vote_refused` (POST `/api/polls/:pid/vote`), `poll_creation_submitted` only on a 2xx
  to POST `/api/admin/polls/:pid/publish` (never on POST `/api/admin/polls`), `message_shown` only for
  `[role=alert]`, `[role=alertdialog]`, `.m3-snackbar[role=status]` and `.profile-snackbar[role=status]`.
- **Batches**: `{visit, seq}` header line, then events; `application/x-ndjson` every 5 s or at 256 kB, `keepalive`
  under 60 kB; at `pagehide` `sendBeacon` parts of ≤ 60 kB as `text/plain;charset=UTF-8` Blobs, so the route's
  parser accepts both types. A failed send is dropped, never retried.
- **The server writes `account` and `emailDigest`** (`sha256(emailKeyOf(email))`, 16 hex) into batch 0's context
  line, never trusting the page (R7, R9). A store failure still answers 204 and is counted in one log line a minute; the
  route logs nothing else. `POST /api/test-recordings` is in the terms gate's `ALLOWED_API`.
- **Retention** (R14): objects older than 90 days on either store; the orphan rule (account id not in `user`) on Spaces
  only, since `.recordings/` also holds downloads from production.
- **The dev tool** `devScripts/recordings.ts` (`npm run recordings -- list | play | delete`) is never deployed; its pure
  functions (`testerLabel`, `groupSittings`, `joinVisit`, `playerPage`, `keysToDelete`) are tested in
  `recordings-tool.test.ts`. A sitting is a tester's visits less than 30 minutes apart.

No migration, no table, no cookie or storage key; one route, one optional `/api/me` field, two settings, one sweep.

The preceding feature is
`specs/20261210-220626-STREAMLINE-POLL-CREATION/plan.md` (research R1–R24, `data-model.md` — two migrations, the derived
statuses, two settings; the contracts `contracts/ui.md` C1–C47 and `contracts/api.md` A1–A10, and the quickstart live
alongside it).
The requirements report is `requirements/20261210-220626-streamline-poll-creation/requirements-report.md`: 19 findings,
all resolved; `requirements.md` beside it is the accurate record where the report's diagrams differ.
Decisions that are easy to get wrong:
- **A step is Done only when it was left with the primary button or OK, or closed by its own row, and is valid**; a default is not Done. Status is
  derived from `polls.setup_steps_seen` and today's validity checks, never stored (R6).
- **`setup_steps_seen` NULL means "never saved"**: such a poll is deleted when its edit session ends; polls that existed
  before the migration hold `{}` and are never discarded (R4).
- **The server holds the Go Live gate**: `/publish` of a never-published poll answers 409 `setup-incomplete` unless
  steps 1–5 are all seen (R6) and `choice_mode` is chosen (`''` on a new poll: it has no default); step 5 is left with "Finish set-up" (R9).
- **Next saves with `/save` and `keepSession`** only for a never-published poll; on a live poll moving between rows
  sends nothing, and OK, Close or the X is the one write (R5, R10). A press on another row, Close and the X save without passing the step.
- **Invitation status is derived by `statusOf`**, first match wins: Voted, Opened, Couldn't deliver, Seen, Delivered,
  Sent, Waiting; the mail service never lowers the site's own Opened or Voted (R14).
- **Only invitation emails name the SES configuration set and tag** (the message's `ses` option, an opaque
  `delivery_ref`, no header); click tracking is never enabled,
  because the invitation link carries a token (R15, R16).
- **An address that complained gets no invitation again, from anyone** (`invitation_declines`, keyed by `emailKey`);
  sign-in email never consults it (R18).
- **New shared wizard code goes in `setupChecklist.js`**; the twin card files are changed alike, not merged (R7).
<!-- SPECKIT END -->
- **`setupChecklist.js` draws the six rows on both faces** (R7): `window.SetupChecklist` (`statusOf`, `reachable`,
  `firstNotDone`, `render`, `refresh`, `reveal`); `setup-checklist-m3.css` holds its styles and the `--setup-tag-*`
  tokens. The Settings Summary, the Named Circles and the header's Create Poll link are gone; the CreatePoll
  brandmark (`a.tab-create-poll`, the menus, `#createPollBtn`) links to `/manage?create=1` (`/admin?create=1`).
- **A step save that answers 404 restarts the poll** (R4): the poll was discarded while its wizard stood open, so the
  card creates a new one with the same answers (`restartDiscarded`, the list's `onReplace`) and says so in the footer.
- **Invitees are in step 1** (R11–R13): `buildInviteBlock` under the invite option; a draft whose stored audience is
  not yet "invite" is saved first (`saveBeforeInviting`, `/save` with `keepSession`); Go Live reads
  "Go Live and invite N", and with nobody invited asks first.
- **`delivery_ref` is written by the claim** (R15): 32 hex characters, unique among rows by a partial index; a
  resend and a Fix write a new one. The claim selects through a materialized CTE, because a subquery with
  `for update skip locked` is otherwise re-evaluated inside the update and overruns the daily allowance.
- **`POST /api/email-events` is mounted before `express.json()` and the terms gate** (R17): 404 without
  `ENV_EMAIL_EVENTS_TOPIC_ARN`, then the rate limit, the body limit, the topic comparison, and only then the
  signature (`verifySnsMessage`; certificates only from `sns.<region>.amazonaws.com`). Tests inject
  `AppDeps.emailEvents` (`verify`, `fetch`).
- **`pendingSend` is absent on an open poll whose creator still has allowance**: those invitations are going out
  now, so there is nothing to tell the creator to wait for.
- **Fix replaces the address in place** (R19): `fixInvitee` keeps the row's position and the invitation count, clears
  its send, delivery and token state, and on an open poll the route awaits the send before answering.
- **`npm run email-event`** (`devScripts/email-event.ts`) records a delivery report in development;
  `infra/email-events.tf` creates the AWS side only when `aws_admin_access_key_id` and
  `aws_admin_secret_access_key` are set, with a key of Terraform's own, never the app's sending key.
- **The privacy page changed** (`PRIVACY_UPDATED`): it says invitation emails record delivery and opening, that the
  creator sees it per invitee, and that a complained address is kept.

Two migrations (`025-setup-steps-seen`, `026-invitation-delivery`), one new route, one new table
(`invitation_declines`), two settings, no new cookie or storage key.

The preceding feature is
`specs/20261210-165536-VOTING-DECK-STACK/plan.md` (research R1–R18, `data-model.md` — the deck's page state, constants
and CSS properties; the contract `contracts/ui.md` C1–C45 and the quickstart live alongside it).
The requirements report is `requirements/20261210-165536-voting-deck-stack/requirements-report.md`: 14 findings, all
resolved; `requirements.md` beside it is the accurate record where the report's diagrams say 4 s.
Decisions that are easy to get wrong:
- **The deck is a queue with one mounted card**: `queue[0]` is the top `PollCard` (`deck: true`), `queue[1..3]` are
  `button.deck-under` title strips; a press on one brings it to the top and discards only the top card (R1, R2). While the top card leaves, the
  next poll's card is already mounted under it in `.deck-incoming` and becomes the top card at the end (C46).
- **Three constants drive timers and CSS alike**: `ADVANCE_MS`, `SPIN_MS`, `FLIP_MS` in `votingDeck.js`; a leaving
  animation ends by a timer, never `animationend` (R5).
- **A card that holds the voter's vote spins away, one without it flips**, also when an under-card is pressed during
  the Advance time; only activity holds the advance, a resting pointer or focus does not (R6, R7, R8).
- **The deck's card width is the grid's own**, read from a `.card-grid` ruler, less 50 px in one column; never a
  literal (R3).
- **A bar's tooltip is its `title`, shown by `tooltip-m3.js`**, which adopts every `title`; a vote tooltip row carries
  `data-vote-tip` (R13).
- **The earlier voting decisions stand** (`voteGesture(poll)`, counts from the server, `VoteClient.enqueue`, the
  first-vote hint from `everVoted`): see STREAMLINE-VOTING below, whose deck entry has the details.

No server change.

The preceding feature is
`specs/20261209-121846-STREAMLINE-VOTING/plan.md` (research R1–R16, `data-model.md` — one index, one derived field, page
state; the contracts `contracts/ui.md` C1–C35 and `contracts/api.md`, and the quickstart live alongside it).
The requirements report is `requirements/20261209-121846-streamline-voting/requirements-report.md`: 16 findings, all
resolved; `requirements.md` beside it is the accurate record where the report's diagrams differ.
Decisions that are easy to get wrong:
- **The vote gesture is decided once, by `voteGesture(poll)`** (R1, R4; exposed on `window.PollCard` and as the card
  handle's `gesture`): `'tap'` only for a `Single-Choice Poll` that is a `Dynamic-Vote Poll`; every other poll is
  `'select'` and keeps the card's ballot face, in place. `voteOnBar(id)` is the one entry from a bar: `castTap` or
  `openBallot`. A select poll's bar always selects its choice, also when the front leaves choices out; the post-vote
  hold (`holdBallot`) is gone. `tabs.js` hides the maximized view's Vote tab while the card's gesture is `'tap'`.
- **A tap marks the bar at once but the counts are the server's** (R2): `showOwnChoices` changes only `myChoiceIds`;
  the counts move when `onVoted` applies the outcome. `settledChoiceIds` is what the server last confirmed, noted
  before any optimistic change, and `applyPoll` keeps the optimistic choices while `pendingVotes > 0`. A refusal puts
  the settled choices back and writes the error into `.poll-vote-notice`; no message is shown for it.
- **Votes wait in the page, never "please wait"** (R7): `VoteClient.enqueue(pid, choiceIds)` keeps one waiting entry
  per poll (a newer one resolves the older `{ ok: false, replaced: true }`) and sends one at a time once
  `nextAllowedAt` has passed; `pending()` counts waiting and in-flight votes. The server's vote floor is neither
  changed nor bypassed. `hasPendingVote()` joins the `beforeunload` prompt but not the discard dialog.
- **The vote's message is the snackbar** (R5, R8): `SharePoll.snackbar(text, { actions, duration })`, 6000 ms with
  actions; `You voted for "A"` / `Your vote was removed.`; **Undo** only on a Dynamic-Vote poll, sending the choices
  held before (`[]` after a first vote), then `Your vote was removed.` or `Your vote was restored.` with no action.
  The page adds its own through the card option `voteMessageActions(pid)` (Keep voting).
- **Marks** (R3): an own row has `is-mine` and a `.result-mark` (a check) leading its label; a votable multiple-choice
  poll draws a `.result-box` on every row, `is-ticked` on own ones. The mark is inside `.result-label` so the
  ink-on-fill copy carries it, and is built with `createElementNS`, never `innerHTML`.
- **Touch rows are 44 px** (R10): `tokenBarLayout(votable)` / `phoneBarLayout(votable)` raise a votable front bar to
  `TOUCH_BAR_MIN_HEIGHT` when `isTouchOnly()`; `PHONE_GRID_VOTE_ROW_HEIGHT` and `PHONE_VOTE_ROW_HEIGHT` are 44.
- **Instructions** (R11): a card that is not maximized writes only `standingInstructionSentences(poll, viewer)` (log
  in, the blocked reason, the Final-Vote warning, the owner's unpublished line) and hides the box when there are none;
  no card has a button for the rest (VOTING-DECK-STACK removed `button.instruction-help-btn`): the float opens by
  itself on an owner's unpublished poll, and from a phone's maximized read more. The `'hidden'`
  place is gone; a tap poll's "how" sentence is the same in every place and never names "Cast this vote".
  `devScripts/VOTING-INSTRUCTIONS.md` is regenerated by `npm run voting-instructions`.
- **The first-vote hint comes from `everVoted` on `GET /api/me`** (R12), never from browser storage, so `privacy.html`
  does not change. `hasEverVoted` (`src/votes/votePath.ts`) is one `EXISTS` over `votes` by `email`, served by the
  index of migration `024-votes-email-index`; a removed vote keeps its row, so it still counts. `placeHint()` in
  `tabs.js` puts `.first-vote-hint` on one card: the deck's, else the maximized one, else the first card of the tab
  shown whose `mayVote()` is true; `hintClosed` and `votedThisPage` are page variables.
- **The voting deck is a queue with one mounted card** (VOTING-DECK-STACK R1–R18, replacing the one-at-a-time deck):
  `queue[0]` is a `PollCard` with `deck: true` (every choice; Show Poll Details, Share and Follow as on a grid card;
  no Live Results), `queue[1..3]` are `button.deck-under` title strips from `<template id="votingDeckTemplate">`.
  There is no Skip, Full view or Back button and no end message: the deck returns to the tab when its last card has
  left. The queue is the tab's `state.order` rotated to start after the poll voted in, without it, kept to polls that
  are `OPEN`, published, votable and unvoted. `ADVANCE_MS` (3000), `SPIN_MS` (2000) and `FLIP_MS` (1000) drive the
  timers and, as `--deck-*-ms` properties, the CSS; reduced motion fades for 200 ms. While the top card leaves, the
  next poll's card is mounted under it in `.deck-incoming`, grows from its strip, and becomes `.deck-card` at the end. A card that holds the vote spins
  away, one passed over flips; a strip pressed during the advance spins the voted card at once. Only activity after
  the vote (`pointermove`, `pointerdown`, `touchstart`, `keydown`) restarts the advance; a resting pointer or focus
  does not; an open float or the share sheet (`SharePoll.isSharing()`) holds it; Undo cancels it. On return from the
  full view a top poll that holds the voter's vote starts the advance. The card width is the grid's, from
  `.deck-ruler.card-grid`, less 50 px in one column. The deck is one history step (`history.state.votingDeck`); Show
  Poll Details pushes the usual `maximizedPid` step over it and `restore` resumes the deck. Keep voting from the
  maximized view takes that view's
  step. Leaving awaits the deck card's `confirmLeave()`.

One migration (an index), one field on one response, no new route, table, cookie, storage key or setting.

The preceding feature is
`specs/20261209-120539-REMOVE-TRACKING-COMMENTS/plan.md` (research R1–R14, `data-model.md` — in-memory state of one run,
no server change; the contract `contracts/cli.md` K1–K4 and the quickstart live alongside it).
The requirements report is `requirements/20261209-120539-remove-tracking-comments/requirements-report.md`: 14
findings, all resolved. Built on `main` at `11274d8`; merged into `main` after STREAMLINE-VOTING.
Decisions that are easy to get wrong:
- **Comments are found by syntax, never by text search**: the TypeScript parser for `.ts`/`.js`/`.mjs` (trivia gaps
  between leaf tokens), hand scanners for CSS, HTML, PowerShell, Terraform; strings and test titles never change (R1–R5).
- **A qualifying comment goes whole**, and adjacent own-line `//`/`#` comments at one indentation are one comment (R6).
- **Two passes**: any failing file → nothing written; `.ts`/`.js` are written only if their code tokens are unchanged (R9).
- **Never processed**: `src/public/vendor/`, any `fixtures/` folder, the script and its test (R10).
- **The sweep is a commit of its own**, its hash in `.git-blame-ignore-revs`; the constitution goes to 1.3.0 first (R11).

No server change: one developer script (`npm run remove-tracking-comments`, `devScripts/remove-tracking-comments.ts`), the
constitution at 1.3.0, and one sweep commit.

The preceding feature is
`specs/20261207-140613-POLL-CARD-MODAL/plan.md` (research R1–R16, `data-model.md` — page state only, no server change;
the contract `contracts/ui.md` C1–C14 and the quickstart live alongside it).
The requirements report is `requirements/20261207-140613-poll-card-modal/requirements-report.md`: 15 findings, all
resolved. Built on `origin/voting2` (tweaks up to 355), merged at `8a56329`; reached this chain through the merge at `eba850e`.
Decisions that are easy to get wrong:
- **The phone card dialog is hand-built, never `<dialog>`/`showModal()`**: the header must stay usable; the dialog and
  scrim sit at `z-index: 40` after `.tab-bar-wrap`, under the header (41) (R2, R3).
- **Its height only grows while open**: `min(var(--card-dialog-grown), 100dvh − header)`; the grown value resets on
  each open (R4).
- **Closing after Save / Go Live / Cancel hooks onto the card's `deps.refresh`**, not the card's save code (R9).
- **Step ✓ means "complete", not "visited"**: `stepComplete(n)` reuses `titleIsSet`, `choicesProblem`,
  `duplicateMessage`, `scheduleProblem`; `wizard.visited` stays for its other readers (R13).

No server change: no migration, route, table, cookie, storage key or setting; the two card scripts' Step tabs and button row.

The preceding feature is
`specs/20261206-110940-LOGIN-VERIFICATION-CODE/plan.md` (research R1–R14, `data-model.md` — the verification code row,
no migration; the contracts `contracts/api.md` A1–A5, `ui.md` C1–C19, `email.md` E1–E3 and the quickstart live alongside it).
The requirements report is `requirements/20261206-110940-login-verification-code/requirements-report.md`: 16 findings, all
resolved. Built on `origin/voting2` (`a970217`, R1).
Decisions that are easy to get wrong:
- **Own code rows, not BetterAuth's email-OTP plugin** (R2): `src/auth/loginCodes.ts` stores one code per request in the
  existing `verification` table; one code and one link from one request, finishing through the link's own path.
- **A code row is keyed by the browser** (R3): identifier `login-code:<hashToken(signin_binding)>`, value
  `{"loginCode": <email>, "kind": "login"|"create", "mac", "tries", "linkId", "stay", "pid", "tab"}`, `expiresAt` the
  link's (15 minutes). It must never start `{"email":`, or `supersedeLoginLinks` (a `LIKE` on that prefix) deletes it.
- **Code and link share a fate through `linkId`** (R4): a code is valid only while its link row exists (the magic-link
  row `hashToken(token)`, or `create-account:<hashToken(token)>`); using the link deletes that row, a new request
  supersedes it, and a correct code finishes through `mintLoginToken` (which supersedes the link) + `completeSignIn`.
- **Where the code is made** (R5): since MEMORABLE-LOGIN-CODES a listed word, or a listed three-letter entry and a digit
  (`generateLoginCode`, `src/auth/loginCodeWords.ts`), drawn by `crypto.randomInt` in `issueLoginLink` and passed in the magic-link
  `metadata`; `sendMagicLink` stores the row and calls `mailer.sendLoginLink(email, url, code)`. For an address with no
  account `request-login-link` issues the create-account token, stores the row and sets `signin_binding` too (R11, so the
  response does not reveal registration; the honeypot branch sets none). The minted-token path stores no code.
- **Never stored readable or logged** (R6): `mac = HMAC-SHA256(ENV_BETTER_AUTH_SECRET, bindingHash + ":" + code)`,
  compared with `timingSafeEqual`; codes never go in a log, URL, subject or preheader.
- **Tries** (R7): since MEMORABLE-LOGIN-CODES `checkLoginCode` counts a wrong code for the code (`ENV_LOGIN_TRY_LIMIT`,
  default 4, the last deleting the row) and for its address (10 in 24 hours, a `code-tries:` row) in one transaction.
  Separately `RATE_LIMITED.verifyCode` with a fixed `VERIFY_CODE_CHECKS_PER_WINDOW = 10` per client
  in the email window, the existing 429.
- **`POST /api/auth/verify-code`** (R8): `nativeOnly`, same-origin check, no human check; body
  `{code, acceptedTerms?, termsVersion?}`; `stay`, `pid`, `tab` come from the row. Login: `isAllowed`, delete the row,
  `mintLoginToken`, `completeSignIn` → `{redirect}`.
- **A new-account code is not used up by the Create Account step** (R9): without accepted Terms it answers
  `{step: "create-account", email: <masked>, termsVersion}`; with them, `finishCreateAccount` (shared with
  `createAccountFromLink`) creates the account, records the agreement and uses up both rows.
- **Restoring after a reload** (R10): `GET /api/auth/verify-code/pending` (`no-store`) answers `{email}` while a code row
  exists for the binding cookie; the Log in card and Create Account page call it before `HumanCheck.gate`. No storage key.
- **The code field** (R12): one input (`autocomplete="one-time-code"`, now `inputmode="text"`, no `maxlength`) over
  presentational boxes, `codeEntry.js` (`window.CodeEntry.create` / `createStep`) shared by both pages, with
  `code-entry-m3.css` after `human-check-m3.css` in `LAYER_ORDER`.
- **Emails** (R13): `layout()` gains `code` (under the heading) and `link` (one plain line); the login and create-account
  emails lose their button; the policy links show for an `action` or a `link`.

No migration, table, cookie, storage key or setting change; two routes (`verify-code`, `verify-code/pending`) and the
wording on the card, Create Account page, Privacy Policy and cookie banner.

The preceding feature is
`specs/20261129-003702-VOTING-FACE-INSTRUCTIONS/plan.md` (research R1–R17, `data-model.md` — the Voting Instruction
tables and the ballot selection rules, nothing stored; the contract `contracts/ui.md` V1–V24 and the quickstart live
alongside it).
The requirements report is `requirements/20261129-003702-voting-face-instructions/requirements-report.md`: 24 findings, all
resolved.
Decisions that are easy to get wrong:
- **Almost all client-side** (R1): the one server change is the add-choice refusal text in `src/routes/pollsApi.ts`
  ("The added choice uses language that is not permitted.", code `UNACCEPTABLE_LANGUAGE` unchanged), with its
  `postman/openapi.json` example and two tests.
- **No `.vote-btn`** (R2, R3, R9): a votable `.result-row` (`role="button"`, `tabindex="0"`, "Vote: <label>",
  `is-votable`; Enter / Space too) opens the ballot through `openBallot(id)`, which keeps the old button's checks in
  order: sign-in, editing, blocked, the post-vote hold (`holdBallot`, `ballotHeldUntil`). `mayOpenBallot()` replaces
  `voteOffered`; `.more-row`, `.show-all-row` and `li.add-own-item` never open the ballot. `ballotOpensMaximized()`
  also opens maximized when `ballotRows() > 10`; `tabs.js` passes `how.choice` to `showVoteFace`.
- **The clicked choice** (R4) is selected (added to the pending selection or the recorded vote on a multiple-choice
  poll), scrolled into view only when out of sight (below `FixedChrome.height()` when maximized) and focused with
  `preventScroll`; it is dropped while the results list leaves choices out.
- **The baseline is the recorded vote** (`myChoiceIds`, as a set), never what the face opened with (R5): one
  `selectionChanged()` enables every Cast copy (`.submit-vote-btn`, `.top-submit-btn`, the phone `#voteBar`) and decides
  whether leaving opens the discard dialog; they can never disagree.
- **The Voting Instruction** (R6, R7): the pure `votingInstructionLines(poll, viewer, face)` (exposed on
  `window.PollCard`) returns how to vote, the dates (`Intl.DateTimeFormat`, medium / short) and who may vote; it is
  built from DOM nodes, never `innerHTML`, and re-written only when its text changed, so an expanded box stays
  expanded. `.voting-instruction` sits after `.poll-notes` on the front (only before a first vote) and after
  `.poll-title-wrap` on the back; the notes' 2-line clamp and read more / read less. The guest on a closed poll reads
  "There are <n> choices.", not "Log in to vote". `p.multi-help` is gone (R8).
- **`window.DiscardDialog.ask`** (`discardDialog.js`, R10) serves both the card and the admin page, moved from
  `adminCard.js`'s `askToDiscard`; the admin dialog is unchanged (backdrop = Keep editing); the card's has no
  `backdropValue` and `escapeValue: 'stay'`. `index.html` loads it before `pollCard.js` with `discard-dialog-m3.css`
  (`LAYER_ORDER`).
- **The ways off the voting face ask first** (R11): `.back-btn`, `.top-back-btn`, Minimize, the maximized back arrow and
  Escape (one `tabs.js` `leaveMaximized()`), and the browser back (`onHistoryStep` re-pushes the same step, then asks)
  await `confirmLeave()`. Discard restores the recorded vote and clears `pendingSelection`; Cast submits and stays on a
  refusal. Forced flips (layout, editing, closing, after a vote) never ask and keep `pendingSelection`. A
  `beforeunload` listener exists only while a card has unsaved choices (R12).
- **Selected rows** (R13): white text (`--crowdpoll-on-selected-choice`) on `selectedFill`, the scheme's fill darkened in
  0.01 HSL steps until white reaches 4.5:1 (`--bar-fill-selected`, `-dark`); a Required pair in `COLOR-CONTRAST.md`,
  checked by `tests/color-contrast.test.ts`.
- **Small changes** (R14, R15): the add-your-own placeholder "You may enter your own choice, then press ↵." / "… Enter.";
  `PHONE_VOTE_ROW_HEIGHT` 52 → 48; `.add-own-item` corners match the rows (8px, 10px on the phone).
- Nothing stored; no cookie, storage key, route, address or setting.

No route, payload, table, address or setting change; one server message reworded.

The preceding feature is
`specs/20261122-012539-VOTING-CENTER-UI/plan.md` (research R1–R20, `data-model.md` — the add-your-own row's client
state and the visibility and layout rules, nothing stored; the contract `contracts/ui.md` V1–V22 and the quickstart live
alongside it).
The requirements report is `requirements/20261122-012539-voting-center-ui/requirements-report.md`: 23 findings, all
resolved.
What was built:
- **A client-only change** (R1): everything is in `src/public/` and `README.md`; `POST /api/polls/:pid/choices`, the
  vote and bookmark routes, payloads, tables and `postman/openapi.json` are unchanged. The server still checks who may
  add, duplicates, the maximum, the label length and the add rate (429).
- **The add-your-own row replaces the Add Choice dialog** (R2, R10): `createAddOwnRow` builds, once per face, an
  `li.add-own-item` (`input.add-own-input`, `span.add-own-counter`) and a `p.add-own-support` (`aria-live`) under the
  face's bar area. `renderPollResults` / `renderVotingOptions` clear every child except `li.add-own-item`, insert the
  rows before it and append it when missing; the in-place results path counts it. `addChoiceDialog.js`, its button,
  ripple selector and rules are gone; `add-choice-m3.css` became `add-own-m3.css` (`LAYER_ORDER` follows).
- **Who sees it** (R3): `mayAddChoice()` (unchanged) and below `maxChoices`, not editing and published; both faces,
  compact and maximized, every tab and `/poll/<pid>`. A hidden row keeps its element, `hidden` and emptied.
- **It is one bar** (R4, R5): both renderers take `addOwn`; the layout counts it, `fitting()` reserves a place for it,
  `ballotOpensMaximized()` compares `data.length + addOwn` with the capacity, and the forced turn-back of a compact
  Voting Center waits while the row has focus or text. It is last: after "More choices" / "Show all" on the front, after
  the choices on the back. A click on it only focuses it (R6).
- **Adding** (R7, R8): Enter calls `saveChoice(label)`; nothing is sent while a request is in flight, for empty text or
  a duplicate (`keyOf`). Success empties the field, keeps focus and shows the "Choice added" snackbar; a refusal keeps
  the text, sets `aria-invalid` and shows the message in the support line. The placeholder says "↵" on a touch-only
  device, "Enter" otherwise; Escape empties the field. Its look is tokens only, with the new
  `--md-sys-color-surface-container-lowest` (`#FFFFFF` / `#0A0F0B`) (R9).
- **A grid reorder keeps a row in use** (R18): `createGrid`'s `render` in `tabs.js` notes a focused `.add-own-input` and
  its selection and re-focuses it (`preventScroll`) after `insertBefore` moves the card.
- **Buttons** (R11, R12): "Cast Your Vote"; "Cast this vote" / "Cast these votes" / "Remove vote". The front's sizers
  keep the old labels ("Submit vote(s)", "Remove vote"); the ballot's take its own ("Cast this vote" / "Cast these
  votes", "Remove vote"); `.btn-vote-label` is `width:0; min-width:100%`, so the sizers set the width; `fitLabel` shrinks the label in 0.5px steps to 9px, then wraps. The primary button is on the left, the
  flip-back on the right, the phone `#voteBar` likewise; Live Results keeps the right edge on the front.
- **Long ballots** (R13, R14): a maximized desktop ballot of 10 or more choices shows
  `.actions--top` (no divider) (`.top-submit-btn`, `.top-back-btn`) under the title, kept in step with the bottom row by `syncTopRow`;
  the names differ because `tabs.js` and the suites find `.submit-vote-btn` / `.back-btn` by `querySelector`. A
  multiple-choice ballot shows "You may select more than one choice." (`.multi-help`) under each shown action row.
- **Follow** (R15, R16): the maximized back face's `.poll-title-row` has a `.bookmark-btn` between Share and Maximize
  (hidden on a compact card by `pollCard-m3.css`); `bookmarkBtns` keeps both faces in step. Watch reads "Follow" /
  "Following" everywhere users see it; the tab name `watching`, `#watching-eye`, `bookmark` routes and
  `mayWatch`/`canWatch` keep their names.
- **Who Voted** (R17): the date column is "Vote Cast Date".
- Nothing stored; no cookie, storage key, route, address or setting (R20).

No server, route, payload, table, address or setting change.

The plan merged with it (branch `color-scheme`):
`specs/20261120-175903-COLOR-CONTRAST/plan.md` (research R1–R12, `data-model.md` — colour roles per scheme, contrast
pairs, the result-colour derivation, the palette, nothing stored; the contracts `contracts/colors.md` C1–C14,
`contracts/guardrail.md` G1–G8 and the quickstart live alongside it).
The requirements report is `requirements/20261120-175903-color-contrast/requirements-report.md`: 14 findings, all resolved.
What was built:
- **`m3-tokens.css` sets the aliases for both schemes** (R1): a Light block `:root:not([data-theme="dark"])` beside the
  Dark `:root[data-theme="dark"]` one sets `--ink`, `--paper`, `--paper-raised`, `--line`, `--track`, `--muted`,
  `--choice-unselected` and the new `--choice-edge` (the amber `--choice-selected` / `--on-choice-selected` were later
  removed). The legacy `:root`
  palettes of `tabs.css`, `pollCard.css` and `site.css` are shadowed, not edited; their
  `--amber` and `--shadow` still apply (`--moss` and `--moss-dark` were later retired).
- **Page, card and border** (R2, R3): page `#E5EAE2` / `#0A0E0B`, card `#FFFFFF` / `#1C211D` (`surface-container`),
  border `#A3ABA2` / `#4A524B`; Light `--muted` is `on-surface-variant`.
- **Vote rows** (R4): every row has a 1 px inset `--choice-edge` (`pollCard.css`, a `box-shadow`, so nothing moves and
  the phone row's transparent border keeps it inside); a selected row takes its choice's bar colours: the bar's fill,
  with its label, radio ring, dot and check in the bar's text-on-fill colour (`pollCard-m3.css`). Rows are never focusable and
  have no disabled look, so no focus or disabled pair exists.
- **One lift rule for bars** (R5, R7, R8): `barColorsFor` / `darkBarColorsFor` take the stored colour and derive
  `fill = lineColorOn(stored, card)` (`#FFFFFF`, `RESULTS_DARK_SURFACE` `#1C211D`), `track = trackOn(fill, card, tint)`
  (largest tint ≤ 0.9 / 0.8 in 0.05 steps reaching 1.5:1), the track's 7:1 ink, and `inkOnFillFor(fill, stored)`
  (an override only if ≥ 4.5:1 on the drawn fill, else black or white). `applyBarColors` writes `--bar-fill`,
  `--bar-track`, `--bar-ink`, `--bar-ink-on-fill` and their `-dark` twins; nothing on a row is an inline colour any
  more, and `pollCard-m3.css` draws `.result-fill` and `.result-ink-on-fill > *` from them. Stored colours never change.
- **Palette** (R6): darkslategray → saddlebrown `#8B4513`, gray → olivedrab `#6B8E23`, coral → darkgoldenrod
  `#B8860B`, same positions; the drawn base palette keeps ΔE ≥ 13 in each scheme.
- **The graph is drawn on the card colour** (T020): `.maximized-space-right` is `--paper-raised` (it was
  `--md-sys-color-surface`, `#0F1511` in Dark) and the phone layout's `.maximized-graph` gets a `--paper-raised`
  background, so `lineGraph.js`'s `surfaceHex()` finds the card colour and a line equals its bar's fill; `lineGraph.js`
  is unchanged.
- **The guideline is the test's data** (R10, R11): `devScripts/COLOR-CONTRAST.md` holds the Frozen colours and Required pairs
  tables; `tests/color-contrast.test.ts` parses them, resolves each role per scheme through the cascade (Light alias
  block, legacy palettes, Light roles; Dark block, legacy, Light roles) one `var()` at a time, and checks every row;
  it also loads `pollCard.js` in a bare jsdom (no server, no database) and checks every palette, Yes/No and creator
  colour's fill, track and inks and the ΔE rule.

The plan before it:
`specs/20261119-182343-DEEP-LINKS/plan.md` (research R1–R10, `data-model.md` — tab names, the link request, `chooseTab`
and the address states, nothing stored; the contracts `contracts/links.md` L1–L12, `contracts/share.md` S1–S9 and the
quickstart live alongside it).
The requirements report is `requirements/20261119-182343-deep-links/requirements-report.md`: 15 findings, all resolved.
What was built:
- **The server chooses the tab** (R2): `GET /?PID=<pid>[&tab=<tab>][&q=<terms>]` in `pages.ts` reads `parseTab` and the
  trimmed terms and calls `resolveSharedLink(…, { tab, hasTerms })`; `decideSharedLink` reads the caller's `voted` and
  `bookmarked` `user_polls` rows for the poll in one select and sets `landing.tab = chooseTab(facts, request)`, a pure
  function: the asked tab when it fits (Your Polls for the creator; Shared With You for `private && !created`; Your
  Votes for a voter; Watching for a watcher; Home, Trending, Newest for a published public poll; Search with terms;
  Live never), else Your Polls → Shared With You → Your Votes → Watching → Home. A public poll with no tab now lands on
  Home, not Trending. Refused and unpublished answers are unchanged. `landingUrl` writes `q` after `tab` when the tab is
  Search. Logged as `[link] Poll link opened: <tab or notice> (asked <tab or none>)`.
- **`LANDING_TABS`** in `sharedLink.ts` equals `TAB_NAMES` in `tabs.js` (`shared-link-tab.test.ts` reads the file);
  `CardShell` keeps its own copy for the login pages, which do not load `tabs.js`.
- **The address while maximized** (R1, R3): `addressWithPoll(pid)` / `addressWithoutPoll()` in `tabs.js` set or delete
  `PID` and keep every other parameter and the hash. A card's maximize pushes `{maximizedPid}` at
  `/?tab=<tab>&PID=<pid>`; a landing or a history return replaces; `restore`, `dropMaximizedStep`'s
  `addressAfterDrop`, the not-found history branch and `showTabInAddress` remove `PID`. `/poll/<pid>`
  (`body[data-poll-page]`) keeps its own address.
- **Search words** (R3): `Tabs.showSearchTerms(terms)` replaces the address with `tab=search` and `q` (deleted when
  empty); `searchTab.js` calls it after a submit and on Clear. A second search inside the request floor is refused,
  as before.
- **The kept card** (R4): a retained card (a Trending/Newest drop, or a landing on a poll the list lacks) closed in
  place goes first in the grid with focus on its maximize button and becomes the grid's `keptPid`; `render` neither
  unmounts nor moves it and offsets the others by one. `releaseKept()` runs before each render of a server answer
  (`trending.js`, `newest.js`, `searchTab.js`, the personal tabs' answer handler) and the next render drops it unless
  the list holds it. A tab change while the card is shown closes with `left: true` and removes it; a Watch, a Remove
  or a return to the tab keeps it. Maximizing it again makes it retained again.
- **Share** (R8): `sharePoll.js` (`window.SharePoll`: `link`, `copy`, `share`, `snackbar`) offers `/?PID=<pid>` only, by
  `navigator.share` (an `AbortError` says nothing, any other error copies) or the clipboard, with "Link copied" /
  "Could not copy the link" in the `.m3-snackbar`. `pollCard.js` has a `.share-btn` before Watch on the front and
  before Maximize on the back, shown for `WAITING TO OPEN`, `OPEN` and `CLOSED` only, named "Share poll: <title>",
  with `.has-share` on the question row for the title's reserve; the click stops at the button. The admin "Copy poll
  link" calls `SharePoll.copy`. Loaded before `pollCard.js` and `adminCard.js`, and in the test page loaders.
- **Through login** (R6): `tab` rides beside `PID` (`sharedLinkQuery(pid, tab)` on the server; `CardShell.sharedTab`,
  `sharedLinkQuery` and `withSharedLink` in the browser): the guest redirect, signed-in `/login` and `/create-account`,
  the request bodies (`tab` beside `pid`), the magic-link metadata and emailed verify link, its redirects, the
  not-launched and invalid-link addresses, `/confirm-signin`, the create-account invitation and the provider
  `callbackURL`. Invitation links carry none. `postman/openapi.json` documents `tab` (and `q` on `GET /`).
- **Tests**: `shared-link-tab.test.ts` (names, `chooseTab` table, redirects, nothing written, login), `client-share-button`,
  `client-search-address`, and new cases in `client-maximized-history`, `client-landing`, `client-maximized`,
  `client-tab-address`, `client-home`, `client-login-pid`, `signin-pid` and `client-admin-wizard`. The cached answer to
  a search is kept across tests, so each search test uses its own words.

The plan merged with it (branch `poll-admin`):
`specs/20261119-144614-POLL-ADMIN-IMPROVEMENTS/plan.md` (research R1–R16, `data-model.md` — one column, two payload
fields, the row's and the Choices field's states; the contracts `contracts/api.md` A1–A6, `contracts/ui.md` U1–U17 and
the quickstart live alongside it).
The requirements report is `requirements/20261119-144614-poll-admin-improvements/requirements-report.md`: 18 findings,
all resolved; where it speaks of choices "locked by votes" and a "... view" link, the plan's R13 is right (neither
exists).
What was built:
- **Every admin list is rows**: `adminList.js` has one list path (`cardElements` is gone); the first load and
  `selectTab` load with `fresh: true`, so a list of one opens it; Create New Poll goes to Newest, opens the new
  poll's row and its wizard (R1–R3).
- **`canWatch`** on both admin list routes' rows, from `mayWatchMany` unchanged (email plus View Polls; an admin
  email counts), so an unpublished poll never has it. It is not named `canOpen`: `capabilitiesFor` already returns
  `canOpen` for the Open state action and its spread would overwrite it (R5). While `canWatch` is `true`,
  `paintOpenLink` draws `a.admin-result-open` (`/?PID=<pid>`, "View Poll: <title>", tooltip "View Poll") before the row's button, as
  its sibling, never inside it (R4).
- **`choices_in_entered_order`** (migration 023, default false; `choicesInEnteredOrder` in the payloads, `UPDATE_FIELDS`,
  `projectPoll`, `deltaClient.js`, duplicates): applied at once on any poll, never held in `pending_update` (R6).
  `pollCard.js` keeps `data` share-sorted; `resultsView` wraps the old ranking (`rankedView`) with `inDisplayOrder`,
  and `ballot()` returns `inDisplayOrder(data)`; colours follow the choice (R7).
- **Info icons** (`infoButton`, `showInfo` — also exported on `window.AdminCard`): a `button.wizard-info` beside a
  label, never inside one; rows that take one are a `div` whose `label[for]` parts name the control
  (`m3RadioRow(..., info)`, `infoSwitchRow`); the dialog sets every text through `textContent`, has one Close, and
  Escape, Close or the backdrop close it; the three `details.wizard-help` blocks are gone (R8–R11).
- **The Choices field** is a preview (`div.wizard-choices-preview`: five lines and "... edit", the Notes link's
  button) until `wizard.choicesOpen`; the open list is today's textarea under a `notes-editor-bar` (Cancel asks
  through `confirmDiscard` when the text changed); `commitChoices()` runs beside `commitNotes()` at the four sites;
  Paste works on `wizard.choicesText` in the preview; `lockStep`'s step-3 line also covers the preview's link (R12,
  R13).
- **"Voters may add choices"** is at the end of step 3 (private polls), below "Display Choices in the order above";
  its summary line and the "Choices are shown in the order entered." line point to step 3 (R14).
- **Tests**: `client-admin-rows`, `client-admin-info`, `client-admin-choices-field`, `client-entered-order`,
  `polls-entered-order`, `polls-admin-can-watch`; the wizard suite's `choicesBox` opens the list first.

The plan before it:
`specs/20261118-160304-CLIENT-CODE-OBFUSCATION/plan.md` (research R1–R15, `data-model.md` — build inputs, mode and
checks, nothing stored; the contract `contracts/build.md` B1–B16 and the quickstart live alongside it).
The requirements report is `requirements/20261118-160304-client-code-obfuscation/requirements-report.md`: 14 findings,
all resolved; where it speaks of the obfuscator's "light" setting, the plan's R2 is right (no wrapper, rotation or
shuffling: the fuller setting fails the size limit).
What was built:
- **The build transforms a copy**: `devScripts/build-assets.ts` calls `buildAssets` (`devScripts/assetTransform.ts`),
  which copies `src/public` to `dist/public`, transforms the top-level `.js`, `.css` and `.html` files there, then
  fingerprints those bytes, so both copies of a file are the transformed one (B7). `src/public/`, `npm run dev` and
  `npm test` are untouched, and nothing under `src/` reads the switch (B15, B16).
- **Tools** (exact-version `devDependencies`): `esbuild` 0.28.2 (scripts: `minify`, `target: "es2020"`; sheets:
  `minify`), `javascript-obfuscator` 5.10.1 (a base64 string table: `stringArray`, `stringArrayThreshold: 1`,
  `stringArrayEncoding: ["base64"]`, `simplify`, `compact`, `identifierNamesGenerator: "mangled"`,
  `target: "browser-no-eval"`, `seed: 1`; wrappers, rotation, shuffling, index shift and every other transformation
  written out as off), `html-minifier-terser` 7.2.0 (`collapseWhitespace`, `conservativeCollapse`, `removeComments`,
  `keepClosingSlash`), `@jridgewell/remapping` 2.3.5 (source maps only). They are loaded with `import()` only when
  the switch is on; a missing one stops the build with
  `ENV_OBFUSCATE_ASSETS is on but <package> is not installed; run npm ci --include=dev`.
- **No top-level, global or property name is renamed** (the scripts share one global scope). The decoder's two
  global functions are named after their script by `decoderPrefix` (`_pollCard_a`, `_pollCard_b`): with one name
  for all, a later script answered an earlier one's lookups with its own strings. Two scripts whose names give the
  same prefix stop the build.
- **`ENV_OBFUSCATE_ASSETS`**: `on`, `off` or unset (on), no trimming or case folding; any other value stops the
  build with `ENV_OBFUSCATE_ASSETS must be "on" or "off" (got "<value>")` before anything is written; not in
  `loadConfig`; unset in `infra/app.tf` (B1–B3).
- **Four checks stop the build and remove `dist/public`** (B9): a file in scope unchanged (`checkTransformed`, empty
  excused) or not transformable, the gzip-9 total larger (`checkCompressedSize`), a script that does not compile
  (`checkCompiles`, `node:vm`), a page reference missing from the manifest. The last two run on a readable build too.
- **Measured 2026-11-18**: `[build] compressed size: 278434 → 260096 bytes (-6.6%)` over 36 scripts, 35 sheets and
  12 pages; the per-script decoder names cost 4,680 of those bytes. `LIGHTER_SCRIPTS` (shortened only) is empty;
  `app.js` is the first candidate (B14).
- **It deters, it does not prevent**: public tools undo the string table; nothing private belongs in a client file.
- **Source maps** only with `npm run build -- --source-maps`, in the git-ignored `dist-maps/`, with the built bytes
  unchanged; a build without the flag removes the folder (B13).
- **Tests**: `tests/build-assets.test.ts` (fixture in `tests/fixtures/build-assets/`, and `src/public` built once
  through `siteBuild()`); `npm run test:built` (`vitest.built.config.ts`, `TEST_PUBLIC_DIR=dist/public`) runs the
  `client-*` suites on the built files. `client-viewport-width.test.ts` allows the two decoder names and compares the
  viewport declaration without regard to spacing after commas, which the page minifier removes.

The plan before it:
`specs/20261117-131915-WIDE-MORE-CHOICES/plan.md` (research R1–R12, `data-model.md` — derived values and the wide
card's states, nothing stored; the contract `contracts/ui.md` W1–W10 and the quickstart live alongside it).
The requirements report is `requirements/20261117-131915-wide-more-choices/requirements-report.md`: 8 findings, all
resolved; where it speaks of the row's chevron, the plan's R9 is right (there is none).
Decisions that are easy to get wrong:
- **A wide card never scrolls**: one that holds fewer bars than the poll has shows `fittingChoices` (own choices
  first, then leaders, `capacity − 1` places) and a "More choices" row sized as one more bar (R1–R3).
- **Each side decides for itself**: the notes are on the front only, so the ballot may fit when the bars do not;
  Vote opens the maximized view only when the ballot does not fit (`ballotOpensMaximized`), and a flipped card whose
  ballot stops fitting returns to its results side with the selection kept (R5).
- **A wrap with no height fits everything**, and the grid re-renders its cards when it returns (R4).
- **The maximized view's rules are the phone's at every width**: `MAXIMIZED_LIMITS`, "Show all N choices" and
  "Show fewer choices"; only the card's rule differs by width (R6).
- **"Show more" asks for the notes at every width**: `revealNotes` measures `.extras-tabs` in the phone layout and
  `.maximized-notes` above it (R8).
- **The wide rows' styles are in `pollCard-m3.css` under `not all and (max-width: 640px)`**; `phone-card-m3.css`
  is not edited (R9).

The plan before it:
`specs/20261117-050854-FIXED-WIDTH-640/plan.md` (research R1–R10, `data-model.md` — three viewport states, two
layouts, nothing stored; the contracts `contracts/viewport.md` V1–V5, `contracts/breakpoints.md` B1–B6 and the
quickstart, which is the device checklist, live alongside it).
The requirements report is `requirements/20261117-050854-fixed-width-640/requirements-report.md`: 10 findings, all
resolved; where it says the older 481–639 px sheets are deleted, the plan's R6 is right.
Decisions that are easy to get wrong:
- **Two fixed widths**: held under 480 → `width=480`; held 481–639 → `width=640`; exactly 480, or 640 and wider → the
  device's own width (R1).
- **One boundary, 640 px inclusive**: every phone query is `max-width: 640px`, the wide side `640.02px` or
  `not all and (max-width: 640px)`; `phone-sheets.test.ts` refuses `639.98px`, `max-width: 480px` and
  `min-width: 640px` in any sheet or script; the phone layers' declarations did not change (R3, B2).
- **The older blocks are re-labelled, not deleted**: the phone layout depends on part of them; only declarations a
  phone layer overrides with the same selector are pruned (the table is in research R6), and `--single-column` with
  `isSingleColumn()` is gone (R6, B4).

The plan before it:
`specs/20261113-140600-PHONE-LAYOUT-REDESIGN/plan.md` (research R1–R15, `data-model.md` — `essentialChoices`, the
card's view state and the history key, nothing stored; the contracts `contracts/phone-layout.md` P1–P6,
`contracts/poll-card.md` C1–C5 and H1–H6, `contracts/removed-results.md` X1–X4 and the quickstart, which is the device
checklist, live alongside it).
The requirements report is `requirements/20261113-140600-phone-layout-redesign/requirements-report.md`: 14 findings,
all resolved; its design section predates three of them, so `requirements.md` and the spec are right where they differ.
Decisions that are easy to get wrong:
- **The phone layout is `@media (max-width: 640px)`** (480 px when written; see above): three last-loaded layers
  (`phone-m3.css`, `phone-card-m3.css`, `phone-admin-m3.css`) override the older phone rules; the 480, 360 and
  320 px blocks are deleted, with the wizard's 292 px floor (R1, R12). `.page` is at least 480 px wide.
- **Sizes come from the tokens**: typescale × 1.25 in `m3-tokens.css` under the same query, `label-small` held at
  15 px; no phone rule multiplies a token down; 64 px targets are a transparent `::after` halo (`inset:-8px`) on 48 px
  controls or 64 px rows (R2, R3). The home tab bar's tabs are 64 px rows (56 px was planned), and the row under the
  bar is 64 px (R11). Sizes are layout pixels, the same at the 480 and the 640 px layout width.
- **Scripts ask `PollCard.isPhoneLayout()`** (`matchMedia("(max-width: 640px)")`), not a CSS marker (R4).
- **`essentialChoices`**: six leaders (all if ≤ 6) on a phone grid card (TWEAK102), ten (all if ≤ 12) maximized, of which only those above 2%
  (above 0% if ≤ 12) when any is (TWEAK05, on trial), own choices added after the leaders; the combined share shows on single-choice polls only; the voting side always lists every choice (R5). The maximized limits now apply at every width; above 640 px the card uses `fittingChoices`.
- **Rows are marked `is-phone` and sized by the sheet**: `phoneBarLayout()` gives 30 px bars 8 px apart and 52 px
  voting rows; the script writes no font size on a phone row, `phone-card-m3.css` sets it from `label-large`. The
  maximized view uses the same sizes in the phone layout, not `maximizedBarLayout` (R6).
- **Vote with hidden choices opens the maximized view on its voting side** (above 640 px: when the ballot does not fit; `onMaximize(pid, { face: "vote" })`, then
  `showVoteFace()`); such a card builds no ballot on its back until it is turned (R6, R7). The Submit bar (`#voteBar`)
  only clicks the card's own `.back-btn` and `.submit-vote-btn` and copies Submit's label and disabled state; it
  leaves Add Choice in the card, hides the card's own Back and Submit and the Back-to-top button, and sits at
  `bottom: var(--cookie-banner-offset, 0px)` (R9).
- **The maximized view's extras share a tab bar in the phone layout** (`.extras-tabs` of `button.extras-tab`: Read More,
  Polling History, Who Voted; one section shown, the leftmost available by default, a missing one `aria-disabled`); the
  voters report and the graph are asked for when their tab is first shown, at once above 480 px. The
  face turned away is `position:absolute`, so the card is as tall as the side showing; the 0.7 s rotation is kept for
  the maximized flip, with `perspective-origin` held near the top of the card (R8).
- **Back**: a view opened from a card pushes `{maximizedPid}` at the same address, at every width; every other way of
  closing calls `history.back()`; a link landing pushes nothing (R10). A close that is not the browser's Back or an
  on-screen control (a tab change, a search, a login change) drops the step on the next turn of the event loop, and
  the `popstate` listener carries the address written in that turn over to the step it lands on. A step still in the
  state on load is cleared with `replaceState`, not reopened. Tab changes still use `replaceState` only.
- **Poll Results is gone** with its three API routes and `exportPoll*`; `computeResults` stays (R13). `src/public/`
  holds 12 pages; the four removed addresses answer `404` for every caller (`tests/removed-results.test.ts`).
No migration, setting, cookie, storage key or dependency; three new stylesheets, one page and three routes removed.

The plan merged with it (branch `line-graph-fix`):
`specs/20261113-150353-LINE-GRAPH-READABILITY/plan.md` (research R1–R10, `data-model.md` — five in-memory fields, nothing
stored; the contract `contracts/ui.md` U1–U7 and the quickstart live alongside it).
The requirements report is `requirements/20261113-150353-line-graph-readability/requirements-report.md`: 8 findings,
all resolved.
Decisions that are easy to get wrong:
- **The response is in choice order, not share order**: `lineGraph.js` orders the series by current share itself and,
  above 10 lines, draws the leading ones (`leadingCount()`: 80% of the shares, 10 at most); `drawnSeries()` feeds the legend, lines, markers, Y axis and announcement (R2, R8).
- **The legend is the readout**: no `.line-graph-tooltip`; moving the selected time changes text only, and an entry's
  width never depends on its value, so the plot does not move (R3, R4).
- **A press or focus move to the legend or the show-all button keeps the selected time**; anywhere else outside the
  plot clears it (R6).
- **One highlight**, drawn last and wider; dimming is CSS under `.has-highlight`; it is cleared when its line leaves
  the drawn set; nothing is stored (R5).
No server, route, `postman/openapi.json`, setting, cookie, storage key or dependency change; one new test file.

And the plan merged after it (branch `admin-search`):
`specs/20261113-102117-ADMIN-SEARCH-RESULTS/plan.md` (research R1–R13, `data-model.md` — the states of a result row,
nothing stored; the contract `contracts/ui.md` U1–U9 and the quickstart live alongside it).
The requirements report is `requirements/20261113-102117-admin-search-results/requirements-report.md`: 9 findings, all
resolved.
Decisions that are easy to get wrong:
- **Search view only, client only**: `adminList.js` draws one `div.admin-result` (a disclosure `<button>` and a panel)
  per poll; the other views and the creator-only page keep cards; `adminCard.js`, the route and `openapi.json` do not
  change (R1, R3).
- **A card exists only while its row is open**: created on open, forgotten on close unless it holds saved wizard
  progress; one `openPid` (R5).
- **Only a fresh load opens by itself**: `selectTab` (Search, Clear, a view tab) closes the open card and opens a
  single result; the periodic refresh and card actions never open, close or move a card, and the editing poll's row is
  never removed (R6, R8).
- **Held during an edit**: every row, Search and Clear are `disabled` with "Finish editing the open poll first" (R7).
- **The list is wider than the 420 px column**: `min(840px, 100%)`, one card-like frame (`admin.css`) of two-line, zebra-striped rows; the
  card keeps 420 px (R2).
No server, table, cache key, setting, cookie, storage key or dependency change; no new file.

The preceding feature is
`specs/20261113-085157-FIXED-VIEWPORT-WIDTH/plan.md` (research R1–R9, `data-model.md` — the two viewport states,
nothing stored; the contract `contracts/viewport.md` V1–V5 and the quickstart, which is the trial's checklist, live
alongside it).
The requirements report is `requirements/20261113-085157-fixed-viewport-width/requirements-report.md`: 9 findings, all
resolved.
Decisions that are easy to get wrong:
- **The static meta line never changes**: `viewportWidth.js`, a synchronous script on the line after `colorScheme.js`
  in every page (13 then, 12 now), rewrites its content to `width=480` alone (no `initial-scale`, nothing that limits
  zoom) (R1, R3). On iOS only it adds `maximum-scale=<held width / 480>`, which stops Safari zooming in on a focused
  field (phone layout TWEAK38); Safari ignores it for pinching.
- **The screen as held decides, not the window or the viewport's shape**: the shorter screen side in portrait, the
  longer in landscape, orientation from `screen.orientation` (else `window.orientation`); strictly below 480 is fixed
  (R2). The `(orientation: …)` media query is wrong here: the on-screen keyboard flips it.
- **Decided again** on `resize`, `pageshow` and the orientation change, writing only when the decision changes (R4).
- **`text-size-adjust: 100%`** is set on the root by the script while fixed, and removed otherwise (R5).
- **No sheet, breakpoint, existing script or setting changes**: at 480 px a phone in portrait got the `639.98px` phone
  layout as designed, and the 480, 360 and 320 px rules were not reached (R6); the phone layout redesign above has
  since given that width its own layout and deleted those rules. The trial began at 640 px. It is a trial;
  `quickstart.md` §6 records the outcome.
The preceding features, two merged together, are
`specs/20261112-173151-REMOVE-VOTE/plan.md` (research R1–R10, `data-model.md` — the states of a vote row and the
cache keys; the contracts `contracts/api.md` and `contracts/ui-contracts.md` and the quickstart live alongside it).
The requirements report is `requirements/20261112-173151-remove-vote/requirements-report.md`: 9 findings, all
resolved.
Decisions that are easy to get wrong:
- **A removal is an empty selection** on an open Dynamic-Vote poll from a voter who holds a vote, through the same
  `POST /api/polls/:pid/vote`; the emptiness rule runs **last** in `validateVoteChoicesAndState`, after the state
  gates and the Final-Vote check (R1). Anywhere else an empty selection keeps its 400 "Select at least one choice.".
- **"New voter" is decided from the previous selection** (`lastvote:<pid>:<email>`, shared by every session), not
  from `voted:<session>`; a removal sets it to `[]`, SREMs the pid from the session set, moves each previous choice
  and `total` down by one and leaves the trending bucket alone (R2, R3). A removal with nothing to remove is a 400.
- **The stored shape is the invitee shape**: the `votes` row keeps `choice_ids = {}`; a `vote_history` row records
  the event; the tally already computes the deltas; the consumer **deletes** the `voted` relation when the latest vote
  of the batch is empty (R4).
- **The card**: Submit stays enabled and reads "Remove vote" only while the selection is empty and `myChoiceIds` is
  non-empty on a Dynamic-Vote poll; both primary buttons carry a label span and two sizers in one grid cell (R5, R6);
  `applyVote` clears the overlay's `voted` flag and relation so "You voted" goes at once.

And the plan merged after it:
`specs/20261112-191252-SEMANTIC-COLOR-WORDS/plan.md` (research R1–R6, `data-model.md` — the three word lists and the
color order; the label table `contracts/ui.md` U1–U6 and the quickstart live alongside it).
The requirements report is `requirements/20261112-191252-semantic-color-words/requirements-report.md`: 3 findings,
all resolved.
Decisions that are easy to get wrong:
- **Neutral is tested first** in `semanticColorFor` and returns `null`, so a neutral choice takes the next palette
  color like any unmatched one; a hand-picked color still wins (R3, R4).
- **Whole words only, listed forms only**: the letters-only lookaround boundary stays; no `g` flag; phrase words are
  separated by ` +`; "don't" accepts a straight or curly apostrophe (R2, R3).
- **Nothing is stored**: colors change on the next draw; the line graph follows `resultColors()` (R1).
The preceding feature is
`specs/20261112-175743-EMAIL-LOGO/plan.md` (research R1–R7, `data-model.md` — three static images, no stored data; the
contract `contracts/email-logo.md` and the quickstart live alongside it in `specs/20261112-175743-EMAIL-LOGO/`).
The requirements report is `requirements/20261112-175743-email-logo/requirements-report.md`: 7 findings, all resolved.
Decisions that are easy to get wrong:
- **The email logo comes from `og-logo.svg`, unchanged**: `devScripts/favicon-ico.ts` renders it with
  `renderPng(browser, workDir, OG_LOGO_PATH, 56, 3)`, a 56 px window at 3×, so 168 × 168; the favicon keeps
  `favicon.svg`, figures only; no new SVG (R1).
- **Refusals before writing**: not 168 × 168, not 8-bit RGBA, or an opaque top-left pixel. `topLeftAlpha` (exported)
  inflates the `IDAT` data with `node:zlib` and reads byte 4 of the first scanline; every PNG filter predicts 0 there (R2).
- **Every email**, through `layout()`: `<img … /email-logo.png width="56" height="56" alt="CrowdPoll">`, same address;
  the stored expected emails (`email-messages-before-heading-line-2.json`) change only in those six sizes (R3, R4).
- **Tests**: `tests/favicon-ico.test.ts` checks the committed PNG (168 × 168, transparent) and that the RGB
  `og-image.png` is refused (R4).
- `email-logo.png` is also the Google and Microsoft consent logo: `provider-setup.md` describes it; uploaded copies stay
  until re-uploaded (R6).
No route, migration, setting or dependency change; one script, one template line, one regenerated image.
The preceding feature is
`specs/20261112-152622-EXTRACT-ALL-POLLDATA/plan.md` (research R1–R7, `data-model.md` — the history file; the
contract `contracts/cli.md`, the quickstart and `tweaks.md` live alongside it in
`specs/20261112-152622-EXTRACT-ALL-POLLDATA/`).
The requirements report is `requirements/20261112-152622-extract-all-polldata/requirements-report.md`: 9 findings,
all resolved.
Decisions that are easy to get wrong:
- **The extraction twin of `populate-all-polls`**: `npm run extract-all-polldata [<directory>]` (default the project
  root's `polldata`, a relative path resolved from `INIT_CWD`) takes the files directly in the folder whose name matches
  `/\.ya?ml$/i`, sorted with `localeCompare(…, "en")`, and calls `runExtractAll([<absolute path>])` in the same process
  for each, so output, messages and status stay those of `extract-all` (R1, R5). No child process, no option flags.
- **Skip by fingerprint**: one SHA-256 over the configuration, its `input_html` and its `input_history` (when named),
  each part preceded by `config:<n>\0`, `html:<n>\0`, `history:<n>\0`; paths resolved from the configuration's folder.
  A configuration that cannot be parsed, or names an unreadable input, has no fingerprint and is never skipped (R3).
- **The history file**: the git-ignored `devScripts/extract/extract-all-polldata-history.json` (`{ "entries": [ … ] }`),
  written through `<file>.tmp` and a rename after each success; its `directory` is `fs.realpathSync.native(dir)`, so
  drive-letter case, `..` and symlinks give one entry per real folder. A missing file is an empty history; an unreadable
  one stops the run before any extraction. `readHistory`/`writeHistory` are a deliberate ~30-line copy of
  `populate-all-polls`'s, not an import (R4).
- **Failures never stop the run**: `console.error` is wrapped while `runExtractAll` runs and the last `Error:` line is
  kept for the summary; a thrown call is a failure with its message. The run ends with `Done: <n> extracted, <n>
  skipped, <n> failed`, then `Failed files:` and one line each, status 1 if any failed (R2, R5).
- **Testable by injection**: `extractAllPolldata(options)` takes `argv`, `env`, `historyPath`, `projectRoot`,
  `runExtract`, `log`, `logError`; `main()` sits behind the `pathToFileURL` guard. Tests in
  `tests/extract/integration/extractAllPolldata.test.ts` use the CNN fixture, no database (R6).
- **Extraction only, no settings** (FR-014); the other extraction modules and `populate-all-polls` are unchanged
  (FR-013) except for two tweaks:
  - `extract-all` and `extract-polymarket-yes-no` write `"oldest_age_in_days": 365` after `type`/`url` (TWEAK01;
    `OLDEST_AGE_IN_DAYS` in `extractAllCli.ts`); their output is no longer byte-identical to htmlparser's, the other
    three commands' still is. Existing `polldata/*.json` gain it only after their history entries are removed.
  - `populate-poll` turns the line graph on when the file's `type` contains "line graph", any letter case (TWEAK03): a
    new poll gets `lineGraphEnabled: data.lineGraph`; a rerun only ever switches it on; a non-text `type` is an input
    error.
No route, migration, setting, cookie or `src/` change; one dev script and one npm script.
The preceding feature is
`specs/20261112-124616-POLL-DATA-EXTRACTORS/plan.md` (research R1–R9, `data-model.md` — the configuration and poll
data files; the contract `contracts/cli.md`, the quickstart and `tweaks.md` live alongside it in
`specs/20261112-124616-POLL-DATA-EXTRACTORS/`).
The requirements report is `requirements/20261112-124616-poll-data-extractors/requirements-report.md`: 8 findings,
all resolved.
Decisions that are easy to get wrong:
- **A copy, not a dependency**: htmlparser's five extraction commands and only their import closure (27 files: 5
  entries, 4 CLI modules, 18 modules) from the `latest` branch at `90b7fb328d5aeb297ca12c75fb1afc418c885e9a`, in
  `devScripts/extract/`, converted to double quotes with no change of behaviour; run by `tsx` as `npm run
  extract-all|extract-cnn|extract-politico|extract-polymarket|extract-polymarket-yes-no <config.yaml>`. The title
  extractor stays in htmlparser; no wrapper around populate (R1, R2).
- **Same output and messages**: poll data files byte-identical to htmlparser's (checked on every extractable
  `polldata/` page); only the usage line (`Usage: npm run <cmd> <config.yaml>`) and the command name (no `.js`)
  change (R3). The configuration is a YAML list with the keys `graph_title`, `input_html`, `input_history`, `url`,
  `output_json`, `type`, `title`, `subtitle`.
- **Strict TypeScript**: the moved code and tests hold under `strict` and `noUncheckedIndexedAccess` with non-null
  `!`, the style `src/` already uses (R4).
- **Dev-only**: `cheerio` 1.2.0 and `yaml` 2.9.1 pinned as devDependencies; the app loads neither. The production
  install still gains `yaml`, kept by npm as an optional peer of `vite` (installed because `better-auth` names
  `vitest` as an optional peer); SC-004 was reworded to accept it (R5).
- **Tracked through `.gitignore`**: `!devScripts/extract/`, `devScripts/extract/*` and one `!devScripts/extract/<file>.ts`
  line per file. The 16 unit and 5 integration tests and 5 fixtures (under 1 MB) live in `tests/extract/`, need no
  database, and were ported from Vitest ^5 to 3.2 keeping every assertion (R6).
- **Extraction and population stay separate commands**; `src/` and the populate scripts are unchanged (FR-011).
- **A poll deleted in SQL keeps its cached projection** (TWEAK01): `devScripts/forget-deleted-polls.ts`
  (`npm run forget-deleted-polls`, tested in `tests/forget-deleted-polls.test.ts`) scans `poll:*` and calls
  `forgetProjections` for every id no longer in `polls`; it changes nothing in the database.
No route, migration, setting, cookie or `src/` change; two dev dependencies and six npm scripts.
The preceding feature is
`specs/20261111-132724-SHARED-LINK-MESSAGE/plan.md` (research R1–R10, `data-model.md` — the new column, the derived
preview values and the setting; the contracts `contracts/api.md` A1–A3, `contracts/page.md` P1–P5,
`contracts/ui-contracts.md` C1–C3, and the quickstart live alongside it in
`specs/20261111-132724-SHARED-LINK-MESSAGE/`).
The requirements report is `requirements/20261111-122415-shared-link-message/requirements-report.md`: 3 research
results and 12 findings, all resolved.
Decisions that are easy to get wrong:
- **A twin column, not a shared one**: `polls.link_preview_message` (migration `021-link-preview-message`, 100
  characters, `LINK_PREVIEW_MESSAGE_MAX` in `src/polls/notes.ts`) mirrors `invitation_message` in every rule:
  `normalizeNotes`, `NON_CONTENT_FIELDS`, screening (named "link preview message"), `pending_update` after votes,
  Duplicate, admin detail (`linkPreviewMessage`, `linkPreviewMessageHtml`) and list (`hasLinkPreviewMessage`) only;
  never copied from `invitation_message` (R1).
- **The preview shows the message of the current sharing mode**: `previewMessageOf(row)` in `src/seo/loginPage.ts`:
  nothing for a public poll, `invitation_message` for Invitation Only, else `link_preview_message`, always the approved
  column (R2).
- **One line**: the subtitle and `notesPlainText(message)` each have white space (line breaks included) collapsed to
  one space, then are joined by ` - `; the fallback is `config.defaultLinkPreviewMessage`
  (`ENV_DEFAULT_LINK_PREVIEW_MESSAGE`, default `You have been invited to vote in this poll.`, trimmed, blank or over
  300 → `ConfigError`); the 300 cut stays. `/poll/:pid`'s `describe()` is unchanged (R3, R4). The subtitle comes first
  for every poll; a creator who wants the message seen first keeps the subtitle short (Q2).
- **robots.txt**: a second group for `facebookexternalhit` and `meta-externalfetcher` with `Allow: /login` and the
  other disallows repeated; `*` keeps `Disallow: /login`; the login page keeps `noindex` (R5).
- **`og:image`**: `previewHeadTags` takes `origin` and emits `${origin}/og-image.png` with `og:image:width` 1200,
  `og:image:height` 630, `og:image:type image/png` on both pages; `twitter:card` stays `summary`. The committed
  `src/public/og-image.png` is rendered from `src/public/og-logo.svg` (the brand logo with its speech bubble; TWEAK02) by `devScripts/favicon-ico.ts` (headless browser), no
  package; the spec was amended to match (analysis I1, R6, Q1). The tradeoff surfaced by the research: one static brand
  image for every poll, rather than a per-poll image generated at run time (CPU on every fetch and a cache to add) or a
  rasterizer dependency for one render.
- **Wizard**: `m3RichTextField` with id prefix `pollLinkPreviewMessage-` directly under "Anyone you send the link to"
  only; both messages are kept and saved whatever the mode; summary line class
  `wizard-summary-link-preview-message` (R7). Step 1 has no Copy link block (TWEAK03): the read-only card's
  Settings Summary puts a private poll's anonymity sentence before its sharing sentence and ends a link poll's
  Who line with the 20 px Label Medium tonal pill `wizard-summary-copy-link` ("Copy poll link", `copyLinkButton`; TWEAK04), never
  in the wizard's summary, so a copied link previews the saved poll.
One migration (021), one setting, one static image; no new route, cookie, storage key, stylesheet or dependency.
The preceding feature is
`specs/20261111-091956-FOOTER-LINKS/plan.md` (research R1–R8, `data-model.md` — the address parameters, history state
and `window.SiteBack`; the UI contracts `contracts/ui-contracts.md` C1–C6, and the quickstart live alongside it in
`specs/20261111-091956-FOOTER-LINKS/`).
The requirements report is `requirements/20261111-091956-footer-links/requirements-report.md`: 4 diagrams
and 7 findings, all resolved.
Decisions that are easy to get wrong:
- **One back rule**: `backArrow.js` exposes `window.SiteBack` (`canReturn()` decided at load from `history.length > 1`
  and a same-origin `document.referrer`; `leave(fallback)`), used by the legal arrow (drawn only on
  `<body data-back-arrow>`), the Delete Account dialog's Cancel/Escape (no fallback: closes in place; decided when the
  dialog opens, and always in place when opened by `hashchange` on the Profile page) and the admin arrow (fallback `/`,
  through `adminList.js`'s `guardNavigation`, which keeps the discard check first) (R2, R6, R7).
- **The tab in the address**: `tabs.js` `select(name)` writes `/?tab=<name>` with `history.replaceState` (never
  `pushState`), drops `q` unless the tab is `search`, keeps `history.state` and other parameters; on load all nine
  names are honoured (`tabFromAddress`), a guest's personal tab falls back to Trending (never `/login`), the card is
  not re-maximized, and `?q=` runs the search only when no tab or the Search tab is named (R3, R4, R5).
- **Phone layout**: the `legal-m3.css` gutter rule is kept verbatim under `@media (min-width: 640px)`; below, the
  `.back-arrow-bar` is static in the flow and there is no gutter (R1). No new stylesheet; `m3-assets.test.ts` lists
  `backArrow.js` on `profile.html` and `admin.html`.
No migration, route, setting, cookie, storage key, stylesheet or dependency; the Cookie Use table is unchanged.
The preceding feature is
`specs/20261110-204911-LINK-PREVIEW-MESSAGE/plan.md` (research R1–R9, `data-model.md` — no schema change, the read
set and the derived preview fields; the page contract `contracts/page.md` P1–P3, the UI contracts
`contracts/ui-contracts.md` C1–C3, and the quickstart live alongside it in
`specs/20261110-204911-LINK-PREVIEW-MESSAGE/`).
The requirements report is `requirements/20261110-202128-link-preview-message/requirements-report.md`: 3 diagrams,
1 research result and 7 findings, all resolved.
Decisions that are easy to get wrong:
- **No landing page, no user-agent detection**: messaging apps' preview fetchers send no cookies and follow the
  existing `302 /?PID=… → /login?PID=…`, so `GET /login` renders `login.html` with the poll's head tags when the PID
  names an open or closed poll, public or private (`isOpenOrClosed` in `src/polls/access.ts`, the state rule of
  `isIndexable`; not `isPublished`, which admits WAITING TO OPEN), else serves it as today (R1, R5, Q2).
- **Shared tag builder**: `previewHeadTags({ title, headline, description, url })` and `joinHeadTags` exported from
  `src/seo/pollPage.ts`; `renderLoginPage` in `src/seo/loginPage.ts` adds no canonical link, JSON-LD or image;
  `og:url` is the shared link `/?PID=<pid>`, never `/login` (R2, R4, Q1).
- **Description** = subtitle, a dash (` - `), `notesPlainText(invitation_message)` from the approved column (never
  `pending_update`), fallback `Vote and see live results: <title>`, cut to 300 characters with the ellipsis inside (R3, R5).
- **`Cache-Control: no-cache`** for the rendered page, with the weak ETag `res.send` always adds (as on `/poll/:pid`);
  the plain page keeps `sendPage`'s own ETag and 304 (R6).
- **The support text** of the Custom Email Message says the message is also shown in the link preview (R7, C1).
No migration, setting, route, cookie, storage key, stylesheet or dependency.
The preceding feature is
`specs/20261110-160141-INVITATION-CUSTOM-MESSAGE/plan.md` (research R1–R9, `data-model.md` — migration
`020-invitation-message`; the HTTP contract `contracts/api.md` A1–A4, the UI and email contracts
`contracts/ui-contracts.md` C1–C4, and the quickstart live alongside it in
`specs/20261110-160141-INVITATION-CUSTOM-MESSAGE/`).
The requirements report is `requirements/20261110-160141-invitation-custom-message/requirements-report.md`: 3 diagrams
and 9 findings, all resolved.
Decisions that are easy to get wrong:
- **Admin-only**: `invitationMessage` is in `NON_CONTENT_FIELDS` and only on the admin detail (with
  `invitationMessageHtml`); never in projections, card, tab, delta, admin list (which has only the boolean `hasInvitationMessage`), SEO
  or `search` (R1, R2, TWEAK02).
- **Reviewed like notes**: screened with them (`ScreeningInput.invitationMessage`; the verdict then names the "custom
  email message"), and on an ever-voted published poll held in `pending_update`; emails read only the approved column (R4).
- **HTML only via `renderNotesHtml`**, passed from `sender.ts` as `messageBox` after the first paragraph; text part
  uses `notesPlainText`; no message → today's email unchanged (R5).
- **Kept when hidden**: the wizard always sends `invitationMessage`; the Step 1 field shows only for "Only people you
  invite"; `canChange` allows it in UPDATE mode, and `reviewNeeded` lists it (R4, R7, AM2).
- **Limit 1000** counts stored text, markup included; `NotesEditor.open` takes `max` and `label`; `m3RichTextField`
  serves both Notes and the message, with one editor handle per key in `richEditors` (R3, R7).
- **Summary line** `wizard-summary-invitation-message` follows the who line when the rendered message has visible text;
  tapping it opens Step 1 and focuses `#pollInvitationMessage-<pid>` (C2).
One migration and one setting, `ENV_INVITATION_RESEND_WAIT` (the reminder wait, default 24 h; TWEAK03); no route,
cookie, storage key, stylesheet or dependency.
The preceding feature is
`specs/20261110-123524-WHO-VOTED-REPORT/plan.md` (research R1–R9, `data-model.md` — no migration; the `votes` read,
the `VoterReport` value and the panel states; the HTTP contract `contracts/api.md` A1–A2, the UI contracts
`contracts/ui-contracts.md` C1–C4, and the quickstart live alongside it in `specs/20261110-123524-WHO-VOTED-REPORT/`).
The requirements report is `requirements/20261110-123524-who-voted-report/requirements-report.md`: 3 diagrams and
14 findings, all resolved.
Decisions that are easy to get wrong:
- **Names travel only on `GET /api/me/polls/:pid/voters`**, `private, no-store`, never in card, tab or delta payloads;
  `404` unless a published private poll with `vote_anonymity = "No"` that the caller passes `mayViewResults` on, or an
  administrator; names only, never an address (R1–R3, NC1, NC2).
- **Its own floor bucket**: `enforceFloor("live", "voters")`, not `dynamic("live")`, which would take Live Results' token (R1).
- **No projection field**: the browser asks only for maximized `Private Poll` OPEN/CLOSED polls, and a `404` stops it
  until `contentVersion` changes; a new projection field would not reach polls whose cached copy is unchanged (R5).
- **`settleMs`** is sent when the live counters count a vote the batched consumer has not written yet; the browser
  refetches once after it (R4).
- **Bar order** is `pct` descending, ties by `position`, as the card's bars; groups are `<tbody>`s with a
  `<th scope="rowgroup">`; names go in as text, never `innerHTML` (R6, R7).
No migration, setting, cookie, storage key or dependency; one route, one script, one sheet.
The preceding feature is
`specs/20261109-201638-ALLOWLIST-DOMAIN-WILDCARD/plan.md` (research R1–R7, `data-model.md` — no migration; the
`Allowlist` value `{ keys, patterns }` and the admission rule; the contract `contracts/allowlist-setting.md` S1–S3, and the
quickstart live alongside it in `specs/20261109-201638-ALLOWLIST-DOMAIN-WILDCARD/`). The requirements report is
`requirements/20261109-201638-allowlist-domain-wildcard/requirements-report.md`: 3 diagrams and 12 findings, all resolved.
Decisions that are easy to get wrong:
- **`config.allowlist` replaces `allowedEmailKeys`** and is set whenever the list holds any entry, so a pattern-only list
  turns test mode on; every "is the allowlist on?" check reads it (R1, R6).
- **A pattern is an entry holding `*`**, valid when address-shaped (one `@`, something each side; `*@*` is valid);
  `*.crowdpoll.vote` stops the app (R2, IN1, AM1).
- **Matched literally against the email key**, `*` → `[^@]*`, the rest escaped; the pattern is not normalised, so
  `john.*@gmail.com` matches no Gmail address (R3, UA7).
No migration, setting, route or dependency; one config value, one matcher, one log line.
The preceding feature is
`specs/20261109-114330-POLL-NOTES/plan.md` (research R1–R14, `data-model.md` — migration 018; the `polls.notes`
column, the redefined `search` column and `pending_update.notes`; the HTTP contracts `contracts/api.md` A1–A7, the UI
contracts `contracts/ui-contracts.md` C1–C5, and the quickstart live alongside it in `specs/20261109-114330-POLL-NOTES/`).
The requirements report is `requirements/20261109-114330-poll-notes/requirements-report.md`: 3 diagrams and 23 findings,
21 resolved and 2 no longer applicable.
Decisions that are easy to get wrong:
- **Stored format**: plain text with `**bold**`, `*italic*`, `++underline++` and `\` escapes; unbalanced marks show as
  typed; one server module, `src/polls/notes.ts`, renders it (escape all, then four tags) (R1, R2).
- **Payloads**: the projection and admin list rows carry `notesPreviewHtml`/`hasMoreNotes`; only the one-card routes
  and the admin details carry `notesHtml`; only those two fields ever reach `innerHTML` (R4, R6).
- **6000 counts UTF-16 units**, like every field (R3). **No stash**: in UPDATE mode notes join `pending_update` (R7).
- **The editor** (`notesEditor.js`, `contenteditable`, one `execCommand` wrapper) loads `notesHtml` and writes through
  `serialize`; it never parses the stored format (R5). **The line graph mounts into `.maximized-graph`** (R9).
No route, setting, cookie or dependency; one migration, one module, one script.
The preceding feature is
`specs/20261109-083912-POPULATE-OLDEST-AGE/plan.md` (research R1–R7, `data-model.md` — no migration; the optional
`oldest_age_in_days` key of a poll data file; the contract `contracts/data-file.md` D1–D3, and the quickstart live
alongside it in `specs/20261109-083912-POPULATE-OLDEST-AGE/`). The requirements report is
`requirements/20261109-083912-populate-oldest-age/requirements-report.md`: 3 diagrams and 6 findings, all resolved.
Decisions that are easy to get wrong:
- **A key of the data file, spelled `oldest_age_in_days`**, not a command-line option; `populate-all-polls` does not
  change, a changed key changes the file's SHA-256 (AM1, AM2).
- **Filter after `shiftDates`**: keep a point when its calendar day ≥ today − N (inclusive; `0` keeps today only); the
  kept points set the poll's dates and the 12-month note (R3, R4).
- **A whole number ≥ 0, validated in `parsePollData`**; `null`, `"30"`, `2.5`, `-1` are input errors (R2).
No migration, setting, route or dependency; one key, one function, one log line.
Before it came
`specs/20261108-193031-SNACKBAR-HOURGLASS/plan.md` (research R1–R10, `data-model.md` — no migration; the
`SIGN_IN_NOTICE_MS` constant and the notice's markup; the UI contracts `contracts/ui-contracts.md` C1–C5, and the
quickstart live alongside it in `specs/20261108-193031-SNACKBAR-HOURGLASS/`). The requirements report is
`requirements/20261108-193031-snackbar-hourglass/requirements-report.md`: 3 diagrams and 10 findings, all resolved.
Decisions that are easy to get wrong:
- **An inline SVG built by `app.js`**, not an image file: only inline SVG takes the M3 colour tokens and the sheet's
  animation, and it rides on the CDN-served script and sheet with no extra request (R1, RS2).
- **One clock**: `SIGN_IN_NOTICE_MS` (7000) ends the notice and reaches the sheet as `--m3-snackbar-timer`; the
  animation hangs on `m3-snackbar--timed`, never on `is-shown`, so the fade does not refill the sand (R4).
- **The resting pose is full**, so reduced motion is just `animation:none` (R3, R5).
No migration, setting, route, cookie, file or dependency; one constant, one function, one sheet.
The preceding feature is
`specs/20261105-162941-MULTIPLE-ACCOUNT-PREVENTION/plan.md` (research R1–R12, `data-model.md` — one migration, `019-device-events`;
the stream fields, the cache key and the settings; the contracts `contracts/api.md` A1–A5 and `contracts/ui-contracts.md` C1–C6, and the
quickstart live alongside it in `specs/20261105-162941-MULTIPLE-ACCOUNT-PREVENTION/`). The requirements report is
`requirements/20261105-162941-multiple-account-prevention/requirements-report.md`: 4 diagrams and 16 findings, all resolved.
Decisions that are easy to get wrong:
- **Collection only**: nothing refuses, warns or changes a count on a fingerprint; analysis and response are later features (IN1).
- **`FingerprintJS.load({ monitoring: false })` always**: the vendored npm build otherwise calls the vendor on 0.1% of loads (R2).
  The file is `src/public/vendor/fingerprintjs-5.3.0.min.js`, kept by a `.gitignore` exception to `*.min.js`.
- **Two values**: `visitorId`, and a hardware hash with **no GPU or `deviceMemory`**, because browsers do not report them alike,
  and Firefox reports no GPU to the library (R3). `DEVICE_FINGERPRINT_VERSION` is bumped when the library or the key changes.
- **Raw values are never queued**: the web process HMACs them; a missing or malformed header never touches the vote (R4–R6).
- **Vote events are taken in `writeBatch` before votes collapse** to one per participant; an entry with no `accountId` makes no
  row (R6). `device_events` goes with `deletePoll` and `deleteAccount`, not with a ban or a vote reset (R10).
- **Sign-in due is a response header on `/api/me`**, not a body field: `sameSnapshot` compares every body field. While
  collecting `/api/me` is `no-store`, because a `304` keeps a browser's stored headers (R7).
- **Off by default**; the terms gate stops collection before acceptance. `ENV_DEVICE_EVENTS_ENABLED` is in
  `web_run_time_settings`, or the build's `loadConfig` would stop for want of the run-time key (R10, R11).
One migration, one route, two settings, no npm dependency; one vendored file, one script.
The preceding feature is
`specs/20261105-161242-SOCIAL-LOGIN-AVATAR/plan.md` (research R1–R10, `data-model.md` — migration 017; the
`profile_avatar_hash` column, the `avatar_removals` queue and the Spaces object; the HTTP contracts `contracts/api.md`
A1–A3, the UI contracts `contracts/ui-contracts.md` C1–C6, and the quickstart live alongside it in
`specs/20261105-161242-SOCIAL-LOGIN-AVATAR/`). The requirements report is
`requirements/20261105-161242-social-login-avatar/requirements-report.md`: 3 diagrams and 20 findings, all resolved.
Decisions that are easy to get wrong:
- **Google only**: a `hooks.after` on `/callback/:id` reads the fresh `idToken` from the `account` row;
  not `overrideUserInfoOnSignIn`, which rewrites name and email. Amazon's login has no picture (R1, RS1).
- **The image lives in Spaces, not the database**: `avatars/<random>`, public-read, private bucket; `profileAvatar`
  holds the key and `avatarUrl` gives the API the CDN URL; no route, no Terms gate entry (R10, NC1, IN1).
- **`Cache-Control` is one day**, because that also bounds how long a deleted picture stays reachable (R3).
- **Upload, then one transaction**; every path that stops using an object queues its key there, and a sweep deletes
  it (R5, R6, UA9). A failure at any step never stops the login.
- **Stay logged in reaches a provider login through `additionalData`**, read back with `getOAuthState` in the callback
  hook; no cookie or URL parameter carries it (TWEAK10).
- **`signedIn=1` on the provider `callbackURL`** drives the snackbar; `app.js` removes it, and `acceptTermsCard.js`
  takes it out of `next` (R7).
- **Change a document's date in `src/legal/version.ts`**: `TERMS_VERSION` is the later of `TERMS_UPDATED` and
  `PRIVACY_UPDATED`, the pages' dates are filled in from them when served (`{{PRIVACY_UPDATED}}`), and the Accept Terms
  notice compares each with the version the account accepted (TWEAK14, TWEAK17).
No setting, route, cookie or dependency; one migration, one sweep, one sheet, a new `TERMS_VERSION`.
Before it came
`specs/20261104-180032-LEGAL-PAGE-UPDATES/plan.md` (research R1–R8, `data-model.md` — no migration; the shared policy
version and the `history.state.legalDepth` step count; the UI contracts `contracts/ui-contracts.md` C1–C6, and the
quickstart live alongside it in `specs/20261104-180032-LEGAL-PAGE-UPDATES/`). The requirements report is
`requirements/20261104-180032-legal-page-updates/requirements-report.md`: 3 diagrams and 10 findings, all resolved.
Decisions that are easy to get wrong:
- **The section is "Bot and AI Agent Detection"** but keeps `id="bot-check"`, which `humanCheck.js` links to; "In short"
  and the retention row are renamed; "Bot check" appears nowhere (C1, UA1).
- **A new `TERMS_VERSION`** (`2026-11-04`, the release date) on both pages; `/privacy`'s Last updated follows it,
  `/terms`' stays 22 October 2026; every account accepts once; no 30-day email (R8, NC1).
- **The Back arrow shows only for a same-origin `document.referrer` and `history.length > 1`** (no arrow in a new tab),
  decided once at load; it goes `history.go(-(legalDepth + 1))`, past in-page anchor steps; an entry that already
  carries `legalDepth` keeps it (R1, R2, clarification Q1).
- **Fixed under the header in line with the logo** (`.back-arrow-bar`, built like `#site-header`), text gutter
  `max(0px, calc(56px - (100% - 72ch) / 2))` on narrow screens, after `.legal-doc`'s `padding` shorthand; the look is
  `back-arrow-m3.css`, shared with the admin link (`admin-back-link back-arrow`), `admin.css` keeps only its margin
  (R3–R5, clarification Q2).
- **The Up arrow was centred on every page** (R7, AM1); social-login-avatar's TWEAK07 moved it to the container's left edge.
No migration, route, setting or dependency; one constant, one script, one sheet.
The preceding feature is
`specs/20261103-114927-PROVISION-FCAPTCHA-SERVICE/plan.md` (research R1–R14, `data-model.md` — no migration; the
Terraform resources, inputs, git-ignored files and the switch-over states; the contracts `contracts/infra-config.md`
C1–C5 and `contracts/deploy-command.md` D1–D3, and the quickstart runbook live alongside it in
`specs/20261103-114927-PROVISION-FCAPTCHA-SERVICE/`). The requirements report is
`requirements/20261103-114927-provision-fcaptcha-service/requirements-report.md`: 3 diagrams and 27 findings, all resolved.
Decisions that are easy to get wrong:
- **`infra/` (Terraform) is the only description of the hosting**; `.do/app.yaml` is deleted; plugins pinned exactly
  (`digitalocean/digitalocean` 2.106.0, `hashicorp/random` 3.9.1), lock file committed (R1, IN5).
- **A fresh stack with today's names**, after the old one is deleted once in the console; test data is not kept (UA9, UA10).
- **App Platform bindings are escaped** in HCL: `"$${valkey-tor1-crowdpoll.DATABASE_URL}/1"`, never `"${...}"` (R3).
- **Secrets**: outside values in the git-ignored `infra/secrets.auto.tfvars` (validated non-empty at plan time);
  FCaptcha's two secrets are `random_password`, the verify secret shared by `web` and `fcaptcha`; the local state
  holds them in plain text (R4, UA7).
- **Releases** use `npm run deploy` (`devScripts/deploy-app.ts`; `DIGITALOCEAN_TOKEN`, API, no `doctl`); autodeploy stays off (R11).
No migration and no npm dependency; Terraform and two plugins, only in `infra/`.
The preceding feature is
`specs/20261103-120521-HOME-TAB/plan.md` (research R1–R14, `data-model.md` — no migration; the `home:<emailKey>`
membership, the five rules, the date windows and `ENV_HOME_TAB_REFRESH_INTERVAL`; the HTTP contracts `contracts/api.md`
A1–A3, the UI contracts `contracts/ui-contracts.md` C1–C6, and the quickstart live alongside it in
`specs/20261103-120521-HOME-TAB/`). The requirements report is
`requirements/20261103-120521-home-tab/requirements-report.md`: 4 diagrams and 18 findings, all resolved.
Decisions that are easy to get wrong:
- **No sweep**: Home's membership is built on demand and cached per user as `home:<emailKey>` with the `tabs:v` list
  version it was built under, TTL = the interval (2 h); a changed version (`forgetTabs`) rebuilds it (R1, R6).
- **One candidate query** over `user_polls ⨝ polls`; first matching rule wins; caps 10/10/10/all/10; rule 5 is the
  cached TRENDING listing's order, no database read (R2, R4).
- **Date windows by state**: OPEN by `launched_at` ≤ 2 months, CLOSED by `closed_at` ≤ 7 days (closing clears
  `launched_at`), WAITING TO OPEN always; drafts, rejected and archived never (R3).
- **`keepOrder`**: after a vote or watch on a Home card the browser sends it until Home is next opened, so the card does
  not jump; access is still re-checked on every refresh (R5, R6, clarification Q2).
- **Hidden, not disabled, for guests**; Home is the logged-in landing tab and the avatar menu's first item;
  `relations` adds `created` ("Your poll") and `trending` ("Trending") (R7, R9, R10, clarification Q1).
No migration, dependency or sweep; one route, two settings (`ENV_HOME_TAB_REFRESH_INTERVAL`, `ENV_MAX_HOME_PAGE_POLLS`).
The preceding feature is
`specs/20261102-144053-FCAPTCHA-AND-SEO/plan.md` (research R1–R15, `data-model.md` — no migration; the pass, the
`ENV_FCAPTCHA_*` settings, the indexable-poll rule and the sitemap cache; the HTTP contracts `contracts/api.md` A1–A6,
the UI contracts `contracts/ui-contracts.md` C1–C5, and the quickstart live alongside it in
`specs/20261102-144053-FCAPTCHA-AND-SEO/`). The requirements report is
`requirements/20261102-144053-fcaptcha-and-seo/requirements-report.md`: 4 diagrams and 17 findings, all resolved.
Decisions that are easy to get wrong:
- **FCaptcha is a second App Platform service**, `fcaptcha` (`fcaptcha-server/`, `@webdecoy/fcaptcha` pinned 1.46.1),
  reached by browsers at `/fcaptcha` through ingress and by `web` at `${fcaptcha.PRIVATE_URL}`; Valkey db 1 (R1, R2).
- **The check is one page with two views**: `humanCheck.js` gates `/login`, `/create-account` (not token mode) and
  `/invite`; the pass lives in page memory only, no cookie or storage key (R7, clarification Q1).
- **The pass travels in `X-Human-Check`**, verified by `requireHumanCheck` before honeypot, allowlist, rate limit and
  email; its `action` is the page and must match the route (R3, R4, clarification Q2).
- **Fail open only when FCaptcha is unreachable**, counted as `abuse.humanCheckSkipped`; a missing pass while it is
  reachable is `400 challenge-required`; the page falls back after 10 s (R5, clarification Q3).
- **Indexable = public and OPEN or CLOSED** (EDITING by its stashed state); `/poll/:pid` serves `index.html` with
  escaped head tags and summary, then `tabs.js` mounts the live card via guest `GET /api/polls/:pid/card` (R9–R11).
No migration; one dependency, only in `fcaptcha-server/`; four settings, off by default.
Before it came
`specs/20261102-134601-SITE-SETTINGS/plan.md` (research R1–R13, `data-model.md` — one `user` column,
`color_scheme`, added by migration `016-color-scheme`, the `localStorage` copy and the `data-theme` states; the HTTP
contracts `contracts/api.md` A1–A3, the UI contracts `contracts/ui-contracts.md` C1–C6, and the quickstart live
alongside it in `specs/20261102-134601-SITE-SETTINGS/`). The requirements report is
`requirements/20261102-134601-site-settings/requirements-report.md`: 3 diagrams and 13 findings, all resolved.
Decisions that are easy to get wrong:
- **Light is the default everywhere**: every `prefers-color-scheme` block is deleted; Dark exists only under
  `:root[data-theme="dark"]`; the admin pages lose `data-theme="light"` (R8, NC1).
- **`colorScheme.js` is a synchronous head script** on every page, before the stylesheets; it applies the
  `localStorage.colorScheme` copy, and the `Session.subscribe` answer corrects it (a `401` → Light, copy removed)
  (R3, R4, clarification Q1).
- **`PATCH /api/me` takes `userName` and/or `colorScheme`**; a scheme-only save touches no poll; every PATCH calls
  `forgetUserSessions` (R2).
- **Saves are serialized** (one in flight, the latest queued); a failure reverts to `lastSaved` (R7).
- **The line graph observes `<html data-theme>`**, not `matchMedia` (R9); the gear is `SETTINGS_GLYPH`, Poll
  Administration a new checklist `ADMIN_GLYPH` (R10).
- **Every page is contrast-audited in both schemes** (FR-011a, clarification Q2; R11).
One additive migration, no new dependency or setting; one page route, one head script, one card module, one stylesheet.
The preceding feature is
`specs/20261101-181626-USER-ADD-CHOICES/plan.md` (research R1–R12, `data-model.md` — one `polls` column,
`voters_add_choices`, added by migration `015-voters-add-choices`, and `Choice.addedBy`; the HTTP contracts
`contracts/api.md` A1–A5, the UI contracts `contracts/ui-contracts.md` C1–C5, and the quickstart live alongside it in
`specs/20261101-181626-USER-ADD-CHOICES/`). The requirements report is
`requirements/20261101-181626-user-add-choices/requirements-report.md`: 4 diagrams and 16 findings, all resolved.
Decisions that are easy to get wrong:
- **Voters add through `POST /api/polls/:pid/choices`**, shed as `vote`, with its own bucket
  (`enforceFloor("vote", "choice")`) so a vote right after an addition is not too soon (R2, R3, clarification Q2).
- **Only while the raw `pollState` is OPEN with no `pending_update`**, checked under the row lock in `appendChoice`;
  the projection's OPEN-while-EDITING is not enough (R5, R7).
- **The limit is `WIZARD_CHOICE_MAX` (40)**, moved to `src/polls/service.ts` and sent as `wizardChoiceMax`;
  duplicates compare ignoring case and spacing; screening runs in the request, never via `pending_update` (R6, R8).
- **`addedBy` is admin-only**: never in `PollProjection`; not recorded on anonymous polls; cleared on account deletion
  and when a poll turns anonymous (R9, clarification Q1).
- **The creator's save sends `baseChoiceIds`**, and stored choices not listed are kept (R10).
One additive migration, no new dependency or setting; one route, one browser module, one stylesheet.
The preceding feature is
`specs/20261101-150208-ADAPTIVE-Y-AXIS/plan.md` (research R1–R7, `data-model.md` — the axis top, step and mapping derived
per draw, nothing stored — the UI contracts `contracts/ui-contracts.md` C1–C4, and the quickstart live alongside it in
`specs/20261101-150208-ADAPTIVE-Y-AXIS/`). The requirements report is
`requirements/20261101-150208-adaptive-y-axis/requirements-report.md`: 3 diagrams and 6 findings, all resolved.
Decisions that are easy to get wrong:
- **The top is chosen in the browser**, in `lineGraph.js` `renderSvg()`, from the drawn series of the scale shown
  (`state.data.series`): the smallest of 25, 50, 75, 100 at or above the highest point; no line → 25 (R1, R2).
- **Gridlines every 5, 10 or 15% for a 25, 50 or 75% top; every 25% for 100%**, so a 100% graph is unchanged (R3).
- **No stored top**: every `renderSvg()` call (mount, scale switch, refresh, resize) derives it again (R4).
- **One mapping**: `y` uses the top, and `view.y` carries it to the crosshair markers; tooltip and live region keep the
  real percentages (R5).
- **POLL-LINE-GRAPH contract C5 is amended** ("0% to 25, 50, 75 or 100%, … five or six gridlines") (R6).
No server, route, configuration, data or migration change; no new dependency.
The preceding feature is
`specs/20261101-121236-POPULATE-ALL-POLLS/plan.md` (research R1–R11, `data-model.md` — one git-ignored local file,
`devScripts/populate/populate-all-polls-history.json`, nothing in the database — the CLI contract `contracts/cli.md`
C1–C5, and the quickstart live alongside it in `specs/20261101-121236-POPULATE-ALL-POLLS/`). The requirements report is
`requirements/20261101-121236-populate-all-polls/requirements-report.md`: 4 diagrams and 13 findings, all resolved.
Decisions that are easy to get wrong:
- **`npm run populate-poll <file>`** runs the unchanged population; only `resolveDataPath` is new (relative to
  `INIT_CWD`, and `<path>.json` tried when the path has no extension and does not exist) plus the npm usage line (R2, R3).
- **Each file is a child process**, `process.execPath --import tsx populate-poll.ts <absolute file>`, no shell; its
  output is piped through live and unchanged, and its `[populate] Done: poll <id> <outcome>` and `Votes written:` lines
  are parsed; exit 0 without them is a failure, `populated, but its summary could not be read` (R4, R5).
- **Skip = same database identity, file name and SHA-256**; the identity is `ENV_DATABASE_URL` with its password
  removed, read from `process.env` (no `loadConfig` in the parent); a success replaces the (database, file) entry and
  the file is written by temp-file-and-rename after each success (R6–R8).
- **`.json` files directly in the folder, name order**; default `<project root>/polldata`; failures are logged, not
  recorded, listed again after `[populate-all] Done: …`, and make the exit code 1 (R9, R10).
- `populate-poll` never reads or writes the history; `.gitignore` needs `!devScripts/populate/populate-all-polls.ts`.
No server, route, configuration, data or migration change; no new dependency.
The preceding feature is
`specs/20261101-042151-CONCISE-CLAUDE-MD/plan.md` (research R1–R12, `data-model.md` — the instruction files, the git
baseline and a run's states, nothing stored — the contracts `contracts/command.md` K1–K6, `contracts/file-layout.md`
F1–F3 and `contracts/messages.md` M1–M2, and the quickstart live alongside it in
`specs/20261101-042151-CONCISE-CLAUDE-MD/`). The requirements report is
`requirements/20261101-042151-concise-claude-md/requirements-report.md`: 5 diagrams and 15 findings, all resolved.
Decisions that are easy to get wrong:
- **One new skill, `/speckit-trim-claudemd`**, instructions only, no script; `disable-model-invocation: true`, so
  only the developer starts it; no argument (R1, R2).
- **The first run copies `CLAUDE.md` byte for byte to `CLAUDE_COMPLETE.md`** (markers included), then writes the
  concise `CLAUDE.md` and `.claude/rules/environment.md`; this chain must stay intact until then, so do not run the
  agent-context hook before the split (R3, R12).
- **"New since the last run" is `git diff <last commit touching CLAUDE_COMPLETE.md> -- CLAUDE.md`**: added text goes
  to its section, edited text replaces its counterpart, removals the developer made by hand are carried over unless
  `CLAUDE_COMPLETE.md` has uncommitted changes, nothing is added twice; no state file (R4).
- **A feature is known by its plan path**; a pointer-only block is rebuilt from that `plan.md` (R5).
- **`CLAUDE_COMPLETE.md` is named once in backticks, never `@`-imported, never offered to the AI**; no line or token
  limit is written anywhere; the run prints lines and characters ÷ 4 for both files, before and after (R6, FR-003, FR-005).
- **No shipped Spec Kit file changes**; `/speckit-tweak` and `/speckit-requirements` change only their messages (R9).
- **The first run happens on `main`** (R11).
No CrowdPoll code, configuration, data, test or migration change; no new dependency.
The preceding feature is
`specs/20261029-225209-EDITING-POLL-AVAILABLE/plan.md` (research R1–R12, `data-model.md` — two `polls` columns,
`pending_update` and `pending_rejection_reason`, added by migration `014-pending-update`, and the vote-rewrite
semantics of a choice deletion; the HTTP contracts `contracts/api.md` A1–A7, the UI contracts
`contracts/ui-contracts.md` C1–C8, and the quickstart live alongside it in
`specs/20261029-225209-EDITING-POLL-AVAILABLE/`). The requirements report is
`requirements/20261029-225209-editing-poll-available/requirements-report.md`: 4 diagrams and 19 findings, all resolved.
Decisions that are easy to get wrong:
- **While a poll is `EDITING`, `projectPoll` publishes the stashed state** (`pollStateBeforeEditUpdate`), so the vote
  path and every voter-facing reader treat an open poll as OPEN during editing; the edit session, its heartbeat, the
  stale sweep and the admin views keep reading the raw `pollState` (R1). The `POLL_EDITING` branches stay in the code.
- **A save of an ever-voted poll never sets `AWAITING APPROVAL`**: non-text fields apply in the save transaction with
  no state change; a changed title, subtitle or choice list is held in `polls.pending_update` and applied by the
  approval sweep (shared claim columns, two disjoint pools). `pollState` is never written by the pending machinery, so
  `launched_at` is not re-stamped and a poll that closed meanwhile stays closed (R2, R10). A second save while one is
  pending is refused `409 PENDING_REVIEW`, and `editModeFor` is INELIGIBLE while pending (R8, R11).
- **Choices on a voted poll change by id via `mergeChoices`** (exact trimmed-label match; survivors keep id, label and
  position; additions append with minted ids; a rename is delete + add); `replaceChoices` stays reserved for
  never-voted polls (R3). Applying a deletion removes the id from every `votes.choice_ids` in the apply transaction,
  rebuilds the line-graph tally in-transaction, then reconciles counters and forgets the voters' tabs; an emptied vote
  means "not voted" and the voter may re-vote even on a Final-Vote poll (R4).
- **Freezes stay keyed on ever-voted**: sharing mode (Private only) and vote mutability unlock both ways,
  choice mode unlocks Single→Multiple only; visibility, anonymity and keywords stay frozen (R5). The client must split
  `FIELD_OF`'s grouping so sharing mode and mutability unlock without visibility/choice mode (C4).
- **The deletion confirmation uses the `choiceCounts` snapshot from the edit-session grant** (live counters at session
  start, held for the session), prompts only when a deleted choice has votes, and Cancel reverts the whole Choices
  textbox to its session-entry text (R6, R7).
- **Setting/clearing `pending_update` must not bump `content_version`** (both new fields join `NON_CONTENT_FIELDS`);
  the apply itself is an ordinary content write (data-model).
One additive migration, no new dependency, route, setting or cookie; `postman/openapi.json` follows A7.
The preceding feature is
`specs/20261030-123029-POPULATE-GRAPH-SUBTITLE/plan.md` (research R1–R6, `data-model.md` — one required input key
parsed onto `PollData.subtitle` and written to the existing `polls.subtitle`, nothing stored anew — the CLI contract
`contracts/cli.md` C1–C5, and the quickstart live alongside it in `specs/20261030-123029-POPULATE-GRAPH-SUBTITLE/`).
The requirements report is `requirements/20261030-123029-populate-graph-subtitle/requirements-report.md`: 4 diagrams
and 6 findings, all resolved. Decisions that are easy to get wrong:
- **`subtitle` is required and goes to `polls.subtitle`** on create and on refresh (TWEAK01: renamed from
  `graph_subtitle`, which is no longer read); absent is `"subtitle" is missing`, `""` means empty, and a rerun with
  `""` clears it — the file is the source of truth on every run (R2, R3).
- **`SUBTITLE_MAX` (40) is imported from `src/polls/service.ts`**, never copied; a non-string or over-long value is one
  `[populate] Error:` line and exit 1 before any write; the value is untrimmed, as `validateFieldLength` keeps it
  (R2, R4).
- **No display change**: the poll card and the maximized view's line graph already render `subtitle` (R1).
- **One input format**: the script does not learn the files' `graph_title`/`label_a` shape; the git-ignored
  `polldata/` files are corrected by hand, their 31-character subtitle shortened (NC1, NC2, R6).
No server, route, configuration, data or migration change; no new dependency.
The preceding feature is
`specs/20261028-182852-line-graph-toggle/plan.md` (research R1–R13, `data-model.md` — one `polls` column,
`line_graph_enabled`, added by migration `013-line-graph-enabled`; the HTTP contracts `contracts/api.md` A1–A5, the UI
contracts `contracts/ui-contracts.md` C1–C6, and the quickstart live alongside it in
`specs/20261028-182852-line-graph-toggle/`). The requirements report is
`requirements/20261028-114023-line-graph-toggle/requirements-report.md`: 4 diagrams and 19 findings, all resolved.
Decisions that are easy to get wrong:
- **The line graph is per-poll, off by default, and only an Administrator may switch it** — enforced server-side
  (403), not only hidden; non-admin saves that include `lineGraphEnabled` are refused.
- **The setting is a content field**: a change bumps `content_version` like a title change and rides in the poll
  projections and admin rows; no new request or polling cost.
- **The graph route answers the off state itself**; the graph code from POLL-LINE-GRAPH/LINE-GRAPH-M3 is unchanged.
- **The admin card's "View" step holds the switch**; colours-only saves may carry `lineGraphEnabled` to `/colors`.
No new configuration value, cookie or browser storage key.
The preceding feature is
`specs/20261029-171759-PLAN-ANALYZE-CHAIN/plan.md` (research R1–R9, `data-model.md` — the feature, the gate result and
the steps of one run, nothing stored — the command contract `contracts/command.md` K1–K7, and the quickstart live alongside
it in `specs/20261029-171759-PLAN-ANALYZE-CHAIN/`). The requirements report is
`requirements/20261029-171759-plan-analyze-chain/requirements-report.md`: 4 diagrams and 9 findings, all resolved.
Decisions that are easy to get wrong:
- **One new skill, `/speckit-plan-thru-analyze`**, that invokes `/speckit-plan`, `/speckit-tasks`, `/speckit-analyze` and
  `/speckit-analyze-findings` with the `Skill` tool, one after another; none of them is copied or edited (R1, FR-015).
- **The gate reads files only**: no `plan.md`, no `[NEEDS CLARIFICATION` marker in `spec.md`, no open finding in
  `clarify-findings.md`; a clarification session is **not** required (clarification Q2, R3).
- **No stops for questions**: optional hooks are listed, mandatory ones run, the remediation offer of `/speckit-analyze` is
  skipped, and the run ends at the findings prompt; a failed step stops the rest (R5, R6).
- **The argument goes to `/speckit-plan` only** (R4); the command is listed in the `NEW` journey message and the workflow
  block below (R8).
No CrowdPoll code, configuration, data or migration change; no new dependency.
The preceding feature is
`specs/20261029-154817-READABLE-FINDING-LAYOUT/plan.md` (research R1–R11, `data-model.md` — the report, finding and
option read from Markdown, nothing stored — the contracts `contracts/finding-layout.md` L1–L4 and `contracts/commands.md`
C1–C5, and the quickstart live alongside it in `specs/20261029-154817-READABLE-FINDING-LAYOUT/`). The requirements report is
`requirements/20261029-154817-readable-finding-layout/requirements-report.md`: 4 diagrams and 14 findings, all resolved.
Decisions that are easy to get wrong:
- **One file changes**: `.claude/skills/speckit-requirements/SKILL.md`; `speckit-analyze-findings` and
  `speckit-clarify-findings` keep the old layout (a follow-up); the layout is described once, in *Finding layout* (R1, R2).
- **The explanation is a block quote** (`> `), never a four-space indent, which would be a code block (R3).
- **`✅ Resolved` alone decides a finding's state**; `❌ NOT Resolved` is a reading aid that "Next" keeps in step (R8).
- **A box is ticked by `\[\s*[xX]\s*\]`**; the skill writes `[X]`, and resolved lines read `[X] ➡️ **Accepted**` /
  `[ ] ➡️ **Not Accepted**` (R4, R7).
- **`Accept <ID>[,] [<LETTER>]`** accepts any open finding; its letter beats a tick in the file; `Accept`, `Accept X`, `Next`
  and `Accept all` are unchanged (R6).
- **Old reports stay old**: a report is old-form when any Accept line has the arrow before the box, and is written in its own
  form (R5, R9).
No CrowdPoll code, configuration, data or migration change; no new dependency.
The preceding feature is
`specs/20261029-150703-BRANCH-MIGRATION-MERGE/plan.md` (research R1–R10, `data-model.md` — the in-memory plan of a run,
no stored-data change — the CLI and start-up message contracts `contracts/cli.md` C1–C6, and the quickstart live
alongside it in `specs/20261029-150703-BRANCH-MIGRATION-MERGE/`). The requirements report is
`requirements/20261029-150703-branch-migration-merge/requirements-report.md`: 5 diagrams and 14 findings, all resolved.
Decisions that are easy to get wrong:
- **Every branch folder shares `app01`**, so a branch's migration is recorded before it is merged; this feature keeps
  that (NC1 B) and repairs the record instead (`kysely_migration`, singular: `name`, ISO `timestamp`) (R1).
- **One script, `npm run fix-migrations [-- --apply]`** (`devScripts/fix-migrations.ts`): dry run by default;
  `ENV_DATABASE_URL` read directly, local hosts only, refused before connecting; the folder is the script's own
  repository (R7, R10).
- **One action per failure**: F2 renamed → rename the record (matched by the name after `NNN-`); F1 unknown → the
  migration's own `down()` from a sibling folder under `C:\crowdPoll\`, then delete the record, with no confirmation
  beyond `--apply`; F3 out of order → `up()` and a record with the **same timestamp string** as the first later record,
  so Kysely's name tie-break orders it (R3, R5, R6).
- **One transaction under Kysely's own lock**: `lock_timeout` 10 s + `pg_advisory_xact_lock(3853314791062309107)`;
  renames, rollbacks newest first, applies oldest first, then Kysely's two checks before commit (R2, R4).
- **`migrateToLatest` says `Migration check failed:`** when no migration ran, plus a line naming the script (R8).
No migration, no new dependency, no setting.
The preceding feature is
`specs/20261029-150117-LOG-ENV-DEFAULTS/plan.md` (research R1–R6, `data-model.md` — in memory only, no migration — the
log contract `contracts/log-lines.md` L1–L3, and the quickstart live alongside it in
`specs/20261029-150117-LOG-ENV-DEFAULTS/`). The requirements report is
`requirements/20261029-150117-log-env-defaults/requirements-report.md`: 4 diagrams and 10 findings, all resolved.
Decisions that are easy to get wrong:
- **`loadConfig` records, `startServer` prints**: `AppConfig.defaultsUsed` (`{ name, value }`, sorted by name), built by
  `settingsReader(env)` (`int`, `nonNegativeInt`, `text`); the scripts and tests print nothing new (R1).
- **The line is `[config] <NAME> was not found, using default value: <VALUE>.`**, `console.log`, before
  `[server] Starting in …`; none when the configuration is invalid; `ENV_ADMINS` masked with `maskAddress` (R4).
- **"Not found" is exactly when the code uses its default**: `""` counts for numbers and optional settings, not for the
  six `??` text settings; no behaviour changes (R5).
- **Settings with no value print `none (<behaviour>)`** (`ENV_STAY_SIGNED_IN`: `0 (…)`); `ENV_SPACES_*` and each
  `ENV_OAUTH_<PROVIDER>_*` are one line; `ENV_SMTP_*` only with `smtp`, `ENV_OAUTH_*` only with `oauth`/`both` (R2, R3).
- **Existing `[mailer]` and `[db]` lines stay** (clarification 2026-10-29).
No setting, route, data, migration or dependency.
The preceding feature is
`specs/20261028-151716-REFRESH-MECHANISMS/plan.md` (research R1–R10, `data-model.md` — cache keys only, no migration —
the HTTP and operator contracts `contracts/api.md` A1–A7, the UI contracts `contracts/ui-contracts.md` C1–C3, and the
quickstart live alongside it in `specs/20261028-151716-REFRESH-MECHANISMS/`). The requirements report is
`requirements/20261028-151716-refresh-mechanisms/requirements-report.md`: 7 diagrams, 9 research results and 23 findings,
all resolved. Decisions that are easy to get wrong:
- **Sweeps produce, refreshes read**: no refresh runs a sweep and no sweep pushes to a browser (RS1–RS3).
- **A personal-tab refresh skips the database** when `tabs:v:<emailKey>` equals the `tabs:seen:<emailKey>:<tab>` record
  (5 min) and every loaded row's cached projection has the recorded `content_version`; it then answers from the live
  counts only. A change is signalled by **deleting** `tabs:v` (`forgetTabs`) **after commit**, at every write to
  `user_polls`, `poll_invitations` or `poll_bans`; a deleted poll deletes its `poll:<pid>` projection (R1–R4).
- **Projections are written in one batch, only when missing or stale** (`getMany`/`setMany`) (R5).
- **Live Results backs off** after each `304` (2 → 4 → 8 → 10 s, never below `nextRefreshMs`); a `200`, a vote, an add
  or remove, the page becoming visible, or a `429`/`503` resets it (R6).
- **Trending and Newest are published with `max-age` = min(interval, 10 s)** (`listingMaxAgeMs`, sent as
  `trendingMaxAgeMs`/`newestMaxAgeMs`); Refresh there waits until the copy is that old (R7).
- **`#refreshBtn` uses `aria-disabled`, never `disabled`**, so its `Refresh available in N s` tooltip can show (R8).
- **Search and refresh buckets refill at `floor × k`**; the `[controller]` line adds `tabs=<fast>/<full>` and
  `stretched=<n>` (R9).
- **Counter flush 10 s (`ENV_COUNTER_FLUSH_SWEEP_INTERVAL`), invitation sweep 30 s (`ENV_INVITATION_SWEEP_INTERVAL`)**; the manual floor is no
  longer tied to the flush (R10).
No migration, no new dependency; one new setting, and twenty settings renamed (TWEAK03, TWEAK06, TWEAK08; an old name
still set stops the app, naming its replacement).
The preceding feature is
`specs/20261028-183546-LINE-GRAPH-M3/plan.md` (research R1–R11, `data-model.md` — in-memory state only, no
migration, no setting — the UI contracts `contracts/ui-contracts.md` C1–C6, and the quickstart live alongside it in
`specs/20261028-183546-LINE-GRAPH-M3/`). The requirements report is
`requirements/20261028-183546-line-graph-m3/requirements-report.md`: 4 diagrams and 10 findings, all resolved.
Decisions that are easy to get wrong:
- **A line keeps its bar's hue, shaded only to reach 3:1 on the surface**: `PollCard.lineColorOn(hex, surfaceHex)`
  (new on `window.PollCard`, built from `pollCard.js`'s own `hexToHsl`/`hslToHex`/`contrastRatio`) walks HSL lightness
  by 0.01 away from the surface; a colour already at 3:1 is unchanged. The same colour strokes the line and fills the
  legend dot, tooltip dot and marker. This replaces POLL-LINE-GRAPH's "identical hexes in both themes" (R1, R2).
- **The surface is read, not copied**: the container's computed `background-color`; none → no shading; a
  `prefers-color-scheme` `change` redraws (index.html follows the device theme only) (R3).
- **The scale selector is an M3 segmented button**: `button.line-graph-segment[aria-pressed]` in a `role=group`, check
  icon on the selected one, roving `tabindex`, Left/Right wrap; `.line-graph-scale`/`is-selected` are gone; a click still
  sends no request (R4).
- **The tooltip is an M3 rich tooltip placed beside the crosshair** (+12 px, flipped left near the right edge, clamped),
  no `translateX(-50%)` (R5); ringed `r=4` markers at the crosshair, round joins, `line-graph-baseline` at 0 %; no
  animation (R6).
- **The plot is one Tab stop**: focus (not after a pointer press) shows the newest point; Arrow keys, Home/End, Escape;
  a polite `.line-graph-live` region reads the tooltip text. This reverses POLL-LINE-GRAPH's "no keyboard crosshair" (R7).
- **Touch keeps the crosshair** after the finger lifts until a press outside the plot; `touch-action:pan-y` (R8); a
  redraw keeps it at the same bucket time, a scale change hides it (R9).
- **`line-graph-m3.css` holds only M3 tokens**, checked in `m3-assets.test.ts` (R10).
No server, route, configuration, data or migration change; no new dependency.
The preceding feature is
`specs/20261027-151601-POLL-LINE-GRAPH/plan.md` (research R1–R13, `data-model.md` — no stored-data change, no
migration, two new settings — the HTTP contracts `contracts/api.md` A1–A2, the UI contracts
`contracts/ui-contracts.md` C1–C9, and the quickstart live alongside it in `specs/20261027-151601-POLL-LINE-GRAPH/`).
The requirements report is `requirements/20261027-151601-poll-line-graph/requirements-report.md`: 4 diagrams and
16 findings, all resolved. Decisions that are easy to get wrong:
- **One migration, added by TWEAK03**: `012-line-graph-tally` adds `line_graph_tally` (per poll, hour and choice,
  the change in count, the voter count under choice id `""`) and `line_graph_selection` (each voter's latest
  selection), backfilled from `vote_history`. A 14.9-million-row history exhausted the heap when it was loaded (R1).
- **Access is `mayViewResults`, not `mayWatch`**: published + public (guests included), or creator/reachable private;
  a ban does not hide the graph; every refusal — bad pid, unpublished, unreachable — is `404 Not found`; the route
  takes no `?scale=` and answers every available scale at once, so a scale click sends no request (R2, R3, TWEAK04).
- **The replay happens at write time, never per request**: every `vote_history` insert (`writeBatch`, `recordVote`,
  `insertVoteHistory`) calls `recordLineGraphTally` in its transaction; a new writer or deleter of `vote_history` must
  keep the tally too (`rebuildLineGraphTally` after deletions). The graph sums the tally into UTC buckets, each email's
  latest `choice_ids` winning, `computeResults`'s formula at each bucket boundary, last bucket = "now" so the newest
  point and `totalVoted` always equal the bar graph; labels are viewer-local `Intl.DateTimeFormat` (R4, R6).
- **Cache before compute, access before cache**: read-through on the shared `Cache`, key `line-graph:<pid>`,
  TTL = `lineGraphRefreshIntervalMs` (`ENV_LINE_GRAPH_REFRESH_INTERVAL`, default 60000, clamped up to
  `ENV_MIN_LIVE_REFRESH_INTERVAL`); the route is `...dynamic("refresh")` with no `requireSession` (R3, R5, R10).
- **Threshold on the current standing only** (`ENV_LINE_GRAPH_MIN_VOTE_PERCENTAGE`, default 1, `0` disables): a
  qualifying choice is drawn across the whole window; lines never start or stop mid-window (R4).
- **Colours come from the card**: the response carries only manual hexes (else null); `lineGraph.js` fills the rest
  from the card's new `resultColors()` getter, so the lines can never disagree with the bars; identical hexes in both
  themes, chrome from M3 tokens in the new `line-graph-m3.css` (in `LAYER_ORDER`; the `tabs.css` placeholder rules
  for `.maximized-space-right` are removed) (R7, R9).
- **One mount seam**: `tabs.js` `maximize()` calls `window.PollLineGraph?.mount(...)`, every close path funnels to
  `unmount()`, which stops the refresh timer; hand-rolled SVG, no new dependency (R7, R8).
- **Failure is quiet**: a failed refresh keeps the last drawn graph and retries next tick; a failed first load shows
  "Graph unavailable right now"; a `404` shows the results-unavailable note and stops the timer (R11).
One additive migration (TWEAK03), no new dependency; one new route, one new browser module, one new stylesheet, two settings.
The preceding feature is
`specs/20261027-133129-SINGLE-EMAIL-INVITE/plan.md` (research R1–R11, `data-model.md` — three `poll_invitations`
token columns, one migration — the HTTP contracts `contracts/api.md` A1–A3, the UI contracts `contracts/ui-contracts.md`
C1–C2 and the email sentence M1, and the quickstart live alongside it in `specs/20261027-133129-SINGLE-EMAIL-INVITE/`).
The requirements report is `requirements/20261027-133129-single-email-invite/requirements-report.md`: 5 diagrams,
3 research results and 15 findings, all resolved. Decisions that are easy to get wrong:
- **The link is `/invite?PID=<pid>&token=<token>`**; only the newest token per invitation logs in, once, until the
  poll ends or 30 days; any token that cannot log in falls back to `/?PID=<pid>`, so old emails never dead-end (R1–R3).
- **Opening the link writes nothing** (mail scanners), except for a browser already logged in as the invited address
  (by email key), which uses the token up and goes straight to `/?PID=` (R4).
- **Continue logs in through the existing `completeSignIn`**: the server mints a BetterAuth magic-link token
  (`sendMagicLink` stores it instead of emailing when `metadata.mint` is set) and verifies it at once, so the address
  is confirmed and the session hooks run as for an emailed link (R5, R6).
- **A new address needs the Terms box on the card; another logged-in account needs "Log out and continue"**, one
  press (clarification 2026-10-27); the allowlist and an `Origin` check apply; `oauth` mode keeps `/?PID=` (R6–R8).
- **A landed poll is always maximized**: `applyLanding` maximizes after `mountLinkedPoll` too (R9).
One additive migration, no new dependency, no new setting or cookie.
The preceding feature is
`specs/20261026-152737-POPULATE-TEST-POLL/plan.md` (research R1–R12, `data-model.md` — the input file, the in-memory plan
of each data point and the rows touched, no migration — the CLI contract `contracts/cli.md` C1–C5, and the quickstart live
alongside it in `specs/20261026-152737-POPULATE-TEST-POLL/`). The requirements report is
`requirements/20261026-152737-populate-test-poll/requirements-report.md`: 4 diagrams and 20 findings, all resolved. Decisions
that are easy to get wrong:
- **One developer script, no server change**: `devScripts/populate/populate-poll.ts <file.json>`, exactly one argument, the
  server's `ENV_*` (`loadConfig`, `createDb`, `createCache`), no migration; `.gitignore` gains
  `!devScripts/populate/populate-poll.ts`; `polldata/` stays ignored, tests use `tests/fixtures/populate-poll.json` (R1, R2, R12).
- **The app's own write paths**: `createDefaultPoll` + `insertPoll` to create (`created_at = start_at = launched_at`, no
  `created_by_email` column); `updatePoll` to refresh on a rerun, then `launched_at = start_at` written directly, because
  `updatePoll` stamps it only on entry into OPEN; `writeBatch` for votes; `reconcile` always, which also queues the search
  entry (`insertPoll` writes no outbox row) (R3, R4, R7, R8).
- **One set of voters who change their votes**: each data point's `round(vote_count × U(0.85, 1.15))` voters are
  `test_1@crowdpolltest.test` upward, numbered from 1, no accounts, split by the percentages scaled to their sum (largest
  remainder), timed within the moved day, never after now, oldest data point first (R7, R9, TWEAK01).
- **A rerun keeps the poll id**: deletes the simulated voters' `votes`, `vote_history` and `user_polls` `voted` rows
  (`like 'test\_%@crowdpolltest.test' escape '\'`), matches choices by exact label, deletes votes for a dropped choice, and
  reopens the poll (R4–R6).
- **Validate before any write**: every C4 error is one `[populate] Error:` line and exit 1; only the database host is
  printed; any target database is allowed (R10, R11).
No server, route, configuration, data or migration change; no new dependency.
The preceding feature is
`specs/20261026-085056-POLL-INVITATIONS/plan.md` (research R1–R16, `data-model.md` — five `poll_invitations` columns,
`polls.time_zone`, the `invitation_history` and `invitation_emails` tables, derived statuses, one migration — the HTTP
contracts `contracts/api.md` A1–A5, the UI contracts `contracts/ui-contracts.md` C1–C9, the email messages M1–M2, and
the quickstart live alongside it in `specs/20261026-085056-POLL-INVITATIONS/`). The requirements report is
`requirements/20261026-085056-poll-invitations/requirements-report.md`: 4 diagrams and 25 findings, all resolved.
Decisions that are easy to get wrong:
- **The stand-alone drafts come first and are done**: `admin-card.html`/`.css`/`.js` and `fonts/` (captured from
  `renderReadOnly()` with production class names) and `invitation-email.html` live in the requirements folder; the
  production panel and email follow them (R11, C1, C9).
- **Invitation state is on `poll_invitations`** (`sent_at`, `reminded_at`, `send_failed_at`, `accepted_at`,
  `added_at`); `writeRoster` keeps existing invitation rows instead of deleting and reinserting them. Status is derived,
  never stored: Voted → Accepted → Not delivered → Invited → Not sent yet (R1, R8).
- **Matching by email key is adoption**: at login (`session.create.after`), the poll link and the Shared With You tab,
  an invitation whose email key matches the account takes the account's address (invitation, `invited` row,
  placeholder vote), so every existing exact-match reader stays as it is (R2).
- **Accepted = shown the poll** (the link or the Shared With You tab), written once; a vote counts as acceptance but
  is read from `votes`, never written (R3).
- **One route, no edit session**: `GET`/`POST /api/admin/polls/:pid/invitees` behind `requireOwnPoll`; it never
  changes `pollState` or pauses voting (R4).
- **Emails are claimed, then sent**, by the route (open poll) and `invitationSweep` (5 s, lock 12), oldest first
  within `ENV_MAX_INVITATIONS_PER_DAY` (200, counted per creator in the address-free `invitation_emails`); what does
  not fit waits as `Not sent yet`; only OPEN polls send, and Resend is refused while a poll is not open (R6, R7, R16).
- **A removed, already-emailed address added back is the same invitation**: `invitation_history` (email key, sent and
  reminded times) restores its state, so it is not emailed again (R15).
- **One email function, `invitationMessage`**, in the approved wording (M1, M2); `layout()` gains an optional
  `headingLine2` (the title on its own line), and every other email's output is unchanged; the render script imports
  the production function (R9).
- **Dates are in the creator's time zone**: `adminCard.js` sends `timeZone` on every poll write, stored as
  `polls.time_zone` (UTC when null); `formatPollDate` names the zone in force on each date, so `EDT` and `EST` can
  both appear (R14).
One additive migration, no new dependency; one new setting.
The preceding feature is
`specs/20261023-155959-PHONE-TAB-BAR/plan.md` (research R1–R10, `data-model.md` — the tab bar's in-memory edge and drag
state, no stored data — the UI contracts `contracts/ui-contracts.md` C1–C7, and the quickstart live alongside it in
`specs/20261023-155959-PHONE-TAB-BAR/`). The requirements report is
`requirements/20261023-155959-phone-tab-bar/requirements-report.md`: 4 diagrams and 9 findings, all resolved. Decisions
that are easy to get wrong:
- **The phone is every width up to 900 px, and the desktop above it is untouched** (but for TWEAKS02: `#tabBar` has
  `margin-left:-16px` in the base, the tab's padding, and `0` in the 900 px block, where the tab has no left padding, so
  the first tab's icon starts under the logo at every width). One `@media (max-width: 900px)` block in
  `single-column-m3.css` holds every phone tab bar rule; the `639.98px` block holds none; `--tab-label-scale:0.9` stays there
  because the avatar menu reads it (R1).
- **The fade is the existing mask, 32 px wide on the phone**: `header-tab-bar-m3.css`'s three masks read `var(--tab-fade, 24px)`,
  the 900 px block sets `--tab-fade:32px` and `scroll-padding:0 var(--tab-fade)`, and `mask-image:none !important` is gone (R2).
- **Row tabs are overrides, not new markup**: `#tabBar .tab{ flex-direction:row; width:min-content; min-width:0; height:auto;
  min-height:48px; gap:2px; padding:0px 10px 2px 0px; white-space:normal; font-size:var(--md-sys-typescale-label-small-size);
  line-height:…; font-weight:…; letter-spacing:…; text-align:left; }` (the four label-small tokens; `index.html` writes
  `Shared With&nbsp;You`, so no label exceeds two lines) and `#tabBar .tab.is-active::after{ left:0; right:10px; }`
  (TWEAKS03 to TWEAKS07: the 11 px label wraps to its longest word, every tab as tall as the tallest, 48 px) and 16 px icons;
  `floatingActions.js` docks the guest pair 8 px **right** of Refresh, and the compact header has `padding-top:3px` (TWEAKS04, TWEAKS05); the 14 px label, its tracking and the 12 px underline inset come from the base rules (R3).
- **Smoothness is CSS**: `#tabBar{ scroll-behavior:smooth; }`, `auto` while `.is-dragging` and under reduced motion; `tabs.js`
  changes only `moveTabFocus` (`focus({ preventScroll:true })` then `scrollIntoView`); the menu's own `scrollIntoView` goes (R4).
- **The browser scrolls touch**: `tabBarScroll.js`'s drag ignores `pointerType === "touch"` only, so mouse and pen drag; a
  vertical wheel scrolls the row while it can move and `matchMedia("(max-width: 900px)")` matches, else the page (R5, R6).
- **The arrows are deleted** from `index.html`, both layers and the script (step, hold, settle, `updateArrowStates`); the file
  keeps its name; Refresh moves to the left and the All tabs button and its menu to the right, by CSS only, each inset by
  `--tab-edge` (20 px; below 640 px `max(14px, calc((100% - 420px) / 2))`) so it is flush with the card column (R7, R8, TWEAKS01).
No server, route, configuration, data or migration change; no new dependency.
The preceding feature is
`specs/20261022-131728-SOCIAL-OAUTH-PROVIDERS/plan.md` (research R1–R11, `data-model.md` — BetterAuth's existing `account` links,
no migration — the HTTP contracts `contracts/api.md` A1–A6, the UI contracts `contracts/ui-contracts.md` C1–C3, the operator's
registration procedures `contracts/provider-setup.md` P0–P5, and the quickstart live alongside it in
`specs/20261022-131728-SOCIAL-OAUTH-PROVIDERS/`). The requirements report is
`requirements/20261022-131728-social-oauth-providers/requirements-report.md`: 4 diagrams, 5 research results and 10 findings, all
resolved. Decisions that are easy to get wrong:
- **`ENV_PUBLIC_ORIGIN` is BetterAuth's `baseURL`**; every redirect URI is built from it (R1).
- **`ENV_SIGNIN_METHOD` gains `both`**; `native` and `oauth` behave as before; code tests `nativeSignin` / `oauthSignin` (R2).
- **BetterAuth's handler is mounted for the OAuth paths only** (`sign-in/social`, `callback/:provider`, `sign-in/oauth2`,
  `oauth2/callback/:providerId`), never `/api/auth/*`, or it would swallow the native routes in `both` (R3).
- **Amazon uses the `generic-oauth` plugin**: its redirect URI is `/api/auth/oauth2/callback/amazon` (R6).
- **Apple's client secret is an ES256 JWT CrowdPoll signs itself** (`node:crypto`), refreshed every 30 days (R5).
- **Linking is by email key for all four providers** (Amazon trusted, Clarifications); `mapProfileToUser` swaps in the
  existing account's address; BetterAuth still requires the local account's email to be verified (R7).
- **Apple's domain file** is served by its own route, since `express.static` ignores dot-directories (R10).
One new module, no migration, no new dependency.
The preceding feature is
`specs/20261021-204537-PRIVACY-AND-TERMS/plan.md` (research R1–R14, `data-model.md` — two `user` columns and `polls.ever_voted`, the
anonymized vote, the deletion and retention tables, one migration — the HTTP contracts `contracts/api.md` A1–A9, the UI contracts
`contracts/ui-contracts.md` C1–C9, the email messages M1–M2, the draft `privacy-policy.md` and `terms-of-service.md`, and the
quickstart validation guide live alongside it in `specs/20261021-204537-PRIVACY-AND-TERMS/`). The requirements report is
`requirements/20261021-204537-privacy-and-terms/requirements-report.md`: 4 diagrams, 3 research results and 21 findings, all resolved.
Decisions that are easy to get wrong:
- **One `TERMS_VERSION`** (`src/legal/version.ts`) is printed on both pages, sent in `/api/config` and compared by the gate;
  raising it makes every account accept again (R2).
- **Agreement is `terms_version` / `terms_accepted_at` on `user`**, not declared to BetterAuth, read with `permissions` in
  `sessionCache.lookup()`; writing them is followed by `forgetUserSessions` (R3).
- **The terms gate is one middleware before every router**: no cookie → pass; not accepted → `/api/*` answers
  `403 terms-required` except accept-terms, logout, `GET /api/me`, `GET /api/config` and the login and link routes
  (create-account, request-login-link, verify, confirm-signin, link-info, email-change/verify); page routes redirect to
  `/accept-terms?next=`; `/privacy`, `/terms`, assets pass. In OAuth mode the account is created without agreement and the
  gate stops it until it accepts (R5, R7).
- **Deleting an account deletes what is the user's and anonymizes their votes on others' polls** (`deleted-<uuid>@deleted.invalid`,
  one per poll, `Deleted user`, counts unchanged; the cards show any `@deleted.invalid` address as "Deleted user", C9); bans are
  kept; own polls go with a `search_outbox` row each; one transaction, cache dropped after commit; the vote consumer skips queued
  votes whose address has no `user` row (R8).
- **No third-party request**: fonts are committed `woff2` files under `src/public/fonts/`; sessions store no IP or user agent;
  rate-limit log lines use `maskIp`; `retentionSweep` (daily, lock 11) removes expired rows and drops vote-history partitions
  older than 12 months, which is safe because "ever voted" reads `polls.ever_voted`, set on every history insert (R9–R11).
- **Cookie Use is checked**: the table's `data-name` rows must equal the cookies set and the storage keys used (R13).
One additive migration, no new dependency; `privacy@crowdpoll.vote` is a manual ImprovMX alias.
The preceding feature is
`specs/20261021-143942-PRELAUNCH-SIGNUP-ALLOWLIST/plan.md` (research R1–R8, `data-model.md` — one setting, no stored data, no
migration — the HTTP contracts `contracts/api.md` A1–A6, the UI contracts `contracts/ui-contracts.md` C1–C3, and the quickstart
validation guide live alongside it in `specs/20261021-143942-PRELAUNCH-SIGNUP-ALLOWLIST/`). The requirements report is
`requirements/20261021-143942-prelaunch-signup-allowlist/requirements-report.md`: 4 diagrams and 13 findings, all resolved.
Decisions that are easy to get wrong:
- **`ENV_ALLOWED_EMAILS` unset or empty means off**, exactly today's behaviour; an invalid entry stops the app; startup logs the
  count, never an address. In production it comes from the git-ignored `infra/secrets.auto.tfvars`, never from a committed file (R1, R7).
- **One rule, `isAllowed` (`src/auth/allowlist.ts`)**: listed by email key (a TypeScript `emailKeyOf` twin of the SQL
  `emailKey`, tested to agree), or an `ENV_ADMINS` address (R2).
- **Checked after the honeypot, validation and rate limit, before anything is created or sent**: create-account,
  request-login-link, email-change, verify and confirm-signin (token not consumed), the email-change link, and the
  `user.create.before` and `session.create.before` hooks as the backstop for every new account and session, OAuth included;
  in OAuth mode `onAPIError.errorURL` is `/login`, so a refusal lands on `/login?error=not-launched` (R3, T033).
- **The refusal is `403 { error: <message>, code: "not-launched" }`**: `error` holds the message because the cards already show
  `body.error`; redirects use `?error=not-launched`; each refusal logs a masked address (R4, R5).
- **Existing sessions and accounts are untouched** (R6).
No route, migration or dependency added.
The preceding feature is
`specs/20261019-153514-PRODUCTION-EMAIL/plan.md` (research R1–R12, `data-model.md` — one expression index, the
`signin_binding` cookie and the new settings — the HTTP contracts `contracts/api.md` A1–A6, the UI contracts
`contracts/ui-contracts.md` C1–C4, the draft wording `contracts/email-messages.md` M1–M4, and the quickstart validation guide
live alongside it in `specs/20261019-153514-PRODUCTION-EMAIL/`). The requirements report is
`requirements/20261019-153514-production-email/requirements-report.md`: 5 diagrams and 29 findings, all resolved, including the
hand-done SES, DNS, forwarding and alarm setup (RS8, RS10, RS17). Decisions that are easy to get wrong:
- **`ENV_EMAIL_TRANSPORT=ses` is the production signal.** It needs `ENV_SES_REGION`, `ENV_SES_ACCESS_KEY_ID` and
  `ENV_SES_SECRET_ACCESS_KEY`, or `loadConfig` refuses to start; it never falls back to the console. The code default `smtp` keeps
  Mailtrap, or the console without credentials, for reference only; the development templates set `ses` too (TWEAKS01), from `us-east-1` as `no-reply@dev.mail.crowdpoll.vote`, in the sandbox (TWEAKS03, quickstart §6). A test checks that `infra/app.tf` sets `ses` (R2).
- **nodemailer's own SES transport** over `@aws-sdk/client-sesv2` (HTTPS), so `send()` and the tests' `setTransport` are
  unchanged. `ENV_EMAIL_FROM` replaces `ENV_SMTP_FROM`; `ENV_EMAIL_SEND_TIMEOUT` (10 s) bounds every send by a race (R1, R3, R4).
- **Logs mask recipients** (`j•••@gmail.com`) and carry the message id; never a full address, link or token (R5).
- **One layout, escaped**: `src/email/templates.ts`, inline styles, a hosted `email-logo.png` (written by
  `devScripts/favicon-ico.ts`, since 20261112-175743-EMAIL-LOGO from `og-logo.svg`, 56 px at 3×), a footer naming `support@crowdpoll.vote`, no `Reply-To`, no tracking (R6, R7).
- **The honeypot replies as on success.** A filled `homepage` field on the three emailing endpoints sends nothing and consumes no
  rate limit (R8).
- **Links are bound to their browser by a hash.** `signin_binding` (`Path=/api/auth`, 15 minutes) plus `&bind=hashToken(value)` on
  the link. A mismatch redirects to `/confirm-signin` **without consuming the token**; `POST /api/auth/confirm-signin` checks
  `Origin`, to stop login pushing (R9).
- **`emailKey` is SQL, defined once** (`src/auth/emailKey.ts`), used on both sides, backed by a non-unique expression index
  (migration `008-email-key`). It applies to create-account and email change only; login requests still match exactly (R10).
- **The cookie policy is `session_token` plus strictly necessary security cookies**; the banner stays informational (R11).
One new dependency, one additive migration; production configuration changes.
The preceding feature is
`specs/20261016-172002-FAVICON/plan.md` (research R1–R7, `data-model.md` — two static files, no stored data, no
migration — the UI contracts `contracts/ui-contracts.md` C1–C5, and the quickstart validation guide live alongside it in
`specs/20261016-172002-FAVICON/`). The architecture artifact is `architecture/20261016-172002-site-favicon/architecture.md`:
4 diagrams and 11 findings, all resolved, documented against
`requirements/20261016-172002-site-favicon/requirements.md`. Decisions that are easy to get wrong:
- **No server change.** `favicon.svg` and `favicon.ico` sit in `src/public/`; `build-assets.ts`, `assets.ts`'s href
  rewrite, `publish-assets.ts` and `express.static(publicDir)` (the bare `/favicon.ico`) already handle both (R1, R2).
- **Figures only.** The SVG copies `.brand-logo`'s two figures and mask from `app.js`, without the speech bubble, on a
  transparent `viewBox="10 4.5 96 96"`, titled `CrowdPoll` (R4, NC1).
- **The ICO is generated, never hand-edited.** `npx tsx devScripts/favicon-ico.ts` renders the SVG with headless Edge
  (`FAVICON_BROWSER` overrides the path) at 16, 32 and 48 px and writes PNG-in-ICO itself; it is not part of
  `npm run build`, and `.gitignore` needs `!devScripts/favicon-ico.ts` (R5, U5).
- **`express.static` answers `.ico` as `image/vnd.microsoft.icon`**, Spaces as `image/x-icon`; tests accept both (R2).
No route, configuration, data or migration change; no new dependency.
The preceding feature is
`specs/032-FIXED-POSITION-HEADER/plan.md` (research R1–R9, the in-memory state in `data-model.md` — two CSS custom
properties and one button visibility state, no stored data, no migration — the UI contracts `contracts/ui-contracts.md`
C1–C8, and the quickstart validation guide live alongside it in `specs/032-FIXED-POSITION-HEADER/`). The architecture
artifact is `architecture/032-fixed-position-header/architecture.md`: 6 diagrams and 15 findings, all resolved,
documented against `requirements/032-high-level-requirements-FIXED-POSITION-HEADER.md`. Decisions that are easy to get
wrong:
- **Pin the chrome, not a new wrapper.** `header-fixed-m3.css` sets `position:fixed` directly on `#site-header` and,
  on the one page that has one, `.tab-bar-wrap` — no new wrapping element. `.tab-bar-wrap` is already the containing
  block for its fade overlays and (below 640 px) its absolutely-positioned Hamburger/Refresh row, so pinning the wrap
  pins the row for free; six of the seven pages simply have no `.tab-bar-wrap` to pin (R3).
- **Measured, not fixed, height.** `fixedChrome.js` writes `--fixed-chrome-height-header` and `--fixed-chrome-height`
  (header plus tab-bar-wrap) on `<html>` from a `ResizeObserver`, the same discipline `headerFit.js` uses; `.container`'s
  existing `padding-top` is overridden, never edited, in the new layer to add the reserved space (R2, R4).
- **The header's footprint doesn't change.** It keeps `.container`'s centred column and side padding — no edge-to-edge
  band — so at 1400 px it looks exactly as before; only "stays put while scrolling" is new (R5).
- **Two existing scripts stop assuming `y=0`.** `floatingActions.js`'s `cardArea()` clamp and `tabs.js`'s `maximize()`
  scroll target each read the new `window.FixedChrome.height()` instead of the literal `0`, so neither the guest
  floating buttons nor a maximized card can land underneath the fixed chrome (R6).
- **The Back to Top button has two thresholds, not one** (shows at 600 px scrolled, hides below 400 px), to avoid
  flicker at a single boundary; its icon is an inline SVG arrow (the codebase has no Material Symbols font), and it
  reuses `app.js`'s `--cookie-banner-offset` so it rides above the cookie banner (R7, R8).
No server, route, configuration, data or migration change; no new dependency.
The preceding feature is
`specs/031-SINGLE-ROW-HEADER/plan.md` (research R1–R11, the in-memory state in `data-model.md` — one attribute, no stored data, no
migration — the UI contracts `contracts/ui-contracts.md` C1–C9, and the quickstart validation guide live alongside it in
`specs/031-SINGLE-ROW-HEADER/`). The architecture artifact is `architecture/031-single-row-header/architecture.md`:
6 diagrams and 9 findings, all resolved, documented against
`requirements/031-high-level-requirements-SINGLE-ROW-HEADER.md`. Decisions that are easy to get wrong:
- **Measured, not fixed.** From 640 px up the header is one row (`flex-wrap:nowrap`); `headerFit.js` hides, in order,
  the user name and the header search box, each only while
  `#site-header.scrollWidth > clientWidth`. Every measurement starts from the full header; neither the logo mark nor the word mark ever goes (FIX08), and a guest's buttons take the card Vote button's size and padding from 641 to 900 px so the row fits (R1, R5).
- **The step lives on `<html>`**, as tokens in `data-header-fit`, because `renderSiteHeader` rewrites the header's class and
  contents on every session change. Below 640 px the attribute is removed and feature 030 applies (R3, R8).
- **Overflow must be observable**: header children are `flex-shrink:0` and `nowrap`; only the search box shrinks, to
  `--header-search-min-width` (200 px); the 767.98 px rule that puts the box on its own row is overridden;
  `min-height:56px` stops the tabs jumping (R2).
- **The Create Poll link is only rendered for a user who may create polls** (`canCreatePolls` in `app.js`, a live link
  with a plus icon before the text); a guest and a user without permission have no link, so no step hides it and the
  permission rule is not copied into `headerFit.js` (R5, FIX01, FIX07).
- **Search stays possible**: while the header box is hidden the Search tab field shows (its look moved out of the phone
  block of `single-column-m3.css`) and typed terms are copied both ways through `window.SiteSearch`. `searchTab.js` is
  not edited, and `app.js` only for the Create Poll link and the traced logo mark (R6, R7, R10, FIX10).
No server, route, configuration, data or migration change; no new dependency.
The preceding feature is
`specs/030-INTEGRATE-SINGLE-COLUMN/plan.md` (research R1–R14, the in-memory UI state in `data-model.md` — no stored data, no
migration — the UI contracts `contracts/ui-contracts.md` C1–C10, and the quickstart validation guide live alongside it in
`specs/030-INTEGRATE-SINGLE-COLUMN/`). The architecture artifact is `architecture/030-integrate-single-column-prototype/architecture.md`:
10 diagrams and 19 findings, all resolved, documented against
`requirements/030-high-level-requirements-INTEGRATE-SINGLE-COLUMN-PROTOTYPE.md`; the design source is
`prototypes/SINGLE-COLUMN-RENDERING/`. Decisions that are easy to get wrong:
- **Layers, not edits, two of them.** `header-single-column-m3.css` follows `header-tab-bar-m3.css` on all seven pages
  that have the header; `single-column-m3.css` is last on `index.html` only and sets the `--single-column: 1` marker
  that `pollCard.js` already reads. No production stylesheet is edited. Both hold rules inside
  `@media (max-width: 639.98px)`; the controls the feature adds are `display:none` above it (R1, R3). Feature 031 has since
  moved the tab sizing, arrows, all-tabs button and menu and Refresh row to `max-width: 900px`, shown the logo icon at every
  width and sized the guest buttons like the card Vote button (21 px on a phone); each 030 document carries an
  "Amended by feature 031" note.
- **Two scripts, home page only.** `tabBarScroll.js` (arrows, hold, drag, all-tabs menu; the arrows and the hold were
  removed by feature 20261023-155959-PHONE-TAB-BAR, which left the drag, for mouse and pen, a mouse-wheel handler and the
  menu) and `floatingActions.js` (the guest pair), after `tabs.js`; neither is in the tests' default script list, and each returns at once when its
  elements are missing, and guards `matchMedia` as `m3-ripple.js` does (R2, R4, R13).
- **Arrows are never hidden.** (Removed by feature 20261023-155959-PHONE-TAB-BAR: up to 900 px the row has no arrows; the
  browser scrolls a finger, the script a mouse, pen or wheel, and a 32 px fade marks an edge where tabs wait.) They
  were `aria-disabled` at each end so the tabs never move; a step brings the second tab
  not fully in view flush with the edge (500 ms), a hold (> 300 ms) scrolls at 200 px/s and settles in 200 ms, the time
  step is never negative (the first frame's time stamp can be older than the hold's start) and a hold ends only at the
  end in its direction (R5–R7).
- **The menu selects through the real tab.** An item calls the tab's own `click()`, so a guest's greyed item goes to
  `/login` and `tabs.js` stays untouched (R8).
- **The guest buttons are the header's own nodes**, moved into `#floatingActions` by a `MutationObserver` on
  `#site-header`; the header slot is the source of truth, so a rebuilt header is never duplicated (R9).
- **Search on a phone lives in the Search tab.** The header box is hidden at phone width; the field in `#panel-search` is
  handled entirely inside `searchTab.js` (own ids, a capture-phase `/`), and `app.js` search code is not changed (R10).
- **`app.js` has exactly one edit:** the avatar menu's "Create Poll" item, shown only at phone width, disabled
  (focusable, `aria-disabled`, hint) without `canCreatePolls` — unlike Poll Administration, which stays absent (R11).
- **No explanatory comments are ported** from the prototype (Constitution VI); the prototype folder and its
  `ENV_PROTOTYPES` value stay until the seven-page phone check passes (R12, R14).
No server, route, configuration, data or migration change; no new dependency.
The preceding feature is
`specs/029-MANUAL-BAR-COLORS/plan.md` (research R1–R11, the data model — one optional `color` on each choice, no
migration — the HTTP and UI contracts `contracts/api.md` and `contracts/ui-contracts.md`, and the quickstart
validation guide live alongside it in `specs/029-MANUAL-BAR-COLORS/`). The architecture artifact is
`architecture/029-manual-bar-colors/architecture.md`: 8 diagrams and 9 findings, all resolved, documented against
`requirements/029-high-level-requirements-MANUAL-BAR-COLOR-SETTING.md`. Decisions that are easy to get wrong:
- **A colour lives on the choice, not in a column.** `color?: string` (the palette hex) on each element of
  `polls.choices`; absent means Automatic; no migration. Choice ids are reissued on every save, so colours travel
  with the labels in the same request, paired **before** empty labels are dropped (R2, R3).
- **One palette, server side**, `src/polls/barPalette.ts`, sent to the browser as `barPalette` in `/api/config`; it
  is separate from the 50 automatic colours in `pollCard.js`. A colour is accepted if it is in the palette **or**
  already stored on the poll, compared case-insensitively, stored upper case (R1, R3).
- **The palette index rule.** In `assignResultColors` every choice that does not read as yes or no advances the
  index, manual colour or not; a yes or no choice never does. That is what keeps every Automatic bar exactly
  where it is when another choice is coloured (R6).
- **The automatic palette is a base list that grows.** `RESULTS_PALETTE_ENTRIES` in `pollCard.js` holds 14 colours; `expandPalette` repeats it to `choiceBounds.maxChoices` (`ENV_MAX_CHOICES`), adding an entry when the last would equal the first, and each card passes its palette to `paletteOffsetFor`/`assignResultColors` (FIX03).
- **One derivation for every colour.** Yes/No, palette and manual colours all get a 90% tint (80% over the dark surface) and `inkOnFillFor` text, which is white or black: the colour listed in `TEXT_ON_FILL_OVERRIDES`, else the higher contrast. Yes/No are `#006120` / `#F91010`.
- **The card draws any valid hex**: `barColorsOf(hex)` derives and caches on a miss; the closed `BAR_COLORS` lookup
  would have thrown. A stored value that is not `#RRGGBB` is drawn as Automatic (R6, R9).
- **Six circles**: Who, Title, Choices, **Colors**, How, When. Every step-number literal in `adminCard.js` moves
  (`[1..6]`, the Settings Summary links, `answered.add(6)`, `lockStep`, `buildStepPanel`) and `admin.css` becomes
  `repeat(6, 1fr)` with an 8.333% line inset (R7).
- **Colours after votes**: `colors` joins `UPDATE_FIELDS`; when colours are the only change on a poll with votes the
  card posts `POST /api/admin/polls/:pid/colors`, which copies the edit-session release's guard, sets colours by
  position, restores `pollStateBeforeEditUpdate` and clears the session in one conditional write: no review, no
  `AWAITING APPROVAL`. Opening the card still takes the edit session, so voting pauses while it is open (R4).
- **Labels bring colours**: a request with `labels` and no `colors` replaces the choices with none coloured, so the
  card always sends `colors` whenever it sends `labels` (R7).
- **The picker has no palette in the stylesheet**: swatches take their colour from an inline `--swatch`; the stylesheet
  holds only Material 3 tokens, and `m3-assets.test.ts` pins each page's sheets (R8).
- **The colour reaches cards through `projectPoll` and `deltaClient.js`**, which rebuilds each card's choices and must copy 
  `color`; `computeResults` does not carry it. Trending and Newest publish and refetch their cards object when 
  `cardsVersion` (a hash of `pid:contentVersion`) changes, not only when the set of polls does, so a colour change reaches them 
  within a recompute plus the CDN `max-age`; the delta-driven tabs show it on the next content refresh (FIX01).
No migration, no new dependency; the one new route is behind `requireOwnPoll`.
The preceding feature is
`specs/028-FILE-MANIFEST/plan.md` (research R1–R16, the data model — in memory only — the command and report
contracts `contracts/cli.md` and `contracts/reports.md`, and the quickstart validation guide live alongside
it in `specs/028-FILE-MANIFEST/`). The architecture artifact is
`architecture/028-file-manifest-script/architecture.md`: 7 diagrams and 10 findings, all resolved, documented
against `requirements/028-high-level-requirements-FILE-MANIFEST-SCRIPT.md`. Decisions that are easy to get
wrong:
- **Git decides what is ignored.** Three `git ls-files -z` calls (tracked, untracked, ignored), run with an
  argument array and no shell; `node_modules`, `node-modules` and `manifests` are dropped by first path
  component in the script (R1).
- **`npm run` starts in the package root**, so a relative project path resolves from `INIT_CWD` (R10).
- **Binary = a zero byte in the first 8,000 bytes; lines = `\n` bytes plus one for an unterminated last
  line**, counted on the bytes (R2, R3).
- **A comment line holds nothing but a comment.** The scanner tests block openers before line markers and
  keeps scanning after code, so `code /* start` still opens a block; strings are not parsed (R4).
- **Every report is a filter over one list of measured files**, not a keyed accumulator (R5).
- **Case folding is detected without writing a file** by testing a case-swapped listed path (R7); the run
  folder is created last, non-recursively, so its name is claimed atomically (R9).
- **One file, `devScripts/file-manifest.ts`**: `.gitignore` ignores `devScripts/*` except named scripts, so it
  needs `!devScripts/file-manifest.ts`; `main()` runs only when the file is the entry point (R11, R15).
No server, route, configuration, data or migration change; no new dependency.
The preceding feature is
`specs/027-ADMIN-SEARCH-MATERIAL3/plan.md` (research R1–R10, the radio-group data, the UI contracts C1–C6
and the quickstart live alongside it in `specs/027-ADMIN-SEARCH-MATERIAL3/`). The architecture artifact is
`architecture/027-admin-search-material3/architecture.md`: 7 diagrams and 11 findings, all resolved,
documented against `requirements/027-high-level-requirements-admin-search.md`. Decisions that are easy to get
wrong:
- **One geometry rule.** `.poll-admin-card, .admin-search` share the card's container rules in `admin.css`,
  both media queries included, so the panel and the cards cannot drift (R1).
- **Outlined fields, not the cards' underlined ones.** FR-005 asks for outlined 56px fields; the wizard
  inside the cards stays underlined (R2).
- **Every id, `name` and button class is preserved**, so `readSearchForm()` and the search request are
  untouched; the old `.admin-search-row` wrappers go (R3).
- **Visibility, choice mode and vote mutability are radio groups** (Any, then the two choices, one row each) that keep the old selects' `name`s and values, so `FormData` and `readSearchForm()` are unchanged; the panel carries its own radio rules because the card wizard's `.m3-radio` rules are scoped to `.poll-admin-card`. Every field is always shown: the More filters disclosure was removed by FIX01 (R4, R5).
- **`m3-assets.test.ts` allowlists each page's sheets**: `admin-search-m3.css` goes after `admin-card-m3.css`
  in `LAYER_ORDER` and on `admin.html`; no literal font size, no dark twins (R10).
- **The search panel collapses** by `#adminSearchToggle` (a `data-collapsed` attribute, in memory only; `paintTabs()` owns `hidden`, so collapsing is separate); it collapses only after a user-run search leaves result cards, never on the timed refresh, and a click on the Search view tab expands it (FIX05, FIX07, R14).
- **The Search view shows no message before a search** (FIX02); **the read-only admin card shows `Created By: <username> (<email>)`** above its dates, from `createdByName`/`createdByEmail` on the admin list rows, the email looked up per page by `creatorEmails()` and not stored on the poll (FIX04, R12).
No route, configuration, data or migration change; the only server change is two fields on the admin list rows.
The preceding feature is
`specs/026-HOME-PAGE-TABS/plan.md` (research R1–R12, the data model — no schema change — the HTTP
contracts `contracts/api.md`, the UI contracts C1–C8 and the quickstart validation guide live alongside
it in `specs/026-HOME-PAGE-TABS/`). The architecture artifact is
`architecture/026-home-page-tabs/architecture.md`: 7 diagrams and 17 findings, all resolved, documented
against `requirements/026-high-level-requirements-HOME-PAGE-TABS.md`. Decisions that are easy to get wrong:
- **The shared-link flow already existed, in the browser.** `tabs.js` kept `?PID=` in `localStorage` and
  called `POST /api/me/polls/:pid/link`; the requirements' "the server redirects `/?PID=` to `/`" was stale.
  026 moves the decision to the server (`resolveSharedLink`, run while serving `GET /`) and deletes the
  client hand-off and that route (R1, R2).
- **A "view" is the existing `linked` relation, not a new `viewed` value** — existing rows carry over and
  no migration is needed (R1).
- **The poll id rides in URLs and the emailed link only** — `/login?PID=` → `pid` on the request →
  magic-link `metadata` → `&PID=` on verify → `/?PID=`; never `localStorage`, never a cookie; a validated
  UUID, redirects built by the server (R3).
- **One outcome for every "not shown" case**: `/?notice=unavailable`. A guest's `/?PID=` always redirects to
  login before any lookup (R2).
- **Tabs are `your-polls`, `shared-with-you`, `your-votes`, `watching`**; `private`/`favourites` and their
  routes are retired; `bookmark` stays in routes, tables and callbacks (R10).
- **`mayWatch` is one rule** (`src/polls/access.ts`) for the bookmark route (`404` on false), the Watching
  query and the overlay; Watching keeps the row and hides the poll when access is lost (R6, R7).
- **The placeholder is redacted on the server** before any projection or count call (R5); `updatePoll`
  deletes dropped `invited` rows and Shared With You also checks the live invite list (R4, R8).
- **A linked poll outside the tab's rows mounts as a 021 retained card** from `GET /api/me/polls/:pid` (R9).
No configuration change, no schema change.
The preceding feature is
`specs/025-user-permissions/plan.md` (research R1–R9, the data model for the one new `permissions`
column, the admin API changes A1–A7, the UI contracts C1–C6 and the quickstart validation guide
live alongside it in `specs/025-user-permissions/`). The architecture artifact is
`architecture/025-user-permissions/architecture.md`: 7 diagrams, and one inconsistency, one
ambiguity, three unspecified aspects and one needs-clarification item, all resolved, documented
against `requirements/025-high-level-requirements-USER-PERMISSIONS.md`. Decisions that are easy to get
wrong:
- **Two predicates, not a new gate.** `canReachAdmin` (admin, or both `Create Poll` and
  `View Polls`) and `canActOnPoll` (that, plus owning the poll) generalize the single existing
  `isAdminEmail`/`createRequireAdmin` seam rather than adding per-route checks; a poll that isn't
  the caller's own answers `404`, never `403` (R3).
- **`GET /api/admin/polls` keeps one query path.** `listAdminRows` gains an optional creator-id
  filter; a non-admin's own-polls-only list and an admin's full list are the same function (R4,
  A1).
- **The vote and view-permission checks both skip guests structurally**, not via a special case:
  both sit after each call site's existing logged-in check, so a guest never reaches the new code
  (R5, R6).
- **Losing `View Polls` blocks bookmarking and subscribing to Live Results, not just their
  display** — resolved by `/speckit-clarify` on 2026-10-04, the one spec-level gap the
  architecture pass didn't catch (R6, A7).
- **Two different "reach `/admin`" links.** The home page header's long-inert "Create Poll" link
  becomes live for `Administrator` or (`Create Poll` + `View Polls`); the avatar menu's
  admin-only "Poll Administration" link is untouched (R7, C1–C2).
- **`permissions` is not declared to BetterAuth** (its Kysely adapter cannot store arrays) — it is
  read in the same query the session cache already runs on a cache miss, and cached with the
  session (R1).
- **One additive migration, no backfill**: `permissions text[] NOT NULL DEFAULT
  ARRAY['View Polls','Vote on Polls','Create Poll']` with a containment `CHECK`, not an equality
  one (R2).
No configuration change; one additive schema migration, no backfill.
The preceding feature is `specs/024-MATERIAL3-MERGE/` (plan, research R1–R26, the data model with
the page × file matrix, the UI contracts C1–C15, the admin API changes A1–A5 and the quickstart
validation guide live alongside it in `specs/024-MATERIAL3-MERGE/`). The architecture artifact is
`architecture/024-material3-merge/architecture.md`: 11 diagrams, and the findings of two passes,
all resolved into `requirements/024-high-level-requirements-MATERIAL3-MERGE.md`. The design source is
`prototypes/POLL-CARD-MATERIAL3/`. Its decisions still hold:
- **Layers, not rewrites.** `m3-tokens.css` loads first on all seven pages, the production sheets
  stay as they are (fixes excepted), and one M3 layer per area loads last. A port drops the
  layer's token sections, its `@media (prefers-color-scheme: dark)` blocks until Step 5, literal
  font sizes and every `M3:` / REQUIREMENT comment (Constitution VI) (R1, R2, R15).
- **Six steps committed on branch `024-MATERIAL3-MERGE` (Steps 1–5 as one commit), and one PR
  into `dev` after Step 6; `dev` gets 024 once.** Step 1
  (tokens, ripple, Roboto) changes nothing visible; the tooltips are Step 2's. Dark is opt-in via
  `data-theme="dark"` until Step 5, which adds the `@media` twins and gives `admin.html` (and the
  results page, since removed) `data-theme="light"` (R13).
- **`window.M3Ripple.add(selector)`**, called as `window.M3Ripple?.add(…)` by `app.js`, `tabs.js`,
  `liveResults.js`, `adminCard.js` and `pollCard.js`; `m3-ripple.js` is the first script. The
  `.m3-ripple` rules live in `m3-tokens.css` (R3, R4).
- **Tooltips adopt every `title` into `data-tooltip`**; rows only when cut off, except a vote tooltip row (`data-vote-tip`), which always shows, at the pointer. The default jsdom
  script list does not load `tooltip-m3.js`; tooltip tests opt in (R5).
- **Bar colours are four custom properties** (`--bar-track`, `--bar-ink`, `--bar-track-dark`,
  `--bar-ink-dark`); light = 022 exactly, dark ink ≥ 7:1; the `pollCard.js` edit and
  `pollCard-m3.css` merge together (R11).
- **Guest tabs are `aria-disabled`, not `disabled`**; `confirmDiscard()` returns
  `Promise<boolean>`; the idle prompt is not `aria-modal` (R8, R10).
- **Step 6, the admin cards, ports `ADMIN-CARDS/`** (`admin-card-m3.css`, `adminCard.js`,
  `admin.css`): one wizard for new and existing polls replaces the edit face. A poll takes the
  new-poll wizard (Cancel / Save / Publish) when its *worded* state is INITIALIZED (EDITING reads
  `pollStateBeforeEditUpdate`), never by the harness's `cardType`. Create New Poll calls
  `controller.openWizard()`; `focusPen` is `focusSummary` (R18–R20).
- **Step 6's five server changes, and no others:** `POST /api/admin/polls/:pid/save` (keeps the
  poll INITIALIZED; allows an empty title and fewer than `ENV_MIN_CHOICES` choices; never
  screens); `keywords` threaded through `Poll`/store/`validatePollFields` (public only, `a-z0-9`
  and single spaces, ≤ 200, frozen with votes; the column already existed); `createDefaultPoll`
  → `Dynamic-Vote Poll` while visibility stays `Public Poll`; `adminListRow` +
  `pollStateBeforeEditUpdate`, `keywords` (R21–R24, `contracts/admin-api.md`); `/publish`'s
  starter-choices hold only for an effectively INITIALIZED poll (R28).
- **Follow-ups (R27, R29):** a card holding a new poll's saved progress (`hasSavedProgress()`) is
  kept by `adminList.js` across view switches; `admin.css` keeps no rule that only the removed
  editing face used.
No configuration or database change; Steps 1–5 make no server change.
Before it, `specs/022-BAR-COLORS/` (plan, research R1–R7; architecture
`architecture/022-bar-colors/architecture.md`). Its decisions still hold:
- **Only the starting palette entry changes.** `paletteOffsetFor(pid)` = 32-bit FNV-1a over the
  poll id's UTF-16 code units (`Math.imul`, `>>> 0`) mod `RESULTS_COLOR_PALETTE.length`; `0` for a
  missing id. Computed once in `initPollCard` and passed to `renderPollResults` →
  `assignResultColors(data, paletteOffset)`, whose cursor starts there and wraps (R1–R4).
- **Colours still follow display order (rank)**, not the choice (architecture NC-1, Option A).
  Yes/No keep `#018826` / `#CF0234` and consume no entry. `BAR_COLORS`, tints, inks and the
  clipped copy are untouched and follow the fill (R3, R5).
- **Tests use fixed poll ids** (`poll-fifty` → 25, `poll-agree` → 39, `poll-colours-a` → 40,
  `poll-colours-b` → 21) and an independent reference hash in the test (R7).
No server, route, contract, configuration or database change.
Before it, `specs/021-MAXIMIZED-POLL-CARD/` (plan, research R1–R11; architecture
`architecture/021-maximized-poll-card/architecture.md`). Its decisions still hold:
- **The view moves the tab's own card instance.** It does not mount a copy. The card stays in the
  grid's `mounted` map, so votes, bookmarks and deltas keep reaching it, and its face and
  `pendingSelection` travel with it (R1).
- **Sizing is a layout function passed to `renderPollResults` / `renderVotingOptions`.** It is
  today's measured `computeBarLayout` for the grid card, and `maximizedBarLayout(count)` (50→25 px
  linear over `minChoices`..`maxChoices` from `/api/config`, 2 px gap, never scrolling) for the
  maximized one. No-scroll CSS overrides are scoped under `.maximized-card-flip` (R2, R3).
- **Maximized classes are added beside `card-viewport` / `card-flip`, never substituted.** The
  markup comes from one `<template id="maximizedCardGrid">` in `index.html` (R4, R5). The width
  floor is `min(375px, 100%)` (R6).
- **One `maximized` in `tabs.js`, closed in four places:** `select()`, a click on the already
  active tab (restore only: no `activate()`, no token), the session subscription, and an Escape
  listener that ignores `[aria-modal="true"]` dialogs and typing (R7).
- **Trending and Newest pass `retainMaximized: true`.** A dropped poll stays shown until closed,
  and `patchRetained` keeps its votes and star working. Every other tab closes at once. The
  browser cannot tell a deletion from a recompute on those two tabs (R8).
- **Colours on every card.** The research page's 50 light xkcd fills (entries 1–2 restored to
  `#98EFF9` / `#FFE5AD`), ink = `darkShadeOf(fill)` precomputed into a `Map` (≥ 7:1), no halo.
  Yes/No are `#018826` / `#CF0234` on an 85% tint, with a white `.result-ink-on-fill` copy whose
  `clip-path` is set wherever the fill width is set and transitions with it (0.9 s). This matters
  on the in-place path too. `textStyleFor`, `majorityBackground` and the 0.40 threshold are deleted.
  `RESULTS_TRACK_COLOR` and the fill's trailing edge stay (R10).
021 made no server, route, contract, configuration or database change either.
Before it, `specs/020-LIVE-RESULTS-X/` (the Live Results removal control is one
`.live-link` in two forms, chosen by `removeMode = typeof opts.onClose === "function"`. The
closed and editing rules hide it only in add form, and it has a keydown handler for Enter and
Space. `liveResults.js` places focus after a removal from the index captured before
`DeltaClient.apply`. The corner `.card-close-btn` was deleted), with its architecture at
`architecture/020-live-results-x/architecture.md`.
Before it, `specs/019-NEWEST-POLL-TAB/` (the Newest tab: `polls.launched_at`
stamped in `updatePoll` on every entry into OPEN except a return from EDITING and cleared on
CLOSED, no backfill; the partial index `polls_home_launched`; `recomputeNewest` beside
`recomputeTrending`; `createListingPublisher(store, intervalMs, objects)` with `NEWEST_OBJECTS`;
`newestSweep` on lock 10 with `runAtStart`; the instance routes under `/api/trending/`;
`newest.js` as `trending.js`'s twin; `ENV_MAX_NEWEST_POLLS` and
`ENV_NEWEST_POLLS_RECOMPUTE_SWEEP_INTERVAL`), with its architecture at
`architecture/019-newest-poll-tab/architecture.md` and two follow-up fixes in its `fix.md` (the
admin card's `Start` reads `started` only while a poll is OPEN, and a `Launched` field now
precedes `Start`/`End`; a third fix — Newest not refreshing itself while open — is deferred to a
future requirement). Before it, `specs/018-TAB-BAR/` (icons, the full-bleed rule under the row,
Title Case labels) and `specs/017-SEARCH-AND-SCALABILITY-DATABASE/` (PostgreSQL through Kysely,
Valkey counters and queue, OpenSearch, the two-object TRENDING publication, the three load
bounds; its 29 follow-up fixes are in `fix.md` there), with its architecture at
`architecture/017-search-scalability-database/architecture.md`. 017's decisions still govern
everything under the tab bar: counters are never written to a poll row per vote — `HINCRBY
cnt:<pid>` and a flush sweep (2 s then, 10 s since feature 20261028), every reader uses the live
`seq` (R7, R8); every vote takes one path and is never refused for load (R4); per-instance
shedding, the budget controller and CPU autoscaling interlock at three speeds (R11, R12); the membership version hashes the set of
ids (R10); a full Live Results tab refuses a further poll with `409 live-cap` (FIX028);
Bookmark is "Favorites" in the UI only — routes, tables and identifiers keep the old word
(FIX026); likewise Watch is "Follow" in the UI only — the tab name `watching`, `mayWatch`/`canWatch` and the
`#watching-eye` symbols keep their names (20261122 VOTING-CENTER-UI R16). Before 017: `specs/016-POLL-SETTINGS-CHANGE/` (three-field visibility;
`isInvitationOnly()` is a two-field test taking the poll). Stored enumerations remain verbatim.
Prior implemented features are documented in
`specs/001-user-auth/`, `specs/002-smtp-env-config/`, `specs/003-profile-menu-consolidation/`,
`specs/004-realtime-poll-voting/`, `specs/005-admin-page-improvements/`,
`specs/006-poll-choices-editor/`, `specs/007-closed-state/`, `specs/008-POLL-CARD-BACK-SIDE/`,
`specs/009-POLL-CHOICE-COLORS/`, `specs/010-ZERO-VOTE-TEXT-LEGIBILITY/`,
`specs/011-SIMPLIFY-POLL-STATES/`, `specs/012-ADMIN-REVISIONS/`, `specs/013-UI-UX-revisions/`,
`specs/014-poll-edit-card/`, `specs/016-POLL-SETTINGS-CHANGE/`,
`specs/017-SEARCH-AND-SCALABILITY-DATABASE/`, `specs/018-TAB-BAR/`,
`specs/019-NEWEST-POLL-TAB/`, `specs/020-LIVE-RESULTS-X/`, `specs/021-MAXIMIZED-POLL-CARD/` and
`specs/022-BAR-COLORS/`.
<!-- SPECKIT END -->

## Project Overview

CrowdPoll: a real-time opinion-poll site built in TypeScript (Node ≥ 22, ESM) with Express 5, PostgreSQL (Kysely) and BetterAuth, designed to serve very large audiences from a small autoscaled fleet. `README.md` describes the user-facing behaviour; `ARCHITECTURE.md` the deployment and request/vote/refresh paths. Login is **passwordless**: a one-time magic link by email (Amazon SES + nodemailer, in development as in production), or, by `ENV_SIGNIN_METHOD`, the social providers (Google, Apple, Microsoft, Amazon) exclusively (`oauth`) or beside the email link (`both`).

Sessions persist via a single `session_token` cookie (httpOnly, secure, sameSite=lax, up to 30 days). The cookie policy is `session_token` plus strictly necessary security cookies: the only others are `signin_binding` (httpOnly, secure, sameSite=lax, `Path=/api/auth`, 15 minutes), which binds an emailed login link to the browser that requested it, and `oauth_state` (httpOnly, secure, sameSite=lax, 5 minutes), set only during a provider login to protect it against forgery. The Privacy Policy (`/privacy`, with its Cookie Use
section `/privacy#cookies`) and the Terms of Service (`/terms`) are linked from a footer on every page; an account must accept
the current Terms (`TERMS_VERSION`) before it can be used, and a user can delete their account from the Profile page.

**Target deployment**: DigitalOcean App Platform (one autoscaled Web Service, described by the Terraform configuration in `infra/`) with Managed PostgreSQL, Managed Valkey, Managed OpenSearch and Spaces + CDN, deployed from the `main` branch of `https://github.com/roadraceresults/crowdpoll`. Autodeploy is off (`deploy_on_push = false`): pushing `main` deploys nothing, and each build and deploy is started with `npm run deploy`. Development needs PostgreSQL only: the in-process cache/queue, PostgreSQL full-text search and instance-served TRENDING stand in for the other services.

## Current State

Every feature in the Spec Kit block above is implemented; the newest is listed first there.

Layout:
- `src/server.ts` builds one `AppContext` (session cache, load budget/floors/shedding, publishers, search, vote
  consumer, Live Results registry) and mounts the routers; migrations run at start-up (`migrateToLatest`), and the
  background sweeps (`src/polls/sweeps.ts`, each on its own advisory lock number) start beside it. `src/config.ts`
  validates every `ENV_*` once (`loadConfig`, `ConfigError`).
- Server areas: `auth/` (BetterAuth, session cache, allowlist, `emailKey`), `polls/` (store, service, access rules,
  sweeps), `votes/` (queue → batched consumer), `cache/` (one interface: `memoryCache` in dev/tests, `valkeyCache` in
  production), `search/` (OpenSearch or PostgreSQL full-text, fed by an outbox), `trending/` (Trending/Newest
  recompute and publish), `load/`, `live/`, `refresh/`, `invitations/`, `legal/`, `email/`; routes in `routes/`
  (`api.ts` auth/profile, `pollsApi.ts` polls and votes, `tabsApi.ts` home tabs, `pages.ts` HTML pages).
- `src/db/migrations/NNN-*.ts` are registered in `src/db/migrations/index.ts`; schema types are in `src/db/schema.ts`.
- `src/public/` is the browser client: plain HTML, vanilla JS and CSS with no framework and no bundler; Material 3
  styling is layered as `*-m3.css` sheets after the production ones.
- `tests/`: Vitest + supertest + embedded-postgres (each suite gets its own database; files run sequentially) and
  jsdom for client scripts (`client-*.test.ts`, via `tests/helpers/browser.ts`). `*.integration.test.ts` skip unless
  the real service URL (e.g. `ENV_VALKEY_URL`) is set.
- `devScripts/` is git-ignored except named scripts (`.gitignore` needs a `!devScripts/<file>` line for each new one);
  `launch.json.example` and `devScripts.example/launch-dev.ps1` are the templates for the git-ignored local copies.

Commands:

```
npm run dev     # tsx watch src/server.ts (needs ENV_* env; use devScripts/launch-dev.ps1)
./devScripts/launch-dev.ps1 -Built   # same ENV_*, then npm run build and npm start: serves dist/public (transformed)
npm run build   # tsc + devScripts/build-assets.ts (dist/public: own scripts, sheets and pages transformed, fingerprinted copies under assets/)
npm run build -- --source-maps   # the same build, plus private source maps in dist-maps/
npm run test:built   # build, then the client-* suites against dist/public (by hand, before a release)
npx tsc --noEmit    # type-check only (there is no linter)
npm start       # node dist/server.js
npm test        # vitest run — all suites under ./tests on an embedded PostgreSQL; no local services needed
npx vitest run tests/auth.test.ts      # one file
npx vitest run -t "name of the test"   # tests matching a name
npm run populate-poll <file>          # create or refresh one demonstration poll from a data file
npm run populate-all-polls [<dir>]    # populate every new or changed data file of a folder (default polldata/)
npm run reconcile       # recompute vote counters from the votes table (operator use)
npm run fix-migrations  # repair the local database's migration record after a branch merge (-- --apply to write)
npm run publish-assets  # push fingerprinted assets to Spaces
npm run file-manifest   # file manifest reports (feature 028)
npm run prototypes      # serve prototypes/ locally
```

New features still flow through the Spec Kit workflow below.

## Spec Kit Workflow

Features flow through these skills in order:

```
/speckit-research   → creates research/research-requirements-<###-feature-name>.md (not always used)
/speckit-requirements   → creates requirements/<number>-<short-name>/architecture.md beside its requirements.md
/speckit-specify   → creates specs/<###-feature-name>/spec.md
/speckit-clarify   → asks targeted questions to close spec gaps
/speckit-plan      → produces plan.md, research.md, data-model.md, contracts/
/speckit-tasks     → generates tasks.md
/speckit-analyze   → cross-artifact consistency check
/speckit-analyze-findings → resolves spec gaps and inconsistencies
/speckit-plan-thru-analyze → runs /speckit-plan, /speckit-tasks, /speckit-analyze and /speckit-analyze-findings in turn
/speckit-implement → executes the tasks
/speckit-tweak      → implements tweaks to the codebase, with optional automated tests (frequently used)
```

Spec Kit is configured with the **PowerShell** script variant (`.specify/scripts/powershell/`) — the developer's primary environment is Windows 11, so generated dev tooling (e.g. `launch-dev.ps1`) targets PowerShell.

## Environment Variables

All runtime configuration comes from `ENV_*` environment variables:

| Variable | Dev default | Description |
|---|---|---|
| `ENV_PORT` | `8080` | HTTP port for the web app |
| `ENV_PUBLIC_ORIGIN` | `http://localhost:8080` (templates) | The one origin the site is reached at, no path (`https://crowdpoll.vote` in `infra/app.tf`); required — the app refuses to start without it. Every login provider redirect URI is built from it; a request for its `www.` name is redirected to it (`src/routes/wwwRedirect.ts`) |
| `ENV_DATABASE_URL` | `postgres://localhost:5432/app01` | PostgreSQL connection string (the managed pool's URL in production) |
| `ENV_DATABASE_CA_CERT` | unset | PEM of the CA that signed the database server's certificate (DigitalOcean: the database component's `CA_CERT`). Set → the connection is verified against it and `sslmode` is dropped from the URL; unset → `pg` verifies against the system roots, which fails against a managed database. `\n` pairs are read as line breaks |
| `ENV_VALKEY_URL` | unset | Valkey URL; unset → the in-process cache/queue/registry (development and tests). A remote host beside a `localhost` `ENV_DATABASE_URL` stops the app: a local server on a shared Valkey would trade votes and counter flushes with production and drop them |
| `ENV_OPENSEARCH_URL` | unset | OpenSearch endpoint; unset → PostgreSQL full-text search |
| `ENV_SPACES_BUCKET`, `ENV_SPACES_REGION`, `ENV_SPACES_KEY`, `ENV_SPACES_SECRET`, `ENV_SPACES_CDN_URL` | unset | Where the TRENDING objects and static assets are published; all five or none; unset → served from the instance |
| `ENV_SPACES_ALLOW_LOCAL_ORIGIN` | unset | `1` lets a local `ENV_PUBLIC_ORIGIN` (localhost, 127.0.0.1, [::1]) use the `ENV_SPACES_*` settings; otherwise that pairing stops the app, so a development machine cannot overwrite the deployment's TRENDING and Newest objects |
| `ENV_ADMINS` | unset | Comma-separated identifiers allowed on admin pages; unset → no administrators. Production: `admins` in the git-ignored `infra/secrets.auto.tfvars` (a secret), never in a committed file |
| `ENV_PROTOTYPES` | unset | Comma-separated folders of `prototypes/` served, unlisted and `noindex`, at `/prototypes/<name>/` (temporary). Unset → none, and those addresses answer `404`. Letters, digits, `_` and `-` only |
| `ENV_MAX_SIGNIN_COOKIE_DURATION` | `2592000000` | Max stay-logged-in duration (ms; 30 days); the login card shows it as whole days (hours below a day) |
| `ENV_STAY_SIGNED_IN` | `0` | `1` → the login page's "Stay logged in on this device" box starts ticked; any other value, or none, leaves it clear |
| `ENV_SIGNIN_METHOD` | `native` | `native` (email magic link), `oauth` (the login providers only) or `both`; `oauth` and `both` need at least one provider below |
| `ENV_OAUTH_GOOGLE_CLIENT_ID`, `ENV_OAUTH_GOOGLE_CLIENT_SECRET` | unset | Sign in with Google (secrets). A provider is on only when all its values are set; some but not all stops the app, naming the missing one |
| `ENV_OAUTH_APPLE_CLIENT_ID`, `ENV_OAUTH_APPLE_TEAM_ID`, `ENV_OAUTH_APPLE_KEY_ID`, `ENV_OAUTH_APPLE_PRIVATE_KEY` | unset | Sign in with Apple: the Services ID, team, key id and the `.p8` key's PEM (`\n` pairs read as line breaks); the app signs Apple's client secret itself and renews it every 30 days |
| `ENV_OAUTH_MICROSOFT_CLIENT_ID`, `ENV_OAUTH_MICROSOFT_CLIENT_SECRET` | unset | Sign in with Microsoft (personal, work and school accounts) |
| `ENV_OAUTH_AMAZON_CLIENT_ID`, `ENV_OAUTH_AMAZON_CLIENT_SECRET` | unset | Login with Amazon. Production: all `ENV_OAUTH_*` values come from the git-ignored `infra/secrets.auto.tfvars`, never from a committed file (`contracts/provider-setup.md`) |
| `ENV_SCREENING_CALL_TIMEOUT` | `10000` | Bound on one Acceptability Screening call (ms) |
| `ENV_POLL_APPROVAL_SWEEP_INTERVAL` | `5000` | How often polls awaiting approval are swept (ms) |
| `ENV_POLL_DATE_CHECK_SWEEP_INTERVAL` | `60000` | How often poll schedules are re-evaluated (ms) |
| `ENV_POLL_EDIT_HEARTBEAT_INTERVAL` | `10000` | How often an open editing page signals it is present (ms) |
| `ENV_MAX_ACCEPTABILITY_SCREENING_ATTEMPTS` | `10` | Screening attempts before a poll is rejected for an admin to retry |
| `ENV_POLL_ADMIN_PAGE_REFRESH_INTERVAL` | `5000` | Admin poll list refresh interval (ms), distinct from the above |
| `ENV_EMAIL_TRANSPORT` | `smtp` | `smtp` (the `ENV_SMTP_*` sandbox, or console logging without credentials; kept for reference) or `ses` (Amazon SES over HTTPS; production and the development templates). With `ses` the three `ENV_SES_*` values are required and the app refuses to start without them |
| `ENV_SES_REGION` | unset | SES region: `ca-central-1` in production, `us-east-1` in the development templates; required with `ses` |
| `ENV_SES_ACCESS_KEY_ID`, `ENV_SES_SECRET_ACCESS_KEY` | unset | The SES sending user's access key (secrets); required with `ses` |
| `ENV_SMTP_HOST`, `ENV_SMTP_PORT` | `sandbox.smtp.mailtrap.io`, `2525` | SMTP server for `smtp` (no longer in the development templates) |
| `ENV_SMTP_USER`, `ENV_SMTP_PASS` | unset | SMTP credentials for `smtp`; unset → each message is logged to the console instead of sent |
| `ENV_EMAIL_FROM` | `CrowdPoll <no-reply@mail.crowdpoll.vote>` | Sender of every message (replaces `ENV_SMTP_FROM`, which is no longer read); the development templates use `no-reply@dev.mail.crowdpoll.vote` |
| `ENV_DEFAULT_LINK_PREVIEW_MESSAGE` | `You have been invited to vote in this poll.` | The description a messaging app shows under a poll's shared link when the poll has neither a subtitle nor a message of its sharing mode (login page only; `/poll/<pid>` keeps its own line); trimmed; blank or over 300 characters stops the app |
| `ENV_EMAIL_SEND_TIMEOUT` | `10000` | Longest one send may take (ms) before it counts as failed |
| `ENV_EMAIL_ASSET_ORIGIN` | unset | Origin the email logo is loaded from, no path; unset → the link's origin. The development templates set `https://crowdpoll.vote`, because a mail app's image proxy cannot reach `localhost` |
| `ENV_ALLOWED_EMAILS` | unset | Pre-launch allowlist: comma-separated addresses allowed to create an account and log in, compared by email key, or patterns holding `*` (any characters except `@`, e.g. `*@crowdpoll.vote`) matched against the email key; `ENV_ADMINS` addresses always are. Unset or empty → off (everyone). An invalid entry, or a pattern without one `@`, stops the app; startup logs only the counts (`2 addresses, 1 pattern; 3 administrators always allowed`). Production: `allowed_emails` in the git-ignored `infra/secrets.auto.tfvars`, never in a committed file; the templates carry it empty |
| `ENV_EMAIL_RATE_LIMIT_WINDOW_MINUTES` | `15` | Rate-limit window for email-sending endpoints, in **minutes** (not ms or seconds, unlike the intervals above) |
| `ENV_EMAIL_RATE_LIMIT_MAX_REQUESTS_PER_WINDOW` | `2` | Requests allowed per client in that window. Lower the window and raise this while testing login — the defaults lock you out for 15 minutes after two login links |
| `ENV_LOGIN_TRY_LIMIT` | `4` | Wrong tries that use up one emailed login code, from 1 to 10; anything else stops the app. Apart from it, an address is refused every code after 10 wrong tries in 24 hours, and only the emailed link logs in |
| `ENV_MAX_INVITATIONS_PER_DAY` | `200` | Invitation and reminder emails one poll creator may send in any rolling 24 hours, counted across all their polls; what does not fit waits as `Not sent yet` and goes as the window frees up. Lower it (e.g. `3`) to see the limit while testing |
| `ENV_MAX_PRIVATE_POLL_VOTERS` | `100` | Voter ceiling on a private poll — both the limit a blank field means and the largest value enterable. Lower it (e.g. `10`) to fill a test poll in a few votes |
| `ENV_PARTICIPANTS_VIEWPORT_SIZE` | `10` | Rows per page in the admin poll card's `Invitees` list (an "Only people you invite" poll), sent to the browser as `participantsViewportSize` on `GET /api/config`. Lower it (e.g. `3`) to make paging visible with a handful of invitees |
| `ENV_MIN_CHOICES` | `2` | Fewest choices a poll may be published with |
| `ENV_MAX_CHOICES` | `50` | Most choices a poll may be published with; the choices editor caps its lines at this. Lower it (e.g. `5`) to exercise the ceiling without typing fifty lines. Must be ≥ `ENV_MIN_CHOICES` |
| `ENV_SESSION_CACHE_TTL` | `300000` | How long a session lookup is served from the cache (ms); never past the session's own expiry |
| `ENV_MAX_POLLS_SEARCH_RESULTS` | `200` | Cap on home search results, personal-tab rows and overlay ids per request |
| `ENV_MAX_POLLS_ADMIN_SEARCH_RESULTS` | `200` | Cap on admin search results and on the unfiltered admin list (newest first, with a cut-off notice) |
| `ENV_MAX_TRENDING_POLLS` | `200` | Polls in the TRENDING tab |
| `ENV_TRENDING_POLLS_RECOMPUTE_SWEEP_INTERVAL` | `60000` | How often TRENDING is recomputed and published (ms); also the browser copy's lifetime. The CDN `max-age`, and the wait before Refresh is offered, is the smaller of it and 10 s |
| `ENV_MAX_NEWEST_POLLS` | `50` | Polls in the Newest tab; must not exceed `ENV_MAX_POLLS_SEARCH_RESULTS` |
| `ENV_NEWEST_POLLS_RECOMPUTE_SWEEP_INTERVAL` | `60000` | How often Newest is recomputed and published (ms; at least 1000); also the browser copy's lifetime. The CDN `max-age`, and the wait before Refresh is offered, is the smaller of it and 10 s |
| `ENV_LINE_GRAPH_MIN_VOTE_PERCENTAGE` | `1` | Current share (whole percent) a choice must hold to be drawn on the maximized view's line graph; `0` draws every choice |
| `ENV_LINE_GRAPH_REFRESH_INTERVAL` | `60000` | How often an open line graph refetches its series (ms); also the server-side cache TTL per poll. Clamped up to `ENV_MIN_LIVE_REFRESH_INTERVAL` |
| `ENV_MIN_LIVE_REFRESH_INTERVAL` | `2000` | Floor between two Live Results refreshes from one user (ms) |
| `ENV_MIN_MANUAL_REFRESH_INTERVAL` | `5000` | Floor between two manual tab refreshes from one user (ms) |
| `ENV_MIN_SEARCH_REFRESH_INTERVAL` | `2000` | Floor between two searches from one user (ms) |
| `ENV_MIN_VOTE_REFRESH_INTERVAL` | `2000` | Floor between two votes from one session, across all polls (ms) |
| `ENV_MANUAL_REFRESH_BURST` | `5` | Manual-kind requests (tab clicks, Refresh, bookmarks, the overlay call) one user may make back to back before the manual floor applies; one comes back per floor interval. `1` is the plain floor |
| `ENV_SEARCH_BURST` | `3` | The same allowance for searches. Live Results and votes are always one per interval |
| `ENV_MAX_VOTES_PER_IP_PER_MINUTE` | `600` | Votes from one address per minute before `429 ip-vote-cap` and the `[abuse]` alert line |
| `ENV_LIVE_RESULTS` | `0` | `1` → Live Results is offered: the Home tab, the cards' Live Results control and `/api/live/*`; `0` or none → none of them (the routes answer `404`, `tab=live` in an address is ignored); any other value stops the app |
| `ENV_MAX_LIVE_RESULTS_PER_USER` | `5` | Polls in the Live Results tab; a sixth is refused (`409 live-cap`) until one is removed |
| `ENV_LIVE_RESULTS_MAX_IDLE_TIME` | `1800000` | Idle time before the Live Results tab asks whether to continue (ms). Lower it (e.g. `60000`) to see the prompt in a minute |
| `ENV_SERVER_MAX_REQUESTS_PER_INSTANCE_PER_SECOND` | `1250` | Dynamic requests per second each live instance adds to the effective budget |
| `ENV_SERVER_MAX_REQUESTS_PER_SECOND` | `15000` | Cap on the effective budget. Must be ≥ the per-instance value |
| `ENV_SERVER_MAX_SEARCH_PER_SECOND` | `2000` | Search-engine queries per second (cache hits excluded) before searches are stretched |
| `ENV_SERVER_MAX_SEARCH_FALLBACK_PER_SECOND` | `200` | The same bound while PostgreSQL full-text search serves |
| `ENV_BUDGET_CONTROLLER_SWEEP_INTERVAL` | `1000` | Controller tick (ms). Must not exceed the smallest floor |
| `ENV_MAX_REFRESH_AND_SEARCH_STRETCH` | `8` | Largest multiplier on the search and manual floors; Live Results is uncapped |
| `ENV_BUDGET_LOWER_THRESHOLD_PERCENT` | `80` | Load below this share of the budget lets the controller lower multipliers |
| `ENV_INSTANCE_MAX_INFLIGHT` | `200` | Requests in flight on one instance before it sheds |
| `ENV_INSTANCE_MAX_EVENT_LOOP_LAG` | `100` | Event-loop lag (ms) before an instance sheds |
| `ENV_SHED_RETRY_AFTER` | `2000` | `Retry-After` handed out with a `503` (ms) |
| `ENV_COUNTER_FLUSH_SWEEP_INTERVAL` | `10000` | How often live vote counters are written to poll rows (ms); nothing a visitor sees reads them, the tabs read the live counters |
| `ENV_INVITATION_SWEEP_INTERVAL` | `30000` | How often pending invitation emails of open polls are picked up (ms); saving an open poll sends its new invitations at once |
| `ENV_SES_CONFIGURATION_SET` | unset | The SES configuration set named on invitation emails (and on no other email), so their delivery is reported; set together with `ENV_EMAIL_EVENTS_TOPIC_ARN`, `ses` transport only |
| `ENV_EMAIL_EVENTS_TOPIC_ARN` | unset | The only SNS topic whose messages `POST /api/email-events` accepts; unset → the route answers `404` and invitation emails are sent untagged |
| `ENV_INVITATION_RESEND_WAIT` | `86400000` | How long after an invitation email its one reminder may be sent (ms; 24 hours); a failed delivery may be resent at once. Lower it (e.g. `60000`) to try reminders while testing |
| `ENV_VOTE_BATCH_SIZE` | `500` | Votes the consumer inserts per batch |
| `ENV_VOTE_QUEUE_LAG_NOTICE` | `2000` | Consumer lag (ms) above which a vote response says `queued` |
| `ENV_SEARCH_CACHE_TTL` | `10000` | How long an identical search is answered from the cache (ms) |
| `ENV_OUTBOX_DRAIN_SWEEP_INTERVAL` | `15000` | How often changed polls are pushed to the search index (ms) |
| `ENV_MAX_BOOKMARKS_PER_USER` | `200` | Bookmarks per user before `409 bookmark-cap` |
| `ENV_BOOKMARK_EXPIRY_MONTHS` | `6` | Months after a poll closes, or after its last activity, before its bookmarks are removed |
| `ENV_PAGE_LOADS_PER_MINUTE` | `120` | Page loads per session (or address, for guests) per minute before `429 too-many-loads` |
| `ENV_VERBOSE_TEST_LOGGING` | `false` | Build and run time: `true` → `npm run build` adds the beta-tester recorder and rrweb to `dist/public` (the recorder first in every page's `<head>`), and the server mounts `POST /api/test-recordings` when the manifest lists `/testRecorder.js`; `false` or unset → the build output is unchanged. Any other value stops the build and the app; `true` in production without `ENV_SPACES_*` stops the app |
| `ENV_TEST_LOGGING_EMAILS` | empty | Run time, secret (`test_logging_emails` in `infra/secrets.auto.tfvars`): comma-separated beta-tester addresses, matched by `emailKey`; empty → nobody is recorded; a wildcard or a non-address stops the app |

Dev defaults are set in `.vscode/launch.json` and `devScripts/launch-dev.ps1` — both are **git-ignored** by design; regenerate them locally rather than committing them.

## Key Design Documents

- `requirements/<number>-<short-name>/requirements.md` — a feature's high-level requirements, in a folder of its own
  with the images and support files it uses (e.g. `requirements/20261016-172002-site-favicon/requirements.md`);
  `/speckit-requirements` moves a requirements document into this form and writes its `architecture.md` beside it. Features before it keep the older flat form,
  `requirements/###-high-level-requirements-XXXXX-XXXXX-XXXXX.md` — the complete spec: auth flows, `Profile` data model, cookie policy, client pages, deployment env vars, and required deliverables (`launch.json`, `devScripts/launch-dev.ps1`, `postman/openapi.json`)
- for example, `requirements/014-high-level-requirements-poll-edit-card.md` is the file containing the High Level Requirements for the Poll Edit Card feature
- `requirements/constitution-prompt.md` — input for `/speckit-constitution`; the working principles: state assumptions before coding, minimum code that solves the problem, surgical changes only, and verifiable success criteria for every task

## Architecture Notes

- **Auth phases**: The native→OAuth switch is a first-class design constraint. Email address is stored on the `Profile` in both phases — user-editable in the native phase, provider-supplied and read-only after the switch to OAuth — while avatars and identity come from the OAuth provider post-switch. Keep the auth layer behind BetterAuth's abstractions so the switch is a configuration change, not a rewrite.
- **Profile model**: `clientId`, `clientSecret`, `userName` (≤200 chars), `emailAddress` (native: user-editable, ≤200 chars; OAuth: provider-supplied, read-only, no app-imposed limit), `profileAvatar` (system default for native, provider-supplied for OAuth).
- **Cookie banner**: informational only ("I Understand" button) with a Cookie Use link to `/privacy#cookies` — `session_token`, `signin_binding` and `oauth_state` are strictly necessary, so no consent flow is needed and no other cookies may be added. A new cookie or browser storage key must also be added to the Cookie Use table in `privacy.html`; `tests/cookie-use-list.test.ts` fails otherwise.
- **API contract**: endpoints must be described in `postman/openapi.json`, which is used to generate docs and client SDKs — keep it in sync with route changes.
