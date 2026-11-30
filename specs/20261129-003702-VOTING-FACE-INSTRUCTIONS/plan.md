# Implementation Plan: Voting Face and Voting Instructions

**Branch**: `voting2` | **Date**: 2026-11-29 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/20261129-003702-VOTING-FACE-INSTRUCTIONS/spec.md`; requirements report
`requirements/20261129-003702-voting-face-instructions/requirements-report.md` (24 findings, all resolved).

## Summary

A poll's bars become the way into voting: "Cast Your Vote" is removed from every card, and a click (or Enter / Space)
on a bar of a votable poll opens the voting face, compact or maximized (maximized also when the ballot has more than 10
rows), with the clicked choice selected and in view before a first vote. A "Voting Instruction" paragraph, composed in
the browser from the poll and the viewer (dates, who may vote, how to vote), shows above the choices, clamped like the
notes with read more / read less in place. Cast is enabled only by a change from the recorded vote, and leaving with
an unsaved change asks through the admin page's discard dialog, moved into a shared script. Selected rows get white
text on a fill darkened to 4.5:1; phone ballot rows lose 4px; two strings are reworded (one of them a server
response).

## Technical Context

**Language/Version**: TypeScript on Node ≥ 22 (server); plain ES2020 browser JavaScript, no framework, no bundler (client)

**Primary Dependencies**: Express 5 (one route's message); none new on the client

**Storage**: N/A — nothing stored ([data-model.md](data-model.md))

**Testing**: Vitest with jsdom client suites (`tests/helpers/browser.ts`) and supertest for the route

**Target Platform**: current desktop and mobile browsers; the site's wide and phone (≤ 640 px) layouts, Light and Dark

**Project Type**: web application (server-rendered static pages + vanilla client scripts)

**Performance Goals**: no extra request; the instruction is recomposed in the existing render pass without
measurable cost (three short strings per card)

**Constraints**: no `innerHTML` for the instruction; M3 layers use tokens only (`m3-assets.test.ts`); colour pairs in
`COLOR-CONTRAST.md` hold in both schemes; tab changes keep `replaceState` (the only `pushState` added re-pushes an
existing maximized step); a back that leaves the page goes through `window.SiteBack` as today

**Scale/Scope**: one card component (`pollCard.js`, ~2,200 lines), `tabs.js`, one new script, ~8 stylesheets, 3 new
and ~13 changed test suites

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|---|---|---|
| I. Think Before Coding | ✅ | 24 requirement findings and 2 clarifications resolved before planning; R1–R17 state every choice |
| II. Simplicity First | ✅ | one `openBallot`, one `selectionChanged` for Cast and the dialog, one dialog for two pages; no settings, no storage |
| III. Surgical Changes | ✅ | only code tied to a requirement; `.vote-btn` dependents removed because the button goes (R9) |
| IV. Goal-Driven Execution | ✅ | every FR maps to a contract item (V1–V24) and a suite (R16) |
| V. Code Quality | ✅ | pure `votingInstructionLines`; dialog errors cannot leave a card half-flipped (refusal keeps the ballot); no browser logging added |
| VI. Self-Documenting Code | ✅ | names carry intent; comments only for external references (WCAG contrast, `beforeunload`) |
| Security, Privacy | ✅ | no new data reaches the browser; the instruction uses fields already sent; DOM text nodes only |
| Performance | ✅ | `beforeunload` attached only while unsaved choices exist |
| Documentation | ✅ | README, COLOR-CONTRAST.md, openapi updated after implementation |

Post-design re-check: unchanged, all ✅.

## Project Structure

### Documentation (this feature)

```text
specs/20261129-003702-VOTING-FACE-INSTRUCTIONS/
├── spec.md
├── plan.md              # This file
├── research.md          # R1–R17
├── data-model.md        # instruction tables, ballot selection, selected colours
├── quickstart.md
├── contracts/
│   └── ui.md            # V1–V24
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── routes/pollsApi.ts            # refusal wording (R14)
└── public/
    ├── pollCard.js               # openBallot, bars as buttons, instruction, baseline/Cast, confirmLeave,
    │                             # selected fills, placeholder, phone row height; .vote-btn and .multi-help removed
    ├── tabs.js                   # pass how.choice; leaveMaximized for Minimize / back arrow / Escape / history
    ├── discardDialog.js          # NEW: window.DiscardDialog.ask (moved from adminCard.js)
    ├── adminCard.js              # uses DiscardDialog.ask
    ├── index.html, admin.html    # load discardDialog.js (+ discard-dialog-m3.css on index)
    ├── pollCard-m3.css           # .voting-instruction, .result-row.is-votable, selected fill and ink
    ├── phone-card-m3.css         # instruction clamp on phone, add-own radius
    ├── add-own-m3.css            # add-own radius
    ├── discard-dialog-m3.css     # .modal-primary
    ├── site.css                  # .vote-btn rules removed
    └── m3-tokens.css             # --crowdpoll-on-selected-choice
tests/
├── client-bar-opens-ballot.test.ts       # NEW
├── client-voting-instruction.test.ts     # NEW
├── client-discard-choices.test.ts        # NEW
└── (changed) client-home, client-maximized, client-phone-card, client-phone-view, client-remove-vote,
    client-tabs-026, client-wide-card, poll-card-assets, phone-sheets, color-contrast, m3-assets,
    add-choice, client-add-choice
COLOR-CONTRAST.md, README.md, postman/openapi.json
```

**Structure Decision**: the existing single web application; client work in `src/public/`, the one route change in
`src/routes/pollsApi.ts`, tests in `tests/`.

## Decisions that are easy to get wrong

- **The baseline is the recorded vote** (`myChoiceIds`), never "what the face opened with" after a bar click: a
  bar-click selection is a change, so Cast opens enabled and leaving asks (R5).
- **One `selectionChanged()` drives Cast (all three copies) and the dialog**; they must never disagree (R5, R11).
- **Discard restores the recorded vote**, not an empty ballot, and clears `pendingSelection` (clarification Q1).
- **Forced flips never ask** (editing, closing, layout, after a vote); they keep `pendingSelection` (R11).
- **Browser back on the maximized view** re-pushes the same step before asking; the dialog's "go on" then calls
  `closeMaximized()` (R11).
- **The instruction is built from DOM nodes**, never `innerHTML`; it is only re-written when its text changed, so an
  expanded box stays expanded (R6, R7).
- **Line 3's first rule is the poll's state**: a guest on a closed poll reads "There are <n> choices.", not
  "Log in to vote" (data-model).
- **`.result-row` is a button only while `mayOpenBallot()`**; `.more-row`, `.show-all-row` and `li.add-own-item`
  never are (R3).
- **The admin dialog must not change** when `askToDiscard` moves to `discardDialog.js` (V18).

## Complexity Tracking

No constitution violations to justify.
