# Implementation Plan: Streamlined Voting

**Branch**: `easy-voting` | **Date**: 2026-12-09 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/20261209-121846-STREAMLINE-VOTING/spec.md`

## Summary

A vote on a poll card takes two to four taps today and can move the voter to another view; every card repeats a
paragraph of Voting Instructions; and nothing leads from one poll to the next.

After this feature:

- **One tap votes** on a single-choice poll whose vote may be changed (a "tap poll"). The bar is ticked at once, the
  counts follow, and a message offers Undo. A tap on another bar changes the vote; a tap on your own bar removes it.
- **Every other poll selects and casts on the same card**: a tap on a bar turns the card to its ballot with that choice
  ticked, always, and Cast returns the voter to where they were.
- **Votes never get "please wait"**: a vote made inside the site's wait between votes is shown at once and sent when
  the wait ends.
- **The instruction paragraph leaves the grid card.** A (?) button opens the full text; only sentences that change
  what the visitor can do stay on the card.
- **A first-time voter gets one hint**, decided from the account (`everVoted` on `GET /api/me`), not from browser
  storage.
- **A voting deck**, opened by "Keep voting", shows the tab's remaining polls one at a time and advances by itself.

The approach keeps the card's two faces. The front's bar handler chooses between a new `castTap` and the existing
`openBallot` (R1, R2, R4). `voteClient.js` gains a small queue (R7), the snackbar gains action buttons (R6), the
instruction box is fed a shorter list of sentences (R11), and a new script, `votingDeck.js`, sequences ordinary cards
(R13). The server change is one field and one index (R12).

## Technical Context

**Language/Version**: browser JavaScript (ES2022, no framework, no bundler) and CSS for the client; TypeScript
(Node ≥ 22, ESM) for one route, one migration and the tests.

**Primary Dependencies**: none new. Express 5 and Kysely on the server; on the client the existing `pollCard.js`,
`tabs.js`, `voteClient.js`, `sharePoll.js` (snackbar), `deltaClient.js`, `discardDialog.js`, `backArrow.js`
(`window.SiteBack`) and the M3 token sheets.

**Storage**: PostgreSQL. No table or column is added; one index, `votes_email`. No cookie and no browser storage key
(see `data-model.md`).

**Testing**: Vitest with jsdom for client scripts (`tests/helpers/browser.ts`, fake timers for the queue, the snackbar
and the deck's advance); Vitest + supertest + embedded-postgres for `GET /api/me`.

**Target Platform**: current mobile and desktop browsers; the DigitalOcean App Platform deployment is unchanged.

**Project Type**: web application (Express server and static client). The feature is almost entirely client-side.

**Performance Goals**:
- The tapped bar is marked in the same task as the click (under 0.1 s).
- `GET /api/me` gains one indexed `EXISTS`; no other request is added to a page load.
- A vote is still one request; a queued vote adds none.

**Constraints**:
- The vote floor and its limits are not changed or bypassed (FR-020); votes are the one floor the fleet never
  stretches.
- A new way off the ballot awaits the card's `confirmLeave()`; Back goes through `window.SiteBack`; a pushed history
  step follows the maximized view's pattern.
- M3 layers hold tokens only; a new sheet joins `LAYER_ORDER` in `m3-assets.test.ts`.
- Colours keep every Required pair and Frozen colour of `devScripts/COLOR-CONTRAST.md`; the new marks use
  `currentColor` and existing tokens.
- `postman/openapi.json` follows the route (`Profile.everVoted`).
- Stored enumerations stay verbatim; a new top-level client file must not depend on its own internal names at run
  time.

**Scale/Scope**:
- 2 new client files (`votingDeck.js`, `voting-deck-m3.css`) and 1 migration.
- 5 changed client scripts (`pollCard.js`, `tabs.js`, `voteClient.js`, `sharePoll.js`, `app.js`) and 1 page
  (`index.html`), about 4 stylesheets, 1 route file.
- About 11 changed and 6 new test files (R16).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|---|---|---|
| I. Think Before Coding | ✅ | 16 requirements findings, 2 specification questions and 4 clarifications resolved. Each design choice is recorded with its alternatives (R1–R16). Two points are named as unconfirmed, to be read during implementation: the reduced-motion rule on the bar fill (R14) and how a logged-in visitor's linked poll is mounted (R13). |
| II. Simplicity First | ✅ | The ballot face is reused for "select, then Cast" instead of a second selection surface (R4). `click` already ignores scrolls, so no tap guard is written (R9). The deck sequences ordinary cards and adds no drawing code (R13). No setting is added. |
| III. Surgical Changes | ✅ | The vote route, queue consumer, floors, `confirmLeave`, `DiscardDialog`, the maximized view's panel and the phone Submit bar are untouched (R15). `SharePoll.snackbar(message)` behaves as before for its existing callers (R6). |
| IV. Goal-Driven Execution | ✅ | Each contract item (UI C1–C35, API) maps to a named test file (R16) and a quickstart step. SC-001 to SC-011 are checked by tests. |
| V. Code Quality | ✅ | Single-purpose functions (`voteGesture`, `castTap`, `standingInstructionSentences`, `enqueue`). A refused vote rolls back and says why on the card. No client logging is added; the server logs nothing new (the lookup carries no address into a log). |
| VI. Self-Documenting Code | ✅ | New code carries no spec, requirement or task ids. Comments point only to external documents (WCAG 2.5.8 target size, the APG button pattern already cited). |
| Security & privacy | ✅ | No new cookie or storage. `everVoted` is a boolean about the caller's own account, sent only to that account. Poll text reaches the DOM by the card's existing code; the snackbar and the hint set `textContent` only. |
| Performance | ✅ | One indexed `EXISTS` per `/api/me`; the deck holds one mounted card; timers exist only while a vote waits or the deck shows a result. |
| Documentation deliverables | ✅ | `README.md` and `ARCHITECTURE.md` are updated after implementation, in the last phase of `tasks.md`. |

Post-design re-check: still passes. One reading of the requirements is recorded as a decision, not a violation: UA1's
"on the card's front" is met on the card's ballot face, in place (R4); the spec's FR-006 asks only for "on the card".

## Project Structure

### Documentation (this feature)

```text
specs/20261209-121846-STREAMLINE-VOTING/
├── plan.md              # This file
├── research.md          # R1–R16
├── data-model.md        # one index, one derived field, page state
├── quickstart.md        # checks
├── contracts/
│   ├── ui.md            # C1–C35
│   └── api.md           # Profile.everVoted
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── db/migrations/
│   ├── 024-votes-email-index.ts   # NEW: index votes_email on votes("email")
│   └── index.ts                   # registers it
├── routes/api.ts                  # GET /api/me: everVoted
└── public/
    ├── votingDeck.js              # NEW: window.VotingDeck (list, one card at a time, advance, Skip, Full view, end)
    ├── voting-deck-m3.css         # NEW: the deck view, its buttons, the slide-in
    ├── index.html                 # <template id="votingDeck">, the two new files, button.maximized-keep-voting
    ├── pollCard.js                # voteGesture, castTap, own-choice marks, always-select openBallot, no ballot hold,
    │                              #   standingInstructionSentences, (?) button, reworded votingHowLine, 44 px rows,
    │                              #   first-vote hint (setHint), deck mode (opts.deck), square ballot boxes,
    │                              #   options voteMessageActions(pid) and onVoteUndone(pid), handle getter gesture
    ├── voteClient.js              # enqueue, pending
    ├── sharePoll.js               # snackbar(message, { actions, duration })
    ├── tabs.js                    # hint placement, votedThisPage, Keep voting (snackbar action, maximized button),
    │                              #   opening and restoring the deck
    ├── app.js                     # Session snapshot carries everVoted
    ├── snackbar-m3.css            # text span, action buttons, pointer events
    ├── pollCard-m3.css            # marks, boxes, hint, (?) button, standing sentences
    └── phone-card-m3.css          # 44 px rows on touch

tests/
├── client-tap-vote.test.ts            # NEW  C1, C3–C7, C10
├── client-vote-queue.test.ts          # NEW  C16–C18
├── client-vote-snackbar.test.ts       # NEW  C11–C15
├── client-first-vote-hint.test.ts     # NEW  C23
├── client-voting-deck.test.ts         # NEW  C24–C35
├── ever-voted.test.ts                 # NEW  API contract, the migration
├── client-voting-instruction*.test.ts, voting-instructions-script.test.ts   # C19–C22
├── client-remove-vote.test.ts, client-discard-choices.test.ts               # C1, C2
├── client-card-foot.test.ts, client-phone-card.test.ts, client-maximized.test.ts   # C2, C8, C9, C21
├── profile.test.ts, m3-assets.test.ts
└── helpers/browser.ts                 # default scripts gain votingDeck.js

README.md, ARCHITECTURE.md, CLAUDE_COMPLETE.md, postman/openapi.json, devScripts/VOTING-INSTRUCTIONS.md (regenerated)
```

**Structure Decision**: the existing single web application. Client files sit flat under `src/public/`, tests flat
under `tests/`, migrations numbered under `src/db/migrations/` (the next free number is 024).

## Complexity Tracking

No constitution violations to justify.
