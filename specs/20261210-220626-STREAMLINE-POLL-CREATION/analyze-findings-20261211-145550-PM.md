# Specification Analysis Report — specs/20261210-220626-STREAMLINE-POLL-CREATION

## Record

| Record | Value |
|---|---|
| Feature directory | specs/20261210-220626-STREAMLINE-POLL-CREATION |
| Report created | 2026-12-11 123011 PM |
| Analysis captured | 2026-12-11 123011 PM |
| Last updated | 2026-12-11 025329 PM |

A finding is open until this skill marks it ✅ Resolved. To accept a recommendation, mark its box `[X] Accepted`, save
the file, and Type or Say "Next" — or Type or Say "Accept". Do not mark findings resolved yourself.
Findings are listed CRITICAL → HIGH → MEDIUM → LOW; within a severity, in the order the report gave them.
"Next" always returns the first open finding below.

## Findings

### **F1** · Inconsistency · HIGH · tasks.md T018, T020, T028; contracts/api.md A2, A4  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md plan.md Updated: 2026-12-11 1:06 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-11: T018 now makes every `/save` and `/publish` store a non-NULL `setup_steps_seen`; T014 tests it; T028 only merges `stepsSeen`; plan.md records it under Decisions After Analysis.  

  The discard rule (delete a poll whose `setup_steps_seen` is NULL when its edit session ends) is built in US1, but the write that turns NULL into an array on `/save` is in T028 (US2). With US1 alone, a draft saved with today's Save stays NULL and is deleted the next time its edit is cancelled.  

  - **Recommendation**: Move "every `/save` and `/publish` stores a non-NULL `setup_steps_seen`" into T018, with a test in T014.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: US1 can ship alone without deleting a saved draft.  
    - <u>Cons</u>: T018 grows by one write; T028 then only adds `keepSession` and the merge of `stepsSeen`.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **C1** · Coverage · HIGH · `src/routes/pollsApi.ts:1065`; research R4; data-model.md  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md plan.md Updated: 2026-12-11 1:06 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-11: T007 gives a copied poll `setupStepsSeen: []`; T014 tests it; plan.md records the value under Decisions After Analysis (data-model.md is not edited by this skill).  

  The copy-a-poll route also calls `insertPoll`. Nothing says what `setup_steps_seen` a copy gets; if NULL, a copied poll is discarded on its first cancelled edit.  

  - **Recommendation**: State the value for a copy (`'{}'`) in data-model.md and add it to T007 with a test in T014.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: A copied poll is never discarded, and it passes each step once before Go Live.  
    - <u>Cons</u>: One more line in two documents and one more assertion.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **F2** · Inconsistency · MEDIUM · spec.md FR-025, FR-028, US2 narrative; research R9; contracts/ui.md C23, C24  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md Updated: 2026-12-11 1:06 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-11: FR-025 names "Finish set-up" and "Fix: <name>"; FR-028, US2's narrative and scenario 7 say Go Live follows "Finish set-up".  

  The plan adds two primary-button labels the spec does not have: "Finish set-up" on step 6 and "Fix: <name>". The spec says Go Live takes Next's place after the sixth row.  

  - **Recommendation**: Add both labels to FR-025/FR-028 and to US2 scenario 7.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: The spec, the contract and the tests name the same buttons.  
    - <u>Cons</u>: The spec gains two button labels.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **F3** · Inconsistency · MEDIUM · tasks.md Phase 2 note; Dependencies  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-11 1:06 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-11: the Phase 2 note now says US2–US5 depend on it and only US6's server tasks do not.  

  Phase 2 says "US4 and US6 do not depend on it"; Dependencies says US4 comes after US2, which depends on Phase 2.  

  - **Recommendation**: Correct the Phase 2 note: only US6's server tasks are independent.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: One statement of the order.  
    - <u>Cons</u>: None.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **F4** · Inconsistency · MEDIUM · tasks.md T024/T025, T047/T048  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-11 1:06 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-11: removed [P] from T025 and T048, and corrected the three parallel lists.  

  Two pairs of tasks are marked [P] but write the same file (`client-setup-checklist.test.ts`, `invitations-status.test.ts`).  

  - **Recommendation**: Remove [P] from T025 and T048.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: No two parallel tasks write one file.  
    - <u>Cons</u>: None.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **U1** · Underspecification · MEDIUM · research R4; contracts/ui.md C22  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md plan.md Updated: 2026-12-11 2:53 PM  
  **Notes**: Recommendation accepted in file 2026-12-11: Recommendation A, T025 tests and T032 builds the replacement of a discarded poll with the answers kept; plan.md records it.  

  The stale-session sweep discards a never-saved poll while its wizard may still be open (a sleeping device). What the page does when the next Next answers 404 is not stated.  

  - **Recommendation A** _(recommended)_: Add a contract item: the wizard says the poll was discarded and starts a new one, keeping the answers; add a test.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: The creator loses nothing they typed.  
    - <u>Cons</u>: One more path in both card files and one more test.  

  - **Recommendation B**: Leave it: the next Next fails as any failed save does (C22).  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: No new code.  
    - <u>Cons</u>: The creator is told the step was not saved, and every retry fails.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **U2** · Underspecification · MEDIUM · spec.md Edge Cases (audience change); research R13  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md tasks.md plan.md Updated: 2026-12-11 2:53 PM  
  **Notes**: Recommendation accepted in file 2026-12-11: Recommendation A, the spec's edge case now says the invitees are kept; T043 tests it; plan.md records it.  

  The spec says the creator is asked before invitees are dropped; R13 says the rows are kept and points to "the existing question". No task or test covers it.  

  - **Recommendation A** _(recommended)_: Keep the invitees when the audience changes (as the server does today); say so in the spec's edge case and R13, and add a test to T043.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: No change to server behaviour; switching back restores the list.  
    - <u>Cons</u>: Invitee rows stay on a poll that is no longer invitation-only.  

  - **Recommendation B**: Drop the invitees after asking; add the question and the removal to T045 and a test to T043.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: Matches the spec's edge case as written.  
    - <u>Cons</u>: New behaviour and a new server write; a mistaken switch loses the list.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **U3** · Underspecification · MEDIUM · research R3, R11, R15, R19; tasks.md T005, T021, T022, T059, T068  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md plan.md Updated: 2026-12-11 2:53 PM  
  **Notes**: Recommendation accepted in file 2026-12-11: Recommendation A, the four points were read and settled in plan.md (R3 `/admin?create=1`, R11 literal colours, R15 the `ses` option instead of headers, R19 Terraform with its own key); T005, T015, T021, T022, T051, T059 and T068 each have one outcome.  

  Four research points are unconfirmed, so four tasks have two possible outcomes each.  

  - **Recommendation A** _(recommended)_: Resolve T005's four points before implementation and rewrite the four tasks to one outcome each.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: Every task has one outcome.  
    - <u>Cons</u>: Three points need code reading now; R19 needs the developer's choice of AWS key.  

  - **Recommendation B**: Leave T005 as the first task of implementation, as written.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: No work now.  
    - <u>Cons</u>: Four tasks stay conditional.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **U4** · Underspecification · MEDIUM · tasks.md T054, T067; research R22  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md plan.md Updated: 2026-12-11 2:53 PM  
  **Notes**: Recommendation accepted in file 2026-12-11: Recommendation A, T054 requires a date later than `2026-11-06`; T067 sets the day the task is done.  

  `PRIVACY_UPDATED` is to be "the release date", which is not known when the task is done; T054 pins it in a test.  

  - **Recommendation A** _(recommended)_: Have T054 check only that `PRIVACY_UPDATED` is later than `2026-11-06`; T067 sets the date of the day it is done.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: The test does not break when the release slips.  
    - <u>Cons</u>: The date may be a few days before the release.  

  - **Recommendation B**: Name a fixed date in T067 and T054.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: Exact.  
    - <u>Cons</u>: Must be edited if the release moves.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **U5** · Underspecification · MEDIUM · spec.md FR-007; research R3; tasks.md T015  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md plan.md Updated: 2026-12-11 1:06 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-11: T015 tests the new-account path through the Terms; T022 keeps the target through the terms gate; plan.md records it (research.md is not edited by this skill).  

  A first-time guest must accept the Terms between sign-in and the wizard. Whether `create=1` survives the terms gate (`safeNext`) is neither stated nor tested.  

  - **Recommendation**: Add the new-account path to R3 and to T015.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: The first-time creator, the persona of this feature, is covered.  
    - <u>Cons</u>: One more test case.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **U6** · Underspecification · MEDIUM · contracts/api.md A8; plan.md Constitution Check (Security)  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md plan.md Updated: 2026-12-11 1:06 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-11: T062 compares `TopicArn` first and limits the route per IP; T050 tests both; plan.md records it (contracts/api.md is not edited by this skill).  

  The public `POST /api/email-events` has no stated request limit; each unverified request costs a signature check.  

  - **Recommendation**: State in A8 and T062 that `TopicArn` is checked before any signature work and that the route is limited per IP with `consumeRateLimit`; add a test to T050.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: Bounds the cost of unauthenticated requests.  
    - <u>Cons</u>: A limit must be set high enough for SNS bursts.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **A1** · Ambiguity · MEDIUM · contracts/api.md A7  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md plan.md Updated: 2026-12-11 1:06 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-11: T048 and T063 state the 200 answer with the row Waiting and `pendingSend.when` `daily-limit`; plan.md records it (contracts/api.md is not edited by this skill).  

  Fix at the daily email limit: "`429 daily-limit` semantics apply … (the row is fixed and left Waiting)" does not say whether the answer is 200 or 429.  

  - **Recommendation**: State: `200`, the row is fixed and Waiting, and `pendingSend.when` is `daily-limit`; add to T048.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: The fix succeeded, so the answer says so; the pending line explains the wait.  
    - <u>Cons</u>: Differs from resend, which refuses at the limit.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **U7** · Underspecification · MEDIUM · data-model.md (`invitation_history.delivery_result`); tasks.md T055  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md plan.md Updated: 2026-12-11 2:53 PM  
  **Notes**: Recommendation accepted in file 2026-12-11: Recommendation A, the `invitation_history` column is dropped from T055 and from plan.md's Storage line.  

  The column is created but no task writes or reads it.  

  - **Recommendation A** _(recommended)_: Drop the column from data-model.md, plan.md and T055.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: Nothing unused is built.  
    - <u>Cons</u>: A removed invitee's delivery result is not kept.  

  - **Recommendation B**: Keep it and add the write to T058 (`fixInvitee` and remove).  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: The record survives a removal.  
    - <u>Cons</u>: A column nothing reads.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **U8** · Underspecification · MEDIUM · research R18; spec.md Key Entities  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md plan.md Updated: 2026-12-11 2:53 PM  
  **Notes**: Recommendation accepted in file 2026-12-11: Recommendation A, T067's retention row says erasure is on request; T074 documents the SQL statement; plan.md records that no code erases a declined address.  

  Declined addresses are "kept until erased on request", but no task covers erasing one (account deletion included).  

  - **Recommendation A** _(recommended)_: State in R18 and the privacy text that a declined address is erased by hand on request (a documented SQL statement in quickstart.md); no code.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: Honest and small; such requests are rare.  
    - <u>Cons</u>: A manual step.  

  - **Recommendation B**: Add a task: deleting an account also deletes its address's row in `invitation_declines`.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: Automatic for account holders.  
    - <u>Cons</u>: Deleting an account would let invitations reach an address that asked for none; most declined addresses have no account.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **C2** · Coverage · MEDIUM · spec.md FR-054; tasks.md T023, T047  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-11 1:06 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-11: T047 asserts that no card, tab or delta payload carries delivery results, Seen or counts.  

  "Nobody but the poll's creator and administrators sees it" is tested for `setupStepsSeen` only, not for delivery results, Seen or counts.  

  - **Recommendation**: Add to T047: no card, tab or delta payload carries delivery fields or counts.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: The privacy statement is checked by a test.  
    - <u>Cons</u>: One more assertion.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **F5** · Inconsistency · LOW · plan.md Scale/Scope vs Source Code  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ plan.md Updated: 2026-12-11 1:06 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-11: Scale/Scope now says 5 new server files.  

  Scale says 4 new server files; the tree lists 5 (`editSession.ts`, `delivery.ts`, `declines.ts`, `snsSignature.ts`, `emailEvents.ts`).  

  - **Recommendation**: Correct the count.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: Agrees with the tree.  
    - <u>Cons</u>: None.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **S1** · Style · LOW · spec.md:113  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md Updated: 2026-12-11 1:06 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-11: US2 scenario 9 starts on its own line.  

  US2 scenario 9 is joined to the end of scenario 8's line.  

  - **Recommendation**: Put scenario 9 on its own line.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: The list renders as eleven items.  
    - <u>Cons</u>: None.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **C3** · Coverage · LOW · spec.md FR-032; tasks.md T024, T025, T034  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-11 1:06 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-11: T024, T025 and T034 also run through the creator's page.  

  The checklist tests load the administrator's page; only some tasks ask for the creator's page too.  

  - **Recommendation**: Add "and the creator's page" to T024, T025 and T034.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: Both twins are tested.  
    - <u>Cons</u>: Longer test runs.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **C4** · Coverage · LOW · spec.md FR-015, FR-019  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-11 1:06 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-11: T024 tests a Done row turning to Problem; T034 tests that the read view and the wizard show the same values.  

  No test names a Done row turning to Problem after a later change, or the wizard and read view showing the same values.  

  - **Recommendation**: Add both assertions to T024 and T034.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: Both requirements have a test.  
    - <u>Cons</u>: None.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **C5** · Coverage · LOW · spec.md SC-010; tasks.md T047  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-11 1:06 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-11: T047 compares the list row's counts with the invitee list's.  

  The list's counts are tested to add up; that they equal the poll row's counts is not.  

  - **Recommendation**: Add the comparison to T047.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: SC-010 is checked in full.  
    - <u>Cons</u>: None.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **U9** · Underspecification · LOW · tasks.md T035, T066  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-11 1:06 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-11: T035 names `tests/polls-admin-wizard.test.ts`; T066 gives a never-sent invitee a `delivery_ref` first.  

  T035 names two possible files; T066 does not say what the script does for an invitee never sent (no `delivery_ref`).  

  - **Recommendation**: Name one file in T035 (`tests/polls-admin-wizard.test.ts`); in T066, give such an invitee a `delivery_ref` first.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: Both tasks have one outcome.  
    - <u>Cons</u>: None.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **F6** · Terminology · LOW · contracts/ui.md C24, C43, C44  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md tasks.md plan.md Updated: 2026-12-11 2:53 PM  
  **Notes**: Recommendation accepted in file 2026-12-11: Recommendation A, the step button reads "Go to: <name>" in FR-025, T025 and T032; plan.md records it.  

  "Fix" names two things: the step button "Fix: Title" and the invitee action.  

  - **Recommendation A** _(recommended)_: Rename the step button to "Go to: <name>" in research R9, C24, T025 and T032.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: One meaning for Fix.  
    - <u>Cons</u>: "Go to" says less about why.  

  - **Recommendation B**: Leave both.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: No change.  
    - <u>Cons</u>: Two meanings, though in different places.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

## Coverage Summary

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 – FR-003 | Yes | T011, T012, T016, T017 | |
| FR-004 | Yes | T013, T021 | colours depend on T005 (U3) |
| FR-005 | Yes | T011, T013, T016, T019 | |
| FR-006 | Yes | T014, T018, T020 | F1, C1, U1 |
| FR-007 | Yes | T015, T022 | U5 |
| FR-008 | Yes | T011, T016 | |
| FR-009 | No | — | a prohibition; nothing is built |
| FR-010 – FR-013 | Yes | T024, T029, T031 | |
| FR-014, FR-015 | Yes | T034, T036 | C4 |
| FR-016 – FR-020, FR-058 | Yes | T009, T010, T023, T024, T028, T030 | C4 |
| FR-021 – FR-023 | Yes | T027, T029, T033 | |
| FR-024 – FR-030 | Yes | T023, T025, T028, T032 | F2 |
| FR-031 | Yes | T034, T035, T038 | |
| FR-032 | Yes | T004, T026, T039 | C3 |
| FR-033, FR-034 | Yes | T034, T037 | |
| FR-035 – FR-039 | Yes | T039 – T042 | |
| FR-040 | No | — | a prohibition; nothing is built |
| FR-041 – FR-046 | Yes | T043 – T046 | U2 |
| FR-047 – FR-051 | Yes | T047, T053, T058, T061, T064 | |
| FR-052, FR-053 | Yes | T047, T053, T058, T064, T065 | C5 |
| FR-054 | Yes | T054, T067 | C2, U4 |
| FR-055 | Yes | T049, T050, T060 – T062 | U6 |
| FR-056, FR-057 | Yes | T050, T066 | U9 |
| FR-059 | Yes | T048, T058, T063, T064 | A1 |
| FR-060 | Yes | T048, T057 – T059 | U8 |
| SC-001, SC-002, SC-004, SC-005 | Yes | T011, T013, T023 – T025 | |
| SC-007, SC-008, SC-010, SC-011 | Yes | T027, T043, T047, T034, T035 | C5 |
| SC-003, SC-006, SC-009 | — | T072 (by hand) | outcomes of a tester session, not buildable |

## Constitution Alignment Issues

None. The two additions that add moving parts (the public event route, the `aws` provider) are in the plan's Complexity
Tracking. U7 (a column nothing uses) should be settled before implementation so it does not become a Simplicity First
issue.

## Unmapped Tasks

None. T001–T005 are set-up; T069–T075 are the documentation and verification the constitution asks for.

## Metrics

- Total Requirements: 60 functional, 11 success criteria (8 buildable)
- Total Tasks: 75
- Coverage: 97% (58 of 60 functional requirements have a task; the two without are prohibitions)
- Ambiguity Count: 1
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions (as reported)

- No critical issue. F1 and C1 should be settled before `/speckit-implement`: each can delete a creator's saved poll.
- The medium findings are edits to `tasks.md`, `research.md`, `contracts/` and two lines of `spec.md`;
  `/speckit-analyze-findings` walks through them.
