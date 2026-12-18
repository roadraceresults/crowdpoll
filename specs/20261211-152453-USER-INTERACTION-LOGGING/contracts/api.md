# API Contract: Beta-Tester Interaction Recording

Both items join `postman/openapi.json`. Neither exists unless the feature is active: `ENV_VERBOSE_TEST_LOGGING=true`
**and** the build's asset manifest lists `/testRecorder.js` (research R5).

## A1 — `GET /api/me` (existing): `testRecording` field

Added to the existing answer only when the feature is active and the caller is a tester:

```json
{ "…": "existing fields unchanged",
  "testRecording": { "rrwebUrl": "https://<cdn>/assets/<hash>/rrwebRecord.js" } }
```

- `rrwebUrl` is `assetUrl("/rrwebRecord.js")`: the CDN copy when Spaces is configured, `/assets/<hash>/rrwebRecord.js`
  otherwise.
- The field is absent for every other caller: guests (`null` answer), non-testers, an inactive feature. No other field
  changes.

## A2 — `POST /api/test-recordings`

**Mounted**: only when active, after load shedding. Listed in the terms gate's `ALLOWED_API`.

**Request**

- `Content-Type: application/x-ndjson` (by `fetch`) or `text/plain;charset=UTF-8` (page-hide beacons, C8); both are
  accepted and parsed the same way. The body is at most 2 MB (larger → `413`).
- Line 1: `{"visit":"<uuid>","seq":<0–999999>}`.
- Lines 2…: one JSON value per line (rrweb events, named moments). In `seq` 0 the first of these is the context line
  (`data-model.md`).
- Sent with the session cookie, by `fetch` (`keepalive` under 60 kB) or `navigator.sendBeacon` (same origin).

**Checks, in order**

| Condition | Answer |
|---|---|
| no session | `401 {"error":"Not logged in"}` |
| caller not a tester | `404 {"error":"Not found"}` (as if the route did not exist) |
| body over 2 MB | `413` |
| header line missing or malformed; no event lines; an event line not JSON; `seq` 0 without a context line first | `400 {"error":"Bad batch"}` |
| more than 60 batches in the last minute for this account (`takeToken`) | `429` |
| otherwise | stored, `204` |

**Effect**

- Writes the event lines to `recordings/<accountId>/<visit>/<seq:6>.jsonl` (private).
- For `seq` 0, the context line's `account` and `emailDigest` are set by the server.
- A store failure still answers `204`. It is counted and logged once a minute as
  `[test-recording] Could not store N batch(es) in the last minute`.
- The server writes nothing else about the request to its log: no body, no address, no route line.

## A3 — `DELETE /api/me` (existing)

After the account is deleted, its recordings are removed (`recordings/<accountId>/`). The answer is unchanged. A failure
is logged as `[test-recording] Could not remove N recording object(s) of a deleted account; the retention sweep will`
and left to the daily sweep. This holds whether or not the feature is active: it depends only on the recording store
existing (research R8).

## A4 — What does not exist

- No route reads, lists or serves recordings, on any method.
- The CDN does not serve `recordings/…` (private ACL).
- The site has no player page.
