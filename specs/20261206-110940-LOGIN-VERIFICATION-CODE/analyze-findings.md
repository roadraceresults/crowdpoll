# Specification Analysis Report — specs/20261206-110940-LOGIN-VERIFICATION-CODE

## Record

| Record | Value |
|---|---|
| Feature directory | specs/20261206-110940-LOGIN-VERIFICATION-CODE |
| Report created | 2026-12-06 032635 PM |
| Analysis captured | 2026-12-06 032635 PM |
| Last updated | 2026-12-06 032929 PM |

A finding is open until this skill marks it ✅ Resolved. To accept a recommendation, mark its box `[X] Accepted`, save
the file, and Type or Say "Next" — or Type or Say "Accept". Do not mark findings resolved yourself.
Findings are listed CRITICAL → HIGH → MEDIUM → LOW; within a severity, in the order the report gave them.
"Next" always returns the first open finding below.

## Findings

### **I5** · Inconsistency · LOW · plan.md Technical Context "Scale/Scope" (line 41); research.md R14 "New"; quickstart.md "Automated checks" (line 13); tasks.md T002, T026  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ plan.md research.md quickstart.md Updated: 2026-12-06 3:29 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-06: Recommendation, plan.md Scale/Scope now "5 new" test suites; research.md R14 "New" adds `tests/login-codes.test.ts` and `tests/client-create-account-code.test.ts`; quickstart.md `npx vitest run` runs all five.  

  The tasks create 5 new test suites: `login-codes.test.ts` (T002), `login-code.test.ts` (T012), `client-code-entry.test.ts` (T013), `client-login-code.test.ts` (T014) and `client-create-account-code.test.ts` (T026). The plan says "3 new", R14 lists 3, and the quickstart's `vitest run` line runs 3. `login-codes.test.ts` and `client-create-account-code.test.ts` are missing from all three.  

  - **Recommendation**: Change the plan to "5 new". Add the two suites to R14's "New" list and to the quickstart's `npx vitest run` line.  

    ➡️ [X] **Accepted**  
    - The plan, the research and the quickstart then name every suite the tasks create, so the quickstart's command runs all the new tests.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **U7** · Coverage · LOW · spec.md User Story 4 scenarios 3–4; tasks.md Phase 6 "Independent Test: quickstart Q11"; quickstart.md  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ quickstart.md tasks.md plan.md Updated: 2026-12-06 3:29 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-06: Recommendation, quickstart.md adds Q15 (reload `/create-account`, restore without the human check) and Q16 (a `/login` new-address code restored on `/create-account` opens the Create Account step); tasks.md Phase 6 Independent Test names Q11, Q15, Q16, and the Prerequisites line and T033 say Q1–Q16; plan.md documentation tree says Q1–Q16.  

  User Story 4's new scenarios have no manual check. Scenario 3 is the Create Account page restoring the code boxes without the human check; scenario 4 is a restored new-address code opening the Create Account step. T026 covers both in jsdom, but quickstart has no row for either, and Phase 6 names only Q11.  

  - **Recommendation**: Add quickstart Q15 (reload `/create-account` after its send: address and boxes come back without the human check, and the code logs in) and Q16 (a new address sent from `/login`, then `/create-account` opened in the same browser: the boxes come back and the code opens the Create Account step). Name Q11, Q15 and Q16 in Phase 6's Independent Test.  

    ➡️ [X] **Accepted**  
    - T033's walk through the quickstart then checks both scenarios in a real browser, with the real human check, which jsdom cannot.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

## Coverage Summary

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 code + link in both emails | ✅ | T005, T006, T010, T011 | |
| FR-002 code block, no Copy button | ✅ | T008, T010 | |
| FR-003 no button, link line | ✅ | T008, T010 | |
| FR-004 headings, subjects | ✅ | T008, T010 | |
| FR-005 preheader/paragraph/closing | ✅ | T008, T010 | |
| FR-006 code not in subject/preview | ✅ | T008 | |
| FR-007 plain text | ✅ | T008, T010 | |
| FR-008 footer links | ✅ | T008, T010 | |
| FR-009 random, unreadable, unlogged | ✅ | T002, T003, T012 | |
| FR-010 15 min, once | ✅ | T003, T012 | |
| FR-011 5 tries | ✅ | T002, T003, T012 | |
| FR-012 supersede | ✅ | T003, T006, T012 | |
| FR-013 shared fate | ✅ | T003, T012, T015, T021 | |
| FR-014 same browser | ✅ | T012, T015 | |
| FR-015 same login path | ✅ | T012, T015 | |
| FR-016 per-client limit | ✅ | T005, T012, T015 | |
| FR-017 masked logs | ✅ | T012, T015 | |
| FR-018 card wording | ✅ | T028 | |
| FR-019 boxes placement | ✅ | T014, T019 | |
| FR-020 status, Send again | ✅ | T014, T019 | |
| FR-021 field behaviour | ✅ | T013, T017 | |
| FR-022 auto-check, busy | ✅ | T013, T017, T019 | |
| FR-023 messages | ✅ | T014, T019 | |
| FR-024 edit hides boxes | ✅ | T014, T019 | |
| FR-025 no account reveal | ✅ | T006, T020 | |
| FR-025a restore, no second human check | ✅ | T014, T016, T019, T026, T027 | see U7 |
| FR-026 create step | ✅ | T022, T025 | |
| FR-027 Terms before creation | ✅ | T021, T023, T024 | |
| FR-027a not used up by step | ✅ | T021, T024 | |
| FR-028 Create Account page + shared step | ✅ | T025, T026, T027 | see U7 |
| FR-029 wording elsewhere, README | ✅ | T027, T029, T031 | |
| FR-030 pre-terms, native-only, openapi | ✅ | T007, T012, T030 | |
| FR-031 no new cookie/storage | ✅ | T029 | |
| SC-003 guess rate | ✅ | T012 | |
| SC-004 no code in logs/subject | ✅ | T008, T012 | |
| SC-005 links keep working | ✅ | T012, T021 | |
| SC-006 identical response | ✅ | T020 | |

SC-001 and SC-002 are outcomes, checked by hand in T033 (quickstart Q14).

## Constitution Alignment Issues

None. Both documentation files are covered after implementation (T031 for `README.md`, T034 for `ARCHITECTURE.md`).
The plan's Constitution Check holds: no new table, cookie or dependency; logs mask addresses; no logging in the browser;
single-purpose modules.

## Unmapped Tasks

None. T001 (baseline merge), T032 (contrast), T033 (verification) and T034 (architecture) apply to the whole feature.

## Metrics

- Total Requirements: 33 FR (FR-001 to FR-031, FR-025a, FR-027a) + 4 SC that need building
- Total Tasks: 34
- Coverage %: 100% (every requirement has at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions (as reported)

- Nothing blocks implementation. I5 and U7 are LOW bookkeeping edits to `plan.md`, `research.md`, `quickstart.md` and
  `tasks.md`.
- To clear them first, run `/speckit-analyze-findings` and say "Accept all". Otherwise go straight to
  `/speckit-implement`; its first task, T001, is the fast-forward to `origin/voting2`.
