# Feature Specification: Remove Tracking Comments

**Feature Branch**: `remove-comments`

**Created**: 2026-12-09

**Status**: Draft

**Input**: User description: "requirements/20261209-120539-remove-tracking-comments/requirements.md": a developer
runs `npm run remove-tracking-comments` to remove from the code the comments AI agents added to track where a change
came from (tweak ids, spec and requirement references, and those written during `/speckit-file-remote` work), leaving
the rest of the code intact. The requirements report
(`requirements/20261209-120539-remove-tracking-comments/requirements-report.md`) resolved 14 findings; their decisions
are in the requirements' "Decisions from the Requirements Report".

## Clarifications

### Session 2026-12-09

- Q: Is a run of consecutive `//` line comments one comment or several? → A: One: consecutive line comments (`//`,
  or `#`) at the same indentation, with no blank or code line between them, form one comment; if any line qualifies,
  the whole comment run is removed.
- Q: When one file fails (unreadable, or its code would change), what happens to the others? → A: Two passes: every
  file is read, scanned and checked first; if any fails, nothing is written, every failing file is listed and the
  exit code is 1; otherwise all changed files are written.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Clean the codebase of tracking comments in one run (Priority: P1)

A developer runs one command. Every comment in the project's code that cites a tweak, a requirement, a task, a story,
a research or contract item, a finding, or a path into the spec folders is removed, whole. Code, strings and every
other comment stay exactly as they were, and the project still type-checks and passes its full test suite.

**Why this priority**: it is the feature. About 204 files carry roughly 2,350 such references today; they point at
planning documents rather than explaining the code, and the constitution already forbids them in new code.

**Independent Test**: run the command on a copy of the repository; afterwards no processed file holds a qualifying
comment, the type-check passes, and the test suite passes with the same number of tests as before.

**Acceptance Scenarios**:

1. **Given** a source line `// TWEAK145: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details.` on a line of
   its own, **When** the developer runs the command, **Then** that line is gone and the lines around it are unchanged.
2. **Given** a comment that cites a requirement id and also explains the code, e.g.
   `/** Code checks one client may make per email window (FR-016, research R7). */`, **When** the command runs,
   **Then** the whole comment is removed, its explanation included.
3. **Given** a line of code followed by a qualifying trailing comment, **When** the command runs, **Then** the comment
   and the spaces before it are removed and the code on that line is unchanged.
4. **Given** a test title `it("… says so (TWEAK146)", …)` or a string holding `"specs/…"`, **When** the command runs,
   **Then** it is unchanged, because it is not a comment.
5. **Given** a comment that cites nothing, **When** the command runs, **Then** it is unchanged.
6. **Given** a file with Windows line endings and a byte-order mark, **When** a comment is removed from it, **Then**
   the file keeps its line endings, its byte-order mark and its encoding.
7. **Given** the command has just run, **When** it runs again, **Then** it reports nothing to do and changes no file.

---

### User Story 2 - Preview before changing anything (Priority: P2)

Before letting the command rewrite files, the developer asks it for a dry run, which lists each file it would change
and how many comments it would remove there, with the totals, and changes nothing.

**Why this priority**: the sweep touches hundreds of files; a preview lets the developer check its reach first. The
real run is still safe without it, since every change is visible in git.

**Independent Test**: run the dry run on a repository holding qualifying comments; the listing names those files and
counts, and no file's content or modification time changes.

**Acceptance Scenarios**:

1. **Given** files holding qualifying comments, **When** the developer runs the command with `--dry-run`, **Then** it
   prints one line per file it would change, with the number of comments, then the totals, and writes nothing.
2. **Given** the same files, **When** the developer then runs the command without `--dry-run`, **Then** the files it
   changes and the counts it prints are the ones the dry run listed.

---

### User Story 3 - Clean only some files, again later (Priority: P3)

Agents keep writing `TWEAK###` comments while a feature is being tuned. When a feature's tweaks are finished, the
developer runs the command again, on the whole project or only on the files or folders they name.

**Why this priority**: it makes the command a reusable tool rather than a one-off; the first full sweep (Story 1)
already delivers most of the value.

**Independent Test**: add a tweak comment to two files, run the command naming one of them; only that file changes.

**Acceptance Scenarios**:

1. **Given** qualifying comments in `src/a.ts` and `src/b.ts`, **When** the developer runs the command naming
   `src/a.ts`, **Then** only `src/a.ts` changes.
2. **Given** a named folder, **When** the command runs, **Then** only the processed files inside it change.
3. **Given** a named path outside the processed folders, of an excluded kind, or not tracked by git, **When** the
   command runs, **Then** that path is not changed and the output says it was skipped.

---

### User Story 4 - The project's rules allow the sweep (Priority: P1)

The constitution's *Scope of the comment policy* clause today forbids sweeping pre-existing comments out of the
codebase. It is amended so that tracking comments may be removed anywhere by this command, as a commit of its own; the
first sweep is committed separately and recorded so that line-history tools skip it.

**Why this priority**: without it, the sweep in Story 1 breaks the project's own governance.

**Independent Test**: read the constitution and the repository: the amended clause allows the command's sweep, the
version is 1.3.0 with a sync report, and the sweep commit is listed in the blame-ignore file.

**Acceptance Scenarios**:

1. **Given** the constitution at 1.2.0, **When** this feature is complete, **Then** it is at 1.3.0 and its *Scope of
   the comment policy* clause allows tracking comments to be removed anywhere by `npm run remove-tracking-comments`,
   in a commit that holds nothing else; Principle VI's tweak-id exception is unchanged.
2. **Given** the sweep commit, **When** a developer looks at line history with the project's blame-ignore file
   configured, **Then** lines touched only by the sweep are attributed to their earlier commits.

---

### Edge Cases

- A `//` or `/*` inside a string, a template literal, a regular expression or a URL (`"https://…"`, CSS `url(//…)`)
  is not a comment and is never changed.
- A `#` inside a PowerShell string, or a CSS colour such as `#fff`, is not a comment.
- An HTML page's inline `<script>` and `<style>` blocks are scanned with the script and style comment rules; the page's
  own `<!-- … -->` comments with the HTML rule.
- A comment spanning several lines that holds a pattern on any one line is removed whole, with all its lines; so is a
  comment run of consecutive `//` or `#` lines at the same indentation (FR-015), while a comment run broken by a blank line or code is
  two comments, judged separately.
- A comment directly above a declaration (a documentation block) is removed whole when it qualifies; the declaration
  and the blank line before the comment stay.
- A `#!` first line and tool directives (`// @ts-expect-error`, `// @ts-ignore`, `/* eslint-… */`) are never removed
  unless they themselves hold a pattern.
- An id-like word that is not one of the catalogue's patterns (e.g. `HTTP 404`, `T10`, `R2` without parentheses or
  "research") does not make a comment qualify.
- A file that cannot be read, or whose code would change after the removal, fails the first pass: no file is
  written, every failing file is listed, and the exit code is 1 (FR-006). A write that fails in the second pass is
  reported with the files written and not written, also with exit code 1.
- The command's own source file and its test file hold the patterns by necessity and are never processed.
- A file that tests read as text: after the sweep the whole suite still passes (Story 1).
- A file with no qualifying comment is not rewritten, so its modification time does not change.

## Requirements *(mandatory)*

### Functional Requirements

**The command**

- **FR-001**: The project MUST provide the command `npm run remove-tracking-comments`, implemented by the developer
  script `devScripts/remove-tracking-comments.ts`, which MUST be committed (the `devScripts/` folder is otherwise
  ignored by git, so it needs its own exception line).
- **FR-002**: By default the command MUST rewrite in place each processed file that holds at least one qualifying
  comment, and MUST NOT write a file that holds none.
- **FR-003**: With `--dry-run` the command MUST change no file and MUST report exactly what a real run would change.
- **FR-004**: Both modes MUST print one line per changed (or would-be changed) file with its count of removed
  comments, then the totals of files and comments; when there is nothing to remove they MUST say so.
- **FR-005**: The command MUST accept optional file or folder paths that narrow the run to the processed files among
  them; a named path that is not a processed file, or holds none, MUST be reported as skipped.
- **FR-006**: The command MUST work in two passes: first it reads, scans and checks (FR-019) every processed file;
  if any file fails, it MUST write nothing, list every failing file with its cause, and exit with code 1. Only when
  every file passes does it write the changed files, then exit with code 0. Each file MUST be written in a single
  step, so no file is ever left partly written; a write that still fails in the second pass (e.g. a locked file) MUST
  be reported with exit code 1, naming the files written and not written.
- **FR-007**: The command MUST be idempotent: run on its own output it MUST change nothing.
- **FR-008**: The command MUST NOT check whether the working tree is clean; version control is the undo.

**Which files**

- **FR-009**: The command MUST process only files tracked by git under `src/`, `tests/`, `devScripts/`,
  `devScripts.example/` and `infra/` whose names end `.ts`, `.js`, `.mjs`, `.css`, `.html`, `.ps1` or `.tf`.
- **FR-010**: It MUST NOT process Markdown, JSON, anything under `node_modules/`, `dist/`, `specs/`, `requirements/`,
  `.specify/`, `.claude/`, `prototypes/`, `research/`, `postman/` or `architecture/`, files ignored by git, its own
  source file and its test file, third-party code (`src/public/vendor/`), or test fixture data (any `fixtures/` folder,
  which holds captured third-party pages and inputs other tests depend on; plan research R10).

**Which comments qualify**

- **FR-011**: A comment MUST qualify when, and only when, it holds at least one pattern of the tracking catalogue,
  defined once in the command:
  - a tweak id, `TWEAK` followed by digits with or without a space (`TWEAK145`, `TWEAK 30`), with or without a
    following `: See specs\<folder> for details.`;
  - a requirement or success-criterion id, `FR-`, `NFR-` or `SC-` with three digits and an optional lower-case letter
    (`FR-007a`), including ranges (`FR-024..FR-028`);
  - a task id, `T` with three digits (`T039`), or a story id, `US` with digits (`US10`);
  - a research, contract or finding id introduced as such or in parentheses: `research R5`, `(R4)`, `contract C3`,
    `C1–C14`, and the finding ids `IN`, `AM`, `UA`, `NC`, `RS` with digits;
  - (a feature-number prefix such as `012 T080` qualifies through its id, so it needs no pattern of its own);
  - a path into `specs/` or `requirements/`, with `/` or `\`.
- **FR-012**: Who wrote a comment MUST NOT matter: comments written during `/speckit-file-remote` work, by any agent
  or by a person, qualify exactly when they hold a catalogue pattern; there is no other marker.
- **FR-013**: Only comments MUST be examined and changed; strings, template literals, regular expressions, test
  titles and all other code MUST be left byte-for-byte unchanged.

**Finding comments**

- **FR-014**: Comments MUST be recognised by the syntax of each file's language, so that comment markers inside
  strings, template literals and regular expressions are never taken for comments:
  - TypeScript and JavaScript (`.ts`, `.js`, `.mjs`, and an HTML page's inline `<script>`): `//` and `/* … */`;
  - CSS (`.css` and an HTML page's inline `<style>`): `/* … */`;
  - HTML: `<!-- … -->`;
  - PowerShell: `#` and `<# … #>`;
  - Terraform: `#`, `//` and `/* … */`.

**Removing a comment**

- **FR-015**: A qualifying comment MUST be removed whole, explanatory text included. Consecutive line comments (`//`,
  or `#`) at the same indentation, with no blank line or code between them, count as one comment: if any of their
  lines holds a pattern, every line of the comment run is removed. A line comment trailing code is never part of a comment run.
- **FR-016**: When the removed comment was the only thing on its line or lines, those lines MUST be removed; when it
  followed code on a line, the comment and the spaces before it MUST be removed and the code kept; when code stands on
  both sides of it on the line (`a /* x */ b`), the comment and the spaces before it MUST be removed, keeping one space
  where the two sides would otherwise touch.
- **FR-017**: Nothing else MUST change: no other text is reflowed or re-indented, and blank lines that separated code
  from the removed comment stay.
- **FR-018**: A file's line endings, byte-order mark and encoding MUST be kept. Processed files MUST be UTF-8, with or
  without a byte-order mark; any other file fails the first pass (FR-006).
- **FR-019**: For TypeScript and JavaScript files, the command MUST compare the file's code, comments excluded, before
  and after the removal, and MUST refuse to write a file where they differ (an error under FR-006).

**Proof**

- **FR-020**: The project MUST have tests for the command with before/after examples of every catalogue pattern in
  every supported language, including strings, regular expressions and URLs that hold the patterns and must be left
  alone, comments that cite nothing, trailing comments, multi-line comments, line endings and byte-order marks.

**Governance and the first sweep**

- **FR-021**: The constitution MUST be amended from 1.2.0 to 1.3.0 so that its *Scope of the comment policy* clause
  allows tracking comments to be removed anywhere by `npm run remove-tracking-comments`, in a commit of its own, with
  its sync impact report updated; Principle VI and its tweak-id exception stay unchanged, and `/speckit-tweak` keeps
  writing tweak comments.
- **FR-022**: This feature MUST run the command once over the whole repository and commit the result as a commit that
  holds nothing but that sweep.
- **FR-023**: The repository MUST have a `.git-blame-ignore-revs` file listing the sweep commit.
- **FR-024**: After the sweep, the type-check and the full test suite MUST pass with the same number of tests as
  before it.

### Key Entities

- **Tracking catalogue**: the fixed list of patterns of FR-011 that make a comment qualify; defined in one place.
- **Comment**: a span of a file that the file's language treats as a comment, with its start and end and whether it
  shares its line with code.
- **Processed file**: a git-tracked file selected by FR-009 and FR-010, and narrowed by any paths given (FR-005).
- **Run summary**: per changed file, its path and its count of removed comments; and the totals.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: After the sweep, 0 processed files hold a comment matching the tracking catalogue (from about 204 files
  today).
- **SC-002**: After the sweep, the type-check passes and the full test suite passes with exactly the same number of
  tests as before it.
- **SC-003**: Across every processed file, 0 characters outside removed comments, their lines and the spaces before a
  removed trailing comment differ between before and after the sweep.
- **SC-004**: A second run immediately after the first changes 0 files.
- **SC-005**: A dry run changes 0 files, and lists exactly the files and counts the following real run changes.
- **SC-006**: A run over the whole repository finishes within 60 seconds on a developer's machine.

## Assumptions

- The command runs with the same runner as the project's other developer scripts and uses only packages the project
  already has (decision UA4: the TypeScript compiler's own scanner recognises TypeScript and JavaScript comments; small
  hand-written scanners cover the other languages).
- Version control is the undo: the developer reviews the diff and can discard it.
- Comments that explain the code without citing anything are out of scope, even though Principle VI forbids them in
  new code.
- Test titles keep their ids (decision UA3); a later feature could address them.
- The production build already drops comments from shipped assets, so the feature changes nothing users receive;
  its value is in the source the developers and agents read.
- Code and comments written in files outside the processed set (Markdown, the spec folders, `CLAUDE.md`,
  `CLAUDE_COMPLETE.md`, OpenAPI descriptions) keep their references.
- `tests/helpers/tweak-comments.ts` stays, since tweak comments keep being written between sweeps (decision NC2).
