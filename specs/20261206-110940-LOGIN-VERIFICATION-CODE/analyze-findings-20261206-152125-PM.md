# Specification Analysis Report — specs/20261206-110940-LOGIN-VERIFICATION-CODE

## Record

| Record | Value |
|---|---|
| Feature directory | specs/20261206-110940-LOGIN-VERIFICATION-CODE |
| Report created | 2026-12-06 013100 PM |
| Analysis captured | 2026-12-06 013100 PM |
| Last updated | 2026-12-06 031935 PM |

A finding is open until this skill marks it ✅ Resolved. To accept a recommendation, mark its box `[X] Accepted`, save
the file, and Type or Say "Next" — or Type or Say "Accept". Do not mark findings resolved yourself.
Findings are listed CRITICAL → HIGH → MEDIUM → LOW; within a severity, in the order the report gave them.
"Next" always returns the first open finding below.

## Findings

### **U1** · Underspecification · HIGH · contracts/ui.md C13, C16; tasks.md T019, T027; `src/public/humanCheck.js:180`  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md contracts/ui.md tasks.md research.md plan.md quickstart.md Updated: 2026-12-06 3:19 PM  
  **Notes**: Recommendation accepted in file 2026-12-06: Recommendation A, the card and the Create Account page call `pending` before `HumanCheck.gate` and restore without the check; Send again keeps the `refused` → `gated()` path. spec.md FR-025a, contracts/ui.md C13/C16, tasks.md T014/T019/T026/T027, research.md R10, plan.md Summary, quickstart.md Q6.  

  Both cards draw only after `HumanCheck.gate` is passed. With the human check on (production), a reloaded tab shows the CAPTCHA before it can restore the code entry, defeating FR-025a / clarification Q1 on the phone path the feature exists for.  

  - **Recommendation A** _(recommended)_: Specify that the card calls `pending` **before** the gate; on 200 it renders the restored state without the check, and **Send again** goes through the existing `refused` → `gated()` path. Add this to C13/C16, T019, T027 and a T014 test.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: a reloaded tab returns straight to the code boxes, with no second CAPTCHA; the code itself needs no human check (it is bound to the browser and rate limited).  
    - <u>Cons</u>: one more request before the gate on every visit to the card in native modes (a cheap 404 when nothing is waiting).  

  - **Recommendation B**: keep the gate first; a reloaded tab passes the human check again, then restores.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: no change to the gate order.  
    - <u>Cons</u>: on a phone the person returns from the mail app to a CAPTCHA, the confusion this feature is meant to remove.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **I1** · Inconsistency · MEDIUM · spec.md Edge Cases ("Another browser or device … refused as not correct"); contracts/api.md A3 row 2; tasks.md T012  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md Updated: 2026-12-06 3:19 PM  
  **Notes**: Recommendation accepted in file 2026-12-06: Recommendation A, the contract is kept (`code-expired`); spec.md Edge Cases "Another browser or device" now says the code is refused as expired, with no try counted.  

  The spec says a code entered in another browser is refused as **not correct**; the contract and tests answer `code-expired` ("That code has expired…") when there is no or another cookie.  

  - **Recommendation A** _(recommended)_: Keep the contract (`code-expired`: from that browser's view no code is waiting) and change the spec's edge case to match.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: honest from that browser's view, and its message tells the person what to do (send a new email); no try is counted against a code the browser does not hold.  
    - <u>Cons</u>: someone who pasted a valid code into the wrong browser is told it expired.  

  - **Recommendation B**: answer `wrong-code` ("That code is not correct…") when this browser has no waiting code.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: matches the spec's current wording.  
    - <u>Cons</u>: invites retrying a code that can never work in that browser.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **U2** · Underspecification · MEDIUM · contracts/ui.md C15, C16; tasks.md T027  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md contracts/ui.md tasks.md research.md plan.md Updated: 2026-12-06 3:19 PM  
  **Notes**: Recommendation accepted in file 2026-12-06: Recommendation A, one shared `CodeEntry.createStep` in `codeEntry.js` draws the Create Account step on both pages. spec.md FR-028, contracts/ui.md C1/C12/C15, tasks.md T025/T026/T027 and the US4 dependency (now after US3), research.md R12, plan.md source tree.  

  The Create Account page can restore (via `pending`) a code that the Log in card sent for a new address (`kind: "create"`); a correct code then answers `{step: "create-account"}`, which C15 says the page never handles.  

  - **Recommendation A** _(recommended)_: The page renders the same Create Account step as the card, from one shared function.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: every waiting code finishes wherever it is entered; one implementation of the step.  
    - <u>Cons</u>: the step moves into a shared script (`codeEntry.js` or `cardShell.js`).  

  - **Recommendation B**: `pending` returns `kind`, and the Create Account page restores only `login` codes.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: the page stays simple.  
    - <u>Cons</u>: `pending` exposes the kind, which says whether the address has an account, to the browser holding the cookie; the person must go back to `/login`.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **U3** · Coverage / ordering · MEDIUM · tasks.md T015 (US1), T024 (US3), Implementation Strategy  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-06 3:19 PM  
  **Notes**: Recommendation accepted in file 2026-12-06: Recommendation A, tasks.md T015 answers `kind: "create"` with `code-expired` (row kept) until T024 replaces it; T012 tests it; T024 and the Implementation Strategy MVP note say so.  

  From the MVP (T001–T020) on, newcomers also see the code boxes (FR-025), but `verify-code` handles only `kind: "login"` until US3; a newcomer's code has no defined outcome in between.  

  - **Recommendation A** _(recommended)_: In T015, answer `kind: "create"` with a defined response (`code-expired`) until T024 replaces it, and test it.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: the MVP stays small and every outcome is defined; the create-account link still works meanwhile.  
    - <u>Cons</u>: a temporary branch that T024 replaces.  

  - **Recommendation B**: move T021–T025 (US3) into the MVP.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: no temporary behaviour.  
    - <u>Cons</u>: a larger MVP.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **I2** · Inconsistency · MEDIUM · quickstart.md Q4; contracts/api.md A3 row 3; spec FR-011  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ quickstart.md Updated: 2026-12-06 3:14 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-06: Recommendation, quickstart.md Q4 now expects "not correct" five times, then the right code refused as expired.  

  Q4 expects "not correct" four times then "expired"; per A3 the fifth wrong try still answers `wrong-code` (and deletes the row), so it is five "not correct" messages, then "expired" for the right code.  

  - **Recommendation**: Fix Q4 to "five times … then the right one is refused as expired".  

    ➡️ [X] **Accepted**  
    - The contract and FR-011 agree; only the quickstart's count is off.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **I3** · Inconsistency · LOW · research.md R8 vs contracts/api.md A3  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ research.md Updated: 2026-12-06 3:14 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-06: Recommendation, research.md R8 body is now `{code, acceptedTerms?, termsVersion?}`; `staySignedIn`/`tab` come only from the row.  

  R8 lists `staySignedIn?` and `tab?` in the request body while saying the request's own values come from the row; A3's body table omits them.  

  - **Recommendation**: Drop `staySignedIn?`/`tab?` from R8 (the row is authoritative).  

    ➡️ [X] **Accepted**  
    - FR-015 asks for the request's own choice, which only the row holds.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **U4** · Edge case · LOW · spec.md Edge Cases; data-model.md  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md data-model.md Updated: 2026-12-06 3:14 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-06: Recommendation, spec.md Edge Cases gains "Two tabs in one browser" (newest send wins); data-model.md Supersession states the same.  

  Two tabs sending for different addresses: the second send replaces the browser's `signin_binding`, so the first tab's code is refused; not stated.  

  - **Recommendation**: Add an edge case: the newest send in a browser wins; an earlier tab must send again.  

    ➡️ [X] **Accepted**  
    - It records behaviour the design already has, so tests and testers expect it.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **I4** · Ordering · LOW · tasks.md T019 (C10 "restore **Send Log in email**") vs T028 (renames the button)  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-06 3:14 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-06: Recommendation, tasks.md T019 restores the label from one constant; T028 changes only that constant's value.  

  T019 restores a label that T028 introduces later.  

  - **Recommendation**: T019 restores the action's original label variable, so it does not depend on order.  

    ➡️ [X] **Accepted**  
    - One constant for the label; T028 changes its value only.  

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
| FR-009 random, not readable, not logged | ✅ | T002, T003, T012 | |
| FR-010 15 min, once | ✅ | T003, T012 | |
| FR-011 5 tries | ✅ | T002, T003, T012 | see I2 |
| FR-012 supersede | ✅ | T003, T006, T012 | |
| FR-013 shared fate | ✅ | T003, T012, T015, T021 | |
| FR-014 same browser | ✅ | T012, T015 | see I1 |
| FR-015 same login path | ✅ | T015, T012 | |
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
| FR-025a restore | ✅ | T016, T019, T027 | see U1, U2 |
| FR-026 create step | ✅ | T022, T025 | |
| FR-027 Terms before creation | ✅ | T021, T023, T024 | |
| FR-027a not used up by step | ✅ | T021, T024 | |
| FR-028 Create Account page | ✅ | T026, T027 | see U2 |
| FR-029 wording elsewhere | ✅ | T027, T029, T031 | |
| FR-030 pre-terms, native-only, openapi | ✅ | T007, T012, T030 | |
| FR-031 no new cookie/storage | ✅ | T029 | |
| SC-003 guess rate | ✅ | T012 | |
| SC-004 no code in logs/subject | ✅ | T008, T012 | |
| SC-005 links keep working | ✅ | T012, T021 | |
| SC-006 identical response | ✅ | T020 | |

SC-001 and SC-002 are outcome measures, checked manually in T033 (quickstart Q14).

## Constitution Alignment Issues

None reported. The plan's Constitution Check holds: no new table, cookie or dependency; masked logs; no browser logging;
no task-referencing comments planned.

## Unmapped Tasks

None reported. T001 (baseline merge), T032 (contrast) and T033 (verification) are cross-cutting.

## Metrics

- Total Requirements: 33 FR + 4 buildable SC
- Total Tasks: 33
- Coverage %: 100%
- Ambiguity Count: 4 (U1–U4)
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions (as reported)

- No CRITICAL issues. U1 (HIGH) should be resolved before `/speckit-implement`, since it decides whether reload recovery
  works in production at all.
- I1, U2, U3, I2 are small edits to spec.md, contracts/ui.md, contracts/api.md, quickstart.md and tasks.md; I3, U4, I4 are optional.
- `/speckit-analyze-findings` (next) captures these 8 findings with recommendations to accept one at a time.
