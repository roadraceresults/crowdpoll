Start a new spec for these requirements called `20261209-120539-REMOVE-TRACKING-COMMENTS`  
!! THIS FILE IS GENERATED USING THE SKILL `/speckit-requirements`. DO NOT EDIT OR DELETE THIS FILE !!  

# Initial High-Level Requirements

The feature will result in implementing a script that removes comments from code files.  

The qualifying comments are those that have been added to source files to  
track the TWEAKS, specs, remote file in, etc.  
for comments added by the AI Agents.  

The script should be able to identify and remove these qualifying comments while preserving the rest of the code intact.  

The script will be executredd by a developer as follows:  

npm run remove-tracking-comments  

The actual script will be:  
`devScripts/remove-tracking-comments.ts` (resolved by IN1; the leading dot was a slip)  

## Decisions from the Requirements Report

- **IN1 — script location**: the script is `devScripts/remove-tracking-comments.ts`;  
  `package.json` gets `"remove-tracking-comments": "tsx devScripts/remove-tracking-comments.ts"`;  
  `.gitignore` gets `!devScripts/remove-tracking-comments.ts`.  
- **AM1 — "remote file in"**: it means the code changes made as a result of the skill `/speckit-file-remote`, from input read with `remote in`;  
  the comments the agent added to code during such changes are tracking comments too.  
  (Changed 2026-12-09 12:25 PM from the earlier reading, "references to the Spec Kit files"; how those comments are recognised is UA8.)  
- **AM2 — what qualifies**: a comment qualifies when it holds at least one pattern of a fixed catalogue, defined once in the script and covered by tests:  
  - tweak ids, `TWEAK` followed by digits (`TWEAK145`, `TWEAK 30`), with an optional `: See specs\<folder> for details.` after it;  
  - requirement ids `FR-`, `NFR-`, `SC-` with three digits and an optional letter (`FR-007a`), and ranges such as `FR-024..FR-028`;  
  - task ids `T` with three digits (`T039`) and story ids `US` with digits (`US10`);  
  - research, contract and finding ids when introduced as such or in parentheses: `research R5`, `(R4)`, `C1–C14`, `IN2`, `AM4`, `UA14`;  
  - a three-digit feature number in front of one of those ids (`012 T080`);  
  - paths into `specs/` or `requirements/`, with `/` or `\`.  
  Whoever wrote the comment, it is treated the same.  
- **UA2 — files processed**: git-tracked files under `src/`, `tests/`, `devScripts/`, `devScripts.example/` and `infra/`, ending `.ts`, `.js`, `.mjs`, `.css`, `.html`, `.ps1` or `.tf`;  
  optional path arguments narrow a run to those files or folders.  
  Markdown, JSON, `node_modules/`, `dist/`, `specs/`, `requirements/`, `.specify/`, `.claude/`, `prototypes/`, `research/`, `postman/` and `architecture/` are excluded, as are the script itself and its test fixtures.  
  Git-ignored files are never touched.  
- **UA4 — finding comments**: a real tokenizer per language: the TypeScript scanner (`typescript`, already a devDependency) for `.ts`, `.js`, `.mjs` and inline `<script>`;  
  a string-aware scanner for CSS and inline `<style>`;  
  `<!-- … -->` for HTML;  
  `#` and `<# … #>` for PowerShell;  
  `#`, `//` and `/* … */` for Terraform.  
  Strings, template literals and regular expressions are never taken for comments;  
  `#!` lines and `@ts-`/`eslint-` directives stay.  
- **UA5 — a run**: by default the files are rewritten in place;  
  `--dry-run` changes nothing and lists what would change;  
  both print one line per changed file with its count, then the totals;  
  the exit code is 0 on success and 1 on any error, with no file half-written.  
  A file is written in one step, only when it changed, keeping its line endings, byte-order mark and encoding.  
  A second run reports nothing to do.  
  No clean-tree check is made: git is the undo.  
- **UA6 — layout after a removal**: the lines a removed comment stood on are removed;  
  the spaces before a removed trailing comment are removed;  
  a block comment's line left empty is dropped, and the whole block when nothing is left;  
  the remaining text is tidied (empty `()`, doubled spaces, a leading `:` `,` `;` `—`, a capital for the new first word);  
  other text is never reflowed or re-indented, and a blank line that separated code from the removed comment stays.  
  (Since UA1 B removes a qualifying comment whole, no comment text is left to tidy;  
  only the lines and spaces around the removed comment are tidied.)  
- **UA7 — proof**: `tests/remove-tracking-comments.test.ts` holds before/after fixtures for every pattern and language, including strings, regular expressions and URLs that hold the patterns and must be left alone;  
  after a run over the repository, `npx tsc --noEmit` and `npm test` pass with the same counts as before;  
  for `.ts`, `.js` and `.mjs` the script compares each file's tokens, comments excluded, before and after, and refuses to write a file where they differ.  
- **UA1 — a comment that also explains something**: a comment that holds any tracking reference is removed whole, its explanatory text included.  
- **UA3 — strings**: only comments change;  
  strings, template literals and regular expressions are never changed, so test titles keep their ids.  
- **UA8 — comments from `/speckit-file-remote` work**: they have no pattern of their own;  
  such a comment is removed when it holds a pattern of the AM2 catalogue, like any other.  
- **NC1 — the constitution**: it is amended (1.2.0 → 1.3.0): the *Scope of the comment policy* clause allows tracking comments to be removed anywhere by `npm run remove-tracking-comments`, as a commit of its own.  
  This is the constitution update the Additional Requirements below ask for.  
- **NC2 — tweak comments from now on**: agents keep writing `TWEAK###` comments (Principle VI's tweak-id exception and `/speckit-tweak` are unchanged);  
  the developer runs the script whenever they want them gone, for example after a feature's tweaks are finished.  
- **NC3 — running the sweep**: this feature implements and tests the script, then runs it once over the repository in a separate commit, listed in a new `.git-blame-ignore-revs`.  

## Additional Requirements (2026-12-09 12:22 PM)

The Constitution may need to be updated to reflect the outcome pof this feature. 
