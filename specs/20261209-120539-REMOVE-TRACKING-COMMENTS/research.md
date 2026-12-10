# Research: Remove Tracking Comments

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md) | **Date**: 2026-12-09

Facts measured on the `remove-comments` branch, 2026-12-09: 541 git-tracked files under `src/`, `tests/`,
`devScripts/`, `devScripts.example/` and `infra/` end in a processed extension; 204 of them hold a tracking reference.

## R1. Finding comments in TypeScript and JavaScript

- **Decision**: parse each `.ts` (`ScriptKind.TS`), `.js` and `.mjs` (`ScriptKind.JS`) file with
  `ts.createSourceFile` from the `typescript` package (already a devDependency, `^5.8.0`), and walk every leaf token
  with `node.getChildren()`, skipping JSDoc nodes (`ts.isJSDoc`, kinds `FirstJSDocNode`..`LastJSDocNode`). The text
  between one token's end and the next token's start (`getStart()`), and before the first token, is trivia: only
  whitespace and comments. A small loop over each trivia gap finds `//…` to the end of the line and `/*…*/`; a `#!`
  first line is skipped.
- **Rationale**: the parser decides what a `/` is (division or a regular expression) and where template literals and
  strings end, so a comment marker inside any of them is never seen: they are inside tokens, never in a gap. The same
  token list is the code compared by FR-019 (R9).
- **Alternatives considered**:
  - `ts.createScanner` alone: it cannot tell a regular expression from a division without parser context
    (`reScanSlashToken`), which would mean re-implementing that context.
  - Regular expressions over the text: break on `"https://…"`, `/\/\*/` and template literals.
  - esbuild (a devDependency): strips comments but gives no comment positions, and reformats the code.
  - Babel or acorn: not dependencies; a new one would need an exact-version devDependency for no gain.

## R2. Finding comments in CSS

- **Decision**: a hand scanner with three states: code, string (`'…'` or `"…"`, honouring `\` escapes), comment
  (`/*` to `*/`). CSS has no line comments.
- **Rationale**: 44 sheets hold references; strings (`content: "/*"`) are the only place a marker can hide. An
  unquoted `url(//cdn…)` holds `//`, which is not a CSS comment marker, so it needs no state.
- **Alternatives considered**: a CSS parser (postcss): not a dependency, and it would re-serialise the sheet.

## R3. Finding comments in HTML

- **Decision**: a hand scanner over the page: `<!--` to `-->` is an HTML comment; inside a tag (`<` … `>`) quoted
  attribute values are skipped; the content of `<script>` with no `type` or a JavaScript `type` (`module`,
  `text/javascript`) goes to R1, the content of `<style>` to R2, and other `<script type>` content is left alone. Spans
  found inside a block are offset back to page positions.
- **Rationale**: 8 pages hold references, all in `<!-- … -->`. No tracked page under the processed folders has an
  inline `<script>` or `<style>` today (only the captured pages in `tests/extract/fixtures/`, which R10 excludes), but
  the spec covers them and the cost is small.
- **Alternatives considered**: cheerio (a devDependency) or parse5: they re-serialise the document and lose exact
  offsets.

## R4. Finding comments in PowerShell

- **Decision**: a hand scanner: `#` starts a line comment when it is at the start of a line or follows whitespace,
  `;`, `(` or `{`; `<#` to `#>` is a block comment; strings `'…'` (`''` escape), `"…"` (`` ` `` escape) and the
  here-strings `@'…'@` / `@"…"@` (closing marker at the start of a line) are skipped.
- **Rationale**: 3 tracked scripts (`devScripts/tweak.ps1`, `devScripts.example/launch-dev.ps1`,
  `devScripts.example/setup-dev.ps1`); the last two cite `FR-025`, `FR-005a`. A `#` inside a word (`$a#b`) is not a
  comment in PowerShell.
- **Alternatives considered**: the PowerShell parser (`[System.Management.Automation.Language.Parser]`) via `pwsh`:
  exact, but needs a child process and `pwsh` on every machine that runs the script.

## R5. Finding comments in Terraform

- **Decision**: a hand scanner: `#` and `//` to the end of the line, `/*` to `*/`; strings `"…"` with `\` escapes
  (interpolations `${…}` stay inside the string), and heredocs `<<EOT` / `<<-EOT` up to the line holding only the
  marker, are skipped.
- **Rationale**: 8 tracked `.tf` files under `infra/`, none holding a reference today; the requirements (UA2, UA4) keep
  them in scope so future comments are covered. The scanner is the smallest that cannot take a string for a comment.
- **Alternatives considered**: leaving `.tf` out (simpler, but contrary to the resolved requirements); `terraform fmt`
  or an HCL parser: not available as a package.

## R6. Comment runs (Clarification 1)

- **Decision**: after a scanner returns its comments, consecutive line comments (`//`, or `#` in PowerShell and
  Terraform) that each stand alone on their line, at the same indentation, on adjacent lines, are merged into one
  comment spanning from the first line's start to the last line's end. A trailing line comment (code before it on the
  line) never joins a comment run. A blank line or a line of code ends a comment run.
- **Rationale**: the clarification says such a run is one comment, removed whole when any of its lines qualifies.
- **Alternatives considered**: merging across a blank line (rejected by the clarification).

## R7. The tracking catalogue

- **Decision**: one exported array of named regular expressions, checked against a comment's full text; a comment
  qualifies when any matches:

  | Name | Pattern | Example |
  |---|---|---|
  | tweak | `\bTWEAK ?\d+\b` | `TWEAK145`, `TWEAK 30` (the `: See specs\… for details.` that follows is caught by `spec-path`) |
  | requirement | `\b(?:N?FR\|SC)-\d{3}[a-z]?\b` | `FR-007a`, `SC-005`, `FR-024..FR-028` |
  | task | `\bT\d{3}\b` | `T039` |
  | story | `\bUS\d+\b` | `US10` |
  | research | `\bresearch R\d+\b` (case-insensitive) | `research R5` |
  | contract | `\bcontract C\d+\b` (case-insensitive), `\b[RC]\d+[–-][RC]\d+\b` | `contract C4`, `C1–C14`, `R1–R16` |
  | parenthesised id | `\([^()]*\b[RC]\d+\b[^()]*\)` | `(R4)`, `(R10, R15)`, `(C2)`, `(research R13, TWEAK02)` |
  | finding | `\b(?:IN\|AM\|UA\|NC\|RS)\d+\b` | `UA14`, `IN2` |
  | spec-path | `\b(?:specs\|requirements)[/\\]` | `specs\20261129-…`, `specs/011-…/data-model.md` |

  A feature-number prefix (`012 T080`, `012 US10`) always precedes one of the ids above, so it needs no pattern of its
  own: the comment qualifies through the id and is removed whole (FR-015).
  A parenthesised `C` or `R` id matches whatever it names: a comment citing `(C99)` would be removed too. None exists
  today, and the dry run is where such a match would show.
- **Rationale**: measured counts: 1,928 tweak ids, 546 requirement ids, 84 `T###`, 88 `US#`, 33 parenthesised `R#`,
  6 finding ids, 946 spec paths. Checked for false matches: a bare `C\d+` appears 200 times, mostly in SVG path data
  (`C16 70 28 61 …`) outside comments, so a bare `C#` is not a pattern — only `contract C#`, a range or a parenthesised
  id; `tweak184` (lower case) appears once, in a string, so the tweak pattern is upper case only. Ids in test titles
  (367 lines) are strings and are never examined (FR-013).
- **Alternatives considered**: a pattern for bare spec folder names (`013-UI-UX-revisions`): every comment found with
  one also holds an id or a path, so it would add nothing.

## R8. Removing a comment and the layout after it

- **Decision**:
  - A comment (or run) alone on its line(s): remove from the start of its first line to the end of its last line,
    including that line's line break.
  - A trailing comment (code before it, nothing after it on its last line): remove it and the spaces and tabs before
    it; the line break stays.
  - A comment with code on both sides (`a /* x */ b`): remove it and the spaces before it; when that would join two
    characters that were apart, one space stays.
  - Nothing else is touched (FR-017).
- **Rationale**: the spec's FR-015 to FR-017 and the requirements' UA6 decision, with UA1 B (whole comments only),
  leave no comment text to tidy.

## R9. Two passes, the code check and safe writes (Clarification 2)

- **Decision**:
  - **Pass 1** for every processed file: read the bytes; fail when they are not valid UTF-8 (decode with
    `TextDecoder("utf-8", { fatal: true })`); note and drop a UTF-8 byte-order mark; find the comments; build the new
    text; for `.ts`, `.js`, `.mjs` re-parse the new text and compare its leaf-token texts with the old text's (R1),
    failing the file when they differ.
  - If any file failed, print every failure and exit 1 without writing.
  - **Pass 2** (not in `--dry-run`): for each changed file, write the new text (byte-order mark restored) to a
    temporary file beside it and rename it over the original (`fs.renameSync`, which replaces on Windows too), so a
    file is never half-written; a failing write is reported with the files written and not written, exit 1.
- **Rationale**: the clarification; the token comparison is the cheapest proof that only comments changed. Line
  endings need no handling: only whole comment spans and their own line breaks are cut.
- **Alternatives considered**: `fs.writeFileSync` in place (not atomic); the token check on CSS, HTML, PowerShell and
  Terraform (no tokenizer to compare with; their fixtures in the tests cover them instead).

## R10. Which files

- **Decision**: `git ls-files -z -- src tests devScripts devScripts.example infra` (or the paths the developer named),
  through `execFileSync`; keep names ending `.ts`, `.js`, `.mjs`, `.css`, `.html`, `.ps1`, `.tf`; drop
  `devScripts/remove-tracking-comments.ts`, `tests/remove-tracking-comments.test.ts`, anything under
  `src/public/vendor/`, and any path with a `fixtures/` folder.
- **Rationale**: git-tracked only, so git-ignored local copies are never touched. Two exclusions were added to the
  spec's FR-010 here: `src/public/vendor/fingerprintjs-5.3.0.min.js` is third-party code whose comments are not the
  project's; `tests/extract/fixtures/*.html` are captured third-party pages (with inline scripts), and
  `tests/fixtures/` holds inputs other suites assert on (`build-assets`, `fix-migrations`); changing either would
  change what those tests prove. A named path outside the processed set, or yielding no processed file, is reported as
  skipped.
- **Alternatives considered**: walking the folders with `fs.readdirSync` (would reach git-ignored files).

## R11. Governance, the sweep commit and blame

- **Decision**:
  - Amend `.specify/memory/constitution.md` 1.2.0 → 1.3.0 (MINOR: materially changed guidance) by running
    `/speckit-constitution`, as its *Amendment procedure* requires, so the dependent templates are re-validated: the *Scope of the
    comment policy* clause gains "Tracking comments (those matching the catalogue of
    `devScripts/remove-tracking-comments.ts`) MAY be removed anywhere by `npm run remove-tracking-comments`, in a commit
    that holds nothing else"; the Sync Impact Report and its follow-up TODO about requirement-referencing comments are
    updated; Principle VI and its tweak-id exception are unchanged.
  - Commit order: (1) the script, its tests, `package.json`, `.gitignore`, the constitution and documentation; (2) the
    sweep alone (`npm run remove-tracking-comments`); (3) `.git-blame-ignore-revs` holding the full hash of commit 2,
    with a `#` comment line naming what it is.
- **Rationale**: the hash exists only after commit 2, so the ignore file comes in its own commit; git reads it with
  `git config blame.ignoreRevsFile .git-blame-ignore-revs`, and GitHub reads it by name.
- **Alternatives considered**: amending commit 2 to include the file (changes its hash).

## R12. Effect on the test suite

- **Decision**: after the sweep run `npx tsc --noEmit` and `npm test`, and compare the test count with a run before the
  sweep. About 20 suites read page assets as text (`readFileSync` of `pollCard.js`, CSS sheets); most strip tweak
  comments with `tests/helpers/tweak-comments.ts` before comparing, but a trial sweep showed five assertions in
  `client-card-foot`, `m3-assets` and `phone-sheets` that used a tracking comment as their anchor (`TWEAK44`,
  `TWEAK47`, `TWEAK173`, `TWEAK185`, and an HTML comment the TWEAK179 test required). They are re-anchored on the
  rules or markup that follow the comment (T045), in a commit before the sweep, so they pass before and after it. `tests/helpers/tweak-comments.ts` stays (NC2: tweak comments keep being
  written).
- **Rationale**: SC-002 and FR-024.

## R13. Performance

- **Decision**: no special measures: parsing ~350 TS/JS files with the TypeScript parser and scanning the rest takes a
  few seconds; SC-006 allows 60.
- **Rationale**: Principle II; a whole-repository `tsc --noEmit` already parses more.

## R14. Running the script and testing it

- **Decision**: one file, `devScripts/remove-tracking-comments.ts`, ES module, run by `tsx`; it exports its pure
  functions (catalogue, scanners, removal) for `tests/remove-tracking-comments.test.ts`, and runs `main()` only when it
  is the entry point (`import.meta.url === pathToFileURL(process.argv[1]).href`, the convention of
  `devScripts/deploy-app.ts` and `devScripts/file-manifest.ts`). The test holds its before/after fixtures as strings,
  so no fixture file exists to exclude. `tsconfig.json` covers only `src/`; the script is type-checked by Vitest's
  import and `tsx`, like the other dev scripts.
- **Rationale**: Principle II (no module split for ~400 lines with one caller); the project's dev-script conventions.
- **Prerequisite noted**: this worktree has no `node_modules/`; `npm ci` is needed before the tests or the script run.
