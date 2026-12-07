# API Contract: Verification Code

Every route below is native-only (`404` when `ENV_SIGNIN_METHOD=oauth`), on the terms gate's pre-acceptance list
(`src/legal/termsGate.ts`) and described in `postman/openapi.json`.

## A1. `POST /api/auth/request-login-link` (changed)

- Unchanged request and response bodies (`200 {message: "Check your inbox"}`).
- Both branches (account / no account) now write a code row and set `signin_binding`; the honeypot branch writes and
  sets nothing.
- The email carries the code (contracts/email.md).

## A2. `POST /api/auth/create-account` without a token (changed)

- Unchanged bodies; its `issueLoginLink` now writes a code row with `kind: "login"` (the pending account exists).

## A3. `POST /api/auth/verify-code` (new)

Requires `Origin` equal to the request origin (else `403 {error: "Forbidden"}`), and the `signin_binding` cookie.

Request body:

| Field | Type | Notes |
|---|---|---|
| `code` | string | after removing spaces and dashes and lower-casing, four of a–z and 2–9 without `0`, `o`, `1`, `l` and `i`; anything else is a wrong code (TWEAK02) |
| `acceptedTerms` | boolean | only for the create step |
| `termsVersion` | string | only with `acceptedTerms` |

Responses, checked in this order:

| # | Condition | Status | Body |
|---|---|---|---|
| 1 | over the per-client check limit | `429` | `{error, nextAllowedAt}` (existing shape) |
| 2 | no cookie, no row, or row not valid (expired, link gone) | `400` | `{error: "That code has expired. Send a new Log in email.", code: "code-expired"}` |
| 3 | code wrong (tries + 1; the 5th deletes the row) | `400` | `{error: "That code is not correct. Check the email and try again.", code: "wrong-code"}` |
| 4 | address not allowed (allowlist) | `403` | the existing `NOT_LAUNCHED` body |
| 5 | `kind: "create"`, no account for the email key, Terms not given | `200` | `{step: "create-account", email: <masked>, termsVersion}` |
| 6 | `kind: "create"`, `acceptedTerms` true but `termsVersion` stale | `400` | existing `terms-required` body |
| 7 | success (login, or account created and logged in) | `200` | `{redirect}` + `session_token` cookie, `signin_binding` cleared |

Rate limiting of row 1 is consumed before row 2 on every call. Logs: `[auth] Code accepted for <masked>`,
`[auth] Wrong code (<n> of 5)`, `[auth] Code refused (expired or used)`; never the code.

## A4. `GET /api/auth/verify-code/pending` (new)

- `Cache-Control: no-store`.
- `200 {email}` (the full address, to the browser holding the cookie) while a valid row exists for the cookie;
  `404 {error: "No code is waiting."}` otherwise. Writes nothing, consumes no limit.

## A5. Unchanged

`GET /api/auth/verify`, `POST /api/auth/confirm-signin`, `GET /api/auth/link-info`, the create-account token routes:
same behaviour; using a link kills its code through `linkId` (data-model.md).
