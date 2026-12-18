# Research: Beta-Tester Interaction Recording

**Feature**: `specs/20261211-152453-USER-INTERACTION-LOGGING/spec.md` | **Date**: 2026-12-17

Each entry records a design decision, why it was chosen and what else was weighed. The requirements decisions
(IN1, AM1–AM7, UA1–UA6, NC1–NC2, RS1–RS5) and the three clarifications of 2026-12-17 are taken as settled; these entries
decide how to meet them in this codebase.

## R1 — rrweb packages and versions

- **Decision**: `@rrweb/record@2.4.0` for the page (its `dist/record.umd.cjs`, global `rrwebRecord`, which exposes
  `record`, `record.addCustomEvent` and `record.takeFullSnapshot`) and `rrweb-player@2.4.0` for playback
  (`dist/rrweb-player.umd.min.cjs`, global `rrwebPlayer`, and `dist/style.css`). Both exact-version `devDependencies`.
- **Rationale**: 2.4.0 is the current stable release of both (npm `latest`, checked 2026-12-17); the record-only
  package is about 150 kB unminified against the full `rrweb` package, which also carries the replayer the site never
  needs. The build installs `devDependencies` already (`npm ci --include=dev` in `infra/app.tf`), so nothing is
  committed under `src/public/vendor/`.
- **Alternatives**: the full `rrweb` package (twice the size, replayer unused on the site); committing the file under
  `src/public/vendor/` like FingerprintJS (rejected: `src/public` is copied into every build, which FR-002 forbids, and
  a committed copy drifts from the pinned version); `2.0.0-alpha.x` (superseded).

## R2 — Where the recorder lives and how the build includes it

- **Decision**: the client files live outside `src/public`, in `src/testRecording/client/testRecorder.js` (not
  compiled by `tsc`, whose `include` is `src/**/*.ts`). `buildAssets` reads a new switch,
  `readTestRecordingSwitch(env)` (`ENV_VERBOSE_TEST_LOGGING`: `true`, `false` or unset; anything else stops the build,
  like `ENV_OBFUSCATE_ASSETS`). Only when `true`, after copying `src/public`, it:
  1. copies `testRecorder.js` and `node_modules/@rrweb/record/dist/record.umd.cjs` (as `rrwebRecord.js`) to the top
     level of `dist/public`;
  2. replaces the placeholder `__BUILD_VERSION__` in `testRecorder.js` with `<package version>+<build time ISO>`;
  3. adds `<script src="/testRecorder.js"></script>` as the first child of `<head>` in every built `.html` page.

  `rrwebRecord.js` joins `LIGHTER_SCRIPTS` (minified, not obfuscated); `testRecorder.js` is transformed like every other
  client script. Both are fingerprinted, so the manifest lists them.
- **Rationale**: one place decides inclusion; with the switch off the output is byte-for-byte what it is today, which
  makes FR-002's test a plain search of `dist/public` for `testRecorder`, `rrweb` and `rrwebRecord`. Obfuscating
  150 kB of a third-party library would only add size; it is not CrowdPoll's code.
- **Alternatives**: a placeholder comment in each page that the build fills or removes (rejected: the pages would
  carry a recording reference in source, FR-006); a separate build entry (rejected: two builds to keep in step).

## R3 — How the recorder runs before the page's own scripts, and loads rrweb only for a tester

- **Decision**: `testRecorder.js` is a small synchronous script, first in `<head>`, so it runs before any page script.
  It wraps `window.fetch` and `history.pushState`/`replaceState` (observing only, always passing calls through) and
  installs `error` and `unhandledrejection` listeners. When the page's own `GET /api/me` answer arrives (read from a
  clone), it looks for `testRecording`; only if present does it load rrweb from `testRecording.rrwebUrl` with a
  dynamically added `<script>` and start recording. If the page has not called `/api/me` within 3 seconds of `load`,
  the recorder calls it once itself. A visitor who is not a tester never downloads rrweb and the wrappers stay
  pass-through.
- **Rationale**: the recorder cannot be told the fingerprinted URL of `rrwebRecord.js` by the page (page routes only
  rewrite `src`/`href` attributes), but the server knows it (`assetUrl("/rrwebRecord.js")`), so returning it with the
  tester's own `/api/me` answer keeps the 76 kB (gzip ≈ 25 kB) download to testers only (SC-005 for everyone else).
  Reading the page's own `/api/me` avoids a second call per page load against the page-load bucket.
- **Alternatives**: a second `<script src="/rrwebRecord.js" defer>` tag (every visitor downloads rrweb); the recorder
  always calling `/api/me` itself (doubles `pageLoads` use); a `<template>` holding the rewritten URL (works, but obscure).

## R4 — Start signal on `GET /api/me`

- **Decision**: `GET /api/me` adds `testRecording: { rrwebUrl }` only when the feature is active (switch on and the
  build has the recorder, R5) and the caller's `emailKeyOf(email)` is in the tester set. No other visitor's answer
  changes. The opening context line is built in the browser; the account id and email digest come from the server's
  batch handling (R7), not from this answer.
- **Rationale**: FR-008; one optional field on an existing call, no new route for the start decision.

## R5 — Mismatches between build and server

- **Decision**: the server treats the feature as active only when `ENV_VERBOSE_TEST_LOGGING=true` **and** the asset
  manifest lists `/testRecorder.js`. Switch on over a build without it: one line,
  `[test-recording] ENV_VERBOSE_TEST_LOGGING is true but this build has no recorder; recording is off`, no route, no
  `/api/me` field. Switch off over a build with it: the recorder never receives the field, so nothing is sent; the
  route is not mounted and `/api/test-recordings` answers the existing `/api` 404. Development (`npm run dev`) serves
  `src/public` with no manifest, so the feature is absent (FR-005) and the same line is logged when the switch is on.
- Every start-up logs exactly one `[test-recording]` line (FR-029): `Recording available for N tester(s); store: …` when
  active, the mismatch line above, or `Recording off; store: spaces | folder .recordings | none` when the switch is off
  (the store can still be present for retention, R8).
- **Rationale**: FR-001–FR-003, FR-005 with no new file in the build; the manifest is already read at start-up.

## R6 — Configuration

- **Decision**: `loadConfig` gains `testRecording: { enabled: boolean; testerKeys: Set<string> }`.
  - `ENV_VERBOSE_TEST_LOGGING`: `true` / `false` / unset (default `false`); anything else is a `ConfigError`.
  - `ENV_TEST_LOGGING_EMAILS`: comma-separated addresses, each validated like `ENV_ALLOWED_EMAILS` and stored as
    `emailKeyOf`; an empty list with the switch on is allowed and logged as `0 testers`.
  - With the switch on, `NODE_ENV=production` and no `ENV_SPACES_*`: `ConfigError` (FR-022). With the switch on and
    no Spaces outside production: the folder store (R8).
  - `infra/app.tf`: `ENV_VERBOSE_TEST_LOGGING` joins `web_settings` (RUN_AND_BUILD_TIME, value `"false"`);
    `ENV_TEST_LOGGING_EMAILS` is a RUN_TIME secret from a new variable `test_logging_emails` (default `""`) in the
    git-ignored `infra/secrets.auto.tfvars`. Applying it is the developer's step.
- **Rationale**: the project rule that every setting is validated once by `loadConfig`; the tester addresses are
  personal data and are kept with `ENV_ADMINS` and `ENV_ALLOWED_EMAILS`.

## R7 — The receiving route

- **Decision**: `POST /api/test-recordings`, mounted (only when active) after `shedding.shedOther`, with its own
  `express.text({ type: ["application/x-ndjson", "text/plain"], limit: "2mb" })` (`text/plain` for page-hide
  beacons, R12); the global `express.json()` ignores both types. It is
  added to the terms gate's `ALLOWED_API`, so a tester's first acceptance of the Terms is recorded.
  - Body: NDJSON; line 1 is the batch header `{"visit":"<uuid>","seq":<int>}`, the rest are events (contract in
    `contracts/api.md`).
  - Checks in order: session (401), tester (404, as if absent), header shape (400), size (413 by the parser), rate
    (`cache.takeToken("test-rec:<accountId>", 60, 1000)`, 429).
  - Stores the event lines as `recordings/<accountId>/<visit>/<seq padded to 6>.jsonl` with the server's receive time
    and the account in the object's metadata (`x-amz-meta-received-at`, `x-amz-meta-account`); the folder store writes
    the time as the file's modification time. Batch 0's first event line is the opening context line; the server
    replaces its `account` and `emailDigest` fields with its own values, so the browser cannot name another account.
  - Answers `204`. A store failure answers `204` too (the tester sees nothing) and adds to a counter logged once a
    minute: `[test-recording] Could not store N batch(es) in the last minute`.
- **Rationale**: FR-009, FR-017, FR-018, FR-029; the body never reaches a log.

## R8 — The recording store

- **Decision**: `src/testRecording/store.ts` defines `RecordingStore` with `put(key, body, receivedAt)`,
  `list(prefix) → {key, lastModified}[]`, `remove(keys)` and `kind: "spaces" | "folder"` (R14 reads it); two
  implementations:
  - `createSpacesRecordingStore(spaces)`: the existing bucket, `ACL: "private"`, under the `recordings/` prefix;
    `ListObjectsV2` and `DeleteObjects` (1 000 keys per call).
  - `createFolderRecordingStore(root)`: `.recordings/` at the repository root (git-ignored); `create` throws when
    `NODE_ENV=production`.
  - Created at start-up independently of the switch: the Spaces store whenever `config.spaces` is set; otherwise,
    outside production, the folder store when the switch is on or `.recordings/` already exists; otherwise none. Only
    the route and the `/api/me` field follow "active" (R5); the sweep and the removal on deletion follow the store
    (R14). Cost with the feature off: one `ListObjectsV2` pass over `recordings/` a day.
- **Rationale**: the bucket is already `acl = "private"` (`infra/spaces.tf`) and every published object sets
  `public-read` explicitly; the CDN serves only public objects, so a private object is not reachable through
  `ENV_SPACES_CDN_URL` (FR-019). A bucket of its own would add Terraform resources and keys for no gain. `publish-assets`
  writes only under `assets/` and deletes nothing, so it cannot touch `recordings/`.
- **Alternatives**: a second bucket (more infrastructure); the existing `ObjectStore` (it has no list and writes
  `public-read`).

## R9 — Email digest and naming

- **Decision**: `emailDigest = sha256(emailKeyOf(email)).hex.slice(0, 16)`, written into the opening line by the server.
  The tool computes the same for each address in its local `ENV_TEST_LOGGING_EMAILS`. Object names carry only the
  account id (UUID), the visit id (UUID from `crypto.randomUUID()` in the page) and the sequence.
- **Rationale**: clarification Q1; `emailKeyOf` makes `a.b+x@gmail.com` and `ab@gmail.com` match, as they do for
  login. An unkeyed hash of a known address is guessable, which is acceptable here: the objects are private and the
  digest only spares names and files a plain address.

## R10 — What the recorder records, and masking

- **Decision**: `rrwebRecord.record({ emit, maskInputOptions, maskInputFn, maskTextSelector: "*", maskTextFn,
  recordCanvas: false, collectFonts: false, inlineImages: false, sampling: { mousemove: 50 } })`.
  - `maskInputOptions` covers every text-like type, so `maskInputFn(text, element)` sees each input; it returns `*`s
    for `type=email`, `autocomplete=one-time-code` (the login code, `codeEntry.js`) and any value containing an email
    address (invitation lists); other values pass unchanged (AM2). Passwords are masked by rrweb itself.
  - `maskTextFn` replaces each email address in displayed text with `•••@•••` and leaves the rest (UA6).
  - `emit` rewrites every recorded address (Meta events' `href`, the opening line, `page_viewed`) to path plus the query
    parameters `tab`, `q` and `pid`; every other parameter and the fragment are dropped (login, invitation and
    sign-in confirmation tokens).
  - `mousemove` sampled every 50 ms keeps pointer movement (UA6) at a modest size.
- **Rationale**: the masking lives in the recorder only (UA6: no recording classes in markup). A regex over text is
  safer than a list of elements showing addresses, which would go stale.

## R11 — Named moments (rrweb custom events)

- **Decision**: `record.addCustomEvent(tag, payload)` with these tags, all detected from outside (FR-014):

  | Tag | Detected from |
  |---|---|
  | `page_viewed` | recording start, and each `pushState`/`replaceState`/`popstate` that changes the path or kept query |
  | `vote_accepted` / `vote_refused` | the answer to `POST /api/polls/:pid/vote` (2xx / 4xx with the answer's `error` text) |
  | `poll_creation_started` | a click on `#createPollBtn` (the admin and manage pages' "Create new poll", `adminList.js`/`manageList.js`) |
  | `poll_creation_submitted` | a 2xx answer to `POST /api/admin/polls/:pid/publish` (`pollsApi.ts`). Not `POST /api/admin/polls`: that request is sent the moment "Create new poll" is clicked and only creates the draft |
  | `poll_creation_abandoned` | `pagehide` while started and not submitted (a later `poll_creation_started` without a submit between also closes the earlier one as abandoned) |
  | `message_shown` | text put into an element matching `[role=alert]`, `[role=alertdialog]`, `.m3-snackbar[role=status]` or `.profile-snackbar[role=status]` (field errors, refusals, dialogs and the snackbars): the wording, the role and the closest card or page section. Other `role=status` elements are not watched: they are summaries, notes and search notices, not messages (`adminCard.js`/`manageCard.js` summary and note, `#adminSearchNotice`). `aria-live` alone is not used: the vote counts carry it |
  | `request_failed` | any `/api/` fetch ending 4xx/5xx, rejected (no network) or aborted after 15 s: method, route with ids replaced by `:id`, status. Never `/api/test-recordings`: the recorder sends its batches with the original `fetch`, saved before wrapping, so its own sends are not observed, and a failed send leaves no trace (FR-017) |
  | `script_error` | `error` and `unhandledrejection`: message, file, line, column |
  | `recording_paused` / `recording_resumed` | R12 |

  A vote refusal is both `vote_refused` and `request_failed`; both are kept (they answer different questions).
- **Rationale**: AM4, AM7, FR-012, FR-013. Bodies of requests are never read, except the `error` field of a refused vote
  and the `testRecording` field of `/api/me`.

## R12 — Batching, pausing and page hide

- **Decision**:
  - Events are buffered and sent every 5 s, or sooner when the buffer passes 256 kB, with `fetch` (`keepalive` when the
    body is under 60 kB). A failed send is dropped (FR-017).
  - On `visibilitychange` → hidden: flush, add `recording_paused` (reason `hidden`), stop rrweb. On visible: start
    rrweb again (a fresh full snapshot) and add `recording_resumed`.
  - Idle: interactions are `pointerdown`, `keydown`, `wheel`, `touchstart`, `scroll` and `pointermove`; 30 minutes
    without any pauses as above (reason `idle`); the next one resumes.
  - On `pagehide`: flush with `navigator.sendBeacon` (60 kB cap per call; a larger tail is split into ≤ 60 kB calls
    and whatever the browser refuses is dropped). Each part is a `Blob` typed `text/plain;charset=UTF-8`, a
    CORS-safelisted type every browser's `sendBeacon` accepts; `application/x-ndjson` beacons have been refused or
    thrown on by some browsers. The body is the same NDJSON.
  - Logout: the page reloads after `POST /api/auth/logout`, so the next page's `/api/me` decides afresh.
- **Rationale**: clarification Q2, FR-010a. Browsers cap `keepalive`/beacon bodies at 64 kB in flight, so flushing
  every 5 s keeps the tail small. 5 s and 256 kB are starting values (spec Assumptions) to be revisited after real visits.

## R13 — Opening context line

- **Decision**: the first event of batch 0 is
  `{"type":"context","account":"…","emailDigest":"…","visit":"…","startedAt":"ISO","page":"/path?tab=…",
  "userAgent":"…","viewport":{"width":…,"height":…},"pointer":"coarse|fine","colorScheme":"light|dark",
  "build":"0.2.0+2026-12-17T…"}`; `account` and `emailDigest` are written by the server (R7). It is not an rrweb event;
  the tool strips it before handing the events to the player and shows it beside the replay.
- **Rationale**: RS2, FR-011, clarification Q1.

## R14 — Retention and account deletion

- **Decision**:
  - A new sweep, `recordingRetentionSweep`, daily, advisory lock `SWEEP_LOCKS.recordingRetention = 14`, scheduled only
    when the store exists, whatever the switch says (R8): lists `recordings/`, deletes objects whose `lastModified` is over 90 days old, and deletes
    every object of an account id no longer in the `user` table (catches a failed deletion below). Logs counts only.
  - `DELETE /api/me`: after `deleteAccount` succeeds, `recordingStore?.removeAccount(userId)` (list + delete under
    `recordings/<id>/`); a failure is logged as a count and left to the sweep.
  - Folder store: the same sweep code runs over `.recordings/`, with the 90-day rule only. The orphan rule applies to the
    Spaces store alone: the folder store also holds recordings the tool downloaded from production, whose account ids
    are not in the local database, so the orphan rule would delete them at the next local start. A local test account
    deleted through Settings still has its recordings removed at once; one deleted in SQL keeps them until they are 90
    days old.
  - Neither the sweep nor the removal on deletion depends on "active" (R5): with `ENV_VERBOSE_TEST_LOGGING` back at
    `false`, recordings already stored keep ageing out and a deleted account's recordings are still removed.
- **Rationale**: FR-025, FR-026, FR-028, SC-006 and requirements decision UA4 ("the sweep continues to age the
  recordings out"); no database table (RS5); retention by object age, as the requirements say.
  `retentionSweep` itself is left as it is (its dependencies are database-only).

## R15 — The development tool

- **Decision**: `devScripts/recordings.ts`, `npm run recordings -- <command>`:
  - `list` — sittings by tester (full address via digest match, else account id), start time, page count, duration;
  - `play <n>` / `play --visit <id>` — downloads into `.recordings/` what is missing, joins each visit's parts by
    sequence, writes `.recordings/player/index.html` with `rrweb-player` (JS and CSS copied from `node_modules`) and
    the events inline, serves it on `127.0.0.1` on a free port and prints the address; the named moments are listed
    beside the player with links that seek to them; a sitting plays its visits one after another;
  - `delete --tester <email>` / `delete --all` — with a typed confirmation.
  - Source: production Spaces when `ENV_SPACES_*` are set in the developer's shell, else `.recordings/` only.
  - Sitting: visits of one account with less than 30 minutes between one visit's last batch time and the next visit's
    start (clarification Q3).
  - `.gitignore` gains `!devScripts/recordings.ts` and `.recordings/`.
- **Rationale**: UA5, FR-023, FR-027; the deployed site gains nothing (FR-024).

## R16 — Tests

- **Decision**:
  - `tests/build-assets.test.ts`: switch off → no file or text matching `testRecorder|rrweb` in the output; switch on →
    both files fingerprinted, every page's first `<head>` child is the recorder, `rrwebRecord.js` not obfuscated;
    invalid value → error.
  - `tests/config.test.ts`: the two settings, the production-without-Spaces `ConfigError`.
  - `tests/test-recording-route.test.ts` (supertest): 404 when inactive, 401/404/400/413/429, 204 and the stored key and
    lines, server-written `account`/`emailDigest`, terms gate allowance, `/api/me` field only for testers.
  - `tests/test-recording-store.test.ts`: folder store put/list/remove, refused in production.
  - `tests/test-recording-retention.test.ts`: age and orphan removal; account deletion removes the prefix.
  - `tests/client-test-recorder.test.ts` (jsdom, with a stub `rrwebRecord`): no rrweb load and no sends for a
    non-tester; masking functions; address cleaning; markers from stubbed fetch answers; pause on hidden and after
    30 minutes (fake timers); batch splitting at page hide.
  - `tests/recordings-tool.test.ts`: digest matching, sitting grouping, part joining order.
  - `tests/cookie-use-list.test.ts` already fails on a new storage key; the recorder uses none.
- **Rationale**: Constitution IV; every FR maps to a test (plan.md).
