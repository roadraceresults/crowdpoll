---

description: "Task list for Color Contrast"
---

# Tasks: Color Contrast

**Input**: Design documents from `specs/20261120-175903-COLOR-CONTRAST/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R12), data-model.md, contracts/colors.md (C1–C14),
contracts/guardrail.md (G1–G8), quickstart.md

**Tests**: requested by the spec (FR-020, FR-021, User Story 5): each story first adds its rows to the guideline, which
`tests/color-contrast.test.ts` reads, and sees them fail before the colours change.

**Organization**: tasks are grouped by user story; each story can be implemented and tested on its own once Phase 2 is
done.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1–US5 from spec.md
- Ratios are WCAG 2.2 contrast ratios; values come from data-model.md's alias table unless a task names them

---

## Phase 1: Setup

**Purpose**: a green baseline to compare against.

- [X] T001 Run `npx tsc --noEmit` and `npm test` on the unchanged branch and note any failure that predates this feature
  (none expected), so later failures are attributable (no file changes)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: one place that sets both schemes' colours (R1), the card surface the bars and the graph lift against (R5),
and the guideline/test pair every story adds rows to (R10, R11).

**⚠️ CRITICAL**: no user story can start until this phase is complete.

- [X] T002 In `src/public/m3-tokens.css`, add a Light alias block `:root:not([data-theme="dark"]){…}` after the Light
  roles block, setting `--ink`, `--paper`, `--paper-raised`, `--line`, `--track`, `--choice-unselected`,
  `--choice-selected`, `--muted` to **today's Light values** (`#1E2422`, `#F1F3EE`, `#FFFFFF`, `#D8DCD3`, `#DDE1D6`,
  `#F1F3EE`, `#E4D3AE`, `#6B7268`) so Light is now set here with no visible change; leave the legacy `:root` blocks in
  `src/public/tabs.css`, `src/public/pollCard.css`, `src/public/site.css` untouched (C1)
- [X] T003 In `src/public/m3-tokens.css`, declare the two new aliases in both alias blocks: `--choice-edge` and
  `--on-choice-selected`, Light `var(--md-sys-color-outline)` / `#FFFFFF`, Dark `var(--md-sys-color-outline)` /
  `var(--md-sys-color-on-tertiary)` (data model); nothing reads them yet
- [X] T004 In `src/public/m3-tokens.css`, set the Dark `--paper-raised` to `var(--md-sys-color-surface-container)`
  (`#1C211D`), and in `src/public/pollCard.js` set `RESULTS_DARK_SURFACE` to `'#1C211D'`, so cards, bars and the line
  graph share one dark card colour (R2, R5)
- [X] T005 Create `COLOR-CONTRAST.md` at the project root with the G1 section headings, the **Frozen colours** table
  (G3: `Role | Light | Dark` for `--md-sys-color-primary`, `--md-sys-color-on-primary`,
  `--md-sys-color-primary-container`, `--md-sys-color-on-primary-container`, `--md-sys-color-inverse-primary`, `--moss`,
  `--moss-dark` with today's values, and a row for the Yes colour `#006120`), and an empty **Required pairs** table with
  the G2 header `Foreground | Background | Minimum | Schemes | Why`
- [X] T006 Create `tests/color-contrast.test.ts`: read `COLOR-CONTRAST.md` and `src/public/m3-tokens.css`; parse the two
  tables (G2, G3); resolve a role per scheme from the Light roles `:root{…}`, the Light alias block and the Dark block,
  following `var(--x)` one level at a time (R11), plus `--moss`/`--moss-dark` from `src/public/site.css`; compute the
  WCAG contrast ratio (comment linking https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio); emit one `it` per frozen row
  and scheme (value equals the table) and one per pair row and scheme, named `<scheme>: <fg> on <bg> ≥ <min>`; a role
  that does not resolve fails its test (G5, G6); the Yes colour row is checked against `SEMANTIC_AFFIRMATIVE_COLOR` in
  `src/public/pollCard.js`
- [X] T007 Run `npx vitest run tests/color-contrast.test.ts tests/m3-assets.test.ts` and `npm test`: frozen rows pass,
  no pair rows yet, nothing else changed; confirm `tests/m3-assets.test.ts` accepts M3 layers reading the aliases of
  `m3-tokens.css` and `--bar-*` properties (C3), and if it rejects them, record that before US1/US2 add such reads

**Checkpoint**: both schemes' aliases live in `m3-tokens.css`; the guideline drives a passing test.

---

## Phase 3: User Story 1 - A voter can see every choice and which one is picked (Priority: P1) 🎯 MVP

**Goal**: vote rows have a 3:1 edge on the card; a selected row is an amber fill ≥ 3:1 from an unselected one with a
2 px edge and its mark in the row's text colour (FR-004–FR-006, C5–C8).

**Independent Test**: quickstart "By eye" steps 2–3 in both schemes; the US1 pair rows pass.

### Tests for User Story 1

- [X] T008 [US1] Add Required-pairs rows to `COLOR-CONTRAST.md` (both schemes): `--choice-edge` on `--paper-raised` ≥ 3;
  `--choice-selected` on `--choice-unselected` ≥ 3; `--ink` on `--choice-unselected` ≥ 7;
  `--on-choice-selected` on `--choice-selected` ≥ 7; `--md-sys-color-on-surface-variant` on `--choice-unselected` ≥ 3
  (the unselected radio ring); run `npx vitest run tests/color-contrast.test.ts` and confirm the selected-fill and
  selected-label rows fail on today's values

### Implementation for User Story 1

- [X] T009 [US1] In `src/public/m3-tokens.css`, set `--choice-unselected` (Light `var(--md-sys-color-surface-container)`,
  Dark `var(--md-sys-color-surface-container-highest)`) and `--choice-selected` (Light `#643F00`, Dark
  `var(--md-sys-color-tertiary)`) in the two alias blocks (R4)
- [X] T010 [US1] In `src/public/pollCard.css`, give `.vote-row` a `box-shadow:inset 0 0 0 1px var(--choice-edge)` edge
  (inset, so row height and label position do not move, C8), kept for `.vote-row.is-compact`
- [X] T011 [US1] In `src/public/pollCard-m3.css`, for `.card-face .vote-row.is-selected` draw the edge as
  `inset 0 0 0 2px var(--choice-selected)` and set the label colour to `var(--on-choice-selected)`; for
  `.card-face .vote-row.is-selected .vote-radio` set the ring to `var(--on-choice-selected)`, its dot (`::after`) to
  `var(--on-choice-selected)`, and in multi-select the box background to `var(--on-choice-selected)` with the check
  stroke `var(--choice-selected)` (R4, C6); unselected rows keep today's `on-surface-variant` ring
- [X] T012 [US1] Confirm no vote-row rule reads a result colour or a `primary` role on a selected row (C7) by searching
  `src/public/pollCard.css`, `src/public/pollCard-m3.css`, `src/public/phone-card-m3.css` for `.vote-` rules; fix any
  phone-layout override in `src/public/phone-card-m3.css` that would hide the edge; check that a disabled vote row
  (poll closed, vote sent) keeps its edge and selected look and that its label still meets 4.5:1, or that the row is
  marked disabled to assistive technology; check whether a vote row can take keyboard focus (today it has no
  `tabindex` and no `:focus-visible` rule): if it can, add a Required-pairs row for its focus outline on
  `--choice-unselected` and on `--choice-selected` ≥ 3 to `COLOR-CONTRAST.md`
- [X] T013 [US1] Run `npx vitest run tests/color-contrast.test.ts` (US1 rows pass) and the client tests that render
  vote rows: `npx vitest run tests/client-home.test.ts tests/client-maximized.test.ts tests/client-phone-card.test.ts
  tests/client-wide-card.test.ts tests/client-remove-vote.test.ts tests/client-add-choice.test.ts
  tests/client-entered-order.test.ts`; then quickstart steps 2–3 by eye in both schemes

**Checkpoint**: voting is fixed on its own (MVP).

---

## Phase 4: User Story 2 - A reader can read every result bar in both schemes (Priority: P1)

**Goal**: every fill ≥ 3:1 on the card in both schemes by the graph's lift, tracks ≥ 1.5:1, ink 7:1 on tracks and
4.5:1 on fills, three palette entries replaced, bars and lines in the same shade (FR-007–FR-010, C9–C12).

**Independent Test**: quickstart "By eye" step 4; the G7 bar tests pass.

### Tests for User Story 2

- [X] T014 [US2] In `tests/color-contrast.test.ts`, add the G7 section: load `src/public/pollCard.js` through
  `tests/helpers/browser.ts` as `tests/client-bar-colours.test.ts` does, and for every base palette entry, Yes
  `#006120`, No `#F91010` and the creator swatches `#FFFFFF`, `#000000`, `#FFFF00`, `#E0E0E0`, `#E3E335`, in Light (card
  `#FFFFFF`) and Dark (card `#1C211D`), assert fill ≥ 3, track ≥ 1.5, ink on track ≥ 7, ink on fill ≥ 4.5, and that the
  lifted base palette has no pair closer than CIE76 ΔE 13 (data model, Palette rule); run it and confirm it fails today

### Implementation for User Story 2

- [X] T015 [US2] In `src/public/pollCard.js`, replace three `RESULTS_PALETTE_ENTRIES`: `#404040` darkslategray →
  `#8B4513` saddlebrown, `#7D7D7D` gray → `#6B8E23` olivedrab, `#FC8E45` coral → `#B8860B` darkgoldenrod, same
  positions (R6)
- [X] T016 [US2] In `src/public/pollCard.js`, derive each scheme's drawn fill with `lineColorOn(stored, card)`
  (`#FFFFFF` Light, `RESULTS_DARK_SURFACE` Dark) inside the per-colour derivation (`barColorsFor`,
  `darkBarColorsFor`), and expose it per row as `--bar-fill` / `--bar-fill-dark` set in `renderPollResults` next to
  `--bar-track`; the stored colour, the offset and Yes/No detection stay as they are (R5, C11)
- [X] T017 [US2] In `src/public/pollCard.js`, compute each track as the drawn fill mixed with the card at the largest
  tint ≤ `RESULTS_TRACK_TINT` (Light, mixed with white) / `RESULTS_DARK_TRACK_TINT` (Dark, mixed with the dark card),
  stepping down by 0.05, that reaches 1.5:1 against the card; keep `darkShadeOf` / `lightShadeFor` for its ink (R8)
- [X] T018 [US2] In `src/public/pollCard.js`, change `inkOnFillFor` to take the drawn fill and return the
  `TEXT_ON_FILL_OVERRIDES` entry only when it contrasts ≥ 4.5:1 with that fill, else black or white by higher contrast;
  update the override keys for the replaced entries (remove `#7D7D7D`, `#404040`, `#FC8E45`; add none) (R7)
- [X] T019 [US2] Today `src/public/pollCard.js` sets `fill.style.background = color` (the stored colour, both schemes;
  in the rebuild and the in-place update) and `copy.style.color = inkOnFill` in `syncInkOnFill` (Light ink, both
  schemes). Replace both inline colours with row custom properties set in `applyBarColors` — `--bar-fill`,
  `--bar-fill-dark`, `--bar-ink-on-fill`, `--bar-ink-on-fill-dark` — and in `src/public/pollCard-m3.css` draw
  `.result-fill` with `var(--bar-fill)` and `.result-ink-on-fill > *` with `var(--bar-ink-on-fill)`, each switched to its
  `-dark` twin under `:root[data-theme="dark"]`, as `.result-row` already does for the track (C9)
- [X] T020 [US2] Check that `src/public/lineGraph.js` gives each line `lineColorOn(stored, surface)` with the computed card
  colour `#1C211D` in Dark and `#FFFFFF` in Light, matching `--bar-fill` / `--bar-fill-dark` for the same choice (C10):
  check the surface `surfaceHex()` finds in the grid card, the maximized card and the phone layout, in both schemes; if
  any differs from the card colour, pass the card colour (`#FFFFFF` / `RESULTS_DARK_SURFACE`) to `lineColorOn`
  explicitly instead of the computed background
- [X] T021 [P] [US2] Update `tests/client-bar-colours.test.ts` to the new derivation: per-fill tints, the dark card
  `#1C211D`, the on-fill ink rule, the three palette entries and their names (FR-021)
- [X] T022 [P] [US2] Update `tests/client-line-colors.test.ts` to the new palette entries and dark card `#1C211D`, and add
  a test that a choice's line colour equals its bar's drawn fill in each scheme (C10)
- [X] T023 [P] [US2] Update the palette block expectations in `tests/poll-card-assets.test.ts` to the new entries
- [X] T024 [US2] Run `npx vitest run tests/color-contrast.test.ts tests/client-bar-colours.test.ts
  tests/client-line-colors.test.ts tests/poll-card-assets.test.ts`; then quickstart step 4 by eye in both schemes

**Checkpoint**: results are legible in both schemes on their own.

---

## Phase 5: User Story 3 - Cards and other options stand out on every page (Priority: P2)

**Goal**: page/card tone step, card border in `[1.5, 3)` against both, muted text ≥ 4.5:1, other controls listed and
passing (FR-011, FR-016, C4, C13).

**Independent Test**: quickstart "By eye" steps 1 and 5; the US3 pair rows pass.

### Tests for User Story 3

- [X] T025 [US3] Add Required-pairs rows to `COLOR-CONTRAST.md` (both schemes): `--line` on `--paper-raised` `1.5–<3`;
  `--line` on `--paper` `1.5–<3`; `--ink` on `--paper` ≥ 4.5; `--muted` on `--paper` ≥ 4.5; `--muted` on
  `--paper-raised` ≥ 4.5; `--md-sys-color-on-surface-variant` on `--paper` ≥ 4.5 (inactive tab text);
  `--md-sys-color-primary` on `--paper` ≥ 3 (active tab text and indicator); `--md-sys-color-on-surface-variant` on
  `--paper-raised` ≥ 3 (radio and checkbox rings); `--md-sys-color-outline` on `--paper-raised` ≥ 3 (admin search
  border); for the admin list rows (research R9): `--md-sys-color-on-surface-variant` on `--paper-raised` and on
  `--md-sys-color-surface-container` ≥ 4.5, `--md-sys-color-on-secondary-container` on
  `--md-sys-color-secondary-container` ≥ 4.5, `--md-sys-color-primary` on `--paper-raised` and on
  `--md-sys-color-surface-container` ≥ 3 (focus outline); teach the parser the `1.5–<3` range (G2); run and confirm the
  `--line` rows fail today

### Implementation for User Story 3

- [X] T026 [US3] In `src/public/m3-tokens.css`, set `--paper` (Light `#E5EAE2`, Dark `#0A0E0B`), `--line` (Light
  `#A3ABA2`, Dark `#4A524B`), the Light `--muted` to `var(--md-sys-color-on-surface-variant)` and the Light `--track` to
  `var(--md-sys-color-surface-container-highest)` (R2, R3, data model)
- [X] T027 [US3] Search `src/public/*.css` for page backgrounds that use `--md-sys-color-surface` instead of `--paper`
  (body, header, tab bar, footer) and point them at `--paper` where they draw the page, so the page tone is uniform
  (C4); leave dialogs and menus on their roles
- [X] T028 [US3] Run `npx vitest run tests/color-contrast.test.ts`; then quickstart steps 1 and 5 by eye on the home
  grid, search, Settings, Profile, admin, login, Privacy and Terms in both schemes, and add a pair row for any control
  found below its minimum, fixing its rule in its M3 layer

**Checkpoint**: every page has the new tones.

---

## Phase 6: User Story 4 - The brand stays the same (Priority: P2)

**Goal**: greens, green icons and logo unchanged (FR-012–FR-014, C2, C14).

**Independent Test**: frozen-colour tests pass; quickstart step 6.

- [X] T029 [US4] Add Required-pairs rows to `COLOR-CONTRAST.md`: `--md-sys-color-primary` on `--paper-raised` ≥ 3 (both
  schemes: icons stay legible on the new card) and confirm the frozen rows from T005 still pass
- [X] T030 [US4] Confirm with `git diff main -- src/public/header-tab-bar-m3.css src/public/*.svg` that the logo artwork
  and its Dark substitution rules are unchanged, and that no `--md-sys-color-primary*` or `--moss*` value changed in
  `src/public/m3-tokens.css`, `src/public/site.css`, `src/public/tabs.css`, `src/public/pollCard.css`; confirm with
  `git diff main -- src/public/colorScheme.js` that the scheme logic is unchanged (no device appearance read, no third
  scheme; FR-017); quickstart step 6 by eye

**Checkpoint**: brand unchanged, proven by the tests.

---

## Phase 7: User Story 5 - A future change cannot silently undo the contrast (Priority: P3)

**Goal**: the guideline is complete and referenced; the test catches a regression (FR-018–FR-020, G1–G8).

**Independent Test**: quickstart "Guardrail proof".

- [X] T031 [US5] Complete `COLOR-CONTRAST.md`: purpose and standard (WCAG 2.2 AA, house rules 7:1 on tracks and vote
  rows, 4.5:1 on fills, 1.5:1 tracks and card border), **Result colours** (the data model's derivation in prose),
  **Techniques** (the five levers), **Change log** (before → after for every changed alias and the three palette
  entries) (G1)
- [X] T032 [US5] Add the G4 line to `CLAUDE.md` under *Cross-feature invariants*: a colour change keeps every pair and
  frozen colour of `COLOR-CONTRAST.md`, checked by `tests/color-contrast.test.ts`
- [X] T033 [US5] Run the quickstart Guardrail proof (three temporary edits to `src/public/m3-tokens.css`), confirm each
  fails with the pair or colour named, and revert each

**Checkpoint**: the level reached is protected.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T034 [P] Update `ARCHITECTURE.md`: where the scheme colours are set (`m3-tokens.css` alias blocks), the result-colour
  derivation (lift, track, ink), and a pointer to `COLOR-CONTRAST.md` (constitution, Documentation Deliverables)
- [X] T035 [P] Add this feature's decisions to `CLAUDE_COMPLETE.md` (the CLAUDE.md plan block's "easy to get wrong"
  list) 
- [X] T036 Run `npx tsc --noEmit`, `npm test` and `npm run build` then `npm run test:built` (the obfuscated client must
  pass the same client suites)
- [ ] T037 Run the whole of `quickstart.md`, including step 7 (show the tester), and record the outcome in
  `specs/20261120-175903-COLOR-CONTRAST/quickstart.md` under a "Results" heading
- [X] T038 (TWEAK02) A grid card lifts while a mouse is over it or a finger presses it: `is-lifted` on `.card-viewport`
  from pointer handlers in `src/public/pollCard.js`, styled in `src/public/pollCard-m3.css` (4 px, elevation 3, the
  outline border in Dark); tests in `tests/client-maximized.test.ts`
- [X] T039 (TWEAK03) A lifted card's edge grows from 1 px to 4 px in `--card-lift-edge` with a `--card-lift-glow` glow,
  then fades (`.card-face::after`, `cardEdgeGrow` in `src/public/pollCard-m3.css`; aliases in `src/public/m3-tokens.css`;
  a Required pair in `COLOR-CONTRAST.md`); tests in `tests/client-maximized.test.ts`
- [X] T040 (TWEAK04) The lifted card's edge, once at 4 px, steps down through 3, 2 and 1 px and goes, its glow
  following (`cardEdgeGrow`, 1.5s ease-in-out, in `src/public/pollCard-m3.css`); test in `tests/client-maximized.test.ts`
- [X] T041 (TWEAK05) A card returned from the maximized view to its own tab's grid is scrolled into view
  (`revealCard` in `src/public/tabs.js` `restore`; `scroll-margin-top` in `src/public/pollCard-m3.css`) and plays the
  lift once (`replayLift` in `src/public/pollCard.js`); tests in `tests/client-maximized.test.ts`
- [X] T042 (TWEAK06) The page background's two glows take their colour and strength per scheme, and their size and
  centre, from `--page-glow-*` tokens in `src/public/m3-tokens.css` (`:root .page-decor`), at today's values; test in
  `tests/m3-assets.test.ts`
- [X] T043 (TWEAK07) The header and the Tab Bar take their colours from `--header-*` and `--tab-*` tokens set per
  scheme in `src/public/m3-tokens.css`, starting as the roles they replaced; wired in `header-fixed-m3.css`,
  `header-tab-bar-m3.css` and `single-column-m3.css`; the Tab Bar's Required pairs in `COLOR-CONTRAST.md` move to the
  tokens; tests in `tests/m3-assets.test.ts`, `tests/header-fixed-sheet.test.ts`, `tests/phone-sheets.test.ts`
- [X] T044 (TWEAK08) Two horizontal glows over the header, one from each edge of the window, drawn by
  `#site-header::before` in `src/public/header-fixed-m3.css` from `--header-glow-left-*` and `--header-glow-right-*`
  (colour and strength per scheme, `at` and `size` shared, in `src/public/m3-tokens.css`); test in
  `tests/m3-assets.test.ts`
- [X] T045 (TWEAK09) The header's glows run through the Tab Bar and the narrow-screen strip under it as one band:
  `--header-glows` in `src/public/m3-tokens.css`, drawn by `#site-header::before`, `.tab-bar-wrap::after` (with the Tab
  Bar's line on top) and `.tab-bar-wrap::before` in `src/public/header-fixed-m3.css`; tests in `tests/m3-assets.test.ts`
  and `tests/header-fixed-sheet.test.ts`
- [X] T046 (TWEAK10) The header's glow layer is `position:fixed`, the window's width and the header's height
  (`--fixed-chrome-height-header`), so it no longer widens the header's scroll width and `headerFit.js` stops hiding the
  Search field; `src/public/header-fixed-m3.css`; tests in `tests/header-fixed-sheet.test.ts` and `tests/m3-assets.test.ts`
- [X] T047 (TWEAK11) The header's wordmark has a transparent ground in both schemes (its light fills, already
  transparent in Dark, made transparent in `src/public/header-tab-bar-m3.css`); the Home, Watching and Search tab icons
  sit in the same `#8093a7` circle as the others in `src/public/index.html`, their glyph in `color="#e8edf2"` mapped to
  `--paper` / `--tab-bar-background`; tests in `tests/tab-bar-assets.test.ts`
- [X] T048 (TWEAK12) The Home tab icon's house is a solid shape in the circle's light colour, with its door cut
  through, 25% larger (scale 0.75); `src/public/index.html`; test in `tests/tab-bar-assets.test.ts`
- [X] T049 (TWEAK13) The header's Search field and the Search tab's field take a poll card's border,
  `1px solid var(--line)`, in `src/public/header-tab-bar-m3.css` and `src/public/single-column-m3.css`; test in
  `tests/m3-assets.test.ts`
- [X] T050 (TWEAK14) A result bar's track tint is a lever: `--bar-track-tint` (90%) and `--bar-track-tint-dark`
  (80%) in the shared `:root` of `src/public/m3-tokens.css`, read once by `src/public/pollCard.js` (`trackTintFromCss`,
  the constants as fallback) as the most card colour a track may hold; `tests/color-contrast.test.ts` derives the bars
  with the tokens' values and checks `pollCard.js` read them
- [X] T051 (TWEAK15) A result bar's track contrast with the card is a lever: `--bar-track-contrast` and
  `--bar-track-contrast-dark` (1.5) in `src/public/m3-tokens.css`, read once by `src/public/pollCard.js`
  (`trackContrastFromCss`, `RESULTS_TRACK_TARGET_CONTRAST` as fallback); `tests/color-contrast.test.ts` checks each track
  against the token's ratio
- [X] T052 (TWEAK16) On phones the card title runs under the Share, Watch and Maximize icons from its second line:
  `src/public/phone-card-m3.css` no longer sets the title float's `height:36px` (one phone title line is 35px), so the
  shared one-line `1lh` applies; `tests/phone-sheets.test.ts` checks the phone float sets no height of its own
- [X] T053 (TWEAK17) A poll card's title, subtitle and top-right icons are a section of their own, closed by a 2px
  `var(--line)` rule from edge to edge (`.question-wrap` in `src/public/pollCard-m3.css`, reaching over the face's 22px
  side padding; not on card-shell pages); the phone sheet's own `.question-wrap` margin is removed;
  `tests/m3-assets.test.ts` checks the rule and the padding it matches
- [X] T054 (TWEAK18) The header's Search field and the Search tab's field are filled from one token,
  `--search-field-background` (was `--header-search-background`; the Search tab's field took `--md-sys-color-surface`), set
  per scheme in `src/public/m3-tokens.css` and used by `header-tab-bar-m3.css` and `single-column-m3.css`;
  `tests/m3-assets.test.ts` checks both uses; `COLOR-CONTRAST.md` Techniques item 8 and the Change log
- [X] T055 (TWEAK19) The Search tab's field matches the header's Search field: the header's magnifier as a submit button
  (`.search-icon-btn`) first in `#searchTabForm` (`src/public/index.html`), fully rounded with the header's padding and gap
  (`single-column-m3.css`), 48px magnifier in the phone layout (`phone-m3.css`); tests in
  `tests/client-search-tab-field.test.ts` and `tests/m3-assets.test.ts`
- [X] T056 (TWEAK20) The page glows no longer tint the footer: `.site-footer` in `src/public/footer-m3.css` is
  `position:relative; z-index:1`, above `.page-decor` (fixed, z-index 0) as `.page` is; `tests/client-footer.test.ts`
  checks it; `COLOR-CONTRAST.md` Techniques item 7
- [X] T057 (TWEAK21) The filled icon buttons share `--icon-button-background` in `src/public/m3-tokens.css` (`#C0D2C8` in
  Light, `var(--md-sys-color-secondary-container)` in Dark): `--tab-refresh-background` (Refresh), `.back-arrow`
  (`back-arrow-m3.css`) and `.vote-bar .icon-btn` (`phone-card-m3.css`); `--md-sys-color-secondary-container` keeps
  `#D1E8D5` for chips, tonal buttons and pressed segments; a Required pair for the glyph on it (3:1) in
  `COLOR-CONTRAST.md`, with Techniques item 8 and a Change log row; tests in `tests/m3-assets.test.ts` and
  `tests/back-arrow-sheet.test.ts`
- [X] T058 (TWEAK22) The base palette is the reviewed original again (darkslategray `#404040`, gray `#7D7D7D`, coral
  `#FC8E45` back in their places) in `src/public/pollCard.js`, and `src/polls/barPalette.ts` holds it as `RESULTS_PALETTE`
  with `BAR_PALETTE` = Yes (`#006120`) and No (`#F91010`) followed by it; `tests/bar-palette.test.ts` keeps the two files
  in step; the admin, poll-save and wizard tests follow the new creator palette; `COLOR-CONTRAST.md` Result colours and
  Change log. Open: the replacements for coral, darkslategray and gray (TWEAK22's options)
- [X] T059 (TWEAK25) The palette tests follow the list instead of pinning it: `tests/bar-palette.test.ts` checks the
  automatic colours are unique and not Yes or No, `BAR_PALETTE` is Yes, No and the list, and `pollCard.js` holds the same
  list in the same order however its entries are written; `tests/color-contrast.test.ts` reads the base palette against
  `RESULTS_PALETTE`; `tests/client-admin-wizard.test.ts` takes the swatches from `BAR_PALETTE`; the `pollCard.js` comment
  and `COLOR-CONTRAST.md` no longer give a count
- [X] T060 (TWEAK26) Palette names are the nearest CSS named colours (maroon, mediumvioletred, darkcyan, mediumorchid,
  olive), in `src/public/pollCard.js` and `src/polls/barPalette.ts`, now in the same order; a Dark palette,
  `RESULTS_PALETTE_ENTRIES_DARK` (a copy of the Light list), with `darkTwinOf` used by `darkBarColorsFor` and by
  `lineGraph.js` in Dark; tests in `tests/bar-palette.test.ts` and `tests/color-contrast.test.ts`; `COLOR-CONTRAST.md`
  Result colours
- [X] T061 (TWEAK27, temporary) Every bar is drawn half filled while the palettes are chosen: `PALETTE_PREVIEW_HALF_FILL`
  in `src/public/pollCard.js` (`setFillWidth`); remove it, and this task, once the palettes are final;
  `tests/bar-palette.test.ts` fails while it is on. Turned off 2026-11-24 (`false`): bars show their real share again;
  the switch stays in the code, off, until it is removed
- [X] T062 (TWEAK28) The Dark palette is paired with the Light one by position, the stored Light hex naming the position:
  Yes and No get Dark twins (`SEMANTIC_AFFIRMATIVE_COLOR_DARK`, `SEMANTIC_NEGATIVE_COLOR_DARK` in `src/public/pollCard.js`);
  the Dark list gets CSS names; `src/polls/barPalette.ts` holds the same Dark list (`RESULTS_PALETTE_DARK`,
  `BAR_PALETTE_DARK`) and `/api/config` serves each picker colour with its `darkHex` (`SERVED_BAR_PALETTE`,
  `postman/openapi.json`); the admin swatches show `--swatch-dark` in Dark (`adminCard.js` `paintSwatch`,
  `admin-card-m3.css`); tests in `tests/bar-palette.test.ts`, `tests/color-contrast.test.ts`,
  `tests/client-admin-wizard.test.ts`
- [X] T063 (TWEAK29) White text on seven Dark colours: Yes `#00872C`, No `#EC0606`, mediumvioletred `#D900B6`, royalblue
  `#006EFE`, mediumorchid `#C434C4`, chocolate `#C84F00`, olivedrab `#4F8400` (darkened until white reaches 4.5:1) in
  `src/public/pollCard.js` and `src/polls/barPalette.ts`, each listed with white in `TEXT_ON_FILL_OVERRIDES`;
  mediumspringgreen `#02F2A4` left as it was, with black text; test in `tests/color-contrast.test.ts`
- [X] T064 (TWEAK30) A selected vote row is drawn in its choice's bar colours from the front face: `renderVotingOptions`
  in `src/public/pollCard.js` sets `--bar-fill`, `--bar-ink-on-fill` and their `-dark` twins from `resultColors()`;
  `src/public/pollCard-m3.css` `--vote-selected-fill` / `--vote-selected-ink` (amber when a row has no bar colour);
  test in `tests/client-wide-card.test.ts`; `COLOR-CONTRAST.md` house rules
- [X] T065 (TWEAK31) White text on No and olive in Light: No `#F91010` → `#EC0606`, olive `#817F26` → `#7B7924` in
  `src/public/pollCard.js` and `src/polls/barPalette.ts`, listed with white in `TEXT_ON_FILL_OVERRIDES`; the tests'
  `#F91010` became `#EC0606`; test in `tests/color-contrast.test.ts`
- [X] T066 (TWEAK33) A card's notes and their Read more button are filled with `--poll-notes-background` (`#E0E0E0` in
  Light, `--md-sys-color-surface-container-low` in Dark) in `src/public/m3-tokens.css` and `src/public/pollCard-m3.css`;
  Read more keeps its previous fill on hover; the button reads "Read more..." without the chevron (`src/public/pollCard.js`);
  two Required pairs in `COLOR-CONTRAST.md`; test in `tests/client-poll-notes.test.ts`
- [X] T067 (TWEAK34) A wide card's notes show up to two and a half lines: three clamped lines, the last cut to half
  its width when the notes overflow (`is-clipped`, the `.poll-notes-cut` float in `src/public/pollCard-m3.css`; the
  phone keeps one full line); the notes HTML moves into `.poll-notes-body`; a click anywhere in the notes opens the
  maximized notes, as Read more does (`src/public/pollCard.js`); tests in `tests/client-poll-notes.test.ts` and
  `tests/client-wide-card.test.ts`
- [X] T068 (TWEAK35, TWEAK36) The CrowdPoll green shades, 5% to 100% of `#2C6A46`, are written once as
  `--crowdpoll-green-*-percent` in `src/public/m3-tokens.css` and once as `CROWDPOLL_GREEN_*_PERCENT` in
  `src/brandColors.ts` (the emails); the roles and rules that used a nearby green name the chosen shade by `var()`
  (`m3-tokens.css`, `site.css`, `pollCard.css`), the email's header, button and footer rule use the server constants
  (`src/email/templates.ts`, fixture updated), `#F7F8F5` button text becomes white; the Google borders, the email's
  grey text and the legacy palettes keep theirs; `COLOR-CONTRAST.md` CrowdPoll green shades and Change log; tests in
  `tests/color-contrast.test.ts` and `tests/m3-assets.test.ts`
- [X] T069 (TWEAK37) A stored colour outside the creator's palette is ignored: `manualColorOf` in
  `src/public/pollCard.js` keeps only palette colours (the text colours listed for legacy colours only are removed);
  `src/polls/lineGraph.ts` sends null for it; the wizard opens it on Automatic and loses its extra swatch
  (`src/public/adminCard.js`); `src/polls/service.ts` saves it as Automatic when it comes back, and still refuses any
  other colour outside the palette; `postman/openapi.json`; FR-010, C11; tests in `tests/polls-colors.test.ts`,
  `tests/client-admin-wizard.test.ts`, `tests/client-bar-colours.test.ts`, `tests/line-graph-route.test.ts`,
  `tests/client-admin-info.test.ts` and `tests/color-contrast.test.ts`
- [X] T070 (TWEAK38) The legacy palettes of `src/public/pollCard.css`, `src/public/site.css` and `src/public/tabs.css` name
  CrowdPoll greens: `--moss` and `--moss-dark` are 100%, `--line` and `--track` 20%; the `--moss` fallbacks in
  `site.css` go; the Frozen colours rows of `--moss` (Light) and `--moss-dark` (both) become `#2C6A46` in
  `COLOR-CONTRAST.md`, with a Change log entry; `research.md` R1 notes it; `tests/color-contrast.test.ts` checks it
- [X] T071 (TWEAK39) Eight Light roles in `src/public/m3-tokens.css` take a CrowdPoll green or black:
  `primary-container` 40%; `on-primary-container`, `secondary`, `on-secondary-container`, `on-surface-variant` 100%;
  `inverse-primary` 50%; `on-surface` and `inverse-surface` `#000000`; Dark unchanged; the Frozen rows of the three
  Frozen roles follow in `COLOR-CONTRAST.md`, with a Change log entry; `tests/color-contrast.test.ts` checks it
- [X] T072 (TWEAK40) `src/public/pollCard.css` loses the `body.card-demo-page` rules, which no page of the site uses
  (they came from the standalone demo in `requirements/pollUserInterface/`); `tests/poll-card-assets.test.ts` checks it
- [X] T073 (TWEAK41) The Live link's three bars in `src/public/pollCard.css` are `#0000FF`, `#EC0606` (the No colour) and
  `#006120` (the Yes colour); `tests/poll-card-assets.test.ts` checks it
- [X] T074 (TWEAK43) The brand icon and word mark take the Yes and No colours: figures `#006120` and `#EC0606`, bubble
  `#FFFFFF` with a `#000000` outline; "Crowd" and "™" `#000000`, "Poll" `#EC0606`, ".vote" `#838B86`, no ground
  (`src/public/app.js`, `og-logo.svg`, `favicon.svg`; `favicon.ico`, `email-logo.png`, `og-image.png` remade by
  `devScripts/favicon-ico.ts`); `header-tab-bar-m3.css` section 8; tests in `tests/client-header-fit.test.ts`,
  `tests/pages.test.ts`, `tests/tab-bar-assets.test.ts`
- [X] T075 (TWEAK44) The word mark's ".vote" is `#505450` (`src/public/app.js`); `tests/tab-bar-assets.test.ts` follows
- [X] T076 (TWEAK45) The notes' button reads "read more..." and, whenever it shows, sits in the cut half of the notes'
  last line (`src/public/pollCard.js` `decideNotesMore`, `src/public/pollCard-m3.css`; the phone keeps it beside its one
  line, `src/public/phone-card-m3.css`); on hover it is filled with the 100% CrowdPoll green, white text (6.45:1);
  `tests/client-poll-notes.test.ts`, `COLOR-CONTRAST.md` Change log
- [X] T077 (TWEAK46) The notes' "read more..." text is the notes' size (`--md-sys-typescale-body-medium-size`, 14px, 18px
  on a phone) in `src/public/pollCard-m3.css` and `src/public/phone-card-m3.css`; `tests/client-poll-notes.test.ts`
- [X] T078 (TWEAK47) Hovering anywhere in a card's notes (all of which open them) lights "read more..." in the 100%
  CrowdPoll green with white text (`.card-face .poll-notes:hover .poll-notes-more`, `src/public/pollCard-m3.css`);
  `tests/client-poll-notes.test.ts`, `COLOR-CONTRAST.md` Change log
- [X] T079 (TWEAK48) A wide card's notes box is 2px taller (bottom padding 4px → 6px) and "read more..." sits 2px lower
  (`bottom:4px` → `2px`) in `src/public/pollCard-m3.css`; `tests/client-poll-notes.test.ts`
- [X] T080 (TWEAK50) The flip-back icon centres its page, not the page and arrow: viewBox x `-143` → `-234.5` in the
  three copies (`src/public/pollCard.js` `.top-back-btn` and `.back-btn`, `src/public/index.html` `.vote-bar-back`); its
  mirror image, flipping the other way, is saved as `src/public/flip-to-ballot.svg`, not yet used by a page;
  `tests/phone-sheets.test.ts`
- [X] T081 (TWEAK51) The long maximized ballot's top row has no divider (`hr.top-divider` removed from `src/public/pollCard.js`
  and `src/public/pollCard-m3.css`) and a 12px bottom margin, so its Cast button sits 16px from the title's rule and
  16px from the first bar; `tests/client-maximized.test.ts`; VOTING-CENTER-UI V16 and FR-018, `CLAUDE_COMPLETE.md`
- [X] T082 (TWEAK53) On a phone the card's flip-back glyph fills its 48px button (`src/public/phone-card-m3.css`; it was
  28px, the size of the other icon buttons); `tests/phone-sheets.test.ts`
- [X] T083 (TWEAK54) On a phone a grid card is as tall as the face it shows: the face turned away is taken out of the
  flow (`src/public/phone-card-m3.css`, as the maximized card already does), so the results side no longer keeps the
  ballot's extra height as a gap above "Cast Your Vote"; `tests/phone-sheets.test.ts`
- [X] T084 (TWEAK55) The unseen amber selected-row colours are removed: `--choice-selected` and `--on-choice-selected`
  from `src/public/m3-tokens.css` and `src/public/pollCard.css` (with its overridden `.vote-row.is-selected` rule), the
  fallbacks in `src/public/pollCard-m3.css`, and their two Required pairs in `COLOR-CONTRAST.md`; contract C6 and
  `data-model.md` describe the bar colours; `tests/client-wide-card.test.ts`
- [X] T085 (TWEAK56) The ballot: "You may select more than one choice." sits at the left, in italics; the foot (count,
  anonymity, ballot rules) is italic and, in Light, the 100% CrowdPoll green (`src/public/pollCard-m3.css`); a Light
  unselected row is the 5% green (`--choice-unselected` in `src/public/m3-tokens.css`); `tests/poll-card-assets.test.ts`
- [X] T086 (TWEAK57) The ballot's Cast buttons are as wide as their own labels ("Cast this vote" / "Cast these votes",
  "Remove vote"; `BALLOT_WIDTH_LABELS` in `src/public/pollCard.js`), so "Cast these votes" no longer shrinks; the
  front's "Cast Your Vote" keeps its width; VOTING-CENTER-UI R11 and V5; `tests/client-home.test.ts`,
  `tests/client-remove-vote.test.ts`, `tests/poll-card-assets.test.ts`
- [X] T087 (TWEAK58) In Light the card front's foot (count, "You voted", vote notice, listed-because) is the 100%
  CrowdPoll green, one rule with the ballot's foot (`src/public/pollCard-m3.css`); `tests/poll-card-assets.test.ts`
- [X] T088 (TWEAK60) A poll card's title (grid and maximized) is Oswald 500 at -0.040em (TWEAK61): `oswald-latin.woff2`,
  `oswald-latin-ext.woff2` and `OFL-oswald.txt` committed under `src/public/fonts/` with their `@font-face` in
  `fonts.css`; tokens `--crowdpoll-card-title-font` / `-weight` / `-tracking` in `src/public/m3-tokens.css`, used by
  `.card-viewport:not(.card-shell-viewport) .card-face .question` in `src/public/pollCard-m3.css`; `tests/m3-assets.test.ts`
- [X] T089 (TWEAK62) The title weight is 450 (the developer's edit); a poll card's subtitle is Oswald 250 at -0.04em:
  tokens `--crowdpoll-card-subtitle-font` / `-weight` / `-tracking` in `src/public/m3-tokens.css`, used by
  `.card-viewport:not(.card-shell-viewport) .card-face .subtitle` in `src/public/pollCard-m3.css`; `tests/m3-assets.test.ts`
- [X] T090 (TWEAK63) A poll's notes are set in Source Serif 4 (a reading serif like the New York Times's): the variable
  font's latin and latin-ext `woff2` and `OFL-source-serif-4.txt` committed under `src/public/fonts/` with their
  `@font-face` in `fonts.css`; tokens `--crowdpoll-notes-font` / `-weight` in `src/public/m3-tokens.css`, used by
  `.card-face .poll-notes` and `.maximized-notes` in `src/public/pollCard-m3.css`; read more keeps the sans;
  `tests/m3-assets.test.ts`
- [X] T091 (TWEAK64) Notes weight 300 (`--crowdpoll-notes-weight`) and subtitle tracking -0.1em
  (`--crowdpoll-card-subtitle-tracking`) in `src/public/m3-tokens.css`; `tests/m3-assets.test.ts`
- [X] T092 (TWEAK65) The subtitle tracking is back to -0.04em (TWEAK64's -0.1em was meant for the notes); the notes
  take `--crowdpoll-notes-tracking:-0.01em` (`src/public/m3-tokens.css`) in `.card-face .poll-notes` and
  `.maximized-notes` (`src/public/pollCard-m3.css`); `tests/m3-assets.test.ts`
- [X] T093 (TWEAK66) The notes are one step smaller: `--crowdpoll-notes-size` 13px (phone 16px) for a card's preview
  and `--crowdpoll-notes-large-size` 15px (phone 18px) for the maximized notes (`src/public/m3-tokens.css`,
  `src/public/pollCard-m3.css`); line heights and read more unchanged; `tests/m3-assets.test.ts` checks the
  developer-tuned weight and tracking tokens by shape, not value
- [X] T094 (TWEAK67) On a phone a card's notes show a line and a half, not one line: two lines with the wider cards'
  half-line cut, and read more right-aligned on the second line, a one-line pill with its 8px halo
  (`src/public/phone-card-m3.css`); `tests/client-poll-notes.test.ts`
- [X] T095 (TWEAK68) Menu font tokens for the coming menu redesign: `--crowdpoll-menu-font` ('Inter', the committed
  sans, a stand-in for the New York Times's Franklin), `--crowdpoll-menu-weight` 500 and `--crowdpoll-menu-tracking` 0
  in `src/public/m3-tokens.css`; no rule reads them yet; `tests/m3-assets.test.ts`
- [X] T096 (TWEAK69) The site's sans is Inter: `--md-sys-typescale-font` in `src/public/m3-tokens.css`; Google's
  sign-in button keeps Roboto for its branding (`--crowdpoll-google-button-font`, `.oauth-google` in
  `src/public/card-shell-m3.css`), so the Roboto files stay; `README.md`; `tests/m3-assets.test.ts`
- [X] T097 (TWEAK70) The site's sans is Barlow Condensed, on trial in place of Inter: its 400, 500, 600 and 700 weights
  (latin, latin-ext) and `OFL-barlow-condensed.txt` committed under `src/public/fonts/` with their `@font-face` in
  `fonts.css`; `--md-sys-typescale-font` in `src/public/m3-tokens.css`; Google's button keeps Roboto; the legacy
  sheets' literal Inter (footer, legal pages, sign-in hints) and the menu token are unchanged; `README.md`;
  `tests/m3-assets.test.ts`
- [X] T098 (TWEAK71) A poll card's subtitle is `--md-sys-color-on-surface` (black in Light, the light on-surface
  in Dark) in `src/public/pollCard-m3.css`; `COLOR-CONTRAST.md` Change log; `tests/m3-assets.test.ts`
- [X] T099 (TWEAK72) Both faces' foot rows are `--md-sys-color-on-surface` in both schemes (black in Light, the 20%
  CrowdPoll green in Dark), one rule in `src/public/pollCard-m3.css`; `COLOR-CONTRAST.md` Change log;
  `tests/poll-card-assets.test.ts`
- [X] T100 (TWEAK73) Dark `--md-sys-color-on-surface` is `#FFFFFF` in `src/public/m3-tokens.css` (the text that reads
  it, `--ink` and `--header-text`, in white); `COLOR-CONTRAST.md` Change log; `tests/color-contrast.test.ts`
- [X] T101 (TWEAK75) Secondary text, the Tab Bar's other tabs (`--tab-text`) and the single-column More tab and menu
  items are `--md-sys-color-on-surface` in `src/public/pollCard-m3.css`, `card-shell-m3.css`, `line-graph-m3.css`,
  `empty-tab-line-m3.css`, `admin-search-m3.css`, `single-column-m3.css` and `m3-tokens.css`; `COLOR-CONTRAST.md`
  (the even admin row's Required pair, Change log); `tests/m3-assets.test.ts`
- [X] T102 (TWEAK78) The Tab Bar's open-tab underline is as wide as the tab, 5 px tall with 5 px top corners, at every
  width: `src/public/header-tab-bar-m3.css` (`left:0; right:0`), the insets in `single-column-m3.css`, `phone-m3.css`
  and `phone-admin-m3.css` removed; the phone card's extras tabs unchanged; `tests/phone-sheets.test.ts`,
  `tests/single-column-sheets.test.ts`
- [X] T103 (TWEAK79) A tab icon's light stroke (`stroke="#e8edf2"`, the Your Votes tick) is `--paper`, and
  `--tab-bar-background` in the Tab Bar, as the light fills are, in `src/public/header-tab-bar-m3.css`;
  `COLOR-CONTRAST.md` Change log; `tests/tab-bar-assets.test.ts`
- [X] T104 (TWEAK80) Five Dark roles as CrowdPoll shades in `src/public/m3-tokens.css`: `primary` 50%,
  `primary-container` and `secondary-container` 100%, `on-primary-container` 20%, `outline-variant` 90% (`--line`
  kept, its 1.5 to under 3:1 card-border pairs allow no shade);
  the left header glow follows `primary`; the overridden first set of Dark page glows removed; `COLOR-CONTRAST.md`
  Frozen colours and Change log; `tests/color-contrast.test.ts`; `tests/m3-assets.test.ts` (also brought in line with
  the developer's Tab Bar, header and page-glow token edits)
- [X] T105 (TWEAK85) `--moss` retired: the shell cards' and the maximize button's focus outlines in
  `src/public/site.css` are `3px solid var(--md-sys-color-secondary)`; `.avatar-icon:hover` removed; `--moss` removed
  from `site.css`, `pollCard.css`, `tabs.css` and `m3-tokens.css`; `COLOR-CONTRAST.md` (Frozen row, Change log),
  `ARCHITECTURE.md`, `CLAUDE_COMPLETE.md`, `data-model.md`; `tests/color-contrast.test.ts`
- [X] T106 (TWEAK86) `--moss-dark` retired: its uses in `src/public/site.css` (header button hover) and
  `src/public/tabs.css` (legacy active tab and pill text) name `--crowdpoll-green-100-percent`; removed from the
  palettes of `site.css`, `pollCard.css` and `tabs.css`; `COLOR-CONTRAST.md` (Frozen row, Change log),
  `ARCHITECTURE.md`, `CLAUDE_COMPLETE.md`, `data-model.md`; `tests/color-contrast.test.ts`
- [X] T107 (TWEAK87) Three CrowdPoll tans (`--crowdpoll-tan-dark` `#7A6226`, `-medium` `#DEB345`, `-light` `#FFCD50`)
  defined beside the green shades in `src/public/m3-tokens.css`, copied in `src/brandColors.ts`; `COLOR-CONTRAST.md`
  (tan table, Change log); `tests/color-contrast.test.ts`
- [X] T108 (TWEAK89) `--crowdpoll-red` `#EC0606` and `--crowdpoll-green` `#006120` in `src/public/m3-tokens.css`
  and `src/brandColors.ts` (`barPalette.ts` imports them); Light `--md-sys-color-error`, the red page glows,
  `site.css`'s two legacy error reds, the Live Results bars (`pollCard.css`) and the header logo
  (`header-tab-bar-m3.css`) name them; `COLOR-CONTRAST.md` (table, Change log); `tests/color-contrast.test.ts`,
  `tests/poll-card-assets.test.ts`, `tests/m3-assets.test.ts`
- [X] T109 (TWEAK91) The invitee chips Invited, Accepted and Voted are `--crowdpoll-tan-dark` (white text),
  `-medium` and `-light` (black text) in `src/public/admin-card-m3.css`; `COLOR-CONTRAST.md` Change log;
  `tests/color-contrast.test.ts`
- [X] T110 (TWEAK92) The `/admin` filled buttons (poll admin card, Invite, Search) are `--crowdpoll-tan-light` with
  black text in `src/public/admin-card-m3.css` and `src/public/admin-search-m3.css`; state controls keep `primary`;
  `COLOR-CONTRAST.md` Change log; `tests/color-contrast.test.ts`, `tests/admin-search-assets.test.ts`
- [X] T111 (TWEAK93) The four tertiary roles are removed from both schemes of `src/public/m3-tokens.css`;
  `COLOR-CONTRAST.md` Change log; `tests/color-contrast.test.ts`, `tests/color-scheme-contrast.test.ts`
- [X] T112 (TWEAK94) `.card-shell-badge` is `primary` with `on-primary` in `src/public/card-shell-m3.css`;
  `COLOR-CONTRAST.md` Change log; `tests/color-contrast.test.ts`
- [X] T113 (TWEAK95) The four secondary roles are removed from `src/public/m3-tokens.css`; their uses in 17
  sheets name `primary`, `primary-container` and `on-primary-container`; Light `primary-container` is the 20% green;
  `COLOR-CONTRAST.md` (Frozen row, two Required pairs, Change log); eight test files follow the names
- [X] T114 (TWEAK96) `--md-sys-color-primary-container` and `--md-sys-color-on-primary-container` are renamed
  `--md-color-alternate-control` and `--md-color-on-alternate-control` in `src/public/m3-tokens.css` and every
  sheet; `COLOR-CONTRAST.md` (Frozen, Required pairs, Change log), `data-model.md`; the tests follow
- [X] T115 (TWEAK97) `--md-sys-color-primary`, `--md-sys-color-on-primary`, `--md-color-alternate-control` and
  `--md-color-on-alternate-control` are renamed `--crowdpoll-color-*` in `src/public/` (27 files),
  `COLOR-CONTRAST.md`, `contracts/colors.md`, `quickstart.md`, `data-model.md` and VOTING-CENTER-UI `research.md`;
  the tests follow
- [X] T116 (TWEAK99) The five surface containers are replaced by `--crowdpoll-color-light-control` and
  `--crowdpoll-color-on-light-control` in `src/public/m3-tokens.css` and ten sheets; `--track`, Dark `--choice-unselected`
  and Dark `--paper-raised` name their shades; `COLOR-CONTRAST.md` (Required pairs, Change log); the tests follow
- [X] T117 (TWEAK100) `--admin-row-alternate` (30% green) and `--on-admin-row-alternate` (black) in both schemes
  of `src/public/m3-tokens.css`; every other and every open `/admin` result use them in `src/public/admin-search-m3.css`,
  which in Dark re-declares the Light text and surface colours inside those rows; `COLOR-CONTRAST.md` (two Required
  pairs, Change log); `tests/admin-search-assets.test.ts`, `tests/color-contrast.test.ts`
- [X] T118 (TWEAK101) `--md-sys-color-inverse-primary` removed from `src/public/m3-tokens.css`; the cookie banner
  button (`header-tab-bar-m3.css`) and the snackbar hourglass (`snackbar-m3.css`) name `--crowdpoll-color-alternate-control`,
  with a Dark rule each naming `--crowdpoll-color-primary`; `COLOR-CONTRAST.md` (Frozen row removed, two Required pairs,
  Change log), `data-model.md`; `tests/color-contrast.test.ts`, `tests/m3-assets.test.ts`
- [X] T119 (TWEAK102) TEMPORARY: `src/public/app.js` shows the cookie banner even once acknowledged, for reviewing
  its colours; restore the `cookieBannerAcknowledged` check before release
- [X] T120 (TWEAK103) `--cookie-banner-background` and `--on-cookie-banner` in `src/public/m3-tokens.css`; the
  banner and its Cookie Use link use them, and Body Large above 640px, in `src/public/header-tab-bar-m3.css`;
  `COLOR-CONTRAST.md` (Required pairs, Change log); `tests/color-contrast.test.ts`
- [X] T121 (TWEAK105) The cookie banner's "I Understand" is underlined (`src/public/header-tab-bar-m3.css`);
  `tests/color-contrast.test.ts`
- [X] T122 (TWEAK106) `--ink` removed: its uses name `--md-sys-color-on-surface` in `admin-search-m3.css`, `admin.css`, `m3-tokens.css`, `pollCard-m3.css`, `pollCard.css`, `site.css`, `styles.css`, `tabs.css`;
  `COLOR-CONTRAST.md` (three Required pairs, Change log); `tests/color-contrast.test.ts`
- [X] T123 (TWEAK108) Dark `--paper-raised` `#344534`, `--line` `#545F55`, `--card-lift-edge` `#4A90FF` in
  `src/public/m3-tokens.css`; `RESULTS_DARK_SURFACE` in `src/public/pollCard.js`; `COLOR-CONTRAST.md` (Result colours,
  Change log); `tests/color-contrast.test.ts`, `tests/client-bar-colours.test.ts`, `tests/client-line-colors.test.ts`
- [X] T124 (TWEAK109) `--tab-refresh-background` and `--tab-refresh-icon` removed from `src/public/m3-tokens.css`; the
  Refresh button names the light control pair in `src/public/header-tab-bar-m3.css`; `COLOR-CONTRAST.md` (Technique 8,
  a Required pair's note, Change log); `tests/m3-assets.test.ts`, `tests/color-contrast.test.ts`
- [X] T125 (TWEAK110) `--crowdpoll-color-primary` and `--crowdpoll-color-on-primary` are renamed
  `--crowdpoll-color-control` and `--crowdpoll-color-on-control` in `src/public/` (28 files), `COLOR-CONTRAST.md`,
  `contracts/colors.md`, `quickstart.md`, `data-model.md` and VOTING-CENTER-UI `research.md`; the tests follow
- [X] T126 (TWEAK111) `--icon-button-background` removed from `src/public/m3-tokens.css`; the back arrow
  (`src/public/back-arrow-m3.css`) and the phone vote bar's icon buttons (`src/public/phone-card-m3.css`) name the light
  control pair; `COLOR-CONTRAST.md` (Technique 8, Required pairs, Change log); `tests/back-arrow-sheet.test.ts`,
  `tests/m3-assets.test.ts`, `tests/color-contrast.test.ts`
- [X] T127 (TWEAK112) `--header-background` removed: the header is painted with `--header-paper` (Dark sets it to
  `var(--paper)`) in `src/public/m3-tokens.css` and `src/public/header-fixed-m3.css`; `COLOR-CONTRAST.md` (two Required
  pairs, Techniques 8 and 9, Change log); `tests/header-fixed-sheet.test.ts`, `tests/m3-assets.test.ts`,
  `tests/color-contrast.test.ts`
- [X] T128 (TWEAK113) The cookie banner's `cookieBannerAcknowledged` check is restored in `src/public/app.js`, so an
  acknowledged banner stays hidden again; this closes T119
- [X] T129 (TWEAK114) Between 641 and 900 px the Tab Bar's labels take Body Large
  (`src/public/single-column-m3.css`); phones keep Label Small; `tests/single-column-sheets.test.ts`
- [X] T130 (TWEAK115) Between 641 and 900 px the Tab Bar's labels do not wrap (`white-space:nowrap` in
  `src/public/single-column-m3.css`); `tests/single-column-sheets.test.ts`
- [X] T131 (TWEAK116) The footer is drawn at z-index 0, below `.page`, so the header's avatar menu covers it
  (`src/public/footer-m3.css`); `tests/client-footer.test.ts`
- [X] T132 (TWEAK117) `--tab-text` is the 100% green in Light and the 50% green in Dark (`src/public/m3-tokens.css`);
  `COLOR-CONTRAST.md` Change log; `tests/color-contrast.test.ts`; `tests/m3-assets.test.ts` follows the hand-set header and
  Tab Bar levers
- [X] T133 (TWEAK118) Between 641 and 900 px each tab stacks its label under a 20 px icon and the More button is
  hidden (`src/public/single-column-m3.css`); `tests/single-column-sheets.test.ts`
- [X] T134 (TWEAK119) On phones the Home tab bar keeps its 641–900 px sizes (scroll arrows 32 × 50, Refresh 32,
  All tabs 40, maximized Back 36, a 40 px row), each control reaching a 48 px target through its halo
  (`src/public/phone-m3.css`); PHONE-LAYOUT-REDESIGN `contracts/phone-layout.md` P3 and P4; `tests/phone-sheets.test.ts`
- [X] T135 (TWEAK120) The header's top row narrows in steps: the search box shrinks to 200 px, then becomes its
  icon (opening the Search tab), the user name (at most 300 px) shrinks to 200 px, the Create Poll label wraps to two lines,
  the name goes (`src/public/header-single-row-m3.css`, `src/public/headerFit.js`, `src/public/app.js`); SINGLE-ROW-HEADER
  `contracts/ui-contracts.md` C2, C4, C6, C7; `tests/client-header-fit.test.ts`, `tests/single-row-header-sheet.test.ts`,
  `tests/client-search-tab-field.test.ts`, `tests/helpers/single-column-page.ts`
- [X] T136 (TWEAK121) The phone header fits one row: 10 px edges and gaps, logo 20 px, word mark 135 px, Search,
  Create Poll (label on two 10 px lines), user name (at most 135 px) and avatar at 20 px (`src/public/phone-m3.css`,
  `src/public/header-single-column-m3.css`); a member's header gets the Search icon (`src/public/app.js`);
  PHONE-LAYOUT-REDESIGN `contracts/phone-layout.md` P2, P3, P4; `tests/phone-sheets.test.ts`, `tests/single-column-sheets.test.ts`
- [X] T137 (TWEAK123) Roboto replaces Inter as the legacy sans (footer, legal pages, sign-in card text):
  `src/public/site.css`, `src/public/pollCard.css`, `src/public/tabs.css`, `--crowdpoll-menu-font` in `src/public/m3-tokens.css`;
  Google's sign-in button keeps Roboto for its branding; the Inter files and `@font-face` rules are removed
  (`src/public/fonts/`); `tests/m3-assets.test.ts`
- [X] T138 (TWEAK124) The sign-in cards' title (`.question`) and `.live-results-title` are set in Oswald
  (`src/public/pollCard.css`); the Fraunces files and `@font-face` rules are removed (`src/public/fonts/`);
  `tests/m3-assets.test.ts`
- [X] T139 (TWEAK125) The site's sans is Oswald, the card titles' face, in place of Barlow Condensed
  (`--md-sys-typescale-font` in `src/public/m3-tokens.css`); the Barlow Condensed files and `@font-face` rules are removed
  (`src/public/fonts/`); `README.md`; `tests/m3-assets.test.ts`
- [X] T140 (TWEAK126) Phone header: logo 22 px, word mark 165 px, Search beside Create Poll on the right, the
  Create Poll label on two 11 px lines, avatar 22 px, chevron 18 px, the name at Label Medium shrinking to the space left
  (`src/public/phone-m3.css`); the user name in Roboto at every width (`--crowdpoll-user-name-font` in
  `src/public/m3-tokens.css`, `src/public/header-tab-bar-m3.css`); PHONE-LAYOUT-REDESIGN `contracts/phone-layout.md` P2,
  P3, P4; `tests/phone-sheets.test.ts`
- [X] T141 (TWEAK127) The header's 3 px tan edges, top and bottom (`--header-edge-lines` in `src/public/m3-tokens.css`,
  `src/public/header-fixed-m3.css`); the default avatar in tan dark and tan light (`src/public/avatar-default.svg`) and the
  chevron in tan dark (`src/public/header-tab-bar-m3.css`); on phones the Tab Bar is one row: 13 px labels, 10 px padding,
  smaller arrow pulse, no More, Refresh hidden, the All tabs button a kebab fixed at the bar's right end
  (`src/public/phone-m3.css`, `src/public/single-column-m3.css`, `src/public/index.html`, `src/public/pageTabBar.js`);
  `COLOR-CONTRAST.md` Change log; PHONE-LAYOUT-REDESIGN `contracts/phone-layout.md` P3, P4; `tests/phone-sheets.test.ts`,
  `tests/header-fixed-sheet.test.ts`, `tests/header-tan-accents.test.ts`
- [X] T142 (TWEAK130) The developer's hand edits to the phone header and Tab Bar, recorded: the user name on up to two
  right-aligned lines with an ellipsis, Label Medium × 0.9 on 15 px lines, 125 px wide, 2 px from the avatar, −0.04 em
  letter spacing at every width; Create Poll's label Label Small × 0.7 on × 0.9 lines; Tab Bar labels on lines 3 px under
  Label Small's; the left header glow across the window, the right one off (`src/public/phone-m3.css`,
  `src/public/header-tab-bar-m3.css`, `src/public/m3-tokens.css`); `COLOR-CONTRAST.md` Change log; PHONE-LAYOUT-REDESIGN
  `contracts/phone-layout.md` P2, P3, P4; `tests/phone-sheets.test.ts` (its helper now leaves comments out)
- [X] T143 (TWEAK131) The header in two sections with backgrounds of their own: `--header-row-background` (the first
  row's tan edges, now part of it, then the glows; `--header-edge-height`) and `--tab-bar-section-background` (the
  Tab Bar and the strip under it) in `src/public/m3-tokens.css`, drawn by `src/public/header-fixed-m3.css`;
  `COLOR-CONTRAST.md` (the header's glows); `tests/header-fixed-sheet.test.ts`, `tests/m3-assets.test.ts`
- [X] T144 (TWEAK132) The header's first row raised by a bevel in place of its tan edges: `--header-bevel-highlight`
  (top, 6 px) and `--header-bevel-shadow` (bottom, 8 px) in `--header-row-background` over the developer's
  `--crowdpoll-green-40-percent` (`src/public/m3-tokens.css`); `COLOR-CONTRAST.md` item 9 and Change log;
  `tests/header-fixed-sheet.test.ts`, `tests/m3-assets.test.ts`
- [X] T145 (TWEAK134) The branding fonts: `--crowdpoll-branding-title-font` (Oswald), `--crowdpoll-branding-labels-font`
  and `--crowdpoll-branding-poll-labels-font` (Roboto), `--crowdpoll-branding-article-font` (Source Serif 4), the only
  font stacks named; `--md-sys-typescale-font`, the card title and subtitle, the user name and the notes fonts take
  them; the Google button keeps its own stack (`src/public/m3-tokens.css`); `tests/m3-assets.test.ts`,
  `tests/phone-sheets.test.ts`
- [X] T146 (TWEAK136) Every text set in one of the branding fonts, as the developer picked in TWEAK135's list: the M3
  sheets read the branding tokens in place of `--md-sys-typescale-font`, the production sheets' literal families
  likewise; the header, result and poll-line groups split so each element shows its own pick; the page default
  the title font, the footer and the legal pages the labels font; `tests/m3-assets.test.ts`
- [X] T147 (TWEAK137) The mono branding font: Roboto Mono's latin and latin-ext `woff2` and `OFL-roboto-mono.txt`
  committed under `src/public/fonts/` with their `@font-face` in `fonts.css`; `--crowdpoll-branding-mono-font` in
  `src/public/m3-tokens.css`, read by the legal pages' `code` (`src/public/legal-m3.css`); `tests/m3-assets.test.ts`
- [X] T148 (TWEAK139) A poll card's title section on its own background: `--card-head-background` (Light and Dark,
  `var(--paper-raised)` until set) in `src/public/m3-tokens.css`; the section reaches the card's top edge and corners
  (`src/public/pollCard-m3.css`, the developer's rule moved there from `pollCard.css`, which it overrode; phones in
  `src/public/phone-card-m3.css`); `COLOR-CONTRAST.md` Required pairs and Change log; `tests/m3-assets.test.ts`
- [X] T149 (TWEAK141) A poll card's title at line-height 1.0 above phones (`src/public/pollCard-m3.css`); its title
  section's text and icons in `--card-head-text` and `--card-head-icon` (black and green 100 % in Dark, as before in
  Light) in `src/public/m3-tokens.css`; the room kept beside the title's icons reaches their foot above phones;
  `COLOR-CONTRAST.md` Required pairs and Change log; `tests/m3-assets.test.ts`
- [X] T150 (TWEAK142) A poll card's Maximize stays beside the title's first line, and Share and Follow move to the
  end of the subtitle's line, so the title's later lines run the card's full width (`src/public/pollCard-m3.css`,
  `src/public/phone-card-m3.css`); `tests/m3-assets.test.ts`, `tests/phone-sheets.test.ts`
- [X] T151 (TWEAK143) With a one-line title, Share and Follow clear of Maximize: the title row at least Maximize's
  height when either shows, an empty subtitle keeping its line, the icons centred on it (`src/public/pollCard-m3.css`,
  `src/public/phone-card-m3.css`); `tests/m3-assets.test.ts`, `tests/phone-sheets.test.ts`
- [X] T152 (TWEAK144) The seven tests the uncommitted TWEAK130-141 work broke brought up to date; Light
  `--card-head-background` as `var(--crowdpoll-tan-light)` (`src/public/m3-tokens.css`); the title's Maximize room
  joined to the wide-rows block (`src/public/pollCard-m3.css`); `tests/m3-assets.test.ts`,
  `tests/client-maximized.test.ts`, `tests/header-fixed-sheet.test.ts`
- [X] T153 (TWEAK145) The older failing tests brought up to date (palette, hand-set colours, colour roles, icons, hand
  tuning, the Tab Bar's own scroll); Dark tracks darkened until their text reaches 7:1 (`src/public/pollCard.js`); a
  poll card's own control colour, green 50 % in Dark (`--crowdpoll-color-control-on-card`, `src/public/m3-tokens.css`,
  `src/public/pollCard-m3.css`); comments removed from the phone and single-column sheets; `COLOR-CONTRAST.md` Frozen
  colours, Required pairs, track rule, Dark text on fills and Change log
- [X] T154 (TWEAK146) The labels font Carlito and the poll labels font Economica, committed as woff2 (400 and 700,
  latin and latin-ext) with their OFL licences in `src/public/fonts/`, `fonts.css` and `src/public/m3-tokens.css`;
  `tests/m3-assets.test.ts`
- [X] T155 (TWEAK148) The Profile and Site Settings cards: title in Headline Small, field and group labels in
  `--crowdpoll-branding-title-font`, the avatar or gear centred in the title row (`src/public/card-shell-m3.css`,
  `src/public/phone-m3.css`); `tests/m3-assets.test.ts`
- [X] T156 (TWEAK149) Every filled button white on green 100 % in both schemes (`--crowdpoll-filled-button`,
  `--crowdpoll-on-filled-button`); titles, subtitles and the Profile and Site Settings labels in the title font in
  `--md-sys-color-on-surface` (`src/public/m3-tokens.css`, `pollCard.css`, `pollCard-m3.css`, `card-shell-m3.css`,
  `admin-card-m3.css`); `COLOR-CONTRAST.md` Required pair and Change log; `tests/m3-assets.test.ts`
- [X] T157 (TWEAK150) A 6 px bevel along the bottom of the Tab Bar row in place of its 1 px divider (`--tab-bar-bevel`,
  `--tab-bar-bevel-height` in `src/public/m3-tokens.css`; `src/public/header-fixed-m3.css`); `tests/m3-assets.test.ts`,
  `tests/header-fixed-sheet.test.ts`
- [X] T158 (TWEAK151) The Profile card's current-value labels the same size as its new-value labels
  (`src/public/profile-editor-m3.css`); `tests/m3-assets.test.ts`
- [X] T159 (TWEAK152) The header's folded search drawn like the default avatar: a 32 px green 100 % circle, white
  20 px magnifier, both schemes (`--header-search-icon-*` in `src/public/m3-tokens.css`;
  `src/public/header-single-row-m3.css`); `tests/m3-assets.test.ts`, `tests/single-row-header-sheet.test.ts`
- [X] T160 (TWEAK153) The phone header's Search button drawn like the phone avatar (22 px green 100 % circle, white
  14 px magnifier) and the Tab Bar's bevel moved below the open tab's indicator (`src/public/m3-tokens.css`,
  `src/public/phone-m3.css`, `src/public/header-fixed-m3.css`); `tests/m3-assets.test.ts`, `tests/phone-sheets.test.ts`,
  `tests/header-fixed-sheet.test.ts`
- [X] T161 (TWEAK154) The admin page's Create New Poll white on green 100 % in both schemes, like every filled button
  (`src/public/admin-card-m3.css`); `tests/poll-card-assets.test.ts`
- [X] T162 (TWEAK155) The poll editor's support and help text in `--crowdpoll-branding-labels-font` and
  `--md-sys-color-on-surface` (`src/public/admin-card-m3.css`); `tests/m3-assets.test.ts`
- [X] T163 (TWEAK157) A lifted poll card's edge glow in 0.75 s instead of 1.5 s (`src/public/pollCard-m3.css`);
  `tests/client-maximized.test.ts`
- [X] T164 (TWEAK158) The Poll Bars' labels about 25 % larger: 9 to 16 px by bar height off phones (were 7 to 13),
  Label Large × 1.25 (22.5 px) on phones (`src/public/pollCard.js`, `src/public/phone-card-m3.css`);
  `tests/m3-assets.test.ts`, `tests/client-maximized.test.ts`, `tests/phone-sheets.test.ts`
- [X] T165 (TWEAK160) A poll card face's side padding 2px less (20px, 18px on phones) and its title section's top
  padding 6px less (12px, 14px on phones), front and back (`src/public/pollCard-m3.css`, `src/public/phone-card-m3.css`);
  `tests/m3-assets.test.ts`, `tests/client-maximized.test.ts`
- [X] T166 (TWEAK161) TWEAK160's poll card padding restored after hand experiments: the face's sides 20px and the
  title section's sides 20px off phones (`src/public/pollCard-m3.css`)
- [X] T167 (TWEAK162) On phones a poll card's top padding (title section's) 12px and its bottom padding 18px, 2px less
  each (`src/public/phone-card-m3.css`); `tests/m3-assets.test.ts`
- [X] T168 (TWEAK163) A phone poll card's clamped title shows its last line's descenders: the clip reaches 0.14em
  lower, the line height unchanged (`src/public/phone-card-m3.css`); `tests/m3-assets.test.ts`
- [X] T169 (TWEAK164) The phone header's top row 2px taller item by item (logo 24px, wordmark 177 x 28.7px, Search
  24px, Create Poll icon 22px, Log In 34px, avatar 24px) and a three-line menu icon in --header-text in place of the
  avatar button's chevron (`src/public/phone-m3.css`, `src/public/m3-tokens.css`, `src/public/header-tab-bar-m3.css`,
  `src/public/app.js`); `tests/phone-sheets.test.ts`, `tests/m3-assets.test.ts`
- [X] T170 (TWEAK165) On phones the user name's box narrowed to its widest shown line, so the room its wrapped,
  right-aligned lines leave goes left of the Search icon, and the avatar-to-menu-icon gap 2px narrower
  (`src/public/headerFit.js`, `src/public/phone-m3.css`); `tests/client-header-fit.test.ts`, `tests/phone-sheets.test.ts`;
  `tests/m3-assets.test.ts` and `tests/header-fixed-sheet.test.ts` follow the developer's `m3-tokens.css` edits
- [X] T171 (TWEAK166) The brand wordmark redrawn in the brand fonts, every letter a path: "Crowd" and "Poll" in Oswald 450,
  -0.04em, slanted 11 degrees, #006120 and #EC0606; ".vote" in Roboto Mono 400, -0.04em, #545F55; "TM" in Carlito, #000000
  (`specs/20261120-175903-COLOR-CONTRAST/brand-wordmark-2026-11-28.svg`); not yet on the site
- [X] T172 (TWEAK167) The new wordmark's "CrowdPoll" at Oswald 500 (Medium, was 450), ".vote" at -0.09em (its letters'
  gaps now in proportion to CrowdPoll's) and "TM" in Carlito Bold
  (`specs/20261120-175903-COLOR-CONTRAST/brand-wordmark-2026-11-28.svg`); not yet on the site
- [X] T173 (TWEAK168) The Tab Bar menu redesigned after Chrome's Android menu: a row of icon buttons at its top, for now
  Refresh (it presses the Tab Bar's Refresh, unavailable while that one is), in the light control colours, and a --line
  line between related tabs (`src/public/tabBarScroll.js`, `src/public/single-column-m3.css`, `src/public/phone-m3.css`);
  `tests/client-tab-bar-scroll.test.ts`, `tests/m3-assets.test.ts`, `tests/phone-sheets.test.ts`
- [X] T174 (TWEAK169) A 3D wordmark after the developer's mockup: "CrowdPoll" in Oswald 700 at -0.085em with a black
  extrusion down and to the left, ".vote" in Carlito, black, "TM" in Carlito Bold
  (`specs/20261120-175903-COLOR-CONTRAST/brand-wordmark-3d-01.svg`); not yet on the site
- [X] T175 (TWEAK170) The 3D wordmark without its depth, "Crowd" outlined in thin black (5 units at a 250-unit cap height)
  (`specs/20261120-175903-COLOR-CONTRAST/brand-wordmark-outline-01.svg`; the 3D one kept as the reference); not yet on the site
- [X] T176 (TWEAK171) The outlined wordmark with a thinner outline (3 units, was 5) and "Crowd" crowded to -0.10em (was
  -0.085em) (`specs/20261120-175903-COLOR-CONTRAST/brand-wordmark-outline-02.svg`; outline-01 kept); not yet on the site
- [X] T177 (TWEAK172) At 641-900px the Tab Bar's scroll arrows in the row, as on phones, and the all-tabs button the
  kebab, flush right in the row after the right arrow, its menu just under the row (`src/public/single-column-m3.css`);
  `tests/single-column-sheets.test.ts`, `tests/header-tan-accents.test.ts`
- [X] T178 (TWEAK173) The crowded wordmark: "Crowd" at -0.12em with its letters' overlaps black, a wider step to "Poll",
  P and o apart, ".vote" in Oswald 250 with no tracking (the card subtitle's settings)
  (`specs/20261120-175903-COLOR-CONTRAST/brand-wordmark-crowded-01.svg`); not yet on the site
- [X] T179 (TWEAK174) The Tab Bar's kebab and its menu at every width: above 900px the kebab last in the row, right of
  Refresh, the menu under the row; its styles moved out of the 900px block, with that block's values as fallbacks
  (`src/public/single-column-m3.css`); `tests/single-column-sheets.test.ts`
- [X] T180 (TWEAK175) The Tab Bar's tabs take the row's spare width, so the kebab is at the row's right edge also when
  Refresh is hidden (Live Results) or absent (admin, profile, settings) (`src/public/single-column-m3.css`);
  `tests/single-column-sheets.test.ts`
- [X] T181 (TWEAK176) The wordmark with Crowd's letters just touching (no overlap, no outline), Crowd to Poll 10 units
  closer, P to o 4 closer, "vote" at -0.03em (`specs/20261120-175903-COLOR-CONTRAST/brand-wordmark-touching-01.svg`);
  not yet on the site
- [X] T182 (TWEAK177) The header menu regrouped with lines (Home, Search | Create Poll, Poll Administration | Edit Profile,
  Site Settings | FAQ, Contact Us | Logout), and a guest menu (Home, Search | Create Poll | FAQ, Contact Us | Login) behind a
  three-line button after Log In; Search, FAQ, Contact Us and Login icons; empty `/faq` and `/contact` pages like the Terms
  (`src/public/app.js`, `header-tab-bar-m3.css`, `header-single-column-m3.css`, `faq.html`, `contact.html`,
  `src/routes/pages.ts`, `postman/openapi.json`); tests in `client-create-poll-item`, `client-home-menu-item`, `client-home`,
  `client-site-settings`, `single-column-sheets`, `m3-assets`, `legal-pages`
- [X] T183 (TWEAK178) The Tab Bar's menu and the header menu close on any click outside them, each other's button and
  controls that stop their click included: the header button no longer stops its click, and both menus listen in the
  capture phase (`src/public/app.js`, `src/public/tabBarScroll.js`); `tests/client-tab-bar-scroll.test.ts`,
  `tests/client-create-poll-item.test.ts`
- [X] T184 (TWEAK179) The drawing-tool wordmark (`brand-wordmark-10.png`) traced to SVG, one even-odd path per ink
  (#006120, #EC0606, #000000), 5 KB, saved as `brand-wordmark-10.svg` and placed in the header (`src/public/app.js`);
  `tests/tab-bar-assets.test.ts`
- [X] T185 (TWEAK180) Back to the font-built touching wordmark, adjusted: .vote's x-height the height of P's bowl bottom,
  .vote's gaps halved but o-t doubled, the d-P gap 75%, the dot midway between the last l and the v
  (`brand-wordmark-touching-02.svg`), in the header (`src/public/app.js`); `tests/tab-bar-assets.test.ts`
- [X] T186 (TWEAK181) The touching wordmark's o-t gap 1.5× touching-01's instead of 2× (`brand-wordmark-touching-03.svg`),
  sized so Poll is as tall as in the wordmark before TWEAK179: 36.5px tall above 640px (`src/public/site.css`), 26px on phones
  (`src/public/phone-m3.css`); in the header (`src/public/app.js`); `tests/tab-bar-assets.test.ts`, `tests/phone-sheets.test.ts`
- [X] T187 (TWEAK182) The wordmark's .vote in bold (Oswald 700, the approved gaps kept) and its TM 1.5× larger
  (`brand-wordmark-touching-04.svg`, in `src/public/app.js`); on phones the header's edges 8px and a member's name taking the
  row's spare width, so Search and Create Poll stay beside the wordmark (`src/public/phone-m3.css`);
  `tests/tab-bar-assets.test.ts`, `tests/phone-sheets.test.ts`
- [X] T188 (TWEAK183) On phones a member's name box grows to the whole spare width, up to Create Poll
  (`src/public/phone-m3.css`); `tests/phone-sheets.test.ts`
- [X] T189 (TWEAK184) On phones the user name's text 20px wider: Create Poll without its 10px right padding, the name 5px
  after it (was 10px) and 5px before the avatar (was 10px) (`src/public/phone-m3.css`); `tests/phone-sheets.test.ts`
- [X] T190 (TWEAK185) The maximized notes in a card's notes colours (`src/public/pollCard-m3.css`); the phone extras tabs in
  the Tab Menu's colours, on its background (`src/public/phone-card-m3.css`); `COLOR-CONTRAST.md` change log;
  `tests/phone-sheets.test.ts`
- [X] T191 (TWEAK186) The phone extras tab row on `--md-sys-color-outline-variant` with the maximized notes' small corners;
  the open tab's label and underline in `on-surface` (`src/public/phone-card-m3.css`); `COLOR-CONTRAST.md` change log;
  `tests/phone-sheets.test.ts`
- [X] T192 (TWEAK187) A card action's outcome line is scrolled into view when it arrives (`src/public/cardShell.js`), and
  Return in the Login and Create Account email fields puts the keyboard away (`src/public/loginCard.js`,
  `src/public/createAccountCard.js`); `tests/client-login-card.test.ts`
- [X] T193 (TWEAK188) The "Logged in as" notice and its hourglass 4.5 s instead of 6 s (`src/public/app.js`);
  `tests/client-sign-in-notice.test.ts`
- [X] T194 (TWEAK189) The wordmark's o-t gap as narrow as .vote's other gaps (`brand-wordmark-touching-05.svg`, in
  `src/public/app.js`); `tests/tab-bar-assets.test.ts`

---

## Dependencies & Execution Order

- **Phase 1 → Phase 2 → stories.** Phase 2 blocks every story (aliases, dark card, guideline and test).
- **US1** (vote rows) and **US2** (bars) are independent of each other and of US3; both are P1.
- **US3** changes `--paper`, `--line`, `--muted`; it does not change the card, so US1/US2 results hold.
- **US4** checks after US1–US3 have changed colours (its value is in proving nothing frozen moved).
- **US5** completes the guideline once the rows of US1–US4 exist.
- **Polish** last.

```mermaid
flowchart LR
  P1[Phase 1] --> P2[Phase 2]
  P2 --> US1
  P2 --> US2
  P2 --> US3
  US1 --> US4
  US2 --> US4
  US3 --> US4
  US4 --> US5
  US5 --> Polish
```

### Within each story

The story's guideline rows / tests first (they fail), then tokens, then rules, then the run.

## Parallel Opportunities

- After Phase 2, US1 (T008–T013) and US2 (T014–T024) can run side by side: US1 touches `m3-tokens.css` alias values for
  `--choice-*` and the vote-row rules; US2 touches `pollCard.js`, the result rules and the bar tests. Both add to
  `COLOR-CONTRAST.md` / `tests/color-contrast.test.ts` in different sections — merge those two files with care.
- Within US2: T021, T022, T023 (three different test files) in parallel after T015–T019.
- Polish: T034 and T035 in parallel.

### Parallel example: User Story 2

```text
Task: "Update tests/client-bar-colours.test.ts to the new derivation"        (T021)
Task: "Update tests/client-line-colors.test.ts to the new palette and card"  (T022)
Task: "Update the palette block in tests/poll-card-assets.test.ts"           (T023)
```

## Implementation Strategy

### MVP first (User Story 1)

Phases 1–2, then US1: voting — the core action and the tester's main complaint — is fixed and demonstrable alone.

### Incremental delivery

1. Setup + Foundational → aliases in one place, test harness green.
2. US1 → voting distinct (MVP).
3. US2 → results legible in Dark.
4. US3 → pages and cards.
5. US4 → brand proven unchanged.
6. US5 → guideline complete; regression proof.
7. Polish → docs, built-client run, tester review.

## Notes

- Values in tasks are from data-model.md and research.md; if a ratio test fails on a listed value, adjust the value in
  `src/public/m3-tokens.css` (never a frozen role) and record the change in the guideline's Change log.
- No comment in code cites a task, a requirement or the spec; comments only link to WCAG or `COLOR-CONTRAST.md`.
