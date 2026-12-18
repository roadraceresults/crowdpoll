# Specification Analysis Report — specs/20261211-152453-USER-INTERACTION-LOGGING  

## Record  

| Record | Value |  
|---|---|  
| Feature directory | specs/20261211-152453-USER-INTERACTION-LOGGING |  
| Report created | 2026-12-18 094016 AM |  
| Analysis captured | 2026-12-18 094016 AM |  
| Last updated | 2026-12-18 100358 AM |  

A finding is open until this skill marks it ✅ Resolved. To accept a recommendation, mark its box `[X] Accepted`, save  
the file, and Type or Say "Next" — or Type or Say "Accept". Do not mark findings resolved yourself.  
Findings are listed CRITICAL → HIGH → MEDIUM → LOW; within a severity, in the order the report gave them.  
"Next" always returns the first open finding below.  

## Findings  

### **I1** · Inconsistency · MEDIUM · tasks.md T016, T022, T023, T031; research.md R8, R14  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ research.md tasks.md data-model.md plan.md Updated: 2026-12-18 10:03 AM  
  **Notes**: Recommendation accepted in file 2026-12-18: Recommendation A. The orphan rule runs only on the Spaces store; the folder store keeps the 90-day rule only, so downloaded production recordings survive a local start. RecordingStore gains `kind: "spaces" | "folder"`. research.md R8 and R14; tasks.md T008 (kind), T031 (spaces store removes orphans; folder store keeps an unknown account part under 90 days) and T034; data-model.md Retention; plan.md Source Code (retention.ts).  

  Since the C1 fix, a development server creates the folder store whenever `.recordings/` exists, and then schedules the retention sweep. The download tool (T022/T023) puts production recordings into the same `.recordings/` folder, under the same names. Production account ids are not in the local database. So the sweep's orphan rule would delete every downloaded recording the next time a local server starts.  

  - **Recommendation A** _(recommended)_: Apply the orphan rule only to the Spaces store; the folder store keeps only the 90-day rule. Add a T031 case: a folder-store part from an unknown account younger than 90 days is kept.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: Downloads survive a local server start, and they still age out after 90 days on the developer's machine; one condition in `removeOldAndOrphaned`.  
    - <u>Cons</u>: A local test account deleted straight in SQL leaves its local recordings until they are 90 days old (deletion through Settings still removes them at once).  

  - **Recommendation B**: Have the tool download into a folder of its own (`.recordings/downloads/`), outside the server's folder store, so the server's sweep never sees downloads.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: The sweep keeps both rules on every store; local and downloaded recordings are kept apart.  
    - <u>Cons</u>: Downloaded copies never age out on their own; the tool must read two places when listing locally, and quickstart steps 5–7 change.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **U4** · Underspecification · MEDIUM · research.md R11 (`request_failed`); contracts/recorder.md C2, C6; tasks.md T017, T019  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ research.md contracts/recorder.md tasks.md Updated: 2026-12-18 9:41 AM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-18: the Recommendation. The recorder sends its batches with the original `fetch`, saved before wrapping, and never records `/api/test-recordings` as a moment. research.md R11 (`request_failed` row); contracts/recorder.md C2; tasks.md T012 C2 (a 429 to a batch → no `request_failed`), T017 (save the original `fetch`) and T019 (`send` uses it).  

  The recorder replaces `window.fetch` with its own wrapper and sends its own batches with `fetch`. Nothing says whether those sends go through the wrapper. If they do, a refused or failed send (a 429, a network drop) becomes a `request_failed` event. That event is then queued for the next send, so the recording fills with entries about the recorder itself, and FR-017 says a failed send should leave no trace.  

  - **Recommendation**: Send batches with the original `fetch` saved before wrapping, and never record `/api/test-recordings` as a moment. Add to C2 and T012: a 429 answer to a batch produces no `request_failed`.  

    ➡️ [X] **Accepted**  
    - Keeps the recording about the tester's visit, not about the recorder, and makes a failed send leave no trace as FR-017 asks.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **U5** · Underspecification · LOW · spec.md FR-029; research.md R5; tasks.md T016, T028  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ research.md tasks.md Updated: 2026-12-18 9:41 AM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-18: the Recommendation. Exactly one `[test-recording]` start-up line, including `Recording off; store: spaces | folder .recordings | none` when the switch is off. research.md R5; tasks.md T016 (the three lines) and T025 (the off line, with and without a store).  

  FR-029 asks for one start-up line saying whether the feature is available. T016 gives the "Recording available…" line and T028 gives the mismatch line. Nothing gives the line for the switch being off, which since C1 can come with a store still present.  

  - **Recommendation**: Name it in T016, e.g. `[test-recording] Recording off; store: spaces | folder .recordings | none`, and test it in T025.  

    ➡️ [X] **Accepted**  
    - Every start-up states the feature's state in exactly one line, and shows whether retention is still running.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

## Coverage Summary  

| Requirement Key | Has Task? | Task IDs | Notes |  
|-----------------|-----------|----------|-------|  
| FR-001 | ✅ | T006, T009, T016 | |  
| FR-002 | ✅ | T009, T024 | |  
| FR-003 | ✅ | T025, T028 | |  
| FR-004 | ✅ | — | Nothing added to Site Settings |  
| FR-005 | ✅ | T025, T028 | |  
| FR-006 | ✅ | T003, T024 | |  
| FR-007 | ✅ | T004, T007, T011 | |  
| FR-008 | ✅ | T011, T012, T013, T017 | |  
| FR-009 | ✅ | T011, T014 | |  
| FR-010 | ✅ | T012, T018 | |  
| FR-010a | ✅ | T012, T019 | |  
| FR-011 | ✅ | T011, T012, T014, T019 | |  
| FR-012 | ✅ | T012, T018 | |  
| FR-013 | ✅ | T012, T018 | U4 |  
| FR-014 | ✅ | T018 | |  
| FR-015 | ✅ | T012, T018 | |  
| FR-016 | ✅ | — | Server derives nothing by design |  
| FR-017 | ✅ | T011, T012, T014, T019 | U4 |  
| FR-018 | ✅ | T008, T011, T014 | |  
| FR-019 | ✅ | T008, T011 | |  
| FR-020 | ✅ | — | No migration (Notes) |  
| FR-021 | ✅ | T005, T008, T016 | I1 |  
| FR-022 | ✅ | T026, T027 | |  
| FR-023 | ✅ | T021–T023 | I1 |  
| FR-024 | ✅ | T025 | |  
| FR-025 | ✅ | T031, T034, T035 | Switch-independent now |  
| FR-026 | ✅ | T032, T036 | Switch-independent now |  
| FR-027 | ✅ | T033, T037 | |  
| FR-028 | ✅ | T031, T032, T035 | |  
| FR-029 | ✅ | T011, T014, T016 | U5 |  
| FR-030 | ✅ | — | `privacy.html` untouched (T041) |  
| FR-031 | ✅ | T012, T041 | |  
| SC-001 | ✅ | T042 | manual |  
| SC-002 | ✅ | T042 | manual |  
| SC-003 | ✅ | T024 | |  
| SC-004 | ✅ | T011, T012 | |  
| SC-005 | ✅ | T042 | manual |  
| SC-006 | ✅ | T031, T032 | |  
| SC-007 | ✅ | T012 | |  

## Constitution Alignment Issues  

None reported.  

## Unmapped Tasks  

None reported.  

## Metrics  

- Total requirements: 32 functional requirements (FR-001–FR-031 plus FR-010a) and 7 success criteria  
- Total tasks: 42  
- Coverage: 100% (SC-001, SC-002 and SC-005 are checked by hand in T042)  
- Ambiguity count: 0  
- Duplication count: 0  
- Critical issues: 0  

## Next Actions (as reported)  

- No critical or high findings, so you can go ahead with `/speckit-implement`.  
- I1 and U4 are worth fixing first. Both are small edits to `research.md`, `contracts/recorder.md` and `tasks.md`, and both would otherwise make it into code and tests: I1 deletes downloaded recordings on a development machine, and U4 fills recordings with entries about the recorder's own failed sends.  
- U5 is a one-line addition to T016.  
- To work through them: `/speckit-analyze-findings`, then "Accept all".  
