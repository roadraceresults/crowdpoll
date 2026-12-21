# Implementation Plan: Memorable Log In Codes

**Branch**: `easy-login-codes` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/20261220-231211-MEMORABLE-LOGIN-CODES/spec.md`

## Summary

The emailed four-character code becomes a common word, or a three-letter word or acronym with one digit from 2 to 9. The
emails and pages lead people to remember and type it, and the link becomes a quiet last line. Because word codes are about
40 times easier to guess, wrong tries are limited per code (`ENV_LOGIN_TRY_LIMIT`, default 4) and per address (10 in any 24
hours); an address at its limit is sent an email with only the link.

The change stays inside the existing login-code feature: `src/auth/loginCodes.ts` keeps the code row, a new
`src/auth/loginCodeWords.ts` holds the lists, and one transaction checks a code and counts a wrong try. The address count is
one more row of the `verification` table, so there is no migration (research R1–R9).

## Technical Context

**Language/Version**: TypeScript on Node ≥ 22 (ESM); vanilla JavaScript and CSS in `src/public`

**Primary Dependencies**: Express 5, Kysely, BetterAuth (magic link), nodemailer; no new package

**Storage**: PostgreSQL, existing `verification` table; no migration

**Testing**: Vitest, supertest, embedded PostgreSQL, jsdom for client scripts

**Target Platform**: DigitalOcean App Platform fleet; current phone and desktop browsers and mail apps

**Project Type**: web service with server-served static pages

**Performance Goals**: a code check stays one short transaction of a few indexed statements; making a code is in memory

**Constraints**: several instances share the counts, so they live in the database; codes and full addresses never logged; no
third-party requests; the lists never reach `src/public`

**Scale/Scope**: 3,307 list entries giving 22,791 codes; two emails, three pages, two API responses, one setting

## Constitution Check

*GATE: passed before Phase 0, and again after Phase 1.*

| Principle | Result |
|---|---|
| I. Think Before Coding | Pass: open points are settled in the spec's Clarifications and in research R1–R9 |
| II. Simplicity First | Pass: no new table, package or route; the address limit is a constant, since only one setting was asked for |
| III. Surgical Changes | Pass: only the login-code files, their two cards, the Confirm sign-in page, the emails and their documents |
| IV. Goal-Driven Execution | Pass: each contract row has a test; `quickstart.md` covers what needs eyes or a phone |
| V. Code Quality | Pass: lists, code handling and wording stay in separate modules; reaching the limit is logged, masked |
| VI. Self-Documenting Code | Pass: no comments naming requirements or tasks in new code |
| Security and privacy | Pass: the count is keyed by an HMAC of the address and lasts 24 hours; the Privacy Policy gains its row (R8) |
| Documentation Deliverables | `README.md` and `ARCHITECTURE.md` are updated after the implementation |

## Project Structure

### Documentation (this feature)

```text
specs/20261220-231211-MEMORABLE-LOGIN-CODES/
├── spec.md
├── plan.md
├── research.md          # R1–R9
├── data-model.md        # the lists, the code row, the address-tries row
├── quickstart.md
├── contracts/
│   ├── api.md           # A1–A4
│   ├── email.md         # E1–E5
│   └── ui.md            # C1–C8
├── checklists/requirements.md
└── tasks.md             # from /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── config.ts                    # ENV_LOGIN_TRY_LIMIT → loginTryLimit
├── auth/
│   ├── loginCodeWords.ts        # NEW: the three lists, blocked entries already left out
│   ├── loginCodes.ts            # generateLoginCode, checkLoginCode, addressAtTryLimit
│   └── auth.ts                  # sendMagicLink with or without a code
├── routes/api.ts                # request-login-link, create-account, verify-code, pending
├── email/{templates,mailer}.ts  # code as a word, fallback line, email without a code
└── public/
    ├── codeEntry.js             # letters and 2–9, help text, close()
    ├── code-entry-m3.css        # closed boxes
    ├── loginCard.js, createAccountCard.js
    ├── confirmSigninCard.js     # the reminder line
    └── privacy.html             # retention row
postman/openapi.json
tests/                           # login-code-words (new), login-codes, login-code, email-layout, config,
                                 # client-code-entry, client-login-code, client-create-account-code, client-confirm-signin
```

**Structure Decision**: the existing single project; one new source file.

## Complexity Tracking

No violations.
