# Data Model: Beta-Tester Interaction Recording

No database table, row or migration (FR-020). Everything below is a file or object name, or a line in JSONL.

## Store layout

```text
recordings/                                   # Spaces prefix (private ACL), or .recordings/ on a development machine
└── <accountId>/                              # user.id (UUID); never an address
    └── <visitId>/                            # UUID made by the page, one per page load
        ├── 000000.jsonl                      # batch 0: opening context line, then events
        ├── 000001.jsonl
        └── …                                 # sequence padded to 6 digits, so names sort in order
.recordings/player/                           # development only: the generated player page
```

- **Object metadata** (Spaces): `x-amz-meta-received-at` (ISO time the server stored it), `x-amz-meta-account`
  (account id). In the folder store: the file's modification time.
- **Content type**: `application/x-ndjson`; no content encoding.

## Tester

- **Identity**: `user.id`; is a tester when `emailKeyOf(user.email)` is in `config.testRecording.testerKeys`.
- **emailDigest**: first 16 hex characters of `sha256(emailKeyOf(email))`, written by the server (research R9).
- Not stored anywhere on its own. The list lives in `ENV_TEST_LOGGING_EMAILS`.

## Visit

- One page load by a logged-in tester whose `/api/me` carried `testRecording`.
- **Key**: `(accountId, visitId)`.
- **Validation**: `visitId` matches `^[0-9a-f-]{36}$`; `seq` is an integer from 0 to 999 999 and is unique within the
  visit (a repeat overwrites the earlier object).
- **Lifecycle**:

```mermaid
stateDiagram-v2
  [*] --> Waiting: page loads (recorder present)
  Waiting --> NotRecorded: /api/me has no testRecording
  Waiting --> Recording: /api/me has testRecording, rrweb loaded
  Recording --> Paused: page hidden / 30 min no interaction
  Paused --> Recording: shown again / next interaction (fresh full snapshot)
  Recording --> [*]: pagehide (final flush)
  Paused --> [*]: pagehide
  NotRecorded --> [*]
```

## Batch (one object)

- **Request body**: line 1 is the header `{"visit": "<visitId>", "seq": <n>}`. The remaining lines are the events,
  stored in the order received.
- **Stored body**: the event lines only (the header becomes the name).
- **Batch 0**: its first event line must be the context line (below). The server overwrites `account` and `emailDigest`.

## Context line (first line of batch 0)

| Field | Type | Source |
|---|---|---|
| `type` | `"context"` | page |
| `account` | UUID | server |
| `emailDigest` | 16 hex | server |
| `visit` | UUID | page |
| `startedAt` | ISO 8601 | page clock |
| `page` | path plus the kept query (`tab`, `q`, `pid`) | page, cleaned (R10) |
| `userAgent` | string | page |
| `viewport` | `{ width, height }` CSS px | page |
| `pointer` | `"coarse"` \| `"fine"` | `matchMedia("(pointer: coarse)")` |
| `colorScheme` | `"light"` \| `"dark"` | the page's applied scheme: `document.documentElement.dataset.theme === "dark" ? "dark" : "light"` (`colorScheme.js` sets `data-theme="dark"` on `<html>` for dark and removes it for light; the device setting is not read, so no `matchMedia` fallback) |
| `build` | `"<version>+<build time>"` | stamped by the build (R2) |

## Event lines

- **rrweb events**: rrweb's `eventWithTime` objects as emitted, unfiltered, except that addresses are cleaned (R10).
- **Named moments**: rrweb custom events (`type: 5`, `data: { tag, payload }`):

| Tag | Payload |
|---|---|
| `page_viewed` | `{ page }` |
| `vote_accepted` | `{ pid }` |
| `vote_refused` | `{ pid, status, message }` |
| `poll_creation_started` | `{}` |
| `poll_creation_submitted` | `{ status }` |
| `poll_creation_abandoned` | `{ afterMs }` |
| `message_shown` | `{ text, role, where }` (`where`: closest card title or page section) |
| `request_failed` | `{ method, route, status \| "timeout" \| "network" }` (`route` with ids replaced by `:id`) |
| `script_error` | `{ message, source, line, column }` |
| `recording_paused` | `{ reason: "hidden" \| "idle" }` |
| `recording_resumed` | `{ pausedMs }` |

## Sitting (development tool only, never stored)

- A tester's visits sorted by `startedAt`. A new sitting begins when a visit starts 30 minutes or more after the
  previous visit's last batch time (the `received-at` metadata, or the file time).
- Plays its visits one after another (clarification Q3).

## Retention

| Rule | Where |
|---|---|
| Object older than 90 days (by last-modified) → removed | `recordingRetentionSweep`, daily |
| Account id not in `user` → all its objects removed (Spaces store only; the local folder also holds downloads from production) | same sweep |
| Account deleted → `recordings/<id>/` removed at once | `DELETE /api/me` |
| Developer deletes a tester or everything | `npm run recordings -- delete` |

The first three rules apply whenever the store exists (Spaces configured, or `.recordings/` outside production),
whether or not `ENV_VERBOSE_TEST_LOGGING` is on (research R8, R14).
