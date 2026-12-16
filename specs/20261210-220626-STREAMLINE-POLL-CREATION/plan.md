# Implementation Plan: Streamlined Poll Creation

**Branch**: `poll-management` | **Date**: 2026-12-11 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/20261210-220626-STREAMLINE-POLL-CREATION/spec.md`

## Summary

First-time creators could not find Create Poll away from a phone, pressed Save instead of Next and were put out of the
wizard, did not read the summary paragraph, and could go live with settings they had never seen. Invitations were
entered outside the wizard and said only "Not sent yet".

After this feature:

- **Create Poll has one place and one tap.** The brandmark is on the home page's Tab Bar at every width, in the menu on
  every page and in place of the manage page's yellow button; the header link is gone. Every one of them opens the
  wizard on a new poll (`?create=1`, R1–R3), and a new poll left untouched is discarded (R4).
- **The wizard is a checklist.** Six rows replace the paragraph and the circles; each shows its name, its value and a
  light status tag: Needs input, Default, Done or Problem (R6, R8, R21).
- **One button moves forward.** Prev and the one primary button are at the bottom; each Next saves the draft and keeps
  the wizard open; steps are taken in strict order; "Finish set-up" closes the sixth; only then is Go Live offered, and
  the server refuses a Go Live with an unseen step (R5, R6, R9, R10).
- **The same six rows are the read view** of every poll, with "Continue set-up" for an unfinished one (R8).
- **Steps read as questions**, the usual option is labelled, rare settings fold under "More options" (R12).
- **Invitees are entered in Step 1**, and Go Live says how many it invites (R13).
- **Each invitation shows what became of it**: Waiting, Sent, Delivered, Seen, Opened, Voted or Couldn't deliver, with
  counts, failed addresses first, Fix, and no further invitation to an address that reported one as spam (R14–R20).

The approach keeps the wizard's step bodies, its validation and its routes. New shared code goes in two new client files
loaded by both manage pages (R7); the twin card files change alike. On the server: one column for the steps seen, two
fields on `/save`, one refusal on `/publish`, a discard rule on release, new facts on an invitation, one small table,
and one public route that Amazon SNS calls (R16).

## Technical Context

**Language/Version**: browser JavaScript (ES2022, no framework, no bundler) and CSS for the client; TypeScript
(Node ≥ 22, ESM) for the server; HCL for `infra/`.

**Primary Dependencies**: none new in `package.json`. Express 5, Kysely, nodemailer with `@aws-sdk/client-sesv2` on the
server; `node:crypto` and `fetch` for the SNS signature. On the client the existing `app.js`, `tabBarScroll.js`,
`cardShell.js`, `loginCard.js`, `manageCard.js` / `adminCard.js`, `manageList.js` / `adminList.js`,
`discardDialog.js` and the M3 token sheets. In Terraform, the `aws` provider is new (R19).

**Storage**: PostgreSQL. Migration `025`: `polls.setup_steps_seen`. Migration `026`: five columns on
`poll_invitations`, the table `invitation_declines`. No cookie and no browser storage key
(see `data-model.md`).

**Testing**: Vitest with jsdom for client scripts (`tests/helpers/browser.ts`, which routes the page's `fetch` to the
real app); Vitest + supertest + embedded-postgres for routes, with the captured mail transport of `startTestContext`
and an injected SNS verifier.

**Target Platform**: current mobile and desktop browsers; DigitalOcean App Platform, with Amazon SES and SNS for
delivery events in production only.

**Project Type**: web application (Express server and static client).

**Performance Goals**:
- A Next is one request (`/save`); opening a row sends none.
- The list of polls gains one grouped query for invitation counts, in place of today's accepted-count query.
- A delivery event is one indexed lookup by `delivery_ref` and one update; at most a few events per invitation.

**Constraints**:
- A poll the caller does not own answers 404 on every admin route.
- Every write to `poll_invitations` calls `forgetTabs` after commit, including Fix and delivery events.
- Adding and fixing invitees check `isAllowed`; `emailKey` stays the one definition of an address's key.
- Logs never carry a full address (`maskAddress`).
- `setup_steps_seen` joins `NON_CONTENT_FIELDS`; stored enumerations stay verbatim.
- Voter-facing payloads gain nothing: `setupStepsSeen`, delivery results and counts are on admin routes only.
- M3 layers hold tokens only; the new sheet joins `LAYER_ORDER` for both manage pages; the new tag colours get Required
  rows in `devScripts/COLOR-CONTRAST.md`.
- A new top-level client file must survive the asset transform and not depend on its own internal names.
- A new dev script needs its `!devScripts/<file>` line in `.gitignore`.
- New settings are validated once in `loadConfig` and listed in `.claude/rules/environment.md`.
- `postman/openapi.json` follows the routes.
- A Cancel or back that leaves the page still goes through `window.SiteBack` and the card's discard question.
- Click tracking is never enabled: the invitation link carries a token.

**Scale/Scope**:
- 2 new client files, 5 new server files, 2 migrations, 1 dev script, 1 Terraform file.
- About 9 changed client scripts, 8 style sheets, 3 pages, 9 server files.
- About 21 changed and 12 new test files (R24).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|---|---|---|
| I. Think Before Coding | ✅ | 19 requirements findings and 5 clarifications resolved. Each design choice is recorded with its alternatives (R1–R24). The four points research left open were read and settled (Decisions After Analysis). |
| II. Simplicity First | ✅ | `/save` gains two fields instead of a new route (R5). One column and a derived status instead of stored statuses (R6). The discard rule reuses the release route and the stale-session sweep; no new sweep or setting (R4). The summary's phrase helpers feed the rows (R8). The Invitees panel is moved, not rewritten (R13). The SNS check is one small file, not a dependency (R16). |
| III. Surgical Changes | ✅ | The twin card files are not merged (R7). The step bodies, validation, edit session, publish path, token flow and limits are untouched (R23). Sheet rules for the header link are removed only where nothing else uses them (R1). |
| IV. Goal-Driven Execution | ✅ | Each contract item (UI C1–C47, API A1–A10) maps to a named test file (R24) and a quickstart step. SC-001, SC-002, SC-004, SC-005, SC-007, SC-008, SC-010 and SC-011 are checked by tests; SC-003, SC-006 and SC-009 by the quickstart and a tester session. |
| V. Code Quality | ✅ | Single-purpose functions (`statusOf`, `settingsRows`, `releaseOrDiscard`, `recordDeliveryEvent`, `verifySnsMessage`). A failed save keeps the answers and says why. The server logs each delivery event in one informative line with a masked address; the client logs nothing new. |
| VI. Self-Documenting Code | ✅ | New code carries no spec, requirement or task ids. Comments point only to external documents: the SNS signature rules and the SES header names. |
| Security & privacy | ✅ | The public route accepts only SNS messages for one configured topic with a verified signature, from a certificate fetched only from an SNS host, with a 150 kB limit; it never says whether a tag matched. The tag on an email is opaque. Open tracking is disclosed in `privacy.html`, applies to invitations only, and is seen only by the poll's creator and administrators. The post-sign-in destination is one fixed path, not a free redirect. |
| Performance | ✅ | No request is added to a page load. Events are idempotent single-row updates. |
| Documentation deliverables | ✅ | `README.md` and `ARCHITECTURE.md` are updated after implementation, in the last phase of `tasks.md`. |

Post-design re-check: still passes, with two items recorded in Complexity Tracking because they add moving parts the
accepted requirements ask for.

## Project Structure

### Documentation (this feature)

```text
specs/20261210-220626-STREAMLINE-POLL-CREATION/
├── plan.md              # This file
├── research.md          # R1–R24
├── data-model.md        # two migrations, statuses, settings
├── quickstart.md        # checks
├── contracts/
│   ├── ui.md            # C1–C47
│   └── api.md           # A1–A10
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── config.ts                        # ENV_SES_CONFIGURATION_SET, ENV_EMAIL_EVENTS_TOPIC_ARN (both or neither)
├── server.ts                        # mounts the email-events router
├── db/
│   ├── schema.ts                    # the new columns and table
│   └── migrations/
│       ├── 025-setup-steps-seen.ts  # NEW
│       ├── 026-invitation-delivery.ts # NEW
│       └── index.ts                 # registers both
├── polls/
│   ├── store.ts                     # setupStepsSeen in FIELD_TO_COLUMN and NON_CONTENT_FIELDS
│   ├── service.ts                   # mergeStepsSeen, setupComplete
│   ├── editSession.ts               # NEW: releaseOrDiscard, used by the release route and the stale sweep
│   └── sweeps.ts                    # staleEditUpdateSweep calls releaseOrDiscard
├── invitations/
│   ├── invitations.ts               # statusOf, counts, pendingSend, declined outcome, fixInvitee, resend rule
│   ├── sender.ts                    # delivery_ref, configuration set and tag on a claimed send; skips declined addresses
│   ├── delivery.ts                  # NEW: recordDeliveryEvent
│   └── declines.ts                  # NEW: isDeclined, declineAddresses
├── email/
│   ├── mailer.ts                    # send() accepts the message's ses option
│   └── snsSignature.ts              # NEW: verifySnsMessage (certificate host rule, cache, canonical string)
├── legal/version.ts                 # PRIVACY_UPDATED
├── routes/
│   ├── pollsApi.ts                  # /save keepSession and stepsSeen; /publish gate; release; row and detail fields;
│   │                                #   invitees fix
│   ├── api.ts                       # the post-sign-in destination for create
│   └── emailEvents.ts               # NEW: POST /api/email-events
└── public/
    ├── setupChecklist.js            # NEW: window.SetupChecklist (statusOf, reachable, render, tag)
    ├── setup-checklist-m3.css       # NEW: rows, tags, usual label, More options, invitee counts
    ├── m3-tokens.css                # the eight --setup-tag-* tokens, Light and Dark
    ├── app.js                       # header link removed; createPath; the mark for #createPollBtn
    ├── tabBarScroll.js              # the kebab copy keeps the create href
    ├── cardShell.js, loginCard.js   # carry create through sign-in
    ├── manage.html, admin.html      # the new script and sheet; #createPollBtn markup
    ├── manageList.js, adminList.js  # startNewPoll, ?create=1, row counts, Continue set-up words
    ├── manageCard.js, adminCard.js  # settingsRows, the checklist in the wizard and the read view, footer,
    │                                #   questions, usual label, More options, invitees in step 1, Go Live label and
    │                                #   question, status chips, counts, Fix, pending line; buildSummary, buildCircles,
    │                                #   wizardSaved removed
    ├── header-tab-bar-m3.css, phone-m3.css, header-single-row-m3.css, site.css  # the header link's rules; the mark
    ├── manage-card-m3.css, admin-card-m3.css, phone-manage-m3.css, phone-admin-m3.css  # footer, chips, panel
    └── privacy.html                 # invitations, tracking, retention

infra/
├── email-events.tf                  # NEW: aws provider, configuration set, topic, subscription, event destination
├── app.tf, variables.tf             # the two settings; Terraform's AWS credentials
└── secrets.auto.tfvars.example      # the new variable names

devScripts/
├── email-event.ts                   # NEW: feeds one event to recordDeliveryEvent in development
└── COLOR-CONTRAST.md                # four Required rows

postman/openapi.json                 # A2–A9
.claude/rules/environment.md         # the two settings
.gitignore                           # !devScripts/email-event.ts
package.json                         # the email-event script
README.md, ARCHITECTURE.md           # after implementation

tests/                               # see research R24
```

**Structure Decision**: the existing single web application. New shared client code is two top-level files in
`src/public/`; new server code sits beside what it extends (`invitations/`, `email/`, `polls/`, `routes/`).

## Phases

The user stories of the spec are independent slices; each phase leaves the suite green.

| Phase | Story | Content |
|---|---|---|
| A | US1 | R1–R4, R11: header link out, Tab Bar mark at every width, `?create=1`, sign-in return, discard on release, the manage page's brandmark |
| B | US2 | R5–R10, R21: migration 025, `/save` and `/publish`, `setupChecklist.js`, the checklist in the wizard, the footer, the tags |
| C | US3 | R8: the read view's list, Continue set-up, editing a live poll |
| D | US4 | R12: questions, usual label, Optional, More options |
| E | US5 | R13: invitees in step 1, Go Live's label and question |
| F | US6 | R14–R20, R22: migration 026, statuses and counts, configuration set and tag, the event route, declines, Fix, privacy page, Terraform |
| G | all | `postman/openapi.json`, `environment.md`, `README.md`, `ARCHITECTURE.md`, `CLAUDE_COMPLETE.md` |

Phase F is the largest and can be released after A–E.

## Decisions After Analysis

These settle points the analysis found open. Where a design document beside this plan says otherwise or says nothing,
this section is what is built.

- **A saved poll is never discarded**: every `/save` and `/publish` write stores a non-NULL `setup_steps_seen`, and
  that write belongs to the same slice as the discard rule (US1), not to the checklist (US2).
- **A copied poll holds `'{}'`**: the copy route stores an empty array, so a copy is never discarded and passes each
  step once before Go Live (adds to `data-model.md`).
- **A new account keeps its way to the wizard**: the `create` target survives the Terms acceptance that follows a
  first sign-in (adds to research R3).
- **The event route bounds unauthenticated work**: `TopicArn` is compared before any signature check, and the route is
  limited per IP with `consumeRateLimit`, answering 429 over the limit (adds to `contracts/api.md` A8).
- **Fix at the daily email limit answers 200**: the row is fixed and Waiting, and `pendingSend.when` is
  `daily-limit` (settles `contracts/api.md` A7).
- **A poll discarded under an open wizard is replaced**: when a save answers 404, the page creates a new poll, carries
  the answers and the open step over, and says so (adds to `contracts/ui.md` C22).
- **Invitees survive a change of audience**: changing away from "Only people you invite" removes nobody; the invitees
  are sent nothing while the poll is not invitation-only, and are shown again if the option is chosen again (research
  R13).
- **The four points research left open are settled**:
  - R3: `create` is carried in three places — `withSharedLink`, the server's post-sign-in target and create-account
    link (`src/routes/api.ts`), and the OAuth `callbackURL`. The destination is `/admin?create=1&signedIn=1`, not
    `/manage`: `/admin` is covered by the terms gate, so a new account comes back to it after accepting, and it passes
    a creator on to `/manage` with the query kept (replaces the destination in `contracts/api.md` A9).
  - R11: the wordmark's colours are literals in its SVG; the manage page's button sits on `--tab-bar-background`, and
    no contrast row is added for it.
  - R15: invitation emails name the configuration set and the tag through the message's `ses` option
    (`ConfigurationSetName`, `EmailTags`), which nodemailer's SES transport copies onto the `SendEmailCommand`; no
    `X-SES-*` header is used (replaces `contracts/api.md` A10). `send()` takes `ses`, not `headers`.
  - R19: Terraform creates the four AWS resources with a key of its own, kept in the git-ignored
    `infra/secrets.auto.tfvars`; the sending key is not widened. The by-hand fallback is dropped.
- **The privacy date is the day the page is changed**, and the test only requires it to be later than `2026-11-06`.
- **`invitation_history` gains no column**: a removed or fixed invitee's delivery result is not kept (removes the
  column from `data-model.md`).
- **A declined address is erased by hand on request**, with one documented SQL statement; no code path erases it, and
  deleting an account does not.
- **The step button that opens a Problem row reads "Go to: <name>"**; "Fix" is the invitee action only (replaces the
  label in research R9 and `contracts/ui.md` C24).

## Complexity Tracking

| Addition | Why Needed | Simpler Alternative Rejected Because |
|----------|------------|-------------------------------------|
| A public route called by Amazon SNS, with signature verification | RS6 as accepted asks for delivery results and "Seen"; they exist only as events from the mail service (FR-048). | First-party status only (RS6 A) was offered and not chosen. Polling a queue needs a new SDK client and a poller. |
| The `aws` provider in `infra/` | RS6 as accepted asks for the configuration set, topic and subscription to be described by Terraform. | Creating the resources by hand was considered and dropped: it leaves them undescribed. |
