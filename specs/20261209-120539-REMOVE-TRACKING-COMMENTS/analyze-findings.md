# Specification Analysis Report — specs/20261209-120539-REMOVE-TRACKING-COMMENTS

## Record

| Record | Value |
|---|---|
| Feature directory | specs/20261209-120539-REMOVE-TRACKING-COMMENTS |
| Report created | 2026-12-09 012139 PM |
| Analysis captured | 2026-12-09 012139 PM |
| Last updated | 2026-12-09 013142 PM |

A finding is open until this skill marks it ✅ Resolved. To accept a recommendation, mark its box `[X] Accepted`, save
the file, and Type or Say "Next" — or Type or Say "Accept". Do not mark findings resolved yourself.
Findings are listed CRITICAL → HIGH → MEDIUM → LOW; within a severity, in the order the report gave them.
"Next" always returns the first open finding below.

## Findings

### **C1** · Constitution · CRITICAL · plan.md Constitution Check, "Documentation Deliverables" row; tasks.md Phase 7 (T036); constitution.md *Documentation Deliverables*  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md plan.md Updated: 2026-12-09 1:31 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation A, new task T044 [P] adds a `## Remove-tracking-comments script` section to `ARCHITECTURE.md` after `## Populate-poll script`; T037 now commits T044 and `ARCHITECTURE.md`; the dependency graph and parallel list name T044; plan.md's Constitution Check row, Source Code tree and Implementation Order now include the section.  

  The constitution requires README.md and ARCHITECTURE.md to be "generated after the implementation phase of each feature" (created if absent, updated in place). The tasks update `README.md` (T036) but have no task for `ARCHITECTURE.md`; the plan only asserts "unchanged (no runtime component)". Missed by the first analysis.  

  - **Recommendation A** _(recommended)_: Add a task after T036 that adds a short `## Remove-tracking-comments script` section to `ARCHITECTURE.md`, beside its existing dev-script sections (`## File manifest script`, `## Populate-poll script`): what the script processes and excludes, how comments are found per language, the two passes, and the blame-ignore file; reword the plan's Constitution Check row to match.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: follows the document's own precedent — other developer scripts each have a section; meets the MUST unambiguously.  
    - <u>Cons</u>: one more section to keep in step with the script.  

  - **Recommendation B**: Add a task after T036 to review `ARCHITECTURE.md` against the delivered feature and update it in place only if something applies, recording "reviewed, no change" in the task otherwise; reword the plan's row to "reviewed after implementation".  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: smallest change; no new prose if the reviewer judges none is needed.  
    - <u>Cons</u>: the document already describes two other dev scripts, so "no change" would be hard to justify; leaves the decision to implementation time.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **A1** · Ambiguity · MEDIUM · tasks.md T038  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-09 1:31 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation, T038 now wraps the real run itself in `Measure-Command` (or `time`), right after the dry run, and records its seconds against SC-006.  

  T038 runs the sweep, then says to "time the real run" with `Measure-Command { npm run remove-tracking-comments }`; read literally, the timed run comes after the sweep and is a no-op, so it says nothing about SC-006.  

  - **Recommendation**: State that the real run itself is the one wrapped in `Measure-Command` (or `time`), right after the dry run.  

    ➡️ [x] **Accepted**  
    - The recorded time is then the full sweep's, which is what SC-006 measures.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **I1** · Inconsistency · LOW · data-model.md RunSummary; contracts/cli.md K4 `writeChanges`  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ data-model.md Updated: 2026-12-09 1:31 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation, RunSummary gains `written` and `notWritten` (pass 2, from `writeChanges`).  

  `writeChanges` returns `written` / `notWritten` lists that K3 prints, but the data model's RunSummary has no such fields.  

  - **Recommendation**: Add `written: string[]` and `notWritten: string[]` (pass 2) to RunSummary.  

    ➡️ [x] **Accepted**  
    - The data model then holds everything K3 prints.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **F1** · Format · LOW · tasks.md T030  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-09 1:31 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation, T030's stray `)` removed and its broken line rejoined.  

  The last edit left a stray `)` ("…now pointing to this command); leave Principle VI…") and an early line break ("the *Scope of the" / "comment policy*").  

  - **Recommendation**: Remove the `)` and rejoin the line.  

    ➡️ [x] **Accepted**  
    - T030 then reads as one clean instruction.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

## Coverage Summary

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 command and script | ✅ | T002, T003, T004 | |
| FR-002 rewrite only changed files | ✅ | T025, T029 | |
| FR-003 dry run | ✅ | T031, T032 | |
| FR-004 output | ✅ | T025, T029, T031 | |
| FR-005 path arguments | ✅ | T033, T034 | |
| FR-006 two passes, safe writes | ✅ | T026, T028, T029 | pass-2 failure now tested |
| FR-007 idempotent | ✅ | T023, T025, T040 | |
| FR-008 no clean-tree check | ✅ | T025 | |
| FR-009 processed files | ✅ | T025, T027 | |
| FR-010 exclusions | ✅ | T025, T027 | |
| FR-011 catalogue | ✅ | T006, T007 | |
| FR-012 author irrelevant | ✅ | T006, T007 | |
| FR-013 comments only | ✅ | T009, T013, T023 | |
| FR-014 per-language syntax | ✅ | T009–T020 | |
| FR-015 whole comment, comment runs | ✅ | T021–T024 | |
| FR-016 own-line, trailing, both sides | ✅ | T023, T024 | |
| FR-017 nothing else changes | ✅ | T023, T038, T039 | |
| FR-018 EOL, BOM, UTF-8 | ✅ | T023, T025, T026, T028 | |
| FR-019 code check | ✅ | T011, T012, T028 | refusal now tested |
| FR-020 tests | ✅ | T006–T033 | |
| FR-021 constitution 1.3.0 | ✅ | T030 | |
| FR-022 sweep commit | ✅ | T037, T038, T041 | |
| FR-023 blame-ignore file | ✅ | T042 | |
| FR-024 tsc + tests after | ✅ | T039 | |
| SC-001 no references left | ✅ | T040 | |
| SC-002 same test count | ✅ | T001, T039 | |
| SC-003 only comments changed | ✅ | T038, T039 | |
| SC-004 second run no-op | ✅ | T025, T040 | |
| SC-005 dry run matches | ✅ | T031 | |
| SC-006 under 60 s | ✅ | T038 | A1 |

## Constitution Alignment Issues

- C1: Documentation Deliverables — no ARCHITECTURE.md task.
- Principle III: the sweep remains justified in Complexity Tracking and preceded by the amendment (T030 via `/speckit-constitution`, before T038) — correct.

## Unmapped Tasks

None reported.

## Metrics

- Total Requirements: 30 (24 FR, 6 SC)
- Total Tasks: 43
- Coverage: 100% (30/30)
- Ambiguity Count: 1
- Duplication Count: 0
- Critical Issues Count: 1

## Next Actions (as reported)

- Resolve C1 before `/speckit-implement` (a one-task addition to tasks.md plus the plan's Constitution Check wording); it is critical only because a constitution MUST is involved.
- A1 is worth fixing before the sweep (T038), or the SC-006 evidence will be meaningless; I1 and F1 are wording fixes.
- Run `/speckit-analyze-findings` to capture and resolve these four.
