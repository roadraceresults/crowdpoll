# Implementation Plan: Remove Tracking Comments

**Branch**: `remove-comments` | **Date**: 2026-12-09 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/20261209-120539-REMOVE-TRACKING-COMMENTS/spec.md`

## Summary

A developer script, `npm run remove-tracking-comments`, removes from the project's code every comment that cites a
tweak, a requirement, a task, a story, a research or contract item, a finding or a spec path, whole, and changes
nothing else. Comments are found by each language's syntax: the TypeScript parser for `.ts`/`.js`/`.mjs` (so strings,
template literals and regular expressions are never mistaken for comments), small hand scanners for CSS, HTML,
PowerShell and Terraform. A run checks every file first and writes nothing if any fails; for TypeScript and
JavaScript it proves the code tokens are unchanged before writing. The constitution is amended (1.3.0) to allow the
sweep, the sweep is committed alone, and its hash goes in a new `.git-blame-ignore-revs`.

## Technical Context

**Language/Version**: TypeScript 5.8 on Node ≥ 22, ES modules, run by `tsx` like the other dev scripts

**Primary Dependencies**: `typescript` (already a devDependency: `ts.createSourceFile`); Node's `fs`, `path`, `url`,
`child_process` (`git ls-files`). No new package.

**Storage**: N/A (reads and rewrites source files in the work tree)

**Testing**: Vitest (`tests/remove-tracking-comments.test.ts`, fixtures as strings); then the whole suite and
`npx tsc --noEmit` after the sweep

**Target Platform**: a developer's machine (Windows and Unix), inside a git work tree

**Project Type**: developer CLI script inside the existing web-service repository

**Performance Goals**: a full run over ~540 files in under 60 seconds (SC-006); expected a few seconds

**Constraints**: only comments change (FR-013, FR-017); line endings, byte-order mark and encoding kept (FR-018); no
file half-written (FR-006); idempotent (FR-007)

**Scale/Scope**: 541 processed files, 204 holding references, about 2,350 references today

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|---|---|---|
| I. Think Before Coding | ✅ | 14 requirement findings and 2 clarifications resolved; two exclusions found in planning (vendor, fixtures) written into FR-010 with their reason (R10). |
| II. Simplicity First | ✅ | One script file, no new dependency, hand scanners only where no parser is at hand; the Terraform scanner is kept because the requirements (UA2, UA4) put `.tf` in scope. |
| III. Surgical Changes | ⚠️ → ✅ | The sweep touches ~204 files for a reason other than their own change, which the Governance *Scope of the comment policy* clause forbids today. Justified by the amendment of FR-021 / R11, made in this feature before the sweep; the sweep is a commit of its own. See Complexity Tracking. |
| IV. Goal-Driven Execution | ✅ | SC-001 to SC-006 and the quickstart give each step a check; tests first for the script. |
| V. Code Quality | ✅ | Single-purpose exported functions (contract K4); errors reported per file and exit 1, never a crash or half-written file; the script logs what it changed (operator-side). |
| VI. Self-Documenting Code | ✅ | The feature enforces it; the script and its test carry no tracking comments (their patterns live in regular expressions and strings). |
| Security, Privacy & Reliability | ✅ | Only git-tracked files inside the repository; `git` called with `execFileSync` and an argument list, no shell; no network. |
| Documentation Deliverables | ✅ | After implementation: `README.md` dev-command block gains the command (T036); `ARCHITECTURE.md` gains a `## Remove-tracking-comments script` section beside its other dev-script sections (T044). |

**Post-design re-check (after Phase 1)**: unchanged — the design adds no dependency, no runtime component and no
stored state; the only governance change is the planned amendment.

## Project Structure

### Documentation (this feature)

```text
specs/20261209-120539-REMOVE-TRACKING-COMMENTS/
├── plan.md              # This file
├── research.md          # Phase 0: R1–R14
├── data-model.md        # Phase 1: in-memory entities of one run
├── quickstart.md        # Phase 1: validation guide
├── contracts/
│   └── cli.md           # Phase 1: K1–K4, command line, output, exit codes, exports
├── checklists/
│   └── requirements.md  # from /speckit-specify
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
devScripts/
└── remove-tracking-comments.ts     # new: catalogue, scanners, removal, two-pass main()
tests/
└── remove-tracking-comments.test.ts  # new: before/after fixtures per pattern and language
package.json                        # + "remove-tracking-comments" script
.gitignore                          # + !devScripts/remove-tracking-comments.ts
.git-blame-ignore-revs              # new, after the sweep commit
.specify/memory/constitution.md     # 1.2.0 → 1.3.0, scope clause
README.md                           # dev-command block: one line for the command
ARCHITECTURE.md                     # + "Remove-tracking-comments script" section
src/, tests/, devScripts/, devScripts.example/   # the sweep: comments removed (infra/ has none today)
```

**Structure Decision**: one new dev script beside the others in `devScripts/`, one new test file in `tests/`, following
the existing convention (`devScripts/file-manifest.ts`: exported functions, `main()` run only as the entry point).

```mermaid
flowchart LR
    A[git ls-files] --> B[filter: extensions, exclusions]
    B --> C{language}
    C -->|ts, js| D[TypeScript parser: trivia gaps]
    C -->|css| E[CSS scanner]
    C -->|html| F[HTML scanner + inline script/style]
    C -->|ps1| G[PowerShell scanner]
    C -->|tf| H[Terraform scanner]
    D & E & F & G & H --> I[merge comment runs]
    I --> J[isTracking: catalogue]
    J --> K[remove spans, layout rules]
    K --> L{ts/js: tokens equal?}
    L -->|no| M[fail file]
    L -->|yes| N[pending]
    M & N --> O{any failed?}
    O -->|yes| P[report, write nothing, exit 1]
    O -->|no| Q[write temp + rename, report, exit 0]
```

## Implementation Order

1. Tests and script, test-first: catalogue (R7) → scanners (R1–R5) → runs (R6) → removal (R8) → code check and the two
   passes (R9) → file selection (R10) and `main()` (K1–K3).
2. `package.json`, `.gitignore`, constitution 1.3.0 (R11), README line, ARCHITECTURE.md section; commit.
3. Baseline `npm test`; dry run; sweep; `tsc` and `npm test` with the same count; commit the sweep alone.
4. `.git-blame-ignore-revs` with the sweep's hash; commit.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| A repository-wide sweep of pre-existing comments (Principle III, Governance *Scope of the comment policy*) | The feature's purpose (requirements NC1, NC3); the constitution is amended to allow exactly this command's sweep, as a commit of its own | Removing comments only in files already being changed (requirements NC1 B) leaves ~2,350 references for many features and is not the one-command clean-up asked for |
