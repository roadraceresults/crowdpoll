# High Level Requirements

Requirements: `requirements/20261209-120539-remove-tracking-comments/requirements.md`  
External Files: none  
Generated: 2026-12-09 12:06 PM  

The feature will result in implementing a script that removes comments from code files.  

The qualifying comments are those that have been added to source files to  
track the TWEAKS, specs, remote file in, etc.  
for comments added by the AI Agents.  

The script should be able to identify and remove these qualifying comments while preserving the rest of the code intact.  

The script will be executredd by a developer as follows:  

npm run remove-tracking-comments  

The actual script will be:  
`.devScripts/remove-tracking-comments.ts`     

## Additional Requirements and Research Requests

**Instructions To The Developer**  
Enter any additional requirements or research requests under the ## Additional Requirements and Research Requests heading above.  
When you Type or Say: "Next" in the CC CLI terminal, the additional requirements and research requests will be applied to the report.  
  
You may leave these instructions here. They will be ignored when "Next" is executed.  

✅ Applied 2026-12-09 12:22 PM: 1 requirement added to requirements.md (no new finding: it is the decision NC1 asks for, with NC2 B as a further constitution change); 0 research requests.  

## 1. Overview and Scope

A developer-run script, `npm run remove-tracking-comments`, removes from the code the comments that AI agents added to track where a change came from, and leaves everything else as it was.  
Those comments point at the Spec Kit artifacts rather than explaining the code;  
Principle VI of the constitution (`.specify/memory/constitution.md`) already forbids them in new code, except for the tweak-id comment.  

**What the codebase holds today** (git-tracked `src/`, `tests/`, `devScripts/`, `devScripts.example/`, files ending `.ts`, `.js`, `.mjs`, `.css`, `.html` and `.ps1`, measured 2026-12-09):

| Shape | Example | Count |
|---|---|---|
| Tweak id with its spec folder | `// TWEAK145: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details.` | 935 occurrences |
| …the whole comment is only that | `/* TWEAK02: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. */` | 235 lines |
| Bare tweak ids | `// TWEAK329`, `(the TWEAK47 to TWEAK52 rules …)` | 1,928 occurrences (the 935 included) |
| Trailing comment after code | `.x{ … } /* TWEAK318: See specs/… Carlito at … */` | 390 lines |
| Functional-requirement ids | `(FR-004)`, `(FR-001, FR-007a)` | 546 occurrences |
| Research / contract ids | `(research R5)`, `(R4)` | 96 occurrences |
| Feature-number, task and story prefixes | `012 T039/T040 (FR-024..FR-028).`, `012 US10 (FR-059):` | 77 lines |
| Spec paths outside tweak comments | `see specs/011-SIMPLIFY-POLL-STATES/data-model.md` | 9 lines |
| Ids in test titles (strings, not comments) | `it("… says so (TWEAK146)", …)` | 367 lines |

In all, 204 files hold at least one such reference.  

**In scope**  

- The script `devScripts/remove-tracking-comments.ts` and its `npm run remove-tracking-comments` entry in `package.json`.  
- Finding comments in each supported language without touching strings, template literals or regular expressions.  
- Removing a whole comment that is only tracking, and only the tracking part of a comment that also says something else.  

**Out of scope (assumed)**  

- Explanatory comments that cite nothing, even though Principle VI forbids them in new code.  
- Markdown, the Spec Kit artifacts (`specs/`, `requirements/`, `.specify/`, `.claude/`), `CLAUDE.md`, `CLAUDE_COMPLETE.md`, `prototypes/`, `research/` and `postman/openapi.json`.  
- The production build, which already drops comments (esbuild, `html-minifier-terser`).  

## 2. Context

```mermaid
flowchart LR
    dev([Developer]) -- "npm run remove-tracking-comments" --> script["devScripts/remove-tracking-comments.ts"]
    git[(git index<br/>tracked files)] -- "file list" --> script
    script -- "rewrites in place" --> src["src/ · tests/ · devScripts/<br/>.ts .js .mjs .css .html .ps1"]
    script -- "summary per file" --> dev
    tweak["/speckit-tweak<br/>/speckit-implement"] -- "keeps adding<br/>TWEAK### comments" --> src
    const["constitution.md<br/>Principle VI + scope clause"] -. "governs" .-> script
    dev -- "npx tsc --noEmit<br/>npm test" --> verify{{"type-check and<br/>test suite"}}
    verify -- "reads" --> src
```

## 3. Component Diagram

```mermaid
flowchart TB
    subgraph CLI["remove-tracking-comments.ts"]
        args["Arguments<br/>--dry-run · paths"]
        list["File lister<br/>git ls-files + include/exclude rules"]
        subgraph scan["Comment scanners (one per language)"]
            tsjs["TS / JS<br/>TypeScript scanner"]
            css["CSS<br/>/* … */"]
            html["HTML<br/>&lt;!-- … --&gt; + inline script/style"]
            ps["PowerShell<br/># … and &lt;# … #&gt;"]
        end
        cls["Classifier<br/>tracking patterns catalogue"]
        edit["Rewriter<br/>drop comment · strip fragment · tidy whitespace"]
        io["Writer<br/>keeps EOL, BOM, encoding"]
        rep["Reporter<br/>counts per file and pattern"]
    end
    args --> list --> scan --> cls --> edit --> io
    edit --> rep
```

## 4. Classification of One Comment

```mermaid
flowchart TD
    c["A comment found by a scanner"] --> any{"Holds a tracking<br/>reference?"}
    any -- no --> keep["Leave it unchanged"]
    any -- yes --> strip["Remove every tracking fragment<br/>(id, 'See specs… for details.', '(FR-004)', '012 T039:' …)"]
    strip --> tidy["Remove what the removal left behind:<br/>empty '()', doubled spaces, leading ':' ',' ';'"]
    tidy --> rest{"Any words left?"}
    rest -- yes --> rewrite["Keep the comment with the remaining text"]
    rest -- no --> drop["Remove the whole comment"]
    drop --> line{"Was the comment<br/>alone on its line(s)?"}
    line -- yes --> delline["Remove its line(s)"]
    line -- no --> trail["Remove it and the spaces before it;<br/>the code on the line stays"]
```

## 5. Sequence — A Developer Run

```mermaid
sequenceDiagram
    actor Dev as Developer
    participant NPM as npm
    participant S as remove-tracking-comments.ts
    participant G as git
    participant FS as Working tree
    Dev->>NPM: npm run remove-tracking-comments [-- --dry-run]
    NPM->>S: tsx devScripts/remove-tracking-comments.ts
    S->>G: git ls-files (included folders and extensions)
    G-->>S: tracked file paths
    loop each file
        S->>FS: read
        S->>S: scan comments, classify, rewrite
        alt changed and not --dry-run
            S->>FS: write (same EOL, BOM, encoding)
        end
    end
    S-->>Dev: per-file counts and totals
    Dev->>Dev: git diff, npx tsc --noEmit, npm test
```

## 6. Before and After

```text
// before                                                       // after
// TWEAK145: See specs\20261129-…-INSTRUCTIONS for details.     (line removed)
/** Code checks one client may make per email window              /** Code checks one client may make per email window. */
    (FR-016, research R7). */
 * 012 T080 (FR-050): the allow-list predicate, extracted so…      * The allow-list predicate, extracted so…
.x{ font-size:… } /* TWEAK318: See specs/… for details. Carlito    .x{ font-size:… } /* Carlito at the Oswald label's apparent size */
   at the Oswald label's apparent size */
it("… says so (TWEAK146)", …)                                     it("… says so (TWEAK146)", …)   (a string: untouched, see UA3)
```

## 7. Assumptions

- The script runs with `tsx`, like every other `npm run` dev script, and uses only packages already in `devDependencies` (`typescript` for the TS/JS scanner).  
- Git is the undo: the developer reviews `git diff` and can `git checkout -- .` after a run.  
- A file's line endings (CRLF or LF), byte-order mark and encoding are kept exactly.  
- The script is idempotent: a second run on its own output changes nothing.  
- No file outside the git index is read or written, so git-ignored local copies (`.vscode/launch.json`, `devScripts/launch-dev.ps1`) are left alone.  

## 8. Breaking Changes

- **The constitution's comment-policy scope clause** says pre-existing comments are "NOT to be mass-removed" and are corrected only in a region already being changed (Governance, *Scope of the comment policy*). A repository-wide sweep breaks that rule unless the constitution is amended (see NC1).  
- **Traceability from code to tweak records is lost** for every removed `TWEAK###` comment; `git log -S` / `git blame` on the commit before the sweep becomes the only route back to `tweaks.md`.  
- **Tests that read source text** (`tests/bar-palette.test.ts`, `tests/color-contrast.test.ts`, the sheet tests using `tests/helpers/tweak-comments.ts`, and about 20 others that `readFileSync` a page asset) could change result if a comment they match on is edited; each must still pass after a run (see UA7).  
- **`git blame`** attributes every touched line to the sweep commit; a `.git-blame-ignore-revs` entry would restore it (see NC3).  

## 9. Technical Debt

- `tests/helpers/tweak-comments.ts` (`withoutTweakComments`) exists only because tweak comments sit inside CSS the tests compare; it stays needed for as long as `/speckit-tweak` keeps adding them (NC2).  
- `/speckit-tweak` (`.claude/skills/speckit-tweak/SKILL.md`, "Surgical changes") and the constitution's tweak-id exception keep producing the comments this script removes, so the sweep has to be repeated (NC2).  
- Explanatory comments that cite nothing still contradict Principle VI and stay after this feature.  
- 367 test titles carry tweak or requirement ids as strings; they are not comments and stay unless UA3 says otherwise.  
- The constitution's own follow-up TODO already records that "the existing codebase carries extensive … requirement-referencing comments that predate Principle VI".  

## 10. Findings

### Inconsistencies

**IN1. The script's folder: `.devScripts/` or `devScripts/`?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:22 PM  
**Notes**: Recommendation accepted by "Accept all" 2026-12-09: Recommendation, `devScripts/remove-tracking-comments.ts` with its `package.json` entry and `.gitignore` line;  
the requirements' path line now reads `devScripts/…`, and *Decisions from the Requirements Report* records the entry and the `.gitignore` line.  

> The requirements name `.devScripts/remove-tracking-comments.ts`, with a leading dot.  
> The project's developer scripts all live in `devScripts/` (no dot), and every `npm run` entry points there, e.g. `tsx devScripts/reconcile.ts`.  
> No `.devScripts/` folder exists, and `CLAUDE.md` requires a new dev script to have a `!devScripts/<file>` line in `.gitignore`, since `devScripts/` is otherwise git-ignored.  

  - **Recommendation**: **`devScripts/remove-tracking-comments.ts`, with `"remove-tracking-comments": "tsx devScripts/remove-tracking-comments.ts"` in `package.json` and `!devScripts/remove-tracking-comments.ts` in `.gitignore`.**  

    [X] ➡️ **Accepted**

    - It follows the folder and the `.gitignore` rule every other dev script follows.  
    - The leading dot reads as a typo;  
      a hidden folder would also be missed by the existing `.gitignore` exceptions.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

### Ambiguities

**AM1. What does "remote file in" mean?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:25 PM  
**Notes**: Recommendation accepted by "Accept all" 2026-12-09, then changed at the developer's request 2026-12-09 ("reverse the accepting of AM1, it should be Developer Resolution B"): Developer Resolution B, "remote file in" refers to code changes made as a result of the skill `/speckit-file-remote` (`remote in`);  
the AM1 line under *Decisions from the Requirements Report* in the requirements now says so instead of "references to the Spec Kit files";  
the open question of how those comments are recognised is appended as UA8.  

> The requirements say the qualifying comments track "the TWEAKS, specs, remote file in, etc.".  
> "remote file in" has no meaning in this codebase.  
> It may be a slip for "the requirement/research/contract ids in the spec files", or for "references to other files", such as `see specs/011-SIMPLIFY-POLL-STATES/data-model.md`.  

  - **Recommendation**: **read it as "references to the Spec Kit files": paths into `specs/` and `requirements/`, and the ids defined in them (requirement, success-criterion, task, user-story, research, contract and finding ids).**  

    [ ] ➡️ **Not Accepted**

    - It matches every kind of agent-added reference found in the code (see Section 1).  
    - The exact catalogue is settled in AM2.  


  - **Developer Resolution B**:  

    [X] ➡️ **Accepted**

    remote file in refers to code changes as a result of the skill /speckit-file-remote   :remote in


**AM2. Which references make a comment "qualifying"?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:22 PM  
**Notes**: Recommendation accepted by "Accept all" 2026-12-09: Recommendation, a fixed catalogue of tracking patterns;  
the catalogue is now listed in the requirements under *Decisions from the Requirements Report*.  

> "Comments added to track the TWEAKS, specs … etc." does not say which text the script must recognise, and "etc." is not testable.  
> The script cannot tell who wrote a comment, so "added by the AI Agents" must be decided from the comment's text.  
> The codebase shows the shapes listed in Section 1.  

  - **Recommendation**: **a fixed catalogue of tracking patterns, defined once in the script and covered by tests; a comment qualifies when it holds at least one.**  

    [X] ➡️ **Accepted**

    - Tweak ids, `TWEAK` followed by digits (`TWEAK145`, `TWEAK 30`), with an optional `: See specs\<folder> for details.` after it.  
    - Requirement ids: `FR-`, `NFR-` and `SC-` followed by three digits and an optional letter (`FR-007a`), and ranges such as `FR-024..FR-028`.  
    - Task and story ids: `T` followed by three digits (`T039`), `US` followed by digits (`US10`).  
    - Research, contract and finding ids when introduced as such or in parentheses: `research R5`, `(R4)`, `C1–C14`, `IN2`, `AM4`, `UA14`.  
    - A three-digit feature number in front of one of those ids (`012 T080`).  
    - Paths into `specs/` or `requirements/`, with `/` or `\`.  
    - Whose comment it is does not matter;  
      a comment by a person holding one of these is treated the same.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

### Unspecified Aspects

**UA1. A comment that holds tracking references and also explains something.**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:30 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation B, remove every comment that holds any tracking reference, whole;  
the requirements now say so, and the UA6 decision notes that no comment text is left to tidy;  
Sections 4 and 6 of this report still draw the fragment-only removal of Recommendation A, and the requirements govern.  

> Many comments mix the two, e.g. `// TWEAK193: See specs/… for details. On a phone the card takes the whole width …` or `/** Code checks one client may make per email window (FR-016, research R7). */`.  
> "Remove these qualifying comments" could mean deleting the whole comment, or only the tracking part.  

  - **Recommendation A** _(recommended)_: **remove only the tracking fragments; remove the whole comment only when nothing else is left.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: no explanation is lost;  
      it fits "preserving the rest of the code intact".  
    - <u>Cons</u>: the leftover text needs tidying (empty `()`, a leading `: `, a lower-case first word), which is the hardest part of the script to get right.  


  - **Recommendation B**: **remove every comment that holds any tracking reference, whole.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: simple and certain;  
      it also removes explanatory text Principle VI forbids anyway.  
    - <u>Cons</u>: it deletes hundreds of explanations of non-obvious code, e.g. the file header of `src/auth/auth.ts`, well beyond "tracking" comments.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**


**UA2. Which files does the script process?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:22 PM  
**Notes**: Recommendation accepted by "Accept all" 2026-12-09: Recommendation, git-tracked files under `src/`, `tests/`, `devScripts/`, `devScripts.example/` and `infra/` with the listed extensions;  
the included and excluded paths are now in the requirements.  

> "Code files" is not defined.  
> Tracking references also appear in `specs/`, `.specify/`, `prototypes/`, `research/`, `postman/openapi.json` and Markdown, where they are documentation, not comments.  

  - **Recommendation**: **git-tracked files under `src/`, `tests/`, `devScripts/`, `devScripts.example/` and `infra/`, ending `.ts`, `.js`, `.mjs`, `.css`, `.html`, `.ps1` or `.tf`; optional path arguments narrow the run to those files or folders.**  

    [X] ➡️ **Accepted**

    - Everything else is excluded: Markdown, JSON, `node_modules/`, `dist/`, `specs/`, `requirements/`, `.specify/`, `.claude/`, `prototypes/`, `research/`, `postman/`, `architecture/`.  
    - The script excludes itself, whose patterns and tests necessarily contain the ids it looks for, and its test fixtures.  
    - Git-ignored files are never touched, since only `git ls-files` output is read.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


**UA3. Ids that are in strings, not comments, such as test titles.**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:30 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation A, comments only;  
the requirements now say strings, template literals and regular expressions never change.  

> 367 test titles carry ids, e.g. `it("… says so (TWEAK146)", …)` and `describe("social login with the list on (T033)", …)`.  
> They are strings, so the requirement ("comments") does not cover them, but they serve the same tracking purpose.  

  - **Recommendation A** _(recommended)_: **comments only; strings, template literals and regular expressions are never changed.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: what the requirement says;  
      nothing a program reads can change, so behaviour cannot change.  
    - <u>Cons</u>: test titles keep their ids.  


  - **Recommendation B**: **comments, and also the ids inside the first argument of `describe`/`it`/`test` in `tests/`.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the test output loses the ids too.  
    - <u>Cons</u>: test names change, so `npx vitest run -t "<name>"` commands written down elsewhere stop matching;  
      two titles could become identical once their ids are removed.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**


**UA4. How the script finds comments without breaking code.**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:22 PM  
**Notes**: Recommendation accepted by "Accept all" 2026-12-09: Recommendation, a real tokenizer per language;  
the scanner for each language is now in the requirements.  

> A text search for `//` or `/*` also matches URLs in strings (`"https://…"`), regular expressions and CSS `url(//…)`.  
> HTML pages hold inline `<script>` and `<style>` blocks whose comments use the JS and CSS syntax.  
> The requirements do not say how comments are recognised.  

  - **Recommendation**: **a real tokenizer per language: the TypeScript scanner (`typescript` is already a devDependency) for `.ts`, `.js`, `.mjs` and inline `<script>`; a small scanner aware of strings for CSS and inline `<style>`; `<!-- … -->` for HTML; `#` and `<# … #>` for PowerShell; `#`, `//` and `/* … */` for Terraform.**  

    [X] ➡️ **Accepted**

    - No new package is needed.  
    - The TypeScript scanner knows strings, template literals and regular expressions, so none of them can be mistaken for a comment.  
    - A `#!` line, `// @ts-…` and `/* eslint-… */` directives never match a tracking pattern, so they stay.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


**UA5. How a run behaves: preview, output and safety.**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:22 PM  
**Notes**: Recommendation accepted by "Accept all" 2026-12-09: Recommendation, in-place by default, `--dry-run`, per-file counts and exit codes;  
the run's behaviour is now in the requirements.  

> The requirements give the command but not what it prints, whether it can preview, or what it does on an unreadable file.  

  - **Recommendation**: **by default rewrite the files in place; `--dry-run` changes nothing and lists what would change; both print one line per changed file with its count, then the totals; exit code 0 on success, 1 on any error, with no file half-written.**  

    [X] ➡️ **Accepted**

    - Each file is written in one step, only when it changed, keeping its line endings, byte-order mark and encoding.  
    - A second run reports nothing to do.  
    - The working tree may hold other changes;  
      git is the undo, so no clean-tree check is made.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


**UA6. The layout left after a removal.**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:22 PM  
**Notes**: Recommendation accepted by "Accept all" 2026-12-09: Recommendation, the layout rules after a removal;  
the rules are now in the requirements.  

> Removing a comment can leave an empty line, a JSDoc block with only ` * ` lines, a trailing space after code, or a sentence that starts with a colon.  
> "Preserving the rest of the code intact" does not say how these are tidied.  

  - **Recommendation**: **remove the lines a removed comment stood on; remove the spaces before a removed trailing comment; drop a block comment's line when it is left empty and the whole block when nothing is left; tidy the remaining text (empty `()`, doubled spaces, leading `:` `,` `;` `—`, a capital for the new first word); never reflow or re-indent other text.**  

    [X] ➡️ **Accepted**

    - A blank line that separated code from the removed comment stays, so the spacing between blocks of code does not change.  
    - Each rule is covered by a test fixture of before and after text.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


**UA7. How "the rest of the code intact" is proven.**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:22 PM  
**Notes**: Recommendation accepted by "Accept all" 2026-12-09: Recommendation, fixtures, `tsc` and `npm test` after a run, and the token check;  
the proof is now in the requirements.  

> The requirements give no success measure.  
> About 20 test files read source files as text (`readFileSync` of `pollCard.js`, CSS sheets), and `tests/color-contrast.test.ts` reads `pollCard.js`, so a comment change can matter to the suite.  

  - **Recommendation**: **a test file `tests/remove-tracking-comments.test.ts` with before/after fixtures for every pattern and language; and, after a run over the repository, `npx tsc --noEmit` and `npm test` pass with the same counts as before, and the token stream of every changed file, comments aside, is unchanged.**  

    [X] ➡️ **Accepted**

    - The token check is built into the script for `.ts`, `.js` and `.mjs`: it compares the file's tokens, comments excluded, before and after, and refuses to write a file where they differ.  
    - A fixture also shows that strings, regular expressions and URLs holding the patterns are left alone.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


**UA8. How does the script recognise a comment written during `/speckit-file-remote` work?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:30 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation A, no pattern of their own;  
the requirements now say such comments are removed when they hold an AM2 pattern.  

> AM1 now says "remote file in" means code changes made as a result of `/speckit-file-remote`, from input read with `remote in`.  
> That skill (`.claude/skills/speckit-file-remote/SKILL.md`) only relays input and output through two files;  
> it writes no marker into the code, and no tracked file under `src/`, `tests/`, `devScripts/`, `devScripts.example/` or `infra/` contains `remote in`, `file-remote` or `:remote`.  
> So nothing in a comment's text shows that it was written in such a session, and the script can only see text (see AM2).  

  - **Recommendation A** _(recommended)_: **no pattern of their own: a comment written during file-remote work is removed when it holds a pattern of the AM2 catalogue, like any other.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: nothing else to build or keep in step;  
      the comments those sessions write are the same `TWEAK###`, `FR-###` and spec references the catalogue already covers.  
    - <u>Cons</u>: a comment from such a session that cites nothing stays.  


  - **Recommendation B**: **give those comments a marker: `/speckit-file-remote` asks the agent to start every code comment it writes in file-remote mode with `REMOTE-IN:`, and the catalogue gains that marker.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: from now on every such comment can be found and removed.  
    - <u>Cons</u>: comments written before the change still cannot be told apart;  
      the skill and Principle VI's exceptions both need changing, and the marker is one more tracking comment in the code until the script runs.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

### Needs Clarifications

**NC1. The constitution forbids sweeping old comments out of the codebase.**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:30 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation A, amend the constitution (1.2.0 → 1.3.0) so the scope clause allows the sweep, as a commit of its own;  
the requirements now say so, tied to the Additional Requirement on the constitution.  

> The constitution's Governance section, *Scope of the comment policy*, says Principle VI "is NOT a mandate to sweep pre-existing comments out of the codebase — Principle III forbids exactly that kind of unrelated edit".  
> Its own follow-up note says the requirement-referencing comments "are NOT to be mass-removed".  
> This feature is that sweep, so it needs a decision before `/speckit-specify`, whose constitution check would otherwise fail it.  

  - **Recommendation A** _(recommended)_: **amend the constitution (1.2.0 → 1.3.0): the scope clause allows tracking comments to be removed anywhere by `npm run remove-tracking-comments`, as a commit of its own.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: the feature and the constitution agree;  
      the sweep stays reviewable on its own, apart from any behaviour change.  
    - <u>Cons</u>: one more amendment to keep in step with the templates.  


  - **Recommendation B**: **no amendment; the script only ever runs on paths named on its command line, in files already being changed.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the constitution stays as it is.  
    - <u>Cons</u>: it is no longer the one-command clean-up the requirements describe;  
      the comments would go only a file at a time, over many features.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**


**NC2. Should agents keep writing `TWEAK###` comments after this feature?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:30 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation A, keep writing tweak comments and run the script whenever they should go;  
the requirements now say so.  

> Principle VI's tweak-id exception allows them, and `/speckit-tweak` ("Surgical changes") asks for them, e.g. `// TWEAK142: See specs\… for details`.  
> If nothing changes, new ones appear with every tweak, and the script removes them again.  

  - **Recommendation A** _(recommended)_: **keep writing them; the script is run whenever the developer wants them gone, for example after a feature's tweaks are finished.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: tweak traceability stays while a feature is being tuned, when it is most useful;  
      a reusable `npm run` command fits that.  
    - <u>Cons</u>: the comments come and go;  
      `tests/helpers/tweak-comments.ts` stays needed.  


  - **Recommendation B**: **stop writing them: remove the tweak-id exception from Principle VI and the comment instruction from `/speckit-tweak`.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: after one sweep the code stays clean;  
      `withoutTweakComments` can go.  
    - <u>Cons</u>: the link from changed code to its `tweaks.md` record is then only in git history (commit messages already name the tweaks).  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**


**NC3. Does this feature also run the sweep and commit the result?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:30 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation A, run the sweep once in this feature, in a separate commit listed in `.git-blame-ignore-revs`;  
the requirements now say so.  

> The requirements describe the script and how a developer runs it, but not whether the feature ends with the codebase already cleaned.  
> A run touches about 204 files.  

  - **Recommendation A** _(recommended)_: **yes: implement and test the script, then run it once over the repository in a separate commit, listed in a new `.git-blame-ignore-revs`.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: the feature is proven on the real code, with `npm test` passing afterwards;  
      `git blame` skips the sweep (`git config blame.ignoreRevsFile .git-blame-ignore-revs`).  
    - <u>Cons</u>: a large diff on this branch, likely to conflict with other branches touching the same files.  


  - **Recommendation B**: **no: deliver the script and its tests only; the developer chooses when to run it.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: a small branch;  
      the sweep can wait until other branches are merged.  
    - <u>Cons</u>: the script is proven only on fixtures until its first real run.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

## 11. Requirements Report Complete Report  
  
- **Requirements Report Document:** requirements/20261209-120539-remove-tracking-comments/requirements-report.md  
- **Requirements Document:** requirements/20261209-120539-remove-tracking-comments/requirements.md  
- **Software Architecture Diagrams:** 4  
- **Inconsistencies:** 1  
- **Ambiguities:** 2  
- **Unspecified Aspects:** 8  
- **Needs Clarifications:** 3  
- **Research Results:** 0  
- **Breaking Changes:** 4  
- **Technical Debt items:** 5  
  
The requirements are ready for /speckit-specify.
To generate specs from the requirements document, use the `/speckit-specify` skill followed by the path (relative to the project root) to the requirements file.
At the prompt, Type:  
🟩 👉 /speckit-specify requirements/20261209-120539-remove-tracking-comments/requirements.md  
