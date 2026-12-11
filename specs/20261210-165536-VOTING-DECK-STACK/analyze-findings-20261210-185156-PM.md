# Specification Analysis Report — specs/20261210-165536-VOTING-DECK-STACK

## Record

| Record | Value |
|---|---|
| Feature directory | specs/20261210-165536-VOTING-DECK-STACK |
| Report created | 2026-12-10 064651 PM |
| Analysis captured | 2026-12-10 064651 PM |
| Last updated | 2026-12-10 064800 PM |

A finding is open until this skill marks it ✅ Resolved. To accept a recommendation, mark its box `[X] Accepted`, save
the file, and Type or Say "Next" — or Type or Say "Accept". Do not mark findings resolved yourself.
Findings are listed CRITICAL → HIGH → MEDIUM → LOW; within a severity, in the order the report gave them.
"Next" always returns the first open finding below.

## Findings

### **I1** · Inconsistency · MEDIUM · spec.md Assumptions ("Share's and Follow's own panels and messages…"); research.md R7; tasks.md T024  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md Updated: 2026-12-10 6:48 PM  
  **Notes**: Recommendation accepted in file 2026-12-10: Recommendation A: the assumption in spec.md now says the Share dialog counts as an open panel and the Follow message does not hold the advance; research.md R7 and tasks.md T020 and T024 already said so.  

  The spec's assumption counts Share's and Follow's panels and messages as holding the advance. R7 and T024, as resolved for G1, say only the Share dialog holds it and the Follow message holds nothing.  

  - **Recommendation A** _(recommended)_: Reword the assumption: the Share dialog counts as an open panel; the Follow message does not hold the advance.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: Follow shows only a brief message, with nothing to read or fill in, so it has no reason to hold the card; the spec then agrees with R7, T020 and T024.  
    - <u>Cons</u>: A voter who presses Follow near the end of the Advance time sees its message while the card leaves.  

  - **Recommendation B**: Keep the assumption and change R7, T020 and T024: the Follow message holds the advance as well, until it goes.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: The spec stays as written.  
    - <u>Cons</u>: A message that goes by itself after several seconds would add its whole duration to the wait; more to build and test for no gain.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **I2** · Inconsistency · LOW · research.md R4 (Rationale)  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ research.md Updated: 2026-12-10 6:48 PM  
  **Notes**: Recommendation accepted in file 2026-12-10: the Recommendation: the first sentence of R4's rationale is in the past tense ("FR-008 first said only…").  

  The rationale still opens "FR-008 says 'one title line less 4 px'", which FR-008 no longer says after the I1 resolution; the next sentence already notes the rewording.  

  - **Recommendation**: Rewrite the rationale's first sentence in the past tense, or drop it.  

    ➡️ [x] **Accepted**  
    - The rationale should describe FR-008 as it now reads; the history is in the earlier findings file.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **T1** · Terminology · LOW · quickstart.md step 1  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ quickstart.md Updated: 2026-12-10 6:48 PM  
  **Notes**: Recommendation accepted in file 2026-12-10: the Recommendation: step 1 of quickstart.md says "three strips".  

  "three title strips" remains; the earlier terminology fix covered spec.md, contracts/ui.md and tasks.md only.  

  - **Recommendation**: Change to "three strips".  

    ➡️ [x] **Accepted**  
    - One name for the thing in every document of the feature.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

## Coverage Summary

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 to FR-003 the stack | Yes | T002, T003, T006, T009, T013 |  |
| FR-004 list unchanged | Yes | T003 | Existing tests kept |
| FR-005 promotion, scroll | Yes | T007, T011, T026, T027 |  |
| FR-006 width rule | Yes | T019, T021, T025 |  |
| FR-007, FR-008 heights, shifts | Yes | T013, T043 | Text test added; layout by hand |
| FR-009 to FR-012 after a vote | Yes | T007, T010, T011, T014, T024 | Share dialog now tested (T020) |
| FR-013 to FR-016 passing over | Yes | T016, T017, T018 |  |
| FR-017 no input while leaving | Yes | T007, T011, T016 | Message dismissal covered |
| FR-018 timings defined once | Yes | T003, T007, T014, T018, T028 | Now tested in T007 |
| FR-019, FR-020 top-card controls | Yes | T020, T022, T023, T024 |  |
| FR-021, FR-022 end and leaving | Yes | T002, T007, T011, T015 |  |
| FR-023 to FR-025 access, motion | Yes | T006, T009, T011, T026, T027, T028 |  |
| FR-026 to FR-028 tooltip | Yes | T029, T030, T031, T032 |  |
| FR-029, FR-030 icon removed | Yes | T033–T037 |  |
| FR-031 nothing else changes | Yes | T041 | Whole suite |
| SC-002 to SC-009 | Yes | T007, T016, T019, T025, T026, T028, T029, T033, T042 | SC-004's scroll check stays manual |

## Constitution Alignment Issues

None reported.

## Unmapped Tasks

None reported.

## Metrics

- Total Requirements: 31 functional, 9 success criteria
- Total Tasks: 43
- Coverage: 100%
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions (as reported)

- No CRITICAL or HIGH issue; you can proceed to `/speckit-implement`.
- I1 is worth fixing first, since the spec and the tasks disagree on whether the Follow message holds the advance. I2 and T1 are one-line wording fixes.
- Run `/speckit-analyze-findings` to capture these three and accept them, or tell me to apply them directly.
