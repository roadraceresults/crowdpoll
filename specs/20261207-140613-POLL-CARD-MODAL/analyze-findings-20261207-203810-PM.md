# Specification Analysis Report — specs/20261207-140613-POLL-CARD-MODAL

## Record

| Record | Value |
|---|---|
| Feature directory | specs/20261207-140613-POLL-CARD-MODAL |
| Report created | 2026-12-07 081910 PM |
| Analysis captured | 2026-12-07 081910 PM |
| Last updated | 2026-12-07 083639 PM |

A finding is open until this skill marks it ✅ Resolved. To accept a recommendation, mark its box `[X] Accepted`, save
the file, and Type or Say "Next" — or Type or Say "Accept". Do not mark findings resolved yourself.
Findings are listed CRITICAL → HIGH → MEDIUM → LOW; within a severity, in the order the report gave them.
"Next" always returns the first open finding below.

## Findings

### **I1** · Inconsistency · HIGH · spec.md Edge Cases ("A poll deleted or changed by someone else while open"); spec.md FR-019b; research.md R10; contracts/ui.md C7  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md tasks.md Updated: 2026-12-07 8:35 PM  
  **Notes**: Recommendation accepted in file 2026-12-07: Recommendation A, a read-only card whose poll leaves the list closes as the inline card does; an editing card stays open. spec.md Edge Cases reworded; tasks.md T022 gains the automatic-refresh test.  

  The spec's edge case says the dialog never closes on its own.  
  FR-019b, R10 and C7 say it closes when the poll leaves the list being shown.  
  `resultElements` already closes an open, non-editing card when its poll disappears on an automatic refresh, and keeps the row only while the card is being edited (`keepEditingResult`).  

  - **Recommendation A** _(recommended)_: reword the edge case: a read-only card whose poll leaves the list (deleted elsewhere, or changed so it no longer matches) closes as it does inline today; a card being edited stays open with the server's error. Add a test of it to T022.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: matches what the list code already does inline and what FR-019b, R10 and C7 say; no new code.  
    - <u>Cons</u>: a user reading a card can see it vanish when someone else deletes the poll.  

  - **Recommendation B**: keep the edge case as written: the dialog never closes on its own; when its poll leaves the list, it stays open with "This poll is no longer in this list." on the card. Change FR-019b, R10, C7 and add a task to keep the controller and dialog when the open, non-editing poll disappears.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: nothing disappears from under the user.  
    - <u>Cons</u>: new code in both list copies, and the dialog would differ from the inline card's behaviour.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **I2** · Inconsistency · MEDIUM · spec.md FR-026; research.md R13; data-model.md  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md tasks.md Updated: 2026-12-07 8:35 PM  
  **Notes**: Recommendation accepted in file 2026-12-07: Recommendation A, FR-026 now checks only changed dates on an existing poll, as R13 does (a closed poll's past end is complete); tasks.md T030 gains the closed-poll case.  

  The spec makes When complete only when the end is in the future.  
  The plan reuses `scheduleProblem()`, which on an existing poll checks only dates that changed.  
  So a closed poll with a past end gets ✓ in the plan but not in the spec.  

  - **Recommendation A** _(recommended)_: bring FR-026 in line with R13: on an existing poll, only changed dates are checked. Add a closed-poll case to T030.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: a ✓ always agrees with what Save and Go Live accept; a closed poll's past end is "configured previously", as the requirements put it.  
    - <u>Cons</u>: FR-026 gets one more clause.  

  - **Recommendation B**: keep FR-026 strict and change R13: When is complete only when its dates are valid and the end (if any) is in the future, on every poll.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: the simplest rule to read.  
    - <u>Cons</u>: every closed poll shows When without ✓, although nothing there needs fixing; it needs a second schedule check beside `scheduleProblem()`.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **I3** · Inconsistency · MEDIUM · research.md R8; contracts/ui.md C1/C5; tasks.md T005, T013; data-model.md  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ research.md data-model.md Updated: 2026-12-07 8:35 PM  
  **Notes**: Recommendation accepted in file 2026-12-07: Recommendation, R8 now names the options `{ labelledBy, returnFocus, onDismiss }`; data-model.md renames `label` to `labelledBy` and adds `returnFocus`.  

  The `CardDialog.open` options are named differently across the artifacts: `{ label, onDismiss }` in R8, `{ labelledBy, returnFocus, onDismiss }` in T005 and T013.  
  `returnFocus` is missing from the data model.  

  - **Recommendation**: use `{ labelledBy, returnFocus, onDismiss }` everywhere. Add `returnFocus` to the data-model table and to R8.  

    ➡️ [x] **Accepted**  
    - One name per option, as the tasks already use.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **I4** · Inconsistency · MEDIUM · tasks.md "Phase Dependencies" (US4/US5 "after Setup only"); T039, T043  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-07 8:35 PM  
  **Notes**: Recommendation accepted in file 2026-12-07: Recommendation, the Phase Dependencies now say T039 and T043 need Phase 2 and US1, while T038 and T040–T042 need Setup only.  

  T039 tests the footer inside the dialog, so it needs Foundational and US1's presenter.  
  T043 needs T009.  
  The dependency note says US5 depends only on Setup.  

  - **Recommendation**: state that US5's T039 and T043 depend on Phase 2 and US1, while T038 and T040–T042 can still run beside US1–US3.  

    ➡️ [x] **Accepted**  
    - The dependency notes then match the tasks.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **C1** · Coverage Gap · MEDIUM · spec.md SC-001; quickstart.md  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md quickstart.md Updated: 2026-12-07 8:35 PM  
  **Notes**: Recommendation accepted in file 2026-12-07: Recommendation A, T051 and quickstart check 2 now check SC-001 at a 640 × 900 layout for Steps 1, 2, 4, 5 and 6.  

  SC-001 (on a 640×900 layout, tabs, step panel and button row all on screen at once for Steps 1, 2, 4, 5 and 6) has no task or quickstart check, and jsdom cannot measure it.  

  - **Recommendation A** _(recommended)_: add it as an explicit item of T051 and quickstart check 2.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: keeps the criterion that states the feature's purpose; a manual check at a fixed size is easy to repeat.  
    - <u>Cons</u>: manual only; a long Choices list or Notes could still exceed it, which is why Step 3 is left out.  

  - **Recommendation B**: restate SC-001 so it can be checked with the sticky row (C14): "on any phone layout, the Step tabs or the button row never both leave the screen", and test it through C14.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: automatable.  
    - <u>Cons</u>: a weaker statement of what the feature is for.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **C2** · Coverage Gap · LOW · spec.md FR-002 (header height), FR-008 (keyboard, rotation), US2 scenarios 4–5  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ quickstart.md Updated: 2026-12-07 8:35 PM  
  **Notes**: Recommendation accepted in file 2026-12-07: Recommendation, quickstart check 5 adds the on-screen keyboard (no resize) and the header wrapping (the top follows).  

  These rest on CSS (`--fixed-chrome-height-header`, `100dvh`, `min()`).  
  No test or quickstart step covers the on-screen keyboard or the header wrapping to two lines.  

  - **Recommendation**: add to quickstart check 5: focus the title field (the dialog does not resize), and narrow the window until the header wraps (the dialog's top follows it).  

    ➡️ [x] **Accepted**  
    - These are browser behaviours jsdom cannot show, so a manual step is the right place.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **C3** · Coverage Gap · LOW · spec.md FR-016; tasks.md T011, T022  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-07 8:35 PM  
  **Notes**: Recommendation accepted in file 2026-12-07: Recommendation, T022 adds: a click on a header button does not call onDismiss and the dialog stays open.  

  Tests check that the header is not inert, but none checks that a click on the header leaves the dialog open.  

  - **Recommendation**: add to T022: a click on a header button does not call `onDismiss`, and the dialog stays open.  

    ➡️ [x] **Accepted**  
    - One more assertion in a test that already exists in the plan.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **C4** · Coverage Gap · LOW · spec.md Edge Cases ("Tiny screens")  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ quickstart.md Updated: 2026-12-07 8:35 PM  
  **Notes**: Recommendation accepted in file 2026-12-07: Recommendation, quickstart check 5 adds landscape on a small phone: the row stays pinned and the rest scrolls.  

  No task checks that the pinned row survives when the space under the header is very short.  

  - **Recommendation**: fold into quickstart check 5 (landscape on a small phone).  

    ➡️ [x] **Accepted**  
    - The rotation check already puts the dialog in that state.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **U1** · Underspecification · LOW · spec.md FR-019a; tasks.md T027/T028  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md tasks.md Updated: 2026-12-07 8:35 PM  
  **Notes**: Recommendation accepted in file 2026-12-07: Recommendation, FR-019a and T027 say that when the copy is not in the list being shown, the dialog still closes and nothing is scrolled.  

  After Duplicate, the copy's row may not be in the list being shown (e.g. a search view).  
  What should happen then is not stated.  

  - **Recommendation**: state in FR-019a and T027 that when the copy is not in the current list, the dialog still closes and nothing is scrolled.  

    ➡️ [x] **Accepted**  
    - Keeps today's behaviour (the list reloads) and avoids a view switch nobody asked for.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **T1** · Terminology · LOW · spec.md FR-026–FR-027, US4 ("sufficient"); plan, research, contracts ("complete", `is-complete`)  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md Updated: 2026-12-07 8:35 PM  
  **Notes**: Recommendation accepted in file 2026-12-07: Recommendation, the spec says "complete" throughout, keeping the requirements' "configured sufficiently" once in FR-026.  

  The same idea is called "sufficient" in the spec and "complete" everywhere else.  

  - **Recommendation**: use "complete" in the spec, keeping "sufficient" once, as the requirements' word.  

    ➡️ [x] **Accepted**  
    - One term across the artifacts and the code (`is-complete`, `stepComplete`).  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

## Coverage Summary

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 row opens dialog | ✅ | T011, T013, T014 | |
| FR-002 top at header bottom | ✅ | T009 | C2 |
| FR-003 width | ✅ | T009 | |
| FR-004 header usable, scrim | ✅ | T005, T006, T009, T011 | |
| FR-005 no background scroll | ✅ | T005, T006, T009 | |
| FR-006/007 height, grow-only | ✅ | T005, T007, T018 | |
| FR-008 limit, keyboard, rotation | ✅ | T009 | C2 |
| FR-009 dialog semantics, focus | ✅ | T005, T006, T015, T016 | |
| FR-010 row highlight | ✅ | T011, T013 | |
| FR-011 one card | ✅ | T012 | |
| FR-012 close on Save / Go Live | ✅ | T022, T025, T026 | |
| FR-013 Delete | ✅ | T022, T027, T028 | |
| FR-014 scrim / Escape / Back | ✅ | T005, T008, T022, T025 | |
| FR-015 edit face asks first | ✅ | T022, T025 | |
| FR-016 header not "outside" | ⚠️ | T011 | C3 |
| FR-017 history | ✅ | T005, T008, T022 | |
| FR-018 snackbar | ✅ | T022–T026 | |
| FR-019 failure keeps it open | ✅ | T022 | |
| FR-019a Duplicate / Hide | ✅ | T022, T027, T028 | U1 |
| FR-019b state buttons stay | ✅ | T022, T027 | I1 |
| FR-020 Create new poll | ✅ | T045, T046, T047 | |
| FR-021 `?PID=` link | ✅ | T045, T046, T047 | |
| FR-022 no phone auto-open | ✅ | T045, T046, T047 | |
| FR-023 crossing 640px | ✅ | T045, T046, T047 | |
| FR-024/025 Step tab looks | ✅ | T030, T032–T036 | |
| FR-026/027 ✓ by completeness | ✅ | T030, T032, T033 | I2 |
| FR-028 contrast | ✅ | T031 | |
| FR-029/030 one row, last | ✅ | T038, T040–T042 | |
| FR-031 pinned in dialog | ✅ | T039, T043 | |
| FR-032 wide unchanged | ✅ | T011, T012 | |
| FR-033 home page unchanged | ✅ | T049 | full suite |
| FR-034 no server / API / storage | ✅ | T054 | |
| SC-001 fits at 640×900 | ⚠️ | — | C1 |
| SC-002 height never decreases | ✅ | T018 | |
| SC-003 close paths | ✅ | T022 | |
| SC-004 ✓ without visits | ✅ | T030 | |
| SC-005 one row, visible | ✅ | T038, T039 | |
| SC-006 wide unchanged | ✅ | T011, T012 | |

## Constitution Alignment Issues

None reported: tests come first in every story (IV); new code carries no spec or task ids in comments, and T050 checks
it (VI); README.md and ARCHITECTURE.md are updated after implementation (T052, T053); the plan justifies its
`history.back()` against the CLAUDE.md `SiteBack` rule (R7).

## Unmapped Tasks

None reported: T001–T010 are foundational, T049–T054 are polish and documentation.

## Metrics

- Total Requirements: 41 (35 FR, counting 019a and 019b, plus 6 SC)
- Total Tasks: 54
- Coverage: 39 of 41 requirements (95%) have a task; FR-016 and SC-001 are only partly covered
- Ambiguity Count: 1 (U1)
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions (as reported)

There are no CRITICAL issues, so `/speckit-implement` could go ahead. Resolve I1 first, because it decides how T022 tests
the automatic refresh. The others are small edits to `spec.md`, `research.md`, `data-model.md`, `tasks.md` and
`quickstart.md`.
