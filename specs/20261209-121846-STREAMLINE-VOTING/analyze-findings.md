# Specification Analysis Report — specs/20261209-121846-STREAMLINE-VOTING

## Record

| Record | Value |
|---|---|
| Feature directory | specs/20261209-121846-STREAMLINE-VOTING |
| Report created | 2026-12-09 014500 PM |
| Analysis captured | 2026-12-09 014500 PM |
| Last updated | 2026-12-09 014856 PM |

A finding is open until this skill marks it ✅ Resolved. To accept a recommendation, mark its box `[X] Accepted`, save
the file, and Type or Say "Next" — or Type or Say "Accept". Do not mark findings resolved yourself.
Findings are listed CRITICAL → HIGH → MEDIUM → LOW; within a severity, in the order the report gave them.
"Next" always returns the first open finding below.

## Findings

### **F1** · Inconsistency · MEDIUM · tasks.md T034, T045 (US3) vs Phase 6 (US4)  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-09 1:48 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: the deck case left T034 and T045 and went to T046 (test) and T052 (placement) in US4.  

  The hint's deck case was added to US3: T034 tests "the deck's card" carries the hint, and T045 re-places it "when the deck opens, advances and closes". The deck is built in US4, so T034 cannot pass at US3's checkpoint and US3 is no longer testable on its own.  

  - **Recommendation**: Move the deck case out of T034 and T045 into US4: a case in T046 and a line in T050 or T052.  

    ➡️ [X] **Accepted**  
    - T034 and T045 keep the grid and maximized cases. T046 gains "the deck's card carries the hint for an account that never voted", and T052 re-places the hint when the deck opens, advances and closes.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **F2** · Inconsistency · MEDIUM · contracts/ui.md C11–C12, C22, C23; research.md R10, R13; tasks.md T010, T030, T034  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ contracts/ui.md research.md Updated: 2026-12-09 1:48 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation A; in contracts/ui.md C11, C12, C22 and C23 revised and C1a (no Vote tab) and C2a (Show all) added; in research.md R6, R10 and R13 revised. Both files are outside this skill's usual list and were edited on the developer's approval of option A.  

  The tasks cite contract items whose text now disagrees with the spec: message duration (C11–C12), wording in the full view's panel (C22), where the hint goes (C23). The contract has no item for the hidden Vote tab (FR-001a) or for Show all (FR-008). Research R10 and R13 lag the same way.  

  - **Recommendation A** _(recommended)_: Bring `contracts/ui.md` and `research.md` into line with `spec.md`. This is the update I offered after the last pass.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: The contract the tasks cite says what the spec says before any code is written; nothing is left for the implementer to reconcile.  
    - <u>Cons</u>: These two files are outside the list this skill normally edits; accepting this option is your approval for that one exception.  

  - **Recommendation B**: Leave both files; add a first task to Phase 2 that updates `contracts/ui.md` and `research.md` to the spec before any other work.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: Stays inside the files this skill edits.  
    - <u>Cons</u>: The documents stay out of step until implementation starts, and the fix is done by whoever implements, without your review at this stage.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **F3** · Inconsistency · LOW · spec.md Assumptions ("A poll's own page … uses the Trending list"); research.md R13; tasks.md T055  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md Updated: 2026-12-09 1:48 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: the Assumptions sentence about a poll's own page reworded.  

  The spec states as fact what research marks unconfirmed. In the code only a guest's poll page is maximized over Trending, and a guest cannot vote, so the deck is never offered there.  

  - **Recommendation**: Reword the assumption: the deck takes the tab the full view sits over; how a logged-in visitor's linked poll is mounted is confirmed in T055.  

    ➡️ [X] **Accepted**  
    - One sentence of the spec's Assumptions changes; FR-037 is unchanged.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **O1** · Task ordering · LOW · tasks.md T061–T064  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-09 1:48 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: a line added to "Within Each User Story" giving the order of T061–T064.  

  The four tasks added to US1 sit after T022 with ids out of sequence. Three are tests (T061, T063, T064) listed after the implementation they should precede, against the file's own "tests are written first" rule.  

  - **Recommendation**: Add a line to "Within Each User Story": T061, T063 and T064 are written with T010–T012, and T062 follows T017.  

    ➡️ [X] **Accepted**  
    - The ids stay as they are, since ids are never renumbered; only the stated order changes.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **T1** · Terminology · LOW · tasks.md T034 ("of the shown grid"); spec.md FR-031 ("of the tab shown")  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-09 1:48 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: T034 now says "of the tab shown".  

  The phrase fixed in the spec last pass survives in T034.  

  - **Recommendation**: Use "of the tab shown" in T034.  

    ➡️ [X] **Accepted**  
    - Wording only.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

## Coverage Summary

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001, FR-002, FR-003, FR-003a, FR-005 | Yes | T010, T013, T016, T017 | |
| FR-001a | Yes | T061, T062 | |
| FR-004 | Yes | T010, T023, T026 | |
| FR-006, FR-007, FR-009 | Yes | T023–T027 | |
| FR-008 | Yes | T010 | existing behaviour, now asserted |
| FR-010 | No | — | by decision: met by the `click` event, checked by hand in the quickstart |
| FR-011, FR-012 | Yes | T010, T014, T020, T064 | |
| FR-013–FR-015 | Yes | T011, T018, T027 | |
| FR-016 | Yes | T018, T063 | |
| FR-017 | Yes | T010, T016 | |
| FR-018–FR-020 | Yes | T005, T007, T023, T027 | |
| FR-021 | Yes | T010, T019 | |
| FR-022–FR-024 | Yes | T014, T020–T022, T028, T029 | |
| FR-025–FR-030 | Yes | T030–T032, T035–T040 | |
| FR-031–FR-034 | Yes | T033, T034, T041–T045 | F1, T1 |
| FR-035–FR-044 | Yes | T046–T055 | |
| FR-045–FR-047 | Yes | T010, T025, T059, T061 | |
| FR-048 | Yes | T039, T056 | |
| SC-001–SC-011 | Yes | T005, T010, T022, T023, T030, T034, T046 | checked by tests |

## Constitution Alignment Issues

None reported. T001 no longer asks for a descriptive comment, and the documentation phase is present (T056–T058).

## Unmapped Tasks

None reported.

## Metrics

- Total requirements: 53 functional, 11 success criteria
- Total tasks: 64
- Coverage: 52 of 53 functional requirements have at least one task (98%)
- Ambiguity count: 0
- Duplication count: 0
- Critical issues: 0

## Next Actions (as reported)

- Nothing blocks `/speckit-implement`.
- F1 and F2 are worth fixing first. F1 breaks US3's checkpoint. F2 leaves the contract that the tasks cite out of step with the spec.
- F3, O1 and T1 are wording.
