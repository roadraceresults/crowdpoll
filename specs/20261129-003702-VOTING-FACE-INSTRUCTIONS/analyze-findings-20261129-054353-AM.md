# Specification Analysis Report — specs/20261129-003702-VOTING-FACE-INSTRUCTIONS

## Record

| Record | Value |
|---|---|
| Feature directory | specs/20261129-003702-VOTING-FACE-INSTRUCTIONS |
| Report created | 2026-11-29 020306 AM |
| Analysis captured | 2026-11-29 020306 AM |
| Last updated | 2026-11-29 035455 AM |

A finding is open until this skill marks it ✅ Resolved. To accept a recommendation, mark its box `[X] Accepted`, save
the file, and Type or Say "Next" — or Type or Say "Accept". Do not mark findings resolved yourself.
Findings are listed CRITICAL → HIGH → MEDIUM → LOW; within a severity, in the order the report gave them.
"Next" always returns the first open finding below.

## Findings

### **C1** · Inconsistency · HIGH · tasks.md T002; contracts/ui.md V14, V18; `adminCard.js:124,127`  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md research.md contracts/ui.md Updated: 2026-11-29 3:48 AM  
  **Notes**: Recommendation accepted by "Accept all" 2026-11-29: `ask()` gains `backdropValue` (admin passes `false`, the card none) and focuses the first action; tasks.md T002/T003, research.md R10, contracts/ui.md V14 updated.  

  The shared dialog is specified so that a backdrop click does nothing and focus starts on the last action. Today the admin dialog closes as "Keep editing" on a backdrop click and focuses "Keep editing" (the first action). Moving the admin page onto `ask()` as written would change its dialog, which V18 says must stay as it is, and could break `client-admin-discard.test.ts`.  

  - **Recommendation**: Give `ask()` a `backdropValue` option (admin passes `false`, the card passes none, so a backdrop click is ignored there) and focus the first action. Update T002, T003, V14 and research R10 to match.  

    ➡️ [X] **Accepted**  
    - The admin dialog keeps both behaviours exactly; the card's dialog still ignores backdrop clicks, as FR-020 requires.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **C2** · Coverage / Inconsistency · HIGH · spec.md SC-002; `pollCard-m3.css:424` (`.card-flip{ min-height:450px }`), `phone-card-m3.css:5`  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md tasks.md Updated: 2026-11-29 3:54 AM  
  **Notes**: Recommendation accepted in file 2026-11-29: Recommendation A. spec.md SC-002 is limited to the phone layout (the wide card keeps its minimum height, the freed row goes to the bars); tasks.md T007 checks it in the phone layout (no button row in `.actions`, `.card-flip{ min-height:0 }`), with the height measured by hand.  

  SC-002 promises a shorter card on Home. A wide compact card keeps its 450 px minimum height, so removing the button gives the bars more room but doesn't shorten the card. Only phone cards (minimum 0) get shorter. No task checks SC-002.  

  - **Recommendation A** _(recommended)_: Limit SC-002 to the phone layout and add a height assertion to T007; in the wide layout the freed row goes to the bars.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: matches how the layout works; no change to the wide grid's even card heights; one test assertion.  
    - <u>Cons</u>: wide Home cards stay the same height (they show more bars instead).  

  - **Recommendation B**: Keep SC-002 for both layouts and add a task to lower the wide compact card's minimum height (`.card-flip{ min-height }`) by the removed row's height, with a test.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: every Home card gets shorter, as the requirement's reason says.  
    - <u>Cons</u>: changes how many bars fit a wide card and so when "More choices" appears; a grid-wide visual change beyond the requirements' wording.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **U1** · Underspecification · MEDIUM · spec.md FR-019; contracts V15; tasks T027  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md contracts/ui.md research.md tasks.md Updated: 2026-11-29 3:54 AM  
  **Notes**: Recommendation accepted in file 2026-11-29: Recommendation A. A removal gets its own wording ("Discard change?", "Your vote has not been removed yet. Do you want to remove it?", "Keep my vote", "Remove vote"), added to spec.md FR-019, contracts/ui.md V15, research.md R10, and tasks.md T025 and T027.  

  A Dynamic-Vote voter who clears every choice ("Remove vote") and then leaves sees "Discard vote? / Your new vote has not been cast yet. Do you want to cast this vote?" with a "Remove vote" button. The text doesn't fit a removal.  

  - **Recommendation A** _(recommended)_: Give a removal its own wording: headline "Discard change?", text "Your vote has not been removed yet. Do you want to remove it?", buttons "Keep my vote" and "Remove vote". Add it to FR-019, V15 and T025.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: the dialog says what will happen; "Keep my vote" makes clear the recorded vote stays.  
    - <u>Cons</u>: a third wording to build and test.  

  - **Recommendation B**: Keep the one wording for every case, as the requirements give it.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: nothing to add.  
    - <u>Cons</u>: a voter removing their vote is asked to "cast this vote", which may confuse them.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **I1** · Inconsistency · MEDIUM · research R7; tasks T022; `phone-card-m3.css:64`  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md research.md Updated: 2026-11-29 3:48 AM  
  **Notes**: Recommendation accepted by "Accept all" 2026-11-29: tasks.md T022 now clamps `.card-face .voting-instruction-text` to 2 lines on every phone card, as the notes; research.md R7 corrected.  

  The notes' two-line phone clamp applies to every phone card, maximized ones included. T022 clamps the instruction to two lines on compact phone cards only, so on a maximized phone card the two blocks would differ, against FR-014's "same number of lines as the notes".  

  - **Recommendation**: Use the notes' selector (`.card-face .voting-instruction-text` inside the phone block) in T022, and correct R7.  

    ➡️ [X] **Accepted**  
    - The instruction and the notes then always show the same number of lines.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **U2** · Underspecification · LOW · tasks T009  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-11-29 3:48 AM  
  **Notes**: Recommendation accepted by "Accept all" 2026-11-29: tasks.md T009's `pollCard-m3.css` clause replaced by "`pollCard-m3.css` line 148 is replaced in T015".  

  The `pollCard-m3.css` clause is muddled: it mentions the ripple list in `pollCard.js`, which has no `.vote-btn`, and line 148 is already handled by T015.  

  - **Recommendation**: Drop the clause, or say "`pollCard-m3.css` line 148 is replaced in T015".  

    ➡️ [X] **Accepted**  
    - Removes an instruction that points at nothing.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **U3** · Underspecification · LOW · tasks T011; `pollCard.js:743`  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-11-29 3:48 AM  
  **Notes**: Recommendation accepted by "Accept all" 2026-11-29: tasks.md T011 now sets `row.dataset.choiceId = item.id` in `renderPollResults` as a definite step.  

  `.result-row` has no `data-choice-id` today, so "add it if missing" is certain work, not a maybe.  

  - **Recommendation**: Make it a definite step: set `row.dataset.choiceId = item.id` in `renderPollResults`.  

    ➡️ [X] **Accepted**  
    - The bar click cannot find its choice without it.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **I2** · Inconsistency · LOW · tasks T005  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-11-29 3:48 AM  
  **Notes**: Recommendation accepted by "Accept all" 2026-11-29: tasks.md T005 names `tests/client-admin-discard.test.ts` and `tests/client-admin-choices-field.test.ts`.  

  The command `-t "Discard"` with a glob is vague; the admin suites that exercise the dialog are `client-admin-discard.test.ts` and `client-admin-choices-field.test.ts`.  

  - **Recommendation**: Name both suites.  

    ➡️ [X] **Accepted**  
    - A precise command proves the admin dialog unchanged.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

## Coverage Summary

| Requirement Key | Has Task? | Task IDs | Notes |
|---|---|---|---|
| FR-001 Cast Your Vote removed | ✅ | T009, T010, T008 | |
| FR-002 bar opens voting face | ✅ | T011 | |
| FR-003 10-row rule | ✅ | T012 | |
| FR-004 select, scroll, focus | ✅ | T013 | |
| FR-005 after a vote | ✅ | T013 | |
| FR-006 guest | ✅ | T011 | A guest's `canVote` is true (`tabsApi.ts:479`), so the click reaches `/login` |
| FR-007 not votable | ✅ | T011 | |
| FR-008 keyboard | ✅ | T015 | |
| FR-009 hold | ✅ | T010, T011 | |
| FR-010 – FR-012 lines | ✅ | T018 | |
| FR-013 placement | ✅ | T019, T020 | |
| FR-014 clamp | ✅ | T021, T022 | I1 |
| FR-015 recomposed | ✅ | T020 | |
| FR-016 help line removed | ✅ | T023 | |
| FR-017 Cast by change | ✅ | T026 | |
| FR-018 guarded ways off | ✅ | T028 – T030 | |
| FR-019 dialog text | ✅ | T027, T032 | U1 |
| FR-020 dialog outcomes | ✅ | T027 | |
| FR-021 leave page | ✅ | T031 | |
| FR-022 forced flips | ✅ | T025, T027 | |
| FR-023 white text | ✅ | T034 – T037 | |
| FR-024 placeholder | ✅ | T039 | |
| FR-025 refusal | ✅ | T040 | |
| FR-026 corners | ✅ | T042 | |
| FR-027 48 px rows | ✅ | T041 | |
| SC-001 two actions | ✅ | T007, T011, T013 | |
| SC-002 shorter card | ❌ | none | C2 |
| SC-003 every combination | ✅ | T017 | |
| SC-004 ≥ 4.5:1 | ✅ | T034 | |
| SC-005 no silent loss | ✅ | T025 | |
| SC-006 keyboard | ✅ | T007, T015 | |

## Constitution Alignment Issues

None reported. The README and ARCHITECTURE updates come after implementation (T044, T045), the only comment planned in code is an external MDN link (T031), and no browser logging is added.

## Unmapped Tasks

None reported. Setup and polish tasks (T001 – T006, T044 – T048) serve several stories.

## Metrics

- Total requirements: 33 (27 FR, 6 SC)
- Total tasks: 48
- Coverage: 97 % (32 of 33)
- Ambiguity count: 0
- Duplication count: 0
- Critical issues: 0

## Next Actions (as reported)

Nothing is critical, so implementation could start. C1 and C2 should still be settled first: C1 would change the admin dialog by accident, and C2 is a success criterion no task can meet in the wide layout. U1 and I1 are small edits to the spec and tasks.
