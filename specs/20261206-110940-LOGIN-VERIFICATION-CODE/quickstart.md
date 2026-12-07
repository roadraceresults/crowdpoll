# Quickstart: Log In With a Verification Code

## Prerequisites

- `origin/voting2` is in `login-code` (research R1): `git merge --ff-only origin/voting2`.
- PostgreSQL for development; `ENV_SIGNIN_METHOD=both` (or `native`); the dev mail transport prints messages to the
  console (or SES sandbox to a verified inbox).

## Automated checks

```
npx tsc --noEmit
npx vitest run tests/login-codes.test.ts tests/login-code.test.ts tests/client-code-entry.test.ts tests/client-login-code.test.ts tests/client-create-account-code.test.ts
npm test
```

All suites pass; the changed suites are listed in research R14.

## Manual scenarios

| # | Steps | Expected |
|---|---|---|
| Q1 | `/login`, an existing account's address, **Send Log in email** | status "Check your inbox for your code."; four boxes under the Email address line; hint hidden; button **Send again** beside the boxes, round-ended (contracts/ui.md C8, TWEAK05) |
| Q2 | open the email | E1 of contracts/email.md: heading "Log in to CrowdPoll.vote", code under it, no button, link line, footer links |
| Q3 | paste the code in lower case as `k7 m9` | boxes fill; logged in, landing on `/?signedIn=1` in the same tab |
| Q4 | repeat Q1, enter a wrong code five times, then the right one | "That code is not correct…" five times; the right one is then refused as "That code has expired. Send a new Log in email." |
| Q5 | repeat Q1, open the email's link instead, then enter the code in the first tab | the link logs in; the code is refused as expired |
| Q6 | repeat Q1, reload `/login` | address filled, boxes and **Send again** back, with no human check; the code still logs in (C13) |
| Q7 | repeat Q1 twice (**Send again**), enter the first email's code | refused as expired; the second email's code works |
| Q8 | a new address on `/login`, enter its code | Create Account step with the masked address and Terms box; ticking and **Create Account** logs in; the account exists with the agreement recorded |
| Q9 | Q8, but reload at the Create Account step and enter the same code | the step shows again; finishing works |
| Q10 | copy the code to another browser's `/login` with the same address typed after its own send | "That code is not correct…", counted as a try against the second browser's own code (the code is bound to the first browser) |
| Q11 | `/create-account`, new address, Terms, **Create Account**, enter the code | logged in |
| Q12 | `ENV_SIGNIN_METHOD=oauth` | no email form, no code; `POST /api/auth/verify-code` answers 404 |
| Q13 | server log during Q1–Q11 | addresses masked; no code anywhere |
| Q14 | a phone: Gmail app, copy the code, switch back to the browser | the same tab finishes the login (SC-001) |
| Q15 | Q11, but reload `/create-account` before entering the code | address, boxes and **Send again** back, with no human check; the code logs in (C16) |
| Q16 | a new address on `/login`, **Send Log in email**, then open `/create-account` in the same browser and enter the code | the boxes come back; the code opens the Create Account step; ticking and **Create Account** logs in (C15) |
