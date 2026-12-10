# Quickstart: Remove Tracking Comments

**Feature**: [spec.md](spec.md) | **Contract**: [contracts/cli.md](contracts/cli.md)

## Prerequisites

- Node ≥ 22 and git; from the repository root, `npm ci` (this worktree has no `node_modules/` yet).
- A clean working tree before the sweep, so its diff holds nothing else.

## 1. The script's own tests

```text
npx vitest run tests/remove-tracking-comments.test.ts
```

Expected: every catalogue pattern in every language is removed; strings, regular expressions, URLs, test titles and
comments that cite nothing are unchanged; runs of `//` lines go whole; CRLF and a byte-order mark survive; a second
pass changes nothing.

## 2. Baseline before the sweep

```text
npx tsc --noEmit
npm test
```

Note the number of tests passed (SC-002).

Baseline recorded 2026-12-09 (HEAD `11274d8`, before the sweep): **4601 passed, 44 failed, 29 skipped (4674)**
in 243 files, `npx tsc --noEmit` clean. The 44 failures are in committed code, not in this feature, in 20 files:
`bar-palette`, `client-add-choice`, `client-admin-choices-field`, `client-admin-wizard`, `client-card-dialog`,
`client-home`, `client-maximized`, `client-phone-view`, `client-remove-vote`, `client-tab-bar-scroll`,
`client-voting-instruction-float`, `color-contrast`, `email-layout`, `extract/integration/extractPolitico`,
`infra-config`, `legal-pages`, `m3-assets`, `phone-sheets`, `poll-card-assets`, `polls-editing-eligibility`.
After the sweep, the same tests must pass and the same tests fail (SC-002).

## 3. Preview

```text
npm run remove-tracking-comments -- --dry-run
git status --short
```

Expected: one line per file and `Would remove … (dry run, nothing written).`; `git status` shows no change (SC-005).

## 4. One file, then the sweep

```text
npm run remove-tracking-comments -- src/auth/loginCodes.ts
git diff --stat
npm run remove-tracking-comments
```

Expected: the first run changes only `src/auth/loginCodes.ts` (Story 3); the second changes the rest, and its counts
match step 3's preview less that file.

## 5. Proof

```text
git diff
npx tsc --noEmit
npm test
npm run remove-tracking-comments
git grep -nE "TWEAK ?[0-9]|FR-[0-9]{3}" -- src tests devScripts
```

Expected: the diff removes only comments and their lines; the type-check passes; the test count equals step 2's
(SC-002); the last run prints `No tracking comments in … files.` (SC-004); the grep finds only strings such as test
titles and regular expressions (SC-001).

## 6. Commits and blame

1. Commit the sweep alone.
2. Put its full hash in `.git-blame-ignore-revs` and commit that.
3. `git config blame.ignoreRevsFile .git-blame-ignore-revs`, then `git blame src/auth/auth.ts`: no line names the sweep
   commit (Story 4).
