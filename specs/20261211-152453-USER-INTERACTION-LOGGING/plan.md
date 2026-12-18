# Implementation Plan: Beta-Tester Interaction Recording

**Branch**: `user-tracking` | **Date**: 2026-12-17 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/20261211-152453-USER-INTERACTION-LOGGING/spec.md`

## Summary

A build made with `ENV_VERBOSE_TEST_LOGGING=true` adds a small recorder script, first in every page's `<head>`, and
rrweb's record library. The recorder watches the page's own `GET /api/me`. Only when that answer carries
`testRecording` (a listed tester in `ENV_TEST_LOGGING_EMAILS` on an active server) does it load rrweb and record the page
as a session replay. Masking and a short list of named moments are added from outside the page's scripts. Batches go
every 5 s to `POST /api/test-recordings`, which stores each as a private JSONL object in Spaces
(`recordings/<account>/<visit>/<seq>.jsonl`), or under a git-ignored `.recordings/` folder on a locally built server. No
database table. A daily sweep removes recordings after 90 days and those of deleted accounts. Account deletion also
removes them at once. The recording store, the sweep and the removal on deletion do not depend on the switch: the store
exists whenever Spaces is configured (or, outside production, whenever `.recordings/` exists), so recordings keep ageing
out after the feature is switched off; only the route and the `/api/me` field depend on "active". A dev script lists sittings, downloads them and plays them with `rrweb-player` on `127.0.0.1`.
With the switch off, the build output is what it is today, and a test checks this.

## Technical Context

**Language/Version**: TypeScript on Node ≥ 22 (ESM) for the server, build and dev script; vanilla browser JavaScript
(ES2020 after the build) for the recorder.

**Primary Dependencies**: Express 5, `@aws-sdk/client-s3` (already a dependency), Kysely (user lookup in the sweep);
new exact-version `devDependencies` `@rrweb/record@2.4.0` and `rrweb-player@2.4.0` (research R1).

**Storage**: Spaces objects under `recordings/` with a private ACL in the existing bucket (R8); `.recordings/` folder on a
development machine; no PostgreSQL change.

**Testing**: Vitest + supertest + embedded PostgreSQL; jsdom for the recorder (`client-test-recorder.test.ts`, with a
stub `rrwebRecord`); `build-assets.test.ts` for the build output (R16).

**Target Platform**: DigitalOcean App Platform (`web`), evergreen desktop and mobile browsers.

**Project Type**: Web service with server-rendered static pages.

**Performance Goals**: no change for visitors who are not testers (no rrweb download, no sends); for a tester, one
≤ 256 kB request at most every 5 s while present, and none while hidden or idle for 30 minutes.

**Constraints**:
- No third-party request from a page.
- No cookie or storage key.
- No recorded event in any log.
- Body limit 2 MB per batch; 60 batches per account per minute.
- Beacon tails ≤ 60 kB.

**Scale/Scope**: a handful of testers, each a few visits a day; on the order of 1–5 MB of JSONL per hour of active use.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|---|---|---|
| I. Think Before Coding | ✅ | 21 requirements findings, the spec and 3 clarifications are resolved. Each design choice is recorded with its alternatives (R1–R16). Two values are starting points, to be revisited after real visits: the 5 s / 256 kB batching and the 50 ms pointer sampling (R12, R10). |
| II. Simplicity First | ✅ | No database, no admin page, no viewer on the site. The recording store is one three-method interface with two implementations. Inclusion is decided in one place, the build (R2). Sittings are worked out by the tool, never stored. |
| III. Surgical Changes | ✅ | No existing client script changes (FR-006, FR-014). The server's changes are limited to: one optional field on `GET /api/me`; one line in `DELETE /api/me`; one route entry in the terms gate's list; one sweep schedule; the config fields; and the asset build's switch. |
| IV. Goal-Driven Execution | ✅ | Every FR maps to a test (table below) and a quickstart step. |
| V. Code Quality | ✅ | The server logs one start-up line and failure counts only (FR-029). The recorder logs nothing to the console. A failed send or store is dropped without breaking the visit. |
| VI. Self-Documenting Code | ✅ | New code carries no spec, requirement or task ids. Comments only point to external facts (the 64 kB beacon limit, the rrweb options). |
| Security & privacy | ✅ | Testers only, after login. Masking happens before anything leaves the page (R10), and tokens are stripped from addresses. Recordings are private objects with no public route. The server writes the account and digest itself (R7). The 90-day retention and deletion-with-account rules apply (R14). |
| Performance | ✅ | Non-testers pay one ~3 kB script (after the build) and a pass-through `fetch` wrapper. rrweb loads for testers only (R3). |
| Documentation deliverables | ✅ | `README.md` and `ARCHITECTURE.md` are updated after implementation, in the last phase of `tasks.md`. |

**Post-design re-check (after Phase 1)**: unchanged. Every row still passes, and no Complexity Tracking entry is needed.

### Requirement → test map

| Requirement | Test |
|---|---|
| FR-001, FR-002, FR-006 | `build-assets.test.ts` (off: no trace; on: two files, head tag, page sources untouched) |
| FR-003, FR-005 | `test-recording-route.test.ts` (switch on, no recorder in manifest → 404, log line, no `/api/me` field) |
| FR-007, FR-008, FR-009 | `test-recording-route.test.ts` (tester / non-tester / guest); `client-test-recorder.test.ts` (no load, no send) |
| FR-010, FR-010a, FR-012–FR-015, FR-017 | `client-test-recorder.test.ts` |
| FR-011, FR-018, FR-019 | `test-recording-route.test.ts` (stored key, lines, server-written fields, metadata) |
| FR-020, FR-021 | `test-recording-store.test.ts`; no migration file added |
| FR-022 | `config.test.ts` |
| FR-023, FR-027 | `recordings-tool.test.ts`; quickstart steps 5–7 |
| FR-024 | `test-recording-route.test.ts` (no GET route; `/recordings/...` 404) |
| FR-025, FR-026, FR-028 | `test-recording-retention.test.ts`; `account-deletion.test.ts` |
| FR-029 | route test asserts no body text in captured console output |
| FR-030, FR-031 | `cookie-use-list.test.ts` unchanged and passing; `privacy.html` untouched |

## Project Structure

### Documentation (this feature)

```text
specs/20261211-152453-USER-INTERACTION-LOGGING/
├── plan.md              # This file
├── research.md          # R1–R16
├── data-model.md        # Visit, batch, context line, named moments, sitting, store layout
├── quickstart.md        # Build, record, replay, delete
├── contracts/
│   ├── api.md           # POST /api/test-recordings, GET /api/me field
│   └── recorder.md      # Recorder behaviour (R1–R12 in the page)
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── config.ts                         # testRecording: { enabled, testerKeys }; production-without-Spaces ConfigError
├── server.ts                         # creates the recording store (switch-independent), mounts the router when active
├── routes/api.ts                     # GET /api/me testRecording field; DELETE /api/me removes recordings
├── legal/termsGate.ts                # ALLOWED_API += "POST /api/test-recordings"
├── polls/sweeps.ts                   # SWEEP_LOCKS.recordingRetention = 14; schedule when the store exists
└── testRecording/
    ├── activation.ts                 # active = switch on && manifest lists /testRecorder.js; isTester
    ├── store.ts                      # RecordingStore, Spaces and folder implementations
    ├── router.ts                     # POST /api/test-recordings
    ├── retention.ts                  # 90-day removal; orphan removal (Spaces store only); removeAccount
    └── client/testRecorder.js        # the page recorder (copied by the build only when on)

devScripts/
├── assetTransform.ts                 # readTestRecordingSwitch; copy, version stamp, head tag; LIGHTER_SCRIPTS
└── recordings.ts                     # list / play / delete

infra/app.tf, infra/variables.tf      # ENV_VERBOSE_TEST_LOGGING (RUN_AND_BUILD_TIME), ENV_TEST_LOGGING_EMAILS (RUN_TIME secret)
.gitignore                            # .recordings/, !devScripts/recordings.ts
package.json                          # devDependencies; "recordings" script
postman/openapi.json                  # POST /api/test-recordings; /api/me field
.claude/rules/environment.md          # the two settings

tests/
├── build-assets.test.ts              # extended
├── config.test.ts                    # extended
├── account-deletion.test.ts          # extended
├── test-recording-route.test.ts
├── test-recording-store.test.ts
├── test-recording-retention.test.ts
├── client-test-recorder.test.ts
└── recordings-tool.test.ts
```

**Structure Decision**: the feature is one folder, `src/testRecording/`, so removing it after beta testing means
deleting that folder and the few lines that wire it in (listed above). The recorder sits outside `src/public` so the
existing copy of `src/public` cannot carry it into a build (R2).

## Complexity Tracking

None: no Constitution Check violations.
