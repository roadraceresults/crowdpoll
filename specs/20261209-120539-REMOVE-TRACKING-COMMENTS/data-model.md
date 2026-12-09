# Data Model: Remove Tracking Comments

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md)

No database, no server change, no stored state: everything lives in memory for the duration of one run of
`devScripts/remove-tracking-comments.ts`.

## Language

`"ts" | "js" | "css" | "html" | "ps1" | "tf"`, chosen by extension: `.ts` → `ts`; `.js`, `.mjs` → `js`; the others by
their own name. Decides the scanner (research R1–R5) and whether the code check runs (`ts`, `js` only).

## TrackingPattern

| Field | Type | Rule |
|---|---|---|
| `name` | string | one of `tweak`, `requirement`, `task`, `story`, `research`, `contract`, `parenthesised id`, `finding`, `spec-path` |
| `pattern` | RegExp | as in research R7; no `g` flag, so `test()` keeps no state |

The catalogue is one exported, read-only array; `isTracking(text)` is true when any pattern matches.

## CommentSpan

| Field | Type | Rule |
|---|---|---|
| `start`, `end` | number | offsets into the file text; `end` is exclusive; `text.slice(start, end)` is the whole comment, markers included |
| `kind` | `"line" \| "block"` | `//`, `#` → line; `/* */`, `<!-- -->`, `<# #>` → block |
| `ownLine` | boolean | only whitespace before `start` on its first line and after `end` on its last line |

- Spans never overlap and are returned in order.
- A **comment run** (research R6) is a CommentSpan of kind `line` built from adjacent `ownLine` line comments with the same
  indentation; its `start` is the first comment's, its `end` the last one's.

## FileOutcome

| Field | Type | Rule |
|---|---|---|
| `path` | string | repository-relative, forward slashes |
| `removed` | number | qualifying comments (comment runs count once) removed; 0 → the file is not written |
| `newText` | string | the text after removal; equal to the old text when `removed` is 0 |
| `bom` | boolean | the file began with a UTF-8 byte-order mark, written back when it is |
| `error` | string or absent | why pass 1 or pass 2 failed for this file |

State of one file through a run:

```mermaid
stateDiagram-v2
    [*] --> Read
    Read --> Failed: not readable / not UTF-8
    Read --> Scanned
    Scanned --> Unchanged: no qualifying comment
    Scanned --> Checked: comments removed
    Checked --> Failed: code tokens differ (ts, js)
    Checked --> Pending
    Pending --> Written: pass 2, not --dry-run, no file Failed
    Pending --> Listed: --dry-run, or another file Failed
    Written --> Failed: write or rename fails
    Unchanged --> [*]
    Listed --> [*]
    Written --> [*]
    Failed --> [*]
```

## RunSummary

| Field | Type | Rule |
|---|---|---|
| `filesProcessed` | number | processed files examined |
| `changed` | FileOutcome[] | those with `removed > 0`, in path order |
| `failed` | FileOutcome[] | those with an `error` |
| `skipped` | string[] | named paths that are not processed files or hold none |
| `written` | string[] | pass 2: paths written (from `writeChanges`) |
| `notWritten` | string[] | pass 2: changed paths left unwritten after a failed write (from `writeChanges`) |
| `dryRun` | boolean | from `--dry-run` |

Printed as described in [contracts/cli.md](contracts/cli.md); exit code 0 when `failed` is empty, otherwise 1.
