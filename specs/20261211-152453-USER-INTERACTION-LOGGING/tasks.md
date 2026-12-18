---
description: "Task list for Beta-Tester Interaction Recording"
---

# Tasks: Beta-Tester Interaction Recording

**Input**: Design documents from `specs/20261211-152453-USER-INTERACTION-LOGGING/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R16), data-model.md, contracts/api.md (A1–A4), contracts/recorder.md
(C1–C8), quickstart.md

**Tests**: included. The plan maps every functional requirement to a test (plan.md, "Requirement → test map"), and the
constitution (IV) requires a verifiable criterion per task. Test tasks are written first and must fail.

**Organization**: by user story, in the spec's priority order.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1–US4 from spec.md

## Path Conventions

- The server's feature code is in `src/testRecording/`. The page recorder is `src/testRecording/client/testRecorder.js`,
  never under `src/public/`.
- The build is in `devScripts/assetTransform.ts`, the dev tool in `devScripts/recordings.ts`, and tests in `tests/`.
- New code carries no spec, requirement or task ids in comments (constitution VI).

---

## Phase 1: Setup (Shared Infrastructure)

- [X] T001 Add `@rrweb/record` `2.4.0` and `rrweb-player` `2.4.0` as exact-version `devDependencies` in `package.json`
  (no `^`), add the script `"recordings": "tsx devScripts/recordings.ts"`, and run `npm install` so `package-lock.json`
  updates (R1)
- [X] T002 [P] In `.gitignore`, add `.recordings/` and `!devScripts/recordings.ts` (the latter beside the other
  `!devScripts/…` lines)
- [X] T003 [P] Create the empty modules `src/testRecording/activation.ts`, `src/testRecording/store.ts`,
  `src/testRecording/router.ts` and `src/testRecording/retention.ts`, and `src/testRecording/client/testRecorder.js` (an
  IIFE with `"use strict"` and no global), so the later tasks have their files

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: settings, the recording store and the build's "on" path, which every story needs.

**⚠️ CRITICAL**: no user story work begins until this phase is complete.

### Tests for the foundation ⚠️ write first, they must fail

- [X] T004 [P] Extend `tests/config.test.ts`:
  - `ENV_VERBOSE_TEST_LOGGING` unset gives `testRecording.enabled === false`, and the default is listed in
    `defaultsUsed`;
  - `"true"` and `"false"` are read;
  - `"yes"` throws a `ConfigError` naming the variable;
  - `ENV_TEST_LOGGING_EMAILS="A.B+x@gmail.com, c@d.org"` gives `testerKeys` `{"ab@gmail.com","c@d.org"}` (via
    `emailKeyOf`);
  - an entry that is not an address throws a `ConfigError`;
  - an empty list with the switch on is allowed (R6).
- [X] T005 [P] Write `tests/test-recording-store.test.ts` for the folder store (R8), in a temporary directory:
  - `put("recordings/a/v/000000.jsonl", body, receivedAt)` writes the file and sets its modification time to
    `receivedAt`;
  - `list("recordings/")` returns every key with `lastModified`, sorted by key;
  - `list("recordings/a/")` returns only that account's keys;
  - `remove(keys)` deletes them and ignores missing ones;
  - a key containing `..` or a leading `/` is refused;
  - `createFolderRecordingStore` throws when `NODE_ENV` is `production`.
- [X] T006 [P] Extend `tests/build-assets.test.ts` for the "on" path (R2), building the fixture with
  `ENV_VERBOSE_TEST_LOGGING=true` and `ENV_OBFUSCATE_ASSETS=on`:
  - `testRecorder.js` and `rrwebRecord.js` are top-level built files and are in `asset-manifest.json`;
  - the first child element of `<head>` in every built page is `<script src="/testRecorder.js"></script>`;
  - `rrwebRecord.js` is minified but not obfuscated (no `decoderPrefix("rrwebRecord.js")` in it) and defines
    `rrwebRecord` when run in `vm`;
  - `testRecorder.js` contains no `__BUILD_VERSION__`;
  - `ENV_VERBOSE_TEST_LOGGING=maybe` makes `buildAssets` reject with
    `ENV_VERBOSE_TEST_LOGGING must be "true" or "false" (got "maybe")`.

### Implementation of the foundation

- [X] T007 In `src/config.ts`, add `testRecording: { enabled: boolean; testerKeys: Set<string> }` to `AppConfig` and
  read it in `loadConfig` as described in R6:
  - read `ENV_VERBOSE_TEST_LOGGING` with the same true/false parsing style as `ENV_DEVICE_EVENTS_ENABLED`, with
    `read.none` when unset;
  - parse `ENV_TEST_LOGGING_EMAILS` like the entries of `ENV_ALLOWED_EMAILS` (without `*` patterns), mapped with
    `emailKeyOf`.
- [X] T008 [P] In `src/testRecording/store.ts`, write `RecordingStore`
  (`put(key, body: Buffer, receivedAt: Date)`, `list(prefix) → Promise<{ key: string; lastModified: Date }[]>`,
  `remove(keys: string[])`, `kind: "spaces" | "folder"`) and two implementations:
  - `createSpacesRecordingStore(spaces: SpacesConfig)`:
    - `S3Client` built as in `src/trending/publish.ts`;
    - `PutObjectCommand` with `ACL: "private"`, `ContentType: "application/x-ndjson"` and
      `Metadata: { "received-at": iso, account }` (the account is the key's second segment);
    - `ListObjectsV2Command` paged with `ContinuationToken`;
    - `DeleteObjectsCommand` in chunks of 1 000.
  - `createFolderRecordingStore(root: string)`:
    - throws `Error("The .recordings folder store is refused in production")` when
      `process.env.NODE_ENV === "production"`;
    - creates folders as needed and sets `utimes` to `receivedAt`;
    - refuses keys that resolve outside `root`.

  Make T005 pass.
- [X] T009 In `devScripts/assetTransform.ts` (R2):
  - add `readTestRecordingSwitch(env)` (`"true"` → true; `"false"` or unset → false; otherwise throw the message of
    T006);
  - add `"rrwebRecord.js"` to `LIGHTER_SCRIPTS`;
  - in `buildAssets`, read the switch before `rmSync`. When true, after `cpSync` and before `transformFiles`:
    - copy `src/testRecording/client/testRecorder.js`, replacing `__BUILD_VERSION__` with
      `${package.json version}+${new Date().toISOString()}`;
    - copy `node_modules/@rrweb/record/dist/record.umd.cjs` as `rrwebRecord.js`, both into `targetDir`;
    - insert `<script src="/testRecorder.js"></script>` immediately after the opening `<head>` tag of every top-level
      `.html` file in `targetDir`;
    - log `[build] test recording: included`.
  - When false, log nothing new.
  - Add `testRecorderSource` and `rrwebSource` to `BuildOptions` (defaulting to the two real paths), so the fixture test
    can point at them.

  Make T006 pass.
- [X] T010 In `src/testRecording/activation.ts`, write:
  - `isRecordingBuild(manifest: Record<string, string>)`: whether `"/testRecorder.js"` is a key;
  - `testRecordingState(config, manifest)`: `{ active: boolean; reason: "off" | "no-recorder" | "active" }`;
  - `isTester(config, email)`: `config.testRecording.testerKeys.has(emailKeyOf(email))`;
  - `emailDigest(email)`: `sha256(emailKeyOf(email))` hex, first 16 characters (R9).

  Export the manifest reading from `src/routes/assets.ts` (`createAssetServing` already loads it) so the server reads it
  once.

**Checkpoint**: settings, the store and an "on" build exist. Nothing is mounted yet.

---

## Phase 3: User Story 1 - A selected tester's visit is recorded without their noticing (Priority: P1) 🎯 MVP

**Goal**: in an "on" build, a logged-in tester's page records itself (masked, with named moments, paused when hidden or
idle) and the server stores each batch privately. Nobody else is recorded.

**Independent Test**: quickstart steps 3 and 4. Build with the switch on, log in as a listed tester, vote and start a
poll, and find the visit under `.recordings/` with its context line and markers. A non-tester sends nothing.

### Tests for User Story 1 ⚠️ write first, they must fail

- [X] T011 [P] [US1] Write `tests/test-recording-route.test.ts` (supertest, embedded PostgreSQL, folder store in a
  temporary directory, a manifest that lists `/testRecorder.js`, the switch on, one tester and one non-tester account)
  for contract A1 and A2:
  - **`GET /api/me`**:
    - the tester's answer has `testRecording.rrwebUrl` equal to `assetUrl("/rrwebRecord.js")`;
    - the non-tester's answer has no `testRecording`;
    - a guest gets `null`.
  - **`POST /api/test-recordings`**:
    - guest → 401;
    - non-tester → 404 `{"error":"Not found"}`;
    - no header line, a malformed header, a non-JSON event line, or `seq` 0 without a context line first → 400;
    - a body over 2 MB → 413;
    - a valid batch sent as `text/plain;charset=UTF-8` (a page-hide beacon) is stored like one sent as
      `application/x-ndjson`;
    - the 61st batch within a minute → 429.
  - **A valid `seq` 0**:
    - answers 204 and writes `recordings/<tester id>/<visit>/000000.jsonl` holding the event lines only (no header);
    - the context line's `account` is the tester's id and its `emailDigest` is `emailDigest(email)`, even when the page
      sent other values;
    - a valid `seq` 7 writes `000007.jsonl`.
  - **Terms gate**: a tester who has not accepted the Terms still gets 204, because the route is in `ALLOWED_API`.
  - **Store failure**: a store whose `put` rejects still answers 204, and after the minute tick the console shows
    `Could not store 1 batch(es)`.
  - **Logging**: no captured console line contains a body's text or the tester's address.
- [X] T012 [P] [US1] Write `tests/client-test-recorder.test.ts` (jsdom; load `src/testRecording/client/testRecorder.js`
  first, then a page; a stub `rrwebRecord` with `record`, `record.addCustomEvent` and `record.takeFullSnapshot` that
  captures options and lets the test emit events; a stubbed `fetch`; fake timers) for contract C1–C8:
  - **C1**: the recorder adds no `window` property except through the wrappers, writes no `document.cookie`,
    `localStorage` or `sessionStorage`, and calls no `console` method.
  - **C2**: the wrapped `fetch` resolves and rejects exactly as the stub does, and `history.replaceState` still changes
    the address; a 429 answer (or a rejection) to the recorder's own `POST /api/test-recordings` produces no
    `request_failed` and no other moment.
  - **C3**:
    - a `/api/me` answer without `testRecording` adds no `<script>` and makes no `POST`, even after 60 s;
    - with `testRecording.rrwebUrl`, one `<script src=rrwebUrl>` is added and `record` is called once;
    - with no page call to `/api/me` within 3 s of `load`, the recorder calls it once.
  - **C4**:
    - `maskInputFn` masks for `type=email`, for `autocomplete=one-time-code` and for a textarea containing `a@b.co`,
      and returns `"My poll"` unchanged;
    - `maskTextFn("Sent to a@b.co")` contains no `a@b.co`;
    - a Meta event with `href` `/invite?token=x&pid=5#y` is sent as `/invite?pid=5`.
  - **C5**:
    - `vote_accepted` after a 200 to `POST /api/polls/p1/vote`;
    - `vote_refused` with the `error` text after a 409;
    - `request_failed` with route `/api/polls/:id/vote` and the status, and with `"network"` after a rejection;
    - `poll_creation_started` on a click of `#createPollBtn`, no `poll_creation_submitted` after the 201 to
      `POST /api/admin/polls` that follows it, and `poll_creation_submitted` after a 2xx to
      `POST /api/admin/polls/p1/publish`;
    - `poll_creation_abandoned` on `pagehide` without a submit;
    - `message_shown` when text is put into a `[role=alert]` and into a `.m3-snackbar[role=status]`, but not into a
      plain `[role=status]` summary or note, nor into an `[aria-live]` vote count;
    - `script_error` on an `error` event;
    - `page_viewed` at start and on a `replaceState` that changes `tab`.
  - **C6**:
    - one `POST /api/test-recordings` per 5 s with `Content-Type: application/x-ndjson`, header
      `{"visit":<uuid>,"seq":0}`, the context line first (fields of data-model.md) and then the events;
    - `seq` rises by 1 per batch;
    - a send at 256 kB without waiting;
    - a rejected send is not retried.
  - **C7**:
    - hidden → `recording_paused {reason:"hidden"}`, the stop function called, and no send while hidden;
    - visible → `record` called again, then `recording_resumed`;
    - 30 minutes with no interaction → `recording_paused {reason:"idle"}`, and a `keydown` resumes.
  - **C8**: `pagehide` with 150 kB buffered calls `sendBeacon` three times with ≤ 60 kB bodies and consecutive `seq`s,
    each a `Blob` of type `text/plain;charset=UTF-8`.

### Implementation for User Story 1

- [X] T013 [US1] In `src/routes/api.ts` `GET /api/me`, add
  `testRecording: { rrwebUrl: assets.assetUrl("/rrwebRecord.js") }` only when `testRecordingState(...).active` and
  `isTester(config, user.email)` (A1). Pass the state and `assetUrl` in through the router's deps from `src/server.ts`.
- [X] T014 [US1] In `src/testRecording/router.ts`, write `createTestRecordingRouter({ sessions, cache, store, config })`
  for `POST /api/test-recordings`:
  - parse the body with `express.text({ type: ["application/x-ndjson", "text/plain"], limit: "2mb" })` (C8 beacons are
    `text/plain`);
  - run the checks in A2's order (`cache.takeToken(\`test-rec:${id}\`, 60, 1000)` for the rate);
  - split the body into lines, validate the header (`visit` UUID, `seq` integer 0–999 999), and parse every event line
    as JSON (the 400 cases);
  - for `seq` 0, set `account` and `emailDigest` on the first line;
  - `store.put(\`recordings/${id}/${visit}/${String(seq).padStart(6, "0")}.jsonl\`, …, new Date())`, then answer 204.
  - On a store failure, add to a counter that a one-minute `setInterval` (`unref`) logs as
    `[test-recording] Could not store N batch(es) in the last minute` and resets.
  - Log nothing else.
- [X] T015 [US1] In `src/legal/termsGate.ts`, add `"POST /api/test-recordings"` to `ALLOWED_API`.
- [X] T016 [US1] In `src/server.ts`:
  - compute `testRecordingState(config, manifest)` once;
  - create the store whether or not the feature is active (research R8): `createSpacesRecordingStore(config.spaces)`
    when `config.spaces` is set; else, outside production, `createFolderRecordingStore(path.resolve(".recordings"))`
    when the switch is on or `.recordings/` exists; else `null`;
  - only when active, mount `createTestRecordingRouter` with `app.use` right after `app.use(shedding.shedOther)`;
  - log exactly one `[test-recording]` start-up line: `Recording available for N tester(s); store: spaces | folder
    .recordings` when active; `Recording off; store: spaces | folder .recordings | none` when the switch is off (the
    store may still be present for retention); the mismatch line of T028 when the switch is on and the build has no
    recorder;
  - add `recordingStore: RecordingStore | null` to `AppContext` for the later tasks (set even when not active, so
    retention and deletion keep working after the switch is turned off).

  Make T011 pass, except its mismatch and deletion cases (US3, US4).
- [X] T017 [US1] In `src/testRecording/client/testRecorder.js`, write the start-up path (C1–C3):
  - save the original `window.fetch` for the recorder's own sends, then wrap `window.fetch` (always pass through;
    observe a clone in a `try` that swallows the recorder's own errors);
  - wrap `history.pushState` and `history.replaceState`;
  - add the `error`, `unhandledrejection` and `popstate` listeners;
  - read `testRecording` from the first `GET /api/me` answer, or call it once 3 s after `load` when the page has not;
  - on a tester answer, append `<script src=rrwebUrl>` and start recording on its `load`;
  - make the visit id with `crypto.randomUUID()`;
  - keep everything inside the IIFE.
- [X] T018 [US1] In `src/testRecording/client/testRecorder.js`, write recording (C4) and the named moments (C5) per
  research R10 and R11:
  - `start()` calls `rrwebRecord.record` with the contract's options and an `emit` that cleans addresses and pushes
    onto the buffer;
  - `maskInputFn`, `maskTextFn` and `cleanAddress(url)` (keep `tab`, `q`, `pid`);
  - `mark(tag, payload)` calls `rrwebRecord.record.addCustomEvent`;
  - the fetch observer maps vote, poll creation (submitted = 2xx to `POST /api/admin/polls/:pid/publish`, never
    `POST /api/admin/polls`) and failed `/api/` requests (ids → `:id`, a 15 s timeout as `"timeout"`);
  - a `MutationObserver` on `document.body` for text in `[role=alert]`, `[role=alertdialog]`,
    `.m3-snackbar[role=status]` and `.profile-snackbar[role=status]` (no other `[role=status]`), with `where` taken
    from the closest card title or `<main>` section heading;
  - a click listener for `#createPollBtn`;
  - `page_viewed` on start and on path or kept-query changes.
- [X] T019 [US1] In `src/testRecording/client/testRecorder.js`, write batching, pausing and leaving (C6–C8) per R12:
  - the context line (data-model.md, with `build: "__BUILD_VERSION__"`, and `colorScheme` read as
    `document.documentElement.dataset.theme === "dark" ? "dark" : "light"`, the `data-theme` attribute
    `colorScheme.js` sets on `<html>`; no `matchMedia` fallback, since the page never follows the device setting);
  - a 5 s flush timer and a 256 kB early flush;
  - `send(lines)` with the original `fetch` saved in T017 (never the wrapper), the header line, `keepalive` under
    60 kB, dropping failures;
  - `pause(reason)` and `resume()` around the rrweb stop function and a fresh `record` call;
  - the idle timer reset by the six interaction events (passive listeners);
  - `visibilitychange`;
  - `pagehide` closing an open poll creation and sending ≤ 60 kB `sendBeacon` parts as `Blob`s typed
    `text/plain;charset=UTF-8`.

  Make T012 pass.
- [X] T020 [US1] Add `POST /api/test-recordings` (A2) and the optional `testRecording` field of `GET /api/me` (A1) to
  `postman/openapi.json`.

**Checkpoint**: quickstart steps 3 and 4 work on a locally built server.

---

## Phase 4: User Story 2 - The developer replays a tester's visit on their own machine (Priority: P2)

**Goal**: `npm run recordings` lists sittings by tester, downloads them and plays them with `rrweb-player` on
`127.0.0.1`, with the named moments listed.

**Independent Test**: quickstart step 5, which depends on US1's recordings or a fixture folder.

### Tests for User Story 2 ⚠️ write first, they must fail

- [X] T021 [P] [US2] Write `tests/recordings-tool.test.ts` for the pure functions of `devScripts/recordings.ts` (R15,
  data-model.md "Sitting"):
  - `testerLabel(digest, addresses)` returns the address whose `emailDigest` matches, else the account id;
  - `groupSittings(visits)`:
    - visits at 10:00 (last batch 10:04), 10:20 and 11:30 form sittings `[10:00, 10:20]` and `[11:30]`;
    - two accounts never share a sitting;
  - `joinVisit(parts)`:
    - orders by sequence, not by listing order;
    - separates the context line from the rrweb events;
    - skips a part that is not valid JSONL with a warning that names the key;
  - `playerPage(sitting)` contains no `<script src="http` (no third-party request) and lists each named moment with its
    time offset.

### Implementation for User Story 2

- [X] T022 [US2] Write `devScripts/recordings.ts`, part 1:
  - the store choice (`createSpacesRecordingStore` from the `ENV_SPACES_*` variables in the shell, else
    `createFolderRecordingStore(".recordings")`);
  - `ENV_TEST_LOGGING_EMAILS` read from the shell for `testerLabel`;
  - `list`, which prints numbered sittings: tester, start time, page loads, duration;
  - the exported pure functions of T021.
- [X] T023 [US2] In `devScripts/recordings.ts`, part 2:
  - `play <n>` and `play --visit <id>` download any missing parts into `.recordings/` (same names), then join them;
  - write `.recordings/player/index.html` with `rrweb-player`'s `dist/rrweb-player.umd.min.cjs` and `dist/style.css`
    copied beside it, the events inline as JSON, the context line shown above the player, and the named-moment list
    whose links call `player.goto(offset)`;
  - a sitting plays its visits one after another: on the player's `finish` event, load the next visit's events;
  - serve the folder with `node:http` on `127.0.0.1` on a free port, print the address, and stop on Ctrl+C.

  Make T021 pass.

**Checkpoint**: quickstart step 5 works.

---

## Phase 5: User Story 3 - The feature cannot reach a build that was not meant to have it (Priority: P3)

**Goal**: an "off" build carries no trace; a mismatched server records nothing and says so; production without Spaces
refuses to start; development serving `src/public` has no feature.

**Independent Test**: quickstart steps 2 and 8, and the tests below.

### Tests for User Story 3 ⚠️ write first, they must fail

- [X] T024 [P] [US3] Extend `tests/build-assets.test.ts`:
  - with `ENV_VERBOSE_TEST_LOGGING` unset and with `"false"`, no file under the output (built and fingerprinted)
    contains `testRecorder`, `rrweb` or `rrwebRecord`;
  - the manifest has no such key;
  - builds of the same fixture with the switch unset and with `"false"` produce identical outputs (same file list,
    same bytes), and no page in either has a `<script>` that is not in the fixture's source page;
  - no file under `src/public` mentions `testRecorder` or `rrweb` (FR-006).
- [X] T025 [P] [US3] Extend `tests/test-recording-route.test.ts` with the mismatches (R5):
  - switch on with a manifest that does not list `/testRecorder.js`: `POST /api/test-recordings` → 404, `GET /api/me`
    has no `testRecording` for a tester, and the start-up lines include
    `[test-recording] ENV_VERBOSE_TEST_LOGGING is true but this build has no recorder; recording is off`;
  - switch off with a recording manifest: 404 and no field;
  - switch off: the start-up lines include exactly one `[test-recording]` line,
    `[test-recording] Recording off; store: folder .recordings` with a folder store present and
    `[test-recording] Recording off; store: none` without one;
  - no route answers `GET` under `/api/test-recordings` or `/recordings/` (FR-024).
- [X] T026 [P] [US3] Extend `tests/config.test.ts`:
  - `NODE_ENV=production` with `ENV_VERBOSE_TEST_LOGGING=true` and no `ENV_SPACES_*` throws a `ConfigError`, whose
    message names `ENV_SPACES_*`;
  - the same outside production loads.

### Implementation for User Story 3

- [X] T027 [US3] In `src/config.ts`, add the production check of T026 to `loadConfig` (R6).
- [X] T028 [US3] In `src/server.ts`, log the mismatch line of T025 when `testRecordingState(...).reason === "no-recorder"`
  and the switch is on; mount nothing. Make T024–T026 pass (T024 should already pass from T009; fix `buildAssets` if
  not).
- [X] T029 [P] [US3] In `infra/app.tf`, add `ENV_VERBOSE_TEST_LOGGING = "false"` to `web_settings` (RUN_AND_BUILD_TIME),
  and add an `env` block `ENV_TEST_LOGGING_EMAILS` (`var.test_logging_emails`, `RUN_TIME`, `SECRET`) beside
  `ENV_ALLOWED_EMAILS`. In `infra/variables.tf`, add `variable "test_logging_emails"` (string, `sensitive = true`,
  `default = ""`). Do not apply: applying is the developer's reviewed step.
- [X] T030 [P] [US3] In `.claude/rules/environment.md`, add rows for `ENV_VERBOSE_TEST_LOGGING` (build and run time,
  default false, read by the build and the server) and `ENV_TEST_LOGGING_EMAILS` (run time, secret, the testers'
  addresses).

**Checkpoint**: quickstart steps 2 and 8 hold.

---

## Phase 6: User Story 4 - Recordings do not outlive their use (Priority: P4)

**Goal**: 90-day removal, removal of a deleted account's recordings at once (with the sweep as a backstop), and the
tool's delete commands.

**Independent Test**: quickstart step 7, and the tests below.

### Tests for User Story 4 ⚠️ write first, they must fail

- [X] T031 [P] [US4] Write `tests/test-recording-retention.test.ts` (folder store, embedded PostgreSQL):
  - `removeOldAndOrphaned(deps, store, now)` removes a part last modified 91 days ago and keeps one from 89 days ago,
    for either store kind;
  - with a store of kind `"spaces"` (the folder store with `kind` overridden), it removes every part of an account id
    not in `user`;
  - with the folder store (kind `"folder"`), a part of an account id not in `user` that is under 90 days old is kept
    (a recording downloaded from production);
  - it returns and logs counts only (`[test-recording] Removed N old and M orphaned recording object(s)`);
  - `removeAccountRecordings(store, id)` removes only that account's prefix;
  - `buildSweepSchedules` includes `recordingRetentionSweep` (daily, `SWEEP_LOCKS.recordingRetention === 14`) only when
    a recording store is given;
  - switch off with a store present (Spaces configured, or `.recordings/` holding parts): the server still creates the
    store and schedules the sweep, though no route is mounted.
- [X] T032 [P] [US4] Extend `tests/account-deletion.test.ts`: with a recording store holding the account's parts and
  another account's, `DELETE /api/me` removes only the first. A store whose `remove` rejects still answers 200 and logs
  the "the retention sweep will" line. With the switch off and the store present, `DELETE /api/me` still removes the
  account's parts.
- [X] T033 [P] [US4] Extend `tests/recordings-tool.test.ts`: `keysToDelete({ tester })` selects the keys of the account
  whose digest matches the address, and `keysToDelete({ all: true })` selects every key under `recordings/`.

### Implementation for User Story 4

- [X] T034 [US4] In `src/testRecording/retention.ts`, write `removeOldAndOrphaned` and `removeAccountRecordings`:
  - account ids come from the second key segment;
  - the orphan rule runs only when `store.kind === "spaces"`; the folder store gets the 90-day rule only;
  - one `select id from "user" where id in (…)` per 500 ids;
  - the 90-day cut-off is `now − 90 days`.

  Make T031's function cases pass.
- [X] T035 [US4] In `src/polls/sweeps.ts`:
  - add `recordingRetention: 14` to `SWEEP_LOCKS`;
  - add `recordingStore: RecordingStore | null` to `SweepServices`;
  - schedule `recordingRetentionSweep` (`DAY_MS`) only when it is set, as `avatarRemovalSweep` is; it is set
    whenever the store exists, whatever the switch says (T016).

  Pass the store from `src/server.ts`.
- [X] T036 [US4] In `src/routes/api.ts` `DELETE /api/me`, after `deleteAccount` succeeds and before the answer, call
  `removeAccountRecordings(recordingStore, session.user.id)` when the store exists, whether or not the feature is
  active. Catch a failure and log
  `[test-recording] Could not remove N recording object(s) of a deleted account; the retention sweep will` (count
  only). Make T032 pass.
- [X] T037 [US4] In `devScripts/recordings.ts`, add `delete --tester <address>` and `delete --all`:
  - list the keys with `keysToDelete`;
  - print the count and ask for the typed word `DELETE` on stdin;
  - remove the keys from the source store and from `.recordings/`.

  Make T033 pass.

**Checkpoint**: quickstart step 7 holds.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: documentation deliverables and whole-suite checks

- [X] T038 [P] Update `README.md`:
  - beta-tester recording: what it records, who it records, that it exists only in a build with
    `ENV_VERBOSE_TEST_LOGGING=true`, the two settings, and `npm run recordings` (list, play, delete);
  - no reference to specs or requirements.
- [X] T039 [P] Update `ARCHITECTURE.md`:
  - the recorder and the build switch;
  - `POST /api/test-recordings` beside the request paths;
  - the `recordings/` prefix with its private ACL in the Spaces section;
  - the retention sweep and its lock number;
  - the dev tool.
- [X] T040 [P] Add the two settings to the settings table in `CLAUDE_COMPLETE.md`, and add this feature's decisions
  section in the style of the earlier features.
- [X] T041 Run `npx tsc --noEmit` and `npm test`; all suites pass, including `cookie-use-list.test.ts` and
  `m3-assets.test.ts` unchanged.
- [ ] T042 Walk through `quickstart.md` steps 2–5, 7 and 8 on a locally built server and record the outcome under
  "Notes" in `quickstart.md`, naming each success criterion checked:
  - SC-001: from `list` to the replay playing in under 5 minutes (step 5);
  - SC-002: the replay shows every vote, poll-creation step and error message of the visit (steps 3 and 5);
  - SC-005: no visible difference on the recorded pages, and no message or prompt about recording (step 3).

  Step 6 needs a beta deploy and is the developer's.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none.
- **Foundational (Phase 2)**: after Setup. It blocks every story.
- **US1 (Phase 3)**: after Foundational.
- **US2 (Phase 4)**: after Foundational. Its tests use fixtures, so it does not wait for US1; its quickstart check needs
  US1's recordings.
- **US3 (Phase 5)**: after Foundational. T028 edits the `src/server.ts` wiring that T016 adds, so it follows T016.
- **US4 (Phase 6)**: after Foundational.
  - T035 and T036 follow T016 (the `recordingStore` in `AppContext`).
  - T037 follows T022 (the tool exists).
- **Polish (Phase 7)**: after the stories wanted.

### Within Each User Story

- Tests first, and they must fail.
- Then server modules, then wiring, then the client.
- In US1, T017 → T018 → T019 are sequential (one file).

### Parallel Opportunities

- T002 and T003.
- T004, T005 and T006.
- T008 in parallel with T009 (different files).
- T011 and T012.
- T021 alongside US1 work.
- T024, T025 and T026.
- T029 and T030.
- T031, T032 and T033.
- T038, T039 and T040.

---

## Parallel Example: User Story 1

```text
Task: "T011 [P] [US1] Write tests/test-recording-route.test.ts …"
Task: "T012 [P] [US1] Write tests/client-test-recorder.test.ts …"
# then the server side (T013–T016) and the client side (T017–T019) can proceed side by side
```

## Parallel Example: User Story 4

```text
Task: "T031 [P] [US4] Write tests/test-recording-retention.test.ts …"
Task: "T032 [P] [US4] Extend tests/account-deletion.test.ts …"
Task: "T033 [P] [US4] Extend tests/recordings-tool.test.ts …"
```

---

## Implementation Strategy

### MVP First (User Story 1 only)

1. Phase 1 and Phase 2.
2. Phase 3: a tester is recorded into `.recordings/` on a locally built server.
3. **Stop and validate** with quickstart steps 3 and 4. The JSONL can already be read by hand.

### Incremental Delivery

1. Add US2 so recordings can be watched.
2. Add US3, needed before any production beta build: no trace when off, and the production safeguards.
3. Add US4, needed before testers are recorded in production: retention and deletion.
4. Polish: documentation and the full suite.

A beta deploy with the feature on waits for US1–US4. Switching it on is the developer's reviewed Terraform change and
`npm run deploy`.

---

## Notes

- [P] tasks touch different files and depend on no unfinished task.
- No existing file under `src/public/` changes in any task (FR-006, FR-014).
- No migration is added (FR-020).
