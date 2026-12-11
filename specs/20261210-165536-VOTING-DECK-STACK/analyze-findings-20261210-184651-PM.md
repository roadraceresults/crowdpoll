# Specification Analysis Report — specs/20261210-165536-VOTING-DECK-STACK

## Record

| Record | Value |
|---|---|
| Feature directory | specs/20261210-165536-VOTING-DECK-STACK |
| Report created | 2026-12-10 061456 PM |
| Analysis captured | 2026-12-10 061456 PM |
| Last updated | 2026-12-10 063800 PM |

A finding is open until this skill marks it ✅ Resolved. To accept a recommendation, mark its box `[X] Accepted`, save
the file, and Type or Say "Next" — or Type or Say "Accept". Do not mark findings resolved yourself.
Findings are listed CRITICAL → HIGH → MEDIUM → LOW; within a severity, in the order the report gave them.
"Next" always returns the first open finding below.

## Findings

### **U1** · Underspecification · HIGH · spec.md FR-010, FR-017; contracts/ui.md C13, C26; tasks.md T011  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md contracts/ui.md research.md tasks.md Updated: 2026-12-10 6:38 PM  
  **Notes**: Recommendation accepted in file 2026-12-10: Recommendation A, the vote's message is dismissed when a card starts leaving: FR-017 and a new edge case in spec.md, C26 in contracts/ui.md, R6 in research.md, T011 (the call) and T007 (the test) in tasks.md.  

  The vote message, with its Undo button, lives outside `.deck-stack`, so `inert` does not cover it. Undo stays pressable while the card is spinning or after an early pass-over: the vote would be removed, the card would still leave, and the poll would be gone from the deck unvoted.  

  - **Recommendation A** _(recommended)_: Dismiss the vote message (`SharePoll.dismiss`) when a card starts leaving; state it in FR-017 and C26, add it to T011 and a test to T007.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: One line of behaviour; after the Advance time the voter has had the whole wait to press Undo, and nothing can change a card that is on its way out.  
    - <u>Cons</u>: A voter who presses an under-card early loses the Undo for that vote; they can still change it from the grid afterwards.  

  - **Recommendation B**: Keep the message; an Undo pressed while the card is leaving stops the animation and puts the card back on top without its vote.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: Undo is available for the whole time the message is on screen.  
    - <u>Cons</u>: A second path through `leave` (cancel and restore), more state and tests; a card that reverses a spin is odd to watch.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **I1** · Inconsistency · MEDIUM · spec.md FR-008, Story 3 scenario 3; research.md R4; contracts/ui.md C10; tasks.md T013  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md research.md plan.md requirements.md Updated: 2026-12-10 6:38 PM  
  **Notes**: Recommendation accepted in file 2026-12-10: Recommendation A, the strip is the header's top padding plus one title line less 4 px: FR-008, Story 3 scenario 3 and the touch-target assumption in spec.md; R4 in research.md and the Constitution Check row in plan.md no longer call it an open reading; "Stack geometry" in requirements.md says the same.  

  The spec shifts each under-card up by "one title line less 4 px"; the plan uses the under-card's top padding plus one title line less 4 px, so the first title line stays visible as the requirement intends.  

  - **Recommendation A** _(recommended)_: Reword FR-008 and scenario 3 to the plan's reading: the visible strip is the header's top padding plus one title line less 4 px.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: The result is what the requirement describes: the first line of the title visible, with only its bottom few pixels covered.  
    - <u>Cons</u>: The strip is taller than the number accepted in the requirements report (UA1) by the header's padding, about 12 px.  

  - **Recommendation B**: Keep FR-008 as written and change the plan: the shift is exactly one title line less 4 px, and an under-card's title starts at its top edge with no padding above it.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: The spec and the requirements report stay word for word.  
    - <u>Cons</u>: The title touches the card's rounded top edge, unlike every other card header.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **I2** · Inconsistency · MEDIUM · spec.md FR-026, Story 5 scenario 3; contracts/ui.md C40; tasks.md T029, T030  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md Updated: 2026-12-10 6:38 PM  
  **Notes**: Recommendation accepted in file 2026-12-10: Recommendation A, a result bar whose click opens the ballot reads "Click to select": FR-026 and Story 5 scenario 3 in spec.md; C40, T029 and T030 already said so.  

  The spec gives "Click to select" only for a choice of a ballot. The contract also gives it to a result bar of a select-and-cast poll, where a click opens the ballot with that choice ticked. The spec has no wording for that bar.  

  - **Recommendation A** _(recommended)_: Add the case to FR-026 and scenario 3: a result bar whose click opens the ballot reads "Click to select".  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: Every bar that takes a vote has a tooltip that says what the click does; the hint steps aside on it too.  
    - <u>Cons</u>: None beyond one more sentence in the spec.  

  - **Recommendation B**: Leave that bar as today (label and percentage) and remove the case from C40, T029 and T030.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: The spec is unchanged.  
    - <u>Cons</u>: On multiple-choice and Final-Vote polls the bar gets no vote tooltip and the "Show Poll Details" hint stays over it, which is what the requirement set out to fix.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **I3** · Inconsistency · MEDIUM · tasks.md Dependencies, Parallel Opportunities, T010, T030  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-10 6:38 PM  
  **Notes**: Recommendation accepted in file 2026-12-10: the Recommendation: T010 is now `pollCard.js` only and its `votingDeck.js` line is in T011; the dependencies, the parallel list and the US5 example say that T030 waits for T022.  

  The tasks say all of US5 can run beside US1–US4 and "may start after Setup", but T030 edits `pollCard.js`, which the same file's order puts after T010 and T022. T010 is also marked [P] while one of its lines is in `votingDeck.js`.  

  - **Recommendation**: Say that T029, T031 and T032 may run beside the deck stories and T030 waits for T022; move T010's `votingDeck.js` line into T011 and keep [P] for the `pollCard.js` part only.  

    ➡️ [x] **Accepted**  
    - The task list then states one order for `pollCard.js`, and every [P] task touches a single file.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **G1** · Coverage gap · MEDIUM · spec.md FR-011, Assumptions; research.md R7; tasks.md T020, T024  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md research.md Updated: 2026-12-10 6:38 PM  
  **Notes**: Recommendation accepted in file 2026-12-10: the Recommendation: T020 tests that an open Share dialog holds the advance; T024 makes `floatOpen()` see it, unconditionally; R7 in research.md states it as a decision.  

  The spec counts Share's panel as an open panel that holds the advance. T024 only says to read whether the Share dialog is seen by `floatOpen()`, and no test checks it.  

  - **Recommendation**: Add to T020 a test that an open Share dialog holds the advance and its closing restarts it; make T024 unconditional about the outcome.  

    ➡️ [x] **Accepted**  
    - The behaviour is in the spec, so it needs a test whatever the reading of the code turns up.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **G2** · Coverage gap · MEDIUM · spec.md FR-018, SC-003; contracts/ui.md C35; tasks.md T003, T007  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-10 6:38 PM  
  **Notes**: Recommendation accepted in file 2026-12-10: the Recommendation: T007 now checks the three duration properties on `#votingDeck` and that the stylesheet has no time literal (C35).  

  No test checks that the three durations are defined once: that `--deck-spin-ms`, `--deck-flip-ms` and `--deck-fade-ms` are set from the constants and that the stylesheet states no time of its own.  

  - **Recommendation**: Add to T007: the three properties on `#votingDeck` equal 2000ms, 1000ms and 200ms, and `voting-deck-m3.css` has no `animation` duration literal.  

    ➡️ [x] **Accepted**  
    - It is the developer's own additional requirement (adjustable constants), and a literal duration in the stylesheet would silently break it.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **G3** · Coverage gap · LOW · spec.md FR-007, FR-008, SC-004; contracts/ui.md C10–C12; tasks.md T013, T025, T042  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-10 6:38 PM  
  **Notes**: Recommendation accepted in file 2026-12-10: the Recommendation: new task T043 in User Story 1's tests, a stylesheet-text test of the under-card height, the 16 px steps, `--deck-shift` and the card width; the order list, the checkpoint and the task count follow.  

  The stack's geometry (shifts, under-card height, no horizontal scroll) is checked only by hand, since jsdom has no layout.  

  - **Recommendation**: Add a stylesheet-text test for the `min(400px, …)` height, the 16 px steps and `--deck-shift`, as T029 does for the hint rule; keep the manual check for SC-004.  

    ➡️ [x] **Accepted**  
    - A text test cannot prove the layout, but it catches the rule being removed or its numbers changed.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **G4** · Coverage gap · LOW · spec.md Edge Cases (first-vote hint); tasks.md T005  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-10 6:38 PM  
  **Notes**: Recommendation accepted in file 2026-12-10: the Recommendation: T005 names the first-vote hint test as kept.  

  The existing test "moves the first-vote hint to the deck's card…" is not named among the tests kept or rewritten.  

  - **Recommendation**: Name it in T005 as kept, adjusted only for the removed buttons.  

    ➡️ [x] **Accepted**  
    - T005 lists what is removed; saying what stays keeps the hint's test from being dropped with them.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **I4** · Inconsistency · LOW · spec.md FR-013, FR-015  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md Updated: 2026-12-10 6:38 PM  
  **Notes**: Recommendation accepted in file 2026-12-10: the Recommendation: FR-013 starts "When the top card holds no vote of the voter" and points to FR-015 for a card that holds one.  

  FR-013 says a press on a strip MUST discard the top card with the flip, without condition; FR-015 says a voted card spins.  

  - **Recommendation**: Start FR-013 with "When the top card holds no vote of the voter".  

    ➡️ [x] **Accepted**  
    - The two requirements then cover the two cases without overlapping.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **I5** · Inconsistency · LOW · spec.md Assumptions (tooltip verb); research.md R13  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md Updated: 2026-12-10 6:38 PM  
  **Notes**: Recommendation accepted in file 2026-12-10: the Recommendation: the assumption now says the tooltip is the site's own, shown on hover and keyboard focus, and not on a touch long-press for these texts.  

  The spec's assumption speaks of a tooltip needing a hovering pointer; the site's tooltip script also shows tooltips on keyboard focus and on a touch long-press, which the plan handles.  

  - **Recommendation**: Reword the assumption: the tooltip is the site's own, shown on hover and keyboard focus, and not on a touch long-press for these texts.  

    ➡️ [x] **Accepted**  
    - The assumption then matches how tooltips work on this site.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **T1** · Terminology · LOW · spec.md, contracts/ui.md, tasks.md  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md contracts/ui.md tasks.md Updated: 2026-12-10 6:38 PM  
  **Notes**: Recommendation accepted in file 2026-12-10: the Recommendation: "title strip" and "visible strip" are "strip" in the three files; Key Entities in spec.md and a Words note in contracts/ui.md define "strip" and "pass over" and say why the button's name is "Skip to:".  

  The same things have several names: "title strip", "visible strip" and "strip"; "pass over", "discard" and "skip" (the button's name is "Skip to:").  

  - **Recommendation**: Keep "strip" and "pass over" in prose; note once that the accessible name says "Skip to:" by decision (UA5).  

    ➡️ [x] **Accepted**  
    - One name each makes the three documents searchable; the button's name is a decision of the requirements report and stays.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

## Coverage Summary

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 stack of four | Yes | T002, T003, T006, T009 |  |
| FR-002 top card, every choice | Yes | T006 | Existing deck-mode behaviour |
| FR-003 under-card content | Yes | T006, T009, T013 |  |
| FR-004 list and Keep Voting unchanged | Yes | T003 | Existing tests kept |
| FR-005 promotion, scroll | Yes | T007, T011, T026, T027 |  |
| FR-006 width rule | Yes | T019, T021, T025 |  |
| FR-007 heights | Yes | T013 | No automated check (G3) |
| FR-008 shifts | Yes | T013 | Wording differs (I1) |
| FR-009 message, spin | Yes | T007, T010, T011, T014 |  |
| FR-010 only a cast vote | Yes | T007 | Undo during the spin open (U1) |
| FR-011 holding the advance | Yes | T007, T024 | Share panel untested (G1) |
| FR-012 refused vote | Yes | T007 |  |
| FR-013 pass over | Yes | T016, T017, T018 |  |
| FR-014 no return | Yes | T016 |  |
| FR-015 early press spins | Yes | T016, T017 |  |
| FR-016 confirm uncast choices | Yes | T016, T017 |  |
| FR-017 no input while leaving | Yes | T011, T016 | Message's Undo not covered (U1) |
| FR-018 timings defined once | Yes | T003, T014, T018, T028 | No test (G2) |
| FR-019 Show Poll Details, vote in full view | Yes | T020, T022, T023, T024 |  |
| FR-020 Share and Follow | Yes | T020, T022 |  |
| FR-021 end returns to the tab | Yes | T002, T007, T011, T015 |  |
| FR-022 Back, Escape, tab change | Yes | T015 | Existing tests kept |
| FR-023 strip is a button | Yes | T006, T009, T026 |  |
| FR-024 focus | Yes | T026, T027 |  |
| FR-025 reduced motion | Yes | T011, T026, T028 |  |
| FR-026 tooltip texts | Yes | T029, T030, T031 | Select case differs (I2) |
| FR-027 hint hidden | Yes | T029, T032 |  |
| FR-028 accessible name | Yes | T029 |  |
| FR-029 icon removed | Yes | T033–T037 |  |
| FR-030 instructions otherwise unchanged | Yes | T033, T034 |  |
| FR-031 nothing else changes | Yes | T041 | Whole suite |
| SC-002 5 s, 1 s, 2 s | Yes | T007, T016 |  |
| SC-003 one edit per timing | Yes | T003 | No test (G2) |
| SC-004 width, no sideways scroll | Yes | T019, T025, T042 | Manual for scroll (G3) |
| SC-005 keyboard only | Yes | T026, T042 |  |
| SC-006 no motion | Yes | T026, T028 |  |
| SC-007 no poll lost | Yes | T016 |  |
| SC-008 one message on a bar | Yes | T029, T032 |  |
| SC-009 no icon anywhere | Yes | T033 |  |

## Constitution Alignment Issues

None. Tests precede implementation in each story, new code carries no tracking ids, and no new dependency, storage or request is added.

## Unmapped Tasks

None. T001 (baseline), T038–T040 (documents) and T042 (walkthrough) serve the constitution's deliverables, not a single requirement.

## Metrics

- Total Requirements: 31 functional, 9 success criteria (8 need buildable work)
- Total Tasks: 42
- Coverage: 100% (every requirement has at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions (as reported)

- No CRITICAL issue. U1 (HIGH) should be resolved before `/speckit-implement`: it is a way to lose a poll from the deck.
- I1 and I2 are places where the plan reads the spec more precisely than the spec is written; accept the plan's reading or correct the plan.
- The rest are task-list and wording fixes.
