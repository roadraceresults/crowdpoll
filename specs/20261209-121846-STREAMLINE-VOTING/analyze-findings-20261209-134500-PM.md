# Specification Analysis Report — specs/20261209-121846-STREAMLINE-VOTING

## Record

| Record | Value |
|---|---|
| Feature directory | specs/20261209-121846-STREAMLINE-VOTING |
| Report created | 2026-12-09 013042 PM |
| Analysis captured | 2026-12-09 013042 PM |
| Last updated | 2026-12-09 014017 PM |

A finding is open until this skill marks it ✅ Resolved. To accept a recommendation, mark its box `[X] Accepted`, save
the file, and Type or Say "Next" — or Type or Say "Accept". Do not mark findings resolved yourself.
Findings are listed CRITICAL → HIGH → MEDIUM → LOW; within a severity, in the order the report gave them.
"Next" always returns the first open finding below.

## Findings

### **D1** · Constitution · CRITICAL · tasks.md T001  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-09 1:40 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: T001 now creates the sheet with no comment or one link to the Material 3 cards guideline.  

  T001 asks for "a header comment saying what the sheet styles" in `voting-deck-m3.css`. Principle VI allows comments only to point to external documentation.  

  - **Recommendation**: Reword T001: the header comment points only to an external document (the M3 guideline the sheet follows), or the file has none.  

    ➡️ [X] **Accepted**  
    - T001 then creates `voting-deck-m3.css` with no comment, or with one link to the Material 3 cards guideline; the constitution is not touched.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **F1** · Inconsistency · HIGH · spec.md FR-008 and the "More choices that fit" edge case; research.md R10; tasks.md  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md tasks.md requirements.md Updated: 2026-12-09 1:40 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation A; FR-008, the More choices edge case and SC-003 restated in spec.md; a Show all case added to T010; the RS7 sentence revised in requirements.md.  

  FR-008 says More choices "MUST expand the list in place where it fits". In the code a grid card has a fixed size and its "Show all n choices" button opens the maximized view; only the phone's maximized view toggles in place. The plan does not address it and no task implements or restates it.  

  - **Recommendation A** _(recommended)_: Restate FR-008 as what the code does: Show all opens the poll's full view on the results face, never a ballot, never changing the selection; inside the full view on a phone it expands in place.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: No new layout work; grid cards keep one size, so the grid does not jump; bars in the full view vote by the same rules.  
    - <u>Cons</u>: One tap more than "in place" for a voter who wants a hidden choice; it departs from the wording accepted in RS7, so `requirements.md` is revised too.  

  - **Recommendation B**: Add tasks that grow a grid card in place to show every choice, up to a limit, and open the full view only beyond it.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: Matches RS7 as accepted; a hidden choice is reachable without leaving the grid.  
    - <u>Cons</u>: Cards of different heights in one grid row; new sizing code beside `fitting()` and `barsThatFit`; several layout tests change.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **U1** · Underspecification · HIGH · spec.md FR-001, FR-006; research.md R4; tasks.md  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md tasks.md Updated: 2026-12-09 1:40 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation A; FR-001a added to spec.md; T061 (test) and T062 (hide the Vote tab) added to US1 in tasks.md.  

  The maximized view has a **Vote** tab (`index.html` `data-extra="vote"`, `tabs.js` 626–648) that opens the ballot for any poll. No artifact says what it does on a tap poll, where bars already vote. The ballot would still work there, giving two ways to vote with different rules.  

  - **Recommendation A** _(recommended)_: Hide the Vote tab on tap polls: their bars are the only way to vote. Add the rule to the spec and a task and a test to US1.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: One way to vote per kind of poll, as FR-001 says; no ballot, Cast or discard question on a tap poll anywhere.  
    - <u>Cons</u>: A voter used to the Vote tab no longer finds it on these polls; the Poll Tab Menu has three tabs on some polls and four on others.  

  - **Recommendation B**: Keep the Vote tab on every poll as a second way: on a tap poll it opens the ballot, where a choice is selected and cast with Cast.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: No change to the maximized view's menu.  
    - <u>Cons</u>: Two gestures for the same poll, and the instructions must describe both.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **U2** · Underspecification · MEDIUM · spec.md FR-031; contracts/ui.md C23; tasks.md T045  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md tasks.md Updated: 2026-12-09 1:40 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: FR-031 extended to the maximized and deck cards in spec.md; T034 and T045 extended in tasks.md.  

  The hint goes to "the first card of the shown grid". A newcomer who follows a link sees one poll maximized, with the grid hidden, so the visitor the hint is meant for never sees it. The deck card is not covered either.  

  - **Recommendation**: Extend FR-031, C23 and T045: when a poll is shown maximized (or in the deck) and is votable, that card carries the hint.  

    ➡️ [X] **Accepted**  
    - The hint follows the card the visitor is looking at; there is still at most one hint on screen. T034 gains the maximized and deck cases.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **F2** · Inconsistency · MEDIUM · spec.md FR-013; contracts/ui.md C11–C12; tasks.md T008  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-09 1:40 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: T018 now passes `duration: 6000` for every vote message.  

  FR-013 says the vote's message stays 6 seconds. C11 and T008 give 6000 ms only when the message has actions; a Final-Vote poll's message with no Keep voting has none and would last 3 seconds.  

  - **Recommendation**: In T018 pass `duration: 6000` for every vote message, and say so in C12.  

    ➡️ [X] **Accepted**  
    - Other callers of the snackbar keep 3000 ms.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **U3** · Underspecification · MEDIUM · tasks.md T051, T052  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md plan.md Updated: 2026-12-09 1:40 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: the options are named `voteMessageActions(pid)` and `onVoteUndone(pid)` in T018, T051 and T052, and listed in plan.md's `pollCard.js` line.  

  Two card options are described without names: "a callback the deck passes in `cardOpts`" (Undo) and "a card option the message reads" (Keep voting). T018 does not mention either, so `announceVote` as tasked cannot add Keep voting.  

  - **Recommendation**: Name them (for example `opts.voteMessageActions(pid)` and `opts.onVoteUndone(pid)`), add them to T018, and list them in the plan's `pollCard.js` line.  

    ➡️ [X] **Accepted**  
    - T018, T051 and T052 then refer to the same two names, and research R13 names them.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **G1** · Coverage gap · MEDIUM · spec.md FR-021; contracts/ui.md C18; tasks.md T019  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-09 1:40 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: the `beforeunload` case added to T010.  

  T019 implements the leave prompt for a waiting vote, but no test task asserts it.  

  - **Recommendation**: Add the `beforeunload` case to T010 or T005.  

    ➡️ [X] **Accepted**  
    - It goes into T010, since the prompt is the card's (`syncLeavePrompt`), not the queue's.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **U4** · Underspecification · MEDIUM · tasks.md T038; spec.md FR-030  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-09 1:40 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: T038 and T030 extended to the `panel` and `maximized` places.  

  `votingHowLine` has separate wording for the `panel` and `maximized` places ("Select one… Then click Cast this vote"). T038 names only the grid wording, so a tap poll's maximized panel would keep describing Cast.  

  - **Recommendation**: Extend T038 and T030 to every place.  

    ➡️ [X] **Accepted**  
    - The tap-poll sentences of C22 are used on the grid, in the float, in the maximized box and in the panel.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **A1** · Ambiguity · LOW · spec.md FR-006, US2; research.md R4  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md requirements.md Updated: 2026-12-09 1:40 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: an Assumptions sentence names the ballot face in spec.md; the UA1 sentence revised in requirements.md.  

  The plan meets "select on the card" with the card's ballot face (the flip). The spec's wording allows it, but a reader of the requirements ("on the card's front") would not expect it. It is recorded only in research.  

  - **Recommendation**: Add one sentence to the spec's Assumptions naming the ballot face.  

    ➡️ [X] **Accepted**  
    - `requirements.md` (UA1) is revised to say "on the card" too, so the two documents agree.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **G2** · Coverage gap · LOW · spec.md FR-010, FR-012, FR-016  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-09 1:40 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: T063 (vote history) and T064 (reduced-motion rule) added to US1; FR-010 stays a quickstart check.  

  Three requirements rest on existing behaviour and have no test task: a scroll is not a tap (R9), bars move under reduced motion (T020 is conditional), and Undo is recorded in the vote history.  

  - **Recommendation**: Keep FR-010 to the quickstart; add one server assertion for FR-016 to an existing vote test; add a CSS-rule assertion for FR-012.  

    ➡️ [X] **Accepted**  
    - Two new test tasks; FR-010 stays a hand check, because jsdom cannot scroll.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **F3** · Inconsistency · LOW · spec.md FR-032; contracts/api.md  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md Updated: 2026-12-09 1:40 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: an edge case added about reloading within a second of the first vote.  

  FR-032 says the hint is "never" shown again after a vote. The batch writer lands the vote about a second later, so a reload inside that second can show it once more. The API contract says so; the spec does not.  

  - **Recommendation**: Add the one-second caveat to the spec's edge cases.  

    ➡️ [X] **Accepted**  
    - FR-032 itself is unchanged.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **T1** · Terminology · LOW · spec.md FR-031 ("of the page"); C23 ("of the shown grid")  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md Updated: 2026-12-09 1:40 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: FR-031 now says "of the tab shown" (made with U2's edit).  

  Two phrases for where the hint goes.  

  - **Recommendation**: Use "of the tab shown" in both, with U2's addition.  

    ➡️ [X] **Accepted**  
    - Wording only.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **S1** · Style · LOW · plan.md Scale/Scope  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ plan.md Updated: 2026-12-09 1:40 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Scale/Scope now says 5 scripts and 1 page.  

  "6 changed client scripts (… `index.html` counted with them)" lists five scripts and a page.  

  - **Recommendation**: Say "5 scripts and 1 page".  

    ➡️ [X] **Accepted**  
    - Wording only.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

## Coverage Summary

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001–FR-003a, FR-005 | Yes | T010, T013, T016, T017 | |
| FR-004 | Yes | T010, T023, T026 | |
| FR-006, FR-007, FR-009 | Yes | T023–T027 | A1 |
| FR-008 | **No** | — | F1 |
| FR-010 | No | — | G2; met by the `click` event (R9) |
| FR-011, FR-012 | Yes | T010, T014, T020 | FR-012 conditional (G2) |
| FR-013–FR-015 | Yes | T011, T018, T027 | F2 |
| FR-016 | Partial | T018 | no server assertion (G2) |
| FR-017 | Yes | T010, T016 | |
| FR-018–FR-020 | Yes | T005, T007, T023, T027 | |
| FR-021 | Partial | T019 | no test (G1) |
| FR-022–FR-024 | Yes | T014, T020–T022, T028, T029 | |
| FR-025–FR-030 | Yes | T030–T032, T035–T040 | U4 |
| FR-031–FR-034 | Yes | T033, T034, T041–T045 | U2, F3 |
| FR-035–FR-044 | Yes | T046–T055 | U3 |
| FR-045–FR-047 | Yes | T010, T025, T059 | U1 |
| FR-048 | Yes | T039, T056 | |
| SC-001–SC-011 | Yes | T005, T010, T022, T023, T030, T034, T046 | checked by tests |

## Constitution Alignment Issues

D1 only (Principle VI, a comment that describes code). The documentation phase the constitution requires is present (T056–T058).

## Unmapped Tasks

None. T001–T004 are setup, T058–T060 are project practice.

## Metrics

- Total requirements: 52 functional, 11 success criteria
- Total tasks: 60
- Coverage: 50 of 52 functional requirements have at least one task (96%); 2 more are partial
- Ambiguity count: 1
- Duplication count: 0
- Critical issues: 1

## Next Actions (as reported)

- Resolve D1 before `/speckit-implement`; it is a one-line change to T001.
- F1 and U1 are product decisions and should be settled first too: both change what US1 builds.
- The rest can be applied as edits to `spec.md`, `contracts/ui.md` and `tasks.md`.
