# Data Model: Log In With a Verification Code

No migration: the code lives in BetterAuth's existing `verification` table (`id`, `identifier`, `value`, `expiresAt`,
`createdAt`, `updatedAt`).

## Verification code row (new kind)

| Column | Value |
|---|---|
| `identifier` | `login-code:` + `hashToken(binding)` — one row per browser (the `signin_binding` cookie value) |
| `value` | JSON, first key `loginCode` (never `email`, see research R3) |
| `expiresAt` | the same instant as the link row it belongs to (15 minutes after the request) |

`value` fields:

| Field | Type | Meaning |
|---|---|---|
| `loginCode` | string | the address the email went to (stored form) |
| `kind` | `"login"` \| `"create"` | an existing account's log in email, or the create-account email |
| `mac` | hex string | HMAC-SHA256 with the auth secret over `hashToken(binding) + ":" + code` |
| `tries` | integer 0–4 | wrong tries so far |
| `linkId` | string | `identifier` of the link row from the same email: the magic-link row (`hashToken(token)`) or `create-account:` + `hashToken(token)` |
| `stay` | boolean | the request's Stay logged in choice |
| `pid` | string \| null | the shared poll the request came from |
| `tab` | string \| null | its tab |

## Validity rules

A code row is **valid** when all hold:

1. its `expiresAt` is in the future;
2. the row named by `linkId` exists and is unexpired;
3. `tries` < 5.

## State transitions

```mermaid
stateDiagram-v2
  [*] --> Waiting: request sent (row written with the link row)
  Waiting --> Waiting: wrong code, tries + 1 (< 5)
  Waiting --> Gone: 5th wrong code (row deleted)
  Waiting --> CreateStep: correct code, kind create, no Terms (nothing changes)
  CreateStep --> Waiting: reload (pending answers 200)
  Waiting --> Used: correct code, kind login (row deleted, link superseded by mint)
  CreateStep --> Used: correct code + Terms accepted (row and create-account row deleted)
  Waiting --> Dead: link used / newer request / 15 minutes (link row gone)
  Used --> [*]
  Gone --> [*]
  Dead --> [*]
```

## Supersession

`issueLoginLink` and the create-account branch delete, before writing, every code row whose `value` starts
`{"loginCode":<JSON of the address>` (escaped for `LIKE`, as `createAccountLinks.ts` does) and the row for this binding.
A dead row (rule 2 fails) left behind by a used link is removed by the next request for that address or by expiry.
A browser holds one binding, so its newest send wins: a send from a second tab (any address) replaces the binding, and
the first tab's code is refused until that tab sends again.

## Unchanged

- Magic-link rows (`{"email":…}`) and create-account rows (`create-account:` identifiers) keep their shape.
- `signin_binding` cookie: same name, path, lifetime; now also set for the create-account email (research R11).
