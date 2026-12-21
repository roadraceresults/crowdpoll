# API Contract: Memorable Log In Codes

Changes to `specs/20261206-110940-LOGIN-VERIFICATION-CODE/contracts/api.md`; anything not named is unchanged.
`postman/openapi.json` follows.

`ADDRESS_LIMITED` text: "Too many wrong codes for this address. Use the link in the email, or try again tomorrow."

## A1. `POST /api/auth/request-login-link`

- `200 {message: "Check your inbox"}` as today when the email carries a code.
- `200 {message: "Check your inbox", notice: <ADDRESS_LIMITED>}` when the address is at its limit: the email has no code
  (E4, E5), no code row exists for the address, and `signin_binding` is set.
- The two answers are the same for addresses with and without an account. The honeypot answer has no `notice`.

## A2. `POST /api/auth/create-account` without a token

As A1.

## A3. `POST /api/auth/verify-code`

New and changed rows, in the order checked (429, 403 and success are unchanged):

| Condition | Status | Body |
|---|---|---|
| no cookie, no row, or row not valid | `400` | `code-expired`, as today |
| address at its limit, or this wrong try reaches it | `400` | `{error: <ADDRESS_LIMITED>, code: "address-limited"}` |
| wrong, and the code's tries are used up | `400` | `{error: "That code is not correct, and it can no longer be used. Send a new Log in email.", code: "code-used-up"}` |
| wrong | `400` | `wrong-code`, as today |

Logs: `[auth] Wrong code (<n> of <limit>)`; `[auth] Code refused: <masked address> is at its limit of wrong codes`.

## A4. `GET /api/auth/verify-code/pending`

`404` also when the code's address is at its limit.
