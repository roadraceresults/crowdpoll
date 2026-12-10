# Specification Analysis Report — specs/20261209-120539-REMOVE-TRACKING-COMMENTS

## Record

| Record | Value |
|---|---|
| Feature directory | specs/20261209-120539-REMOVE-TRACKING-COMMENTS |
| Report created | 2026-12-09 010717 PM |
| Analysis captured | 2026-12-09 010717 PM |
| Last updated | 2026-12-09 011500 PM |

A finding is open until this skill marks it ✅ Resolved. To accept a recommendation, mark its box `[X] Accepted`, save
the file, and Type or Say "Next" — or Type or Say "Accept". Do not mark findings resolved yourself.
Findings are listed CRITICAL → HIGH → MEDIUM → LOW; within a severity, in the order the report gave them.
"Next" always returns the first open finding below.

## Findings

### **C1** · Constitution · HIGH · tasks.md T030; constitution.md Governance, *Amendment procedure*  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md research.md Updated: 2026-12-09 1:15 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation A, T030 now runs `/speckit-constitution` with the amendment text and checks that the Sync Impact Report records the template re-validation; research.md R11 says the amendment goes through `/speckit-constitution`.  

  T030 edits `constitution.md` directly; the amendment procedure requires "re-running the constitution workflow so dependent templates are re-validated", which T030 does not include.  

  - **Recommendation A** _(recommended)_: Make T030 run `/speckit-constitution` with the amendment text (or add that step after the edit), and record the template check in the Sync Impact Report.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: follows the constitution's own procedure; the workflow re-checks `.specify/templates/*` and `CLAUDE.md` and writes the Sync Impact Report in its usual form.  
    - <u>Cons</u>: one more skill run inside implementation; the workflow may propose wording that differs from research R11, to be checked against it.  

  - **Recommendation B**: Keep the direct edit in T030, and add to it an explicit check of `.specify/templates/*.md` and `CLAUDE.md` for statements the amendment makes untrue, listed in the Sync Impact Report.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: the amendment text stays exactly as research R11 words it; no extra skill run.  
    - <u>Cons</u>: does the workflow's job by hand; the procedure asks for "re-running the constitution workflow", so this meets its intent rather than its letter.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **G1** · Coverage · MEDIUM · spec.md SC-006; tasks.md T038  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-09 1:15 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation, T038 now times the real run and records the seconds against SC-006.  

  No task measures the 60-second target.  

  - **Recommendation**: In T038, time the real run (e.g. `Measure-Command` / `time`) and record it against SC-006.  

    ➡️ [x] **Accepted**  
    - SC-006 then has a task that proves it, on the real repository, at no extra cost.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **G2** · Coverage · MEDIUM · spec.md SC-003, FR-017; tasks.md T038–T040  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-09 1:15 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation, T038 now reviews `git diff -U0` of the CSS, HTML, PowerShell and Terraform changes for anything but comment lines and trailing-comment cuts (SC-003).  

  Nothing mechanically checks that the sweep changed only comments in CSS, HTML, PowerShell and Terraform files (the token check, FR-019, covers `.ts`/`.js` only).  

  - **Recommendation**: In T038, list the changed non-JS files' diffs with `git diff -U0` and confirm every removed line is part of a comment and no line has an addition other than a trailing-comment cut.  

    ➡️ [x] **Accepted**  
    - SC-003 is then checked on the real sweep for the languages the token check cannot cover.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **G3** · Coverage · MEDIUM · spec.md FR-006 (second half); contracts/cli.md K3; tasks.md T026  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md contracts/cli.md Updated: 2026-12-09 1:15 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation, T026 now tests a pass-2 write failure through the new export `writeChanges(outcomes, cwd)` (a target replaced by a folder), and T029 uses it; contracts/cli.md K4 lists `writeChanges`.  

  The pass-2 write failure (a locked file) has no test.  

  - **Recommendation**: Add to T026 a case where a target file is made read-only or replaced by a folder between passes, expecting exit 1 and the K3 message.  

    ➡️ [x] **Accepted**  
    - Every branch of FR-006 is then tested.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **I1** · Inconsistency · MEDIUM · spec.md FR-006; contracts/cli.md K3  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md contracts/cli.md Updated: 2026-12-09 1:15 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation A, contracts/cli.md K3 and T029 now print `Written:` and `Not written:` each followed by its paths, matching FR-006.  

  On a pass-2 failure FR-006 names "the files written and not written"; K3 prints only a count of written files and names the unwritten ones.  

  - **Recommendation A** _(recommended)_: Align K3 to FR-006: list both the written and the unwritten files by path.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: the developer sees exactly which files hold the sweep after a rare partial failure; the lists are short.  
    - <u>Cons</u>: a longer error message.  

  - **Recommendation B**: Align FR-006 to K3: "the count of files written and the paths not written".  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: shorter output; `git status` already shows the written files.  
    - <u>Cons</u>: the developer has to run `git status` to see them.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **U1** · Underspecification · MEDIUM · tasks.md T037, T041  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-09 1:15 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation, T037 now lists `CLAUDE.md`, the requirements folder, `.specify/feature.json`, `.specify/requirements.json` and `.specify/analyze-findings.json` (everything `git status` shows), so T041's sweep commit holds nothing else.  

  T037 says the tree must be clean after its commit, but its file list omits `CLAUDE.md`, `requirements/20261209-120539-remove-tracking-comments/`, `.specify/feature.json` and `.specify/requirements.json`, all changed by this workflow; T041's "sweep alone" commit relies on it.  

  - **Recommendation**: List them in T037, or say "everything in `git status` except the sweep".  

    ➡️ [x] **Accepted**  
    - The sweep commit then holds nothing else, as FR-022 requires.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **U2** · Underspecification · LOW · tasks.md T025, T031, T033; contracts/cli.md K4 `main(argv)`  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md contracts/cli.md Updated: 2026-12-09 1:15 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation, `main(argv, { cwd })` in contracts/cli.md K4, T004 and T027; T025 passes the scratch folder instead of switching `process.cwd()`.  

  The tests switch `process.cwd()` to a scratch repository; this works under Vitest's default `forks` pool but changes process state for the whole file.  

  - **Recommendation**: Give `main` an optional root: `main(argv, { cwd })`, and update K4.  

    ➡️ [x] **Accepted**  
    - The tests stay independent of the worker pool and of each other; the command line passes nothing, so it runs in the current folder as before.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **G4** · Coverage · LOW · spec.md FR-019; tasks.md T011, T026  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md contracts/cli.md Updated: 2026-12-09 1:15 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation, new export `checkCode(before, after, language)` in contracts/cli.md K4; T011 tests it with a crafted pair, T012 implements it, T028 uses it.  

  The refusal to write when code tokens differ is never exercised (a correct removal cannot trigger it; only a crafted before/after can).  

  - **Recommendation**: Export the per-file check (e.g. `checkFile(before, after, lang)`) and test that a changed token fails with `code would change at line <n>`.  

    ➡️ [x] **Accepted**  
    - The safety net of FR-019 is then proven to catch what it exists for.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **G5** · Coverage · LOW · spec.md FR-008  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-09 1:15 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation, T025 now asserts that a run with an uncommitted edit to a tracked file succeeds (FR-008).  

  No test states that a dirty tree is accepted (T025's untracked `src/new.ts` covers it only incidentally).  

  - **Recommendation**: Add one assertion to T025 that the run succeeds with an uncommitted change to a tracked file.  

    ➡️ [x] **Accepted**  
    - FR-008 then has a test of its own.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **A1** · Ambiguity · LOW · research.md R7 "parenthesised id"; tasks.md T006  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md research.md Updated: 2026-12-09 1:15 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation A, `(C99)` added to T006's positives; research.md R7 now says a parenthesised `C`/`R` id matches whatever it names, and that the dry run is where such a match shows.  

  `\([^()]*\b[RC]\d+\b[^()]*\)` also matches comments like `(C99)` or `(see C11)`; none exists today, but the negative tests do not say so.  

  - **Recommendation A** _(recommended)_: Accept the match as intended — a parenthesised `C`/`R` id is treated as a reference — and add `(C99)` to T006's positives, with a note in research R7 that the dry run is where such a match would show.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: keeps the `(C2)` contract references (several exist, e.g. "restores, whole (C2)") removable; the behaviour is now stated and tested.  
    - <u>Cons</u>: a future comment citing a C standard in parentheses would be removed.  

  - **Recommendation B**: Narrow the pattern: drop `C` from the parenthesised form, keeping only `contract C#` and ranges for contract ids; add `(C99)` to T006's negatives.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: no false match on standards or similar names.  
    - <u>Cons</u>: comments citing a contract item only as `(C2)` — several exist today — would stay.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **I2** · Inconsistency · LOW · spec.md Edge Cases ("its test fixtures"); FR-010; research.md R14  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md Updated: 2026-12-09 1:15 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation, the spec's edge case now reads "its own source file and its test file".  

  The edge case still says "its test fixtures"; FR-010 now says "its test file", and the fixtures are strings inside it.  

  - **Recommendation**: Reword the edge case to "its own source file and its test file".  

    ➡️ [x] **Accepted**  
    - The spec then says one thing in both places.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **I3** · Inconsistency · LOW · spec.md FR-011 (feature-number bullet); research.md R7  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md Updated: 2026-12-09 1:15 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation, the FR-011 bullet now reads "(a feature-number prefix such as `012 T080` qualifies through its id, so it needs no pattern of its own)".  

  FR-011 lists the feature-number prefix as a pattern; R7 says it needs none because an id always follows it. Behaviour is identical.  

  - **Recommendation**: Reword the FR-011 bullet: "(a feature-number prefix such as `012 T080` qualifies through its id)".  

    ➡️ [x] **Accepted**  
    - The spec and the catalogue then match one for one.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **U3** · Underspecification · LOW · spec.md FR-016; research.md R8; tasks.md T023  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md Updated: 2026-12-09 1:15 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation, FR-016 now covers code on both sides (`a /* x */ b`): the comment and the spaces before it go, one space kept where the sides would touch.  

  FR-016 covers own-line and trailing comments only; the code-on-both-sides case (`a /* x */ b`) is decided only in the plan.  

  - **Recommendation**: Add that case to FR-016.  

    ➡️ [x] **Accepted**  
    - T023's `a /* T039 */ b` case then traces to a requirement.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **U4** · Underspecification · LOW · spec.md FR-018; research.md R9  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md Updated: 2026-12-09 1:15 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation, FR-018 now says processed files must be UTF-8, with or without a byte-order mark, and any other file fails the first pass (FR-006).  

  FR-018 says "keep encoding", but the design supports UTF-8 only: a non-UTF-8 file fails and the whole run writes nothing.  

  - **Recommendation**: State it in FR-018/Edge Cases: "files must be UTF-8 (with or without a byte-order mark); any other file fails pass 1".  

    ➡️ [x] **Accepted**  
    - The spec then matches T026's `not valid UTF-8` test.  

  - **Developer Resolution B**:  

    ➡️ [ ] **Accepted**  

### **T1** · Terminology · LOW · spec.md FR-015, Clarifications; data-model.md; contracts/cli.md  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ spec.md research.md data-model.md contracts/cli.md tasks.md plan.md Updated: 2026-12-09 1:15 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation A, "comment run" now names the group of line comments in spec.md (Clarifications answer, FR-015, Edge Cases), research.md R6, data-model.md, contracts/cli.md K4, tasks.md T021–T023 and the plan.md diagram; "run" alone keeps meaning one execution of the command.  

  "Run" means both a group of line comments and one execution of the command.  

  - **Recommendation A** _(recommended)_: Call the comment group a "comment run" everywhere (spec, research R6, data-model, tasks T021–T023); "run" alone keeps meaning one execution of the command.  

    ➡️ [x] **Accepted**  
    - <u>Pros</u>: smallest change; the clarification's wording stays recognisable.  
    - <u>Cons</u>: a few edits across five documents.  

  - **Recommendation B**: Call it "a block of line comments" everywhere.  

    ➡️ [ ] **Accepted**  
    - <u>Pros</u>: no word shared with the command at all.  
    - <u>Cons</u>: "block" is easily confused with a `/* … */` block comment.  

  - **Developer Resolution C**:  

    ➡️ [ ] **Accepted**  

### **F1** · Format · LOW · tasks.md T042  
  <span style="font-size:large">✅ Resolved</span>  
  ✅ tasks.md Updated: 2026-12-09 1:15 PM  
  **Notes**: Recommendation accepted in file 2026-12-09: Recommendation, T042's `[US4]` label dropped; the task now says it completes US4.  

  T042 carries `[US4]` in Phase 7, which is not a story phase.  

  - **Recommendation**: Drop the label, or note in Phase 7 that it completes US4 (the phase title already says so).  

    ➡️ [x] **Accepted**  
    - tasks.md then follows its checklist format rules.  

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
| FR-006 two passes, safe writes | ✅ | T026, T028, T029 | pass-2 failure untested (G3) |
| FR-007 idempotent | ✅ | T023, T025, T040 | |
| FR-008 no clean-tree check | ⚠️ | (T025 incidentally) | G5 |
| FR-009 processed files | ✅ | T025, T027 | |
| FR-010 exclusions | ✅ | T025, T027 | |
| FR-011 catalogue | ✅ | T006, T007 | |
| FR-012 author irrelevant | ✅ | T006, T007 | follows from FR-011 |
| FR-013 comments only | ✅ | T009, T013, T023 | |
| FR-014 per-language syntax | ✅ | T009–T020 | |
| FR-015 whole comment, runs | ✅ | T021–T024 | |
| FR-016 lines and trailing | ✅ | T023, T024 | U3 |
| FR-017 nothing else changes | ✅ | T023, T039 | G2 |
| FR-018 EOL, BOM, encoding | ✅ | T023, T025, T028 | U4 |
| FR-019 code check | ✅ | T011, T012, T028 | refusal untested (G4) |
| FR-020 tests | ✅ | T006–T033 | |
| FR-021 constitution 1.3.0 | ✅ | T030 | C1 |
| FR-022 sweep commit | ✅ | T038, T041 | U1 |
| FR-023 blame-ignore file | ✅ | T042 | |
| FR-024 tsc + tests after | ✅ | T039 | |
| SC-001 no references left | ✅ | T040 | |
| SC-002 same test count | ✅ | T001, T039 | |
| SC-003 only comments changed | ⚠️ | T039 (partly) | G2 |
| SC-004 second run no-op | ✅ | T025, T040 | |
| SC-005 dry run matches | ✅ | T031 | |
| SC-006 under 60 s | ❌ | — | G1 |

## Constitution Alignment Issues

- C1: the amendment procedure (re-validate templates) is not in T030.
- Principle III: the sweep itself is justified in plan.md Complexity Tracking and preceded by the amendment (T030 before T038) — correct sequencing, not a violation.

## Unmapped Tasks

None reported. (T001 baseline, T035 and T043 validation serve SC-002, FR-020 and the quickstart.)

## Metrics

- Total Requirements: 30 (24 FR, 6 SC)
- Total Tasks: 43
- Coverage: 93% (28/30 with ≥1 task; FR-008 implicit, SC-006 none)
- Ambiguity Count: 1
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions (as reported)

- No CRITICAL issues: `/speckit-implement` may follow once findings are handled.
- Settle C1 before T030 runs, and U1 before the sweep commits (T037, T041).
- G1–G3 and I1 are small additions to tasks.md / contracts/cli.md; the LOW items are wording fixes in spec.md and a test case each (G4, G5, A1).
