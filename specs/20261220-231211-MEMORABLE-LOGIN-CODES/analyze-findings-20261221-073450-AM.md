# Specification Analysis Report — specs/20261220-231211-MEMORABLE-LOGIN-CODES

## Record

| Record | Value |
|---|---|
| Feature directory | specs/20261220-231211-MEMORABLE-LOGIN-CODES |
| Report created | 2026-12-20 113734 PM |
| Analysis captured | 2026-12-20 113734 PM |
| Last updated | 2026-12-21 072751 AM |

A finding is open until this skill marks it ✅ Resolved. To accept a recommendation, mark its box `[X] Accepted`, save
the file, and Type or Say "Next" — or Type or Say "Accept". Do not mark findings resolved yourself.
Findings are listed CRITICAL → HIGH → MEDIUM → LOW; within a severity, in the order the report gave them.
"Next" always returns the first open finding below.

## Findings

### **F1** · Inconsistency · HIGH · data-model.md:L21, L47, L51; research.md:L53-55; tasks.md T012, T017  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ data-model.md tasks.md Updated: 2026-12-21 7:26 AM  
  **Notes**: Recommendation accepted by "Accept" 2026-12-21: the tenth wrong try is added to the address only; data-model.md row 4 and the sentence under the table now say the code's `tries` is unchanged; T012 tests the case.  

  When the tenth wrong try for an address is also the last for its code, the code row stays with `tries` at the limit.  
  But a row at its limit isn't valid, so the next attempt answers `code-expired`, not `address-limited` as the data model promises.  

  - **Recommendation**: In that case, add the try to the address only and leave the code's `tries` unchanged, so the row stays valid; test it in T012.  

    ➡️ [X] **Accepted**  
    - data-model.md row 4 becomes "address time added; code `tries` unchanged", and the sentence under the table follows.  
    - T012 gains the case: the tenth try for the address is the fourth for the code, and the next attempt still answers `address-limited`.  
    - The code gains nothing from its unchanged count, because the address limit refuses every code first.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **F2** · Inconsistency · MEDIUM · spec.md:L197, L201, L204, L209  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md Updated: 2026-12-21 7:27 AM  
  **Notes**: Recommendation accepted in file 2026-12-21: one sentence added before FR-016 in spec.md, limiting FR-016 to FR-019 to emails that carry a code.  

  FR-016, FR-018 and FR-019 say both emails MUST show the code and the small link line, with no exception.  
  FR-020a says an email at the address limit MUST have neither.  

  - **Recommendation**: Limit FR-016 to FR-019 to emails that carry a code.  

    ➡️ [X] **Accepted**  
    - One sentence before FR-016: "FR-016 to FR-019 apply to emails that carry a code; FR-020a describes the others."  
    - The requirements themselves keep their wording.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **C1** · Underspecification · MEDIUM · research.md:L70; tasks.md T027; spec.md  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md research.md tasks.md Updated: 2026-12-21 7:26 AM  
  **Notes**: Recommendation accepted in file 2026-12-21: Recommendation A, FR-028 added to spec.md for the retention row with the policy's date kept; research.md R8 records the decision; T027 cites FR-028.  

  The Privacy Policy gets a new retention row, but no requirement covers it, and whether to change the policy's date is left open.  
  A new date makes every account accept the Terms again.  

  - **Recommendation A** _(recommended)_: Add a requirement for the row, and keep the policy's date.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: the policy stays true, and nobody is interrupted to accept the Terms again.  
    - <u>Pros</u>: the row describes a 24-hour security count, like the rate-limit records already listed.  
    - <u>Cons</u>: the page changes while its "Last updated" date does not.  

  - **Recommendation B**: Add a requirement for the row, and update the policy's date.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: the date tells the truth about when the page changed.  
    - <u>Cons</u>: every account must accept the Terms again at its next visit, for one small row.  
    - T027 would also change `PRIVACY_UPDATED` in `src/legal/version.ts`.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **E1** · Coverage · MEDIUM · spec.md:L175, L193; tasks.md T003, T013  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-21 7:26 AM  
  **Notes**: Recommendation accepted in file 2026-12-21: T003 checks that the lists stay out of `src/public`; T013 checks the masked log line at the address limit.  

  Nothing checks that the word lists stay out of the browser (FR-006), or that reaching the address limit is logged (FR-015).  
  T013 only checks what logs must not hold.  

  - **Recommendation**: Add both checks to T003 and T013.  

    ➡️ [X] **Accepted**  
    - T003: no file under `src/public` imports or names `loginCodeWords`, or holds a run of the lists.  
    - T013: reaching the limit writes the log line of contracts/api.md A3, with the address masked.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **B1** · Ambiguity · LOW · spec.md:L197  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md Updated: 2026-12-21 7:26 AM  
  **Notes**: Recommendation accepted in file 2026-12-21: FR-016 now says "reduced to about 2px so that it reads as a word".  

  "Reduced so that it reads as a word" can't be tested from the spec alone; the 2px value is only in contracts/email.md E1.  

  - **Recommendation**: Put "about 2px" in FR-016, as the requirements do.  

    ➡️ [X] **Accepted**  
    - FR-016 then says "with the space between letters reduced to about 2px so that it reads as a word".  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **F3** · Inconsistency · LOW · tasks.md T015, T022, T024  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-21 7:26 AM  
  **Notes**: Recommendation accepted in file 2026-12-21: T015 checks only the open, empty boxes for C7; T022 tests the status text.  

  T015 (Story 3) tests C7, which includes the new status text, but that text only arrives with T024 (Story 4), so the test would fail at the Story 3 checkpoint.  

  - **Recommendation**: Have T015 check only the open, empty boxes, and leave the text to T022.  

    ➡️ [X] **Accepted**  
    - T015's wording changes; T022 already covers the texts of C2 and C4.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

## Coverage Summary

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 to FR-005 (the code) | Yes | T002, T003, T004, T007 | |
| FR-006 (lists not in browser) | Yes | T002 | not tested (E1) |
| FR-007 (existing code rules) | Yes | T006, T007, T013 | |
| FR-008, FR-009 (tries per code) | Yes | T011, T012, T013, T016, T017 | |
| FR-010, FR-012, FR-013 (address limit) | Yes | T012, T013, T017, T019 | F1 |
| FR-011, FR-011a (link always works) | Yes | T013, T018, T019 | |
| FR-014 (existing client limits) | Yes | T030 | existing tests |
| FR-015 (limit logged) | Yes | T019 | not tested (E1) |
| FR-016 to FR-020 (emails) | Yes | T009, T010 | F2, B1 |
| FR-020a (email without a code) | Yes | T014, T018 | |
| FR-021 (code field) | Yes | T005, T008 | |
| FR-022, FR-026 (page wording) | Yes | T022 to T025 | |
| FR-022a, FR-023 to FR-025 (page messages) | Yes | T015, T020, T021 | |
| FR-027 (documentation) | Yes | T026, T028, T029 | |
| SC-001, SC-004 to SC-007 | Yes | T004, T005, T009, T012, T013 | |
| SC-002, SC-003 (try-out) | Yes | T032 | needs people |

## Constitution Alignment Issues

None.

## Unmapped Tasks

T027 (Privacy Policy row; see C1). T001, T030 and T031 are verification tasks.

## Metrics

- Total Requirements: 37 (30 functional, 7 success criteria)
- Total Tasks: 32
- Coverage: 100% (37 of 37 have at least one task)
- Ambiguity Count: 1
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions (as reported)

There are no critical issues. Settle F1 before `/speckit-implement`, because it changes the data model that T012 and T017 follow. C1 needs your decision. The other four are quick edits to `spec.md` and `tasks.md`.
