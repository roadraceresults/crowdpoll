# Implementation Plan: Log In With a Verification Code

**Branch**: `login-code` | **Date**: 2026-12-06 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/20261206-110940-LOGIN-VERIFICATION-CODE/spec.md`; requirements report
`requirements/20261206-110940-login-verification-code/requirements-report.md` (16 findings, all resolved); 2
clarifications (reload restore, when a new-account code is used up).

## Summary

Each log in email and create-account email carries a four-character code (TWEAK02) beside its link, and loses its button. The code is
entered on the Log in card (or the Create Account page) in the tab that asked, through one shared code field, and checked
by a new `POST /api/auth/verify-code`. The code is a new kind of `verification` row keyed by the browser's
`signin_binding` cookie, holding a keyed MAC of the code, a try count and the id of the link row from the same email, so
the code lives exactly as long as its link. A correct code finishes through the link's own path (`mintLoginToken` →
`completeSignIn`), or, for a new address, through a Create Account step that shares `createAccountFromLink`'s account
creation. `GET /api/auth/verify-code/pending` lets a reloaded card return to the code field, before (and without) the human check. Wording changes on the
card, the Create Account page, the Privacy Policy and the cookie banner.

## Technical Context

**Language/Version**: TypeScript on Node ≥ 22 (server); plain ES2020 browser JavaScript, no framework, no bundler (client)

**Primary Dependencies**: Express 5, BetterAuth 1.6.26 (magic-link plugin, rate limiter), Kysely, node:crypto; nothing new

**Storage**: PostgreSQL `verification` table, a new row kind, no migration ([data-model.md](data-model.md))

**Testing**: Vitest + supertest + embedded-postgres (server), jsdom client suites (`tests/helpers/browser.ts`)

**Target Platform**: current desktop and mobile browsers; HTML email in common clients (Gmail, Apple Mail, Outlook)

**Project Type**: web application (Express server + static pages with vanilla client scripts)

**Performance Goals**: one extra row write per send; a code check is one locked row read plus the existing login path

**Constraints**: codes never logged or stored readable; no new cookie or storage key; native modes only; M3 layers use
tokens only (`m3-assets.test.ts`); colour pairs of `devScripts/COLOR-CONTRAST.md`; logs mask addresses; the terms gate
lists the new routes; `postman/openapi.json` follows the routes

**Scale/Scope**: `api.ts`, `auth.ts`, one new server module, `templates.ts`, `mailer.ts`, two cards, one new client
script and stylesheet, two HTML pages, privacy page, banner, README; 5 new and ~10 changed test suites

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|---|---|---|
| I. Think Before Coding | ✅ | 16 requirement findings and 2 clarifications resolved; R1–R14 state every choice |
| II. Simplicity First | ✅ | no new table, no new cookie, no plugin; one shared code field; the existing login and account-creation paths reused |
| III. Surgical Changes | ✅ | `createAccountFromLink` split only to share its creation step; identifiers keep "link" |
| IV. Goal-Driven Execution | ✅ | every FR maps to a contract item (A1–A5, C1–C19, E1–E3) and a suite (R14) |
| V. Code Quality | ✅ | single-purpose `loginCodes.ts`; locked try counting; failures answer typed codes; no browser logging, server logs masked |
| VI. Self-Documenting Code | ✅ | comments only for external references (HMAC, `one-time-code` autofill) |
| Security, Privacy | ✅ | keyed MAC, 5 tries, per-client limit, browser binding, no code in subject/logs/URLs, identical responses (R11) |
| Documentation | ✅ | README, ARCHITECTURE.md (T034, after implementation), privacy page, openapi updated |

Post-design re-check: unchanged, all ✅.

## Project Structure

### Documentation (this feature)

```text
specs/20261206-110940-LOGIN-VERIFICATION-CODE/
├── plan.md
├── research.md          # R1–R14
├── data-model.md        # the code row, validity, transitions
├── quickstart.md        # Q1–Q16
├── contracts/
│   ├── api.md           # A1–A5
│   ├── ui.md            # C1–C19
│   └── email.md         # E1–E3
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── auth/
│   ├── loginCodes.ts        # NEW: generate, store, check, supersede, pending
│   ├── auth.ts              # sendMagicLink stores the code row and passes the code to the mailer; RATE_LIMITED.verifyCode
│   └── createAccountLinks.ts# identifier helper for linkId
├── email/
│   ├── templates.ts         # layout code + link parts; the two messages
│   └── mailer.ts            # sendLoginLink / sendCreateAccountInvitation take the code
├── routes/api.ts            # issueLoginLink code, create branch binding + code, verify-code, pending, finishCreateAccount
├── legal/termsGate.ts       # two new routes allowed before acceptance
└── public/
    ├── codeEntry.js         # NEW shared code field and Create Account step
    ├── code-entry-m3.css    # NEW M3 layer
    ├── loginCard.js         # wording, code entry, create step, restore
    ├── createAccountCard.js # wording, code entry, restore
    ├── login.html, create-account.html  # the new script and layer
    ├── privacy.html, app.js # binding cookie wording
postman/openapi.json
README.md
tests/  (R14)
```

**Structure Decision**: the existing single project; server code under `src/auth` and `src/routes`, client under
`src/public`, tests under `tests/`.

## Complexity Tracking

None.
