# Contract: `npm run remove-tracking-comments`

**Feature**: [../spec.md](../spec.md) | **Data model**: [../data-model.md](../data-model.md)

## K1. Invocation

```text
npm run remove-tracking-comments [-- [--dry-run] [<path> ...]]
```

- `package.json`: `"remove-tracking-comments": "tsx devScripts/remove-tracking-comments.ts"`.
- `.gitignore`: `!devScripts/remove-tracking-comments.ts`, beside the other dev-script exceptions.
- `--dry-run`: change nothing; report what a real run would change (FR-003).
- `<path>`: a file or folder, relative to the repository root or absolute inside it; narrows the run to the processed
  files under it (FR-005). With no path, the whole processed set (FR-009, FR-010).
- Any other argument starting with `-`: print `Unknown option: <arg>` and the usage line, exit 1, read no file.
- Run from the repository root (as `npm run` does); outside a git work tree: print the git error, exit 1.

## K2. Output (standard output)

One line per changed file, in path order, then a total line:

```text
src/auth/auth.ts: 6
src/public/admin.html: 4
Removed 2341 comments from 204 of 535 files.
```

With `--dry-run`, the total line reads `Would remove 2341 comments from 204 of 535 files (dry run, nothing written).`
With nothing to remove: `No tracking comments in 535 files.`
Each skipped named path, before the total line: `Skipped: <path> (not a processed file)`.

## K3. Errors (standard error) and exit codes

| Situation | Output | Files written | Exit |
|---|---|---|---|
| Success, or nothing to remove | K2 | the changed files (none in `--dry-run`) | 0 |
| Pass 1 fails for any file | `Error: <path>: <cause>` per failing file, then `Nothing written: <n> files failed.` | none | 1 |
| A write fails in pass 2 | `Error: <path>: <cause>`, then `Written:` followed by the written paths and `Not written:` followed by the others, one per line | those written before it | 1 |
| Unknown option, not a git work tree | the message and the usage line | none | 1 |

Causes for pass 1: `cannot read (<system message>)`, `not valid UTF-8`, `code would change at line <n>` (the first
differing token, `.ts`/`.js`/`.mjs` only).

## K4. Exports for the tests

`devScripts/remove-tracking-comments.ts` exports, with no side effect on import:

| Export | Signature | Contract |
|---|---|---|
| `TRACKING_PATTERNS` | `readonly { name: string; pattern: RegExp }[]` | research R7 |
| `isTracking` | `(commentText: string) => boolean` | any pattern matches |
| `languageOf` | `(path: string) => Language \| undefined` | undefined for an unprocessed extension |
| `findComments` | `(text: string, language: Language) => CommentSpan[]` | comment runs merged (R6); spans ordered, not overlapping |
| `removeTrackingComments` | `(text: string, language: Language) => { text: string; removed: number }` | R8; idempotent |
| `codeTokens` | `(text: string, language: "ts" \| "js") => string[]` | leaf-token texts, comments excluded (R1, R9) |
| `checkCode` | `(before: string, after: string, language: "ts" \| "js") => string \| undefined` | `undefined` when the code tokens are equal, else `code would change at line <n>` (FR-019) |
| `writeChanges` | `(outcomes: FileOutcome[], cwd: string) => { written: string[]; notWritten: string[]; errors: string[] }` | pass 2: temporary file and rename per changed file (R9) |
| `main` | `(argv: string[], options?: { cwd?: string }) => number` | runs K1–K3 in `options.cwd` (default `process.cwd()`), returns the exit code |
