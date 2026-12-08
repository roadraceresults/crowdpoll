# Implementation Plan: Poll Card Dialog on Phones

**Branch**: `poll-card-modal` | **Date**: 2026-12-07 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/20261207-140613-POLL-CARD-MODAL/spec.md`

## Summary

On a phone (`max-width: 640px`), a Poll Management or Poll Administration card opens in a dialog instead of inline
under its row. The dialog's top is at the bottom of the site header; it covers the Tab Bar, the management head and
the list. Its height grows with the card and never shrinks while it is open, up to the screen's bottom, beyond which it
scrolls. It closes on Save, Go Live, Cancel, a confirmed Delete, Duplicate, Hide / archive, a tap outside, Escape and
Back. Unsaved edits are never lost without "Discard changes?".

At every width, the Step tabs are all drawn as clickable, with ✓ on every step whose settings are complete. The
Cancel / Save / Go Live row appears only at the bottom of the card, pinned in the phone dialog.

The approach is a small shared client script, `cardDialog.js`, for the dialog mechanics (R1–R7), and a shared
stylesheet, `card-dialog-m3.css` (R16). Both list scripts get one presenter that places the card in the dialog or the
row's panel (R8–R12). Both card scripts change the Step tabs and button row (R13–R14). There is no server change.

## Technical Context

**Language/Version**: browser JavaScript (ES2022, no framework, no bundler) and CSS; TypeScript (Node ≥ 22) only for
tests.

**Primary Dependencies**: none new. It uses the existing `fixedChrome.js` (`--fixed-chrome-height-header`),
`discardDialog.js`, the card's snackbar and the M3 token sheets.

**Storage**: N/A (page state only; see `data-model.md`).

**Testing**: Vitest with jsdom (`tests/helpers/browser.ts`), with `matchMedia`, `ResizeObserver` and element sizes
stubbed, plus the asset and contrast tests.

**Target Platform**: current mobile and desktop browsers (`inert`, `100dvh`, `position: sticky`, `ResizeObserver`).

**Project Type**: web application (Express server and static client); this feature is client-only.

**Performance Goals**: no layout work on scroll. One `ResizeObserver` callback per card size change, while the dialog
is open.

**Constraints**:
- The header stays usable, so the native `<dialog>` cannot be used (R2).
- Two copies of the list and card scripts are kept in step.
- M3 layers hold tokens only.
- No new cookie or storage key.
- `postman/openapi.json` is unchanged.

**Scale/Scope**:
- 2 new files (`cardDialog.js`, `card-dialog-m3.css`).
- 4 changed scripts (`manageList.js`, `adminList.js`, `manageCard.js`, `adminCard.js`).
- 2 pages (`manage.html`, `admin.html`).
- 4 card or phone stylesheets.
- About 6 test files.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|---|---|---|
| I. Think Before Coding | ✅ | 15 requirements findings and 1 clarification resolved. Every design choice is recorded with its alternatives (R1–R16). |
| II. Simplicity First | ✅ | One small script for the dialog, not two copies. CSS `min()` instead of resize code (R4). `inert` instead of a Tab trap (R6). No snackbar for Duplicate or Hide (R10). |
| III. Surgical Changes | ✅ | The card's save, publish and cancel code is unchanged; closing hooks onto `deps.refresh` (R9). `wizard.visited` stays for its other readers (R13). The other modals are left as they are. |
| IV. Goal-Driven Execution | ✅ | Each contract item C1–C14 maps to tests (R15) and the quickstart. |
| V. Code Quality | ✅ | Single-purpose functions (`stepComplete`, the presenter, `finishCard`). Failures keep today's on-card errors. No client logging added. |
| VI. Self-Documenting Code | ✅ | New code carries no spec or task ids. Comments point only to external docs (APG dialog pattern, MDN `inert`). |
| Security & privacy | ✅ | No new data, request, cookie or storage. Poll content reaches the DOM by the existing card code only. |
| Documentation deliverables | ✅ | README (phone behaviour) and ARCHITECTURE.md (the client's card dialog) are updated after implementation, in the last phase of `tasks.md`. |

Post-design re-check: still passes. The design adds no abstraction beyond `CardDialog`, which both pages use.

## Project Structure

### Documentation (this feature)

```text
specs/20261207-140613-POLL-CARD-MODAL/
├── plan.md              # This file
├── research.md          # R1–R16
├── data-model.md        # page state only
├── quickstart.md        # checks
├── contracts/
│   └── ui.md            # C1–C14
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
src/public/
├── cardDialog.js            # NEW: window.CardDialog (scrim, dialog, height, inert, scroll lock, history, dismissals)
├── card-dialog-m3.css       # NEW: scrim, dialog box, scroll lock, pinned footer
├── manage.html, admin.html  # load cardDialog.js (before the list script) and card-dialog-m3.css
├── manageList.js, adminList.js   # presenter (dialog or panel), dismissals, finishCard, delete/duplicate/hide closing,
│                                 #   breakpoint move, no phone auto-open, no row scrolling in the dialog
├── manageCard.js, adminCard.js   # stepComplete + buildCircles classes; buildTopFooter removed; footer last;
│                                 #   snackbar exposed as AdminCard.snackbar
├── manage-card-m3.css, admin-card-m3.css     # .is-complete / .is-incomplete replace .is-visited / .is-unvisited
└── phone-manage-m3.css, phone-admin-m3.css   # drop .wizard-footer--top rules; circle sizes keep their selectors

tests/
├── client-card-dialog.test.ts   # NEW
├── client-admin-wizard.test.ts  # circles, footer order
├── client-admin-rows.test.ts    # phone case; wide unchanged
├── m3-assets.test.ts            # card-dialog-m3.css in LAYER_ORDER and both pages
├── color-contrast.test.ts       # class name
└── phone-sheets.test.ts         # removed top-footer rules, if pinned

README.md, ARCHITECTURE.md, devScripts/COLOR-CONTRAST.md (class name)
```

**Structure Decision**: the existing single web application. Client files sit flat under `src/public/`, and tests
flat under `tests/`.

## Complexity Tracking

No constitution violations to justify.
