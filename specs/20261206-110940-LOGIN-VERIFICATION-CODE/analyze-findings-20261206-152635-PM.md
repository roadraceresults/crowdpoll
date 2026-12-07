# Specification Analysis Report — specs/20261206-110940-LOGIN-VERIFICATION-CODE

## Record

| Record | Value |
|---|---|
| Feature directory | specs/20261206-110940-LOGIN-VERIFICATION-CODE |
| Report created | 2026-12-06 032125 PM |
| Analysis captured | 2026-12-06 032125 PM |
| Last updated | 2026-12-06 032453 PM |

A finding is open until this skill marks it ✅ Resolved. To accept a recommendation, mark its box `[X] Accepted`, save
the file, and Type or Say "Next" — or Type or Say "Accept". Do not mark findings resolved yourself.
Findings are listed CRITICAL → HIGH → MEDIUM → LOW; within a severity, in the order the report gave them.
"Next" always returns the first open finding below.

## Findings

### **C1** · Constitution · CRITICAL · tasks.md Phase 8 (T031); plan.md Constitution Check "Documentation"; constitution "Documentation Deliverables"  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md plan.md Updated: 2026-12-06 3:24 PM  
  **Notes**: Recommendation accepted in file 2026-12-06: Recommendation A, tasks.md gains T034 (after T033: update the "Email and login links" section of `ARCHITECTURE.md`, with a sequence diagram) and the Dependencies line "T034 after T033"; plan.md Constitution Check Documentation row names ARCHITECTURE.md.  

  The constitution says "Every feature's task list MUST carry a post-implementation documentation phase covering the two Documentation Deliverables". Only `README.md` has a task (T031). `ARCHITECTURE.md` has a section "Email and login links" (line 1623 on `voting2`) that this feature makes untrue: messages, the login path, the new code row and the two routes. The plan's Documentation row lists README, privacy page and openapi only.  

  - **Recommendation A** _(recommended)_: Add a Polish task after T033 to update `ARCHITECTURE.md`'s "Email and login links" section. It should cover: the code row and its link to the link row, `verify-code` and `pending`, restoring before the human check, and a sequence diagram. Name `ARCHITECTURE.md` in the plan's Documentation row.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: a separate task (T034) that runs after the verification of T033, as the constitution's "after the implementation phase" asks; it is checked off on its own.  
    - <u>Cons</u>: one more task.  

  - **Recommendation B**: widen T031 to update both `README.md` and `ARCHITECTURE.md`, and name `ARCHITECTURE.md` in the plan's Documentation row.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: no new task id; both deliverables in one place.  
    - <u>Cons</u>: T031 is marked [P] and runs beside T030/T032, before T033 has confirmed the implementation; a single task mixes user-facing and architecture writing.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **U5** · Edge case · LOW · spec.md Edge Cases "Another browser or device"; quickstart.md Q10; contracts/api.md A3 rows 2–3  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md quickstart.md Updated: 2026-12-06 3:24 PM  
  **Notes**: Recommendation accepted in file 2026-12-06: Recommendation, spec.md Edge Cases "Another browser or device" adds the case where that browser has its own code waiting (not correct, a try counted); quickstart.md Q10 expects "That code is not correct…".  

  The edge case covers only a browser with no code waiting ("expired", no try counted). In Q10 the second browser has sent its own email, so a code is waiting there. The first browser's code then answers `wrong-code` and counts a try against the second browser's own code. Q10 says only "refused".  

  - **Recommendation**: Add a clause to the edge case: when that browser has its own code waiting, the code is "not correct" and counts as a try against that browser's code. Q10 then expects "That code is not correct…".  

    ➡️ [x] **Accepted**  
    - It states what A3 already does, so testers of Q10 expect the right message.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **U6** · Underspecification · LOW · spec.md User Story 4 acceptance scenarios; FR-025a, FR-028  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md Updated: 2026-12-06 3:24 PM  
  **Notes**: Recommendation accepted in file 2026-12-06: Recommendation, spec.md User Story 4 gains scenarios 3 (reload restores without the human check) and 4 (a restored new-address code opens the Create Account step).  

  FR-025a and FR-028 now require the Create Account page to restore a waiting code without the human check, and to open the Create Account step for a new-address code. User Story 4's two scenarios cover neither. T026 tests both.  

  - **Recommendation**: Add two acceptance scenarios to User Story 4: a reload restores the code boxes, and a restored new-address code opens the Create Account step.  

    ➡️ [x] **Accepted**  
    - The story's scenarios then match its requirements and T026.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **A1** · Ambiguity · LOW · tasks.md T026  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-06 3:24 PM  
  **Notes**: Recommendation accepted in file 2026-12-06: Recommendation, tasks.md T026 now writes the new suite `tests/client-create-account-code.test.ts`.  

  T026 is marked [P] but leaves the file open: "in `tests/client-login-code.test.ts` or a new `tests/client-create-account-code.test.ts`". The first choice is the file T014 and T022 edit.  

  - **Recommendation**: Name the new file `tests/client-create-account-code.test.ts`, so [P] is true.  

    ➡️ [x] **Accepted**  
    - One file per page's card tests; no two parallel tasks edit the same file.  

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
| FR-014 same browser | ✅ | T012, T015 | see U5 |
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
| FR-025a restore, no second human check | ✅ | T014, T016, T019, T026, T027 | |
| FR-026 create step | ✅ | T022, T025 | |
| FR-027 Terms before creation | ✅ | T021, T023, T024 | |
| FR-027a not used up by step | ✅ | T021, T024 | |
| FR-028 Create Account page + shared step | ✅ | T025, T026, T027 | see U6 |
| FR-029 wording elsewhere, README | ✅ | T027, T029, T031 | |
| FR-030 pre-terms, native-only, openapi | ✅ | T007, T012, T030 | |
| FR-031 no new cookie/storage | ✅ | T029 | |
| SC-003 guess rate | ✅ | T012 | |
| SC-004 no code in logs/subject | ✅ | T008, T012 | |
| SC-005 links keep working | ✅ | T012, T021 | |
| SC-006 identical response | ✅ | T020 | |

SC-001 and SC-002 are outcomes, checked by hand in T033 (quickstart Q14).

## Constitution Alignment Issues

C1. "Documentation Deliverables" requires both `README.md` and `ARCHITECTURE.md` after implementation, and the task list
covers only the README. Everything else in the plan's Constitution Check still holds: no new table, cookie or dependency;
logs mask addresses; no logging in the browser; the shared component is single-purpose.

## Unmapped Tasks

None. T001 (baseline merge), T032 (contrast) and T033 (verification) apply to the whole feature.

## Metrics

- Total Requirements: 33 FR (FR-001 to FR-031, FR-025a, FR-027a) + 4 SC that need building
- Total Tasks: 33
- Coverage %: 100% (every requirement has at least one task)
- Ambiguity Count: 3 (U5, U6, A1)
- Duplication Count: 0
- Critical Issues Count: 1 (C1)

## Next Actions (as reported)

- **C1 is CRITICAL. Resolve it before `/speckit-implement`.** The fix is one task added to Phase 8 of `tasks.md`, plus
  `ARCHITECTURE.md` named in the plan's Documentation row.
- U5, U6 and A1 are LOW wording edits to `spec.md`, `quickstart.md` and `tasks.md`. They don't block implementation.
- Run `/speckit-analyze-findings` to save these 4 findings to a file and accept them one at a time. It backs up the
  current, fully resolved `analyze-findings.md` first.
