# Specification Analysis Report — specs/20261211-152453-USER-INTERACTION-LOGGING  

## Record  

| Record | Value |  
|---|---|  
| Feature directory | specs/20261211-152453-USER-INTERACTION-LOGGING |  
| Report created | 2026-12-17 013435 PM |  
| Analysis captured | 2026-12-17 013435 PM |  
| Last updated | 2026-12-17 061906 PM |  

A finding is open until this skill marks it ✅ Resolved. To accept a recommendation, mark its box `[X] Accepted`, save  
the file, and Type or Say "Next" — or Type or Say "Accept". Do not mark findings resolved yourself.  
Findings are listed CRITICAL → HIGH → MEDIUM → LOW; within a severity, in the order the report gave them.  
"Next" always returns the first open finding below.  

## Findings  

### **C1** · Coverage gap · HIGH · plan.md (Summary, Source Code); research.md R14; tasks.md T016, T035, T036; spec.md FR-025, FR-026, FR-028, SC-006  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md plan.md research.md tasks.md data-model.md contracts/api.md quickstart.md Updated: 2026-12-17 6:19 PM  
  **Notes**: Recommendation accepted in file 2026-12-17: Recommendation A. The recording store is created whenever Spaces is configured (or, outside production, when the switch is on or `.recordings/` exists), independent of the switch; only the route and the `/api/me` field follow "active". plan.md Summary and Source Code; research.md R8 (creation rule) and R14 (sweep and deletion independent of the switch); tasks.md T016, T035, T036, and the new test cases in T031 (switch off, store present → sweep scheduled) and T032 (switch off → deletion still removes); data-model.md Retention; contracts/api.md A3; quickstart.md step 7. spec.md unchanged (FR-025, FR-026, FR-028, SC-006 now hold as written).  

  The recording store is created only when the feature is active, and both the retention sweep (T035) and the removal on account deletion (T036) depend on it. Once `ENV_VERBOSE_TEST_LOGGING` is set back to `false`, recordings in Spaces are never aged out and a deleted account's recordings are never removed. This breaks FR-025, FR-026, SC-006 and the requirements decision UA4 ("the sweep continues to age the recordings out").  

  - **Recommendation A** _(recommended)_: Create the recording store whenever Spaces is configured (or, outside production, whenever `.recordings/` exists), independent of the switch. Only the route and the `/api/me` field depend on "active". Update R14, T016, T035 and T036, and add a test case: switch off, store present → sweep scheduled, deletion removes recordings.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: Retention and deletion hold for as long as any recording exists, whatever the switch says; this is what UA4 decided.  
    - <u>Cons</u>: Every production start creates an S3 client for recordings and runs one daily listing of `recordings/`, even when the feature has long been off (cheap: one list call a day).  

  - **Recommendation B**: Keep the store tied to "active", and add to the quickstart and README a manual step: before switching the feature off for good, run `npm run recordings -- delete --all`.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: Nothing about recordings runs on a server built without the feature.  
    - <u>Cons</u>: Relies on a person remembering a step; FR-025, FR-026 and SC-006 would have to be reworded, and UA4 contradicted.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **F1** · Inconsistency · HIGH · research.md R11; contracts/recorder.md C5; tasks.md T012, T018  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ research.md contracts/recorder.md tasks.md Updated: 2026-12-17 6:15 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-17: the Recommendation. research.md R11: `poll_creation_submitted` = 2xx to `POST /api/admin/polls/:pid/publish` (started stays the click on `#createPollBtn`); contracts/recorder.md C5: the poll-creation rule; tasks.md T012 (no submit after the draft's 201, submit after publish) and T018 (fetch observer).  

  `POST /api/admin/polls` is sent the moment "Create new poll" is clicked (`adminList.js:1023`, `manageList.js:1021`): it creates the draft. Mapping its 2xx to `poll_creation_submitted` would mark every creation as submitted at the start. The real submission is `POST /api/admin/polls/:pid/publish` (`pollsApi.ts:556`).  

  - **Recommendation**: `poll_creation_started` = 2xx answer to `POST /api/admin/polls` (or the click); `poll_creation_submitted` = 2xx answer to `POST /api/admin/polls/:pid/publish`. Fix R11, C5, T012 and T018.  

    ➡️ [X] **Accepted**  
    - Ties each moment to the request that actually marks it, so "abandoned" means a draft that was started and never published.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **U1** · Underspecification · MEDIUM · research.md R12; contracts/recorder.md C8; contracts/api.md A2  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ research.md contracts/recorder.md contracts/api.md tasks.md Updated: 2026-12-17 6:19 PM  
  **Notes**: Recommendation accepted in file 2026-12-17: Recommendation A. Page-hide beacons are `Blob`s typed `text/plain;charset=UTF-8`, and the route's parser accepts `application/x-ndjson` and `text/plain`. research.md R7 and R12; contracts/recorder.md C8; contracts/api.md A2; tasks.md T011 (text/plain batch stored), T012 (beacon type), T014 (parser) and T019.  

  Page-hide sends use `navigator.sendBeacon` with a `Blob` typed `application/x-ndjson`, which is not a CORS-safelisted type; some browsers have refused or thrown on such beacons. This is not verified, and the route accepts only that type.  

  - **Recommendation A** _(recommended)_: Send beacons as `text/plain;charset=UTF-8`, and have the route's parser accept both types (`express.text({ type: ["application/x-ndjson", "text/plain"] })`). Update C8, A2, T014 and T019.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: A safelisted type is accepted by every browser's `sendBeacon`; the last seconds of a visit are kept.  
    - <u>Cons</u>: The route accepts a second content type; `express.json()` still ignores both, so nothing else changes.  

  - **Recommendation B**: Drop `sendBeacon` and use `fetch` with `keepalive: true` and the NDJSON type for the page-hide flush as well.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: One sending path and one content type.  
    - <u>Cons</u>: Older Safari versions dropped `keepalive` requests on page unload, so the last seconds of a visit are less certain than with a text beacon.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **U2** · Ambiguity · MEDIUM · research.md R11; contracts/recorder.md C5; tasks.md T018  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ research.md contracts/recorder.md tasks.md Updated: 2026-12-17 6:15 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-17: the Recommendation. Watched selectors named as `[role=alert]`, `[role=alertdialog]`, `.m3-snackbar[role=status]`, `.profile-snackbar[role=status]` in research.md R11, contracts/recorder.md C5 and tasks.md T018; tasks.md T012 gains the snackbar case and the negative case (a plain `[role=status]` summary or note).  

  `message_shown` watches every `[role=status]`, but that role also marks summaries and notes that are not messages (`adminCard.js:3056` summary, `:2314` note, the `manageCard.js` strip); their updates would be recorded as "messages shown" and bury the real errors.  

  - **Recommendation**: Watch `role=alert` and `role=alertdialog`, plus the snackbar bar (`role=status` with the snackbar class); name the exact selectors in R11 and C5 and add a negative test case to T012.  

    ➡️ [X] **Accepted**  
    - Keeps the marker list to what a tester is actually told: errors, refusals, dialogs and snackbars.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **A1** · Ambiguity · MEDIUM · tasks.md T024  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-17 6:15 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-17: the Recommendation. tasks.md T024: the "identical to a build made before this feature" check replaced by: builds with the switch unset and `"false"` produce identical outputs, and no page has a `<script>` not in the fixture's source.  

  "The output's page files are identical to a build made before this feature's code" cannot be checked in one test run, and the comparison it names (switch absent) is the build being tested.  

  - **Recommendation**: Replace it with: builds with the switch unset and with `"false"` produce identical outputs, and no page in either has a `<script>` that is not in the fixture's source.  

    ➡️ [X] **Accepted**  
    - A check a test can actually make, and one that still proves FR-002.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **G1** · Coverage gap · LOW · spec.md SC-001, SC-002, SC-005; tasks.md T042  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-17 6:19 PM  
  **Notes**: Recommendation accepted in file 2026-12-17: Recommendation A. tasks.md T042 now names SC-001 (list → replay in under 5 minutes), SC-002 (every vote, creation step and message in the replay) and SC-005 (no visible difference) as outcomes to record under quickstart "Notes".  

  These outcomes are checked only by the manual quickstart walk-through (T042), not by a named step.  

  - **Recommendation A** _(recommended)_: Name them in T042's notes, e.g. "SC-001: list → play under 5 minutes; SC-005: no visible difference".  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: Each success criterion has a named place where it is checked.  
    - <u>Cons</u>: Still a manual check.  

  - **Recommendation B**: Leave T042 as it is; the walk-through covers them implicitly.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: No change.  
    - <u>Cons</u>: Nothing records whether SC-001, SC-002 and SC-005 were met.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **U3** · Underspecification · LOW · data-model.md (context line `colorScheme`); tasks.md T019  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ data-model.md tasks.md Updated: 2026-12-17 6:15 PM  
  **Notes**: Recommendation accepted by "Accept all" 2026-12-17: the Recommendation. `colorScheme.js` read: it sets `data-theme="dark"` on `<html>` and removes it for light, and never reads the device setting, so no `matchMedia` fallback. data-model.md context line `colorScheme` and tasks.md T019 now name `document.documentElement.dataset.theme`.  

  The context line's color scheme comes from "the attribute `colorScheme.js` sets on `<html>`", which is not named or confirmed.  

  - **Recommendation**: Read `colorScheme.js` in T019 and name the attribute, or fall back to `matchMedia("(prefers-color-scheme: dark)")`.  

    ➡️ [X] **Accepted**  
    - Records the scheme the tester actually saw, with a defined fallback.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **D1** · Duplication · LOW · spec.md FR-012, FR-013  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md Updated: 2026-12-17 6:19 PM  
  **Notes**: Recommendation accepted in file 2026-12-17: Recommendation A. spec.md FR-012 now says the three error moments are defined in FR-013; both requirements kept.  

  FR-012 lists "error shown, request failed, script error" among the named moments, and FR-013 defines the same three with their details.  

  - **Recommendation A** _(recommended)_: Keep both, and have FR-012 refer to FR-013 for the error kinds.  

    ➡️ [X] **Accepted**  
    - <u>Pros</u>: One place defines each error kind.  
    - <u>Cons</u>: A one-line spec edit.  

  - **Recommendation B**: Leave the spec as it is.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: No change; the two do not contradict each other.  
    - <u>Cons</u>: The overlap stays.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

## Coverage Summary  

| Requirement Key | Has Task? | Task IDs | Notes |  
|-----------------|-----------|----------|-------|  
| FR-001 | ✅ | T006, T009, T016 | |  
| FR-002 | ✅ | T024, T009 | A1 |  
| FR-003 | ✅ | T025, T028 | |  
| FR-004 | ✅ | — | Nothing added to Site Settings |  
| FR-005 | ✅ | T025, T028 | R5: no manifest in development |  
| FR-006 | ✅ | T003, T024 | |  
| FR-007 | ✅ | T004, T007, T011 | |  
| FR-008 | ✅ | T011, T012, T013, T017 | |  
| FR-009 | ✅ | T011, T014 | |  
| FR-010 | ✅ | T012, T018 | |  
| FR-010a | ✅ | T012, T019 | |  
| FR-011 | ✅ | T011, T012, T014, T019 | U3 |  
| FR-012 | ✅ | T012, T018 | F1, U2 |  
| FR-013 | ✅ | T012, T018 | |  
| FR-014 | ✅ | T018 | |  
| FR-015 | ✅ | T012, T018 | |  
| FR-016 | ✅ | — | Design derives nothing on the server |  
| FR-017 | ✅ | T012, T019 | U1 |  
| FR-018 | ✅ | T008, T011, T014 | |  
| FR-019 | ✅ | T008, T011 | |  
| FR-020 | ✅ | — | No migration (Notes) |  
| FR-021 | ✅ | T005, T008, T016 | |  
| FR-022 | ✅ | T026, T027 | |  
| FR-023 | ✅ | T021–T023 | |  
| FR-024 | ✅ | T025 | |  
| FR-025 | ⚠️ | T031, T034, T035 | C1: only while active |  
| FR-026 | ⚠️ | T032, T036 | C1 |  
| FR-027 | ✅ | T033, T037 | |  
| FR-028 | ⚠️ | T035 | C1 |  
| FR-029 | ✅ | T011, T012, T014 | |  
| FR-030 | ✅ | — | `privacy.html` untouched (T041) |  
| FR-031 | ✅ | T012, T041 | |  
| SC-003 | ✅ | T024 | |  
| SC-004 | ✅ | T011, T012 | |  
| SC-006 | ⚠️ | T031, T032 | C1 |  
| SC-007 | ✅ | T012 | |  

## Constitution Alignment Issues  

None directly; C1 works against "Security, Privacy & Reliability" ("MUST respect user privacy in what it … stores") and should be fixed before implementation.  

## Unmapped Tasks  

None (T001–T003 setup; T038–T042 documentation deliverables and checks; T029/T030 support FR-001/FR-007).  

## Metrics  

- Total Requirements: 32 FRs (FR-001–FR-031 plus FR-010a), 7 success criteria  
- Total Tasks: 42  
- Coverage: 100% of requirements have ≥ 1 task or need none; 3 are covered only while active (C1)  
- Ambiguity Count: 2 (U2, A1)  
- Duplication Count: 1 (D1)  
- Critical Issues Count: 0  

## Next Actions (as reported)  

- No CRITICAL issue. C1 and F1 (HIGH) should be fixed before `/speckit-implement`: both would put the wrong behaviour into code and tests. U1, U2 and A1 are cheap to fix now.  
- The fixes are edits to `research.md`, `contracts/`, `plan.md` and `tasks.md`; no new `/speckit-specify` or `/speckit-plan` is needed.  
