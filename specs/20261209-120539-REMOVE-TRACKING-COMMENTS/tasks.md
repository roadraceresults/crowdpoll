---

description: "Task list for Remove Tracking Comments"
---

# Tasks: Remove Tracking Comments

**Input**: Design documents from `specs/20261209-120539-REMOVE-TRACKING-COMMENTS/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md),
[contracts/cli.md](contracts/cli.md), [quickstart.md](quickstart.md)

**Tests**: requested by the spec (FR-020, FR-024; Constitution IV): each behaviour gets its test first, in
`tests/remove-tracking-comments.test.ts`, with fixtures as strings (research R14).

**Organization**: by user story. Almost all code lives in two files, `devScripts/remove-tracking-comments.ts` and
`tests/remove-tracking-comments.test.ts`, so few tasks can run in parallel.

**Code rules for every task**: no tracking comments in the new files (Principle VI; the patterns live in regular
expressions and strings); single-purpose exported functions per contract K4; no new dependency.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4 of spec.md)

---

## Phase 1: Setup

**Purpose**: dependencies installed, the command wired, empty files in place.

- [X] T001 Run `npm ci` at the repository root (the worktree has no `node_modules/`), then `npm test` once and record
  the number of tests passed in `specs/20261209-120539-REMOVE-TRACKING-COMMENTS/quickstart.md` step 2 as the baseline
  (SC-002).
- [X] T002 [P] Add `"remove-tracking-comments": "tsx devScripts/remove-tracking-comments.ts"` to `scripts` in
  `package.json`, after `"addVotes"` (contract K1).
- [X] T003 [P] Add `!devScripts/remove-tracking-comments.ts` to `.gitignore`, beside the other `!devScripts/…` lines
  (contract K1; CLAUDE.md dev-script rule).
- [X] T004 Create `devScripts/remove-tracking-comments.ts`: ES module importing `typescript` (`import ts from
  "typescript"`), `node:fs`, `node:path`, `node:url`, `node:child_process`; export the `Language` type
  (`"ts" | "js" | "css" | "html" | "ps1" | "tf"`), the `CommentSpan` and `FileOutcome` types (data-model.md), and a
  `main(argv: string[], options?: { cwd?: string }): number` stub (contract K4); run `process.exitCode = main(process.argv.slice(2))` only when
  `process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href` (convention of
  `devScripts/file-manifest.ts`).
- [X] T005 Create `tests/remove-tracking-comments.test.ts` importing from `../devScripts/remove-tracking-comments.js`,
  with one passing smoke test that the module imports without side effects.

---

## Phase 2: Foundational (blocking prerequisites)

**Purpose**: the catalogue and the language map, used by every story.

- [X] T006 Write tests in `tests/remove-tracking-comments.test.ts` for `TRACKING_PATTERNS` and `isTracking`: each
  research R7 example matches (`TWEAK145`, `TWEAK 30`, `FR-007a`, `SC-005`, `FR-024..FR-028`, `T039`, `US10`,
  `research R5`, `contract C4`, `C1–C14`, `R1-R16`, `(R4)`, `(R10, R15)`, `(C2)`, `(research R13, TWEAK02)`, `UA14`,
  `IN2`, `(C99)` (research R7: a parenthesised id matches whatever it names), `specs\20261129-003702-VOTING-FACE-INSTRUCTIONS`, `specs/011-SIMPLIFY-POLL-STATES/data-model.md`,
  `requirements/x`); and these do not: `HTTP 404`, `T10`, `T1000`, `R2`, `C16 70 28 61`, `tweak184`, `TWEAKS`,
  `ES2023`, `US$`, `FRANCE-123`.
- [X] T007 Implement `TRACKING_PATTERNS` (read-only array of `{ name, pattern }`, no `g` flag) and
  `isTracking(commentText)` in `devScripts/remove-tracking-comments.ts`, per research R7, until T006 passes.
- [X] T008 Write tests for `languageOf(path)` in `tests/remove-tracking-comments.test.ts` (`.ts` → `ts`; `.js`, `.mjs`
  → `js`; `.css`, `.html`, `.ps1`, `.tf` → themselves; `.d.ts` → `ts`; `.md`, `.json` and no extension → undefined), and
  implement it in `devScripts/remove-tracking-comments.ts`.

**Checkpoint**: the catalogue is proven; the scanners can start.

---

## Phase 3: User Story 1 — Clean the codebase in one run (Priority: P1) 🎯 MVP

**Goal**: `npm run remove-tracking-comments` removes every qualifying comment, whole, from the processed files, and
changes nothing else (FR-002, FR-006, FR-007, FR-009–FR-019).

**Independent Test**: on a scratch git repository built in the test, the command removes the qualifying comments, a
second run changes nothing, and strings and plain comments are untouched (spec US1 scenarios 1–7).

### TypeScript and JavaScript comments (research R1)

- [X] T009 [US1] Write tests for `findComments(text, "ts" | "js")` in `tests/remove-tracking-comments.test.ts`: finds
  `//` and `/* */` and JSDoc blocks with exact `start`/`end`/`kind`/`ownLine`; finds a comment inside an empty object
  `{ /* x */ }` and at end of file; ignores `"https://a"`, `'/* no */'`, `` `// ${a} /* b */` ``, `/\/\*x/g`,
  `a / b // c` (one comment, `// c`), and a `#!/usr/bin/env node` first line.
- [X] T010 [US1] Implement the TypeScript/JavaScript scanner in `devScripts/remove-tracking-comments.ts`:
  `ts.createSourceFile` (`ScriptKind.TS` or `ScriptKind.JS`, `setParentNodes` true), walk leaf tokens with
  `getChildren()` skipping JSDoc nodes, and scan each trivia gap (before the first token, between tokens, before
  end of file) for `//…` and `/*…*/`, skipping a `#!` first line; until T009 passes.
- [X] T011 [US1] Write tests for `codeTokens(text, "ts" | "js")` in `tests/remove-tracking-comments.test.ts`: the same
  list for a file with and without its comments; a different list when an identifier, string or operator changes;
  and `checkCode(before, after, language)` returns `code would change at line <n>` for a crafted pair whose tokens
  differ at line n, and `undefined` for a pair that differs only in comments (FR-019).
- [X] T012 [US1] Implement `codeTokens` and `checkCode` in `devScripts/remove-tracking-comments.ts` from the same leaf-token walk as
  T010 (token texts in order, comments excluded); until T011 passes.

### CSS, HTML, PowerShell and Terraform comments (research R2–R5)

- [X] T013 [US1] Write tests for `findComments(text, "css")` in `tests/remove-tracking-comments.test.ts`: finds
  `/* … */` on its own line and after a declaration; ignores `content: "/* no */"`, `content: '\'/*'`,
  `url(//cdn.example/x.png)`, `color: #fff`.
- [X] T014 [US1] Implement the CSS scanner (code / string / comment states, `\` escapes) in
  `devScripts/remove-tracking-comments.ts`; until T013 passes.
- [X] T015 [US1] Write tests for `findComments(text, "html")` in `tests/remove-tracking-comments.test.ts`: finds
  `<!-- … -->` on its own line and after an element on the same line; ignores `<!--` inside a quoted attribute value;
  finds `//` and `/* */` inside an inline `<script>` (and `<script type="module">`) and `/* */` inside `<style>`, with
  page offsets; leaves `<script type="application/ld+json">` content alone.
- [X] T016 [US1] Implement the HTML scanner in `devScripts/remove-tracking-comments.ts`, delegating inline script
  content to the T010 scanner and style content to the T014 scanner, offsetting spans to page positions; until T015
  passes.
- [X] T017 [US1] Write tests for `findComments(text, "ps1")` in `tests/remove-tracking-comments.test.ts`: finds
  `# …` at a line start and after code (`$a = 1 # x`), `<# … #>`; ignores `'#no'`, `"#no"`, `` "a`"#b" ``, a
  `@' … # … '@` here-string, and `$a#b`.
- [X] T018 [US1] Implement the PowerShell scanner in `devScripts/remove-tracking-comments.ts` per research R4; until
  T017 passes.
- [X] T019 [US1] Write tests for `findComments(text, "tf")` in `tests/remove-tracking-comments.test.ts`: finds `#`,
  `//` and `/* */`; ignores `"#no"`, `"${var.a} // no"`, and `#` / `//` inside a `<<EOT … EOT` and a `<<-EOT` heredoc.
- [X] T020 [US1] Implement the Terraform scanner in `devScripts/remove-tracking-comments.ts` per research R5; until
  T019 passes.

### Runs, removal and layout (research R6, R8)

- [X] T021 [US1] Write tests in `tests/remove-tracking-comments.test.ts` for comment-run merging (Clarification 1): three
  own-line `//` comments at one indentation are one span; a blank line, a code line or a different indentation splits
  them; a trailing `// x` after code never joins; the same for `#` in `ps1` and `tf`.
- [X] T022 [US1] Implement comment-run merging inside `findComments` in `devScripts/remove-tracking-comments.ts`; until T021
  passes.
- [X] T023 [US1] Write tests for `removeTrackingComments(text, language)` in `tests/remove-tracking-comments.test.ts`,
  before/after strings for: an own-line tweak comment (line removed, neighbours unchanged); a JSDoc citing `FR-016`
  and explaining (whole block removed, the declaration and the blank line before the comment kept); a qualifying
  trailing comment (comment and the spaces before it removed, code kept); `a /* T039 */ b` → `a b`; a comment run of
  three `//` lines with `TWEAK145` on the middle one (all three removed); a comment citing nothing (unchanged); a test title
  `it("x (TWEAK146)", …)` (unchanged); CRLF text keeps CRLF; `removed` counts a comment run once; running the function on its
  own output returns `removed: 0` and the same text (FR-007); one case per language (`css`, `html`, `ps1`, `tf`).
- [X] T024 [US1] Implement `removeTrackingComments` in `devScripts/remove-tracking-comments.ts` per research R8
  (cut spans from the end of the text backwards so earlier offsets stay valid); until T023 passes.

### The run: files, two passes, output (research R9, R10; contract K2, K3)

- [X] T025 [US1] Write tests for `main([])` in `tests/remove-tracking-comments.test.ts` against a temporary git
  repository (`mkdtempSync`, `git init`, commit fixture files under `src/`, `tests/`, `devScripts/`, `infra/`, plus
  `src/public/vendor/lib.js`, `tests/x/fixtures/page.html`, an untracked `src/new.ts`, a `docs/a.md`), passing
  its folder as `main([], { cwd })`: only tracked processed files change; vendor, fixtures, untracked and Markdown files
  keep their bytes; a UTF-8 byte-order mark survives; the output matches contract K2; exit code 0; a second run prints
  `No tracking comments in … files.` and changes nothing (SC-004); with an uncommitted edit to a tracked file, the
  run still succeeds and processes the edited content (FR-008).
- [X] T026 [US1] Write failure tests for `main([])` in `tests/remove-tracking-comments.test.ts`: a tracked file that is
  not valid UTF-8 and a second file with a qualifying comment → exit 1, `Error: <path>: not valid UTF-8`,
  `Nothing written: 1 files failed.`, and the second file unchanged (Clarification 2); a run outside a git work tree →
  exit 1; an unknown option `--x` → exit 1 and the usage line; a pass-2 write failure, through the exported
  `writeChanges(outcomes, cwd)` with one outcome whose path is now a folder → the other files written, the K3
  message with its `Written:` and `Not written:` paths, and a failing result (FR-006 second half).
- [X] T027 [US1] Implement file selection in `devScripts/remove-tracking-comments.ts`, run in `options.cwd` (default
  `process.cwd()`): `execFileSync("git",
  ["ls-files", "-z", "--", ...roots])`, keep processed extensions, drop the script, its test, `src/public/vendor/`
  and any path with a `fixtures/` segment (research R10, FR-009, FR-010).
- [X] T028 [US1] Implement pass 1 in `devScripts/remove-tracking-comments.ts`: read bytes, fail on invalid UTF-8
  (`TextDecoder("utf-8", { fatal: true })`), strip and remember a byte-order mark, call `removeTrackingComments`, and
  for `ts`/`js` call `checkCode` on the text before and after, failing with its message (FR-019); collect
  `FileOutcome`s.
- [X] T029 [US1] Implement pass 2 and reporting in `devScripts/remove-tracking-comments.ts`: if any file failed,
  print each `Error:` line and `Nothing written: …` to standard error and return 1; otherwise `writeChanges` writes
  each changed file to a temporary file beside it and `renameSync` it over the original (byte-order mark restored), print contract K2
  lines, return 0; a failed write prints `Written:` and `Not written:`, each followed by its paths, and returns 1
  (FR-006, contract K3); until T025 and T026 pass.

**Checkpoint**: US1 works on a scratch repository. Do not run it on this repository until US4 is done.

---

## Phase 4: User Story 4 — The project's rules allow the sweep (Priority: P1)

**Goal**: the constitution allows the sweep (FR-021). The blame-ignore file comes with the sweep (Phase 7).

**Independent Test**: the constitution reads 1.3.0 and its scope clause allows the command's sweep.

- [X] T030 [P] [US4] Amend `.specify/memory/constitution.md` from 1.2.0 to 1.3.0 by running `/speckit-constitution`
  with the amendment text of research R11 (the constitution's *Amendment procedure*, which re-validates the dependent
  templates): the *Scope of the comment policy* clause gains that tracking comments (those matching the catalogue of
  `devScripts/remove-tracking-comments.ts`) MAY be removed anywhere by `npm run remove-tracking-comments`, in a commit
  that holds nothing else; check that the Sync Impact Report at the top records the template re-validation
  (`.specify/templates/*`, `CLAUDE.md`) and has the version line, bump rationale, modified section,
  and the follow-up TODO about requirement-referencing comments now pointing to this command; leave Principle VI and
  its tweak-id exception unchanged; update the version and last-amended lines at the bottom.

**Checkpoint**: the sweep is allowed.

---

## Phase 5: User Story 2 — Preview before changing anything (Priority: P2)

**Goal**: `--dry-run` reports exactly what a real run would change and writes nothing (FR-003, FR-004).

**Independent Test**: on a scratch repository, the dry run lists the files and counts, and no file's bytes or
modification time change; the following real run changes exactly those.

- [X] T031 [US2] Write tests for `main(["--dry-run"])` in `tests/remove-tracking-comments.test.ts` on the T025 scratch
  repository: output lines and the `Would remove … (dry run, nothing written).` total match contract K2; every file's
  bytes and `mtimeMs` are unchanged; a following `main([])` changes exactly the listed files with the listed counts
  (SC-005).
- [X] T032 [US2] Implement `--dry-run` parsing and the dry-run branch of pass 2 in
  `devScripts/remove-tracking-comments.ts`; until T031 passes.

**Checkpoint**: US1 and US2 both work.

---

## Phase 6: User Story 3 — Clean only some files, again later (Priority: P3)

**Goal**: named files or folders narrow the run (FR-005).

**Independent Test**: on a scratch repository with qualifying comments in two files, naming one changes only it.

- [X] T033 [US3] Write tests for `main(["src/a.ts"])`, `main(["src"])` and `main(["docs/a.md", "src/public/vendor"])`
  in `tests/remove-tracking-comments.test.ts`: only the named processed files change; a named path that is not a
  processed file, or holds none, prints `Skipped: <path> (not a processed file)`; an absolute path inside the
  repository works like the relative one.
- [X] T034 [US3] Implement path arguments in `devScripts/remove-tracking-comments.ts`: normalise each to a
  repository-relative path, pass them as `git ls-files` pathspecs within the processed roots, and report skipped
  paths (contract K1, K2); until T033 passes.

**Checkpoint**: all four stories' code is done.

---

## Phase 7: The sweep (completes US1 and US4)

**Purpose**: run the command on this repository and prove nothing but comments changed (FR-022–FR-024).

- [X] T035 Run `npx vitest run tests/remove-tracking-comments.test.ts` and `npx tsc --noEmit`; both pass.
- [X] T036 [P] Add one line to the dev-command block of `README.md` (after `npm run voting-instructions`):
  `npm run remove-tracking-comments   # removes comments that cite tweaks, requirements, tasks or spec paths; -- --dry-run previews, -- <path> narrows`.
- [X] T044 [P] Add a `## Remove-tracking-comments script` section to `ARCHITECTURE.md`, after `## Populate-poll script`
  and in its style (constitution *Documentation Deliverables*): what the script processes and excludes (research R10),
  how comments are found per language (R1–R5) and grouped into comment runs (R6), the two passes and the code check
  (R9), and the sweep commit with `.git-blame-ignore-revs` (R11); no reference to the spec or requirements documents.
- [X] T037 Commit T002–T036 and T044 (the script, its test, `package.json`, `.gitignore`, the constitution, `README.md`,
  `ARCHITECTURE.md`, the
  spec documents, `CLAUDE.md`, `requirements/20261209-120539-remove-tracking-comments/`, `.specify/feature.json`,
  `.specify/requirements.json`, `.specify/analyze-findings.json` — everything `git status` shows) as one commit; the working tree must be clean afterwards.
- [X] T038 Run `npm run remove-tracking-comments -- --dry-run`, then the real run itself wrapped in a timer
  (`Measure-Command { npm run remove-tracking-comments }` in PowerShell, or `time npm run remove-tracking-comments`),
  recording the seconds against SC-006 (under 60); check that the counts match the dry run and review
  `git diff --stat` (about 204 files expected); then review `git diff -U0 -- '*.css' '*.html' '*.ps1' '*.tf'` and confirm every removed line
  belongs to a comment and every added line is only a trailing-comment cut (SC-003).
- [X] T045 Re-anchor the assertions that found their place by a tracking comment (`TWEAK44`, `TWEAK47`, `TWEAK173`,
  `TWEAK185`, and the TWEAK179 test's required HTML comment) on the code that follows each comment, in
  `tests/client-card-foot.test.ts`, `tests/m3-assets.test.ts` and `tests/phone-sheets.test.ts`; check that they give
  the same result before and after a trial sweep (research R12), and commit them before the sweep.
- [X] T039 Run `npx tsc --noEmit` and `npm test`; the number of tests passed must equal the T001 baseline (SC-002,
  FR-024). If a suite fails, fix the cause in the script (and its test), revert the sweep with `git checkout -- .`,
  and redo T038.
- [X] T040 Run `npm run remove-tracking-comments` again (expect `No tracking comments in … files.`, SC-004) and
  `git grep -nE "TWEAK ?[0-9]|FR-[0-9]{3}" -- src tests devScripts devScripts.example infra`; every hit must be a
  string, a regular expression, or inside an excluded path (SC-001).
- [X] T041 Commit the sweep alone (FR-022), with a message naming the command.
- [X] T042 Create `.git-blame-ignore-revs` holding a `#` line naming the sweep and the full hash of the T041
  commit; commit it; run `git config blame.ignoreRevsFile .git-blame-ignore-revs` and check that
  `git blame src/auth/auth.ts` names no sweep commit (FR-023, spec US4 scenario 2; completes US4).

---

## Phase 8: Polish

- [X] T043 Walk `specs/20261209-120539-REMOVE-TRACKING-COMMENTS/quickstart.md` steps 1–6 and correct anything that
  differs from what the command really prints, in `quickstart.md` and `contracts/cli.md`.

---

## Dependencies & Execution Order

```mermaid
flowchart LR
    P1[Phase 1 Setup<br/>T001–T005] --> P2[Phase 2 Catalogue<br/>T006–T008]
    P2 --> US1[Phase 3 US1<br/>T009–T029]
    P1 --> US4[Phase 4 US4<br/>T030]
    US1 --> US2[Phase 5 US2<br/>T031–T032]
    US2 --> US3[Phase 6 US3<br/>T033–T034]
    US3 --> SW[Phase 7 Sweep<br/>T035–T042, T044]
    US4 --> SW
    SW --> PO[Phase 8 Polish<br/>T043]
```

- **US1** depends on the catalogue (Phase 2). **US2** and **US3** build on US1's `main()` and share its file, so they
  run after it, one at a time. **US4** (T030) touches only the constitution and can be done any time after Setup.
- Within US1: each test task comes before its implementation task; the scanners (T009–T020) come before runs and
  removal (T021–T024), which come before the run (T025–T029).
- The sweep (Phase 7) needs every story done, because it is the proof of all of them on the real code.

## Parallel Opportunities

- T002 and T003 (different files) while T004/T005 are written.
- T030 (constitution) in parallel with any of Phases 2, 3, 5, 6.
- T036 (README) and T044 (ARCHITECTURE.md) in parallel with T035 and with each other.
- Nothing else: the remaining tasks share `devScripts/remove-tracking-comments.ts` and
  `tests/remove-tracking-comments.test.ts`.

```text
Example: after T001
  Task: "T002 Add the npm script to package.json"
  Task: "T003 Add the .gitignore exception"
  Task: "T030 Amend the constitution to 1.3.0"
```

## Implementation Strategy

- **MVP**: Phases 1–3 (US1) plus Phase 4 (US4): the command removes the comments, proven on a scratch repository, and
  the constitution allows the sweep. The sweep itself waits for US2 and US3 so that the reviewed command is the final
  one.
- **Then**: US2 (dry run), US3 (paths), the sweep, the blame-ignore file.
- **Stop points**: after each phase's checkpoint the test file passes on its own; nothing touches this repository's
  sources before T038.
