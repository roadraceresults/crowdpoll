# Research: Log In With a Verification Code

Each decision answers a question the spec leaves to planning. Sources are linked where an outside fact is used.

## R1. Baseline branch

- **Decision**: the first task brings `origin/voting2` (`a970217`) into `login-code` (a fast-forward: `login-code` at
  `53f127f` is its ancestor). Every file path and string in this plan is as on `voting2`.
- **Rationale**: the card wording the spec changes ("we will send you a Log in link", "Email a Log in link", the
  "New to CrowdPoll.vote?" hint), the field error under the Email address line (TWEAK221) and the email's white header
  (TWEAK191, `email-brand.png`) exist only there.
- **Alternatives**: plan against `53f127f` and merge later — rejected, it conflicts in `loginCard.js`, `templates.ts`
  and `api.ts`.

## R2. Own code rows, not BetterAuth's email-OTP plugin

- **Decision**: a new module `src/auth/loginCodes.ts` stores one code per request in the existing `verification` table;
  the plugin is not used.
- **Rationale**: the plugin issues its own secret with its own lifetime and its own sign-in route, beside the magic
  link; the spec needs one code and one link from one request, sharing a fate (FR-013), completing the login through the
  same path as the link (FR-015). The plugin's defaults (6 digits, 5 min, 3 tries —
  [better-auth.com — Email OTP](https://better-auth.com/docs/plugins/email-otp)) are not the spec's either.
- **Alternatives**: the plugin with a hook that kills the link — two secrets to keep in step, and its sign-in route
  would bypass `completeSignIn` (stay, PID, binding cookie clearing).

## R3. The row and its key

- **Decision**: identifier `login-code:<hashToken(binding)>` (one row per browser); value JSON
  `{"loginCode": <email>, "kind": "login"|"create", "mac": <hex>, "tries": n, "linkId": <identifier of the link's row>, "stay": bool, "pid": string|null, "tab": string|null}`;
  `expiresAt` = the link's (15 minutes).
- **Rationale**: the browser presents its `signin_binding` cookie (FR-014), so the row is found by the binding, never by
  the code (six digits collide across people). The value must not start with `{"email":`, or `supersedeLoginLinks`
  (a `LIKE` on that prefix) would delete it by accident — the trap `createAccountLinks.ts` already documents.
- **Alternatives**: a new table — rejected (Simplicity First; `verification` already holds both link kinds and is swept
  by expiry).

## R4. Code and link share a fate through `linkId`

- **Decision**: a code is valid only while the row named by its `linkId` still exists and is unexpired. The link's row
  is the magic-link row (`hashToken(token)`) for `kind: "login"`, and `create-account:<hashToken(token)>` for
  `kind: "create"`.
- **Rationale**: when the link is used, BetterAuth (or `useCreateAccountToken`) deletes that row, so the code dies with
  no extra code in the link paths (FR-013, link → code). A new request supersedes the old link rows, so the old code dies
  too (FR-012). When the code is used, the login goes through `mintLoginToken`, which calls `supersedeLoginLinks`, so the
  link dies (FR-013, code → link); the create path uses the create-account row up explicitly.
- **Alternatives**: delete code rows from every link path — four call sites to keep in step.

## R5. Where the code is generated

- **Decision**: `issueLoginLink` generates the code (since TWEAK02, four `crypto.randomInt` draws from `CODE_ALPHABET`, a–z
  and 2–9 without `0`, `o`, `1`, `l` and `i`; first six digits from `crypto.randomInt(0, 1_000_000)`) and
  passes it in the magic-link `metadata` with the binding hash; `sendMagicLink` (in `auth.ts`) stores the code row with
  `linkId = hashToken(token)` and calls `mailer.sendLoginLink(email, url, code)`. For an address with no account,
  `request-login-link` issues the create-account token, stores the code row with
  `linkId = "create-account:" + hashToken(token)`, sets the binding cookie and calls
  `mailer.sendCreateAccountInvitation(email, url, code)`.
- **Rationale**: `sendMagicLink` is the only place the raw magic-link token is known; metadata already carries `bind`,
  `stay`, `pid` and `tab` there. The minted-token path (`metadata.mint`) stores no code.
- **Alternatives**: mint the token and send the email from `api.ts` — moves email sending out of the plugin, a larger
  change.

## R6. The code is never stored readable

- **Decision**: `mac = HMAC-SHA256(ENV_BETTER_AUTH_SECRET, bindingHash + ":" + code)`, compared with
  `timingSafeEqual`.
- **Rationale**: a plain hash of six digits is reversed by trying a million values; the keyed MAC is not without the
  secret (FR-009). The binding in the input stops one MAC matching another request's.
- **Alternatives**: bcrypt/scrypt — slow on every check for no gain over a keyed MAC.

## R7. Tries and the per-client limit

- **Decision**: a wrong code increments `tries` inside a transaction (`SELECT … FOR UPDATE`); the fifth wrong try deletes
  the row (FR-011). Correct checks never count. Separately, `RATE_LIMITED.verifyCode = "/verify-code"` joins the
  BetterAuth limiter's custom rules with the email window and a fixed `VERIFY_CODE_CHECKS_PER_WINDOW = 10` (FR-016),
  consumed on every check, answered with the existing `respondRateLimited` 429.
- **Rationale**: the row lock stops two parallel wrong guesses both seeing `tries = 4`. The per-client limit caps one
  client across many requests. A constant, not a setting: nothing asks for it to vary.
- **Alternatives**: count tries in the cache — not transactional with the row.

## R8. The check endpoint

- **Decision**: `POST /api/auth/verify-code` (`nativeOnly`, same-origin check like `confirm-signin`, no human check —
  sending already passed one, and the code is bound to the browser). Body `{code, acceptedTerms?, termsVersion?}`; the
  request's own `stay`, `pid`, `tab` come from the row (FR-015). Outcomes in
  [contracts/api.md](contracts/api.md). On success for `kind: "login"`: `isAllowed`, delete the code row,
  `mintLoginToken(email)`, `completeSignIn(...)` → `{redirect}`.
- **Rationale**: everything after the code check is the link's own path, so the single-session rule, activation,
  invitation adoption, cookie shaping and binding-cookie clearing are reused unchanged.

## R9. A code for an address with no account

- **Decision**: a correct code with `kind: "create"` and no accepted Terms answers `200 {step: "create-account", email:
  <masked>, termsVersion}` and uses nothing up (FR-027a). With `acceptedTerms` and the current `termsVersion`, the shared
  part of `createAccountFromLink` — extracted as `finishCreateAccount(req, res, link)` — runs: rate limit, `isAllowed`,
  create the user if the email key has no account, `recordAgreement`, use up the create-account row, delete the code row,
  mint, `completeSignIn`. An address that gained an account meanwhile is logged in, as the link does today.
- **Rationale**: one account-creation path for the link and the code; the code is sent again with the agreement, so
  only a still-valid code creates an account.

## R10. Restoring the card after a reload

- **Decision**: `GET /api/auth/verify-code/pending` (`nativeOnly`, `Cache-Control: no-store`) reads the binding cookie
  and answers `200 {email}` while a valid code row exists for it, else `404`. The Log in card and the Create Account
  page call it on load, before `HumanCheck.gate`; on `200` they fill the address and show the code entry with **Send
  again** without the human check (FR-025a); a send from there that is refused for want of a pass goes through the
  existing `refused` → `gated()` path. On a restored code either page may receive `{step: "create-account"}`.
- **Rationale**: the cookie (`Path=/api/auth`, httpOnly) is already there for 15 minutes; no storage key is added
  (FR-031). The full address is returned only to the browser that typed it.
- **Alternatives**: `sessionStorage` — a new storage key and Privacy Policy row. Gate first, then restore — a
  returning phone would face the human check again (analysis U1).

## R11. Binding cookie for every send

- **Decision**: the create-account branch of `request-login-link` now sets `signin_binding` too; the honeypot branch
  still sets none.
- **Rationale**: the code needs it (FR-014), and a response that set the cookie only for registered addresses would
  reveal registration (FR-025). `tests/signin-binding.test.ts` "sets no binding cookie for the create-account
  invitation" is inverted.

## R12. The code field

- **Decision**: one `<input>` (`inputmode="numeric"`, `autocomplete="one-time-code"`, `maxlength="6"`,
  `pattern="[0-9]*"`, `aria-describedby` the help text) laid over six presentational boxes that mirror its digits; a new
  script `codeEntry.js` (`window.CodeEntry.create`, and `CodeEntry.createStep` for the Create Account step) shared by
  both cards, with a new M3 layer `code-entry-m3.css` after
  `human-check-m3.css` in `LAYER_ORDER`.
- **Rationale**: one field gets paste, autofill and screen readers right with no per-box focus juggling
  ([web.dev — SMS OTP form](https://web.dev/articles/sms-otp-form)); Safari's Mail-code autofill reads the same attribute
  ([Apple Developer Forums](https://developer.apple.com/forums/thread/810439)), though it is not relied on.
- **Alternatives**: six inputs — paste and autofill land in the first box only without extra code.

## R13. Emails

- **Decision**: `layout()` gains `code?: string` (rendered directly under the heading: 32 px, bold, letter-spaced,
  monospace fallback stack, `user-select: all`, then the copy line), and `link?: {label, url}` (one normal-size line,
  `<a href>`); the policy links show when there is an `action` **or** a `link`. `loginLinkMessage(url, code, origin?)`
  and `createAccountMessage(url, code, origin?)` use `code` + `link`, no `action`. Plain text: the code on the line
  after the heading.
- **Rationale**: the button goes (FR-003) but the footer links must stay (FR-008); other emails keep `action`.

## R14. Tests

- **New**: `tests/login-codes.test.ts` (the code module: generate, store, find, MAC, tries, supersede),
  `tests/login-code.test.ts` (server: issue, check, wrong tries, expiry, supersede, both fates, binding,
  rate limit, allowlist, create step, pending), `tests/client-code-entry.test.ts` (field behaviour),
  `tests/client-login-code.test.ts` (card states, restore, create step), `tests/client-create-account-code.test.ts`
  (Create Account page: code entry, restore, create step).
- **Changed**: `email-layout.test.ts`, `mailer.test.ts` and its fixture, `signin-binding.test.ts` (R11),
  `client-login-card.test.ts`, `client-not-launched.test.ts`, `create-account-link.test.ts`, `m3-assets.test.ts`,
  `openapi-contract.test.ts`, `legal-pages.test.ts` (privacy row), `pages.test.ts` if it pins card text.
