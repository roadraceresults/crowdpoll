# Specification Analysis Report — specs/20261220-231211-MEMORABLE-LOGIN-CODES

## Record

| Record | Value |
|---|---|
| Feature directory | specs/20261220-231211-MEMORABLE-LOGIN-CODES |
| Report created | 2026-12-21 073450 AM |
| Analysis captured | 2026-12-21 073450 AM |
| Last updated | 2026-12-21 073528 AM |

A finding is open until this skill marks it ✅ Resolved. To accept a recommendation, mark its box `[X] Accepted`, save
the file, and Type or Say "Next" — or Type or Say "Accept". Do not mark findings resolved yourself.
Findings are listed CRITICAL → HIGH → MEDIUM → LOW; within a severity, in the order the report gave them.
"Next" always returns the first open finding below.

## Findings

### **E2** · Coverage · MEDIUM · tasks.md:L42 (T006); tests/helpers/code-pages.ts:25; tests/auth-create-return.test.ts:44  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-21 7:35 AM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-21: T006 widens `codeOf` in all three test files; T001 also runs `tests/auth-create-return.test.ts`.  

  T006 widens the code pattern only in `tests/login-code.test.ts`.  
  Two other test files have their own copy of the old pattern, which rejects `I`, `L` and `O`.  
  After T007 their tests will fail at random, whenever the emailed code holds one of those letters.  

  - **Recommendation**: Extend T006 to widen `codeOf` in both files too, and add `tests/auth-create-return.test.ts` to T001's baseline run.  

    ➡️ [X] **Accepted**  
    - T006 names all three files; the pattern becomes `[A-Z2-9]{4}` in each.  
    - `tests/helpers/code-pages.ts` serves `client-login-code.test.ts` and `client-create-account-code.test.ts`, which T001 already runs.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **F4** · Inconsistency · LOW · spec.md:L181 (FR-008); data-model.md:L47, L51  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md data-model.md Updated: 2026-12-21 7:35 AM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-21: FR-008 and the text under the data-model.md table state the exception; the design is unchanged.  

  When an address's tenth wrong try isn't counted against the code, that code can get one try more than `ENV_LOGIN_TRY_LIMIT`.  
  This needs the oldest of the ten tries to pass 24 hours while the code is still valid (15 minutes).  
  The limit of 10 per address still holds.  

  - **Recommendation**: Keep the design, and state this exception in FR-008 and under the data-model.md table.  

    ➡️ [X] **Accepted**  
    - One sentence in each file; no task or behaviour changes.  
    - SC-005 still holds, because it rests on the address limit.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

## Coverage Summary

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 to FR-005 (the code) | Yes | T002, T003, T004, T006, T007 | E2 |
| FR-006 (lists not in browser) | Yes | T002, T003 | now tested |
| FR-007 (existing code rules) | Yes | T006, T007, T013 | |
| FR-008, FR-009 (tries per code) | Yes | T011, T012, T013, T016, T017 | F4 |
| FR-010, FR-012, FR-013 (address limit) | Yes | T012, T013, T017, T019 | |
| FR-011, FR-011a (link always works) | Yes | T013, T018, T019 | |
| FR-014 (existing client limits) | Yes | T030 | existing tests |
| FR-015 (limit logged) | Yes | T013, T019 | now tested |
| FR-016 to FR-020 (emails) | Yes | T009, T010 | |
| FR-020a (email without a code) | Yes | T014, T018 | |
| FR-021 (code field) | Yes | T005, T008 | |
| FR-022, FR-026 (page wording) | Yes | T022 to T025 | |
| FR-022a, FR-023 to FR-025 (page messages) | Yes | T015, T020, T021 | |
| FR-027 (documentation) | Yes | T026, T028, T029 | |
| FR-028 (Privacy Policy row) | Yes | T027 | |
| SC-001, SC-004 to SC-007 | Yes | T004, T005, T009, T012, T013 | |
| SC-002, SC-003 (try-out) | Yes | T032 | needs people |

## Constitution Alignment Issues

None.

## Unmapped Tasks

None that need a requirement. T001, T030 and T031 are verification tasks.

## Metrics

- Total Requirements: 38 (31 functional, 7 success criteria)
- Total Tasks: 32
- Coverage: 100% (38 of 38 have at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions (as reported)

Nothing blocks `/speckit-implement`. Fix E2 first, though: it is a small edit to `tasks.md`, and it prevents random test failures that would be confusing during implementation. F4 only needs a sentence in two files. To record and resolve both the usual way, run `/speckit-analyze-findings`, then say "Accept all"; that keeps the current findings file as a backup.
