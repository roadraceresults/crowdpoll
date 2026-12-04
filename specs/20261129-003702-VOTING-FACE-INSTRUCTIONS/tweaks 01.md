# Overview: `specs/20261129-003702-VOTING-FACE-INSTRUCTIONS`

## Document History

| Record | Value |
|---|---|
| Feature directory | `specs/20261129-003702-VOTING-FACE-INSTRUCTIONS` |
| Tweak file created | 2026-11-29 18:48 |
| Last updated | 2026-12-03 18:18 |

Legend: `[ ]` open · `[X]` Resolved · `[-]` Resolved (manually)  
(or accepted as-is) by the developer.
Tick `Run Tests` to have this tweak's automated tests written and run; leave it empty (the default) to postpone the run.

"Next" always returns the first `[ ]` item below.

The developer is expected to create the individual tweak requirements in this file, and then run the `/speckit-tweak` command to have the AI implement them, one at a time.  
Each tweak requirement initially carries an empty checkbox; tick it when the item is resolved or consciously accepted.  


# Tweaks

## TWEAK01 Voting Instructions Styled Like The Notes  
[X] Resolved  
[ ] Run Tests  


The font color and background color and rounded corners of the container should match the poll-notes.  
![alt text](image-1.png)

The title "Voting Instruction:" should be "Voting Instructions: " 
and there will be no newline after the ": ".  
Before the words "Voting Instructions" there will be a question mark icon, the same as the one used for FAQ on the Avatar menu.   
![alt text](image-2.png)

I am changing a previous requirement regarding putting each string of the "Voting Instructcion" on a separate line.  
Now, the entire instruction text will be displayed as a single block without forced line breaks.  

The "read more" link will appear on the same line as the last line of text when it is collapsed - same as in the poll-notes.    

The "read more" link should have the same styling as the poll-notes link,  
in particular, this includes the hover which is white on crowdpoll-green-100-percent background.  

![alt text](image-3.png)  

The "read less" link will also have the same styling as the "read more" link, including the hover effect which is white on crowdpoll-green-100-percent background.  

### RECOMMENDATION

- `src/public/pollCard.js` (both faces' template):  
  the block becomes a notes-like frame: `.voting-instruction-text` holds a `.voting-instruction-cut` float (as `.poll-notes-cut`), the FAQ question-mark glyph (the avatar menu's `FAQ_GLYPH`, in an `svg.voting-instruction-icon`), `<strong>Voting Instructions:</strong>`, a space, then the three line spans;  
  the button reads `read more...`, as the notes' does.
- `src/public/pollCard.js` (`decideInstructionMore`, click handler):  
  mirror `decideNotesMore`: drop `is-clipped`, measure the overflow, then set `is-clipped` on the text while collapsed and overflowing so the last line is cut to half its width and the button sits beside it;  
  the label toggles `read more...` / `read less`;  
  add `.card-face .voting-instruction-more` to the `M3Ripple` list.
- `src/public/pollCard-m3.css`:  
  `.voting-instruction` takes the notes box (position relative, `4px 0 6px 14px` padding, `--md-sys-shape-corner-small` corners, `--poll-notes-background`, on-surface text);  
  the line spans become inline, separated by a space (`.voting-instruction-line + .voting-instruction-line::before`), so the text flows as one block;  
  the clipped-line float rules are copied from the notes;  
  the button copies `.poll-notes-more` (absolute at the bottom right, pill, 24px, `--poll-notes-background`, `--crowdpoll-color-control` text) with `:hover` white on `--crowdpoll-green-100-percent`, for read more and read less alike;  
  while expanded, an inline spacer at the end of the text keeps the last line clear of read less;  
  the icon is 1.15em, green 100 %, set on the text's baseline.
- `src/public/phone-card-m3.css`:  
  the phone padding (`6px 0 6px 16px`), the button's height, padding, `bottom:6px` and its 48px halo, as the notes have.
- Tests (written, not run, since Run Tests is not ticked), in `tests/client-voting-instruction.test.ts`:  
  the label `Voting Instructions:` preceded by the question-mark icon;  
  `read more...` / `read less` labels and `is-clipped` while collapsed and overflowing;  
  a stylesheet check that the block uses the notes' background and corners, the lines are not `display:block`, and the button's hover is white on green 100 %.
- Artifacts:  
  `spec.md` (User Story 2, scenario 1, FR-010, FR-014), `data-model.md`, `contracts/ui.md` V8 and V10, `tasks.md` (T049 added), and `README.md`'s Voting Instruction line.  
  This tweak changes FR-010's "one line" per rule into one flowing paragraph.

2026-11-29 19:16

### ACCEPTED RECOMMENDATION

- `src/public/pollCard.js`:  
  both faces now use one `VOTING_INSTRUCTION_MARKUP`, which holds the FAQ question mark (`svg.voting-instruction-icon`), `<strong>Voting Instructions:</strong>`, a space and a `.voting-instruction-cut` float;  
  `decideInstructionMore` sets `is-clipped` while collapsed and overflowing;  
  the button reads `read more...` / `read less`;  
  `.voting-instruction-more` joins the `M3Ripple` list.
- `src/public/pollCard-m3.css`:  
  the block is drawn as the notes' box;  
  the line spans are inline and joined by a space;  
  the notes' half-width last-line rules are copied;  
  the button copies `.poll-notes-more`, with `:hover` white on `--crowdpoll-green-100-percent`;  
  a 104px inline spacer keeps the expanded last line clear of read less.
- `src/public/phone-card-m3.css`:  
  the phone padding, the button's size and position, and its 48px halo.
- `tests/client-voting-instruction.test.ts`:  
  the label, icon and space;  
  `read more...` / `read less` with `is-clipped`;  
  a new stylesheet test (box background, corners and colour, no block lines, button hover).  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  
  `npx tsc --noEmit` passes.
- Artifacts:  
  `spec.md` (User Story 2 intro and scenario 1, FR-010, FR-011, FR-012, FR-014);  
  `data-model.md`;  
  `contracts/ui.md` (V8, V10);  
  `tasks.md` (T049 added);  
  `README.md`.

2026-11-29 19:17


## TWEAK02 Sign-In Card Title On The Top Row  
[X] Resolved  
[ ] Run Tests  


![alt text](image-5.png)

### CLARIFICATIONS

The top row is built once, in `src/public/cardShell.js`, for every card mounted with `signin: true`.  
Today it holds the lock badge, centred, with the close button at the right.  
The title sits on its own row below.

1. Where does the title go on the top row?  
   - **A** — at the left, with the lock badge kept centred and the close button at the right.  
     On a phone, a long title ("Accept the Terms") could run into the badge.  
   - **B** — at the left, with the lock badge moved just before it (lock, title … close).  
   - **C** — at the left, replacing the lock badge (title … close).  
2. Which cards does it apply to?  
   - **All** — every sign-in card: Login, Create Account, Accept Terms, Invitation and the human check (`loginCard.js`, `createAccountCard.js`, `acceptTermsCard.js`, `inviteCard.js`, `humanCheck.js`).  
   - **Create Account only**.

Answers:  
1. B (lock, title … close).  
2. All sign-in cards.  

### RECOMMENDATION

- `src/public/cardShell.js`:  
  for a `signin` card, drop the separate `.card-shell-top-row`;  
  the `.card-shell-title-row` holds the lock badge, the `h1` title and the close link, in that order.
- `src/public/card-shell-m3.css`:  
  remove the `.card-shell-top-row` rules and the sign-in title row's `margin-top:4px`;  
  `.card-shell-signin .card-shell-title-row` centres its items vertically;  
  the badge keeps its size (`flex:0 0 auto`), the title takes the rest of the row, and the close link stays at the right.
- `src/public/phone-m3.css`:  
  drop `.card-shell-top-row{ min-height:48px; }`;  
  the 48px badge and close link already set the row's height.
- Tests (written, not run, since Run Tests is not ticked):  
  `tests/client-login-card.test.ts` `expectBadge` asserts one title row holding badge, `h1` and close link in that order, and no `.card-shell-top-row`;  
  `tests/phone-sheets.test.ts` drops its check of the removed `.card-shell-top-row .card-shell-close` rule.
- Artifacts:  
  none in this feature's spec, which does not cover the sign-in cards;  
  `tasks.md` gains T050.

2026-11-29 19:24

### ACCEPTED RECOMMENDATION

- `src/public/cardShell.js`:  
  a sign-in card's `.card-shell-title-row` holds the lock badge, the `h1` title and the close link;  
  there is no `.card-shell-top-row` any more.  
  This applies to Login, Create Account, Accept Terms, Invitation and the human check.
- `src/public/card-shell-m3.css`:  
  the `.card-shell-top-row` rules and the sign-in title row's `margin-top` are removed;  
  the sign-in title row centres its items vertically;  
  the title flexes, and the badge keeps its size.
- `src/public/phone-m3.css`:  
  `.card-shell-top-row{ min-height:48px; }` is removed.
- Tests:  
  `tests/client-login-card.test.ts` (`expectBadge`: badge, `h1`, close link in one row, and no top row);  
  `tests/phone-sheets.test.ts` (the close-link halo test asserts there is no `.card-shell-top-row` rule).  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  
  `npx tsc --noEmit` passes.
- Artifacts:  
  `tasks.md` (T050 added);  
  this feature's spec does not cover the sign-in cards, so it is unchanged.

2026-11-29 19:25



## TWEAK03 Bold Read More And Read Less  
[X] Resolved  
[ ] Run Tests  

Make the "read more" and "read less" text bold, for both the poll-notes and voting-instruction sections,   

### RECOMMENDATION

- `src/public/pollCard-m3.css`:  
  in `.card-face .poll-notes-more` and `.card-face .voting-instruction-more`, change `font-weight:var(--md-sys-typescale-label-medium-weight)` (500) to `font-weight:700`.  
  The labels font, Carlito, ships a committed 700 face (`carlito-700-latin*.woff2`), so the browser draws true bold rather than a synthesised one.
- Tests (written, not run, since Run Tests is not ticked):  
  in `tests/client-voting-instruction.test.ts`, assert both rules carry `font-weight:700`.
- Artifacts:  
  `spec.md` FR-014, where the links "look like the notes' read more...", also says they are bold;  
  `contracts/ui.md` V10;  
  `tasks.md` gains T051.

2026-11-29 19:30

### ACCEPTED RECOMMENDATION

- `src/public/pollCard-m3.css`:  
  `.card-face .poll-notes-more` and `.card-face .voting-instruction-more` set `font-weight:700`.
- `tests/client-voting-instruction.test.ts`:  
  the stylesheet test asserts `font-weight:700` on both buttons.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.
- Artifacts:  
  `spec.md` (FR-014);  
  `contracts/ui.md` (V10);  
  `tasks.md` (T051 added).

2026-11-29 19:30


## TWEAK04 Document How The Voting Instructions Are Built  
[X] Resolved  
[ ] Run Tests  

Please provide documentation for how the "Voting Instruction" is constructed,  
included the exact test snippets that are used.  

### RECOMMENDATION

"Test snippets" is read as the exact text snippets, the sentences the card can show.  
Each sentence is also mapped to the test in `tests/client-voting-instruction.test.ts` that pins it.  
In every option the document covers:
- the markup: the icon, the bold label and the three line spans;
- the three rules, each as a table of condition → exact sentence, taken from `votingDatesLine`, `votingWhoLine` and `votingHowLine` in `src/public/pollCard.js`;
- the date format (`Intl.DateTimeFormat`, `dateStyle: 'medium'`, `timeStyle: 'short'`, the viewer's locale and time zone);
- the "press" / "click" rule (`isTouchOnly()`: a coarse pointer and no fine one);
- who counts as able to vote (`instructionViewer()`);
- where the paragraph shows (front before a vote, voting face always, never on a placeholder);
- read more... / read less;
- the test case for each row.

Options:

- **Option A**: a new `specs/20261129-003702-VOTING-FACE-INSTRUCTIONS/voting-instructions.md`, beside `data-model.md`.  
  - <u>Pros</u>: it stays with this feature's design;  
    nothing outside the feature changes.  
  - <u>Cons</u>: it is hard to find once the feature is done;  
    it partly repeats `data-model.md`.
- **Option B** _(recommended)_: a new repository-root `VOTING-INSTRUCTIONS.md`, linked from the README's Voting Instructions bullet, as `COLOR-CONTRAST.md` is for colours.  
  - <u>Pros</u>: a lasting reference that later features will find and keep up to date.  
  - <u>Cons</u>: one more root document to maintain when the wording changes.
- **Option C**: expand the Voting Instruction section of `data-model.md` in place.  
  - <u>Pros</u>: no new file.  
  - <u>Cons</u>: it stays buried in a feature's design notes.

Recommended: **B**, because the wording will outlive this feature and the README is where a developer looks.  
No tests: the change is documentation only.

2026-11-29 19:32

### ACCEPTED RECOMMENDATION

Option A, chosen by the developer.  

- `specs/20261129-003702-VOTING-FACE-INSTRUCTIONS/voting-instructions.md` (new) covers:  
  - the markup;  
  - the five steps, from `instructionViewer()` to `decideInstructionMore()`;  
  - the viewer's three inputs;  
  - each sentence's rules, as a table of condition → exact text, in the order the code checks them;  
  - the date format;  
  - where the paragraph shows, and read more... / read less;  
  - a table mapping every row to its exact test name in `tests/client-voting-instruction.test.ts`.
- Tests: none, because the change is documentation only.
- Artifacts: `tasks.md` (T052 added).

2026-11-29 19:36

## TWEAK05 Rename Question And Subtitle Classes  
[X] Resolved  
[ ] Run Tests  

In the html/css/js/ts, 

rename the "question" field to "poll-title".  
rename the "subtitle" field to "poll-subtitle".

### CLARIFICATIONS

"question" exists only as a CSS class: the data field is already `title`.  
"subtitle" is both a CSS class and a data field (the `polls.subtitle` column, the API payloads, `postman/openapi.json`, search and the SEO page).  
The class rename touches about 13 client scripts, 8 stylesheets and about 25 test files.

1. Do the classes `.question-row` and `.question-wrap` (the poll card's title row and its wrapper) become `.poll-title-row` and `.poll-title-wrap` too?  
   - **Yes**, so no `question` class is left on a poll card.  
   - **No**: only the exact classes `.question` and `.subtitle` are renamed.
2. The sign-in, Profile and Settings cards (`cardShell.js`) reuse `.question` / `.subtitle` for their page heading ("Create Account", "Profile"), and the admin wizard's summary uses `.question` for the poll's title. Do these change too?  
   - **All**: every use becomes `.poll-title` / `.poll-subtitle`, so the shared styles keep working unchanged.  
   - **Poll cards only**: the card shell's heading gets its own `.card-shell-title` / `.card-shell-subtitle` styles, a larger change to those cards' CSS.  
   - The admin wizard's own `.wizard-question` (a question to the poll's creator) is left as it is in both cases.
3. Is the `subtitle` data field (database column, API, OpenAPI, search index) left as `subtitle`?  
   - **Leave it** (recommended): renaming it needs a migration and changes the API.  
   - **Rename it**.

Recommended: 1 Yes, 2 All, 3 Leave it.

Answers:  
1 Yes, 2 All, 3 Leave it.  

### RECOMMENDATION

- Every stylesheet in `src/public/`:  
  `.question` → `.poll-title`, `.question-row` → `.poll-title-row`, `.question-wrap` → `.poll-title-wrap`, `.subtitle` → `.poll-subtitle`.  
  Only exact class names change: `.card-shell-subtitle`, `.wizard-question` and `--card-shell-title-row-height` keep theirs.
- Client scripts (`pollCard.js`, `cardShell.js`, `adminCard.js`, `adminList.js`, `deltaClient.js`, `lineGraph.js`, `profileCard.js`, `tabs.js`):  
  the selectors in strings (`.question` …) and the class tokens in `class="…"`, `el(tag, "…")` and `classList` calls.  
  Property reads such as `poll.subtitle` are data and are not touched.
- Tests:  
  the same selector and class-token renames;  
  data keys (`subtitle:` in payloads) are left alone.
- Not changed:  
  the `subtitle` data field (database, API, `postman/openapi.json`, search, SEO).
- Artifacts:  
  `contracts/ui.md` and the other feature documents where they name these classes;  
  `CLAUDE.md` where it names them;  
  `tasks.md` gains T053.
- Tests are updated but not run (Run Tests is not ticked);  
  `npx tsc --noEmit` is run.

2026-11-29 20:04

### ACCEPTED RECOMMENDATION

- Stylesheets, 9 in all:  
  `admin-card-m3.css`, `card-shell-m3.css`, `phone-admin-m3.css`, `phone-card-m3.css`, `phone-m3.css`, `pollCard-m3.css`, `pollCard.css`, `single-column-m3.css` and `site.css`.  
  Each now uses `.poll-title`, `.poll-title-row`, `.poll-title-wrap` and `.poll-subtitle`.
- Scripts:  
  - `pollCard.js`: the template's classes and every selector;  
  - `cardShell.js`: the `h1.poll-title` heading and the `div.poll-subtitle` subtitle;  
  - `adminCard.js`: the wizard summary's title and subtitle.  
  The other scripts use `subtitle` only as data, which is unchanged.
- Tests, 21 files plus `tests/helpers/browser.ts` and `tests/helpers/phone-page.ts`:  
  selectors, class lists and stylesheet expectations.  
  Three accidental renames of `!.subtitle` (data access in `newest`, `polls-admin-wizard` and `populate-poll`) were caught and reverted.  
  Tests postponed (Run Tests not ticked): updated, not run, so this tweak is unverified by a run.  
  `npx tsc --noEmit` passes.
- Docs:  
  `CLAUDE_COMPLETE.md` (`.poll-title-row`);  
  `research.md`, `contracts/ui.md` and `voting-instructions.md` (`.poll-title-wrap`);  
  `tasks.md` (T019 wording, T053 added).
- Unchanged:  
  the `subtitle` data field, `.card-shell-subtitle*`, `.wizard-question` and `--subtitle-line`.

2026-11-29 20:05



## TWEAK06 Reword And Reorder The Voting Instructions  
[X] Resolved  
[ ] Run Tests  

Regarding the assembling of the "Voting Instruction" string:  
1. change the order of the strings: 
  - votingHowLine  
  - votingDatesLine  
  - votingWhoLine  

2. for the votingDatesLine,  
    `4	any other state (OPEN, EDITING), no endAt	"Voting is open."` 
    will become empty string.  
    In other words, when the "Voting is open", it does not need to be explicitly stated in the instruction string.  
    Any other state will get the string as currently implemented.  

3. For the votingWhoLine,  
    when the text is "This poll is open for anybody to vote."  
    it will be changed to "Anybody may vote in this poll."  

4. For the votingWhoLine, when the text is "This poll is open to anyone with the link."  
    it will be changed to "Anyone with the link may vote in this poll."  

5. For the votingHowLine:  
      
| 1 | `pollState` is not `OPEN` (closed, waiting to open, or being edited) | `There are <n> choices.` |   
change to `` (empty string)

| 2 | not signed in | `There are <n> choices. Log in to vote.` |  
change to `Log in to vote.`  

| 3 | signed in but not allowed to vote | `There are <n> choices.` |  
changed to `` (empty string)  

| 4 | a `Final-Vote Poll` the viewer has already voted in (`myChoiceIds` not empty) | `There are <n> choices. You have already voted. This poll doesn't allow a vote to be changed.` |  
`You have already voted. This poll does not allow a vote to be changed. There are <n> choices.`  

| 5 | a `Single-Choice Poll` | `Select one of the <n> choices. Then <verb> "Cast this vote".` |  
On the front face of a Poll Card: `<verb> one of the <n> choices below. Then <verb> "Cast this vote."`  
On the voting face of a Poll Card: `Select one of the <n> choices below. Then <verb> "Cast this vote."`

| 6 | any other poll (a `Multiple-Choice Poll`) | `Select one or more of the <n> choices. Then <verb> "Cast these votes".` |  
For Final-Vote Polls:  
On the front face of a Poll Card: `<verb> one of the <n> choices below. Then <verb> "Cast this vote". This is a multiple-choice poll. After voting you may not change your vote.`  
On the voting face of a Poll Card: `Select one or more of the <n> choices below. Then <verb> "Cast this vote." This is a multiple-choice poll. After voting you may not change your vote.`  
For NOT Final-Vote Polls:  
On the front face of a Poll Card: `<verb> one of the <n> choices below. Then <verb> "Cast this vote". This is a multiple-choice poll. You may change your vote any number of times until the vote closes.`  
On the voting face of a Poll Card: `Select one or more of the <n> choices below. Then <verb> "Cast this vote." This is a multiple-choice poll. You may change your vote any number of times until the vote closes.`  

### CLARIFICATIONS

1. **Quote punctuation.**  
   The requirement writes both `"Cast this vote."` (period inside) and `"Cast this vote".` (period outside).  
   Recommended: one form everywhere, `"Cast this vote".` (outside, as today), since the button's label has no period.  
2. **The button named on a multiple-choice voting face.**  
   The requirement says `"Cast this vote."`, but that button reads **Cast these votes** once two or more choices are ticked.  
   Recommended: keep `"Cast these votes"` there, as today; keep `"Cast this vote"` on the front, where one click opens the ballot with one choice.  
3. **The verb opening a front-face sentence.**  
   Recommended: capitalized, `Click one of the 3 choices below.` / `Press one of the 3 choices below.`  
4. **"until the vote closes".**  
   Recommended: `until voting closes`, matching `Voting has closed.`; otherwise kept exactly as written.  

### RECOMMENDATION

- In `src/public/pollCard.js`:  
  - `votingInstructionLines(poll, viewer, face)` returns `[how, dates, who]`, dropping empty sentences;  
    `face` is `'front'` or `'voting'`, and `syncVotingInstruction()` builds each face's sentences separately.  
  - `votingDatesLine`: an open (or editing) poll with no `endAt` gives no sentence.  
  - `votingWhoLine`: `Anybody may vote in this poll.` and `Anyone with the link may vote in this poll.`  
  - `votingHowLine`, first match wins:  
    1. not `OPEN`: no sentence;  
    2. not signed in: `Log in to vote.`;  
    3. may not vote: no sentence;  
    4. a final vote already cast: `You have already voted. This poll does not allow a vote to be changed. There are <n> choices.`;  
    5. single choice: front `<Verb> one of the <n> choices below. Then <verb> "Cast this vote".`;  
       voting face `Select one of the <n> choices below. Then <verb> "Cast this vote".`;  
    6. multiple choice: front `<Verb> one of the <n> choices below. Then <verb> "Cast this vote".`;  
       voting face `Select one or more of the <n> choices below. Then <verb> "Cast these votes".`;  
       then `This is a multiple-choice poll.` and either `After voting you may not change your vote.` (Final-Vote) or `You may change your vote any number of times until voting closes.`  
  - `writeInstruction()` removes spans left over when a face has fewer sentences, so no stray space remains.  
  - The "who" sentence is never empty, so the paragraph always has at least one sentence.  
- Tests in `tests/client-voting-instruction.test.ts`: the cases rewritten for the new order, wording and faces (written, not run).  
- Artifacts: `voting-instructions.md` (§2–§5, §7), `data-model.md`, `contracts/ui.md` V8, `spec.md`, `tasks.md` (T054).  

2026-11-29 21:07  

### ACCEPTED RECOMMENDATION

Accepted with the clarifications answered "1 yes, 2 yes, 3 yes, 4 yes":  
`"Cast this vote".` with the period outside the quotes everywhere;  
the multiple-choice voting face names `"Cast these votes"`, the front face `"Cast this vote"`;  
a front-face sentence opens with `Click` or `Press`;  
`until voting closes`.  

- `src/public/pollCard.js`:  
  - `votingInstructionLines(poll, viewer, face)` returns the non-empty sentences in the order how, dates, who.  
  - `votingDatesLine`: an open or editing poll with no `endAt` gives no sentence.  
  - `votingWhoLine`: `Anybody may vote in this poll.` and `Anyone with the link may vote in this poll.`  
  - `votingHowLine(poll, viewer, face)`: the new wording for each face, as in the RECOMMENDATION.  
  - `syncVotingInstruction()` builds the front's and the voting face's sentences separately.  
  - `writeInstruction()` removes spans left over from a longer paragraph.  
- Tests, updated but not run (Run Tests is not ticked):  
  - `tests/client-voting-instruction.test.ts`: a new "the order" group;  
    the dates, who and how groups rewritten for the new wording and both faces;  
    a new multiple-choice final-vote case;  
    a new test that a poll which closes keeps no empty span.  
  - `tests/client-maximized.test.ts`: the ballot's instruction now reads `… choices below.`  
- Artifacts:  
  - `data-model.md` (the order and the three tables);  
  - `spec.md` (Edge Cases, FR-010 to FR-012);  
  - `contracts/ui.md` V11;  
  - `research.md` R6;  
  - `voting-instructions.md` (§1 to §5, §7);  
  - `quickstart.md` step 6;  
  - `README.md` (Voting Instructions);  
  - `tasks.md` T054.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): updated, not run, so this tweak is unverified by a run.  

2026-11-30 09:06  


## TWEAK07 Hold The Lift Glow While The Mouse Is Over A Card  
[X] Resolved  
[ ] Run Tests  

For non-phone screens, 
change the animiated glow on Poll Cards, 
so that the card when the mouse is over a card,  
the card appears elevated.  
The elevated appearance will be achieved by starting the animation when the mouse enters the card,  
and then stopping half way through the animation.  
And then when the mouse leaves, the animation will complete, returning the card to its normal appearance.

### RECOMMENDATION

Today, a mouse over a grid card sets `.is-lifted` (`pollCard.js`), which raises the card 4 px with `--md-sys-elevation-3`.  
It also runs `cardEdgeGrow` once (`pollCard-m3.css`, 0.75 s): the blue edge grows from 1 px to 4 px with its glow (peak at 40%–55%), then steps down through 3, 2 and 1 px and fades, even while the mouse stays.  

Split that animation at its peak, the halfway point, into two keyframe sets with the same look and pace:  

- `cardEdgeRise` (0.375 s, `forwards`): 1 px → 4 px with the glow growing, then holds at the peak.  
  Runs while a mouse is over the card (new class `.is-held`), so the edge and glow stay at their peak.  
- `cardEdgeFall` (0.375 s, `forwards`): holds the peak briefly, steps down 3, 2, 1 px, then fades to nothing.  
  Runs when the mouse leaves (new class `.is-settling`); its end state is the card's normal look, so the class can stay until the next enter.  
- In `pollCard.js`, a mouse `pointerenter` adds `.is-held` (and removes `.is-settling`);  
  `pointerleave` removes `.is-held` and adds `.is-settling`.  
  The card's 4 px rise and its shadow drop as the edge steps down, as today.  
- "Non-phone screens" is taken as a mouse: a phone has none.  
  A finger or pen press, and the replay after a maximized card is closed, keep the full one-shot `cardEdgeGrow`.  
- Under reduced motion: the held card shows the steady 4 px edge (as today), and leaving removes it at once.  
- Tests (written, not run): `tests/client-maximized.test.ts`, that a mouse enter adds `.is-held` and a leave swaps it for `.is-settling`, and the two keyframe sets' widths.  
- Artifacts: `tasks.md` (T055), `README.md` if it describes the hover.  

2026-11-30 09:13  

### ACCEPTED RECOMMENDATION

Accepted as recommended.  

- `src/public/pollCard-m3.css`:  
  - `cardEdgeRise` (0.375 s, `forwards`) on `.card-viewport.is-lifted.is-held`: 1 px → 4 px with the glow by 80%, then held.  
  - `cardEdgeFall` (0.375 s, `forwards`) on `.card-viewport.is-settling:not(.is-lifted)`: 4 px, then 3, 2 and 1 px, then gone.  
  - `cardEdgeGrow` is unchanged and still plays for a press and for the replay after a maximized card is closed.  
  - Under reduced motion both new animations are off: a held card shows the steady 4 px edge, and leaving removes it at once.  
- `src/public/pollCard.js`:  
  - A mouse `pointerenter` adds `.is-held` and removes `.is-settling`;  
    `pointerleave` swaps them.  
  - Any other lift (a press, the replay) removes `.is-settling`, so a mouse's earlier leave never replays its fall afterwards.  
- Tests (written, not run, since Run Tests is not ticked), in `tests/client-maximized.test.ts`:  
  - `holds the edge while a mouse is over it, and lets it settle when the mouse leaves`;  
  - `under a mouse, rises to 4px and holds, then steps down through 3, 2 and 1px and goes when it leaves`.  
- Artifacts: `tasks.md` T055.  
  `README.md` does not describe the hover, so it is unchanged.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 09:15  


## TWEAK08 When The Voting Instructions Show On The Front  
[X] Resolved  
[ ] Run Tests  

What is the logic for when "Voting Instructions" are shown and when they aren't?  
In this screenshot, 6 of the 9 Polls don't have "Voting Instructions" displayed.


![alt text](image-6.png)

### RECOMMENDATION

**The logic today** (`syncVotingInstruction()` in `pollCard.js`, FR-013, contracts V9):  
- On the voting face, the instructions always show, except on a placeholder card.  
- On the front face, they show only while the viewer has no recorded vote (`myChoiceIds` empty).  

All six cards without instructions in the screenshot read **You voted** (yes no, Favorite Dish, 123, rating, P4 public on trending 1, Brainstorm).  
The three with instructions are not voted on.  
So the screenshot is the rule working as specified: once you have voted, the front shows your result, not how to vote.  
The voting face of those six cards still shows the instructions.  

The front's "how" sentence (`Click one of the <n> choices below. Then click "Cast this vote".`) would be wrong after a vote:  
a click on a bar then opens the ballot with the recorded vote selected (FR-005), and on a Final-Vote poll no vote can be cast at all.  
That is why the rule hides the block rather than showing it unchanged.  

- **Option A** _(recommended)_: keep the rule as it is (Accept as-is).  
  - Pros: no change; the voted cards stay compact, and the bars line up with the other voted cards.  
  - Cons: a voter does not see on the front when voting closes or who may vote.  
- **Option B**: show the block on the front after a vote too, with a front-only "how" sentence for a voter:  
  - a Dynamic-Vote poll: `You have voted. Click a choice below to change your vote.` (`Press` on touch);  
  - a Final-Vote poll: `You have already voted. This poll does not allow a vote to be changed.`;  
  - then the dates and who sentences as today.  
  - Pros: every card on the front says when voting closes and who may vote.  
  - Cons: every voted card grows by two or three lines; new wording to agree.  
- **Option C**: show it on the front after a vote only when there is a dates sentence (the poll has an end date, is waiting, or has closed), without a "how" sentence.  
  - Pros: tells a voter the one thing that changes, when voting closes, and keeps the other cards compact.  
  - Cons: cards differ from one another in a way that is not obvious.  

2026-11-30 09:16  

### ACCEPTED RECOMMENDATION

Option B, accepted by "tweak b".  

- `src/public/pollCard.js`:  
  - `syncVotingInstruction()` shows the front face's block before and after a vote (placeholders still hide it).  
  - `votingHowLine()`, for a viewer who may vote on an open poll and has a recorded vote:  
    - a Final-Vote poll: the front reads `You have already voted. This poll does not allow a vote to be changed.`;  
      the voting face keeps `… There are <n> choices.`;  
    - any other poll, front only: `You have voted. Click a choice below to change your vote.` (`Press` on touch);  
      the voting face keeps its "Select …" sentence.  
  - The dates and who sentences follow as before.  
- Tests (updated, not run, since Run Tests is not ticked), in `tests/client-voting-instruction.test.ts`:  
  - `shows on both faces before and after a vote` (replaces the front-only-before-a-vote test);  
  - `a final vote already cast` now checks both faces;  
  - new `a changeable vote already cast`, single and multiple choice.  
- Artifacts:  
  - `spec.md` FR-013;  
  - `data-model.md` (row 4 per face, new row 4a, where it shows);  
  - `contracts/ui.md` V9;  
  - `voting-instructions.md` (§5, §6, §7);  
  - `README.md` (Voting Instructions);  
  - `tasks.md` T056.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): updated, not run, so this tweak is unverified by a run.  

2026-11-30 09:20  


## TWEAK09 Poll Notes Clamped To Two Lines  
[X] Resolved  
[ ] Run Tests  
For all viewport sizes, when Poll Notes are displayed, change the maximum number of lines shown for Poll notes on the front and voting faces  
to 2.

### RECOMMENDATION

Today the notes are clamped to 3 lines on wide and maximized cards (`.card-face .poll-notes-text` in `src/public/pollCard-m3.css`), and to 2 on a phone (`src/public/phone-card-m3.css`).  
The same rule serves both faces, compact and maximized.  

- `src/public/pollCard-m3.css`: `.card-face .poll-notes-text` → `-webkit-line-clamp:2; line-clamp:2;`.  
  When the notes overflow, the second line is cut to half its width with **read more...** beside it, as today on a phone.  
  The comment "Up to two and a half lines" becomes "Up to one and a half lines".  
- `src/public/phone-card-m3.css`: the phone's own `.card-face .poll-notes-text` clamp is removed, since it now matches the wide rule.  
- The Voting Instructions keep their 3 lines (2 on a phone); this tweak is about the notes only.  
- Tests (written, not run): `tests/client-poll-notes.test.ts`, the clamp test now expects 2 on wide cards and no phone override.  
- Artifacts: `README.md` (if it gives the notes' line count), `tasks.md` (T057).  

2026-11-30 10:04  

### ACCEPTED RECOMMENDATION

Accepted as recommended.  

- `src/public/pollCard-m3.css`: `.card-face .poll-notes-text` is clamped to 2 lines (was 3);  
  its comment now reads "Up to one and a half lines".  
- `src/public/phone-card-m3.css`: the phone's own notes clamp is removed.  
- The Voting Instructions are unchanged (3 lines, 2 on a phone).  
- Tests (updated, not run, since Run Tests is not ticked), in `tests/client-poll-notes.test.ts`:  
  the clamp test expects 2 lines on every card and no phone override.  
- Artifacts:  
  - `tasks.md` T057;  
  - `research.md` R7 and `voting-instructions.md` §6, which said the instructions share the notes' line count;  
  - `README.md` already says the notes show "their first two lines", so it is unchanged.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): updated, not run, so this tweak is unverified by a run.  

2026-11-30 10:06  


## TWEAK10 Maximized Card Shows Every Choice Of A Small Poll  
[X] Resolved  
[ ] Run Tests  
On the maximized poll card, when there are 5 or less choices,  
do not render a "Show all <n>..." bar, or a "More choices..." bar.  
Instead, just render the 5 or less bars.


![alt text](image-7.png)

### RECOMMENDATION

Why the bar appears (`rankedView()` in `src/public/pollCard.js`):  
- The maximized card shows the "essential" choices (`MAXIMIZED_LIMITS`): with 12 or fewer choices, those above 0% plus the viewer's own.  
  So "yes", at 0%, is left out of "yes no", and **Show all 2 choices · 0%** offers it.  
- Opened from **More choices**, it shows only the choices with votes (`choiceView === 'voted'`), with the same Show all row.  
- **More choices** itself is the compact card's row and never shows on a maximized card;  
  on a compact card with 5 or fewer choices it shows only when the card is too short for them all, which the 5 bars here are not.  

- In `rankedView()`, a maximized card whose poll has 5 or fewer choices shows every choice and no last row, whatever `choiceView` says.  
  A new constant `SMALL_POLL_CHOICES = 5` holds the limit.  
  Polls with 6 or more choices keep today's Show all / Show fewer behaviour.  
- Applies in the wide and phone layouts alike, and to both faces' results list (the ballot already lists every choice).  
- Tests (written, not run): a maximized "yes no" poll with one choice at 0% shows both bars and no `.show-all-row`, opened by Maximize and from More choices;  
  a 6-choice poll still shows its Show all row.  
- Artifacts: `tasks.md` (T058), `README.md` where it describes Show all.  

2026-11-30 10:09  

### ACCEPTED RECOMMENDATION

Accepted as recommended.  

- `src/public/pollCard.js`:  
  - new constant `SMALL_POLL_CHOICES = 5`;  
  - `rankedView()`: a maximized card whose poll has 5 or fewer choices shows every choice and no last row, whether opened by Maximize or from More choices.  
  - Compact cards and polls of 6 or more choices are unchanged.  
- Tests (written, not run, since Run Tests is not ticked), in `tests/client-wide-card.test.ts`:  
  - `lists every choice of a poll with five or fewer, with no Show all row` (2 and 5 choices, all but one at 0%);  
  - `keeps the Show all row for a poll with six choices`.  
  - The "from More choices" path is covered by the same early return; no separate test was added, since a 5-choice compact card shows no More choices row when the bars fit.  
- Artifacts: `tasks.md` T058;  
  `README.md` (Maximize: a poll of five choices or fewer shows every choice).  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 10:12  


## TWEAK11 Name The Voted Choice In The Instructions  
[X] Resolved  
[ ] Run Tests  

Whenever the voting instructions says,
"You have voted."  
change it to:  
"You have voted for <choice label>." 




### CLARIFICATIONS

1. **Quotes around the label.**  
   Labels such as `no` or `5 star` read oddly bare (`You have voted for no.`).  
   Recommended: in quotes, `You have voted for "no".`, as the instructions already quote "Cast this vote".  
2. **A multiple-choice vote for several choices.**  
   Recommended: all of them, in the poll's order, joined as `"A" and "B"` or `"A", "B" and "C"`.  
3. **The Final-Vote sentence `You have already voted.`**  
   It does not say "You have voted.", so as written it stays.  
   Recommended: name the choice there too, `You have already voted for "no". This poll does not allow a vote to be changed.`  

### RECOMMENDATION

- In `votingHowLine()` (`src/public/pollCard.js`), a small helper builds the voted labels from `poll.myChoiceIds` and `poll.choices`:  
  - changeable vote, front face: `You have voted for "<label>". <Verb> a choice below to change your vote.`;  
  - Final-Vote, both faces (with clarification 3): `You have already voted for "<label>". This poll does not allow a vote to be changed.` (the voting face keeps ` There are <n> choices.`).  
- The labels are written as text, as the rest of the instructions.  
- A recorded choice no longer in the poll is skipped; with none left, the sentence keeps today's wording.  
- Tests (written, not run): `tests/client-voting-instruction.test.ts`, one choice, two and three choices, and a label not found.  
- Artifacts: `data-model.md` rows 4 and 4a, `voting-instructions.md` §5 and §7, `spec.md` FR-012/FR-013, `tasks.md` (T059).  

2026-11-30 10:16  

### ACCEPTED RECOMMENDATION

Accepted with "1 yes, 2 yes, 3 yes", and the developer's addition: the quoted labels are also in italics.  

- `src/public/pollCard.js`:  
  - new `votedForParts(poll)`: ` for "A"`, ` for "A" and "B"` or ` for "A", "B" and "C"`, in the poll's order;  
    a recorded choice no longer in the poll is skipped, and with none left the sentence keeps its old wording.  
  - `votingHowLine()`: `You have voted for <voted>. <Verb> a choice below to change your vote.` (front);  
    `You have already voted for <voted>. This poll does not allow a vote to be changed.` (Final-Vote, both faces; the voting face adds ` There are <n> choices.`).  
  - A sentence may now be a list of text and label parts;  
    new `votingInstructionSentences()` returns them for the card, and `votingInstructionLines()` still returns plain strings.  
  - `writeInstruction()` writes each label part as an `em.voting-instruction-choice` (DOM nodes, never `innerHTML`).  
- `src/public/pollCard-m3.css`: `.card-face .voting-instruction-choice{ font-style:italic; }`.  
- Tests (updated, not run, since Run Tests is not ticked), in `tests/client-voting-instruction.test.ts`:  
  - the final-vote and changeable-vote cases name `"Choice 1"`;  
  - new `names every voted choice in the poll's order` (two, three, and a choice no longer in the poll);  
  - new `puts each voted choice's quoted label in italics`.  
- Artifacts:  
  - `data-model.md` rows 4 and 4a and the `<voted>` note;  
  - `voting-instructions.md` §5 and §7;  
  - `spec.md` FR-012 and FR-013;  
  - `contracts/ui.md` V8 (the `em` inside a sentence);  
  - `tasks.md` T059.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): updated, not run, so this tweak is unverified by a run.  

2026-11-30 10:21  


## TWEAK12 A Closed Poll Says Only Voting Has Closed  
[X] Resolved  
[ ] Run Tests  

When the "Voting Instruction" says, 
"Voting has closed."  with other sentences.  
The entire "Voting Instructions" will be "Voting has closed."  with no other sentences.


### RECOMMENDATION

Today a closed poll reads `Voting has closed.` followed by the who sentence (e.g. `Anybody may vote in this poll.`);  
the how sentence is already empty for a closed poll.  

- `votingInstructionSentences()` in `src/public/pollCard.js`: when `pollState` is `CLOSED`, return only `["Voting has closed."]`, on both faces and for every viewer.  
- Nothing else changes: waiting, open and edited polls keep their sentences.  
- Tests (written, not run), in `tests/client-voting-instruction.test.ts`:  
  - the dates case `closed` expects `["Voting has closed."]` alone;  
  - `drops a sentence that is no longer needed, leaving no empty span` expects one span after the poll closes;  
  - a new case: a closed poll gives only that sentence to a guest, a voter who voted and the creator, on both faces.  
- Artifacts: `data-model.md`, `voting-instructions.md` §2, §3 and §7, `spec.md` FR-010, `tasks.md` (T060).  

2026-11-30 10:22  

### ACCEPTED RECOMMENDATION

Accepted as recommended.  

- `src/public/pollCard.js`: `votingInstructionSentences()` returns only `Voting has closed.` for a `CLOSED` poll, on both faces and for every viewer.  
- Tests (updated, not run, since Run Tests is not ticked), in `tests/client-voting-instruction.test.ts`:  
  - new `closed: says only that voting has closed, to every viewer on both faces` (an onlooker, a voter and a guest; not voted, voted, and the creator of an invitation-only poll), replacing the dates table's `closed` row;  
  - `not open` no longer lists `CLOSED`;  
  - `drops a sentence that is no longer needed, leaving no empty span` expects the one sentence.  
- Artifacts:  
  - `data-model.md` (the `CLOSED` row);  
  - `voting-instructions.md` §3 and §7;  
  - `spec.md` FR-010;  
  - `tasks.md` T060.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): updated, not run, so this tweak is unverified by a run.  

2026-11-30 10:25  


## TWEAK13 Select A Choice To Change Your Vote  
[X] Resolved  
[ ] Run Tests  

For the "Voting Instructions", 
when a sentence is:    
"Click a choice below to change your vote."

Change it to 
"Select a choice below to change your vote."
### RECOMMENDATION

The sentence is the front face's after a changeable vote: `You have voted for <voted>. <Verb> a choice below to change your vote.`, where `<Verb>` is `Click`, or `Press` on a touch-only device.  

- `votingHowLine()` in `src/public/pollCard.js`: the word becomes `Select` on every device, since "Select" fits a mouse and a finger alike;  
  the sentence reads `You have voted for <voted>. Select a choice below to change your vote.`  
- The other sentences keep their Click / Press wording.  
- Tests (written, not run), in `tests/client-voting-instruction.test.ts`: the changeable-vote and voted-choices cases, and the card test, expect `Select` with click and with press.  
- Artifacts: `data-model.md` row 4a, `voting-instructions.md` §5 and §7, `spec.md` FR-013, `tasks.md` (T061).  

2026-11-30 10:27  

### ACCEPTED RECOMMENDATION

Accepted as recommended.  

- `src/public/pollCard.js`: `votingHowLine()` writes `You have voted for <voted>. Select a choice below to change your vote.` on every device;  
  the other sentences keep Click / Press.  
- Tests (updated, not run, since Run Tests is not ticked), in `tests/client-voting-instruction.test.ts`:  
  `a changeable vote already cast`, `names every voted choice in the poll's order` (with click and with press) and `shows on both faces before and after a vote` expect `Select`.  
- Artifacts: `data-model.md` row 4a;  
  `voting-instructions.md` §5 and §7;  
  `spec.md` FR-013;  
  `tasks.md` T061.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): updated, not run, so this tweak is unverified by a run.  

2026-11-30 10:31  


## TWEAK14 Select One Of The Choices On The Front  
[X] Resolved  
[ ] Run Tests  

For the "Voting Instructions", 
when there is a sentence,  
"Click one of the <n> choices below." or
"Press one of the <n> choices below." 

change it to 
"Select one of the <n> choices below."
### RECOMMENDATION

The sentence is the front face's "how" sentence before a vote, on single- and multiple-choice polls:  
`<Verb> one of the <n> choices below. Then <verb> "Cast this vote".`, where `<Verb>` is `Click`, or `Press` on a touch-only device.  

- `votingHowLine()` in `src/public/pollCard.js`: the opening word becomes `Select` on every device, as on the voting face;  
  the capitalized `Verb` it no longer needs is removed.  
  "Then click / press "Cast this vote"" keeps its device word.  
- The front face's single-choice sentence is then the same as the voting face's;  
  the multiple-choice front keeps "one of" and "Cast this vote", since a click there opens the ballot with one choice.  
- Tests (written, not run), in `tests/client-voting-instruction.test.ts`: the single choice, multiple choice and multiple choice final vote cases, and the card's sentences test, expect `Select one of the 3 choices below.`  
- Artifacts: `data-model.md` rows 5 and 6, `voting-instructions.md` §5, `spec.md` FR-012, `quickstart.md` step 6, `tasks.md` (T062).  

2026-11-30 10:56  

### ACCEPTED RECOMMENDATION

Accepted as recommended (a single recommendation, applied at once).  

- `src/public/pollCard.js`: `votingHowLine()` opens the front face's single- and multiple-choice sentences with `Select one of the <n> choices below.` on every device;  
  the unused capitalized `Verb` is removed;  
  `Then click / press "Cast this vote"` is unchanged.  
- Tests (updated, not run, since Run Tests is not ticked), in `tests/client-voting-instruction.test.ts`:  
  `single choice`, `multiple choice`, `multiple choice, final vote` (with click and with press) and `is the question mark, a bold label and its sentences in one paragraph, built as text` expect `Select one of the 3 choices below.`;  
  the test's unused `Verb` is removed.  
- Artifacts:  
  - `data-model.md` rows 5 and 6 and the `<verb>` note;  
  - `voting-instructions.md` §5;  
  - `spec.md` FR-012;  
  - `quickstart.md` step 6;  
  - `tasks.md` T062.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): updated, not run, so this tweak is unverified by a run.  

2026-11-30 10:57  


## TWEAK15 Return To The Grid After Casting From A Bar  
[X] Resolved  
[ ] Run Tests  

Is this possible:  
when the Voting face on the Maximized view is shown  
by clicking a bar on the Poll Grid, (i.e. clicking a bar to vote)  
and then the user clicks "Cast these/this vote(s)",  
navigate back to the Poll Grid, as if the user clicked "minize" after clicking 
"Cast these/this vote(s)" 

This will be less confusing to the user when the cuirrently try to vote from the Poll Grid and then wind up in the Maximized view of the Voting face.


### RECOMMENDATION

Yes.  
Today a bar click on a grid card whose ballot is too long for the card (`ballotOpensMaximized()`) maximizes the card on its voting face (`openBallot()` → `requestMaximize({ face: 'vote' })`);  
after Cast, `castSelection()` flips the card to its results and it stays maximized.  

- `src/public/pollCard.js`:  
  - `openBallot()` notes that this ballot was opened maximized from the grid (`castReturnsToGrid`).  
  - The Cast handler (every Cast copy — the bottom button, the top button and the phone's Cast bar — goes through `.submit-vote-btn`):  
    once `castSelection()` records the vote, a maximized card with that note calls `opts.onMinimize()`, exactly as the Minimize button does, so the grid comes back with the card scrolled into view and lifted.  
  - The note is cleared when the vote is cast, when the voter turns back to the results without casting, and when the card is minimized.  
  - A failed or refused cast keeps the voter on the ballot, as today.  
- Unchanged: a card the voter maximized themselves (the Maximize button, the title, More choices) stays maximized after Cast;  
  a cast made from the Discard dialog's "Cast" leaves as that dialog's own way off does.  
- Applies in the wide and phone layouts.  
- Tests (written, not run), in `tests/client-maximized.test.ts`:  
  a bar click on an 11-choice grid card, then Cast: the vote is posted and the card is back in the grid;  
  the same ballot opened after Maximize stays maximized after Cast.  
- Artifacts: `spec.md` (a new FR after FR-003), `contracts/ui.md` (a new V entry), `README.md`, `quickstart.md` step 2, `tasks.md` (T063).  

2026-11-30 11:01  

### ACCEPTED RECOMMENDATION

Accepted as recommended (a single recommendation, applied at once).  

- `src/public/pollCard.js`:  
  - new `castReturnsToGrid`, set by `openBallot()` when a bar click maximizes the card on its voting face;  
  - the `.submit-vote-btn` handler (every Cast copy clicks it) calls `opts.onMinimize()` once `castSelection()` records the vote on such a card;  
  - the note is cleared after the cast, by the flip-back button, and by `setMaximized(false)`.  
  - A failed or refused cast stays on the ballot;  
    a Cast chosen in the Discard dialog leaves as that dialog's way off does.  
- Tests (written, not run, since Run Tests is not ticked), in `tests/client-maximized.test.ts`:  
  - `returns to the grid once a ballot that a grid bar opened maximized is cast` (11 choices, bar click, Cast);  
  - `stays maximized after Cast when the voter maximized the card first`.  
- Artifacts:  
  - `spec.md` FR-003;  
  - `contracts/ui.md` V25 (new);  
  - `quickstart.md` step 2;  
  - `README.md` (a bar of a long ballot);  
  - `tasks.md` T063.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 11:02  


## TWEAK16 Which Bar A Grid Click Selects  
[X] Resolved  
[ ] Run Tests  

For a poll on the Poll Grid,  
currently when the user clicks a bar and they have already voted,  
the voting face is shown but the bar they clicked is not selected.  

Change that according to these rules: 

1. For a poll on the Poll Grid,  
when there is a "More choices" bar,  (i.e. some choices are not visible)
and the user clicks a bar to vote,  
do not select a bar, even if they have not voted.  

2. When there is not a "More choices" bar,  (i.e. all choices are visible)
and the user clicks a bar to vote,  
select the clicked choice, even if they have voted for another.  
This will indicate a changed vote if the choice is different than their current vote.  
If the choice is the same as their current vote, it will still be selected to indicate their existing vote. 



### CLARIFICATIONS

1. **A multiple-choice poll the viewer has voted in, all choices visible.**  
   The click selects the clicked choice; should their other recorded choices stay selected?  
   Recommended: yes, the clicked choice is added to the recorded ones (a click on one already recorded keeps it selected), so Cast changes only what they meant to add.  
   The alternative is to replace the recorded choices with the clicked one, as a single-choice poll does.  
2. **A maximized card.**  
   Its front can also leave choices out, with a **Show all <n> choices** row in place of **More choices**.  
   Recommended: treat that row like **More choices**: while it shows (some choices hidden), a bar click selects nothing;  
   when every choice shows (no row, or after **Show all**), the clicked choice is selected.  
   The alternative is to apply the rules to grid cards only and leave a maximized card as today.  

### RECOMMENDATION

Today (`selectionFor()` in `src/public/pollCard.js`, FR-004 / FR-005): before a first vote a bar click selects its choice and scrolls it into view;  
after a vote it opens the ballot at the top with the recorded vote and selects nothing new.  

- `openBallot(choiceId)`: when the front's results list ends in a **More choices** row (or, with clarification 2, a collapsed **Show all** row), the click passes no choice, so nothing is selected and the ballot opens at its top, voted or not.  
- `selectionFor()`: otherwise the clicked choice is selected whether or not the viewer has voted:  
  a single-choice poll selects just it;  
  a multiple-choice poll adds it to the selection (with clarification 1).  
  A choice that differs from the recorded vote enables Cast as a changed vote; the same choice leaves Cast disabled, showing the existing vote.  
- `showVoteFace()`: the clicked row is scrolled into view and focused whenever it was selected, not only before a first vote.  
- Tests (written, not run): `tests/client-wide-card.test.ts` / `tests/client-maximized.test.ts` — a card with More choices selects nothing (voted and not);  
  all choices visible, voted single choice: the clicked other choice is selected and Cast is enabled, the voted one stays selected and Cast disabled;  
  multiple choice voted: the clicked choice is added.  
- Artifacts: `spec.md` FR-004 and FR-005, `research.md` (the ballot selection rules), `data-model.md` (ballot selection), `contracts/ui.md` (V5), `quickstart.md` step 3, `README.md`, `tasks.md` (T064).  

2026-11-30 11:09  

### ACCEPTED RECOMMENDATION

Accepted with "1 yes, 2 yes": on a multiple-choice poll the clicked choice is added to the recorded ones;  
a maximized card's collapsed **Show all** row counts as **More choices**.  

- `src/public/pollCard.js`:  
  - new `resultsHideChoices()`: the results list ends in `.more-row` or `.show-all-row[aria-expanded="false"]`;  
  - `openBallot()` drops the clicked choice while choices are hidden, so the ballot opens at its top with the selection unchanged, voted or not;  
  - `selectionFor()` selects the clicked choice whether or not the viewer has voted: alone on a single-choice poll, added to the pending selection or the recorded vote on a multiple-choice poll;  
  - `showVoteFace()` scrolls to and focuses the clicked row whenever one was given, not only before a first vote.  
  - Cast follows from the existing rule: enabled for a changed vote, disabled when the clicked choice is the recorded one.  
- Tests (updated, not run, since Run Tests is not ticked), in `tests/client-bar-opens-ballot.test.ts`:  
  - `after a vote selects the clicked choice as a changed vote, and the voted one as the vote it is` (replaces `after a vote opens on the recorded vote and selects nothing new`);  
  - `after a vote on a multiple-choice poll adds the clicked choice to the recorded ones`;  
  - `selects nothing while More choices leaves choices out, voted or not`.  
- Artifacts:  
  - `spec.md` FR-004 and FR-005 (rewritten: the requirement changed);  
  - `research.md` R4;  
  - `data-model.md` (Opening);  
  - `contracts/ui.md` V6 and V7;  
  - `quickstart.md` step 3;  
  - `README.md` (A bar opens the ballot);  
  - `tasks.md` T064.  
- This changes what FR-004 / FR-005 mean; the requirements document in `requirements/` was not edited.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): updated, not run, so this tweak is unverified by a run.  

2026-11-30 11:12  


## TWEAK17 Return To The Grid When Turning Back From A Bar  
[X] Resolved  
[ ] Run Tests  


An extension of TWEAK15,  

When the Voting face on the Maximized view is shown  
by clicking a bar on the Poll Grid, (i.e. clicking a bar to vote)  
and then the user clicks the flip back icon,  
navigate back to the Poll Grid, as if the user clicked "minimize" after clicking 
the flip back icon.



### RECOMMENDATION

Every flip-back copy — the ballot's back button, the top back button and the phone Cast bar's Back — clicks `.back-btn`, whose handler (`src/public/pollCard.js`) asks about unsaved choices (`confirmLeave()`) and then turns the card to its results.  

- In that handler, once the voter may leave: a maximized card whose ballot a grid bar opened (`castReturnsToGrid`, from TWEAK15) calls `opts.onMinimize()`, as the Minimize button does, so the grid comes back with the card in view.  
  The note is then cleared.  
- If the voter answers the Discard dialog with Discard, the recorded vote is restored and the grid returns;  
  with Cast, the vote is cast and the grid returns;  
  with Escape (stay), nothing changes.  
- A card the voter maximized first turns to its results and stays maximized, as today.  
- Tests (written, not run), in `tests/client-maximized.test.ts`:  
  a bar click on an 11-choice grid card, then the flip-back button: the card is back in the grid;  
  the same after Maximize first: it stays maximized on its results.  
- Artifacts: `spec.md` FR-003, `contracts/ui.md` V25, `quickstart.md` step 2, `README.md`, `tasks.md` (T065).  

2026-11-30 11:17  

### ACCEPTED RECOMMENDATION

Accepted as recommended (a single recommendation, applied at once).  

- `src/public/pollCard.js`: the `.back-btn` handler (the ballot's back button, the top back button and the phone Cast bar's Back all click it), once `confirmLeave()` lets the voter go, calls `opts.onMinimize()` on a maximized card whose ballot a grid bar opened (`castReturnsToGrid`);  
  otherwise it turns to the results as before.  
- Tests (written, not run, since Run Tests is not ticked), in `tests/client-maximized.test.ts`:  
  - `returns to the grid when a ballot that a grid bar opened maximized is turned back`;  
  - `stays maximized on its results when turned back after the voter maximized the card first`.  
- Artifacts:  
  - `spec.md` FR-003;  
  - `contracts/ui.md` V25;  
  - `quickstart.md` step 2;  
  - `README.md`;  
  - `tasks.md` T065.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 11:17  


## TWEAK18 Voting Instructions Line Count  
[X] Resolved  
[ ] Run Tests  

According to TWEAK09
is it expected that there will be 3 lines of voting instructions?  

The image below show 2 polls with 3 lines:  
![alt text](image-8.png)

### RECOMMENDATION

Yes, that is expected.  
TWEAK09 asked for the **Poll Notes** to show at most 2 lines, and its recommendation said the Voting Instructions keep their own clamp: 3 lines on wide and maximized cards (`.card-face .voting-instruction-text`, `-webkit-line-clamp:3` in `src/public/pollCard-m3.css`), 2 on a phone (`src/public/phone-card-m3.css`).  
In the screenshot, "yes no" fits its instructions in exactly 3 lines (no read more), and "Favorite Dish" overflows, so its third line is cut with **read more...**.  

- **Option A** _(recommended if 3 lines reads well)_: keep it as it is (Accept as-is).  
  - Pros: the how sentence, which comes first and is the longest, usually shows whole.  
  - Cons: the instructions box is a line taller than the notes box above it.  
- **Option B**: clamp the Voting Instructions to 2 lines everywhere, as the notes now are.  
  - `src/public/pollCard-m3.css`: `.card-face .voting-instruction-text` → `line-clamp:2`;  
    the phone's own 2-line rule in `src/public/phone-card-m3.css` is removed, as it was for the notes.  
  - Pros: both boxes match and the bars move up a line;  
    the rest is one **read more...** away.  
  - Cons: most open polls' instructions will be cut, since the how sentence alone often takes 2 lines.  
  - Tests (written, not run): the instruction stylesheet test in `tests/client-voting-instruction.test.ts` and `tests/phone-sheets.test.ts`.  
  - Artifacts: `voting-instructions.md` §6, `research.md` R7, `spec.md` FR-014, `tasks.md` (T066).  

2026-11-30 11:20  

### ACCEPTED RECOMMENDATION

Option B, chosen by "b".  

- `src/public/pollCard-m3.css`: `.card-face .voting-instruction-text` is clamped to 2 lines (was 3).  
- `src/public/phone-card-m3.css`: the phone's own 2-line instruction clamp is removed, since the shared rule now matches it.  
- Tests (written, not run, since Run Tests is not ticked), in `tests/client-voting-instruction.test.ts`:  
  `sits in the notes' box, flows as one paragraph, and lights read more and read less as the notes do` now also expects 2 lines and no phone override.  
- Artifacts:  
  - `voting-instructions.md` §6;  
  - `research.md` R7;  
  - `README.md` (Voting Instructions: up to two lines);  
  - `tasks.md` T066;  
  - `spec.md` FR-014 already says "the notes' number of lines", so it is unchanged.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 11:26  


## TWEAK19 Tighten The Card's Spacing  
[X] Resolved  
[ ] Run Tests  

![alt text](image-10.png)

### RECOMMENDATION

The screenshot names five gaps on a wide card; each comes from one rule in `src/public/pollCard-m3.css`:  

- under the title section: `.poll-title-wrap` margin-bottom 12px → 10px;  
  the ballot's top Cast row (`.actions--top`) goes 12px → 10px with it, so the row stays centred between the title's rule and the first bar;  
- under the notes: `.card-face .poll-notes` margin-bottom 8px → 6px;  
- under the Voting Instructions: `.card-face .voting-instruction` margin-bottom 8px → 6px;  
- between the front's last row (the add-your-own row here) and the foot: new `.card-front .bar-scroll-wrap{ margin-bottom:8px; }` (was 16px);  
  the ballot keeps 16px over its Cast row;  
- below the foot: the face's padding-bottom 16px → 12px.  
- The phone layout keeps its own values (`phone-card-m3.css`), as the screenshot is of a wide card.  

2026-11-30 11:29  

### ACCEPTED RECOMMENDATION

Applied at once (a single recommendation).  

- `src/public/pollCard-m3.css`: the five gaps above.  
- Tests (written, not run, since Run Tests is not ticked):  
  - `tests/client-maximized.test.ts`: the top Cast row test now expects 10px;  
    new `keeps the front's spacing tight: 6px under the notes and the instructions, 8px over the foot, 12px below it`;  
  - `tests/m3-assets.test.ts`: the title section's 10px and the face's 12px bottom padding.  
- Artifacts: `tasks.md` T067.  
  No spec, contract or README text names these spacings.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 11:29  


## TWEAK20 Where The Notes' Line Spacing Is Set  
[X] Resolved  
[ ] Run Tests  
Where is the line spacing of the poll-note and the voting-instruction set?


### RECOMMENDATION

This is a question, so the recommendation is the answer and no code changes.  
Both boxes take their line spacing from one M3 token, `--md-sys-typescale-body-medium-line-height`:  

- `src/public/m3-tokens.css` line 342: `20px` on wide cards;  
  line 385, inside `@media (max-width: 640px)`: `25px` on a phone.  
- `src/public/pollCard-m3.css` applies it:  
  - line 429, `.card-face .poll-notes{ … line-height:var(--md-sys-typescale-body-medium-line-height); }`;  
  - line 503, `.card-face .voting-instruction{ … line-height:var(--md-sys-typescale-body-medium-line-height); }`;  
  - lines 451, 459, 521 and 529 size the **read more** cut-out to one line of the same token, so it lines up with the last line.  
- The font size beside it is `--crowdpoll-notes-size` (`m3-tokens.css` line 308, 13px; 16px on a phone, line 383).  
- The token is shared:  
  it also sets the subtitle, the card foot and other body text in about 35 places.  
  To change only these two boxes, add a card token (e.g. `--crowdpoll-notes-line-height` in `m3-tokens.css`) and use it in those six places;  
  that would be a new tweak.  

2026-11-30 11:31  

### ACCEPTED RECOMMENDATION

Answered; nothing changed (Files Unchanged).  

2026-11-30 11:31  


## TWEAK21 Line Spacing Tokens For The Notes Boxes  
[X] Resolved  
[ ] Run Tests  
```
To change only these two boxes, add a card token (e.g. `--crowdpoll-notes-line-height` in `m3-tokens.css`) and use it in those six places;  
```

Yes, implement this tweak, 
except we need 1 specifically for the Poll Grid view:  
--crowdpoll-notes-poll-grid-line-height  = 1  
and one for the maximized poll card view:
--crowdpoll-notes-maximized-line-height  = 1

Initially set both to 1, and I will manual experiment with it to get the spacing that I want.




### RECOMMENDATION

Add the two tokens to `src/public/m3-tokens.css`, both `1`, unitless: a multiple of the box's font size, as a plain `line-height` number is.  

- `--crowdpoll-notes-poll-grid-line-height:1;` and `--crowdpoll-notes-maximized-line-height:1;`, beside `--crowdpoll-notes-size`;  
  there is no phone value, so a phone follows the same multiple of its larger font.  
- `src/public/pollCard-m3.css`: a local `--notes-line` on `.card-face :is(.poll-notes, .voting-instruction)` is the poll grid token times `1em`;  
  under `.maximized-card-viewport` it is the maximized token times `1em`.  
  The two boxes' `line-height` and their four **read more** cut-out heights use `--notes-line` in place of `--md-sys-typescale-body-medium-line-height`, so read more stays on the last line whatever you set.  
- The maximized card hides the notes box and shows its notes in full (`.maximized-notes`), which keeps its own spacing;  
  there the maximized token sets the Voting Instruction box.  

2026-11-30 11:38  

### ACCEPTED RECOMMENDATION

Applied at once (a single recommendation).  

- `src/public/m3-tokens.css`: the two tokens, both `1`.  
- `src/public/pollCard-m3.css`: `--notes-line` and its six uses.  
- Tests (written, not run, since Run Tests is not ticked), in `tests/m3-assets.test.ts`:  
  `sets a poll's notes in Source Serif 4, from the committed font, and keeps read more in the sans` now also checks the two tokens and their use.  
- Artifacts: `voting-instructions.md` §6, `tasks.md` T068.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 11:38  


## TWEAK22 No Console Error For A Guest's /api/me  
[X] Resolved  
[ ] Run Tests  

When the user is not logged in,  
it is expected that the /api/me endpoint will return an error,  
however, it doesn't look good in the console.  
I makes it appear like the webapp has bugs.  

Can this be changed?


![alt text](image-11.png)


### RECOMMENDATION

The red lines are written by the browser itself, for every response with an error status;  
no page script can catch or hide them.  
The only way to remove them is for `GET /api/me` not to answer a guest with `401`.  
The six lines are the page load plus each refresh of the tab, which asks `/api/me` again to notice a login or logout in another window.  

- **Option A** _(recommended)_: `GET /api/me` answers a guest with `200` and the body `null`.  
  - `src/routes/api.ts`: the guest branch of `GET /api/me` only;  
    `PATCH` and `DELETE /api/me` keep `401`, as they act on an account.  
  - The callers already read "no user" as signed out, so `app.js` (`fetchMe`, the refresh) needs no change in behaviour;  
    `acceptTermsCard.js`, `adminCard.js` and `adminList.js` read `null` as `{}` (two lines each).  
  - `postman/openapi.json`: the `200` response is `Profile` or `null`;  
    the `401` response is removed from `GET`.  
  - Tests (written, not run): the 8 server tests that expect a guest's `GET /api/me` to be `401`  
    (`session.test.ts` ×3, `session-cache.test.ts`, `profile.test.ts`, `page-loads.test.ts`, `account-deletion.test.ts` and one more) expect `200` and `null`;  
    a new client test checks that a guest page asks `/api/me` and renders signed out.  
  - Pros: a guest's console is clean, and nothing else changes for a signed-in viewer.  
  - Cons: an API change: a client of `openapi.json` that keys on `401` must check for `null` instead;  
    a session that expired mid-visit also reads as `null`, not `401` (the page already treats both the same).  
- **Option B**: keep `401` (Accept as-is).  
  The status is correct HTTP and costs nothing;  
  in Chrome's DevTools, the console's settings (gear) → **Hide network** hides these lines on your own machine.  
  - Pros: no API change.  
  - Cons: anyone else opening the console still sees red lines.  
- Artifacts (Option A): `ARCHITECTURE.md` (the request path), `tasks.md` (T069).  

2026-11-30 11:44  

### ACCEPTED RECOMMENDATION

Option A, chosen by "a".  

- `src/routes/api.ts`: `GET /api/me` answers a request with no session `200` and `null`;  
  `PATCH` and `DELETE /api/me` keep `401`.  
- `src/public/acceptTermsCard.js`, `adminCard.js` and `adminList.js` read `null` as no user;  
  `app.js` already did (`fetchMe` and the refresh), so it is unchanged.  
- `postman/openapi.json`: `getProfile` allows a request without the cookie, its `200` is `Profile` or `null`, and its `401` is removed.  
- Tests (updated, not run, since Run Tests is not ticked): the 8 expectations of a guest's or an ended session's `401` now expect `200` and `null`, in  
  `tests/session.test.ts` (3, including `GET /api/me answers a guest with 200 and null, so the browser logs no failed request`),  
  `tests/session-cache.test.ts` (2), `tests/profile.test.ts`, `tests/page-loads.test.ts` and `tests/account-deletion.test.ts`.  
  The planned client test was not added: the client tests' stubs already answer a guest either way, and `app.js` did not change.  
- Artifacts: `ARCHITECTURE.md` (What the browser does), `tasks.md` T069.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): updated, not run, so this tweak is unverified by a run.  

2026-11-30 11:53  


## TWEAK23 Voting Instructions Panel On The Maximized Card  
[X] Resolved  
[ ] Run Tests  

One viewports > 640px (desktop and larger), 
On the maximized view of a poll, 
display the Voting Instructions in a panel in the right column.  
It will be the first panel in the right column.  

The title "(?) Voting Instructions" will be displayed as the first line on its own.  
Each sentence ending in a period will be rendered on a new line. 

The image below is a rough mockup intended to show the requriement.  
It is not intended to be pixel perfect.  

![alt text](image-12.png)


### CLARIFICATIONS

1. Should the card itself stop showing its Voting Instruction box while the panel shows it (wide maximized view, both faces), as the mockup's card has none?  
   Recommended: yes;  
   the phone and the grid keep the box in the card.  
2. Should the panel follow the face shown: the front's wording on the results side, and the voting face's wording (for example "Select one or more of the 34 choices below. Then click "Cast these votes".") once the card turns to vote?  
   Recommended: yes.  
3. Should the panel show every sentence in full, with no 2-line clamp and no **read more**?  
   Recommended: yes.  

### RECOMMENDATION

With the three answers as recommended:  

- `src/public/index.html` (the maximized template): a new `<section class="maximized-instruction" aria-label="Voting Instructions" hidden>` first in `.maximized-space-right`, before the notes;  
  on a phone it stays hidden, so the extras tabs are unchanged.  
- `src/public/pollCard.js`: `syncVotingInstruction` also writes the panel when the card is maximized in the wide layout, from the same `votingInstructionSentences` for the face shown, built from DOM nodes:  
  a first line with the (?) icon and the bold **Voting Instructions:**, then one line per sentence;  
  a sentence is split after each period that ends it, never inside a choice label (so "PollWOW.vote" stays whole);  
  choice labels keep their quotes and italics.  
  The card's own box is hidden meanwhile, and the panel is cleared and hidden when the card is minimized.  
- `src/public/pollCard-m3.css`: `.maximized-instruction` in the notes' panel style (`--poll-notes-background`, the notes font and size), each line a block, no clamp.  
- Tests (written, not run): a new `tests/client-maximized-instruction.test.ts`: the panel is first in the right column, has the title line and one line per sentence, follows a flip, leaves the card without its box, and is absent on a phone and in the grid.  
- Artifacts: `spec.md` (new FR), `contracts/ui.md` (new V26), `voting-instructions.md` §6, `quickstart.md`, `README.md`, `tasks.md` (T070).  

2026-11-30 11:57  

### ACCEPTED RECOMMENDATION

Accepted with "1 yes, 2 except remove the word "below" from the sentence, 3 yes".  

- The panel's how sentence drops "below", since the choices are beside it:  
  "Select one of the 34 choices." and, after a vote, "Select a choice to change your vote.";  
  the card's box on the grid and the phone keep "below".  
- `src/public/index.html`: `<section class="maximized-instruction" aria-label="Voting Instructions" hidden>` first in `.maximized-space-right`.  
- `src/public/pollCard.js`:  
  - `votingHowLine` and `votingInstructionSentences` take a `place`;  
    `'panel'` leaves out "below";  
  - new `panelInstructionLines`: one line per sentence, split after a period followed by a space, never inside a choice label;  
  - new `writeInstructionPanel` builds the title (the card's icon, cloned, and **Voting Instructions:**) and the lines from DOM nodes;  
  - `syncVotingInstruction` fills the panel and hides both card boxes while the card is maximized outside the phone layout, and clears the panel otherwise;  
  - a `MutationObserver` on the flip rewrites the panel for the face shown.  
- `src/public/tabs.js`: `restore()` also empties and hides the panel.  
- `src/public/pollCard-m3.css`: `.maximized-instruction` in the notes' panel style, no clamp;  
  its line spacing is `--crowdpoll-notes-maximized-line-height` (TWEAK21), as the maximized card shows no box of its own to use it.  
- `src/public/phone-card-m3.css`: the panel never shows in the phone layout.  
- Tests (written, not run, since Run Tests is not ticked), in `tests/client-maximized.test.ts`, `the Voting Instructions panel of the maximized card`:  
  - `is the right column's first panel: its title on a line of its own, then one sentence a line, without 'below'`;  
  - `follows the face shown: the voting face's wording once the card turns to vote`;  
  - `is emptied and hidden on minimizing, and the card's box returns`;  
  - `never shows in the phone layout, and shows every sentence in full elsewhere`.  
- Artifacts:  
  - `spec.md` FR-028;  
  - `contracts/ui.md` V26;  
  - `quickstart.md` step 11;  
  - `voting-instructions.md` §6;  
  - `README.md`;  
  - `tasks.md` T070.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 12:03  


## TWEAK24 One Bordered Panel Per Item In The Right Column  
[X] Resolved  
[ ] Run Tests  

On the maximized view, in the right column,  
every main piece of content (i.e. Voting Instructions, Poll Notes, Line Graph, Who voted)  
is to be displayed in its own panel with a border

The image below is a rough mockup intended to show the requriement.  
It is not intended to be pixel perfect.  

![alt text](image-13.png)   

The order of the panels will now be in this order:  
1. Voting Instructions
2. Who voted
3. Line Graph
4. Poll Notes



### CLARIFICATIONS

1. Should this apply to the wide layout only (> 640 px)?  
   On a phone the right column is a tab bar (Read More, Polling History, Who Voted) showing one item at a time, so panels and order do not apply there.  
   Recommended: yes, the phone is unchanged.  
2. The notes line on a grid card opens the poll maximized "with the notes showing".  
   With the notes now last, below Who voted and the graph, they will often be off the screen.  
   Should that click scroll the page until the notes panel's top is just under the fixed header?  
   Recommended: yes (today it scrolls only the card's action row up, which no longer brings the notes into view).  
3. Should each item keep its own inner box inside its white panel, as the mockup shows (the notes' grey box, Who voted's tinted box; the graph directly on white)?  
   Recommended: yes.  

### RECOMMENDATION

With the three answers as recommended:  

- `src/public/index.html` (the maximized template): the right column's sections in the new order, after the extras tabs:  
  `.maximized-instruction`, `.maximized-voters`, `.maximized-graph`, `.maximized-notes`;  
  the extras tabs keep their order.  
- `src/public/pollCard-m3.css`: `.maximized-space-right` loses its own background, border and padding, and lays its items out in a column 16px apart;  
  each item that shows is a panel: `--paper-raised` background, a 1px `--md-sys-color-outline-variant` border, `--md-sys-shape-corner-medium` corners, 16px padding;  
  the inner boxes become the panels' contents (their margins dropped).  
  An empty graph (a poll without the line graph) shows no panel (`:empty`).  
- `src/public/tabs.js`: `revealNotes()` in the wide layout scrolls the notes panel's top to just under the fixed header when it is not already in the top half of the screen.  
- `src/public/phone-card-m3.css`: the phone keeps its current look (one item at a time, no panel border).  
- Tests (written, not run): `tests/client-maximized.test.ts`: the right column's order, each panel's border, no panel for an absent graph, and the notes line's scroll;  
  any test pinning the old `.maximized-space-right` look follows.  
- Artifacts: `ARCHITECTURE.md` (The maximized card), `README.md`, `tasks.md` (T071).  

2026-11-30 12:10  

### ACCEPTED RECOMMENDATION

Accepted with "1 yes, 2 yes, 3 yes".  

- `src/public/index.html`: the right column's order is now Voting Instructions, Who voted, the line graph, the notes;  
  the phone's extras tabs keep theirs.  
- `src/public/pollCard-m3.css`:  
  - `.maximized-space-right` is a column of items 16px apart, with no background, border or padding of its own;  
  - outside the phone layout (`@media not all and (max-width:640px)`) each item is a panel: `--paper-raised`, a 1px `--md-sys-color-outline-variant` border, medium corners, 16px padding;  
  - the instructions, Who voted and the notes keep their own box inside, drawn by a `::before` 16px in from the border (the notes' grey; Who voted's `--crowdpoll-color-light-control`);  
  - an empty graph shows no panel (`:empty`).  
- `src/public/phone-card-m3.css`: the phone's column keeps no gap, so it looks as before.  
- `src/public/tabs.js`: `revealNotes()` outside the phone layout scrolls the notes panel to 16px under the fixed header when it is not in the top half of the screen;  
  the phone keeps its scroll to the card's action row.  
- Tests (written or updated, not run, since Run Tests is not ticked):  
  - `tests/m3-assets.test.ts`: `stacks the right column beside a maximized card as bordered panels, one per item, outside the phone layout` (replaces the single-box test);  
  - `tests/client-poll-notes.test.ts`: the new order, and `brings the notes, now the last panel, up to just under the header when opened from the notes line`;  
  - `tests/client-who-voted.test.ts`: the template's new order;  
  - `tests/client-maximized.test.ts`: the scaffold test leaves the instructions panel out of its empty sections (it shows text since TWEAK23).  
- Artifacts: `ARCHITECTURE.md` (The maximized card), `README.md` (Notes, Who voted), `tasks.md` T071.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 12:13  


## TWEAK25 No Read More When The Instructions Fit  
[X] Resolved  
[ ] Run Tests  

![alt text](image-14.png)


### RECOMMENDATION

The screenshot's "Log in to vote. Anybody may vote in this poll." fits in its two lines, yet **read more...** shows.  
Since TWEAK21 set the line spacing to `1` (the font size), the serif's tall glyphs and the (?) icon reach a few pixels past the last line;  
the check `scrollHeight > clientHeight` counts those pixels as hidden text.  

- `src/public/pollCard.js`: a new `clampHidesText(text)` treats the text as cut only when it overflows by at least half a line;  
  the Voting Instruction (`decideInstructionMore`) and the notes (`decideNotesMore`) both use it, as both have the same spacing.  
- `src/public/phone-card-m3.css`: the phone's **read more...** and **read less** buttons (the instruction's and the notes') are 4px shorter: `calc(var(--md-sys-typescale-body-medium-line-height) - 4px)`, 21px;  
  the wide layout's 24px is unchanged, as both screenshots are of a phone.  
- Tests (written, not run): `tests/client-voting-instruction.test.ts`.  
- Artifacts: `voting-instructions.md` §6, `tasks.md` (T072).  

2026-11-30 12:15  

### ACCEPTED RECOMMENDATION

Applied at once (a single recommendation).  

- `src/public/pollCard.js`: `clampHidesText`, used by `decideInstructionMore` and `decideNotesMore`.  
- `src/public/phone-card-m3.css`: both phone buttons' `min-height` is a line less 4px.  
- Tests (written, not run, since Run Tests is not ticked), in `tests/client-voting-instruction.test.ts`:  
  - `offers no read more when only glyphs reach past the last line, less than half a line`;  
  - `makes read more and read less 4px shorter than a line on a phone`.  
- Artifacts: `voting-instructions.md` §6, `tasks.md` T072.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 12:15  


## TWEAK26 Even Space Above And Below The Notes Boxes  
[X] Resolved  
[ ] Run Tests  

![alt text](image-15.png)


### RECOMMENDATION

Both boxes on a grid card have `padding:4px 0 6px 14px` (`.card-face .poll-notes` and `.card-face .voting-instruction` in `src/public/pollCard-m3.css`): 2px more below the text than above.  

- Make both `padding:5px 0 5px 14px`: the same 10px in all, so the height is unchanged, split evenly.  
- The phone already has 6px above and below (`phone-card-m3.css`), so it is unchanged.  
- **read more...** keeps its place (`bottom:2px`).  
- Tests (written, not run): `tests/client-poll-notes.test.ts`.  
- Artifacts: `tasks.md` (T073).  

2026-11-30 12:18  

### ACCEPTED RECOMMENDATION

Applied at once (a single recommendation).  

- `src/public/pollCard-m3.css`: both boxes `padding:5px 0 5px 14px`.  
- Tests (updated, not run, since Run Tests is not ticked): `tests/client-poll-notes.test.ts` expects the new padding on both boxes.  
- Artifacts: `tasks.md` T073.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): updated, not run, so this tweak is unverified by a run.  

2026-11-30 12:18  


## TWEAK27 Shorter Read More On Wide Cards  
[X] Resolved  
[ ] Run Tests  

On the Poll Grid,  
on non-phone viewports,   
Reduce the height of the "Read more" and "read less" buttons 
to be 4px shorter. 


### RECOMMENDATION

Outside the phone layout, **read more...** and **read less** are `min-height:24px` (`.card-face .poll-notes-more` and `.card-face .voting-instruction-more` in `src/public/pollCard-m3.css`);  
their text takes less than that, so the minimum is the height.  

- Make both `min-height:20px`.  
- The phone keeps its own height from TWEAK25 (`phone-card-m3.css`).  
- Tests (written, not run): `tests/client-voting-instruction.test.ts`.  
- Artifacts: `voting-instructions.md` §6, `tasks.md` (T074).  

2026-11-30 12:23  

### ACCEPTED RECOMMENDATION

Applied at once (a single recommendation).  

- `src/public/pollCard-m3.css`: both buttons `min-height:20px`.  
- Tests (written, not run, since Run Tests is not ticked), in `tests/client-voting-instruction.test.ts`: `makes read more and read less 20px tall on a wide card, 4px less than before`.  
- Artifacts: `voting-instructions.md` §6, `tasks.md` T074.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 12:23  


## TWEAK28 Right Column Order After TWEAK24  
[-] Resolved (accepted as-is)  
[ ] Run Tests  

After TWEAK24, 
Is the order of the panels expected to be as seen in this screenshot?  

![alt text](image-16.png)


### RECOMMENDATION

No, that is not the expected order.  
After TWEAK23 and TWEAK24 the right column should read: Voting Instructions, Who voted, the line graph, the notes;  
and the card should have no Voting Instructions box of its own.  

The screenshot has the new panel borders (`pollCard-m3.css`) but the old order and no instructions panel (`index.html`):  
the CSS and scripts are read from disk on every request1, but the server keeps each HTML page in memory from its first request (`render()` in `src/routes/assets.ts`).  
`npm run dev` (`tsx watch`) restarts only when a TypeScript file changes, and the last one changed was `src/routes/api.ts` in TWEAK22, before `index.html` changed in TWEAK23 and TWEAK24.  
With no `.maximized-instruction` section in that old page, the card also keeps its own box.  
Restarting the dev server shows the expected order.  

- **Option A** _(recommended)_: change nothing (Accept as-is) and restart the dev server.  
  - Pros: no code change; production builds a fresh page per deploy anyway.  
  - Cons: the next HTML-only change needs a restart too.  
- **Option B**: in development only (no `asset-manifest.json`, i.e. no build), re-read a page when its file's modification time changes.  
  - `src/routes/assets.ts`: `render()` keeps the file's `mtimeMs` with the cached page and re-renders when it differs;  
    with a manifest (production) it caches as today.  
  - Pros: HTML edits show on the next reload, like CSS and scripts.  
  - Cons: one `stat` per page request in development;  
    a server change outside this feature.  
  - Tests (written, not run): `tests/assets.test.ts` (or the page-serving suite): an edited page is served fresh without a manifest, and cached with one.  
  - Artifacts: `ARCHITECTURE.md`, `tasks.md` (T075).  

2026-11-30 12:25  

### ACCEPTED RECOMMENDATION

Option A, chosen by "a": accepted as-is;  
no file changed (Files Unchanged).  
Restart the dev server (`npm run dev`) to serve the current `index.html`;  
the right column then reads Voting Instructions, Who voted, the line graph, the notes, and the card shows no box of its own.  

2026-11-30 12:27  


## TWEAK29 Panel Sentences Break In The Wrong Places  
[X] Resolved  
[ ] Run Tests  

![alt text](image-17.png)


### RECOMMENDATION

A bug from TWEAK23.  
`panelInstructionLines` in `src/public/pollCard.js` was meant to split after a period followed by a space, `/(?<=\.)\s+/`;  
its backslashes were lost when it was written, leaving `/(?<=.)s+/`, which splits before every "s" and drops it.  
So "… your vote. Select a choice …" never broke (no "s" after the period), and "this poll" became "thi" / " poll.".  

- Restore the pattern to `/(?<=\.)\s+/`.  
- Tests (written, not run): `tests/client-maximized.test.ts`: every panel line ends with a period, so no line is cut inside a sentence.  
  The TWEAK23 tests would have caught this had they run.  
- Artifacts: `tasks.md` (T075).  

2026-11-30 12:34  

### ACCEPTED RECOMMENDATION

Applied at once (a single recommendation).  

- `src/public/pollCard.js`: `panelInstructionLines` splits on `/(?<=\.)\s+/` again.  
- Tests (written, not run, since Run Tests is not ticked): `tests/client-maximized.test.ts`, `is the right column's first panel: …` now also expects each line to end with a period.  
- Artifacts: `tasks.md` T075.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 12:34  


## TWEAK30 Panels Use The Full Width Under The Card  
[X] Resolved  
[ ] Run Tests  

The purpose of this requirement is to maximize the use of the available space on the Maximize Poll view.  

Currenlty, the lefft column is dedicated to the Poll Card,  
and the right column contains the main content panels such as Voting Instructions, Poll Notes, Line Graph, and Who voted.  

The new requirement is for a panel to switch to use the full width (the left column and the right column) when the left column beside it is empty.  
As shown in this rough mockeup:  
![alt text](image-19.png)  

And to push the panel down below the Poll Card so that the panel switches to full width,  
when there is 25% or less of the Poll Card to the left of it.  
As shown in this rough mockup.  
![alt text](image-20.png)   

The 2nd rule above would actually cover both cases,  
since th first rule (left column empty) is a special case of the second rule (25% or less of the Poll Card to the left). 

Note: the mockup images are just examples of panel placement.  
To make a panel use up both columns I simply streched it horizontally.


### RECOMMENDATION

One rule, as the requirement says, covering both cases:  
outside the phone layout, a panel with 25% or less of its height beside the card moves under the card, across both columns, and every panel after it follows, in order.  
An empty left column is the case of 0% beside.  

- `src/public/index.html`: a `<div class="maximized-space-below">` after `.maximized-space-right` in the maximized template.  
- `src/public/tabs.css`: it takes the full row (`flex:1 1 100%`) under the card and the right column, and is hidden while empty;  
  the column rule then stops at the card, as in the mockups.  
- `src/public/tabs.js`: `arrangePanels()` puts every panel back in the right column, measures there (card bottom, each panel's top and height), finds the first panel with a quarter or less beside the card, and moves it and the rest under the card.  
  - Measuring every time in the right column makes the result depend only on the heights there, so it cannot flip back and forth.  
  - It runs on maximizing and, through a `ResizeObserver` on the view, the card and each panel (at most once a frame), whenever the card turns, shows all choices, or a panel fills or changes.  
  - Focus inside a moved panel is kept.  
  - A right column already wrapped under the card moves nothing;  
    minimizing puts every panel back.  
- `src/public/pollCard-m3.css`: the panel rules of TWEAK24 apply in both places (`:is(.maximized-space-right, .maximized-space-below) > …`), and the space under the card has the column's type and 16px gaps.  
- `src/public/pollCard.js`: the Voting Instructions panel is found in either place.  
- The phone layout is unchanged (one column, one item at a time).  
- Tests (written, not run): `tests/client-maximized.test.ts` and `tests/m3-assets.test.ts`.  
- Artifacts: `spec.md` FR-029, `contracts/ui.md` V27, `quickstart.md` step 12, `ARCHITECTURE.md`, `README.md`, `tasks.md` (T076).  

2026-11-30 12:51  

### ACCEPTED RECOMMENDATION

Applied at once (a single recommendation).  

- `src/public/index.html`, `src/public/tabs.css`, `src/public/tabs.js`, `src/public/pollCard-m3.css`, `src/public/pollCard.js` as above.  
- Tests (written, not run, since Run Tests is not ticked):  
  - `tests/client-maximized.test.ts`, `panels that move under the maximized card`:  
    `moves a panel with a quarter or less of it beside the card, and every panel after it, under the card in order`;  
    `moves the graph and the notes when only 25% of the graph is beside the card`;  
    `puts every panel back in the right column on minimizing`;  
    `styles the space under the card as the right column, full width, and hides it while empty`;  
  - `tests/m3-assets.test.ts`: the panel test follows the shared selectors.  
- Artifacts: `spec.md` FR-029, `contracts/ui.md` V27, `quickstart.md` step 12, `ARCHITECTURE.md`, `README.md`, `tasks.md` T076.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  
- `index.html` changed: restart the dev server to see it (TWEAK28).  

2026-11-30 12:51  


## TWEAK31 Measure The Card Beside A Panel, Not The Panel  
[X] Resolved  
[ ] Run Tests  

I worded the previous TWEAK incorrectly.  
Rather than:  
```
a panel with 25% or less of its height beside the card moves under the card 
```

It should be:
```
a panel with 25% or less of the bottom of the Poll Card to the left of it moves under the card
```

So in the screenshot below,  
the Poll Notes would move under the card.  

![alt text](image-21.png)  

Does that make sense?



### RECOMMENDATION

Yes, it makes sense: the share is of the card, not of the panel.  
A panel moves under the card when the card beside it is 25% or less of the card's height, that is, when the panel starts in the card's bottom quarter or below the card.  
In the screenshot, about 115px of the 720px card (16%) is beside the notes, so they move;  
about 80% of the card is beside the graph, so it stays.  

- `src/public/tabs.js`, `arrangePanels()`: the part beside is `card bottom − panel top`, kept within 0 and the card's height, and compared with a quarter of the card's height (was: of the panel's height).  
  Everything else from TWEAK30 stays: the panels after a moved one follow it, and each pass measures in the right column.  
- Tests (written, not run): `tests/client-maximized.test.ts`.  
- Artifacts: `spec.md` FR-029, `contracts/ui.md` V27, `quickstart.md` step 12, `ARCHITECTURE.md`, `README.md`, `tasks.md` (T077).  

2026-11-30 13:00  

### ACCEPTED RECOMMENDATION

Applied at once (a single recommendation).  

- `src/public/tabs.js`: `arrangePanels()` measures the card's part beside each panel against a quarter of the card's height.  
- Tests (written or updated, not run, since Run Tests is not ticked), in `tests/client-maximized.test.ts`:  
  - `moves a panel with a quarter or less of the card beside it, and every panel after it, under the card in order`;  
  - `moves the graph and the notes when the graph starts in the card's bottom quarter`;  
  - `keeps a tall panel beside the card while more than a quarter of the card is beside it, however little of the panel is` (new).  
- Artifacts: `spec.md` FR-029, `contracts/ui.md` V27, `quickstart.md` step 12, `ARCHITECTURE.md`, `README.md`, `tasks.md` T077.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 13:00  


## TWEAK32 One Maximized Wording For Both Faces  
[X] Resolved  
[ ] Run Tests  

This requirement changes the 
Voting Instructions on the Maximized Poll view.  

Currently, the Voting face has this if the user has voted:  
```
Voting Instructions:
Select one or more of the 20 choices.
Then click "Cast these votes".
This is a multiple-choice poll.
You may change your vote any number of times until voting closes.
Anyone with the link may vote in this poll.
```

And the front face has this:  
```
Voting Instructions:
You have voted for "PollWOW.vote", "NorthPOLL.vote" and "POLLinate.vote".
Select a choice to change your vote.
Anyone with the link may vote in this poll.
```  

Both should read as follows:  
```
Voting Instructions:
You have voted for "PollWOW.vote", "NorthPOLL.vote" and "POLLinate.vote".
Select one of more of the <n> choices to change your vote.
Then click "Cast this vote".  
Or 
"Remove this vote" if you are removing your vote.  
This is a multiple-choice poll.
You may change your vote any number of times until voting closes.
Anyone with the link may vote in this poll.

```


Or if the user has not voted,  
the voting face has this:  
```
Voting Instructions:
Select one or more of the 20 choices.
Then click "Cast these votes".
This is a multiple-choice poll.
You may change your vote any number of times until voting closes.
Anyone with the link may vote in this poll.
```  

and the front face has this:  
```
Voting Instructions:
Select one of the 20 choices.
Then click "Cast this vote".
This is a multiple-choice poll.
You may change your vote any number of times until voting closes.
Anyone with the link may vote in this poll.
```

Both should read as follows:  
```
Voting Instructions:
Select one of more of the <n> choices.
Then click "Cast this vote".  
This is a multiple-choice poll.
You may change your vote any number of times until voting closes.
Anyone with the link may vote in this poll.
```

In the examples above, when a slash "/" is between tow options,  
one will be used depending on the context.  
The two options will not appear together in the final string.  

In the new strings, "these votes" has been changed to "this vote".
That was intended, since before voting it isn't possible to know whether the user will select one or multiple choices. "this vote" refers to a vote regardless of the number of choices selected.  
The button shouyld still switched between "Cast this vote" and "Cast these votes",  
and "Remove this vote" and "Remove these votes"  
depending on the context.



### CLARIFICATIONS

1. Where does the new wording apply: only the maximized view (the right-column panel on a wide screen, and the card's own box while maximized on a phone), with the grid cards keeping today's wording (with "below")?  
   Recommended: yes, the maximized view only, as the requirement says.  
2. "Select one of more" reads as a typo for "Select one or more".  
   And on a single-choice poll, should the same shape apply with "Select one of the <n> choices", and without the two multiple-choice lines?  
   - Not voted: "Select one of the <n> choices. Then click "Cast this vote"." then the who line.  
   - Voted: "You have voted for "X". Select one of the <n> choices to change your vote. Then click "Cast this vote". Or "Remove this vote" if you are removing your vote." then the who line.  
   Recommended: yes to both.  
3. The button reads **Remove vote** today when every choice of a recorded vote is cleared.  
   Should it read **Remove this vote** when the recorded vote has one choice and **Remove these votes** when it has two or more, everywhere (grid, phone and maximized)?  
   The instruction itself always says "Remove this vote", as it always says "Cast this vote".  
   Recommended: yes.  
4. The text has no "/" between two options, so the note about slashes is read as not applying;  
   the instruction's own wording is fixed ("Cast this vote", "Remove this vote"), and only the buttons switch.  
   Recommended: yes.  

Unchanged: a poll that does not allow a vote to be changed keeps its wording ("You have already voted for … This poll does not allow a vote to be changed."), a guest still reads "Log in to vote.", "press" replaces "click" on a touch screen, and a closed poll still says only "Voting has closed.".  

### RECOMMENDATION

With the four answers as recommended:  

- `src/public/pollCard.js`, `votingHowLine(poll, viewer, face, place)`: in the maximized view (`place` `'panel'`, and a new `'maximized'` for the phone's maximized card box) both faces give one wording:  
  - not voted: `Select one or more of the <n> choices. Then click "Cast this vote". This is a multiple-choice poll. You may change your vote any number of times until voting closes.` (single-choice: `Select one of the <n> choices. Then click "Cast this vote".`);  
  - voted: `You have voted for "A", "B" and "C". Select one or more of the <n> choices to change your vote. Then click "Cast this vote". Or "Remove this vote" if you are removing your vote. This is a multiple-choice poll. You may change your vote any number of times until voting closes.` (single-choice without "or more" and without the last two sentences);  
  - the who sentence follows, as today;  
  - in the panel each sentence takes its own line, so "Or "Remove this vote" if you are removing your vote." is one line.  
- `updateSubmitState()`: **Remove this vote** / **Remove these votes** by the number of recorded choices;  
  `BALLOT_WIDTH_LABELS` takes the longer label so the button keeps its font size.  
- Tests (written, not run): `tests/client-voting-instruction.test.ts`, `tests/client-maximized.test.ts`, `tests/client-remove-vote.test.ts`.  
- Artifacts: `voting-instructions.md` §5, `spec.md`, `contracts/ui.md`, `README.md`, `tasks.md` (T078).  

2026-11-30 13:19  

### ACCEPTED RECOMMENDATION

Accepted with "1 yes, 2 yes, 3 yes, 4 yes".  

- `src/public/pollCard.js`:  
  - `votingHowLine` with `place` `'panel'` or `'maximized'` gives both faces one how sentence:  
    before a vote `Select one [or more] of the <n> choices. Then click "Cast this vote".`;  
    after a vote `You have voted for … Select one [or more] of the <n> choices to change your vote. Then click "Cast this vote". Or "Remove this vote" if you are removing your vote.`, the last sentence only on a Dynamic-Vote poll;  
    a multiple-choice poll adds "This is a multiple-choice poll." and its change sentence;  
  - `syncVotingInstruction` passes `'maximized'` for the card's own boxes while maximized (the phone), `'panel'` for the panel;  
  - `updateSubmitState`: **Remove this vote** for a one-choice recorded vote, **Remove these votes** for more;  
    `BALLOT_WIDTH_LABELS.removal` is "Remove these votes", so the button keeps its font size.  
- Unchanged: the grid's wording, the final-vote, guest, blocked and closed sentences, "press" on touch screens, and the discard dialog's **Remove vote** action.  
- Tests (written or updated, not run, since Run Tests is not ticked):  
  - `tests/client-voting-instruction.test.ts`: `words both faces alike while maximized: after a vote, how to change it or remove it`;  
    `words a single-choice poll alike on both faces while maximized, before and after a vote`;  
  - `tests/client-maximized.test.ts`: `reads the same on both faces, before a vote: one or more choices, then Cast this vote` (replaces the face-following wording test);  
  - the removal label in `tests/client-remove-vote.test.ts`, `client-discard-choices.test.ts`, `client-home.test.ts` and `poll-card-assets.test.ts`.  
- Artifacts: `spec.md` (glossary, FR-030), `research.md`, `contracts/ui.md` V28, `voting-instructions.md` §5, `README.md`, `tasks.md` T078.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 13:24  


## TWEAK33 Every Choice On The Maximized Front  
[X] Resolved  
[ ] Run Tests  

This requirement applies to the Maximized Poll View on non-phone devices.  
On the front face, render all the choices, just as the voting face does.  
There will no longer be "Show all...", "Show fewer...", or "More choices..." bars on the front face of the Maximized Poll View.  



### RECOMMENDATION

`rankedView()` in `src/public/pollCard.js` picks the maximized front's bars: the leaders (`MAXIMIZED_LIMITS`) with a **Show all** / **Show fewer choices** row, or, opened from **More choices**, the voted ones.  

- Outside the phone layout, the maximized front lists every choice with no last row, in the poll's display order, as the voting face does;  
  it uses the same bar layout as the voting face (`maximizedBarLayout`), so 50 choices draw at 25 px on both sides.  
- The phone's maximized view keeps its rows;  
  the grid cards keep **More choices**.  
- With every choice shown, a bar click on the wide maximized front always selects its choice (TWEAK16).  
- Tests (written, not run): `tests/client-wide-card.test.ts` (the wide maximized block rewritten), `tests/client-maximized.test.ts`, `tests/client-entered-order.test.ts`.  
- Artifacts: `spec.md` FR-031, `contracts/ui.md` V29, `README.md` (Maximize), `ARCHITECTURE.md`, `tasks.md` (T079).  

2026-11-30 13:27  

### ACCEPTED RECOMMENDATION

Applied at once (a single recommendation).  

- `src/public/pollCard.js`: `rankedView()` returns every choice and no last row when maximized outside the phone layout.  
- Tests (written or updated, not run, since Run Tests is not ticked):  
  - `tests/client-wide-card.test.ts`, `the maximized view at wide widths`: the Show all and Show fewer tests replaced by  
    `lists every choice on its front, as on its voting side, with no Show all, Show fewer or More choices row`,  
    `lists the choices at 0% too, and a multiple-choice poll's`,  
    `lists every choice when opened from the card's More choices row`,  
    `keeps every bar when the shares change`,  
    `returns to what fits when minimized, and lists every choice again when maximized`;  
  - `tests/client-maximized.test.ts`: `shows all 50 choices on both sides of the maximized card at 25 px, with no show-all row`;  
  - `tests/client-entered-order.test.ts`: the wide case of the maximized ranking test expects every choice by position and no last row;  
    the phone case is unchanged.  
- Artifacts: `spec.md` FR-031, `contracts/ui.md` V29, `README.md`, `ARCHITECTURE.md`, `tasks.md` T079.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 13:27  


## TWEAK34 Where The Two Faces' Maximized Wording Still Differs  
[X] Resolved  
[ ] Run Tests  

For the Maximized Poll View, 
Please find cases when the 
Voting Instructions for the 
front face differ from the
Voting Instructions for the 
Voting face. 



### RECOMMENDATION

There is one such case.  
The paragraph is the how sentence (`votingHowLine`), then the dates (`votingDatesLine`) and who may vote (`votingWhoLine`);  
the dates and the who sentence never depend on the face, and since TWEAK32 the maximized how sentence does not either, except in the rows checked before it:  

| Case | Front | Voting face |
|---|---|---|
| Closed poll | Voting has closed. | the same |
| Guest | Log in to vote. | the same |
| Viewer not allowed to vote | (no how sentence) | the same |
| **Final-Vote poll, already voted** | You have already voted for "A". This poll does not allow a vote to be changed. | You have already voted for "A". This poll does not allow a vote to be changed. **There are <n> choices.** |
| Every other case (voted or not, single or multiple choice) | TWEAK32's wording | the same |

- **Option A** _(recommended)_: drop "There are <n> choices." in the maximized view, so both faces read alike there too;  
  since TWEAK33 both faces list every choice, so the count adds nothing.  
  The grid keeps it on the voting face.  
  - `src/public/pollCard.js`, `votingHowLine`: the final-vote row adds the count only on the grid's voting face (`!front && !place`).  
  - Tests (written, not run): `tests/client-voting-instruction.test.ts`.  
  - Artifacts: `voting-instructions.md` §5, `contracts/ui.md` V28, `tasks.md` (T080).  
- **Option B**: keep the difference (Accept as-is).  

2026-11-30 13:28  

### ACCEPTED RECOMMENDATION

Accepted with "a": Option A.  

- `src/public/pollCard.js`, `votingHowLine`: a final vote already cast adds "There are <n> choices." only on the grid's voting face;  
  in the maximized view (`'panel'` or `'maximized'`) both faces read "You have already voted for … This poll does not allow a vote to be changed.".  
- Tests (written, not run, since Run Tests is not ticked):  
  - `tests/client-voting-instruction.test.ts`: `leaves out the choice count of a final vote already cast while maximized, so both faces read alike`.  
- Artifacts: `voting-instructions.md` §5 (row 4), `contracts/ui.md` V28, `tasks.md` T080.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 13:46  


## TWEAK35 Click A Bar First When Choices Are Left Out  
[X] Resolved  
[ ] Run Tests  

On the Poll Grid, 
when all the bars don't fit and there is a "more choices" bar,  
when the "Voting Instructions" 
are this:  
```
Voting Instructions: Select one of the <n> choices below. Then click "Cast this vote". This is a multiple-choice poll. You may change your vote any number of times until voting closes. Anyone with the link may vote in this poll.
```   

Change it to this:  
```
Voting Instructions: <verb> one of the bars below. Then select one or more of the <n> choices. Followed by "Cast this vote". This is a multiple-choice poll. You may change your vote any number of times until voting closes. Anyone with the link may vote in this poll.
```


Or for a single choice poll:  
```
Voting Instructions: Select one of the 20 choices below. Then click "Cast this vote". Anyone with the link may vote in this poll.
```

Changes to: 
```
Voting Instructions: <verb> one of the bars below. Then select one of the <n> choices. Followed by "Cast this vote". You may change your vote any number of times until voting closes. Anyone with the link may vote in this poll.
``` 

In the new instructions above, the "Anyone with the link..." sentences can be any of the poll visibility options.



### RECOMMENDATION

On a grid card (not maximized) whose front draws a **More choices** row, the front's how sentence before a vote becomes the requirement's wording;  
`<verb>` is "Click", or "Press" on a touch screen.  

- `src/public/pollCard.js`:  
  - `syncVotingInstruction` passes `place` `'hidden'` for the front when `resultsHideChoices()` finds the row (the bars are drawn first, so the row is known);  
  - `votingHowLine`, for `'hidden'` on the front before a vote: `<Verb> one of the bars below. Then select one [or more] of the <n> choices. Followed by "Cast this vote".`, then "This is a multiple-choice poll." on a multiple-choice poll, then the change sentence.  
- Read from the requirement and the code, where the requirement is silent:  
  - the change sentence follows the poll's setting, on a single-choice poll too: "You may change your vote any number of times until voting closes.", or "After voting you may not change your vote." on a Final-Vote poll;  
  - the phone grid's cards, which also draw **More choices**, get the same wording;  
  - after a vote, and on the voting face, the wording is unchanged;  
  - when every bar fits there is no row, and the wording is unchanged.  
- Tests (written, not run): `tests/client-wide-card.test.ts`.  
- Artifacts: `voting-instructions.md` §5 (row 4b), `spec.md` FR-032, `contracts/ui.md` V30, `README.md`, `tasks.md` (T081).  

2026-11-30 13:52  

### ACCEPTED RECOMMENDATION

Applied at once (a single recommendation).  

- `src/public/pollCard.js`: `votingHowLine` gains the `'hidden'` wording;  
  `syncVotingInstruction` passes `'hidden'` for the grid front while a **More choices** row shows.  
- Tests (written, not run, since Run Tests is not ticked), in `tests/client-wide-card.test.ts`, `the voting instruction on a grid card with a More choices row`:  
  - `says to click a bar, then to select one or more of the choices, on a multiple-choice poll`;  
  - `says to click a bar, then to select one of the choices, on a single-choice poll, with its change sentence`;  
  - `keeps the usual wording when every bar fits, and after a vote`.  
- Artifacts: `voting-instructions.md` §5 row 4b, `spec.md` FR-032, `contracts/ui.md` V30, `README.md`, `tasks.md` T081.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 13:52  


## TWEAK36 Tighter Read More Letter Spacing  
[X] Resolved  
[ ] Run Tests  

Reduce the letter-spacing for 
poll-notes-more
and
voting-intruction-more
to .75 of what it is now.


### RECOMMENDATION

Both buttons take `letter-spacing:var(--md-sys-typescale-label-medium-tracking)` (0.5px) in `src/public/pollCard-m3.css`, and the phone sheet does not override it.  

- Set both to `calc(var(--md-sys-typescale-label-medium-tracking) * 0.75)` (0.375px), still from the token, in every layout.  
- Test (written, not run): `tests/m3-assets.test.ts`.  
- Artifacts: `contracts/ui.md` V31, `tasks.md` (T082).  

2026-11-30 14:01  

### ACCEPTED RECOMMENDATION

Applied at once (a single recommendation).  

- `src/public/pollCard-m3.css`: `.poll-notes-more` and `.voting-instruction-more` take `letter-spacing:calc(var(--md-sys-typescale-label-medium-tracking) * 0.75)`.  
- Tests (written, not run, since Run Tests is not ticked):  
  - `tests/m3-assets.test.ts`: `is three quarters of the label-medium tracking on the notes and the voting instruction`.  
- Artifacts: `contracts/ui.md` V31, `tasks.md` T082.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 14:01  


## TWEAK37 Shorter Header Search Field  
[X] Resolved  
[ ] Run Tests  

On non-phone views,  
reduce the height of the Search field in the header,  
by 4 px.


### RECOMMENDATION

The header's Search field is 40px tall (`header-tab-bar-m3.css`, section 6), and so are its magnifier and clear buttons inside it.  

- In `src/public/header-single-row-m3.css`, the sheet that holds only the layout outside the phone layout, make the field 36px tall and its two buttons 36px square, so they do not stick out of it;  
  the 24px glyphs are unchanged.  
- The icon-only search (`data-header-fit~="search-icon"`, a narrow header) keeps its own size, since its rule outranks the new one;  
  the phone's Search tab field is unchanged.  
- Test (written, not run): `tests/single-row-header-sheet.test.ts`.  
- Artifacts: `contracts/ui.md` V32, `tasks.md` (T083).  

2026-11-30 14:11  

### ACCEPTED RECOMMENDATION

Applied at once (a single recommendation).  

- `src/public/header-single-row-m3.css`: `.site-header > .header-search` (and `:focus-within`) `height:36px`;  
  its `.search-icon-btn` and `.header-search-clear` 36px square.  
- Tests (written, not run, since Run Tests is not ticked):  
  - `tests/single-row-header-sheet.test.ts`: `makes the header's Search field 36px tall, 4px under the 40px bar, its two buttons too, and leaves the icon-only search as it was`.  
- Artifacts: `contracts/ui.md` V32, `tasks.md` T083.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 14:11  


## TWEAK38 Click A Bar To Change Your Vote  
[X] Resolved  
[ ] Run Tests  

On the Poll grid,  
when the Voting Instructions are:  
```
Voting Instructions: You have voted for "test" and "PollWOW.vote". Select a choice below to change your vote. Anyone with the link may vote in this poll.
```

change it to:  
```
Voting Instructions: You have voted for "test" and "PollWOW.vote". <verb> one of the bars below to change your vote. Followed by "Cast this vote". You may change your vote any number of times until voting closes. Anyone with the link may vote in this poll.
```

The "Anyone with the link" sentence indicates the poll's visibility and can be replaced with other visibility options as needed.  




### RECOMMENDATION

On a grid card (not maximized), after a vote that may change, the front's how sentence (`votingHowLine`) becomes the requirement's wording:  
`You have voted for <voted>. <Verb> one of the bars below to change your vote. Followed by "Cast this vote". You may change your vote any number of times until voting closes.`  

- `<Verb>` is "Click", or "Press" on a touch screen;  
  this replaces T061's "Select a choice below", which used no verb.  
- It applies with or without a **More choices** row, on single- and multiple-choice polls alike (the requirement's example is a multiple-choice vote with no multiple-choice sentence), and in the phone grid.  
- Unchanged: a vote that may not change, the voting face, and the maximized view (TWEAK32).  
- Tests (written, not run): `tests/client-voting-instruction.test.ts`, `tests/client-wide-card.test.ts`.  
- Artifacts: `voting-instructions.md` §5 row 4a, `data-model.md`, `spec.md` FR-013, `contracts/ui.md` V33, `tasks.md` (T084).  

2026-11-30 14:18  

### ACCEPTED RECOMMENDATION

Applied at once (a single recommendation).  

- `src/public/pollCard.js`: `votingHowLine`, voted on the front, gives the new wording, with the device's verb.  
- Tests (updated, not run, since Run Tests is not ticked):  
  - `tests/client-voting-instruction.test.ts`: `a changeable vote already cast` and `names every voted choice in the poll's order` (with click and with press), and the front-face and maximized-then-minimized checks;  
  - `tests/client-wide-card.test.ts`: `keeps the usual wording when every bar fits, and after a vote`.  
- Artifacts: `voting-instructions.md` §5 row 4a, `data-model.md`, `spec.md` FR-013, `contracts/ui.md` V33, `tasks.md` T084.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 14:18  


## TWEAK39 Menu Icon Beside The Avatar At Every Width  
[X] Resolved  
[ ] Run Tests  

The chevron to the right of the Avatar icon,  
will change to the hamburger menu on non-phone views,  
just as it appears on phone views.


### RECOMMENDATION

The avatar button already holds both icons (`app.js`): the chevron and the three-line menu icon;  
`header-tab-bar-m3.css` hides the menu icon, and `phone-m3.css` swaps them on phones (20px).  

- In `src/public/header-tab-bar-m3.css`, hide the chevron and show the menu icon at every width, 24px in `--header-text`, the size and colour a guest's menu icon already has there;  
  the phone sheet still sets it to 20px.  
- No markup or script change;  
  the chevron stays in the button, hidden, so its tan colour rule and the button's structure are unchanged.  
- Test (written, not run): `tests/m3-assets.test.ts`.  
- Artifacts: `contracts/ui.md` V34, `tasks.md` (T085).  

2026-11-30 14:21  

### ACCEPTED RECOMMENDATION

Applied at once (a single recommendation).  

- `src/public/header-tab-bar-m3.css`: `.header-user .avatar-btn-chevron{ display:none; }`;  
  `.header-user .avatar-btn-menu-icon{ display:block; width:24px; height:24px; color:var(--header-text); }`.  
- Tests (updated, not run, since Run Tests is not ticked):  
  - `tests/m3-assets.test.ts`: `shows a three-line menu icon in place of the avatar button's chevron at every width, 24px outside the phone layout` (was "on phones only").  
- Artifacts: `contracts/ui.md` V34, `tasks.md` T085.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 14:21  


## TWEAK40 Then Change Your Vote And Cast It  
[X] Resolved  
[ ] Run Tests  

I need to make a change to TWEAK30

The Voting Instructions should be:  
```
Voting Instructions: You have voted for "test" and "PollWOW.vote". <verb> one of the bars below. Then change your vote and <verb> "Cast this vote". You may change your vote any number of times until voting closes. Anyone with the link may vote in this poll.
```


### RECOMMENDATION

The sentence named is TWEAK38's (a grid card's front after a vote that may change), not TWEAK30's (the maximized view's panel arrangement), so TWEAK38's wording is the one changed.  

- `src/public/pollCard.js`, `votingHowLine`: `You have voted for <voted>. <Verb> one of the bars below. Then change your vote and <verb> "Cast this vote". You may change your vote any number of times until voting closes.`;  
  `<Verb>` is "Click" or "Press", `<verb>` "click" or "press".  
- Everything else of TWEAK38 is kept (where it applies, and what is unchanged).  
- Tests (updated, not run): `tests/client-voting-instruction.test.ts`, `tests/client-wide-card.test.ts`.  
- Artifacts: `voting-instructions.md` §5 row 4a, `data-model.md`, `spec.md` FR-013, `contracts/ui.md` V33, `tasks.md` (T086).  

2026-11-30 14:26  

### ACCEPTED RECOMMENDATION

Applied at once (a single recommendation).  

- `src/public/pollCard.js`: `votingHowLine`, voted on a grid front, gives the new wording.  
- Tests (updated, not run, since Run Tests is not ticked):  
  - `tests/client-voting-instruction.test.ts`: the six voted-front expectations (with click and with press);  
  - `tests/client-wide-card.test.ts`: `keeps the usual wording when every bar fits, and after a vote`.  
- Artifacts: `voting-instructions.md` §5 row 4a, `data-model.md`, `spec.md` FR-013, `contracts/ui.md` V33, `tasks.md` T086.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 14:26  


## TWEAK41 To Change Your Vote, Click A Bar  
[X] Resolved  
[ ] Run Tests  

Another change to those Voting Instructions.  

Make it:
```
Voting Instructions: You have voted for "test". To change your vote, click one of the bars below. Then change your vote and click "Cast this vote". You may change your vote any number of times until voting closes.Anyone with the link may vote in this poll.
```

I forgot the "To change your vote..." part.

### RECOMMENDATION

TWEAK40's sentence (a grid card's front after a vote that may change) gains "To change your vote," before the verb:  
`You have voted for <voted>. To change your vote, <verb> one of the bars below. Then change your vote and <verb> "Cast this vote". You may change your vote any number of times until voting closes.`  

- `<verb>` is "click", or "press" on a touch screen, lower case in both places now.  
- The sentences are joined with a space, so "closes." and the who sentence stay apart.  
- Tests (updated, not run): `tests/client-voting-instruction.test.ts`, `tests/client-wide-card.test.ts`.  
- Artifacts: `voting-instructions.md` §5 row 4a, `data-model.md`, `spec.md` FR-013, `contracts/ui.md` V33, `tasks.md` (T087).  

2026-11-30 14:28  

### ACCEPTED RECOMMENDATION

Applied at once (a single recommendation).  

- `src/public/pollCard.js`: `votingHowLine`, voted on a grid front, gives the new wording.  
- Tests (updated, not run, since Run Tests is not ticked):  
  - `tests/client-voting-instruction.test.ts`: the six voted-front expectations (with click and with press);  
    the unused `Verb` constant removed;  
  - `tests/client-wide-card.test.ts`: `keeps the usual wording when every bar fits, and after a vote`.  
- Artifacts: `voting-instructions.md` §5 row 4a, `data-model.md`, `spec.md` FR-013, `contracts/ui.md` V33, `tasks.md` T087.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 14:28  


## TWEAK42 Then Change Your Selections  
[X] Resolved  
[ ] Run Tests  

I am getting feedback on the Voting Instructions, so there will likely be more tweaks coming. 

Another change to those Voting Instructions mentioned in TWEAK41.  

Make it:
```

Voting Instructions: You have voted for "test". To change your vote, click one of the bars below. Then change your selections followed by "Cast this vote". You may change your vote any number of times until voting closes.Anyone with the link may vote in this poll.



### RECOMMENDATION

TWEAK41's sentence (a grid card's front after a vote that may change) takes the new second sentence:  
`You have voted for <voted>. To change your vote, <verb> one of the bars below. Then change your selections followed by "Cast this vote". You may change your vote any number of times until voting closes.`  

- `<verb>` (click or press) now appears only once.  
- The sentences are joined with a space, so "closes." and the who sentence stay apart.  
- Tests (updated, not run): `tests/client-voting-instruction.test.ts`, `tests/client-wide-card.test.ts`.  
- Artifacts: `voting-instructions.md` §5 row 4a, `data-model.md`, `spec.md` FR-013, `contracts/ui.md` V33, `tasks.md` (T088).  

2026-11-30 14:33  

### ACCEPTED RECOMMENDATION

Applied at once (a single recommendation).  

- `src/public/pollCard.js`: `votingHowLine`, voted on a grid front, gives the new wording.  
- Tests (updated, not run, since Run Tests is not ticked):  
  - `tests/client-voting-instruction.test.ts`: the six voted-front expectations (with click and with press);  
  - `tests/client-wide-card.test.ts`: `keeps the usual wording when every bar fits, and after a vote`.  
- Artifacts: `voting-instructions.md` §5 row 4a, `data-model.md`, `spec.md` FR-013, `contracts/ui.md` V33, `tasks.md` T088.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 14:33  


## TWEAK43 Selection On A Single-Choice Poll  
[X] Resolved  
[ ] Run Tests  

Another change to those Voting Instructions mentioned in TWEAK41.  

When the poll is single-choice,  
Instead of, "then change your selections...", it should say, "then change your selection..."


### RECOMMENDATION

In TWEAK42's sentence (a grid card's front after a vote that may change), the noun follows the poll's choice mode:  

- single-choice: `Then change your selection followed by "Cast this vote".`;  
- multiple-choice: `Then change your selections followed by "Cast this vote".` (unchanged).  
- `src/public/pollCard.js`, `votingHowLine`: "selection" when `choiceMode` is `Single-Choice Poll`, else "selections".  
- Tests (updated, not run): `tests/client-voting-instruction.test.ts`, `tests/client-wide-card.test.ts`.  
- Artifacts: `voting-instructions.md` §5 row 4a, `data-model.md`, `spec.md` FR-013, `contracts/ui.md` V33, `tasks.md` (T089).  

2026-11-30 14:36  

### ACCEPTED RECOMMENDATION

Applied at once (a single recommendation).  

- `src/public/pollCard.js`: `votingHowLine` says "selection" on a single-choice poll, "selections" on a multiple-choice poll.  
- Tests (updated, not run, since Run Tests is not ticked):  
  - `tests/client-voting-instruction.test.ts`: `a changeable vote already cast` expects each mode's noun;  
    the single-choice front-face check expects "selection", the multiple-choice ones "selections";  
  - `tests/client-wide-card.test.ts`: `keeps the usual wording when every bar fits, and after a vote` (single-choice) expects "selection".  
- Artifacts: `voting-instructions.md` §5 row 4a, `data-model.md`, `spec.md` FR-013, `contracts/ui.md` V33, `tasks.md` T089.  
- `npx tsc --noEmit` passes.  
  Tests postponed (Run Tests not ticked): written, not run, so this tweak is unverified by a run.  

2026-11-30 14:36  


## TWEAK44 The Parts Of The Voting Instructions  
[X] Resolved  
[ ] Run Tests  

Remind me of the names of the parts that make up the Voting Instructions.


### RECOMMENDATION

A question, answered here; no code or artifact changes.  
The full reference is `voting-instructions.md`.  

- **The paragraph** (on a card, both faces): `.voting-instruction`, holding `.voting-instruction-frame` › `.voting-instruction-text`.  
  - **The icon**: `.voting-instruction-icon`, the question mark.  
  - **The label**: `<strong>Voting Instructions:</strong>`.  
  - **The sentences**: one `.voting-instruction-line` span each, in this order:  
    1. **the how sentence** (`votingHowLine`, §5): how to vote, or how to change your vote, e.g. "You have voted for … To change your vote, click one of the bars below. …";  
       each voted choice's label in it is an `em.voting-instruction-choice`, quoted and in italics;  
    2. **the dates sentence** (`votingDatesLine`, §3), e.g. "Voting closes on …", or "Voting has closed.";  
       left out for an open poll with no end date;  
    3. **the who sentence** (`votingWhoLine`, §4), the poll's visibility: "Anybody may vote in this poll.", "Anyone with the link may vote in this poll.", "Only the people you invite may vote in this poll." or "You have been invited to vote in this poll.".  
  - **Read more**: `.voting-instruction-more` ("read more..." / "read less"), shown when the two-line clamp cuts the text;  
    `.voting-instruction-cut` shortens the last line beside it.  
- **The panel** (the maximized view on a wide screen): `.maximized-instruction`, with the title `.maximized-instruction-title` (icon and label) and one `.maximized-instruction-line` per sentence.  
- **The faces**: the front face (the bars) and the voting face (the ballot);  
  `votingHowLine(poll, viewer, face, place)` takes `place` `'panel'` or `'maximized'` (maximized view), `'hidden'` (a grid front with a **More choices** row), or none (the grid).  

2026-11-30 14:41  

### ACCEPTED RECOMMENDATION

Answered; no change needed.  
✅ Files Unchanged (no edit needed): 2026-11-30 14:41  


## TWEAK45 Generate Every Voting Instruction  
[X] Resolved  
[ ] Run Tests  

Since the Voting Instructions are so important for improving usability,  
and it is very time consuming to test every possible combination of poll states, viewer states, and face/place configurations,  
to see every Voting Instruction,  

please implement a script that will generate  
every possible Voting Instruction.  
Precede the Voting Instructions with a title indicating the poll state, viewer state, and face/place configuration.

The results will be put in 
`devScripts/VOTING-INSTRUCTIONS.ts` 

The script will be 
`devScripts/generateVotingInstructions.ts`  

Then add a script to package.json to run it by typing:  
```
npm run voting-instructions
  


### CLARIFICATIONS

1. The results file is named `devScripts/VOTING-INSTRUCTIONS.ts`, but it holds text, not code.  
   Should it be `devScripts/VOTING-INSTRUCTIONS.md` (Markdown, readable in the VS Code preview)?  
   Recommended: yes, `.md`.  
2. Should the script and its results be committed (a `!devScripts/...` line in `.gitignore` for each), or should the results stay git-ignored and be regenerated?  
   Recommended: commit both, so a change to the wording shows up in the diff of `VOTING-INSTRUCTIONS.md`.  

### RECOMMENDATION

- `src/public/pollCard.js`: `votingInstructionLines(poll, viewer, face, place)` passes `place` through, so a script can ask for every placement.  
  The existing callers are unchanged.  
- `devScripts/generateVotingInstructions.ts` (run with `tsx`):  
  - loads `src/public/pollCard.js` into a bare jsdom window, exactly as the page runs it, so the output is the real wording and never a copy;  
  - walks every combination that changes the how sentence:  
    - poll state (Open, Waiting To Open, Closed);  
    - viewer (logged out, logged in but may not vote, may vote) and pointer (mouse "click", touch-only "press");  
    - Single-Choice or Multiple-Choice;  
    - Dynamic-Vote or Final-Vote;  
    - not voted, voted for one choice, voted for two choices (Multiple-Choice only);  
    - face (front, voting) and place (grid, grid with a More choices row, maximized card, maximized panel);  
  - writes one entry per combination: a `###` title naming the poll state, the viewer state and the face and place, then the full Voting Instruction;  
  - then lists every dates sentence (each poll state with and without a start and an end date) and every who sentence (Public, Anyone With The Link, Invitation Only as the owner and as an invitee), since these do not depend on the face or place;  
  - uses fixed sample choices ("Alpha", "Beta", "Gamma") and fixed dates, so the file only changes when the wording does.  
- `package.json`: `"voting-instructions": "tsx devScripts/generateVotingInstructions.ts"`.  
- `.gitignore`: `!devScripts/generateVotingInstructions.ts` and `!devScripts/VOTING-INSTRUCTIONS.md`.  
- A test that runs the generator's builder and checks it produces a titled entry for each combination.  
- `voting-instructions.md`, `README.md` and `tasks.md` (T090) name the new command.  

### ACCEPTED RECOMMENDATION

Accepted with both clarifications answered "yes" (`.md`, commit both): 2026-11-30 17:10.  
✅ Updated: `src/public/pollCard.js`, `devScripts/generateVotingInstructions.ts` (new), `devScripts/VOTING-INSTRUCTIONS.md` (new, generated), `package.json`, `.gitignore`, `tests/voting-instructions-script.test.ts` (new), `tasks.md` (T090), `voting-instructions.md`, `README.md`.  

- `npm run voting-instructions` writes `devScripts/VOTING-INSTRUCTIONS.md` with 184 titled entries:  
  - section 1, how to vote: every poll state, viewer, poll kind, vote, face and place;  
    a viewer and state whose every combination reads alike (logged out, may not vote, waiting, closed) gets one "any poll, vote, face and place" entry;  
  - section 2, every dates sentence;  
  - section 3, every who sentence.  
- Dates are written in English and UTC, and no timestamp is written, so the file changes only when the wording does.  
- `votingInstructionLines(poll, viewer, face, place)` now passes `place` through;  
  the existing callers are unchanged.  
- The test checks the titles, the number of combinations and the sentences, and that the committed file matches the generator's output, so a wording change without `npm run voting-instructions` fails it.  
  Not run: the `Run Tests` box is empty.  
- `npx tsc --noEmit` passes.  

## TWEAK46 Move COLOR-CONTRAST.md To devScripts  
[X] Resolved  
[ ] Run Tests  

Related to the previous TWEAK:  
the COLOR-CONTRACT.md will now reside in `devScripts/`.

I see that there is a `launch.json.example` file in the project root.  
I assume that file just got copioed there accidentally.



### RECOMMENDATION

1. Move `COLOR-CONTRAST.md` (the requirement says `COLOR-CONTRACT.md`;  
   there is no such file, so this is read as `COLOR-CONTRAST.md`) to `devScripts/COLOR-CONTRAST.md` with `git mv`, so its history follows it.  
   - `.gitignore`: `!devScripts/COLOR-CONTRAST.md`, since `devScripts/` is ignored except named files.  
   - `tests/color-contrast.test.ts` reads it from `devScripts/`;  
     it is that test's data.  
   - The live references name the new path: `CLAUDE.md`, `CLAUDE_COMPLETE.md`, `ARCHITECTURE.md`, `src/public/m3-tokens.css`, `src/public/pollCard.js` (comments) and `tests/bar-palette.test.ts` (a comment).  
   - The earlier features' specs, requirements and analysis files are records of their time, and keep the old path.  
2. Keep `launch.json.example` in the project root:  
   it was not copied there by accident.  
   It is the committed template for the git-ignored `.vscode/launch.json`;  
   `devScripts.example/setup-dev.ps1` copies it there, `devScripts/launch-dev.ps1` names it, and `CLAUDE.md` and `.claude/rules/environment.md` describe it.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-11-30 17:11.  
✅ Updated: `devScripts/COLOR-CONTRAST.md` (moved from the root), `.gitignore`, `tests/color-contrast.test.ts`, `tests/bar-palette.test.ts`, `src/public/m3-tokens.css`, `src/public/pollCard.js`, `CLAUDE.md`, `CLAUDE_COMPLETE.md`, `ARCHITECTURE.md`, `tasks.md` (T091).  

- `launch.json.example` stays where it is.  
- `npx tsc --noEmit` passes;  
  the tests are not run, as the `Run Tests` box is empty.  

## TWEAK47 The Logged In But May Not Vote Instruction  
[X] Resolved  
[ ] Run Tests  

Explain this Voting Instruction:    

### OPEN · Logged in, may not vote · any poll, vote, face and place

> **Voting Instructions:** Anybody may vote in this poll. 




### RECOMMENDATION

The entry is the paragraph a viewer sees when they are logged in but the card has been told they may not vote in this poll (`mayVote` is false).  

- When this happens: `viewerBlockedReason()` in `src/public/pollCard.js` returns a reason, which is one of:  
  - the viewer's account lacks the `Vote on Polls` permission (and is not an Administrator): "You do not have permission to vote.";  
  - the poll's owner has removed (banned) the viewer: "You have been removed from this poll and cannot vote in it.";  
  - the poll is Invitation Only and the viewer is not invited: "You are not invited to this poll.".  
- Why the how sentence is missing: `votingHowLine` returns nothing when `viewer.mayVote` is false, since telling the viewer how to vote would invite a vote the server refuses.  
  The reason itself is shown separately, in the card's blocked message (`blockedMessageFront`), and the Cast button is hidden.  
- Why it reads "Anybody may vote in this poll.": the generator's sample poll is a Public poll with no end date, so the dates sentence is empty and the who sentence is the Public one.  
  The who sentence describes the poll, not the viewer, so a removed viewer on a public poll does read "Anybody may vote in this poll." beside "You have been removed from this poll…".  
- "any poll, vote, face and place": every combination gave the same paragraph, so the generator wrote it once.  

If the who sentence should be left out, or reworded, for a viewer who may not vote, add a tweak for it.  

### ACCEPTED RECOMMENDATION

Answered; no change needed: 2026-11-30 17:25.  
✅ Files Unchanged (no edit needed).  

## TWEAK48 Say Why The Viewer May Not Vote  
[X] Resolved  
[ ] Run Tests  
 Regarding the Voting Instruction from the previous TWEAK:  
Before the sentence, "Anybody may vote in this poll.":  

 - the viewer's account lacks the `Vote on Polls` permission (and is not an Administrator): 
"You do not have permission to vote."  

- the poll's owner has removed (banned) the viewer: 
"You have been removed from this poll and cannot vote in it."

- the poll is Invitation Only and the viewer is not invited:  
"You are not invited to this poll."


### CLARIFICATIONS

1. The card already shows the same reason in its own blocked message (`.poll-blocked-message`, in the front face's action row).  
   With the reason in the Voting Instructions, the viewer would read it twice.  
   - **A** (recommended): stop showing the blocked message;  
     the Voting Instructions carry the reason, on both faces and in the maximized panel.  
   - **B**: keep both.  
2. For an Invitation Only poll the viewer is not invited to, the who sentence today says "You have been invited to vote in this poll.", which contradicts "You are not invited to this poll.".  
   - **A** (recommended): say "Only invited people may vote in this poll." to a viewer who is not invited.  
   - **B**: leave the who sentence out for that viewer.  

### RECOMMENDATION

- `src/public/pollCard.js`:  
  - the viewer the card builds carries `blockedReason` (from `viewerBlockedReason()`);  
  - `votingHowLine` returns that reason as the how sentence when the viewer is logged in but may not vote, so it comes before "Anybody may vote in this poll.";  
  - clarifications 1 and 2 as answered.  
- `devScripts/generateVotingInstructions.ts`: "Logged in, may not vote" becomes three viewers, one per reason (no permission, removed, not invited), and the who section adds the not-invited viewer;  
  `devScripts/VOTING-INSTRUCTIONS.md` is regenerated.  
- Tests: `client-voting-instruction.test.ts` (each reason first, then who), `client-home.test.ts` (the no-permission card), `voting-instructions-script.test.ts`, and `poll-card-assets.test.ts` if the blocked message goes.  
- `spec.md`, `contracts/ui.md`, `voting-instructions.md` §5, `data-model.md`, `tasks.md` (T092).  

### ACCEPTED RECOMMENDATION

Accepted with 1A and 2A: 2026-11-30 17:50.  
✅ Updated: `src/public/pollCard.js`, `src/public/site.css`, `src/public/pollCard-m3.css`, `devScripts/generateVotingInstructions.ts`, `devScripts/VOTING-INSTRUCTIONS.md` (regenerated), the tests `client-voting-instruction`, `client-home`, `poll-card-assets`, `m3-assets` and `voting-instructions-script`, `spec.md` (FR-033, FR-007, the edge case and scenario 6), `contracts/ui.md` (V2, V35), `data-model.md`, `voting-instructions.md` §4, §5 and §7, `tasks.md` (T092), `README.md`.  

- `instructionViewer()` carries `blockedReason`;  
  `votingHowLine` gives it as the first sentence to a logged-in viewer who may not vote, on any poll that has not closed (open, waiting to open, being edited), on both faces and in the maximized panel.  
  A closed poll still reads "Voting has closed." alone.  
- 1A: `.poll-blocked-message` is removed from the card template, `site.css` and `pollCard-m3.css`;  
  the ballot is still withdrawn for a blocked viewer.  
- 2A: on an Invitation Only poll, a logged-in viewer who may not vote reads "Only invited people may vote in this poll.";  
  a guest still reads "You have been invited to vote in this poll.".  
- The generator lists three blocked viewers (no permission, removed, not invited, the last on an Invitation Only poll) and the not-invited who sentence;  
  191 entries.  
- `npx tsc --noEmit` passes;  
  the tests are not run, as the `Run Tests` box is empty.  

## TWEAK49 No Who Sentence For A Removed Or Uninvited Viewer  
[X] Resolved  
[ ] Run Tests  

For these two,  
remove the 
"Anybody may vote in this poll." 
sentence:  

### OPEN · Logged in, removed from the poll · any poll, vote, face and place

> **Voting Instructions:** You have been removed from this poll and cannot vote in it. Anybody may vote in this poll.

### OPEN · Logged in, not invited · any poll, vote, face and place

> **Voting Instructions:** You are not invited to this poll. Only invited people may vote in this poll.

### RECOMMENDATION

Leave out the who sentence for a viewer the poll itself turns away, removed from it or not invited to it, in every state but closed.  
The requirement's second example ends "Only invited people may vote in this poll.", so that is the sentence removed there.  

- `src/public/pollCard.js`: `instructionViewer()` adds `blockedByPoll` (a reason that is the poll's own verdict, `canVote: false`, not a missing `Vote on Polls` permission);  
  `votingWhoLine` returns nothing for such a viewer.  
- A viewer without the permission to vote, not named in the tweak, keeps the who sentence ("You do not have permission to vote. Anybody may vote in this poll.", or "Only invited people may vote in this poll." on an Invitation Only poll).  
- The generator, `devScripts/VOTING-INSTRUCTIONS.md`, the tests and the artifacts follow.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-11-30 17:52.  
✅ Updated: `src/public/pollCard.js`, `devScripts/generateVotingInstructions.ts`, `devScripts/VOTING-INSTRUCTIONS.md` (regenerated), `tests/client-voting-instruction.test.ts`, `tests/voting-instructions-script.test.ts`, `spec.md` (FR-033), `contracts/ui.md` (V35), `data-model.md`, `voting-instructions.md` §2, §4 and §7, `tasks.md` (T093).  

- `npx tsc --noEmit` passes;  
  the tests are not run, as the `Run Tests` box is empty.  

## TWEAK50 Click Or Press Remove This Vote  
[X] Resolved  
[ ] Run Tests  

For the folloiwng,  
Change:   
Or "Remove this vote" if you are removing your selection.  
To:
Or <verb> "Remove this vote" if you are removing your selection."  
This change applies to every case where the "Remove this vote" option is shown.

### OPEN · May vote, mouse · Single-Choice · Dynamic-Vote · voted for one choice · Voting face · maximized panel (beside the card)

> **Voting Instructions:** You have voted for "Beta". Select one of the 3 choices to change your vote. Then click "Cast this vote". Or "Remove this vote" if you are removing your selection. Anybody may vote in this poll.




### RECOMMENDATION

Put the verb before "Remove this vote": `' Or ' + verb + ' "Remove this vote" if you are removing your selection.'` in `votingHowLine` (`src/public/pollCard.js`), so it reads "Or click …" with a mouse and "Or press …" on a touch-only screen.  
This is the only place the sentence is built: the maximized view (the panel, and the card's own box on a phone), both faces, after a changeable vote on a Dynamic-Vote poll.  

- The tests and the spec still said "if you are removing your vote", from before the code was changed by hand to "your selection";  
  they now follow the code.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-11-30 18:17.  
✅ Updated: `src/public/pollCard.js`, `tests/client-voting-instruction.test.ts`, `devScripts/VOTING-INSTRUCTIONS.md` (regenerated: 12 "Or click" and 12 "Or press" entries), `spec.md` (FR-030), `voting-instructions.md` §5, `tasks.md` (T094).  

- `npx tsc --noEmit` passes;  
  the tests are not run, as the `Run Tests` box is empty.  

## TWEAK51 No Choice Count After A Final Vote  
[X] Resolved  
[ ] Run Tests  

When the Voting Instructions, say
"This poll does not allow a vote to be changed." 

The sentence, 
"There are <n> choices." 
can be omitted.

### OPEN · May vote, mouse · Single-Choice · Final-Vote · voted for one choice · Voting face · grid card

> **Voting Instructions:** You have already voted for "Beta". This poll does not allow a vote to be changed. There are 3 choices. Anybody may vote in this poll.
### RECOMMENDATION

Leave "There are <n> choices." out of the final-vote sentence everywhere.  
It was only still given on a grid card's voting face (TWEAK34 had already removed it from the maximized view and the front), so `votingHowLine` now returns "You have already voted for <voted>. This poll does not allow a vote to be changed." on every face and place, and the `counted` test is gone.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-11-30 18:30.  
✅ Updated: `src/public/pollCard.js`, `tests/client-voting-instruction.test.ts`, `devScripts/VOTING-INSTRUCTIONS.md` (regenerated;  
no "There are" left), `spec.md`, `contracts/ui.md`, `data-model.md`, `voting-instructions.md` §5, `tasks.md` (T095).  

- The spec's clarification session keeps its original answer, as a record.  
- `npx tsc --noEmit` passes;  
  the tests are not run, as the `Run Tests` box is empty.  

## TWEAK52 What Multiple-Choice Means  
[X] Resolved  
[ ] Run Tests  

Question:  
Does "multiple-choice" imply that more than one choice can be selected?
Or does it just usually mean that there are multiple options to choose from?

### RECOMMENDATION

Answer: in everyday English "multiple-choice" usually means only that there are several options to choose from, as on a multiple-choice exam, where exactly one answer is picked.  
It does not, on its own, tell a voter that more than one choice may be selected.  
Surveys say that with "Select all that apply" or "You may choose more than one".  

The Voting Instructions use "This is a multiple-choice poll." in 56 of the generated entries (`votingHowLine` in `src/public/pollCard.js`, three places).  
On the voting face and in the maximized view the sentence before it already says "Select one or more of the <n> choices", so the meaning is clear there;  
on a grid card's front it follows "Select one of the <n> choices below.", where it is the only hint, and a voter may read it as "pick one".  

Options:  

- **A** (recommended): replace "This is a multiple-choice poll." with "You may select more than one choice." everywhere it is shown.  
  The stored value `Multiple-Choice Poll` and the creator's own labels are unchanged.  
- **B**: keep "This is a multiple-choice poll." and change only the grid front's first sentence to "Select one or more of the <n> choices below."  
  (a click on a bar still opens the ballot with that one choice selected, so this describes the ballot rather than the click).  
- **C**: keep the wording as it is;  
  answered only.  

### ACCEPTED RECOMMENDATION

Option A accepted: 2026-11-30 18:36.  
✅ Updated: `src/public/pollCard.js` (the three places in `votingHowLine`), `tests/client-voting-instruction.test.ts`, `tests/client-maximized.test.ts`, `tests/client-wide-card.test.ts`, `devScripts/VOTING-INSTRUCTIONS.md` (regenerated;  
56 entries), `spec.md` (FR-013, FR-032), `data-model.md`, `voting-instructions.md` §5, `tasks.md` (T096).  

- "This is a multiple-choice poll." is now "You may select more than one choice." everywhere it was shown;  
  the stored `Multiple-Choice Poll` and the creator's labels are unchanged.  
- `npx tsc --noEmit` passes;  
  the tests are not run, as the `Run Tests` box is empty.  

## TWEAK53 No Who Sentence Without The Permission To Vote  
[X] Resolved  
[ ] Run Tests  

Change this:  
You do not have permission to vote. Voting opens on Dec 1, 2026, 3:00 PM. Anybody may vote in this poll.  
to this:  
You do not have permission to vote. Voting opens on Dec 1, 2026, 3:00 PM.

### RECOMMENDATION

Leave out the who sentence for a viewer without the permission to vote too, in every state but closed (open, waiting to open, being edited), as TWEAK49 did for a removed or uninvited viewer.  
Every logged-in viewer who may not vote then reads the reason in place of the who sentence.  

- `votingWhoLine` returns nothing when the viewer has a `blockedReason`.  
- `blockedByPoll` (TWEAK49) is no longer needed and is removed.  
- "Only invited people may vote in this poll." (TWEAK48, 2A) could only reach a viewer without the permission to vote, so it is removed as well.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-11-30 18:42.  
✅ Updated: `src/public/pollCard.js`, `devScripts/generateVotingInstructions.ts`, `devScripts/VOTING-INSTRUCTIONS.md` (regenerated;  
190 entries), `tests/client-voting-instruction.test.ts`, `tests/client-home.test.ts`, `spec.md` (FR-033), `contracts/ui.md` (V35), `data-model.md`, `voting-instructions.md` §2, §4, §5 and §7, `tasks.md` (T097).  

- The open poll now reads "You do not have permission to vote." alone, and the waiting one "You do not have permission to vote. Voting opens on Dec 1, 2026, 3:00 PM.".  
- `npx tsc --noEmit` passes;  
  the tests are not run, as the `Run Tests` box is empty.  

## TWEAK54 The Dates Section Shows Only Part Of The Instructions  
[X] Resolved  
[ ] Run Tests  


For the case below,  
does that imply that the Voting Instructions are just "Anybody may vote in this poll."?

### OPEN · no start date · no end date

> **Voting Instructions:** Anybody may vote in this poll.

### RECOMMENDATION

Answer: no.  
That entry is in section 2 of `devScripts/VOTING-INSTRUCTIONS.md`, "Dates", which shows each dates sentence with the how sentence left out.  
To leave it out, the generator uses a made-up viewer, logged in and not allowed to vote but with no reason, who can no longer exist (since TWEAK48 every such viewer has a reason).  
For "no start date · no end date" there is no dates sentence at all, so only the who sentence is left.  

What real viewers read on an open public poll with no dates:  

- a voter: `Select one of the 3 choices below. Then click "Cast this vote". Anybody may vote in this poll.` (section 1);  
- a guest: `Log in to vote. Anybody may vote in this poll.`;  
- a logged-in viewer who may not vote: the reason alone, e.g. `You do not have permission to vote.`  

"Anybody may vote in this poll." alone is shown only while the card holds a poll in the `EDITING` state, which voters normally never see (they are served the state from before the edit).  

Options:  

- **A** (recommended): in sections 2 and 3, show only the sentence being listed, labelled **Dates sentence:** or **Who sentence:**, with *(none)* where there is none, instead of a paragraph from a made-up viewer, so no entry there looks like a whole Voting Instruction.  
- **B**: leave the file as it is;  
  answered only.  

### ACCEPTED RECOMMENDATION

Option B accepted (answered only): 2026-11-30 18:44.  
✅ Files Unchanged (no edit needed).  

- `devScripts/VOTING-INSTRUCTIONS.md` keeps its sections 2 and 3 as they are.  

## TWEAK55 Log In As Tall As The Search Field  
[X] Resolved  
[ ] Run Tests  

For non-phone devices,  
on the header,    
make the "Log In" button the same height  
as the "Search" field.

### RECOMMENDATION

Make the header's Log In button 36px tall outside the phone layout, the height TWEAK37 gave the Search field.  
Today it is 40px above 900px (`site.css`) and 32px from 641 to 900px (`header-single-row-m3.css`).  

- `src/public/header-single-row-m3.css`, in its non-phone block: `.header-actions :is(.btn-header-ghost, .btn-header-primary){ height:36px; }`, and the 641–900px rule keeps its padding and font size but no longer sets 32px.  
  `.btn-header-primary` is included so any button beside Log In stays the same height.  
- The phone layout keeps its own sizes.  
- The comment TWEAK37 put in this sheet is removed:  
  `tests/single-row-header-sheet.test.ts` requires the sheet to carry none.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-11-30 18:47.  
✅ Updated: `src/public/header-single-row-m3.css`, `tests/single-row-header-sheet.test.ts`, `contracts/ui.md` (V36), `tasks.md` (T098).  

- The tests are not run, as the `Run Tests` box is empty.  

## TWEAK56 Halve The Poll Card Side Padding  
[X] Resolved  
[ ] Run Tests  

I am going to start working on making a Poll Card more dense,  
without adversly affecting readability or usability.  

First, I want to try this:  
![alt text](image-22.png)

### RECOMMENDATION

The space the picture marks is the card face's side padding, 20px at each side (`pollCard-m3.css`), which every part of the card shares: the notes, the Voting Instructions, the bars, the More choices row and the footer.  
Halve it to 10px outside the phone layout (above 640px), in grid and maximized cards alike.  

- The title section (`.poll-title-wrap`) reaches out over the face's padding to run edge to edge and restores it inside;  
  it follows, so the title stays in line with the bars.  
- The top and bottom padding, and the phone layout, are unchanged.  
- `pollCard-m3.css`: a new `@media not all and (max-width: 640px)` rule after the face's own.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-11-30 19:06.  
✅ Updated: `src/public/pollCard-m3.css`, `tests/m3-assets.test.ts`, `contracts/ui.md` (V37), `tasks.md` (T099).  

- The tests are not run, as the `Run Tests` box is empty.  

## TWEAK57 Restore The Title Section Padding  
[X] Resolved  
[ ] Run Tests  

![alt text](image-23.png)

### RECOMMENDATION

Give the title section (`.poll-title-wrap`) back its 20px side padding outside the phone layout, as before TWEAK56.  
It keeps its -10px side margins, so its background still runs from edge to edge of the card over the face's new 10px padding;  
the notes, the Voting Instructions and the bars keep TWEAK56's 10px.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-11-30 19:18.  
✅ Updated: `src/public/pollCard-m3.css`, `tests/m3-assets.test.ts`, `contracts/ui.md` (V37), `tasks.md` (T100).  

- The title, subtitle and their icons sit 20px in from the card's sides again, 10px further in than the bars.  
- The tests are not run, as the `Run Tests` box is empty.  

## TWEAK58 Narrow The Phone Card Side Padding  
[X] Resolved  
[ ] Run Tests  

![alt text](image-24.png)  


### RECOMMENDATION

In the phone layout the card face's side padding is 18px (`phone-card-m3.css`);  
reduce it to 70%, 12.6px, for the notes, the Voting Instructions, the bars, the More choices row and the footer.  

- The title section keeps its 18px side padding inside, and its side margins become -12.6px so its background still reaches the card's edges.  
- The bottom padding (18px) and the layout above phones are unchanged.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-11-30 19:20.  
✅ Updated: `src/public/phone-card-m3.css`, `tests/m3-assets.test.ts`, `contracts/ui.md` (V38, and V37's wording), `tasks.md` (T101).  

- The tests are not run, as the `Run Tests` box is empty.  

## TWEAK59 Two More Pixels At The Card Sides  
[X] Resolved  
[ ] Run Tests  

![alt text](image-25.png)
### RECOMMENDATION

Outside the phone layout, add 2px to the card face's side padding:  
10px (TWEAK56) becomes 12px for the notes, the Voting Instructions, the bars, the More choices row and the footer.  

- The title section's side margins become -12px so its background still reaches the card's edges;  
  its own 20px inside is unchanged (TWEAK57).  
- The phone layout is unchanged.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-11-30 19:24.  
✅ Updated: `src/public/pollCard-m3.css`, `tests/m3-assets.test.ts`, `contracts/ui.md` (V37), `tasks.md` (T102).  

- The tests are not run, as the `Run Tests` box is empty.  

## TWEAK60 Revert The Card Padding Tweaks  
[X] Resolved  
[ ] Run Tests  

Please revert the margin/padding changes made for TWEAK56, TWEAK57, TWEAK58 and TWEAK59.

  


### RECOMMENDATION

Revert TWEAK56–TWEAK59 together:  

- `src/public/pollCard-m3.css`: remove the non-phone rule (12px face sides, -12px title margins);  
  the face's 20px sides apply at every width above phones again.  
- `src/public/phone-card-m3.css`: the face's sides go back from 12.6px to 18px, and the title section's side margins from -12.6px to -18px;  
  the file is as it was at the last commit.  
- `tests/m3-assets.test.ts` and `contracts/ui.md` (V37 and V38 removed) follow;  
  `tasks.md` keeps T099–T102 as history and records the revert as T103.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-11-30 19:31.  
✅ Updated: `src/public/pollCard-m3.css`, `src/public/phone-card-m3.css`, `tests/m3-assets.test.ts`, `contracts/ui.md`, `tasks.md` (T103).  

- The tests are not run, as the `Run Tests` box is empty.  

## TWEAK61 The Narrowest Card Before A Column Drops  
[X] Resolved  
[ ] Run Tests  

Currently, for non-phone devices,  
what is the minimum width of a poll card  
before the number of columns is reduced?

### RECOMMENDATION

Answer: 318px.  
The grid is `grid-template-columns:repeat(auto-fill, minmax(318px, 1fr))` with an 18px gap (`.card-grid` in `src/public/tabs.css`);  
no M3 sheet changes the columns above the phone layout.  
A column is dropped as soon as the cards would have to be narrower than 318px.  

The grid's width is the page width less the container's 20px padding at each side, up to the 1280px `--max-width` (`box-sizing:border-box`), so `n` columns fit while the grid is at least `336n − 18` px wide:  

| Columns | Grid width | Page width (no scrollbar) | Card width there |
|---|---|---|---|
| 3 | 990px and up | 1030px and up (3 is the most: the 1280px page gives 1240px, and 4 need 1326px) | 318px at 1030px, 401px at 1280px and wider |
| 2 | 654–989px | 694–1029px | 318px at 694px, 485px at 1029px |
| 1 | under 654px | 641–693px (the phone layout starts at 640px) | the grid's full width, 561–613px |

- With a classic scrollbar (about 17px on Windows) each page width is that much wider.  
- So a card is at its narrowest, 318px, just before the grid drops from 3 to 2 columns (1030px) and from 2 to 1 (694px).  

### ACCEPTED RECOMMENDATION

Answered; no change needed: 2026-11-30 19:36.  
✅ Files Unchanged (no edit needed).  

## TWEAK62 Cards At Least 350px Wide  
[X] Resolved  
[ ] Run Tests  

A followup to the previous TWEAK.  
Increase 318 to 350.

### RECOMMENDATION

Change `.card-grid` in `src/public/tabs.css` to `repeat(auto-fill, minmax(350px, 1fr))`;  
the 18px gap, the 20px container padding and the 1280px page limit stay.  
`n` columns now fit while the grid is at least `368n − 18` px wide:  

| Columns | Page width (no scrollbar) | Card width there |
|---|---|---|
| 3 | 1126px and up | 350px at 1126px, 401px at 1280px and wider |
| 2 | 758–1125px | 350px at 758px, 533px at 1125px |
| 1 | 641–757px | the grid's full width, 601–717px |

- Before: 3 columns from 1030px and 2 from 694px.  
- A single column is now as wide as 717px just before two fit.  
- With a classic scrollbar (about 17px on Windows) each page width is that much wider.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-11-30 19:51.  
✅ Updated: `src/public/tabs.css` (the rule and its comment), `tests/poll-card-assets.test.ts`, `contracts/ui.md` (V37), `tasks.md` (T104).  

- The tests are not run, as the `Run Tests` box is empty.  

## TWEAK63 No Side Padding In The App Container  
[X] Resolved  
[ ] Run Tests  

![alt text](image-26.png)  


### CLARIFICATIONS

1. Phones too?  
   The page container (`.container`) has 20px side padding above the phone layout (`tabs.css`) and 16px on a phone (`phone-m3.css`), where a card already fills the width.  
   - **A** (recommended): above the phone layout only;  
     on a phone a card's rounded border and shadow would touch the screen's edges.  
   - **B**: every width, phones included.  
2. Only the cards' area?  
   The header (`.site-header`) and the tab bar have their own side insets, set separately from the container.  
   - **A** (recommended): only the container that holds the cards, the maximized view, the empty-tab line and the other pages' content;  
     the header and the tab bar keep theirs, so the logo and the first tab stay where they are.  
   - **B**: the header and the tab bar lose their side insets too, so everything reaches the page's edges.  

### RECOMMENDATION

- `src/public/tabs.css` (or an M3 sheet above the phone layout): `.container{ padding-left:0; padding-right:0; }`, as the clarifications are answered.  
- The grid then spans the page's full width up to 1280px:  
  with TWEAK62's 350px cards, three columns from a 1086px page and two from 718px.  
- `back-to-top-m3.css` and `footer-m3.css` place themselves 20px inside the container's edge and follow it to 0.  
- Tests that pin the container's padding follow;  
  `contracts/ui.md` and `tasks.md` (T105).  

### ACCEPTED RECOMMENDATION

Accepted with 1A and 2A: 2026-11-30 20:02.  
✅ Updated: `src/public/tabs.css`, `tests/poll-card-assets.test.ts`, `contracts/ui.md` (V38, V37), `tasks.md` (T105).  

- The home page's container already had its own rule, `.home-container{ padding-inline:10px; }`, so the sides in the picture were 10px, not 20px;  
  it is now `padding-inline:0` above the phone layout, and the cards and the maximized view reach the page's edges.  
- Kept to the home page:  
  the other pages' `.container` (Privacy, Terms, FAQ, Admin and the rest) keeps its 20px, since their text would otherwise touch the window's edges;  
  a further tweak can extend it.  
- The header, the Tab Bar, the footer (20px inside the page's edges) and the back-to-top button are unchanged;  
  phones keep their 16px.  
- With TWEAK62's 350px cards the home grid has three columns from a 1086px page and two from 718px.  
- The tests are not run, as the `Run Tests` box is empty.  

## TWEAK64 The Spacing Between Cards  
[X] Resolved  
[ ] Run Tests  

![alt text](image-27.png)  

### RECOMMENDATION

Answer: 18px both ways, from `gap:18px` on `.card-grid` (`src/public/tabs.css`);  
no M3 sheet changes it above the phone layout (phones use 16px).  

- Vertical: 18px between one row's tallest card and the next row.  
- Horizontal: 18px between the grid's columns, but a card is never wider than 420px (`.card-viewport{ max-width:420px }` in `pollCard.css`) and is centred in its column.  
  When a column is wider than 420px the space you see between two cards is larger:  
  18px plus the column's width less 420px.  
  - Three columns: each column is at most 415px (at a 1280px page), so the space is 18px, as in the picture.  
  - Two columns (a 718–1085px page): the columns are 350–534px, so the space grows from 18px to about 132px.  
  - One column: a single 420px card in the middle.  
- A correction to TWEAK62's table:  
  the widths given there for two and one columns are the columns' widths;  
  the cards themselves stop at 420px.  

### ACCEPTED RECOMMENDATION

Answered; no change needed: 2026-11-30 20:05.  
✅ Files Unchanged (no edit needed).  

## TWEAK65 14px Between Cards  
[X] Resolved  
[ ] Run Tests  

A followup to TWEAK64 regarding the spacing between cards.  

Reduce the 18px to 14px both vertically and horizontally.

### RECOMMENDATION

Change `.card-grid`'s `gap` in `src/public/tabs.css` from 18px to 14px, which sets both the space between rows and between columns.  
Phones keep their own 16px (`phone-card-m3.css`, `single-column-m3.css`).  

- With 350px cards the home grid now has three columns from a 1078px page (1086px before) and two from 714px (718px).  
- Where a column is wider than a card's 420px cap, the space seen between two cards is still larger (TWEAK64).  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-11-30 20:06.  
✅ Updated: `src/public/tabs.css` (the rule and its comment), `tests/poll-card-assets.test.ts`, `contracts/ui.md` (V37), `tasks.md` (T106).  

- The tests are not run, as the `Run Tests` box is empty.  

## TWEAK66 Remove The Refresh Icon  
[X] Resolved  
[ ] Run Tests  

![alt text](image-28.png)


### RECOMMENDATION

Hide the Tab Bar's Refresh icon at every width, as the phone layout already does, rather than delete it.  
The kebab menu's Refresh (`tabBarScroll.js`) works by pressing `#refreshBtn` and copying its wait ("Refresh available in N s"), and `tabs.js` keeps that wait on it, so the button stays in the page, unseen.  

- `src/public/header-tab-bar-m3.css`: `.tab-bar-wrap .tab-refresh--icon{ display:none; … }`.  
- `src/public/single-column-m3.css`: from 641 to 900px a 40px row under the Tab Bar was kept for the icon;  
  it is now kept only while the maximized view's Back shows there, as on a phone.  
- `ARCHITECTURE.md`, `contracts/ui.md` (V39), `tasks.md` (T107) and the sheet tests follow;  
  the many tests that click `#refreshBtn` still work, since it is still in the page.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-11-30 20:13.  
✅ Updated: `src/public/header-tab-bar-m3.css`, `src/public/single-column-m3.css`, `tests/client-tabs-026.test.ts`, `tests/single-column-sheets.test.ts`, `ARCHITECTURE.md`, `contracts/ui.md` (V39), `tasks.md` (T107).  

- The tests are not run, as the `Run Tests` box is empty.  

## TWEAK67 14px Under The Tab Bar  
[X] Resolved  
[ ] Run Tests  

![alt text](image-29.png) 


### RECOMMENDATION

The space under the Tab Bar is made of two parts:  
the bar's 20px bottom margin (`tabs.css`, counted into `--fixed-chrome-height` by `fixedChrome.js`) and the container's 32px top padding below the fixed chrome (`header-fixed-m3.css`), less the bar's 6px bevel drawn over it:  
46px seen above 900px, 26px from 641 to 900px (TWEAK66 removed the margin there).  

- `src/public/header-fixed-m3.css`, above the phone layout, on a page with a Tab Bar (`body.has-tab-bar`):  
  the bar's bottom margin is 0, and `.container`'s top padding is `calc(14px + var(--tab-bar-bevel-height) + var(--fixed-chrome-height,0px))`, so 14px shows between the bevel and the cards.  
- The maximized view's own 32px top padding still makes room for its Back arrow, which now sits 12px under the bar.  
- From 641 to 900px the row kept for that Back arrow (TWEAK66) is unchanged.  
- Pages without a Tab Bar keep 32px under the header;  
  phones keep their 20px.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-11-30 20:18.  
✅ Updated: `src/public/header-fixed-m3.css`, `tests/header-fixed-sheet.test.ts`, `contracts/ui.md` (V40), `tasks.md` (T108).  

- The tests are not run, as the `Run Tests` box is empty.  

## TWEAK68 2px Less Around Phone Cards  
[X] Resolved  
[ ] Run Tests  

![alt text](image-30.png)  


### RECOMMENDATION

The four spaces in the picture, in the phone layout, each 2px less:  

- above the first card: `.container`'s top padding below the fixed chrome, 20px to 18px (`header-fixed-m3.css`);  
- left and right of the cards: `.container`'s side padding, 16px to 14px (`phone-m3.css`);  
- between cards: the grid's gap, 16px to 14px (`phone-card-m3.css`, and `--card-gap` in `single-column-m3.css` to match).  

The header, the Tab Bar and the cards' own padding are unchanged.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-11-30 20:28.  
✅ Updated: `src/public/header-fixed-m3.css`, `src/public/phone-m3.css`, `src/public/phone-card-m3.css`, `src/public/single-column-m3.css`, `tests/header-fixed-sheet.test.ts`, `tests/poll-card-assets.test.ts`, `tests/single-column-sheets.test.ts`, `contracts/ui.md` (V41), `tasks.md` (T109).  

- The tests are not run, as the `Run Tests` box is empty.  

## TWEAK69 What Can Appear Below The Bars  
[X] Resolved  
[ ] Run Tests  

![alt text](image-31.png)  


### RECOMMENDATION

Answer, from the card template (`POLL_CARD_TEMPLATE` in `src/public/pollCard.js`), top to bottom.  

**Front (results) face**  

1. The action row (`.actions`), each item shown only when it applies:  
   - **Live Results** (`.live-link`): only when Live Results is switched on (`ENV_LIVE_RESULTS=1`), on an open poll, and not on Your Polls' not-votable states;  
     off in the picture.  
   - **Closed message** (`.poll-closed-message`): "Poll closed on <date>", in place of Live Results.  
   - **Editing message** (`.poll-editing-message`): "This poll is momentarily unavailable to cast a vote. Please try again shortly."  
   - **State message** (`.poll-state-message`), on Your Polls only: "Initialized", "Editing", "Awaiting Approval", "Rejected — <reason>" or "Archived".  
2. The foot (`.card-foot`):  
   - its first line (`.card-foot-row`):  
     - left, **the count** (`.poll-totals`): "<n> votes" ("<n> voters" on a multiple-choice poll), plus " · <n> not yet voted" where the server sends that count;  
     - right, **"You voted"** and/or **"Private"** (`.poll-voted`), e.g. "You voted · Private" in the picture;  
       or, in its place for a moment after a vote, **the vote notice** (`.poll-vote-notice`): "Your vote is queued and will be processed as soon as possible." or "Your vote was removed.";  
   - its second line, right, **why the poll is listed** (`.poll-listed-because`), on the personal and Trending tabs, not Your Polls: any of "You were invited", "You opened the link", "Your poll", "You are following", "Trending", joined by " · " ("Your poll" in the picture).  

**Back (voting) face**, below its bars:  

1. **Closed message** (`.poll-closed-message--back`): "This Poll closed on <date>".  
2. **Vote error** (`.poll-vote-error`): why a vote was refused, e.g. "Please wait a moment before voting again." or "Your vote could not be recorded. Please try again."  
3. The action row: **Cast this vote** / **Cast these votes** / **Remove this vote** / **Remove these votes**, and the **Back** icon button.  
4. The foot: **the count** with **"Votes are anonymous."** on its right (a private poll with anonymous votes), and **the ballot rules** (`.poll-ballot-rules`) on a line of their own: "Multiple-choice poll" and/or "You may change your vote".  

The empty space between the add-own field and the foot in the picture is not an element:  
both faces share one grid cell, so a card is as tall as its taller face (here the voting face, with its Cast button row), and the front's foot sits at the bottom.  

### ACCEPTED RECOMMENDATION

Answered; no change needed: 2026-11-30 20:35.  
✅ Files Unchanged (no edit needed).  

## TWEAK70 No Foot On The Voting Face  
[X] Resolved  
[ ] Run Tests  

For the voting face on all devices:  

![alt text](image-32.png)

### RECOMMENDATION

On the voting face, at every width:  

- **The messages under the Cast row** are the face's foot (`.card-foot` in `POLL_CARD_TEMPLATE`):  
  the count, "Votes are anonymous." and the ballot rules ("Multiple-choice poll · You may change your vote").  
  All three are removed, with the code that filled them and their selectors in `site.css`, `pollCard-m3.css`, `phone-card-m3.css` and `single-column-m3.css`;  
  the Voting Instructions already say how the ballot works.  
  The front's foot (count, "You voted · Private", why the poll is listed) is unchanged.  
- **The space between the last bar and the Cast row** is the bar list's bottom margin:  
  16px above phones, 12px on phones.  
  It is halved to 8px (`.card-back .bar-scroll-wrap` in `pollCard-m3.css`) and 6px (`phone-card-m3.css`).  
- The `Anonymous Votes` setting itself is unchanged; the "Who voted" panel still follows it.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-11-30 20:50.  
✅ Updated: `src/public/pollCard.js`, `src/public/site.css`, `src/public/pollCard-m3.css`, `src/public/phone-card-m3.css`, `src/public/single-column-m3.css`, `tests/client-home.test.ts`, `tests/poll-card-assets.test.ts`, `tests/single-column-sheets.test.ts`, `tests/client-maximized.test.ts`, `README.md`, `spec.md` (FR-034, FR-016 and its scenario), `contracts/ui.md` (V42), `tasks.md` (T110).  

- `npx tsc --noEmit` passes;  
  the tests are not run, as the `Run Tests` box is empty.  

## TWEAK71 Voting Instruction Line Spacing Token  
[X] Resolved  
[ ] Run Tests  

Is there a token for the line spacing of the 
Voting Instructions on
all devices?

If not, create one.

### RECOMMENDATION

Yes, there are tokens, but they are shared with the poll notes, and there are two of them, not one:  

- `--crowdpoll-notes-poll-grid-line-height: 1.25` (`m3-tokens.css`): the notes and the Voting Instruction on a grid card, phones included (no phone override);  
- `--crowdpoll-notes-maximized-line-height: 2`: the notes and the Voting Instruction on the maximized card, and the maximized panel's instruction (`.maximized-instruction`).  

Both are multiples of the font size, applied through `--notes-line` in `pollCard-m3.css`, which also sizes the "read more" cut-out.  

Options:  

- **A** (recommended): give the Voting Instruction its own two tokens, defaulting to the notes' values, so it can be tuned without moving the notes:  
  `--crowdpoll-voting-instruction-poll-grid-line-height: var(--crowdpoll-notes-poll-grid-line-height)` and `--crowdpoll-voting-instruction-maximized-line-height: var(--crowdpoll-notes-maximized-line-height)`;  
  `.voting-instruction` and `.maximized-instruction` read them.  
  Nothing changes on screen.  
- **B**: one Voting Instruction token for every place and device (grid, phone, maximized card, panel), e.g. `--crowdpoll-voting-instruction-line-height: 1.25`;  
  the maximized instruction's spacing drops from 2 to 1.25, while the maximized notes stay at 2.  
- **C**: no change; the shared notes tokens already set it.  

### ACCEPTED RECOMMENDATION

Accepted with "a": 2026-11-30 21:03.  
✅ Updated: `src/public/m3-tokens.css`, `src/public/pollCard-m3.css`, `tests/m3-assets.test.ts`, `tests/client-maximized.test.ts`, `contracts/ui.md` (V43), `tasks.md` (T111).  

- `m3-tokens.css` has `--crowdpoll-voting-instruction-poll-grid-line-height` and `--crowdpoll-voting-instruction-maximized-line-height`, set to the notes' two tokens;  
  give either a number (e.g. `1.4`) to space the Voting Instruction apart from the notes.  
- `pollCard-m3.css`: each box sets its own `--notes-line` in its main rule (grid), with the maximized overrides after the Voting Instruction's rule;  
  `.maximized-instruction` reads the instruction's maximized token.  
- Nothing changes on screen.  
- `npx tsc --noEmit` passes;  
  the tests are not run, as the `Run Tests` box is empty.  

## TWEAK72 Top Cast Row Only When Needed  
[X] Resolved  
[ ] Run Tests  

![alt text](image-33.png) 


### RECOMMENDATION

The top row (`.actions--top`: "Cast these votes" and the flip-back button) shows on a maximized ballot of ten or more choices outside the phone layout (`syncTopRow` in `src/public/pollCard.js`).  

- It now also needs the bottom Cast row to be out of sight when the ballot opens:  
  `bottomRowFitsWindow()` takes the bottom row's distance from the card's top, less the top row's height and margin when it is shown, and adds the fixed chrome and the 16px gap the card is scrolled to (`CARD_TOP_GAP`);  
  when that is within `window.innerHeight`, the top row is not rendered.  
- The measure does not depend on the current scroll, so the row does not come and go as the page scrolls;  
  it is re-decided on every render, so a resize that makes the window shorter or taller shows or hides it.  
- The ten-choice threshold, the phone layout and compact cards are unchanged.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-11-30 21:06.  
✅ Updated: `src/public/pollCard.js`, `tests/client-maximized.test.ts`, `tests/client-discard-choices.test.ts`, `README.md`, `contracts/ui.md` (V44), `tasks.md` (T112).  

- The top-row tests open a short window (`innerHeight = 0`, as jsdom lays nothing out), and a new test checks that a tall window hides the row.  
- `npx tsc --noEmit` passes;  
  the tests are not run, as the `Run Tests` box is empty.  

## TWEAK73 Shorter Phone Grid Cards  
[X] Resolved  
[ ] Run Tests  

On phone devices,  
the Poll Card that appears on the Card Grid,  
has blank space below the "More choices..." bar.  
Since the card doesn't flip in place,  
but rather it navigates to the Maximized view,  
this card can have less height.

![alt text](image-34.png)
### RECOMMENDATION

On phones the grid card's height is already its front's own:  
`.card-flip` has no minimum there (`phone-card-m3.css`), and the voting face is taken out of the flow while the card is not flipped.  
The blank space under "More choices" is the front's **action row** (`.actions`):  
it holds Live Results and the closed, editing and state messages, and keeps a 48px minimum height on phones (for touch), even when every item in it is hidden, as with Live Results off on an open poll.  
With the bars' 12px bottom margin that is about 60px of nothing.  

- `src/public/phone-card-m3.css`: `.card-front .actions:not(:has(> :not([hidden]))){ display:none; }`, so the row takes no room when nothing in it shows;  
  the foot then sits 18px under the More choices bar (12px margin + 6px over the foot).  
- When Live Results or a message shows, the row is unchanged.  
- Wider screens, where the card keeps its 450px minimum for the in-place flip, are unchanged.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-11-30 21:52.  
✅ Updated: `src/public/phone-card-m3.css`, `tests/poll-card-assets.test.ts`, `contracts/ui.md` (V45), `tasks.md` (T113).  

- The tests are not run, as the `Run Tests` box is empty.  

## TWEAK74 Press Or Click On Phones  
[X] Resolved  
[ ] Run Tests  

User feedback is that the Voting Instruction on phones,  
"Press one of the bars below." 
is not as familiar as 
"Click one of the bars below."  
even though on a phone it isn't actually a click.  

What is your opionion on this?



### RECOMMENDATION

One verb is chosen per viewer in `votingHowLine` (`src/public/pollCard.js`): `press` on a touch-only device, `click` otherwise.  
It is used for the bars ("Press one of the bars below.") and for the buttons ("Then press "Cast this vote"."), in 56 of the generated entries in `devScripts/VOTING-INSTRUCTIONS.md`.  

Opinion:  
"Press" is the weakest of the three words on a phone.  
It suggests a physical button, or pressing and holding, and few apps say it.  
"Tap" is the word phone platforms and most apps use for a touch (Apple's and Google's design guides both say "tap"), so it reads as natural and exact.  
"Click" is understood by everyone, and many sites use it on phones too, but it is a mouse word.  

Options:  

- **A** (recommended): say **tap** on touch-only devices: "Tap one of the bars below. Then tap "Cast this vote"."  
  The mouse wording stays "click".  
- **B**: say **click** on every device, as the feedback suggests;  
  one wording for all, and the touch/mouse split in the instructions goes away (`touchOnly` still serves the rest of the card).  
- **C**: keep **press**.  

### ACCEPTED RECOMMENDATION

Accepted with "a": 2026-11-30 21:58.  
✅ Updated: `src/public/pollCard.js`, `tests/client-voting-instruction.test.ts`, `devScripts/VOTING-INSTRUCTIONS.md` (regenerated: 56 entries now say "tap", none "press"), `spec.md` (FR-012 and its edge case), `data-model.md`, `voting-instructions.md`, `research.md`, `contracts/ui.md` (V46), `tasks.md` (T114).  

- `votingHowLine`: the verb is `tap` on a touch-only device, `click` otherwise;  
  e.g. "Tap one of the bars below. Then select one of the 10 choices." and "Then tap "Cast this vote"."  
- The add-own field's "then press ↵" names a key, so it keeps "press".  
- `npx tsc --noEmit` passes;  
  the tests are not run, as the `Run Tests` box is empty.  

## TWEAK75 Private Poll Link Sentence  
[X] Resolved  
[ ] Run Tests  

When the Voting Instructions read:  
"Anyone with the link may vote in this poll."
change it to:  
"This is a Private Poll: only those who have been sent the link may vote in this poll."



### RECOMMENDATION

The sentence is `votingWhoLine`'s for a private poll shared by link (`src/public/pollCard.js`), shown at the end of the Voting Instruction to a viewer who is not blocked.  
Replace it word for word with "This is a Private Poll: only those who have been sent the link may vote in this poll.", and bring the tests, the generated `devScripts/VOTING-INSTRUCTIONS.md` and the feature's documents in line.  
The other who sentences are unchanged.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-11-30 22:03.  
✅ Updated: `src/public/pollCard.js`, `tests/client-voting-instruction.test.ts`, `tests/voting-instructions-script.test.ts`, `devScripts/VOTING-INSTRUCTIONS.md` (regenerated), `spec.md`, `data-model.md`, `voting-instructions.md`, `contracts/ui.md` (V47), `tasks.md` (T115).  

- `npx tsc --noEmit` passes;  
  the tests are not run, as the `Run Tests` box is empty.  

## TWEAK76 Invitation Only Voting Instructions  
[X] Resolved  
[ ] Run Tests  

When a Poll is by invitation only,  
what is in the Voting Instructions?

### RECOMMENDATION

This is a question; it is answered here and nothing needs to change.  
On a Private Poll whose sharing mode is `Invitation Only`, the Voting Instruction is built as on any other poll (§1–§3 of `voting-instructions.md`);  
only its last sentence, the who sentence (`votingWhoLine` in `src/public/pollCard.js`), depends on the invitation:  

- **An invited viewer** reads, after the how lines:  
  "You have been invited to vote in this poll."  
- **The poll's creator** (`ownPoll`) reads instead:  
  "Only the people you invite may vote in this poll."  
- **A logged-in viewer who is not invited** reads no how lines and no who sentence;  
  the server's reason (`viewerVoteBlock` in `src/polls/service.ts`) stands alone:  
  "You are not invited to this poll."  
- **A viewer who was removed** reads only "You have been removed from this poll and cannot vote in it.";  
  and once the poll is full, a new voter reads only "This poll has reached its maximum number of votes."  
- **A logged-out viewer** cannot reach an Invitation Only poll (the access rules answer `404`), so has no Voting Instruction.  

Before the who sentence, an invited viewer reads the same lines as on a public poll, for example on an open single-choice poll with three choices, on a grid card's front face:  
"Select one of the 3 choices below. Then click "Cast this vote". You have been invited to vote in this poll."  
("tap" on a touch-only device.)  
In `devScripts/VOTING-INSTRUCTIONS.md`, §3 Who May Vote lists the owner's and the invitee's sentences, and the "Logged in, not invited" and "removed from the poll" entries show the reasons;  
the other entries end with the public poll's "Anybody may vote in this poll.", which an Invitation Only poll replaces with its own sentence.  

### ACCEPTED RECOMMENDATION

Answered; no change needed: 2026-12-01 04:27.  
✅ Files Unchanged (no edit needed).  

## TWEAK77 How A Poll Becomes Full  
[X] Resolved  
[ ] Run Tests  

Remind me how a poll can become full:  
```
once the poll is full, a new voter reads only "This poll has reached its maximum number of votes."
```

### RECOMMENDATION

This is a question; it is answered here and nothing needs to change.  
Only a **Private Poll** can become full (either sharing mode, `Anyone With The Link` or `Invitation Only`);  
a Public Poll has no voter limit.  

- **The limit** (`effectiveVoterLimit` in `src/polls/service.ts`) is the poll's own `voterCountLimit` when it has one;  
  otherwise the site-wide ceiling `ENV_MAX_PRIVATE_POLL_VOTERS` (default `100`).  
  - The ceiling is also the largest `voterCountLimit` the server accepts (1 to the ceiling).  
  - The admin page cannot change `voterCountLimit` for now (`README.md`), so in practice the limit is the ceiling;  
    lowering `ENV_MAX_PRIVATE_POLL_VOTERS` (e.g. to `10`) fills a test poll in a few votes.  
- **The count** (`viewerVoteBlock`) is the number of distinct voters whose current vote holds at least one choice;  
  a voter who removes their vote frees a place.  
- **The poll is full** when that count has reached the limit.  
  Then only a **new** voter is refused, with "This poll has reached its maximum number of votes.";  
  anyone who has already voted keeps their Voting Instruction and may still change or remove their vote, as the poll's rules allow.  
- The same check runs on the vote route, so the server refuses a new voter's vote even if a card has not caught up yet.  

### ACCEPTED RECOMMENDATION

Answered; no change needed: 2026-12-01 04:33.  
✅ Files Unchanged (no edit needed).  

## TWEAK78 Minimize Slow After More Choices Bar  
[-] Resolved (postponed: to be diagnosed by the developer; reopen with "reopen TWEAK78")  
[ ] Run Tests  

When testing on the phone,  
1. from the Poll Grid
2. click a bar for a poll that has a "More choice" button
3. then from the Maximized View of the Voting Face, click the Minimize button
the "Minimizew" icon doesn't respond immediately to a "tap" 
It seems to take a few taps to get it to work.
All the other icons are very responsive.   

Would you like me to gather more diagnostic information?  

### RECOMMENDATION

Yes, please gather more information first;  
the code does not show the cause, and a guessed fix could hide it.  

What the code rules out:  

- **The discard dialog**: a bar on a front with a More choices row opens the ballot with nothing selected (`openBallot` → `resultsHideChoices()`), so Minimize does not ask.  
- **The button's size**: on the phone, Minimize is 48 × 48 px with an 8 px larger tap area (`phone-card-m3.css`), the same as Follow and Share.  
- **The turned-away face**: the results face takes no taps while the card is flipped (`pollCard.css`).  

The leading suspect is **the browser history**:  

- Minimize does not close the view itself; it calls `history.back()` (`closeMaximized` in `src/public/tabs.js`).  
- The view closes only when the history step reached has no `maximizedPid`;  
  a step that still names the same poll is ignored (`onHistoryStep`: `if (maximized && maximized.pid === pid) return;`).  
- So if this path leaves two or more maximized steps on the history, each tap goes back one step and nothing appears to happen, until the last one: exactly "it takes a few taps".  

The second suspect is **a scroll still running**: opening the ballot scrolls the card's top under the fixed header (`scrollToCardTop`).  
A tap during a scroll's momentum only stops the scroll on a phone.  

Please report:  

1. The phone and browser (e.g. iPhone Safari, Android Chrome) and its version.  
2. How many taps it takes, and whether that number is the same each time.  
3. Whether the address bar keeps `?PID=` after the taps that do nothing.  
4. After Minimize finally works, whether the browser's own Back button then needs extra presses, or stays on the grid.  
5. Whether it also happens:  
   - after waiting two seconds, still, before the first tap;  
   - when the ballot is opened from a bar of a poll **without** a More choices row;  
   - when the card is maximized with its Maximize icon and then flipped to the voting face.  
6. Whether a tap that does nothing shows anything, such as the button's pressed shade or a small scroll.  

With Android Chrome and a USB cable, `chrome://inspect` on the computer can show the phone page's console.  
These two lines pasted there, before the steps, log each tap's target and each history step:  
`document.addEventListener('click', (e) => console.log('click', e.target), true);`  
`addEventListener('popstate', () => console.log('popstate', JSON.stringify(history.state), location.search));`  

The tweak stays open until the cause is known.  

### POSTPONED

Postponed by the developer: 2026-12-01 04:49.  
The developer will diagnose it later;  
it is marked `[-]` so "Next" moves on, and "reopen TWEAK78" brings it back as `[ ]` with the findings added above.  

## TWEAK79 Bar Tapped Is The New Vote  
[X] Resolved  
[ ] Run Tests  

When a poll on the Card Grid does not have a "More choices..." bar,  (i.e. the card flips in place to vote)
the Voting Instructions should reflect that the bar clicked will be the one selected on the Voting Face.

Currently, 
```
### OPEN · May vote, touch only · Single-Choice · Dynamic-Vote · voted for one choice · Front face · grid card

> **Voting Instructions:** You have voted for "Beta". To change your vote, tap one of the bars below. Then change your selection followed by "Cast this vote". You may change your vote any number of times until voting closes. Anybody may vote in this poll.
```

changes to:
```
### OPEN · May vote, touch only · Single-Choice · Dynamic-Vote · voted for one choice · Front face · grid card

> **Voting Instructions:** You have voted for "Beta". To change your vote, tap one of the bars below. Then tap "Cast this vote". You may change your vote any number of times until voting closes. Anybody may vote in this poll.

```

This applies to non-phones as well when the verb is "Click".

### RECOMMENDATION

On a grid card whose front shows every bar (no **More choices** row), a bar opens the voting face with that bar's choice selected (`openBallot` → `selectionFor`).  
On a single-choice poll the bar tapped is then the whole new selection, so only "Cast this vote" is left to press.  
In `votingHowLine` (`src/public/pollCard.js`), after a changeable vote on the front:  

- a **single-choice** poll showing every bar reads "… To change your vote, <verb> one of the bars below. Then <verb> "Cast this vote". …", with <verb> "tap" or "click";  
- **under a More choices row** the ballot still opens on the recorded vote, so "Then change your selection followed by "Cast this vote"." stays;  
- a **multiple-choice** poll keeps "Then change your selections followed by "Cast this vote".":  
  the bar tapped is added to the recorded choices, which may still need changing.  

Bring the tests, the generated `devScripts/VOTING-INSTRUCTIONS.md` and the feature's documents in line.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-12-01 05:04.  
✅ Updated: `src/public/pollCard.js`, `tests/client-voting-instruction.test.ts`, `tests/client-wide-card.test.ts`, `devScripts/VOTING-INSTRUCTIONS.md` (regenerated), `spec.md` (FR-013), `data-model.md`, `voting-instructions.md`, `contracts/ui.md` (V33, V48), `tasks.md` (T116).  

- The generated entry "OPEN · May vote, touch only · Single-Choice · Dynamic-Vote · voted for one choice · Front face · grid card" now reads exactly as the requirement asks.  
- `tests/client-wide-card.test.ts`: its voted 37-choice card now also asserts its More choices row, the reason it keeps "Then change your selection".  
- `npx tsc --noEmit` passes;  
  the tests are not run, as the `Run Tests` box is empty.  

## TWEAK80 Tap A Bar Below  
[X] Resolved  
[ ] Run Tests  

when the Voting Instructions has a sentence:  
"<verb> one of the bars below."  
change it to:
"<verb> a bar below."

### RECOMMENDATION

`votingHowLine` (`src/public/pollCard.js`) sends the viewer to a bar in two sentences:  

- before a vote, on a grid card with a **More choices** row: "<Verb> one of the bars below. Then select …";  
- after a changeable vote, on the front: "To change your vote, <verb> one of the bars below. …".  

Word both "<verb> a bar below.", with <verb> "tap" or "click", and bring the tests, the generated `devScripts/VOTING-INSTRUCTIONS.md` and the documents in line.  
Earlier tasks (T081, T084, T086, T087) keep their wording as history.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-12-01 05:06.  
✅ Updated: `src/public/pollCard.js`, `tests/client-voting-instruction.test.ts`, `tests/client-wide-card.test.ts`, `devScripts/VOTING-INSTRUCTIONS.md` (regenerated; no "one of the bars" left), `README.md`, `spec.md`, `data-model.md`, `voting-instructions.md`, `contracts/ui.md` (V33, V46, V48, V49), `tasks.md` (T117).  

- `npx tsc --noEmit` passes;  
  the tests are not run, as the `Run Tests` box is empty.  

## TWEAK81 Voting Instructions In Poll Labels Font  
[X] Resolved  
[ ] Run Tests  

For readability when small, lets try changing the font of Voting Instructions.  

All Voting Instructions in all locations and devices,  
--crowdpoll-branding-poll-labels-font

### RECOMMENDATION

The Voting Instruction is drawn by two rules in `src/public/pollCard-m3.css`, both in the notes' serif (`--crowdpoll-notes-font`, Source Serif 4) today:  

- `.card-face .voting-instruction`: a card's front and voting face, in the grid and maximized, on every device;  
- `.maximized-instruction`: the maximized view's panel beside the card.  

Give the Voting Instruction its own face tokens in `src/public/m3-tokens.css`, as it already has its own line spacing (TWEAK71):  

- `--crowdpoll-voting-instruction-font:var(--crowdpoll-branding-poll-labels-font);` (Economica);  
- `--crowdpoll-voting-instruction-weight:400;`  
  the notes' 350 has no Economica face, which comes in 400 and 700 only;  
- `--crowdpoll-voting-instruction-tracking:0em;`  
  the notes' -0.025em suits the serif and would crowd a condensed face.  

Use them in both rules; the size, line spacing, clamp and box stay the notes'.  
Economica has no italic face, so the italic voted choice labels are slanted by the browser.  
To try another face later, change only `--crowdpoll-voting-instruction-font`.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-12-01 05:09.  
✅ Updated: `src/public/m3-tokens.css`, `src/public/pollCard-m3.css`, `tests/m3-assets.test.ts`, `contracts/ui.md` (V50), `tasks.md` (T118).  

- `npx tsc --noEmit` passes;  
  the tests are not run, as the `Run Tests` box is empty.  
- Before running them, note that `pollCard-m3.css` now carries `* 1.0em` and `* 0.75em` in the Voting Instruction's `--notes-line` and the maximized panel's line height, where `tests/m3-assets.test.ts` and `tests/client-maximized.test.ts` expect `* 1em`;  
  these are the developer's hand edits, left as they are.  

## TWEAK82 Voting Instructions In Labels Font  
[X] Resolved  
[ ] Run Tests  

The font change from TWEAK81 does look good.  
Let's try:  
--crowdpoll-branding-labels-font

### RECOMMENDATION

TWEAK81 gave the Voting Instruction its own face token, so this is a one-token change in `src/public/m3-tokens.css`:  
`--crowdpoll-voting-instruction-font:var(--crowdpoll-branding-labels-font);` (Carlito, the face of the read-more links and other labels).  

- Both rules that draw the Voting Instruction (`.card-face .voting-instruction` and `.maximized-instruction`) follow it, on every card, face and device.  
- Weight 400 and no tracking stay: Carlito also comes in 400 and 700 only, and is not condensed.  
- Carlito has no italic face either, so the italic voted choice labels are still slanted by the browser.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-12-01 05:13.  
✅ Updated: `src/public/m3-tokens.css`, `src/public/pollCard-m3.css` (comment), `tests/m3-assets.test.ts`, `contracts/ui.md` (V50), `tasks.md` (T119).  

- `npx tsc --noEmit` passes;  
  the tests are not run, as the `Run Tests` box is empty.  

## TWEAK83 Phone Read More Down 2px  
[X] Resolved  
[ ] Run Tests  

![alt text](image-35.png) 

### CLARIFICATIONS

The tweak holds only `image-35.png` (a phone grid card, "Brainstorm: Polling Website Name", with a More choices row), so what to change is not clear.  
What the picture shows that may be meant:  

- **A.** The Voting Instruction's clamp ends "… or more of the 20 choices…." with four dots:  
  the sentence's own period followed by the clamp's ellipsis.  
- **B.** The two "read more…" links differ:  
  plain green text on the notes, a filled green pill on the Voting Instruction.  
- **C.** The new Carlito face (TWEAK82) beside the notes' serif just above it.  
- **D.** Something else in the picture (the spacing, the bars, the add-own field, the foot).  

Q1: Which of these is the tweak about, and what should it look like instead?  
Please write the answer under this question and type "Next".  

A1 (from `image-36.png`, added by the developer): On phone devices, move the "read more" and "read less" down 2 px, on the notes and on the Voting Instruction.  

### RECOMMENDATION

The phone sheet `src/public/phone-card-m3.css` places both links 6px above their box's bottom edge:  

- `.card-face .poll-notes-more{ right:8px; bottom:6px; }` (the notes);  
- `.card-face .voting-instruction-more{ … right:8px; bottom:6px; }` (the Voting Instruction).  

"read less" is the same button with its other label, so it moves with them.  
Set both to `bottom:4px`, 2px lower, on phones only;  
the wider layouts keep their places.  

### ACCEPTED RECOMMENDATION

Implemented at once as the single recommendation: 2026-12-01 05:24.  
✅ Updated: `src/public/phone-card-m3.css`, `tests/client-poll-notes.test.ts`, `contracts/ui.md` (V51), `tasks.md` (T120).  

- `npx tsc --noEmit` passes;  
  the tests are not run, as the `Run Tests` box is empty.  

## TWEAK84 Shorter You Voted Sentence  
[X] Resolved  
[ ] Run Tests  

More Voting Instructions sentence tweaks:  

single choice · may change · without "More choices..." bar
Change:  
```
Voting Instructions: You have voted for "Maybe". To change your vote, click a bar below. Then change your selections followed by "Cast this vote". ... 
```
To:  
```
Voting Instructions: You voted: "Maybe". To change this, select a choice below, followed by "Cast this vote". ...
```

### RECOMMENDATION

Logged 2026-12-01 10:11.  
The "Change" text is the wording from before TWEAK79;  
since TWEAK79, a single-choice front where every bar is shown already reads `To change your vote, click a bar below. Then click "Cast this vote".`  
(a page still showing "change your selections" there is probably holding an older `pollCard.js` in its cache).  
The new sentence is built in `votingHowLine` (`src/public/pollCard.js`), voted-front branch.  

- **Option A** _(recommended)_: only the case named, a single-choice front with every bar shown.  
  - It reads `You voted: "Maybe". To change this, select a choice below, followed by "Cast this vote". You may change your vote any number of times until voting closes.`  
  - The multiple-choice front and the front with a More choices row keep `You have voted for … To change your vote, click a bar below. Then change your selection(s) followed by "Cast this vote".`  
    Their bar only opens the ballot, so "select a choice below" would not be true there.  
  - The panel and maximized lines (`You have voted for "Beta". Select one of the 3 choices to change your vote. …`) are unchanged.  
- **Option B**: Option A, plus the opening `You voted: …` on every voted line.  
  - That is the other fronts, the panel and the maximized view;  
    a Final-Vote poll's `You have already voted for …` would stay as it is.  
- **Option C**: Option A, plus the other two fronts in the same short form.  
  - Multiple-choice: `You voted: "Alpha" and "Gamma". To change this, click a bar below, then change your selections, followed by "Cast this vote".`  
  - With a More choices row: `… click a bar below, then change your selection, followed by "Cast this vote".`  

Every option updates `tests/client-voting-instruction.test.ts` (and `client-wide-card.test.ts` where its wording is asserted), `voting-instructions.md`, `data-model.md`, `spec.md` where the sentence is quoted, `contracts/ui.md` (V52), `tasks.md` (T121), and regenerates `devScripts/VOTING-INSTRUCTIONS.md`.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 10:14: **Option B**, chosen by the developer ("b").  
✅ `src/public/pollCard.js` `tests/client-voting-instruction.test.ts` `tests/client-wide-card.test.ts` `spec.md` `data-model.md` `voting-instructions.md` `contracts/ui.md` `tasks.md` `devScripts/VOTING-INSTRUCTIONS.md` Updated: 2026-12-01 10:14  

- `src/public/pollCard.js`:  
  - `votedForParts(poll, lead)` takes an optional lead, `': '` here (`' for '` stays the default);  
  - every changeable-vote line now opens `You voted: "A".` (or `You voted: "A" and "B".`, or `You voted.` when no recorded choice is left), on the front, the voting face, the panel and the maximized view;  
  - a single-choice front showing every bar reads `You voted: "Maybe". To change this, select a choice below, followed by "Cast this vote". You may change your vote any number of times until voting closes.`;  
  - the multiple-choice front and the front with a More choices row read `You voted: "Beta". To change your vote, click a bar below. Then change your selection(s) followed by "Cast this vote". …`;  
  - a Final-Vote poll keeps `You have already voted for "Beta". This poll does not allow a vote to be changed.`  
- Tests (written, not run: Run Tests is empty):  
  - `tests/client-voting-instruction.test.ts`: every voted expectation reworded;  
  - `tests/client-wide-card.test.ts`: the 37-choice voted front.  
- Artifacts:  
  - `spec.md` FR-013 and FR-030;  
  - `data-model.md` and `voting-instructions.md` row 4a, the maximized wording and the `<voted>` note;  
  - `contracts/ui.md` V52 added, V48 and V33 reworded;  
  - `tasks.md` T121;  
  - `devScripts/VOTING-INSTRUCTIONS.md` regenerated (190 entries, no "You have voted" left).  
- `npx tsc --noEmit` passes.  

## TWEAK85 Maximized Voted Sentence  
[X] Resolved  
[ ] Run Tests  

Change this:  
```
### OPEN · May vote, mouse · Single-Choice · Dynamic-Vote · voted for one choice · Front face · maximized card (phone)

> **Voting Instructions:** You have voted for "Beta". Select one of the 3 choices to change your vote. Then click "Cast this vote". Or click "Remove this vote" if you are removing your selection. ....
```

To:  
**Voting Instructions:** You voted: "Beta". To change your vote, <verb> one of the other choices, followed by "Cast this vote". Or <verb> "Remove this vote" if you are removing your selection. ...

### RECOMMENDATION

Logged 2026-12-01 10:18.  
The sentence is the maximized branch of `votingHowLine` (`src/public/pollCard.js`), used by the maximized card on a phone and by the panel beside a maximized card, on both faces.  
"One of the other choices" fits a single-choice poll, where the new vote replaces the old;  
on a multiple-choice poll the voter may keep the old choice and add others, so "other" would not be true there.  

- **Option A** _(recommended)_: single-choice polls only.  
  - It reads `You voted: "Beta". To change your vote, click one of the other choices, followed by "Cast this vote". Or click "Remove this vote" if you are removing your selection.` ("tap" on a touch device);  
  - the "Or … Remove this vote" sentence stays only on a Dynamic-Vote poll, as now;  
  - a multiple-choice poll keeps `You voted: "A" and "B". Select one or more of the 3 choices to change your vote. Then click "Cast this vote". …`.  
- **Option B**: Option A, plus a multiple-choice poll in the same form, without "other".  
  - It reads `You voted: "A" and "B". To change your vote, click one or more of the 3 choices, followed by "Cast this vote". Or click "Remove this vote" if you are removing your selection. You may select more than one choice. You may change your vote any number of times until voting closes.`  

Either option updates `tests/client-voting-instruction.test.ts` (and `client-maximized.test.ts` if it asserts the sentence), `spec.md` FR-030, `data-model.md`, `voting-instructions.md`, `contracts/ui.md` (V53), `tasks.md` (T122), and regenerates `devScripts/VOTING-INSTRUCTIONS.md`.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 10:30: **Option B**, chosen by the developer ("b").  
✅ `src/public/pollCard.js` `tests/client-voting-instruction.test.ts` `spec.md` `voting-instructions.md` `contracts/ui.md` `tasks.md` `devScripts/VOTING-INSTRUCTIONS.md` Updated: 2026-12-01 10:30  

- `src/public/pollCard.js` (`votingHowLine`, maximized branch: the panel and a phone's maximized card, both faces):  
  - single-choice: `You voted: "Beta". To change your vote, click one of the other choices, followed by "Cast this vote". Or click "Remove this vote" if you are removing your selection.`;  
  - multiple-choice: `You voted: "A" and "B". To change your vote, click one or more of the 3 choices, followed by "Cast this vote". Or click "Remove this vote" if you are removing your selection. You may select more than one choice. You may change your vote any number of times until voting closes.`;  
  - "tap" on a touch device;  
  the Remove sentence stays on Dynamic-Vote polls only;  
  the before-vote sentence is unchanged.  
- Tests (written, not run: Run Tests is empty): `tests/client-voting-instruction.test.ts`, the two maximized voted cases.  
- Artifacts:  
  - `spec.md` FR-030;  
  - `voting-instructions.md`, the maximized wording;  
  - `contracts/ui.md` V53;  
  - `tasks.md` T122;  
  - `devScripts/VOTING-INSTRUCTIONS.md` regenerated (190 entries).  
- `npx tsc --noEmit` passes.  

## TWEAK86 Floating Voting Instructions On Phones  
[X] Resolved  
[ ] Run Tests  

We are starting to TWEAK the Card Grid Poll Card on phone devices.  
On phones, the challenge is to make visible as many choices as possible. So that the Maximized view does not need to be used.  
We want to reduce the friction involved in getting the user to vote in many Polls.  

The first thing is to avoid using up space when the important "Voting Instructions" are displayed.  

Here is a challenging request.  
The image below shows a rough mockup of a floating "Voting Instructions" panel on a phone device,  
that appears when "read more..." is tapped.  

Initially, it appears just under the first line of the Poll Card title. 
It is as wide as the viewport.  
The entire Voting Instructions are rendered.  
There is an "X" close icon using:   
--crowdpoll-color-control  
--crowdpoll-color-on-control  

Below is a very rough mockup.  
The Poll Card A in the image is what is now implememented.  
B is a very rough mockup.  
![alt text](image-38.png)  

The user can press and drag the panel to move it around the viewport.   
However, the panel can never be moved above or below the Poll Card that it belongs to.
When the Voting Face is displayed without going to the Maximized View, 
the floating Voting Instructions panel remains visible.  
Its text will change to the Instructions that are specified for the Poll Grid Voting Instructions,  
since sometimes they are different than those for the Front.  

If the Maximized view is then displayed, the panel will close.  

If the user scolls down on the Poll Grid, the floating Voting Instructions panel will also scroll.  

### CLARIFICATIONS

Logged 2026-12-01 11:04.  
Grounded in `image-38.png` (A today, B the mockup), `syncVotingInstruction()` and the read more handler in `src/public/pollCard.js`, and `phone-card-m3.css` (phone layout: `max-width: 640px`; the instruction box clamps to 2 lines).  
Each question carries a proposed answer;  
"Accept" takes them all, or answer any by its number (e.g. "Q1 b").  

- **Q1 What stays in the card.**  
  - a _(proposed)_: the box stays as it is now, 2 lines with "read more...";  
    on a phone, "read more..." opens the floating panel instead of expanding the box, so the box never grows and there is no "read less" on a grid card.  
  - b: the box shrinks to 1 line ("Voting Instructions: …" + "read more...") to free one more line for choices.  
- **Q2 One panel at a time.**  
  - _(proposed)_ Opening another card's panel closes the first.  
- **Q3 Where it opens.**  
  - _(proposed)_ Its top edge at the bottom of the title's first line;  
    as wide as the viewport (edge to edge, past the card's margins), as in B.  
- **Q4 Dragging.**  
  - _(proposed)_ Press anywhere on the panel except the X and drag;  
    it moves up and down only (it is already full width);  
    its top never goes above the card's top and its bottom never below the card's bottom.  
  - It is placed inside the card's box, so scrolling the grid carries it with its card, and it keeps its dragged place when the card flips.  
- **Q5 What closes it.**  
  - _(proposed)_ The X;  
    maximizing the card (including a phone ballot that opens maximized);  
    the card leaving the page (tab change, poll removed).  
  - Tapping elsewhere, voting, flipping the card and scrolling do not close it;  
    its text follows the face shown (grid front or grid voting face) and every change of the vote.  
- **Q6 Its look.**  
  - _(proposed)_ The instruction box's surface, font and size, with a shadow (`--md-sys-elevation`) so it reads as floating;  
    the X is a round 24px button in `--crowdpoll-color-control` with an `--crowdpoll-color-on-control` cross, top right, as in B;  
    it passes under the fixed header and tab bar.  
- **Q7 Scope.**  
  - _(proposed)_ Phones only (grid cards at ≤ 640px);  
    tablets, desktops, the maximized view and the notes' read more are unchanged.  

**Answers** (2026-12-01 11:15): Q1 b;  
Q2 to Q7 yes, as proposed.  

### RECOMMENDATION

Logged 2026-12-01 11:04.  
With the proposed answers:  

- `src/public/pollCard.js`:  
  - a `.voting-instruction-float` element per card, a sibling of `.card-flip` inside `.card-viewport` (outside the 3D flip, so it does not turn with the card), built from DOM nodes like the box (no `innerHTML`);  
  - on a phone, the box's "read more..." opens it, filled by `votingInstructionSentences(poll, viewer, face, place)` for the face shown, the same text the grid box would show;  
  - `syncVotingInstruction()` refreshes it;  
    the existing `cardFlip` class observer re-fills it on a flip;  
  - pointer events (`pointerdown` / `pointermove` / `pointerup`, with `setPointerCapture`) set its `top`, clamped to the card;  
    `touch-action:none` on it so the drag does not scroll the page;  
  - closed by its X, by `setMaximized(true)`, and when a newer panel opens (a module-level "open panel" reference).  
- `src/public/phone-card-m3.css`:  
  - the panel's position, width (`100vw`, offset to the viewport's left), surface, padding, shadow and z-index, and the X button, using tokens only.  
- Tests (written, not run: Run Tests is empty):  
  - a new `tests/client-voting-instruction-float.test.ts` (jsdom, phone `matchMedia`): read more opens it with the full text;  
    the box does not expand;  
    the X and maximizing close it;  
    a second card's panel closes the first;  
    a flip changes its text to the voting face's;  
    a drag is clamped to the card;  
  - `m3-assets.test.ts`: the new rules use tokens only.  
- Artifacts: `spec.md` (a new FR), `contracts/ui.md` (V54), `tasks.md` (T123), `data-model.md` (the panel's state), `README.md` (phones).  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 11:15: the recommendation, with the developer's answers (Q1 b, Q2 to Q7 as proposed).  
✅ `src/public/pollCard.js` `src/public/phone-card-m3.css` `tests/client-voting-instruction-float.test.ts` `spec.md` `data-model.md` `contracts/ui.md` `tasks.md` `README.md` Updated: 2026-12-01 11:15  

- `src/public/pollCard.js`:  
  - on a phone, a grid card's "read more..." opens the floating panel instead of expanding the box (Q1 b: no "read less" there);  
  - the panel `.voting-instruction-float` (role dialog) is built from DOM nodes in the card's `.card-viewport`, outside `.card-flip`, so it scrolls with the card and does not turn with it;  
  - it opens edge to edge across the viewport (`left` and `width` set from the viewport), its top just under the title's first line;  
  - pointer drag moves it up and down, clamped between the card's top and bottom, and it keeps its place across flips;  
  - its text is the grid instruction of the face shown, refreshed by `syncVotingInstruction()` and on every flip, so it follows the vote;  
  - its X, `setMaximized(true)`, `unmount()`, a resize out of the phone layout, or another card's panel (one open per page) closes it.  
- `src/public/phone-card-m3.css`:  
  - a grid card's instruction box clamps to one line;  
  - the panel: the box's surface, face and size, `--md-sys-elevation-3` shadow, `touch-action:none`, under the fixed header;  
  - the X: a round 24px button in `--crowdpoll-color-control` with an `--crowdpoll-color-on-control` cross, top right, with a 48px touch target.  
- Tests (written, not run: Run Tests is empty): new `tests/client-voting-instruction-float.test.ts`:  
  - read more opens the whole text without expanding the box;  
  - the X and maximizing close it;  
  - one panel at a time;  
  - flip and vote change its text;  
  - the drag is clamped;  
  - outside the phone layout read more still expands the box;  
  - the CSS clamp and the X's colours.  
  The flip case returns early if the phone's `showVoteFace` maximizes instead of flipping;  
  check it when the suite runs.  
- Artifacts: `spec.md` FR-035;  
  `data-model.md` (box and panel state);  
  `contracts/ui.md` V54;  
  `tasks.md` T123;  
  `README.md` (Voting Instructions on phones).  
- `npx tsc --noEmit` passes;  
  not yet seen on a real phone.  

## TWEAK87 One Line Card Foot With Bullets  
[X] Resolved  
[ ] Run Tests  

The bottom area of a Poll Card on all devices,  
will now be rendered as follows: 
Each element will be used to assemble one continuous line of text (wrapping if necessary)  
with each element separated by a standard bullet (&bull; or &#8226;)  
The current colors, font, bold, italicized etc. will be used.   
This allows the elements to use up less space. Only as much space as is needed will be used.  
On the phone device especially, this will allow the Poll Card to have less height. 

### RECOMMENDATION

Logged 2026-12-01 11:19.  
Heading completed: "## TWEAK87 <short title here>" → "## TWEAK87 One Line Card Foot With Bullets".  
The foot (`.card-foot` on the front) holds, in order, the vote count (`.poll-totals`), "You voted" (`.poll-voted`) or the vote notice (`.poll-vote-notice`), and why the poll is listed (`.poll-listed-because`);  
today the first three share a flex row (count left, the rest right) and the reason takes its own right-aligned line, and on a phone they are cut with an ellipsis.  
One resolution: run them inline, left-aligned, wrapping only when needed, with a bullet before every shown part after the first, on every device.  
Implemented at once, as the only recommendation.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 11:19: the recommendation.  
✅ `src/public/pollCard.js` `src/public/pollCard-m3.css` `src/public/phone-card-m3.css` `tests/client-card-foot.test.ts` `spec.md` `contracts/ui.md` `tasks.md` `README.md` Updated: 2026-12-01 11:19  

- `src/public/pollCard-m3.css`:  
  - `.card-foot-row` is `display:contents`, so the four parts flow as one paragraph in `.card-foot`;  
  - the parts are inline, left-aligned and free to wrap; a hidden part, or an empty count, takes no room;  
  - `.is-foot-follower::before` draws the bullet (`\2022`), upright, 0.4em each side;  
  - each part keeps its own colour, face, weight and italics.  
- `src/public/phone-card-m3.css`: the phone's `nowrap`, `overflow:hidden` and ellipsis on the foot are gone, and the row's flex rule with them.  
- `src/public/pollCard.js`: `markFootFollowers()`, run by a MutationObserver on the front's foot, marks every shown, non-empty part after the first `.is-foot-follower`.  
- Tests (written, not run: Run Tests is empty): new `tests/client-card-foot.test.ts`:  
  - the bullets follow parts being shown, hidden and emptied, wide and on a phone;  
  - the CSS runs the parts inline with the bullet, and the phone has no ellipsis.  
- Artifacts: `spec.md` FR-036;  
  `contracts/ui.md` V55;  
  `tasks.md` T124;  
  `README.md` (the card's foot).  
- A private poll's "You voted · Private" keeps its own middle dot inside the "You voted" text;  
  say if it should become a bullet too.  
- `npx tsc --noEmit` passes.  

## TWEAK88 Floating Panel Hides The Box, Tan Question Mark  
[X] Resolved  
[ ] Run Tests  

Following up on TWEAK86, the floating Voting instructions:  
When the floating panel appears, hide the underlying Voting instructions.  
It appeara a bit confusing when there are 2 Voting Instructions visible.  

Let's try changing the color of the (?) on both types of voting instructions to:  
  --crowdpoll-color-alternate-control:var(--crowdpoll-tan-light);
  --crowdpoll-color-on-alternate-control 


Styling for the floating panel:  
- move the X to the right so that the margin to the right is the same as the margin above  
- extend the text on line 3,4... to the right with the same margin as the X  
- extend the text on the left to have the same margin as the text on the right  

![alt text](image-39.png)


### RECOMMENDATION

Logged 2026-12-01 11:37.  
Grounded in `image-39.png`, `openInstructionFloat()` / `fillInstructionFloat()` in `src/public/pollCard.js` and the TWEAK86 rules in `src/public/phone-card-m3.css`.  

- `src/public/phone-card-m3.css`:  
  - `.card-viewport.has-instruction-float .card-face .voting-instruction{ visibility:hidden; }`, so the card's one-line box is hidden while the panel is open but keeps its space (the choices do not jump);  
  - the panel's padding becomes `8px 6px`, so the text's left margin equals its right margin;  
  - the X moves to `top:6px; right:6px`, the same margin on its right as above it;  
  - a `::before` float on `.voting-instruction-float-text` (right, 28px wide, as tall as the X reaches below the text's top) keeps the first lines clear of the X;  
    the lines below it run out to the 6px right margin.  
- The (?) of every Voting Instruction (the card's box, the maximized instruction and the panel):  
  the circle in `--crowdpoll-color-alternate-control` and the question mark in `--crowdpoll-color-on-alternate-control` (black on the light tan, 14.10:1), by setting `color` and a local `--paper` on `.voting-instruction-icon` in `pollCard-m3.css` and `phone-card-m3.css`.  
- `devScripts/COLOR-CONTRAST.md`: a dated note that the (?) circle is decoration beside its "Voting Instructions:" label, so no Required pair for the circle on the notes surface.  
- Tests (written, not run: Run Tests is empty), `tests/client-voting-instruction-float.test.ts`:  
  - opening the panel marks the viewport `has-instruction-float` and the CSS hides the box with `visibility:hidden`;  
  - the panel's padding, the X's `right:6px`, the text's float, and the icon colours in all three rules.  
- Artifacts: `spec.md` FR-035, `contracts/ui.md` V54, `tasks.md` T125.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 11:38: the recommendation.  
✅ `src/public/phone-card-m3.css` `src/public/pollCard-m3.css` `tests/client-voting-instruction-float.test.ts` `spec.md` `contracts/ui.md` `tasks.md` `devScripts/COLOR-CONTRAST.md` Updated: 2026-12-01 11:38  

- `src/public/phone-card-m3.css`:  
  - `.card-viewport.has-instruction-float .card-face .voting-instruction{ visibility:hidden; }`: the card's box is hidden under the open panel and keeps its space;  
  - the panel's padding `8px 6px` (equal left and right margins);  
  - the X at `top:6px; right:6px`;  
  - `.voting-instruction-float-text::before`, a 28px × 22px right float, keeps the lines beside the X clear of it;  
    the lines below it run out to the 6px right margin;  
  - the panel's (?) in the alternate control colours.  
- `src/public/pollCard-m3.css`: the box's and the maximized instruction's (?) in `--crowdpoll-color-alternate-control` with an `--crowdpoll-color-on-alternate-control` question mark (a local `--paper` on the icon, which the SVG's mark reads).  
- Tests (written, not run: Run Tests is empty), `tests/client-voting-instruction-float.test.ts`:  
  - the CSS hides the box under the panel, the padding, the X's margins and the text's float;  
  - all three icon rules use the alternate control colours and no green;  
  - the viewport's `has-instruction-float` is set on open and removed by the X.  
- Artifacts: `spec.md` FR-035;  
  `contracts/ui.md` V54;  
  `tasks.md` T125;  
  `devScripts/COLOR-CONTRAST.md` (a dated change-log note: the circle is decoration, the mark is 14.10:1).  
- `npx tsc --noEmit` passes;  
  the 22px float height matches the X's reach below the text's top, so check on a phone that only the lines beside the X are shortened.  

## TWEAK89 Who May Vote Or View Sentences  
[X] Resolved  
[ ] Run Tests  

Change:  
Anybody may vote in this poll.  
TO:
This is a Public Poll: anybody can vote in or view this poll.

Change:
This is a Private Poll: only those who have been sent the link may vote in this poll.
To:
This is a Private Poll: only those who have been sent the link may vote in or view this poll.

Change:
Only the people you invite may vote in this poll.
To:
This is a Private Poll: only people you invite may vote in or view this poll.

Change:
You have been invited to vote in this poll.
To:
This is a Private Poll: you have been invited. Only people who have been invited may vote in or view this poll. 



### RECOMMENDATION

Logged 2026-12-01 11:43.  
Grounded in `votingWhoLine()` in `src/public/pollCard.js`, FR-011, V47, the who table of `data-model.md` and `voting-instructions.md` §4.  

- `src/public/pollCard.js` `votingWhoLine()`: the four sentences, word for word as written above:  
  - public: "This is a Public Poll: anybody can vote in or view this poll."  
  - private, by link: "This is a Private Poll: only those who have been sent the link may vote in or view this poll."  
  - invitation-only, the creator: "This is a Private Poll: only people you invite may vote in or view this poll."  
  - invitation-only, anyone else: "This is a Private Poll: you have been invited. Only people who have been invited may vote in or view this poll."  
- `ENV_DEFAULT_LINK_PREVIEW_MESSAGE`'s default ("You have been invited to vote in this poll.", the shared link's preview text) is a different setting and stays as it is.  
- `devScripts/VOTING-INSTRUCTIONS.md` regenerated with `npm run voting-instructions` (it reads `pollCard.js`).  
- Tests (written, not run: Run Tests is empty):  
  - `tests/client-voting-instruction.test.ts`: every expected who sentence;  
  - `tests/voting-instructions-script.test.ts`: "lists every who sentence".  
- Artifacts: `spec.md` FR-011, `contracts/ui.md` V47, `data-model.md` (the who table), `voting-instructions.md` (§4 and the test map), `tasks.md` T126.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 11:43: the recommendation.  
✅ `src/public/pollCard.js` `tests/client-voting-instruction.test.ts` `tests/voting-instructions-script.test.ts` `devScripts/VOTING-INSTRUCTIONS.md` `spec.md` `contracts/ui.md` `data-model.md` `voting-instructions.md` `tasks.md` Updated: 2026-12-01 11:43  

- `src/public/pollCard.js` `votingWhoLine()`: the four who sentences, word for word as the tweak asks.  
- `devScripts/VOTING-INSTRUCTIONS.md` regenerated (`npm run voting-instructions`, 190 Voting Instructions);  
  no old sentence remains.  
- `ENV_DEFAULT_LINK_PREVIEW_MESSAGE`'s default, the shared link's preview text, is unchanged.  
- Tests (updated, not run: Run Tests is empty):  
  - `tests/client-voting-instruction.test.ts`: every expected who sentence;  
  - `tests/voting-instructions-script.test.ts`: "lists every who sentence", and the committed-file comparison now matches the regenerated file.  
- Artifacts: `spec.md` FR-011;  
  `contracts/ui.md` V47;  
  `data-model.md` (the who table);  
  `voting-instructions.md` (§4 and its test map);  
  `tasks.md` T126.  
- `npx tsc --noEmit` passes.  

## TWEAK90 Wider Gap Left Of The Float X  
[X] Resolved  
[ ] Run Tests  

For the floating Voting Instructions panel,  
add 20px of margin to the left of the "X"

### RECOMMENDATION

Logged 2026-12-01 11:45.  
Grounded in TWEAK88's `.voting-instruction-float-text::before` in `src/public/phone-card-m3.css`: a right float 28px wide (the 24px X plus a 4px gap) that the lines beside the X stop at.  

- `src/public/phone-card-m3.css`: the float's width becomes 44px (the 24px X plus a 20px gap), so the lines beside the X end 20px to its left;  
  the X itself and the lines below it are unchanged.  
- Tests (written, not run: Run Tests is empty): `tests/client-voting-instruction-float.test.ts` asserts `width:44px;` in the float rule.  
- Artifacts: `contracts/ui.md` V54 (the 20px gap), `tasks.md` T127.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 11:45: the recommendation.  
✅ `src/public/phone-card-m3.css` `tests/client-voting-instruction-float.test.ts` `contracts/ui.md` `tasks.md` Updated: 2026-12-01 11:45  

- `src/public/phone-card-m3.css`: `.voting-instruction-float-text::before` is 44px wide (was 28px), so the lines beside the X end 20px to its left.  
- Tests (written, not run: Run Tests is empty): `tests/client-voting-instruction-float.test.ts` asserts `width:44px;`.  
- Artifacts: `contracts/ui.md` V54;  
  `tasks.md` T127.  
- CSS only, so no type-check was needed.  

## TWEAK91 Phone Box Back To One And A Half Lines  
[X] Resolved  
[ ] Run Tests  

For the Voting Instructions with "read more..."  
we want to keep the 1.5 lines of text as before .

### RECOMMENDATION

Logged 2026-12-01 11:47.  
Grounded in TWEAK86 (Q1 b clamped a phone grid card's box to one line) and the box's shared rules in `src/public/pollCard-m3.css`: two clamped lines, the last cut to half its width (`is-clipped`, `.voting-instruction-cut`) with "read more..." in the freed half, i.e. the 1.5 lines shown before TWEAK86.  

- `src/public/phone-card-m3.css`: remove the TWEAK86 `line-clamp:1` rule, so the phone grid box shows the 1.5 lines again;  
  "read more..." still opens the floating panel (no change in `pollCard.js`), and the box still never expands on a phone.  
- Tests (written, not run: Run Tests is empty): `tests/client-voting-instruction-float.test.ts`: the CSS test now asserts that `phone-card-m3.css` no longer clamps the box (`line-clamp:1` absent), and its title and the file header say 1.5 lines.  
- Artifacts: `spec.md` FR-035, `contracts/ui.md` V54, `data-model.md`, `README.md`, `tasks.md` T128.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 11:47: the recommendation.  
✅ `src/public/phone-card-m3.css` `tests/client-voting-instruction-float.test.ts` `spec.md` `contracts/ui.md` `data-model.md` `README.md` `tasks.md` Updated: 2026-12-01 11:47  

- `src/public/phone-card-m3.css`: the TWEAK86 `line-clamp:1` rule is removed;  
  a phone grid card's box shows the shared 1.5 lines again (two lines, the second cut to half with "read more..." beside it);  
  read more still opens the floating panel, and the box still never expands on a phone.  
- Tests (written, not run: Run Tests is empty): `tests/client-voting-instruction-float.test.ts`:  
  the CSS test asserts no `line-clamp:1` in `phone-card-m3.css` and the half-line cut in `pollCard-m3.css`;  
  its title and the file header say 1.5 lines.  
- Artifacts: `spec.md` FR-035;  
  `contracts/ui.md` V54;  
  `data-model.md`;  
  `README.md` (a line and a half on a phone);  
  `tasks.md` T128.  
- CSS only, so no type-check was needed.  

## TWEAK92 Bold Words In The Voting Instructions  
[X] Resolved  
[ ] Run Tests  

In the Voting Instructions,  
I would like some word made bold:  
- Cast this vote
- Cast these votes
- Private Poll
- when "may vote in" is in the text, bold the word "vote"
- view



### RECOMMENDATION

Logged 2026-12-01 11:52.  
Grounded in the three places `src/public/pollCard.js` turns a Voting Instruction's parts into DOM nodes (the card's box in `syncVotingInstruction()`, the maximized panel in `writeInstructionPanel()`, the phone's floating panel in `fillInstructionFloat()`), each making a text node of a string part and an `em` of a choice label.  

- `src/public/pollCard.js`: one module-level `instructionTextNodes(text)` that splits a string part on `/Cast these votes|Cast this vote|Private Poll|\bview\b|(?<=\bmay )vote(?= in\b)/g` and wraps each match in `<strong class="voting-instruction-bold">`, still built from DOM nodes (no `innerHTML`);  
  the three builders use it for string parts;  
  a choice label (`em`) is never searched, so a choice named "view" stays as it is.  
- Taken literally: "vote" is bold only after "may" and before "in" (the private polls);  
  the public poll's "anybody can vote in or view" bolds only "view".  
  "Cast this vote" is bolded inside its quotes.  
- The wording and `devScripts/VOTING-INSTRUCTIONS.md` (plain text) are unchanged.  
- Tests (written, not run: Run Tests is empty), `tests/client-voting-instruction.test.ts`:  
  the box's bold words for a private by-link poll ("Private Poll", "vote", "view") and for a single-choice open poll ("Cast this vote");  
  a multiple-choice poll's "Cast these votes";  
  the public poll bolds "view" but not "vote";  
  the maximized panel and the floating panel carry the same `strong`s.  
- Artifacts: `spec.md` (FR-011/FR-012 note), `contracts/ui.md` (V56), `tasks.md` T129.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 11:53: the recommendation.  
✅ `src/public/pollCard.js` `tests/client-voting-instruction.test.ts` `tests/client-maximized.test.ts` `tests/client-voting-instruction-float.test.ts` `spec.md` `contracts/ui.md` `tasks.md` Updated: 2026-12-01 11:53  

- `src/public/pollCard.js`: a module-level `INSTRUCTION_BOLD` pattern and `instructionTextNodes(text)`, which return a string part as text nodes with each bold word in `strong.voting-instruction-bold` (no `innerHTML`);  
  the box (`syncVotingInstruction()`), the maximized panel (`writeInstructionPanel()`) and the floating panel (`fillInstructionFloat()`) use it;  
  choice labels are not searched.  
- Bold: "Cast this vote", "Cast these votes", "Private Poll", "vote" only in "may vote in", and "view".  
  The public poll's "anybody can vote in or view" bolds only "view", as the tweak is worded;  
  say if its "vote" should be bold too.  
- No CSS was needed (`strong` is bold);  
  the wording and `devScripts/VOTING-INSTRUCTIONS.md` are unchanged.  
- Tests (written, not run: Run Tests is empty):  
  - `tests/client-voting-instruction.test.ts`: the bold words of a public single-choice and a private multiple-choice poll, the line's text unchanged, and a choice named "view" not bolded;  
  - `tests/client-maximized.test.ts`: the panel bolds "Cast this vote";  
  - `tests/client-voting-instruction-float.test.ts`: the floating panel bolds the same words as the box.  
- Artifacts: `spec.md` FR-011 (a note covering every Voting Instruction);  
  `contracts/ui.md` V56;  
  `tasks.md` T129.  
- `npx tsc --noEmit` passes.  

## TWEAK93 Public Poll Anybody May Vote  
[X] Resolved  
[ ] Run Tests  

Follow up to TWEAK92:  
```
  the public poll's "anybody can vote in or view" bolds only "view". 
```  

Change the wording to:  
"anybody may vote in or view"  
this will make "vote" bold after "may" and before "in", consistent with the private polls.

### RECOMMENDATION

Logged 2026-12-01 12:03.  
Grounded in `votingWhoLine()` in `src/public/pollCard.js` and TWEAK92's `INSTRUCTION_BOLD` (`(?<=\bmay )vote(?= in\b)`).  

- `src/public/pollCard.js`: the public sentence becomes "This is a Public Poll: anybody may vote in or view this poll.", so its "vote" is bold like the private polls';  
  the bold pattern is unchanged.  
- `devScripts/VOTING-INSTRUCTIONS.md` regenerated (`npm run voting-instructions`).  
- Tests (written, not run: Run Tests is empty): `tests/client-voting-instruction.test.ts` (the who sentences, the card's lines, and the public poll's bold words now "Cast this vote", "vote", "view") and `tests/voting-instructions-script.test.ts`.  
- Artifacts: `spec.md` FR-011 (and its TWEAK92 note), `data-model.md`, `voting-instructions.md`, `tasks.md` T130.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 12:03: the recommendation.  
✅ `src/public/pollCard.js` `devScripts/VOTING-INSTRUCTIONS.md` `tests/client-voting-instruction.test.ts` `tests/voting-instructions-script.test.ts` `spec.md` `data-model.md` `voting-instructions.md` `tasks.md` Updated: 2026-12-01 12:03  

- `src/public/pollCard.js` `votingWhoLine()`: "This is a Public Poll: anybody may vote in or view this poll.";  
  its "vote" is now bold through TWEAK92's unchanged pattern.  
- `devScripts/VOTING-INSTRUCTIONS.md` regenerated (190 Voting Instructions);  
  no "anybody can vote" remains.  
- Tests (updated, not run: Run Tests is empty):  
  - `tests/client-voting-instruction.test.ts`: the public who sentence and the card's lines, and the public poll's bold words "Cast this vote", "vote", "view";  
  - `tests/voting-instructions-script.test.ts`: the who sentences.  
- Artifacts: `spec.md` FR-011;  
  `data-model.md`;  
  `voting-instructions.md`;  
  `tasks.md` T130 (T126 keeps its record of TWEAK89's wording).  
- `npx tsc --noEmit` passes.  

## TWEAK94 Narrower Side Space For Front Notes And Instructions  
[X] Resolved  
[ ] Run Tests  

Reduce the left and right padding by 8px,  
of non-floating Voting Instructions that appear on the front of a Poll Card.  

Do the same for poll-notes that appear on the front of a Poll Card.  

This applies to all devices. 

### RECOMMENDATION

Logged 2026-12-01 12:11.  
Grounded in `src/public/pollCard-m3.css` and `src/public/phone-card-m3.css`:  
the card face has `padding-left:20px; padding-right:20px` (line 44);  
`.card-face .poll-notes` and `.card-face .voting-instruction` have `padding:5px 0 5px 14px` (phone `6px 0 6px 16px`), so their text already runs to the box's right edge (right padding 0);  
"read more..." sits `right:8px` inside the box.  
"Left and right" therefore fits two readings:  

- **Option A (recommended): the space beside the box.**  
  The front's notes and Voting Instruction boxes reach 8px further out on each side (`margin-left:-8px; margin-right:-8px` on `.card-front .poll-notes` and `.card-front .voting-instruction`), so each box is 16px wider and sits 12px from the card's edge instead of 20px;  
  the text keeps its padding inside the box.  
  - Pros: the only reading where both the left and the right change;  
    the text line gains 16px.  
  - Cons: the boxes no longer line up with the title and the choice bars (still 20px in).  
- **Option B: the box's own inner padding.**  
  The left padding drops 8px (`14px` → `6px`; phone `16px` → `8px`) on the front's two boxes;  
  the right padding is already 0 and stays so.  
  - Pros: the boxes keep their place, aligned with the title and the bars;  
    the text gains 8px.  
  - Cons: only the left changes;  
    the text starts 6px from the box's rounded edge.  
- Either way: the front face only, on every device (the voting face's box and the floating panel unchanged);  
  tests (written, not run: Run Tests is empty) in `tests/client-poll-notes.test.ts` and `tests/client-voting-instruction.test.ts` assert the new rules;  
  artifacts `contracts/ui.md` (V57) and `tasks.md` T131.  

Recommended: A.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 12:13: Option A, chosen by the developer.  
✅ `src/public/pollCard-m3.css` `src/public/phone-card-m3.css` `tests/client-voting-instruction.test.ts` `contracts/ui.md` `tasks.md` Updated: 2026-12-01 12:13  

- `src/public/pollCard-m3.css`: `.card-front :is(.poll-notes, .voting-instruction){ margin-left:-8px; margin-right:-8px; }`;  
  each front box is 16px wider and sits 12px from the card's edge;  
  its inner padding and "read more..." are unchanged.  
- `src/public/phone-card-m3.css`: the phone's notes rule sets `margin:0 0 8px` with a stronger selector, so a matching front-only rule repeats the -8px sides after it.  
- The voting face's box, the maximized panel and the floating panel are unchanged.  
- Tests (written, not run: Run Tests is empty): `tests/client-voting-instruction.test.ts` (the box CSS test) asserts both rules.  
- Artifacts: `contracts/ui.md` V57;  
  `tasks.md` T131.  
- CSS only, so no type-check was needed.  

## TWEAK95 Phone Maximized Back Arrow And Card Top Gap  
[X] Resolved  
[ ] Run Tests  

![alt text](image-40.png)  


### RECOMMENDATION

Logged 2026-12-01 12:27.  
Grounded in `image-40.png` (the maximized view on a phone) and the phone rules:  
the back arrow is `.tab-bar-wrap .maximized-back-bar .maximized-back{ position:relative; top:2px; }` in `src/public/phone-m3.css`;  
the maximized card starts at the top of `.maximized-card-grid`, whose phone rule in `src/public/phone-card-m3.css` is `padding-top:0`.  

- `src/public/phone-m3.css`: the arrow's `top:2px` becomes `top:6px` (4px down).  
- `src/public/phone-card-m3.css`: `.maximized-card-grid{ display:block; padding-top:12px; }`, 12px more between the tab bar and the card's top, on phones only and in the maximized view only.  
- Tests (written, not run: Run Tests is empty): `tests/phone-sheets.test.ts` asserts both declarations.  
- Artifacts: `contracts/ui.md` (V58), `tasks.md` T132.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 12:27: the recommendation.  
✅ `src/public/phone-m3.css` `src/public/phone-card-m3.css` `tests/phone-sheets.test.ts` `contracts/ui.md` `tasks.md` Updated: 2026-12-01 12:27  

- `src/public/phone-m3.css`: the maximized view's back arrow is `top:6px` (was `2px`), 4px lower.  
- `src/public/phone-card-m3.css`: `.maximized-card-grid` is `padding-top:12px` (was `0`), 12px more above the maximized card;  
  phones only, maximized view only.  
- Tests (written, not run: Run Tests is empty): `tests/phone-sheets.test.ts`, a new "the maximized view on a phone (TWEAK95)" case asserting both declarations.  
- Artifacts: `contracts/ui.md` V58;  
  `tasks.md` T132.  
- CSS only, so no type-check was needed;  
  not yet seen on a phone.  

## TWEAK96 TWEAK94 As Option B  
[X] Resolved  
[ ] Run Tests  

For TWEAK94,    
I meant to select option B.

### RECOMMENDATION

Logged 2026-12-01 12:32.  
Grounded in TWEAK94's Option B and the rules TWEAK94 added.  

- Undo Option A: remove `.card-front :is(.poll-notes, .voting-instruction){ margin-left:-8px; margin-right:-8px; }` from `src/public/pollCard-m3.css` and the phone notes margin rule from `src/public/phone-card-m3.css`;  
  the boxes are back in line with the title and the bars.  
- Option B, the front face on every device:  
  - `src/public/pollCard-m3.css`: `.card-front :is(.poll-notes, .voting-instruction){ padding-left:6px; }` (was 14px);  
  - `src/public/phone-card-m3.css`: the front's notes and Voting Instruction `padding-left:8px` (was 16px), after the phone's own padding rules;  
  - the right padding is already 0 and stays so;  
    the voting face's box and the floating panel are unchanged.  
- Tests (written, not run: Run Tests is empty): `tests/client-voting-instruction.test.ts` (the box CSS test) asserts the padding rules and that the -8px margins are gone.  
- Artifacts: `contracts/ui.md` V57 rewritten, `tasks.md` T133 (T131 keeps its record).  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 12:33: the recommendation (TWEAK94's Option B in place of Option A).  
✅ `src/public/pollCard-m3.css` `src/public/phone-card-m3.css` `tests/client-voting-instruction.test.ts` `contracts/ui.md` `tasks.md` Updated: 2026-12-01 12:33  

- Option A removed: no -8px margins remain;  
  the front boxes line up with the title and the bars again.  
- `src/public/pollCard-m3.css`: `.card-front :is(.poll-notes, .voting-instruction){ padding-left:6px; }` (was 14px).  
- `src/public/phone-card-m3.css`: the front's notes and Voting Instruction `padding-left:8px` (was 16px), after the phone's own padding rules.  
- The right padding stays 0;  
  the voting face's box and the floating panel are unchanged.  
- Tests (written, not run: Run Tests is empty): `tests/client-voting-instruction.test.ts` asserts both padding rules and no -8px margin.  
- Artifacts: `contracts/ui.md` V57 rewritten;  
  `tasks.md` T133.  
- CSS only, so no type-check was needed.  

## TWEAK97 Bold Vote And View Not Shown  
[X] Resolved  
[ ] Run Tests  


Should the Voting Instructions have the words "vote" and "view" in bold, in the last sentence? 

![alt text](image-41.png)  

### RECOMMENDATION

Logged 2026-12-01 12:41.  
Yes: TWEAK92 (and TWEAK93) meant "vote" and "view" to be bold there.  
They are not because of a defect in TWEAK92's implementation: `INSTRUCTION_BOLD` at `src/public/pollCard.js:915` holds literal backspace characters (0x08) where the pattern should have the word boundary `\b`, so `\bview\b` and `(?<=\bmay )vote(?= in\b)` never match, while "Cast this vote" and "Private Poll" (no `\b`) do.  

- `src/public/pollCard.js`: replace the three backspace characters with `\b`, giving `/Cast these votes|Cast this vote|Private Poll|\bview\b|(?<=\bmay )vote(?= in\b)/g`;  
  checked in Node against the private sentence: Private Poll, vote, view.  
- Tests: TWEAK92's tests in `tests/client-voting-instruction.test.ts` and `tests/client-voting-instruction-float.test.ts` already expect "vote" and "view" (they would have failed; they were not run);  
  add a source check that the pattern holds no control character (written, not run: Run Tests is empty).  
- Artifacts: none needed (V56 and FR-011 already describe the intended pattern);  
  `tasks.md` T134.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 12:42: the recommendation.  
✅ `src/public/pollCard.js` `tests/client-voting-instruction.test.ts` `contracts/ui.md` `tasks.md` Updated: 2026-12-01 12:42  

- Yes, "vote" and "view" should be bold there;  
  TWEAK92's pattern had backspace characters (0x08) in place of its four `\b` word boundaries, so only "Cast this vote", "Cast these votes" and "Private Poll" were ever bolded.  
- `src/public/pollCard.js` line 915: the four characters replaced by `\b`;  
  the file now holds no control character.  
- `contracts/ui.md` V56: the same four characters in the documented pattern, repaired.  
- Tests (written, not run: Run Tests is empty):  
  - `tests/client-voting-instruction.test.ts`: a new check that `pollCard.js` holds no control character and holds the pattern with `\b`;  
  - TWEAK92's bold tests (box, maximized panel, floating panel) already expect "vote" and "view";  
    they would have failed before this fix.  
- Artifacts: `tasks.md` T134.  

## TWEAK98 Keep The Box, Panel Bottom On Its Bottom  
[X] Resolved  
[ ] Run Tests  

I need to backtrack on my requirement to have the initial Voting Instructions (with "read more..." link),  
be hidden when the floating panel is displayed.  

I will keep it in place, but have the bottom of the floating panel line up with the bottom of the fixed Voting Instructions.  


### RECOMMENDATION

Logged 2026-12-01 12:49.  
Grounded in TWEAK88's hiding rule in `src/public/phone-card-m3.css` and `openInstructionFloat()` / `titleFirstLineBottom()` in `src/public/pollCard.js`.  

- `src/public/phone-card-m3.css`: remove `.card-viewport.has-instruction-float .card-face .voting-instruction{ visibility:hidden; }`, so the box stays shown under the open panel;  
  `.has-instruction-float` stays (it raises the card above the cards below).  
- `src/public/pollCard.js`: `titleFirstLineBottom()` becomes `instructionBoxBottom()`, the bottom of the shown face's `.voting-instruction` box measured from the card's top;  
  the panel opens with `top = instructionBoxBottom() - panel height`, so its bottom lines up with the box's bottom;  
  the existing clamp keeps it inside the card, so a panel taller than the space above the box's bottom opens at the card's top.  
  After opening it is dragged as before, and a flip or a vote keeps its place.  
- Tests (written, not run: Run Tests is empty), `tests/client-voting-instruction-float.test.ts`:  
  - the CSS no longer hides the box;  
  - with the box's bottom at 150px and the panel 100px tall, the panel opens at `top:50px`;  
  - the open/close test no longer says the box is hidden.  
- Artifacts: `spec.md` FR-035, `contracts/ui.md` V54, `tasks.md` T135.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 12:50: the recommendation.  
✅ `src/public/pollCard.js` `src/public/phone-card-m3.css` `tests/client-voting-instruction-float.test.ts` `spec.md` `contracts/ui.md` `tasks.md` Updated: 2026-12-01 12:50  

- `src/public/phone-card-m3.css`: TWEAK88's `visibility:hidden` rule is removed;  
  the card's box stays shown under the open panel.  
- `src/public/pollCard.js`: `instructionBoxBottom()` replaces `titleFirstLineBottom()`;  
  the panel opens at the box's bottom minus its own height, so the two bottoms line up;  
  clamped to the card as before, so a panel taller than the room above the box's bottom opens at the card's top.  
  Once open it keeps its place when dragged, flipped or refilled.  
- Tests (written, not run: Run Tests is empty), `tests/client-voting-instruction-float.test.ts`:  
  - the CSS no longer hides the box;  
  - a new case: box bottom at 150px from the card's top, panel 100px tall, the panel opens at `top:50px`;  
  - the viewport-class test renamed (it no longer claims the box is hidden).  
- Artifacts: `spec.md` FR-035;  
  `contracts/ui.md` V54;  
  `tasks.md` T135.  
- `npx tsc --noEmit` passes;  
  not yet seen on a phone.  

## TWEAK99 More Bold Phrases, Markdown And Numbers In VOTING-INSTRUCTIONS  
[X] Resolved  
[ ] Run Tests  

1. Other text in the Voting Instructions to make bold:  
- click a bar
- tab a bar
- select a choice
- select one of the <n> choices
- click one of the other choices
- remove this vote
- remove these votes
- select one or more of the <n> choices
- you voted
- 

These are all case-insensitive matches.  

2. To help with the editing of the Voting instructions,  
when generating VOTING-INSTRUCTIONS.md, use the bold and italics, just as the actual Voting Instructions appear in the UI.  
Also, number each case:  
### 1. · OPEN · May vote, mouse · Multiple-Choice · Final-Vote · voted for one choice · Front face · grid card with a More choices row

### RECOMMENDATION

Logged 2026-12-01 13:09.  
Grounded in TWEAK92's `INSTRUCTION_BOLD` / `instructionTextNodes()` and `votingHowLine()` in `src/public/pollCard.js`, and `devScripts/generateVotingInstructions.ts`.  
"tab a bar" is read as "tap a bar", the card's touch-only wording;  
"click one of the other choices" is bolded with "tap" too, for the same reason.  

- `src/public/pollCard.js`:  
  - `INSTRUCTION_BOLD` becomes case-insensitive and adds "click|tap a bar", "click|tap one of the other choices", "select one or more of the <n> choices", "select one of the <n> choices", "select a choice", "Remove this vote", "Remove these votes" and "You voted" (longer phrases first);  
  - `instructionTextRuns(text)` splits a sentence into bold and plain runs, used by `instructionTextNodes()`;  
  - `PollCard.votingInstructionRuns()` gives each sentence as runs (bold, or a voted choice's label), for the generator.  
- `devScripts/generateVotingInstructions.ts`: writes bold runs as `**…**` and voted choices' labels as `*…*`, and numbers every entry through the file (`### 1. · OPEN · …`);  
  `devScripts/VOTING-INSTRUCTIONS.md` regenerated.  
- Tests (written, not run: Run Tests is empty): `tests/client-voting-instruction.test.ts` and `tests/voting-instructions-script.test.ts`.  
- Artifacts: `spec.md` FR-011, `contracts/ui.md` V56, `voting-instructions.md`, `README.md`, `tasks.md` T136.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 13:09: the recommendation.  
✅ `src/public/pollCard.js` `devScripts/generateVotingInstructions.ts` `devScripts/VOTING-INSTRUCTIONS.md` `tests/client-voting-instruction.test.ts` `tests/voting-instructions-script.test.ts` `spec.md` `contracts/ui.md` `voting-instructions.md` `README.md` `tasks.md` Updated: 2026-12-01 13:09  

- `src/public/pollCard.js`: the bold pattern (case-insensitive, built from strings so no escape can turn into a control character), `instructionTextRuns()`, and `votingInstructionRuns()` on `PollCard`;  
  checked in Node: e.g. a voted single-choice panel bolds "You voted", "click one of the other choices", "Cast this vote", "Remove this vote", "vote", "view";  
  a touch-only More choices front bolds "Tap a bar", "select one or more of the 3 choices".  
- `devScripts/generateVotingInstructions.ts`: Markdown bold and italics from those runs, and `### N. · …` numbering (1 to 190);  
  `devScripts/VOTING-INSTRUCTIONS.md` regenerated, e.g. `**You voted**: *"Beta"*. To change this, **select a choice** below, followed by "**Cast this vote**".`  
- Tests (written, not run: Run Tests is empty):  
  - `tests/client-voting-instruction.test.ts`: the bold words now include what to pick and "You voted";  
    a new case on `votingInstructionRuns()` covers every new phrase and the italic choice run;  
    TWEAK92's multiple-choice case corrected (the front face says "Cast this vote";  
    "Cast these votes" is the voting face's), a defect of that unrun test;  
    TWEAK97's exact-source check reduced to the control-character check, since the pattern is now built from strings;  
  - `tests/voting-instructions-script.test.ts`: numbered titles, the Markdown emphasis, and plain-text checks on the dates and who sentences.  
- Artifacts: `spec.md` FR-011;  
  `contracts/ui.md` V56;  
  `voting-instructions.md`;  
  `README.md`;  
  `tasks.md` T136.  
- `npx tsc --noEmit` passes.  

## TWEAK100 How Many Bars A Phone Grid Card Shows  
[X] Resolved  
[ ] Run Tests  

What are the current rules for determining how many bars to display in the Poll Grid on phone devices.  

### RECOMMENDATION

Logged 2026-12-01 13:10.  
A question, answered from `src/public/pollCard.js`; no code change.  

- **Which layout:** the phone layout is `(max-width: 640px)` (`PHONE_LAYOUT_QUERY`, `isPhoneLayout()`).  
- **Which bars (front face, grid card):** `rankedView()` uses `essential()`, i.e. `essentialChoices(data, myChoiceIds, COMPACT_LIMITS)` with `COMPACT_LIMITS = { lead: 4, allUpTo: 5 }` (`pollCard.js:259`):  
  - 5 choices or fewer: every choice is shown, with no More choices row;  
  - 6 or more: the 4 with the largest share (`data` is sorted by `pct`, highest first; ties keep the order the choices arrive in), plus every choice the viewer voted for that is not among them;  
    so 4 bars, up to 4 + the viewer's own votes;  
  - no share floor applies on a grid card (`COMPACT_LIMITS` has no `abovePct`), so a 0% choice can be among the 4;  
  - the rest go into one "More choices" row, with their combined share (" · N%") on a single-choice poll only.  
- **Not fitted to the card's height:** unlike tablets and desktops (`fitting()`, which counts how many bars fit the card), a phone uses fixed bars, `PHONE_BAR_HEIGHT` 30px with `PHONE_BAR_GAP` 8px (`phoneBarLayout()`), and the card grows to hold them.  
- **Order on screen:** the chosen bars are then shown in the poll's entered order when `choicesInEnteredOrder` is set (`inDisplayOrder()`), otherwise by share.  
- **The voting face:** on a phone the ballot opens in the maximized view instead of flipping when the front hides any choice (`essential().hiddenCount > 0`) or when the ballot has more than 10 rows (`BALLOT_MAXIMIZED_ABOVE_ROWS`, counting an "add your own" row);  
  otherwise the grid card's voting face lists every choice, 48px rows (`PHONE_VOTE_ROW_HEIGHT`).  
- **Maximized on a phone** (for contrast): `MAXIMIZED_LIMITS = { lead: 10, allUpTo: 12, abovePct: 2, allAbovePct: 0 }`;  
  a poll of 5 choices or fewer shows all, otherwise up to 10 leaders above 2% plus own votes, with a "Show all <n> choices" row.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 13:10: answered;  
no code, test or artifact change (the rules are already in `contracts/ui.md` and `spec.md` as implemented).  
To change the phone grid's count, the lever is `COMPACT_LIMITS` in `src/public/pollCard.js`, which only phone grid cards use (with the phone's ballot check);  
  tablet and desktop grid cards use `fitting()` instead.  

## TWEAK101 Phone Maximized Instructions Close With X  
[X] Resolved  
[ ] Run Tests  

On phone devices, 
for the Voting Instructions on the Maximized view,  
when the Instruyctions are expanded,  
do not render a "read less" button,  
instead, use the "X" close icon, as appears on the Poll Grid.  
The margins/spacing and wrapping text around the "X" will be the same as on the Poll Grid. 

### RECOMMENDATION

Logged 2026-12-01 13:16.  
Grounded in the read more handler and `decideInstructionMore()` in `src/public/pollCard.js` (expanding the box turns "read more..." into "read less") and the floating panel's X (`buildInstructionFloat()`, `.voting-instruction-float-close`, the text's 44px × 22px right float) in `src/public/phone-card-m3.css`.  

- `src/public/pollCard.js`:  
  - the X button is built by one shared function, used by the floating panel and by the box;  
  - on a phone in the maximized view, "read more..." expands the box, marks it `is-closable`, hides "read more..." and shows the box's X (`.voting-instruction-close`, "Close Voting Instructions");  
  - the X collapses the box back to its 1.5 lines with "read more...";  
  - `decideInstructionMore()` keeps "read more..." hidden while the box is expanded and closable;  
  - elsewhere (tablets, desktops) the box keeps "read less".  
- `src/public/phone-card-m3.css`:  
  - the box's X shares the panel's X rules (24px, `--crowdpoll-color-control` / `--crowdpoll-color-on-control`, 6px from the top and right, 48px touch target, focus ring);  
  - while closable, the text gets the panel's 44px × 22px right float (20px between the text and the X), the box 6px right padding, and no room kept for "read less".  
- Tests (written, not run: Run Tests is empty), `tests/client-voting-instruction-float.test.ts`:  
  maximized on a phone, read more expands the box with the X shown and "read more..." hidden, no "read less";  
  the X collapses it;  
  the CSS shares the X rules and the text float.  
- Artifacts: `spec.md` (FR-035), `contracts/ui.md` (V59), `tasks.md` T137.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 13:17: the recommendation.  
✅ `src/public/pollCard.js` `src/public/phone-card-m3.css` `tests/client-voting-instruction-float.test.ts` `spec.md` `contracts/ui.md` `tasks.md` Updated: 2026-12-01 13:17  

- `src/public/pollCard.js`:  
  - `instructionCloseButton(className)` builds the round X once for the floating panel and the box;  
  - maximized on a phone, "read more..." adds `is-expanded` and `is-closable`, hides itself and shows the box's `.voting-instruction-close` X;  
    the X collapses the box and brings back "read more...";  
  - `decideInstructionMore()` keeps "read more..." hidden while the box is closable;  
  - tablets and desktops keep "read less".  
- `src/public/phone-card-m3.css`: the box's X shares the panel's X rules (24px round, 6px from the top and right, touch target, focus ring);  
  the closable text shares the panel's 44px × 22px right float;  
  the closable box has `padding-right:6px` and no room kept for read less.  
- Tests (written, not run: Run Tests is empty), `tests/client-voting-instruction-float.test.ts`:  
  maximized on a phone, read more opens the box with the X and without "read less", and the X closes it;  
  the shared CSS rules.  
- Artifacts: `spec.md` FR-035;  
  `contracts/ui.md` V59;  
  `tasks.md` T137.  
- `npx tsc --noEmit` passes;  
  not yet seen on a phone.  

## TWEAK102 Six Bars On A Phone Grid Card, 28px Bars 4px Apart  
[X] Resolved  
[ ] Run Tests  

Change:
  - 5 choices or fewer: every choice is shown, with no More choices row;  
To:  
  - 6 choices or fewer: every choice is shown, with no More choices row;  


Change:  
  - 6 or more: the 4 with the largest share (`data` is sorted by `pct`, highest first; ties keep the order the choices arrive in), plus every choice the viewer voted for that is not among them;  
To:  
  - 7 or more: the 6 with the largest share (`data` is sorted by `pct`, highest first; ties keep the order the choices arrive in), plus every choice the viewer voted for that is not among them;  

Change:
- **Not fitted to the card's height:** unlike tablets and desktops (`fitting()`, which counts how many bars fit the card), a phone uses fixed bars, `PHONE_BAR_HEIGHT` 30px with `PHONE_BAR_GAP` 8px (`phoneBarLayout()`), and the card grows to hold them.  
To: 
- **Not fitted to the card's height:** unlike tablets and desktops (`fitting()`, which counts how many bars fit the card), a phone uses fixed bars, `PHONE_BAR_HEIGHT` 28px with `PHONE_BAR_GAP` 4px (`phoneBarLayout()`), and the card grows to hold them.  

With the changes above,  
should this be changed to be consistent? 

- **The voting face:** on a phone the ballot opens in the maximized view instead of flipping when the front hides any choice (`essential().hiddenCount > 0`) or when the ballot has more than 10 rows (`BALLOT_MAXIMIZED_ABOVE_ROWS`, counting an "add your own" row);
### RECOMMENDATION

Logged 2026-12-01 13:24.  
Grounded in TWEAK100's answer: `COMPACT_LIMITS`, `PHONE_BAR_HEIGHT` and `PHONE_BAR_GAP` in `src/public/pollCard.js`, and `ballotOpensMaximized()`.  

- `src/public/pollCard.js`:  
  - `COMPACT_LIMITS = { lead: 6, allUpTo: 6 }`: 6 choices or fewer show every bar;  
    7 or more show the 6 largest shares plus the viewer's own votes, then More choices;  
  - `PHONE_BAR_HEIGHT = 28`, `PHONE_BAR_GAP = 4`;  
    these constants also draw the maximized view's bars on a phone (`phoneBarLayout()`), so those become 28px, 4px apart too.  
- **The voting-face rule needs no change to stay consistent:** `ballotOpensMaximized()` asks `essential().hiddenCount > 0`, which reads `COMPACT_LIMITS`, so the ballot now flips in place for up to 6 choices and opens maximized from 7;  
  the 10-row cap (`BALLOT_MAXIMIZED_ABOVE_ROWS`) is never reached by a card that flips (at most 6 choices plus an "add your own" row).  
  The flipped ballot keeps its 48px rows, so a 6-choice card grows when it turns.  
- Tests (written, not run: Run Tests is empty):  
  - `tests/essential-choices.test.ts`: the limits, the compact table and the compact cases for 6 leaders;  
  - `tests/client-phone-card.test.ts`: six bars of a twelve-choice poll and the share left out, the own choice after the six leaders, 28px bars 4px apart (grid and maximized), a seventh choice arriving while flipped, the leaders following the shares on a seven-choice poll.  
- Artifacts: `spec.md`, `contracts/ui.md` and `README.md` where they state the phone's 4/5 limits or 30px/8px bars;  
  `tasks.md` T138.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 13:25: the recommendation.  
✅ `src/public/pollCard.js` `tests/essential-choices.test.ts` `tests/client-phone-card.test.ts` `README.md` `CLAUDE_COMPLETE.md` `tasks.md` Updated: 2026-12-01 13:25  

- `src/public/pollCard.js`: `COMPACT_LIMITS = { lead: 6, allUpTo: 6 }`, `PHONE_BAR_HEIGHT = 28`, `PHONE_BAR_GAP = 4`.  
  A phone grid card shows every bar up to 6 choices;  
  from 7, the 6 largest shares plus the viewer's own votes, then More choices.  
  Bars are 28px, 4px apart, on the grid and in the maximized view on a phone.  
- The voting-face rule was left as it is: it reads `COMPACT_LIMITS`, so the ballot flips in place up to 6 choices and opens maximized from 7;  
  the 10-row cap is never reached by a card that flips.  
- Tests (written, not run: Run Tests is empty):  
  - `tests/essential-choices.test.ts`: the limits, the compact table (3, 6, 7, 12 with own votes, 50 choices), six leaders whatever their share, the poll's own order, the hidden share, and an unchanged list;  
  - `tests/client-phone-card.test.ts`: six bars of twelve and the share left out, an own vote after the six leaders ("More choices · 64%"), 28px bars 4px apart on the grid and maximized, a seventh choice arriving while flipped, leaders following the shares on seven choices.  
- Artifacts: `README.md` (poll cards on a phone);  
  `CLAUDE_COMPLETE.md` (`essentialChoices`);  
  `tasks.md` T138;  
  this feature's spec and contract do not state these numbers.  
- `npx tsc --noEmit` passes;  
  not yet seen on a phone.  

## TWEAK103 Panel Bottom On The Voting Face Box  
[X] Resolved  
[ ] Run Tests  


![alt text](image-42.png) 

### RECOMMENDATION

Logged 2026-12-01 13:35.  
Grounded in `image-42.png` and `src/public/pollCard.js`: TWEAK98 lines the panel's bottom up with the box only when it opens;  
when the card then turns (Vote, or a bar opening the ballot), the class observer refills the panel with the voting face's text but `fillInstructionFloat()` keeps its old `top`, so it sits above the voting face's box, whose place differs.  

- `src/public/pollCard.js`: when the face shown changes while the panel is open, refill it and place it again with its bottom on the shown face's box (`instructionBoxBottom() - height`);  
  measure once more when the card's turn (`transform`, 0.7s) ends, so the 3D turn does not skew the measure;  
  a change that is not a turn (a vote recorded, a refresh) still keeps a dragged place.  
- Tests (written, not run: Run Tests is empty), `tests/client-voting-instruction-float.test.ts`: open on the front, flip, and the panel's `top` is the voting face's box bottom minus its height.  
- Artifacts: `spec.md` FR-035, `contracts/ui.md` V54, `tasks.md` T139.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 13:36: the recommendation.  
✅ `src/public/pollCard.js` `tests/client-voting-instruction-float.test.ts` `spec.md` `contracts/ui.md` `tasks.md` Updated: 2026-12-01 13:36  

- `src/public/pollCard.js`: `alignInstructionFloat()` puts the panel's bottom on the shown face's box;  
  it runs when the panel opens, when the card turns (the class observer sees `is-flipped` change), and when the card's `transform` transition ends;  
  other refills (a vote recorded, a refresh) keep a dragged place.  
- Tests (written, not run: Run Tests is empty), `tests/client-voting-instruction-float.test.ts`: open on the front, turn to the voting face, the panel's top is the voting face box's bottom minus its height (20px), and is measured again at the end of the turn (30px).  
- Artifacts: `spec.md` FR-035;  
  `contracts/ui.md` V54;  
  `tasks.md` T139.  
- `npx tsc --noEmit` passes;  
  not yet seen on a phone.  

## TWEAK104 Panel Closes When The Card Turns Back  
[X] Resolved  
[ ] Run Tests  

On phones, 
When the Poll Card returns from the voting face that is not maximized, 
if the Voting Instructions panel is open, it should close.

### RECOMMENDATION

Logged 2026-12-01 13:39.  
Grounded in TWEAK103's class observer on `.card-flip` in `src/public/pollCard.js`, which sees the card turn either way;  
the floating panel only exists on a phone grid card (not maximized).  

- `src/public/pollCard.js`: when `is-flipped` goes from set to unset (the card returns to its front, after a vote, Back or Cancel), close the panel (`closeInstructionFloat()`) instead of re-aligning it;  
  turning to the voting face still re-aligns it (TWEAK103).  
- Tests (written, not run: Run Tests is empty), `tests/client-voting-instruction-float.test.ts`: open the panel, turn to the voting face (still open), turn back (closed);  
  the existing flip test's expectations stay.  
- Artifacts: `spec.md` FR-035 (it said the panel stays open across a flip), `contracts/ui.md` V54, `tasks.md` T140.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 13:40: the recommendation.  
✅ `src/public/pollCard.js` `tests/client-voting-instruction-float.test.ts` `spec.md` `contracts/ui.md` `tasks.md` Updated: 2026-12-01 13:40  

- `src/public/pollCard.js`: the `.card-flip` class observer closes the panel when `is-flipped` is removed (Back, Cancel, a cast vote or anything else that turns the card to its front);  
  turning to the voting face still re-aligns it (TWEAK103).  
- Tests (written, not run: Run Tests is empty), `tests/client-voting-instruction-float.test.ts`: open, turn to the voting face (still open), Back (closed).  
- Artifacts: `spec.md` FR-035;  
  `contracts/ui.md` V54;  
  `tasks.md` T140.  
- `npx tsc --noEmit` passes.  

## TWEAK105 You Voted On A Final-Vote Poll, Bold Public Poll  
[X] Resolved  
[ ] Run Tests  

Change:
You have already voted for 
To: 
You voted:

BOLD:
Public Poll

### RECOMMENDATION

Logged 2026-12-01 13:49.  
Grounded in `votingHowLine()` (the Final-Vote voted sentence, `'You have already voted'` + `votedForParts(poll)`) and `INSTRUCTION_BOLD` in `src/public/pollCard.js`.  

- `src/public/pollCard.js`:  
  - the sentence becomes "You voted: <voted>. This poll does not allow a vote to be changed." (`votedForParts(poll, ': ')`, as the changeable-vote sentences open), so "You voted" is bold through TWEAK99's pattern;  
  - `INSTRUCTION_BOLD` gains "Public Poll".  
- Not changed: the server's 409 refusal "You have already voted on this poll and cannot change your vote." (`src/polls/service.ts`), which is an API error, not the Voting Instruction.  
- `devScripts/VOTING-INSTRUCTIONS.md` regenerated.  
- Tests (written, not run: Run Tests is empty): `tests/client-voting-instruction.test.ts` (the Final-Vote sentences, and "Public Poll" among a public poll's bold words) and `tests/voting-instructions-script.test.ts` (the expected Markdown).  
- Artifacts: `spec.md` (FR-012 and the voted-choices rule), `data-model.md`, `voting-instructions.md`, `tasks.md` T141.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 13:50: the recommendation.  
✅ `src/public/pollCard.js` `devScripts/VOTING-INSTRUCTIONS.md` `tests/client-voting-instruction.test.ts` `tests/voting-instructions-script.test.ts` `spec.md` `data-model.md` `voting-instructions.md` `contracts/ui.md` `tasks.md` Updated: 2026-12-01 13:50  

- `src/public/pollCard.js`: a Final-Vote poll the viewer has voted in reads "You voted: <voted>. This poll does not allow a vote to be changed." ("You voted" bold);  
  `INSTRUCTION_BOLD` gains "Public Poll".  
- The server's 409 refusal "You have already voted on this poll and cannot change your vote." is unchanged.  
- `devScripts/VOTING-INSTRUCTIONS.md` regenerated;  
  no "You have already voted" remains.  
- Tests (written, not run: Run Tests is empty):  
  - `tests/client-voting-instruction.test.ts`: the Final-Vote sentences (grid and maximized) and "Public Poll" among a public poll's bold words;  
  - `tests/voting-instructions-script.test.ts`: `This is a **Public Poll**:` in the expected Markdown.  
- Artifacts: `spec.md` FR-012 and FR-011's bold list;  
  `data-model.md`;  
  `voting-instructions.md`;  
  `contracts/ui.md` V56;  
  `tasks.md` T141.  
- `npx tsc --noEmit` passes.  

## TWEAK106 Tan Tokens, Admin Cancel And Save Colours  
[X] Resolved  
[ ] Run Tests  

Add 4 tokens:  
  --crowdpoll-color-alternate-control-medium:var(--crowdpoll-tan-medium);
  --crowdpoll-color-on-alternate-control-medium:#000000;

  --crowdpoll-color-alternate-control-dark:var(--crowdpoll-tan-dark);
  --crowdpoll-color-on-alternate-control-dark:#ffffff;


On the Poll Admin card in edit mode,  
Change the color of the 
"Cancel" button to:  
  --crowdpoll-color-alternate-control-medium
  --crowdpoll-color-on-alternate-control-medium

"Save" button to:  
  --crowdpoll-color-alternate-control
  --crowdpoll-color-on-alternate-control


### RECOMMENDATION

Logged 2026-12-01 14:03.  
Grounded in `src/public/m3-tokens.css` (`--crowdpoll-tan-medium` `#DEB345` and `--crowdpoll-tan-dark` `#7A6226` exist), `buildFooter()` / `buildChangesFooter()` in `src/public/adminCard.js` and `src/public/admin-card-m3.css`.  
The admin card has two editing footers:  

- a new poll's setup wizard: Cancel (outlined `.btn-header-ghost`), **Save** (outlined, "Save and finish later") and Publish (filled tan);  
- an existing poll's edit session: Cancel (outlined) and **Save changes** (filled `.btn-header-primary`, already the light tan with black, i.e. the same colours as `--crowdpoll-color-alternate-control`, and grey while there is nothing to save).  

The four tokens go into both schemes of `m3-tokens.css` in every option, with two Required pairs in `devScripts/COLOR-CONTRAST.md` (black on `#DEB345` 10.64:1;  
white on `#7A6226` 5.83:1).  

- **Option A (recommended): both footers.**  
  Every Cancel is `--crowdpoll-color-alternate-control-medium` with `-on-alternate-control-medium`;  
  the wizard's Save and the edit session's Save changes are `--crowdpoll-color-alternate-control` / `-on-alternate-control` (Save changes keeps its look, now through the token).  
  - Pros: one rule for every editing footer;  
    "Save" is the button literally named.  
  - Cons: in the wizard, Save and Publish then look the same.  
- **Option B: the existing poll's edit session only.**  
  Its Cancel turns medium tan;  
  Save changes moves to the token (no visible change).  
  - Pros: "edit mode" read strictly.  
  - Cons: Save changes looks as it does now.  
- **Option C: the new poll's wizard only.**  
  Its Cancel medium tan, its Save light tan.  
  - Pros: the footer that has a button named "Save".  
  - Cons: the edit session's Cancel stays outlined.  
- Either way: disabled (`aria-disabled`) Save and Save changes keep the grey disabled look;  
  the dark tokens are added but used nowhere yet;  
  tests (written, not run: Run Tests is empty) in `tests/color-contrast.test.ts` (through the tables) and `tests/admin-card-sheets` style checks;  
  artifacts `tasks.md` T142.  

Recommended: A.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 14:06: Option A, chosen by the developer.  
✅ `src/public/m3-tokens.css` `src/public/adminCard.js` `src/public/admin-card-m3.css` `devScripts/COLOR-CONTRAST.md` `tests/client-admin-wizard.test.ts` `tests/color-contrast.test.ts` `tasks.md` Updated: 2026-12-01 14:06  

- `src/public/m3-tokens.css`: the four tokens in both schemes (medium tan with black, dark tan with white).  
- `src/public/adminCard.js`: Cancel in both editing footers gets `wizard-cancel`;  
  the wizard's Save and the edit session's Save changes get `wizard-save`.  
- `src/public/admin-card-m3.css`: `wizard-cancel` is the medium tan, `wizard-save` the light tan, both borderless with black text, the same on hover (the state layer shows hover);  
  disabled Save and Save changes keep the grey disabled look (those rules come later in the sheet).  
- `devScripts/COLOR-CONTRAST.md`: the four Frozen colours, two Required pairs (10.64:1 and 5.83:1) and a change-log entry.  
- Tests (written, not run: Run Tests is empty):  
  - `tests/client-admin-wizard.test.ts`: the classes on the wizard's Cancel and Save (not Publish) and on the edit session's Cancel and Save changes;  
    the sheet's two rules;  
  - `tests/color-contrast.test.ts`: the four tokens resolve to the tan shades and black/white in both schemes;  
    the new Required pairs are checked through the table.  
- In the wizard, Save and Publish now share the light tan, as noted in the options.  
- `npx tsc --noEmit` passes.  

## TWEAK107 Shorter Header Log In And Search  
[X] Resolved  
[ ] Run Tests  

On non-phone devices,  in the header, 
reduce the height of the Log In button by 4px.  
reduce the height of the Search field in the header by 4px

### RECOMMENDATION

Logged 2026-12-01 14:10.  
Grounded in `src/public/header-single-row-m3.css` (`@media not all and (max-width: 640px)`): the Search field, its search and clear buttons, and `.header-actions` buttons are 36px tall;  
`#header-actions` holds the Log In button when logged out (the avatar menu otherwise).  

- `src/public/header-single-row-m3.css`: those three 36px become 32px (the search's two buttons 32px square, so they fit the shorter field);  
  the icon-only search and the phone header are unchanged.  
- Tests (written, not run: Run Tests is empty): `tests/single-row-header-sheet.test.ts`.  
- Artifacts: `tasks.md` T143.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 14:10: the recommendation.  
✅ `src/public/header-single-row-m3.css` `tests/single-row-header-sheet.test.ts` `tasks.md` Updated: 2026-12-01 14:10  

- Above the phone layout, the header's Search field and Log In button are 32px tall (were 36px);  
  the search and clear buttons inside the field are 32px square.  
- Tests (written, not run: Run Tests is empty): `tests/single-row-header-sheet.test.ts` expects the three 32px rules.  
- Artifacts: `tasks.md` T143.  
- CSS only, so no type-check was needed.  

## TWEAK108 More And Fewer Choices As A Log In Style Button  
[X] Resolved  
[ ] Run Tests  

On all devices,  
change the buttons that appear below the bars.
Here are the labels that identify the bars:
- "Show all <n> choices"
- "Show all <n> choices · <p>%"
- "Show fewer choices"
- "More choices"
- "More choices · <p>%"

Change the current bar-like button to a typical button with the height and shape of the "Log In" button.  
The new "More"/"Fewer" button will be right justified on the same row it is now. 
The button will be just wide enough to fit the label.  

 

### RECOMMENDATION

Logged 2026-12-01 14:24.  
Grounded in the header's Log In (`.btn-header-ghost`: `border-radius:var(--md-sys-shape-corner-full)`, `padding:0 24px`, 32px tall above phones since TWEAK107) and the `.more-row` / `.show-all-row` rules: a full-width bar in `src/public/pollCard-m3.css` (above phones) and a full-width 52px row with an outline drawn 8px inside in `src/public/phone-card-m3.css`.  

- Above phones (`pollCard-m3.css`): the `.more-item` row lays its button out at the right;  
  the button is `width:auto`, `height:min(32px, 100%)` (a row is a bar's height, which can be as small as 25px, so the button never spills into the gap), `padding:0 24px`, fully rounded, no wrapping;  
  the compact 2px corner rule goes.  
- On phones (`phone-card-m3.css`): the row lays its button out at the right;  
  the button is `width:auto` with a 48px tap target (`min-height:48px`), its outline drawn 8px inside, i.e. 32px tall, fully rounded, `padding:0 24px`.  
- Its colours, label font and the bar's font size stay as they are (the green label, the outline-variant border, transparent fill): the tweak names Log In's height and shape.  
- Tests (written, not run: Run Tests is empty): `tests/poll-card-assets.test.ts` and `tests/phone-sheets.test.ts`.  
- Artifacts: `tasks.md` T144.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 14:24: the recommendation.  
✅ `src/public/pollCard-m3.css` `src/public/phone-card-m3.css` `tests/poll-card-assets.test.ts` `tests/phone-sheets.test.ts` `tasks.md` Updated: 2026-12-01 14:24  

- More choices, Show all and Show fewer are now a pill as wide as its label at the right of their row, on every device:  
  32px tall above phones (at most the row's height);  
  on phones, 32px drawn inside a 48px tap target.  
- Colours and fonts unchanged;  
  say if they should take Log In's colours too.  
- Tests (written, not run: Run Tests is empty): `tests/poll-card-assets.test.ts` (the wide block: right-aligned row, `width:auto`, `height:min(32px, 100%)`, `padding:0 24px`, full rounding, no compact rule) and `tests/phone-sheets.test.ts` (48px target, `width:auto`, the 8px inset outline fully rounded, the row right-aligned).  
- Artifacts: `tasks.md` T144.  
- CSS only, so no type-check was needed;  
  not yet seen in a browser.  

## TWEAK109 One Bullet Between Every Foot Item, No Private  
[X] Resolved  
[ ] Run Tests  

A change to the text that appears in the bottom row of a Poll Card. 
1. use the same large bullet between all items as is between the "1 vote" and "You voted" in the image below: 
![alt text](image-43.png)  

2. It is no longer required to have an item for "Private" 


### RECOMMENDATION

Logged 2026-12-01 14:30.  
Grounded in `src/public/pollCard.js`: the foot's parts (`.poll-totals`, `.poll-voted`, `.poll-vote-notice`, `.poll-listed-because`) are separated by the large bullet (`.is-foot-follower::before`, TWEAK87);  
inside a part, items were joined with a small middle dot (`N votes · M not yet voted`, `You voted · Private`, `Your poll · You are following`).  

- `src/public/pollCard.js`: a new `setFootItems(el, items)` writes each item as its own `.card-foot-item` span (DOM nodes, no `innerHTML`);  
  the count and not-yet-voted, You voted, and each listed-because reason use it.  
- `src/public/pollCard-m3.css`: `.card-foot-item + .card-foot-item::before` shares the parts' bullet rule, so every item is separated by the same bullet.  
- "Private" is no longer added after "You voted";  
  a private poll you have not voted in shows no voted part at all.  
- Tests (written, not run: Run Tests is empty): `tests/client-home.test.ts`, `tests/client-card-foot.test.ts`.  
- Artifacts: README, `tasks.md` T145.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 14:30: the recommendation.  
✅ `src/public/pollCard.js` `src/public/pollCard-m3.css` `tests/client-home.test.ts` `tests/client-card-foot.test.ts` `README.md` `tasks.md` Updated: 2026-12-01 14:30  

- Every item in a card's foot is now separated by the same large bullet (e.g. 1 vote • You voted • Your poll • You are following).  
- "Private" is gone from the foot.  
- Tests (written, not run: Run Tests is empty):  
  - `tests/client-home.test.ts`: a private poll's voted part is "You voted" (or hidden when not voted);  
    the reasons are spans with no middle dot;  
  - `tests/client-card-foot.test.ts`: the shared bullet rule, the span class, and no middle-dot joins or Private mark in the script.  
- `npx tsc --noEmit` passes.  

## TWEAK110 More And Fewer Buttons In The Control Green  
[X] Resolved  
[ ] Run Tests  

Make the buttons from TWEAK108 the following colors:  

  --crowdpoll-color-control
  --crowdpoll-color-on-control

### RECOMMENDATION

Logged 2026-12-01 14:32.  
Grounded in the TWEAK108 rules for `.more-row` / `.show-all-row`: above phones (`src/public/pollCard-m3.css`) a transparent pill with an outline-variant border and green label;  
on phones (`src/public/phone-card-m3.css`) a 48px tap target whose pill is drawn by `::before`.  
White (`--crowdpoll-color-on-control`) on `#2C6A46` (`--crowdpoll-color-control`) is about 6.6:1, the same in both schemes.  

- Above phones: `background:var(--crowdpoll-color-control)`, `color:var(--crowdpoll-color-on-control)`, `border:0`;  
  the focus ring moves outside (`outline-offset:2px`), since a green ring inside a green pill would not show;  
  the hover/press state layer stays (`currentColor`, now white).  
- On phones: the drawn pill (`::before`) is filled with the control green under the label (`z-index:-1`, the button `isolation:isolate`);  
  the label is the on-colour;  
  the focus ring already sits outside the pill.  
- `devScripts/COLOR-CONTRAST.md`: a Required pair, on-control on control, 4.5, both.  
- Tests (written, not run: Run Tests is empty): `tests/poll-card-assets.test.ts`, `tests/phone-sheets.test.ts`.  
- Artifacts: `tasks.md` T146.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 14:32: the recommendation.  
✅ `src/public/pollCard-m3.css` `src/public/phone-card-m3.css` `devScripts/COLOR-CONTRAST.md` `tests/poll-card-assets.test.ts` `tests/phone-sheets.test.ts` `tasks.md` Updated: 2026-12-01 14:32  

- More choices, Show all and Show fewer are now filled in the control green with a white label, on every device.  
- Tests (written, not run: Run Tests is empty):  
  - `tests/poll-card-assets.test.ts`: no border, the green fill, the on-colour label, the outside focus ring;  
  - `tests/phone-sheets.test.ts`: the green pill under the label and the on-colour label;  
  - `tests/color-contrast.test.ts` checks the new Required pair through the table.  
- CSS only, so no type-check was needed;  
  not yet seen in a browser.  

## TWEAK111 Dark Scheme Choice Bar Border Token  
[X] Resolved  
[ ] Run Tests  

In DARK scheme, 
Is there a token for the border of the choice bars? 

### RECOMMENDATION

Logged 2026-12-01 14:36.  
A question, answered from the code;  
no change.  

- **Result bars** (`.result-row`, the bars on the results face): no border and no border token, in either scheme.  
  What reads as an edge is the bar's track: `pollCard.js` mixes each choice's fill into the card colour (`#344534` in Dark) as pale as it may be while standing `--bar-track-contrast-dark` (1.5:1) from the card, at most `--bar-track-tint-dark` (80%) card (both in `src/public/m3-tokens.css`);  
  `--track` (`#313631` in Dark) is only the fallback background before a colour is derived.  
- **Ballot rows** (`.vote-row`, the choices on the voting face): edged by `--choice-edge` (`box-shadow:inset 0 0 0 1px`, `src/public/pollCard.css`), which is `var(--md-sys-color-outline)` = `--crowdpoll-green-70-percent` in both schemes;  
  `devScripts/COLOR-CONTRAST.md` requires 3:1 against `--paper-raised`.  
- To give the result bars a dark-scheme border, a new token (e.g. `--result-edge`, Dark only) and a `box-shadow` on `.result-row` would be needed: add a TWEAK if wanted.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 14:36: answered, no change.  
✅ No files changed. Updated: 2026-12-01 14:36  

- No border token for result bars;  
  the ballot rows' border is `--choice-edge` (`--md-sys-color-outline`, green 70%).  

## TWEAK112 Four Pixels Around The More Choices Button  
[X] Resolved  
[ ] Run Tests  

![alt text](image-44.png)

### RECOMMENDATION

Logged 2026-12-01 14:45.  
Grounded in `src/public/pollCard.js`: above phones a grid card's More choices row is one more row of the bar layout (`measuredBarLayout`), as tall as a bar and the computed gap (1–20px) under the last bar, its 32px button centred in it;  
below it, the bar area's `margin-bottom:8px` (`pollCard-m3.css`) and the foot's `margin-top:8px` (`site.css`) leave 16px or more above the foot.  
Only the grid card above phones shows this row (a maximized card above phones lists every choice);  
the phone layout keeps its 48px tap target.  

- `src/public/pollCard.js`:  
  - `MORE_ROW_HEIGHT = 32`, `MORE_ROW_GAP = 4`, `MORE_ROW_FOOT_GAIN = 12`;  
  - the row is 32px tall, with a top margin of `4 - gap` so it stands 4px under the last bar whatever the gap;  
  - `measuredBarLayout` takes a reserve (the row and its 4px), and the bars share the rest;  
  - `fitting` counts the places with the row's 36px and the 12px gain;  
  - `resultsView` sets `.has-more-row` on the bar area before it is measured.  
- `src/public/pollCard-m3.css` (above phones): `.card-front .bar-scroll-wrap.has-more-row{ margin-bottom:-4px; }`, so the button ends 4px above the foot (-4px + 8px);  
  the 12px it gives goes to the bars.  
- Tests (written, not run: Run Tests is empty): `tests/client-wide-card.test.ts`, `tests/client-entered-order.test.ts`, `tests/client-add-choice.test.ts`, `tests/poll-card-assets.test.ts`.  
- Artifacts: `tasks.md` T147.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 14:45: the recommendation.  
✅ `src/public/pollCard.js` `src/public/pollCard-m3.css` `tests/client-wide-card.test.ts` `tests/client-entered-order.test.ts` `tests/client-add-choice.test.ts` `tests/poll-card-assets.test.ts` `tasks.md` Updated: 2026-12-01 14:45  

- Above phones, More choices sits 4px under the last bar and 4px above the vote count line;  
  the space saved goes to the bars, so a card shows the same number of bars as before in the tests' 259px area (nine).  
- Tests (written, not run: Run Tests is empty):  
  - the jsdom height stubs add the 12px while `.has-more-row` is set, as the stylesheet does;  
  - `tests/client-wide-card.test.ts`: the row is 32px with a 3px top margin (4px less the 1px gap), the bars share the rest, and the class is set only with the row;  
  - `tests/poll-card-assets.test.ts`: the `margin-bottom:-4px` rule.  
- `npx tsc --noEmit` passes;  
  not yet seen in a browser.  

## TWEAK113 Black Result Bar Edge In Dark  
[X] Resolved  
[ ] Run Tests  

From TWEAK111:
```
To give the result bars a dark-scheme border, a new token (e.g. `--result-edge`, Dark only) and a `box-shadow` on `.result-row` would be needed: add a TWEAK if wanted.  
```  

I want this just for the DARK scheme.  
Set the `--result-edge` token to #000000


### RECOMMENDATION

Logged 2026-12-01 14:48.  
Grounded in TWEAK111's answer: `.result-row` has no edge;  
its fill, labels and the ink-on-fill copy stack inside it up to `z-index:3`, so an inset `box-shadow` on the row itself would be hidden under the fill.  

- `src/public/m3-tokens.css`: `--result-edge:#000000;` in `:root[data-theme="dark"]` only.  
- `src/public/pollCard-m3.css`: `.card-face .result-row::after` covers the bar (`inset:0`, `z-index:4`, `border-radius:inherit`, `pointer-events:none`) and draws `box-shadow:inset 0 0 0 1px var(--result-edge, transparent)`;  
  Light sets no token, so its bars have no edge;  
  every device and both card faces' result bars, grid and maximized.  
- `devScripts/COLOR-CONTRAST.md`: a change-log entry;  
  not a Frozen colour (that table needs both schemes) nor a Required pair (decoration).  
- Tests (written, not run: Run Tests is empty): `tests/color-contrast.test.ts`, `tests/poll-card-assets.test.ts`.  
- Artifacts: `tasks.md` T148.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 14:48: the recommendation.  
✅ `src/public/m3-tokens.css` `src/public/pollCard-m3.css` `devScripts/COLOR-CONTRAST.md` `tests/color-contrast.test.ts` `tests/poll-card-assets.test.ts` `tasks.md` Updated: 2026-12-01 14:48  

- In Dark, every result bar has a 1px black edge, over its fill;  
  Light is unchanged.  
- Tests (written, not run: Run Tests is empty):  
  - `tests/color-contrast.test.ts`: `--result-edge` is `#000000` in Dark and unset in Light;  
  - `tests/poll-card-assets.test.ts`: the `::after` rule and that the token is declared once, in the Dark block.  
- `npx tsc --noEmit` passes;  
  not yet seen in a browser.  

## TWEAK114 Dark Read More In Text Colour, Float Border  
[X] Resolved  
[ ] Run Tests  

On DARK scheme:
Set the font color of the 
"read more..." button (Voting Instruction and Poll Notes)  
to the same color as the text on those sections.  
The hover color will not change.  

For the floating panel of the Voting Instructions,  
set a 1 pixel border to the color of the text.

### RECOMMENDATION

Logged 2026-12-01 15:08.  
Grounded in `src/public/pollCard-m3.css`: the notes and the Voting Instruction are written in `--md-sys-color-on-surface`;  
their read more (`.poll-notes-more`, `.voting-instruction-more`, also read less) is `--crowdpoll-color-control`, and on hover the brand green with white text;  
the floating Voting Instructions (`.voting-instruction-float`, phones only, `src/public/phone-card-m3.css`) has no border.  

- `src/public/pollCard-m3.css`: in Dark, read more is `--md-sys-color-on-surface` while not hovered (`.poll-notes:not(:hover) .poll-notes-more`, `.voting-instruction-more:not(:hover)`), so the hover rules stay as they are;  
  the pair already stands in `devScripts/COLOR-CONTRAST.md` (on-surface on `--poll-notes-background`, 4.5, both), whose Why now names it.  
- `src/public/phone-card-m3.css`: in Dark, `.voting-instruction-float` gets `border:1px solid var(--md-sys-color-on-surface)` (its `box-sizing:border-box` keeps the width `pollCard.js` sets).  
- Light is unchanged.  
- Tests (written, not run: Run Tests is empty): `tests/poll-card-assets.test.ts`.  
- Artifacts: `tasks.md` T149.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 15:08: the recommendation.  
✅ `src/public/pollCard-m3.css` `src/public/phone-card-m3.css` `devScripts/COLOR-CONTRAST.md` `tests/poll-card-assets.test.ts` `tasks.md` Updated: 2026-12-01 15:08  

- In Dark, read more and read less in the notes and the Voting Instruction are the boxes' text colour, and still turn green with white text on hover;  
  the floating Voting Instructions panel has a 1px border in the text colour.  
- Tests (written, not run: Run Tests is empty): `tests/poll-card-assets.test.ts` checks the two Dark rules and that both hover rules are unchanged.  
- CSS only, so no type-check was needed;  
  not yet seen in a browser.  

## TWEAK115 Floating Voting Instructions Above Phones  
[X] Resolved  
[ ] Run Tests  

Now that the floating Voting instructions panel is complete for the phone devices,  
now we will implement the same for the non-phone devices.  

All the same rules will apply.  

### RECOMMENDATION

Logged 2026-12-01 15:20.  
Grounded in `src/public/pollCard.js`: read more opens the floating panel only when `isPhoneLayout() && !isMaximized`, and the maximized box's X only when `isPhoneLayout() && isMaximized`;  
above phones read more expands the box and turns to read less, and a resize out of the phone layout closes the panel;  
the panel's, the X's and the closable box's rules sit inside the phone-only `src/public/phone-card-m3.css`.  

- `src/public/pollCard.js`:  
  - a grid card's read more opens the panel on every device;  
  - a maximized card's read more opens the box in full with the X on every device;  
    read less is no longer shown;  
  - `placeInstructionFloat`: on a phone edge to edge across the screen, as before;  
    above phones as wide as the card (`left:0`, the card's width), since a screen-wide panel over one card of a grid would cover its neighbours;  
  - a resize across the phone boundary re-places the panel instead of closing it.  
- `src/public/pollCard-m3.css`: the panel's, the X's and the closable box's rules move here from `phone-card-m3.css`, unchanged, so they apply on every device;  
  TWEAK114's Dark border moves with them, which also keeps `phone-card-m3.css` free of `data-theme`, as `tests/phone-sheets.test.ts` requires.  
- Every other rule (bold words, opening at the box's bottom, dragging within the card, following the face, closing on maximize or on return to the front, one panel at a time) is the same code, so it holds above phones too.  
- Tests (written, not run: Run Tests is empty): `tests/client-voting-instruction-float.test.ts`, `tests/client-voting-instruction.test.ts`, `tests/poll-card-assets.test.ts`.  
- Artifacts: `spec.md` FR-037, `contracts/ui.md` V54 and V59, README, `tasks.md` T150.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 15:20: the recommendation.  
✅ `src/public/pollCard.js` `src/public/pollCard-m3.css` `src/public/phone-card-m3.css` `tests/client-voting-instruction-float.test.ts` `tests/client-voting-instruction.test.ts` `tests/poll-card-assets.test.ts` `spec.md` `contracts/ui.md` `README.md` `tasks.md` Updated: 2026-12-01 15:20  

- Above phones, read more on a grid card opens the floating panel, as wide as the card;  
  on a maximized card it opens the box in full with the X;  
  read less is gone.  
- Tests (written, not run: Run Tests is empty):  
  - `tests/client-voting-instruction-float.test.ts`: the panel opens above phones at the card's width without expanding the box;  
    maximized above phones the box opens with the X;  
    the sheet checks read `pollCard-m3.css`;  
  - `tests/client-voting-instruction.test.ts`: read more opens the panel (no read less), and its X closes it;  
  - `tests/poll-card-assets.test.ts`: the Dark border rule is read from `pollCard-m3.css`.  
- Note: `tests/phone-sheets.test.ts` also requires `phone-card-m3.css` to hold no comments;  
  it already holds several from earlier tweaks, so that test will fail until they are removed or the test is relaxed.  
- `npx tsc --noEmit` passes;  
  not yet seen in a browser.  

## TWEAK116 Add Your Own Choice Button And Panel  
[X] Resolved  
[ ] Run Tests  

In a recent TWEAK we changed the "More choices" bar on the Poll Grid poll card,  
to a button, right justified on the row.  

Now we are adding a button with the same styling for the "Add your own choice" button that is left justified on the row.  
This button only appears on polls that have been configured to allow the user to add choices.  

When the button is clicked, a floating panel will appear (just like the Voting Instructions panel).  
The bottom of the panel will be aligned with the bottom of the last bar that appears on the Poll Card.  

The panels will have the following contents: 

```
This poll allows you to add your own choice.  

New Poll Choice
enter your choice here
__________________________

(cancel)    (Save)
```

The edit field will be like the edit fields on the Profile page.  

Needless to say, the existing "You may enter your own choice.." row can be eliminated. 

### RECOMMENDATION

Logged 2026-12-01 15:44.  
Grounded in `src/public/pollCard.js`: the add-your-own row (`createAddOwnRow`, `wireAddOwnRow`, `placeAddOwnRow`) is an `li.add-own-item` holding an input ("You may enter your own choice, then press Enter."), a counter and a support line, shown when `showsAddOwnRow()` (the poll lets the viewer add, is under its choice limit, not editing, published), on both faces (`results` and `vote`) of grid and maximized cards;  
it takes one bar's place in the layout (`fitting`, `layoutFor`);  
Enter saves through `saveChoice`, with duplicate, too-soon and failure messages and a "Choice added" snackbar.  
The More choices button (TWEAK108, TWEAK110, TWEAK112) is a 32px control-green pill at the right of its row;  
the floating panel (TWEAK86, TWEAK115) is in the card's viewport, phone screen-wide, otherwise card-wide;  
the Profile page's field is the card shell's underlined field (`card-shell-m3.css`, not loaded on the home page).  

Shared by both options:  

- An "Add your own choice" button styled as More choices (TWEAK108/TWEAK110), at the left of the More choices row (alone on that row when every choice fits, and on the voting face), shown only when `showsAddOwnRow()`.  
- Its panel: built like the Voting Instructions panel (same sheet rules, width, dragging, one panel open at a time, closed by maximizing, by the card returning to its front, or by another panel), its bottom on the bottom of the last bar of the face shown (clamped to the card), holding "This poll allows you to add your own choice.", the label "New Poll Choice", an underlined field like the Profile page's (placeholder "enter your choice here", the existing 35-character limit, counter and duplicate/too-soon/failure messages under it), and Cancel and Save buttons;  
  Save is disabled until there is text;  
  Enter saves and Escape cancels;  
  a save closes the panel and shows the "Choice added" snackbar.  
- The add-your-own row is removed where the button replaces it, and no longer takes a bar's place there.  
- Tests (written, not run) and artifacts (spec.md, contracts/ui.md, README, tasks.md) follow.  

Options:  

- **Option A (recommended)**: grid cards only, on every device and both faces;  
  a maximized card keeps today's add-your-own row, where there is room for it under the full list of choices.  
- **Option B**: every card, grid and maximized;  
  the add-your-own row is removed everywhere, and a maximized card shows the button under its last bar.  
- **Option C (chosen by the developer 2026-12-01 15:50, replaced by Option D)**: above phones, grid cards only (the maximized card's design comes later, so it keeps today's add-your-own row);  
  on phones, both grid and maximized cards;  
  every device, both faces;  
  the rest as shared above.  
- **Option D (chosen by the developer 2026-12-01 15:59)**: every card on every device, grid and maximized, both faces (Option B);  
  the add-your-own row is removed everywhere;  
  above phones a maximized card, which lists every choice and has no More choices, shows the button alone at the left of its row under the last bar;  
  the rest as shared above.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 16:05: Option D, chosen by the developer.  
✅ `src/public/pollCard.js` `src/public/pollCard-m3.css` `src/public/phone-card-m3.css` `src/public/add-own-m3.css` `tests/client-add-choice.test.ts` `tests/poll-card-assets.test.ts` `README.md` `spec.md` `contracts/ui.md` `tasks.md` Updated: 2026-12-01 16:05  

- `src/public/pollCard.js`:  
  - the add-your-own field row is gone;  
    each face has an "Add your own choice" button (`createAddOwnButton`), kept across redraws with its focus, first in the bars' foot row `li.more-item`: beside More choices / Show all on the results face, alone when every choice fits, on the voting face and when maximized above phones;  
  - the foot row's room is reserved before the bars are sized (`fitting`, `capacity`, the layouts' reserve), so the button takes no bar's place: with the tests' 259px area a card still shows nine bars;  
  - one panel per card (`createAddOwnPanel`, `openAddOwnFloat`, `closeAddOwnFloat`): its bottom on the bottom of the face's last bar (`lastBarBottom`), placed and dragged by the helpers it now shares with the Voting Instructions panel (`placeFloatPanel`, `wireFloatDrag`), one panel open at a time across both kinds;  
  - Save (disabled while empty, already listed or saving) or Enter adds the choice, closes the panel, shows "Choice added" and focuses the button (Cast or Maximize once the poll is full);  
    a refusal stays in the panel with the text kept;  
    Cancel or Escape closes it emptied;  
  - it closes when the card turns, is maximized or restored, a vote is cast, the card is unmounted or the poll stops taking choices;  
    while open it holds a compact Voting Center open, as the typed-in row did.  
- `src/public/pollCard-m3.css`, `src/public/phone-card-m3.css`: the button joins every More choices rule (control-green pill, 32px, a 48px tap target on phones) and takes the foot row's left end;  
  the panel joins the Voting Instructions panel's rules (including TWEAK114's Dark border).  
- `src/public/add-own-m3.css`: rewritten for the panel: the intro, the underlined field as on the Profile page (label in the control green, a 1px line turning 2px green on focus), counter, error line, and Cancel (outlined) and Save (control green, faded while disabled), tokens only.  
- Tests (written, not run: Run Tests is empty):  
  - `tests/client-add-choice.test.ts` rewritten for the button and panel, keeping every earlier case (who sees it, saving, duplicates, paste, refusals, live updates, the grid moving the card, holding the Voting Center, filling the poll, the results face), plus the panel's contents, its opening place, Cancel/Escape, the foot row's layout and closing on a turn;  
  - `tests/poll-card-assets.test.ts`: the sheet has no field row left.  
- Artifacts: README, `spec.md` FR-038, `contracts/ui.md` V20 and V60, `tasks.md` T151.  
- `npx tsc --noEmit` passes;  
  not yet seen in a browser.  

## TWEAK117 Line Height Tokens Without Hidden Factors  
[X] Resolved  
[ ] Run Tests  

Regarding the line spacing of poll-note and poll-instruction elements:  

in m3-tokens.css:
--crowdpoll-notes-poll-grid-line-height:1.25;
--crowdpoll-notes-maximized-line-height:2;

and in pollcard-m3.css:
.maximized-card-viewport .card-face .poll-notes{ --notes-line:calc(var(--crowdpoll-notes-maximized-line-height) * 1em); }
.maximized-card-viewport .card-face .voting-instruction{ --notes-line:calc(var(--crowdpoll-voting-instruction-maximized-line-height) * 0.75em); }  

It probably isn't a good idea to mix line-height calculations with different units (1em vs 0.75em)  
and to set the line height token in m3-tokens.css  
and then change it with a calc() when applying it in the CSS.  

Please provide your feedback on this.

### RECOMMENDATION

Logged 2026-12-01 16:14.  
Feedback: agreed on both points, with one distinction.  

- **The units are the same (`em`); the factors are not.**  
  `calc(token * 1em)` turns a unitless multiple into a length, which is needed: `--notes-line` also sizes the read more cut-outs (`height:var(--notes-line)`), and a unitless `line-height` cannot be a height.  
  The problem is the `0.75`: the Voting Instruction's maximized spacing is really `2 × 0.75 = 1.5`, while its token reads `2`;  
  the factor sits in two rules (`.maximized-card-viewport .card-face .voting-instruction` and `.maximized-instruction`) and is easy to miss or change in one place only.  
  `* 1.0em` on the grid rule is harmless but reads as if it might differ from the others.  
  (This came from TWEAK81, recorded there as the developer's hand edits.)  
- **A token should be the value it shows.**  
  The Voting Instruction already has its own tokens precisely so it can be spaced apart from the notes (`m3-tokens.css`: "it follows the notes until set apart");  
  the place to set it apart is the token, not the rule.  
- `em` is resolved against each box's own font size, so one token gives a proportional spacing at every size (13px grid boxes, 15px `.maximized-instruction`, the phone sizes);  
  that is the reason to keep the tokens unitless rather than in px.  

Recommendation (implemented at once, as the single recommendation; nothing changes on screen):  

- `src/public/m3-tokens.css`: `--crowdpoll-voting-instruction-maximized-line-height:1.5;` (no longer following the notes' `2`), with a note that rules multiply by `1em` only.  
- `src/public/pollCard-m3.css`: `* 1em` in all three Voting Instruction rules (was `* 1.0em`, `* 0.75em`, `* 0.75em`).  
- Tests (written, not run: Run Tests is empty): `tests/m3-assets.test.ts` expects the `1.5` token and that every line-height token in `pollCard-m3.css` is multiplied by `1em`;  
  its two existing `* 1em` checks and `tests/client-maximized.test.ts`'s, which the hand edits had broken, hold again.  
- Artifacts: `contracts/ui.md` V43, `tasks.md` T152.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 16:14: the recommendation.  
✅ `src/public/m3-tokens.css` `src/public/pollCard-m3.css` `tests/m3-assets.test.ts` `contracts/ui.md` `tasks.md` Updated: 2026-12-01 16:14  

- The maximized Voting Instruction's spacing now lives in its token (`1.5`), and every rule multiplies by `1em`;  
  the spacing on screen is unchanged.  
- To change it later, edit only `--crowdpoll-voting-instruction-maximized-line-height` (or the notes' tokens for the notes).  
- CSS only, so no type-check was needed.  

## TWEAK118 Maximized Notes Follow Their Line Height Token  
[X] Resolved  
[ ] Run Tests  

A followup to TWEAK117:  
I have the line height set the way I want it on the poll grid,  
and on the maximized view for the Voting Instruction.  
But the maximized view for the notes isn't responding.  
To demonstrate, I set the notes' maximized line height to `0.0`.  

  --crowdpoll-notes-poll-grid-line-height:1.5;
  --crowdpoll-notes-maximized-line-height:0.0;

  --crowdpoll-voting-instruction-poll-grid-line-height:var(--crowdpoll-notes-poll-grid-line-height);
  --crowdpoll-voting-instruction-maximized-line-height:1.5;


### RECOMMENDATION

Logged 2026-12-01 16:29.  
Cause, from `src/public/pollCard-m3.css`:  
on the maximized card the in-card notes box is hidden (`.maximized-card-viewport .poll-notes{ display:none; }`), and the notes are shown in the `.maximized-notes` panel instead;  
that panel's line height was the fixed `var(--md-sys-typescale-body-large-line-height)`, so `--crowdpoll-notes-maximized-line-height` reached only the hidden box (`.maximized-card-viewport .card-face .poll-notes{ --notes-line:... }`) and never anything on screen.  
The Voting Instruction responded because its maximized panel (`.maximized-instruction`) already used its token.  

- `src/public/pollCard-m3.css`: `.maximized-notes` takes `line-height:calc(var(--crowdpoll-notes-maximized-line-height) * 1em)`, as `.maximized-instruction` does;  
  the rule for the hidden box goes, as it styled nothing.  
- With the demonstration value `0.0` the maximized notes' lines will now overlap: set the token back to the spacing wanted.  
- Tests (written, not run: Run Tests is empty): `tests/m3-assets.test.ts`.  
- Artifacts: `contracts/ui.md` V43, `tasks.md` T153.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 16:29: the recommendation.  
✅ `src/public/pollCard-m3.css` `tests/m3-assets.test.ts` `contracts/ui.md` `tasks.md` Updated: 2026-12-01 16:29  

- The maximized notes now follow `--crowdpoll-notes-maximized-line-height`, on every device.  
- Tests (written, not run: Run Tests is empty): `tests/m3-assets.test.ts` checks the `.maximized-notes` line height, that the in-card box stays hidden on the maximized card, and that the dead rule is gone.  
- CSS only, so no type-check was needed.  

## TWEAK119 Phone Button Row Spacing And Label Centring  
[X] Resolved  
[ ] Run Tests  

On Phone, Poll Grid, i manually tweaked some of the margins.  

Here are a couple more tweaks I would like to have done:

![alt text](image-46.png)

### RECOMMENDATION

Logged 2026-12-01 16:45.  
Grounded in `src/public/phone-card-m3.css` with the developer's hand edits kept: the foot row's button is a 48px tap target drawing a 32px pill 8px in from its top and bottom;  
the row's `margin-block:-4px` leaves 4px of the target under the pill, then the front's bar area keeps `margin-bottom:12px` and the foot `margin-top:0px`: about 16px from the pill to the foot.  
The label is centred in the 48px target, but the poll labels' face sits low in its line box, so it looks nearer the pill's bottom.  

- The foot row's bottom margin becomes `-8px` (`margin-block:-4px -8px`, the top kept), so the row ends at the pill's bottom;  
  on the front, while a foot row shows, the bar area's bottom margin is `4px` (`.card-front .bar-scroll-wrap:has(.more-item)`): 4px from the pill to the foot, as above phones (TWEAK112);  
  cards without the row keep their 12px.  
- The buttons' padding becomes `0 24px 2px`, lifting the label 1px;  
  if it still looks low, `3px` lifts it another half pixel.  
- Both buttons (Add your own choice, More choices / Show all) take both changes;  
  the phone's voting face is unchanged.  
- Also fixed: TWEAK116's `:is(.results-list, .voting-list)` selector had broken a check in `tests/phone-sheets.test.ts` and one in `tests/poll-card-assets.test.ts` that named the old selector.  
- Tests (written, not run: Run Tests is empty): `tests/phone-sheets.test.ts`, `tests/poll-card-assets.test.ts`.  
- Artifacts: `tasks.md` T154.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 16:45: the recommendation.  
✅ `src/public/phone-card-m3.css` `tests/phone-sheets.test.ts` `tests/poll-card-assets.test.ts` `tasks.md` Updated: 2026-12-01 16:45  

- On a phone's grid card, the button row now sits 4px above the vote count line (was about 16px), and the buttons' labels sit 1px higher.  
- CSS only, so no type-check was needed;  
  not yet seen in a browser.  

## TWEAK120 Edit Profile Icon In Menu Colours  
[X] Resolved  
[ ] Run Tests  

On the Avatar menu,  
make the "Edit Profile" icon have the same coloring as the other icons:    

![alt text](image-47.png)  

In Light and Dark color schemes.   

### RECOMMENDATION

Logged 2026-12-01 17:13.  
Grounded in `src/public/app.js`: every avatar menu glyph is a circle in `currentColor` with its figure in `var(--paper)`, so it follows the menu's colours in both schemes, except `PROFILE_GLYPH`, which kept the fixed greys `#8093a7` / `#e8edf2` it shares with the tab icons;  
the tab icons map those greys to theme colours in `header-tab-bar-m3.css` (`.tab-icon [fill="#8093a7" i]`), but the menu's `.avatar-menu-icon` has no such mapping.  

- `src/public/app.js`: `PROFILE_GLYPH`'s circle is `currentColor` and its head and shoulders `var(--paper)`, as the other glyphs are;  
  the silhouette is unchanged.  
- Tests (written, not run: Run Tests is empty): `tests/client-create-poll-item.test.ts`.  
- Artifacts: `tasks.md` T155.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 17:13: the recommendation.  
✅ `src/public/app.js` `tests/client-create-poll-item.test.ts` `tasks.md` Updated: 2026-12-01 17:13  

- The Edit Profile icon now has the menu's green circle and light figure, in Light and Dark, like the others.  
- Tests (written, not run: Run Tests is empty): `tests/client-create-poll-item.test.ts` expects the menu colours on Edit Profile and no fixed grey in any menu glyph.  
- `npx tsc --noEmit` passes.  

## TWEAK121 Add Choice Panel Padding, Label And Button Sizes  
[X] Resolved  
[ ] Run Tests  

![alt text](image-48.png) 



### RECOMMENDATION

Logged 2026-12-01 17:22.  
Grounded in `src/public/add-own-m3.css` (the panel's contents), the padding the add-your-own panel shares with the Voting Instructions panel (`8px 6px`, `pollCard-m3.css`), and the More choices button above phones, whose size `pollCard.js` set inline from the bars' label size (up to 16px), while Add your own choice had no size of its own (a button's default).  

- `src/public/add-own-m3.css`:  
  - `.card-viewport > .add-own-float{ padding-left:30px; }` (a stronger selector, as the shared padding rule comes later in the page);  
  - `.add-own-label`: `font-family:var(--crowdpoll-branding-title-font)`, `color:var(--md-sys-color-on-surface)`.  
- Above phones, More choices, Show all and Add your own choice all take `font-size:var(--md-sys-typescale-label-large-size)` (`pollCard-m3.css`), the size the phone layout and the header's Log In already use;  
  `pollCard.js` no longer sizes More choices from the bars.  
- Tests (written, not run: Run Tests is empty): `tests/client-add-choice.test.ts`, `tests/client-wide-card.test.ts`, `tests/poll-card-assets.test.ts`.  
- Artifacts: `tasks.md` T156.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 17:22: the recommendation.  
✅ `src/public/add-own-m3.css` `src/public/pollCard-m3.css` `src/public/pollCard.js` `tests/client-add-choice.test.ts` `tests/client-wide-card.test.ts` `tests/poll-card-assets.test.ts` `tasks.md` Updated: 2026-12-01 17:22  

- The add-your-own panel has 30px on its left;  
  "New Poll Choice" is in the title face and the text colour;  
  More choices and Add your own choice are one size (Label Large) on every device.  
- Tests (written, not run: Run Tests is empty): the panel's padding and label rule, no inline size on More choices, and the shared Label Large size.  
- `node --check` passes on `pollCard.js`;  
  not yet seen in a browser.  

## TWEAK122 Where The Add Choice Intro Gets Its Size  
[X] Resolved  
[ ] Run Tests  

wher is the font-size of
.add-own-intro  
set?

### RECOMMENDATION

Logged 2026-12-01 17:38.  
A question, answered from the code;  
no change.  

- `.add-own-intro` sets no size of its own (`src/public/add-own-m3.css` gives it only `margin:0 0 12px`);  
  it inherits from the panel.  
- The panel takes it from the rule it shares with the floating Voting Instructions, `.voting-instruction-float, .add-own-float{ ... font-size:var(--crowdpoll-notes-size); }` in `src/public/pollCard-m3.css` (about line 920), which also gives it the Voting Instruction's face, weight, tracking and line height.  
- `--crowdpoll-notes-size` is `13px` (`src/public/m3-tokens.css`, about line 317) and `16px` in the phone block (about line 406).  
- So the intro is the size of the notes and the Voting Instruction;  
  changing `--crowdpoll-notes-size` changes all three.  
  To size the intro alone, a `font-size` on `.add-own-intro` in `add-own-m3.css` (with a token) would do it: add a TWEAK if wanted.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 17:38: answered, no change.  
✅ No files changed. Updated: 2026-12-01 17:38  

- `.add-own-intro` inherits `font-size:var(--crowdpoll-notes-size)` from the panel's shared rule in `pollCard-m3.css`.  

## TWEAK123 Add Choice Intro Close Under The Field  
[X] Resolved  
[ ] Run Tests  

![alt text](image-49.png) 


### RECOMMENDATION

Logged 2026-12-01 17:52.  
Grounded in the developer's hand edits: `pollCard.js` now builds the panel as field, intro, buttons, and `add-own-m3.css` gives the intro `margin:0 0 0px` and Body Medium;  
the space above the intro is the field's own `margin:0 0 16px`.  

- `src/public/add-own-m3.css`: `.add-own-field` bottom margin `4px` (the intro 4px under the field's line);  
  `.add-own-intro` bottom margin `16px` (the gap now above Cancel and Save);  
  the intro's size and the order are kept as the developer set them.  
- `src/public/pollCard.js`: only the stray space in `panel.append( field, ...)` tidied, with a note on the order.  
- Tests (written, not run: Run Tests is empty): `tests/client-add-choice.test.ts` (the order and both margins).  
- Artifacts: `contracts/ui.md` V60, `tasks.md` T157.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 17:52: the recommendation.  
✅ `src/public/add-own-m3.css` `src/public/pollCard.js` `tests/client-add-choice.test.ts` `contracts/ui.md` `tasks.md` Updated: 2026-12-01 17:52  

- "This poll allows you to add your own choice." now sits 4px under the field's line, with 16px between it and Cancel / Save.  
- `node --check` passes on `pollCard.js`;  
  not yet seen in a browser.  

## TWEAK124 Clipped Focus Ring After Enter  
[X] Resolved  
[ ] Run Tests  

This one is strange. 
After add a choice and clicing Save, everything looks good.  

However, when adding a choice and hiuutting Enter, the "Add choice" button now looks strange:  

![alt text](image-50.png)

### RECOMMENDATION

Logged 2026-12-01 18:02.  
Cause, from `src/public/pollCard-m3.css` and `pollCard.js`: after a successful save the panel closes and focus goes back to Add your own choice;  
after Enter (a keypress) the browser shows that focus as `:focus-visible`, after a mouse click on Save it does not, which is why only Enter showed it.  
The ring is a 3px outline 2px outside the pill, but the foot row sits inside the bar area, whose `overflow:hidden` cuts the ring off at the row's edges, leaving the clipped arc in the picture.  

- Above phones, the focus ring of More choices, Show all and Add your own choice is drawn inside the pill: `outline:2px solid var(--crowdpoll-color-on-control); outline-offset:-5px`, the label's colour on the green (the pair TWEAK110 already checks), so nothing is clipped;  
  keyboard users still see where focus is.  
- Phones already draw their ring inside the 48px target (`outline-offset:-6px`) and are unchanged.  
- Tests (written, not run: Run Tests is empty): `tests/poll-card-assets.test.ts`.  
- Artifacts: `tasks.md` T158.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 18:02: the recommendation.  
✅ `src/public/pollCard-m3.css` `tests/poll-card-assets.test.ts` `tasks.md` Updated: 2026-12-01 18:02  

- After Enter, Add your own choice shows a thin light ring inside its pill instead of the clipped outer ring.  
- CSS only, so no type-check was needed;  
  not yet seen in a browser.  

## TWEAK125 Inner Ring Button Style On Poll Cards  
[X] Resolved  
[ ] Run Tests  

The artifact still exists, though it now fits within the normal bounds of the button.    
![alt text](image-51.png)   

This is actually a great looking button that I didn't think of.  

Let's make all buttons on the Poll Card,
on grid and maximized,  
Light and Dark schemes,  
Phone and non-phone. 


### RECOMMENDATION

Logged 2026-12-01 18:07.  
Grounded in `src/public/pollCard.js` and the card sheets: the look in the picture is TWEAK124's keyboard focus ring, a 2px light ring (`--crowdpoll-color-on-control`) 5px inside a green pill;  
the card's text buttons are More choices / Show all, Add your own choice, Cast this vote (top and bottom copies), and the add-your-own panel's Save (all filled green) and Cancel (outlined);  
its other buttons are icons (Share, Follow, Maximize, the panels' X).  
The requirement can be read in three ways:  

- **Option A (recommended): the inner ring becomes the resting look of every filled green text button on the card** — More choices, Show all, Add your own choice, Cast this vote and Save — on grid and maximized cards, both schemes, phone and non-phone;  
  drawn as an inset ring (`box-shadow`), so the bar area cannot clip it;  
  keyboard focus then needs a different cue, so focus thickens the ring to 3px and adds the focus state layer;  
  a disabled Cast this vote or Save keeps its ring at the button's disabled opacity;  
  Cancel (outlined) and the icon buttons are unchanged.  
- **Option B: the inner ring becomes only the keyboard focus ring of every card button**, filled and outlined (in the label's colour), the icons included;  
  the resting look is unchanged, so the ring appears only after Tab or Enter, as it did in the picture.  
- **Option C: Option A, and the outlined Cancel also gets an inner ring**, in `--crowdpoll-color-control-on-card` inside its outline, so every text button on the card shares the look.  

Contrast: the ring is the label's colour on the green, a pair already checked (TWEAK110);  
Option C's Cancel ring would join the Required pairs in `devScripts/COLOR-CONTRAST.md`.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 18:10: Option A.  
✅ `src/public/pollCard-m3.css` `src/public/phone-card-m3.css` `src/public/add-own-m3.css` `tests/poll-card-assets.test.ts` `contracts/ui.md` `tasks.md` Updated: 2026-12-01 18:10  

- Every filled button on the poll card — More choices / Show all, Add your own choice, Cast this vote (both copies) and the add-your-own Save — shows a 2px ring in its label's colour inside its pill at rest, on grid and maximized cards, Light and Dark, phone and non-phone.  
  - Above phones and for Cast this vote and Save everywhere: `outline:2px solid` (the label's colour) with `outline-offset:-5px`;  
    a disabled Cast this vote or Save draws the ring in its dimmed label colour.  
  - On phones the foot row's pill is drawn by `::before` inside a 48px target, so the ring is an inset `box-shadow` on that pill.  
- Keyboard focus thickens the ring to 3px (`outline-offset:-6px`, or the inset shadow on phones), with the focus state layer where the button has one.  
- Cancel (outlined) and the icon buttons are unchanged.  
- Also fixed: a TWEAK116-stale selector check in `tests/poll-card-assets.test.ts`.  
- Tests (written, not run: Run Tests is empty): `tests/poll-card-assets.test.ts`.  
- Artifacts: `contracts/ui.md` V61, `tasks.md` T159.  
- CSS only, so no type-check was needed;  
  not yet seen in a browser.  

## TWEAK126 Maximized Add Choice Button Above The First Bar  
[X] Resolved  
[ ] Run Tests  


![alt text](image-53.png)

This also applies to phone devices:  
![alt text](image-52.png)


### RECOMMENDATION

Logged 2026-12-01 18:24.  
Grounded in `src/public/pollCard.js`: Add your own choice is placed by `renderPollResults` and `renderVotingOptions` in the bars' foot row `li.more-item`, on grid and maximized cards alike (TWEAK116);  
both pictures are maximized cards, one above phones and one on a phone.  

- On a maximized card, on every device and both faces, the button goes in a row of its own above the first bar, right-aligned: `li.more-item.is-top-row`, built by a shared `addOwnTopRow()`;  
  above phones the row is 32px and 4px above the first bar (as the foot row is below the last), and its room is reserved before the bars are sized;  
  on phones the 48px target's pill lines up with the row's top.  
- Show all / Show fewer choices stays in the foot row;  
  grid cards are unchanged.  
- The panel opens just under the button on a maximized card (4px below its row) rather than with its bottom on the last bar, which on a long list would be far from the button;  
  it can still be dragged.  
- Tests (written, not run: Run Tests is empty): `tests/client-add-choice.test.ts`, `tests/phone-sheets.test.ts`, `tests/poll-card-assets.test.ts`.  
- Artifacts: README, `contracts/ui.md` V60, `tasks.md` T160.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 18:24: the recommendation.  
✅ `src/public/pollCard.js` `src/public/pollCard-m3.css` `src/public/phone-card-m3.css` `tests/client-add-choice.test.ts` `tests/phone-sheets.test.ts` `tests/poll-card-assets.test.ts` `README.md` `contracts/ui.md` `tasks.md` Updated: 2026-12-01 18:24  

- Maximized, on phones and above, Add your own choice now sits above the first bar at the right, on both faces, and its panel opens under it.  
- `npx tsc --noEmit` and `node --check` pass;  
  not yet seen in a browser.  

## TWEAK127 Read More At The Right Of Both Boxes  
[X] Resolved  
[ ] Run Tests  

On phone devices,  
I want the "read more..." label of the poll notes to be moved to the right,  
like the "read more..." is moved to the right in the Voting Instructions  
in this screenshot:  
![alt text](image-55.png)

And on the non-phone devices as well,    
![alt text](image-54.png) 

Notice that I messed up the right padding of the Voting Instruction text.  
Please fix that up.




### RECOMMENDATION

Logged 2026-12-01 18:48.  
Grounded in the developer's hand edit in `src/public/phone-card-m3.css`: the phone Voting Instruction's read more had its padding set to `0 0px` (it was `0 12px`), which moved its label 12px right but left its green hover pill with no room either side of the text;  
the notes' read more kept `right:8px` and `padding:0 12px` (its label 20px from the box's edge), on phones and above, as did the Voting Instruction's above phones.  

- Both read mores (notes and Voting Instruction), on phones and above, take `right:0` and `padding:0 8px`: the label ends 8px from the box's right edge, where the developer put the phone Voting Instruction's, and the hover pill has 8px each side, reaching the box's edge.  
- This also undoes the `0 0px` padding, the "messed up" right padding, without moving the label back.  
- Read less, which is the same button, moves with it;  
  the maximized card's X is unchanged.  
- Tests (written, not run: Run Tests is empty): `tests/client-poll-notes.test.ts`.  
- Artifacts: `tasks.md` T161.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 18:48: the recommendation.  
✅ `src/public/pollCard-m3.css` `src/public/phone-card-m3.css` `tests/client-poll-notes.test.ts` `tasks.md` Updated: 2026-12-01 18:48  

- The notes' read more now lines up with the Voting Instruction's at the right of the box, on phones and above, and both have 8px of padding again.  
- CSS only, so no type-check was needed;  
  not yet seen in a browser.  

## TWEAK128 Phone Add Choice Panel Left Padding  
[X] Resolved  
[ ] Run Tests  

On non-phone devices,  
I have the left-padding on Poll grid floating "Add Poll" panel.  
![alt text](image-56.png)  

Please add some more left-padding for the phone devices: 
![alt text](image-57.png)


### RECOMMENDATION

Logged 2026-12-01 19:04.  
Grounded in `src/public/add-own-m3.css`, where the developer set `.card-viewport > .add-own-float{ padding-left:20px; }` for every device;  
on a phone the panel spans the screen (`placeFloatPanel`), so its contents start about 20px from the screen's edge while the card's bars start further in.  

- `src/public/phone-card-m3.css` (loaded after `add-own-m3.css`, same selector): `.card-viewport > .add-own-float{ padding-left:32px; }`, inside the phone block;  
  above phones the developer's 20px is unchanged.  
- Also fixed: `tests/client-add-choice.test.ts` still expected TWEAK121's 30px.  
- Tests (written, not run: Run Tests is empty): `tests/client-add-choice.test.ts`.  
- Artifacts: `tasks.md` T162.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 19:04: the recommendation.  
✅ `src/public/phone-card-m3.css` `tests/client-add-choice.test.ts` `tasks.md` Updated: 2026-12-01 19:04  

- On phones the add-your-own panel has 32px of left padding;  
  change that value in the phone block to taste.  
- CSS only, so no type-check was needed;  
  not yet seen in a browser.  

## TWEAK129 One And Three Quarter Lines And Panel Right Padding  
[X] Resolved  
[ ] Run Tests  

![alt text](image-58.png)


### RECOMMENDATION

Logged 2026-12-01 19:10.  
Grounded in `src/public/pollCard-m3.css`: a clipped notes or Voting Instruction box shows two lines, the second shortened by a right float (`.poll-notes-cut`, `.voting-instruction-cut`) half the line wide, where read more sits;  
the floating Voting Instructions panel shares `padding:12px 14px` with the add-your-own panel.  

- Both cut-outs become `width:max(25%, 92px)`: the second line runs three quarters of the way (1.75 lines), on phones and above, and never leaves read more (about 86px with its padding) less room than it needs on a narrow box.  
- The floating Voting Instructions panel takes `padding-right:18px` (`.card-viewport > .voting-instruction-float`), 4px more, on phones and above;  
  the add-your-own panel is unchanged.  
- The in-card Voting Instruction box (the box the arrow lands on, its text reaching its right edge) is not changed: say if it should also get 4px on its right.  
- Also fixed: `tests/client-voting-instruction-float.test.ts` looked for a `.voting-instruction-float{` rule that TWEAK116 had merged with the add-your-own panel's.  
- Tests (written, not run: Run Tests is empty): `tests/client-poll-notes.test.ts`, `tests/client-voting-instruction-float.test.ts`.  
- Artifacts: `contracts/ui.md` V43, V54, `tasks.md` T163.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 19:10: the recommendation.  
✅ `src/public/pollCard-m3.css` `src/public/pollCard.js` (comments) `tests/client-poll-notes.test.ts` `tests/client-voting-instruction-float.test.ts` `contracts/ui.md` `tasks.md` Updated: 2026-12-01 19:10  

- Clipped notes and Voting Instructions now show 1.75 lines;  
  the floating Voting Instructions panel has 4px more right padding.  
- `node --check` passes;  
  not yet seen in a browser.  

## TWEAK130 Voting Instruction Text Clear Of The Right Edge  
[X] Resolved  
[ ] Run Tests  

This screenshot shows the Voting Instructions text is touching the right edge of its container.
![alt text](image-59.png)

### RECOMMENDATION

Logged 2026-12-01 19:13.  
Grounded in the card sheets: the in-card Voting Instruction box has no right padding (`padding:5px 0 5px 14px` in `pollCard-m3.css`, `6px 0 6px 16px` on phones), so its wrapped text runs to the box's edge;  
read more is placed absolutely at the edge (TWEAK127) and does not depend on that padding.  

- `src/public/pollCard-m3.css`: `.card-face .voting-instruction:not([hidden]){ padding-right:6px; }` (6px, the front's left padding);  
  `src/public/phone-card-m3.css`: the phone box's padding becomes `6px 6px 6px 16px`.  
- Grid and maximized, both faces;  
  read more stays at the edge, and the notes box is unchanged (say if it should match).  
- Also fixed: `tests/client-voting-instruction.test.ts` had a string literal broken over two lines (a syntax error that stopped the file from running).  
- Tests (written, not run: Run Tests is empty): `tests/client-voting-instruction.test.ts`.  
- Artifacts: `tasks.md` T164.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 19:13: the recommendation.  
✅ `src/public/pollCard-m3.css` `src/public/phone-card-m3.css` `tests/client-voting-instruction.test.ts` `tasks.md` Updated: 2026-12-01 19:13  

- The Voting Instruction's text now stops 6px short of its box's right edge, on phones and above.  
- `npx tsc --noEmit` passes;  
  not yet seen in a browser.  

## TWEAK131 Phone Maximized Poll Tab Menu Above The Card  
[X] Resolved  
[ ] Run Tests  

On Phone devices,  Maxaimized view,  
move the Poll Tab Menu above the Poll card:  

![alt text](image-61.png) 

The Tab items will be similar to the Main Tab menu,  
i.e. icon with the wrapped text to the right of it  

The items will be (in this order):  
Poll Results  
Vote
Voting Trend  
Who Voted
Articles

Poll Results is the default tab when the Maximized view is shown when 
- the user clicked the Maximize icon
- or the user clicked "More choices"  

If the user clicked a bar to get to the Maximized view from the Poll Grid,  
the Vote tab is shown.  
The contents of the vote tab is just the backside of the Poll Card.  
When the vote tab is clicked from any of the other tabs,  
the flip from front to back animation is triggered.  
If the user clicks the Poll Results tab from the Vote tab, the flip from back to front animation is triggered.   

Create tokens for the colors of the Poll Tab Menu items, 
including the icons and text, enabled, active and diabled,  
to ensure consistent styling across the Maximized view on Phone devices.  

If there are any clarifications required, ask.  








### CLARIFICATIONS

Logged 2026-12-01 19:26.  
Grounded in `src/public/tabs.js` (`syncExtras`, `showExtra`, `.extras-tab` with `data-extra` = `notes`, `graph`, `voters`) and `pollCard.js`: on a phone the maximized view already has a tab bar, under the card, of Read More (the notes), Polling History (the line graph) and Who Voted;  
a tab the poll lacks is shown disabled (`aria-disabled`), and the leftmost the poll has is shown first.  
Questions, each with the default that will be used if left unanswered:  

1. Does the new menu replace that bar, its tabs becoming Voting Trend (Polling History), Who Voted and Articles (Read More, the notes)?  
   Or is Articles something new, beside the notes?  
   Default: it replaces the bar, and Articles is the notes renamed.  
2. While Voting Trend, Who Voted or Articles is chosen, is the card hidden (one thing shown under the menu), or does the card stay above it, as the panels do now?  
   Default: the card is hidden;  
   only the chosen tab's content shows.  
3. When Vote can't be used (the poll is closed, the viewer may not vote, or is signed out), is the Vote tab disabled, or hidden?  
   And when the card turns by itself (tapping a bar, Cast this vote, the ballot's back arrow), does the active tab follow it?  
   Default: disabled, as a missing extra is today;  
   the active tab always follows the face shown.  
4. Is the menu fixed under the site's header while the page scrolls, or does it scroll away with the card?  
   Default: it scrolls with the page.  
5. Token values: start the new Poll Tab Menu tokens (icon and text, enabled, active, disabled, plus the active indicator and the bar's background) at the main tab bar's current colours, in both schemes, so nothing changes in look until they are tuned?  
   Default: yes, each new token set to the main tab bar's matching value.  
6. Icons for the two new tabs: Poll Results as a small bar chart, Vote as a ballot box with a tick;  
   Voting Trend, Who Voted and Articles keep the current icons.  

Answered 2026-12-01 19:31:  

1. The menu replaces the bar under the card;  
   Articles is the notes renamed.  
2. Only the chosen tab's content shows under the menu;  
   the card is hidden while Voting Trend, Who Voted or Articles is chosen.  
3. Vote is disabled when it can't be used;  
   the active tab follows the face the card shows.  
4. The menu stays fixed under the site's header while the page scrolls (sticky);  
   its new tokens start at the main tab bar's colours, in both schemes.  
5. Icons: as proposed (question 6), no objection.  

### RECOMMENDATION

Logged 2026-12-01 19:35.  
Built on the answers above.  

- `src/public/index.html`: the tab bar moves out of the right column to the maximized view's first child, above the card, as the **Poll Tab Menu**: Poll Results, Vote, Voting Trend, Who Voted, Articles (`data-extra` `results`, `vote`, `graph`, `voters`, `notes`), each an icon and a `.extras-tab-label`;  
  Poll Results is a small bar chart, Vote a ballot box with a tick, the others keep their icons.  
- `src/public/tabs.js`:  
  - `maximize()` opens on Vote when a bar opened the view, on Articles from the notes line, else on Poll Results (Maximize, More choices);  
  - `syncExtras` keeps Poll Results always usable, Vote while the card is on its ballot or `card.mayVote()`, the sections while the poll has them, and sets `dataset.shown` on the view;  
  - `showExtra`: leaving Vote awaits `card.showResultsFace()` (the discard dialog when choices are unsaved), choosing Vote shows the card and then `card.openBallot(null)`, so the flip is seen;  
  - `followFace` (the card's `onFace`) keeps the active tab on the face when a bar, Cast this vote or the ballot's back arrow turns the card;  
  - `revealNotes` no longer scrolls on a phone, as Articles shows alone under the menu.  
- `src/public/pollCard.js`: the card offers `showResultsFace()`, `mayVote()`, `openBallot()` and `isFlipped`.  
- `src/public/phone-card-m3.css`: the menu is sticky at `--fixed-chrome-height`, its items laid out as the Home tab bar's on a phone (20px icon, the label beside it, 50px tall, 5px indicator), scrolling sideways if five don't fit;  
  `results` / `vote` hide the sections, the others hide the card.  
- `src/public/m3-tokens.css`: `--crowdpoll-poll-tab-background`, `-text`, `-icon`, `-active-text`, `-active-icon`, `-active-indicator`, `-disabled-text`, `-disabled-icon`, in both schemes, each at the main tab bar's value.  
- Above phones nothing changes: the menu stays hidden and the panels beside the card are as before.  
- Tests (written, not run: Run Tests is empty): `tests/client-phone-view.test.ts`, `tests/client-maximized.test.ts`, `tests/client-who-voted.test.ts`, `tests/phone-sheets.test.ts` (several of its older checks on the bar were already stale and are replaced).  
- Artifacts: README, spec FR-039, `contracts/ui.md` V62, `tasks.md` T165.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 19:35: the recommendation, from the clarification answers.  
✅ `src/public/index.html` `src/public/tabs.js` `src/public/pollCard.js` `src/public/phone-card-m3.css` `src/public/m3-tokens.css` `tests/client-phone-view.test.ts` `tests/client-maximized.test.ts` `tests/client-who-voted.test.ts` `tests/phone-sheets.test.ts` `README.md` `spec.md` `contracts/ui.md` `tasks.md` Updated: 2026-12-01 19:35  

- On a phone, a maximized card has the sticky Poll Tab Menu above it;  
  Vote and Poll Results flip the card, and the other tabs show alone in its place.  
- `npx tsc --noEmit` and `node --check` pass;  
  not yet seen in a browser, and the flip, the sticky menu and five tabs on a narrow phone are worth checking there.  

## TWEAK132 Poll Tab Menu Beside The Back Arrow, Square Bottom  
[X] Resolved  
[ ] Run Tests  

![alt text](image-62.png)


### RECOMMENDATION

Logged 2026-12-01 20:06.  
Grounded in the phone sheets: the back arrow (`#maximizedBack`) is fixed 12px under the header (`.back-arrow-bar`, `back-arrow-m3.css`), 16px from the screen's left (`phone-m3.css`), a 48px target, so it ends 64px from the left;  
the column starts 14px in (`.container`), and the Poll Tab Menu (TWEAK131) started there, under the arrow, sticking flush under the header.  

- `src/public/phone-card-m3.css` `.extras-tabs`:  
  - `margin-left:54px`: the menu starts 4px past the arrow's target, on its row;  
  - sticky `top:calc(var(--fixed-chrome-height, 0px) + 12px)`, the arrow's own offset, so the two stay on one row once the page scrolls (it was flush under the header, 12px above the arrow);  
  - `border-radius` small at the top, square at the bottom.  
- Tests (written, not run: Run Tests is empty): `tests/phone-sheets.test.ts`.  
- Artifacts: `contracts/ui.md` V62, `tasks.md` T166.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 20:06: the recommendation.  
✅ `src/public/phone-card-m3.css` `tests/phone-sheets.test.ts` `contracts/ui.md` `tasks.md` Updated: 2026-12-01 20:06  

- The Poll Tab Menu now sits beside the back arrow, on its row, with square bottom corners.  
- CSS only, so no type-check was needed;  
  not yet seen in a browser.  

## TWEAK133 Phone Maximized Menu Row And Smaller Bars  
[X] Resolved  
[ ] Run Tests  

![alt text](image-63.png) 


### RECOMMENDATION

Logged 2026-12-01 20:27.  
Measured in headless Chrome at phone width against the running dev server (`localhost:8080`), before the change:  

- the back arrow (36px) sat 6px under the tab bar's bottom, its middle 24px above the menu's middle;  
- the menu's place depended on how the view was opened: 30px under the tab bar after a Maximize tap, 70px after loading the poll's address, because `--fixed-chrome-height` counts the back arrow's 40px row only when it is measured after that row appears;  
- a maximized card's bars were 28px with 22.5px labels (1.25 x Label Large).  

Changes:  

- `src/public/fixedChrome.js`: a new `--fixed-chrome-height-tabs`, the tab bar's own bottom edge.  
- `src/public/phone-card-m3.css` `.extras-tabs`: 15px under that edge (half the 30px seen), at rest and stuck alike, whichever way the view was opened (`top` and a `margin-top` computed from both chrome heights);  
  `z-index:40`, so it draws over the back arrow's band.  
- `src/public/phone-m3.css`: the back arrow's `top:22px`, centring it on the menu.  
- A maximized card's bars on a phone: 26px (`PHONE_MAXIMIZED_BAR_HEIGHT` in `pollCard.js`) with labels and percentages at 1.125 x Label Large (20.25px);  
  the grid's bars are unchanged.  
- Measured after: the menu at 129–179px and the arrow's middle at 154px (the menu's middle) in both ways of opening, bars 26px at 20.25px.  
- Tests (written, not run: Run Tests is empty): `tests/client-fixed-chrome.test.ts`, `tests/client-phone-card.test.ts`, `tests/phone-sheets.test.ts`.  
- Artifacts: `contracts/ui.md` V62, `tasks.md` T167.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 20:27: the recommendation.  
✅ `src/public/fixedChrome.js` `src/public/phone-card-m3.css` `src/public/phone-m3.css` `src/public/pollCard.js` `tests/client-fixed-chrome.test.ts` `tests/client-phone-card.test.ts` `tests/phone-sheets.test.ts` `contracts/ui.md` `tasks.md` Updated: 2026-12-01 20:27  

- The menu row is 15px under the tab bar with the back arrow on its middle, and a maximized card's bars are 2px shorter with slightly smaller labels.  
- `npx tsc --noEmit` and `node --check` pass;  
  checked in headless Chrome at phone width.  

## TWEAK134 What The Text On Fill Contrast Is Based On  
[X] Resolved  
[ ] Run Tests  

What is the RESULTS_TEXT_ON_FILL_CONTRAST = 3.5 
based on?  
Is there a standard this is following?

### RECOMMENDATION

Logged 2026-12-01 22:26.  
A question, answered from the code;  
no change.  

- The value is `4.5`, not `3.5`: `const RESULTS_TEXT_ON_FILL_CONTRAST = 4.5;` in `src/public/pollCard.js` (line 129), unchanged since the last commit.  
- The standard is WCAG 2.2 level AA, Success Criterion 1.4.3 Contrast (Minimum): normal text needs at least 4.5:1 against what it sits on.  
  `devScripts/COLOR-CONTRAST.md` names it at the top (lines 9–14) and lists "4.5:1 for text over a bar's fill (black or white)" among its house rules.  
- WCAG lowers this to 3:1 only for large text: at least 24px, or 18.66px bold.  
  The bar labels are `--md-sys-typescale-label-large-size` at weight 500 (not bold): 14px, 18px on a phone and 20.25px on a maximized phone card (TWEAK133).  
  All are under 24px, so 4.5:1 applies.  
- 3:1 is also WCAG's figure for non-text contrast (SC 1.4.11), used here for a control's boundary, a selected state and a chart mark;  
  3.5 is not a WCAG threshold.  
- How it is used: text on a fill is black or white, whichever contrasts more;  
  a colour listed in `TEXT_ON_FILL_OVERRIDES` keeps its chosen text colour only while that reaches 4.5:1;  
  a selected ballot row's fill is darkened until white reaches 4.5:1 (`whiteTextFillOf`).  
  `tests/color-contrast.test.ts` checks these.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 22:26: answered, no change.  
✅ No files changed. Updated: 2026-12-01 22:26  

- `RESULTS_TEXT_ON_FILL_CONTRAST` is 4.5, the WCAG 2.2 AA minimum for normal text (SC 1.4.3);  
  the bar labels are below WCAG's large-text size, so the 3:1 allowance does not apply.  

## TWEAK135 No Bar Text Black In Light Scheme  
[X] Resolved  
[ ] Run Tests  

The main color I am concerned about is 
const SEMANTIC_NEGATIVE_COLOR = '#EC0606';

On the LIGHT scheme, the text is showing as black.  
Yet on https://webaim.org/resources/contrastchecker/
it is showing a contrast of 4.56: 
![alt text](image-64.png)

### RECOMMENDATION

Logged 2026-12-01 22:45.  
The checker is right: white on `#EC0606` is 4.57:1, which passes 4.5:1.  
Black is 4.60:1, a hair higher, but white was chosen by eye, so the Light list asks for white.  
The bug is in `TEXT_ON_FILL_OVERRIDES` (`src/public/pollCard.js`): it is one map for both schemes, and No is `#EC0606` in both.  
The object literal lists `'#EC0606'` twice, white under LIGHT and black under DARK;  
the later key wins, so the map holds only black, and Light draws No in black (black passes 4.5:1, so nothing rejects it).  
No other key collides (`'#D900B6'` was listed twice, both black).  

Single recommendation, implemented:  

- `src/public/pollCard.js`: split the map into `TEXT_ON_FILL_OVERRIDES` (Light, keyed by the stored colour) and `TEXT_ON_FILL_OVERRIDES_DARK` (Dark, keyed by the Dark twin);  
  `inkOnFillFor(fill, stored, overrides)` takes the list, defaulting to Light;  
  `darkBarColorsFor` passes the Dark list;  
  the duplicate `'#D900B6'` is dropped.  
  Light No is now white, Dark No stays black.  
- `tests/client-bar-colours.test.ts`: a new test draws a Yes/No poll and checks No's `--bar-ink-on-fill` is `#FFFFFF` and `--bar-ink-on-fill-dark` is `#000000`.  
  The existing palette test already expected white for `#EC0606` in Light (`LISTED_WHITE_TEXT_ON`), and it should pass now.  
- `ARCHITECTURE.md` and `devScripts/COLOR-CONTRAST.md` name both lists and why they are separate;  
  `tasks.md` T168.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 22:45: implemented.  
✅ Updated: 2026-12-01 22:45  
Tests written, not run (Run Tests is empty).  

- `src/public/pollCard.js`: `TEXT_ON_FILL_OVERRIDES` (Light) and `TEXT_ON_FILL_OVERRIDES_DARK` (Dark);  
  `inkOnFillFor(fill, stored, overrides)`.  
- `tests/client-bar-colours.test.ts`: No white in Light, black in Dark.  
- `ARCHITECTURE.md`, `devScripts/COLOR-CONTRAST.md`, `tasks.md` T168.  

## TWEAK136 Peru Bar Text Black In Light Scheme  
[X] Resolved  
[ ] Run Tests  

Please check this one for me.
It is a bar color in the LIGHT palette that is showing BLACK text.

![alt text](image-65.png)

### RECOMMENDATION

Logged 2026-12-01 22:56.  
The colour is peru `#AB6621`, the last entry of the Light palette (`RESULTS_PALETTE_ENTRIES` in `src/public/pollCard.js`).  
The checker is right: white on it is 4.51:1, which passes.  
But it is not in `TEXT_ON_FILL_OVERRIDES`, so the page takes whichever of white and black contrasts more, and black is 4.65:1.  

The cause is a palette change not yet carried through: four Light hexes were changed in `pollCard.js` (not by a tweak), and the overrides still list the earlier four.  

| Name | Was | Now | White | Black | Text before |
|---|---|---|---|---|---|
| mediumvioletred | `#C8468B` | `#C74389` | 4.57 | 4.59 | black |
| dodgerblue | `#0695F5` | `#0579C7` | 4.60 | 4.57 | white |
| gray | `#7D7D7D` | `#757575` | 4.61 | 4.56 | white |
| peru | `#DB9044` | `#AB6621` | 4.51 | 4.65 | black |

So mediumvioletred had black text too.  
`src/polls/barPalette.ts` (`RESULTS_PALETTE`, the creator's picker) still held the earlier four, so `tests/bar-palette.test.ts` would fail and the picker would offer, and store, the old colours.  

Single recommendation, implemented:  

- `src/public/pollCard.js`: list `#C74389`, `#0579C7`, `#757575` and `#AB6621` with white in `TEXT_ON_FILL_OVERRIDES`;  
  the earlier four stay, for polls that stored them (they fall back to the higher contrast, as before).  
- `src/polls/barPalette.ts`: `RESULTS_PALETTE` takes the four new hexes, in step with `pollCard.js`.  
- `tests/client-bar-colours.test.ts`: the four new hexes join `LISTED_WHITE_TEXT_ON`;  
  a new test draws a poll in the four colours and checks each has white text at 4.5:1 or more.  
- `tests/poll-card-assets.test.ts`: the base palette list expects the new hexes.  
- `tasks.md` T169.  
- Not checked here: the palette's ΔE 13 spacing in `tests/color-contrast.test.ts`, which the next test run will report on.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-01 22:56: implemented.  
✅ Updated: 2026-12-01 22:56  
Tests written, not run (Run Tests is empty).  

- `src/public/pollCard.js`: white text listed for `#C74389`, `#0579C7`, `#757575`, `#AB6621`.  
- `src/polls/barPalette.ts`: `RESULTS_PALETTE` in step with the new hexes.  
- `tests/client-bar-colours.test.ts`, `tests/poll-card-assets.test.ts`;  
  `tasks.md` T169.  

## TWEAK137 Light Palette Names And Bar Text Tokens  
[X] Resolved  
[ ] Run Tests  

I adjusted the colors on the LIGHT palette to ensure that #ffffff has sufficient contrast on all bars.  
I removed the old colors from `TEXT_ON_FILL_OVERRIDES` and added the new ones with white text.  
At this point, since we are still in beta testing, we don't need to support old colors.  
The color names are probably not correct now.  
Please update the color name for the light palette entries to match the new hex values.  

I am going to start adjusting the colors in the DARK palette.  
In DARK scheme, the labels are difficult to read.  
Not just because of the colors, but the font size, spacing and weight needs some adjustment as well.  
For the % labels, all bars are white which is very readable. 

Question: are there currently tokens to adjust the bar font, size, spacing, and weight?

### RECOMMENDATION

Logged 2026-12-02 04:25.  
Single recommendation, implemented, and the question answered.  

**Names.**  
Each Light hex was matched to its nearest CSS named colour by CIE76 ΔE (the measure `devScripts/COLOR-CONTRAST.md` uses).  
Thirteen names still hold;  
two change:  

| Hex | Was | Now | ΔE | Runner-up |
|---|---|---|---|---|
| `#0579C7` | dodgerblue | cornflowerblue | 14.9 | steelblue 17.2 (dodgerblue 20.1) |
| `#C75000` | orangered | chocolate | 10.4 | coral 21.5 |

The Dark palette's own `#C84F00` is also chocolate;  
names need only be unique within a list.  

**Dark twins.**  
The Light list was also reordered, and the Dark list is paired with it by position, so the reorder had changed each Light colour's Dark twin (blue would have drawn as hotpink in Dark).  
The Dark list is reordered to match, so every Light colour keeps the twin it had.  
You can then rework the Dark colours from a list that still lines up.  

- `src/public/pollCard.js`: the Light names, and `RESULTS_PALETTE_ENTRIES_DARK` in the new order.  
- `src/polls/barPalette.ts`: `RESULTS_PALETTE` and `RESULTS_PALETTE_DARK` match `pollCard.js` (they still held the old order, orangered `#FF6601` and dodgerblue).  
- `tests/poll-card-assets.test.ts`: the expected Light list.  
- `tests/client-bar-colours.test.ts`: `LISTED_WHITE_TEXT_ON` matches the new overrides (the old hexes are gone, `#C75000` and `#404040` added).  
- `tests/color-contrast.test.ts`: the Dark black-text check uses `#C75000` in place of `#FF6601` (same Dark twin, same drawn `#F05F00`).  
- `tasks.md` T170.  

**Question: are there tokens for the bar text's font, size, spacing and weight?**  
No bar-specific tokens, and nothing separate for Dark.  
Today the bar label and percentage take:  

- Font: `--crowdpoll-branding-poll-labels-font` (Economica), in `src/public/m3-tokens.css`;  
  shared with the vote labels' base rule.  
- Weight and letter spacing: `--md-sys-typescale-label-large-weight` (500) and `--md-sys-typescale-label-large-tracking` (0.1px), from `.card-face .result-label, .card-face .result-pct` in `src/public/pollCard-m3.css` (about line 60);  
  these tokens are shared with every Label Large text (buttons, tabs), so changing them changes far more than the bars.  
- Size above phones: set inline per bar by `scaleFontSize` in `src/public/pollCard.js` (about line 285), from 9px to 16px as the bar grows from 10px to 26px tall (`RESULTS_FONT_MIN`, `RESULTS_FONT_MAX`, `RESULTS_FONT_FULL_HEIGHT`).  
  This corrects TWEAK134, which gave 14px here;  
  its conclusion stands, all under 24px.  
- Size on a phone: `calc(var(--md-sys-typescale-label-large-size) * 1.25)`, and `* 1.125` on a maximized card, in `src/public/phone-card-m3.css` (about lines 90–99).  
- Side padding: `scalePad` (5–10px) above phones, `PHONE_BAR_PAD` on a phone, both in `pollCard.js`.  
- Line height: Label Large's on a phone;  
  above phones the text is centred in the bar.  

If wanted, a later tweak can add bar tokens in `m3-tokens.css`, e.g. `--crowdpoll-bar-label-font`, `--crowdpoll-bar-label-weight`, `--crowdpoll-bar-label-tracking` and a size scale, each with a `-dark` value set in the Dark block, read by the rules above (and the size scale by `scaleFontSize` through `getComputedStyle`).  
Then Dark could be made heavier, wider-spaced or larger without touching Light.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-02 04:25: implemented, question answered.  
✅ Updated: 2026-12-02 04:25  
Tests written, not run (Run Tests is empty).  

- `src/public/pollCard.js`: Light names (`#0579C7` cornflowerblue, `#C75000` chocolate);  
  the Dark list reordered to keep each twin.  
- `src/polls/barPalette.ts`: both lists in step.  
- `tests/poll-card-assets.test.ts`, `tests/client-bar-colours.test.ts`, `tests/color-contrast.test.ts`;  
  `tasks.md` T170.  
- No bar text tokens exist;  
  a TWEAK can add them, Light and Dark.  

## TWEAK138 Bar Text Tokens For Light And Dark  
[X] Resolved  
[ ] Run Tests  

```
If wanted, a later tweak can add bar tokens in `m3-tokens.css`, e.g. `--crowdpoll-bar-label-font`, `--crowdpoll-bar-label-weight`, `--crowdpoll-bar-label-tracking` and a size scale, each with a `-dark` value set in the Dark block, read by the rules above (and the size scale by `scaleFontSize` through `getComputedStyle`). 
```
Yes, please add there tokens.

### RECOMMENDATION

Logged 2026-12-02 04:31.  
Single recommendation, implemented.  
The label and the percentage get separate tokens, since only the labels need work in Dark.  
Each token is set once for Light and again in the Dark block (the file's pattern: the same name, the Dark value under `:root[data-theme="dark"]`), rather than as a `-dark` twin.  

- `src/public/m3-tokens.css`: eight tokens, after Label Large in the type scale and again at the top of the Dark block, each starting at today's value, so nothing changes until you edit them:  
  - `--crowdpoll-bar-label-font`, `--crowdpoll-bar-pct-font`: `var(--crowdpoll-branding-poll-labels-font)` (Economica);  
  - `--crowdpoll-bar-label-weight`, `--crowdpoll-bar-pct-weight`: `var(--md-sys-typescale-label-large-weight)` (500);  
  - `--crowdpoll-bar-label-tracking`, `--crowdpoll-bar-pct-tracking`: `var(--md-sys-typescale-label-large-tracking)` (0.1px);  
  - `--crowdpoll-bar-label-size-scale`, `--crowdpoll-bar-pct-size-scale`: `1`, a multiplier on the bar's size (e.g. `1.1` is 10% larger).  
- `src/public/pollCard-m3.css`: `.card-face .result-label` and `.card-face .result-pct` each read their tokens, with `font-size:calc(var(--bar-font-size, var(--md-sys-typescale-label-large-size)) * var(--crowdpoll-bar-…-size-scale))`;  
  `.card-face .vote-label` keeps its own rule.  
  The copies drawn over the fill carry the same classes, so they follow.  
- `src/public/pollCard.js`: above phones the bar's computed size (9–16px) goes on the row as `--bar-font-size`, in place of an inline `font-size` on the label and percentage, so the scale can apply and a scheme switch takes effect at once.  
- `src/public/phone-card-m3.css`: on a phone the row sets `--bar-font-size` to Label Large × 1.25 (× 1.125 on a maximized card);  
  the label rules keep only their line height;  
  the vote label's size is unchanged.  
- Tests:  
  - `tests/m3-assets.test.ts`: the eight tokens in both schemes, and the two rules reading them;  
  - `tests/phone-sheets.test.ts`: the phone sizes now on the row;  
  - `tests/client-maximized.test.ts`: a 50px bar's row carries `--bar-font-size: 16px`.  
- `tasks.md` T171.  

Line height and side padding are not tokens: above phones the text is centred in the bar, and padding scales with the size in `scalePad`.  
Say if you want those too.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-02 04:31: implemented.  
✅ Updated: 2026-12-02 04:31  
Tests written, not run (Run Tests is empty).  

- `src/public/m3-tokens.css`: `--crowdpoll-bar-{label,pct}-{font,weight,tracking,size-scale}`, Light and Dark.  
- `src/public/pollCard-m3.css`, `src/public/phone-card-m3.css`, `src/public/pollCard.js` (`--bar-font-size` on the row).  
- `tests/m3-assets.test.ts`, `tests/phone-sheets.test.ts`, `tests/client-maximized.test.ts`;  
  `tasks.md` T171.  

## TWEAK139 Phone Poll Tab Menu In The Card Header  
[X] Resolved  
[ ] Run Tests  

For phone devices:

The new Poll Tab bar is working well,  
however, the feedback is that when on tabs besides Poll Results and Vote,  
the Poll title isn't shown.  

This gave us the idea to put the tab bar inside the card's header.  
In this phone maximized view, the space above the Poll Card will have the  
Back icon, and the other icons that were on the card, except for the Minimize icon which will stay on in the card header.  
The appearance of the Back icon will stay as it is.  
The other two icons will be:  
  --crowdpoll-color-control  
on transparent background.  

Please implement the first draft of this design  
as shown in the mockup image below:  
![alt text](image-66.png)

### RECOMMENDATION

Logged 2026-12-02 04:54.  
Single recommendation (the mockup), implemented as a first draft and checked in headless Chrome at a phone size.  

- **Share and Follow on the back arrow's row.**  
  `src/public/index.html`: the maximized view starts with `.maximized-actions`, holding `.maximized-share` and `.maximized-follow` (the card's share icon and the Follow eyes).  
  `src/public/phone-card-m3.css`: the row takes the menu's old place (sticky 15px under the tab bar, 54px in, 50px tall), so the back arrow, unchanged, stays centred on it;  
  the two buttons are 48px, right-aligned, in `--crowdpoll-color-control` on a transparent background.  
  `src/public/tabs.js`: they copy the card's own buttons (shown or not, name, title, pressed) through a `MutationObserver`, and a press presses the card's own on the face shown, so sign-in, following and sharing work as before.  
  The card's own Share and Follow are hidden while maximized on a phone, and the subtitle no longer keeps room for them.  
  `src/public/tabs.css`: the row is hidden above phones, as the menu is.  
- **The Poll Tab Menu in the card's head.**  
  `tabs.js` `placeMenu`, called by `syncExtras`, moves `.extras-tabs` into the shown face's `.poll-title-wrap`, under the title (the ballot's head on Vote, so it turns with the card);  
  `restore()` puts it back in the view.  
  The menu fills the head's width, rounded at the top;  
  the head loses its bottom padding and draws a 2px rule in `--md-sys-color-on-surface` under the menu, across the card.  
  The Minimize button stays in the head.  
- **The other tabs keep the title.**  
  On Voting Trend, Who Voted and Articles the card shows only its head (title and menu), square at the bottom, with the section 12px under it, where before the card was hidden.  
- Measured (390px wide, headless Chrome): back arrow 136–172 and the Share/Follow row 129–179, both centred at 154;  
  the card 12px below at 191;  
  the menu in the head at 268–320;  
  on Articles the card is its head (191–323) with the notes from 335.  
- Tests:  
  - `tests/client-phone-view.test.ts`: the row first in the view, the menu in the front face's head;  
    a new test checks the copies follow and press the card's own buttons and the menu returns to the view on Minimize;  
  - `tests/client-maximized.test.ts`, `tests/client-who-voted.test.ts`: the view's new first child and the menu's place;  
  - `tests/phone-sheets.test.ts`: the row's place and colours, the hidden card buttons, the menu no longer sticky, the rule, and the head-only card on the other tabs.  
- FR-039, contracts V62, `README.md`, `tasks.md` T172.  

Notes for the next draft:  

- The menu is no longer sticky, since it scrolls with the card;  
  the Share and Follow row is (as the back arrow is).  
- The dev server caches `index.html`: restart it to see the new row (the measurement swapped the template in).  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-02 04:54: implemented (first draft).  
✅ Updated: 2026-12-02 04:54  
Tests written, not run (Run Tests is empty).  

- `src/public/index.html`, `src/public/tabs.js`, `src/public/tabs.css`, `src/public/phone-card-m3.css`.  
- `tests/client-phone-view.test.ts`, `tests/client-maximized.test.ts`, `tests/client-who-voted.test.ts`, `tests/phone-sheets.test.ts`.  
- FR-039, contracts V62, `README.md`, `tasks.md` T172.  

## TWEAK140 Phone Tab Sections In The Card Body  
[X] Resolved  
[ ] Run Tests  


![alt text](image-67.png)

### RECOMMENDATION

Logged 2026-12-02 05:07.  
Read from the mockup: the card's body, as drawn for Poll Results and Vote (white, with its side and bottom padding and rounded bottom), should also hold Voting Trend, Who Voted and Articles, rather than the card ending at its head with the section in a box below it.  
Single recommendation, implemented and checked in headless Chrome at a phone size.  

- `src/public/tabs.js`: a new `placeSections(card)`, called by `syncExtras` and `arrangePanels`, moves `.maximized-space-right` (the sections' column) into the card's front face, right after its head, in the phone layout;  
  outside the phone layout (e.g. after rotating to a wide screen) and on `restore()` it goes back after `.col-rule`, beside the card, as before.  
- `src/public/phone-card-m3.css`:  
  - on the section tabs the front face hides everything but its head and the column;  
  - on Poll Results and Vote the column is hidden wherever it is;  
  - the TWEAK139 rules that squared the card's bottom and dropped its padding are gone, so the card keeps its own body;  
  - the column has no top margin in the card, and its sections no bottom margin, so the card's own padding frames them.  
- Measured (Articles): the head 191–318, the notes from 332 to 1220 inside the card (the same left and right edges as the bars, 33–447), the card ending at 1239 with its 18px bottom padding.  
- Tests:  
  - `tests/client-phone-view.test.ts`: the column follows the card's head while maximized, and is back after `.col-rule` (and out of the card) once minimized;  
  - `tests/phone-sheets.test.ts`: the new hiding rules and margins, and no squared card bottom.  
- FR-039, contracts V62, `README.md`, `tasks.md` T173.  

The notes keep their grey box inside the card (as the Voting Instructions do);  
say if Articles should sit on the card's white instead.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-02 05:07: implemented.  
✅ Updated: 2026-12-02 05:07  
Tests written, not run (Run Tests is empty).  

- `src/public/tabs.js` (`placeSections`), `src/public/phone-card-m3.css`.  
- `tests/client-phone-view.test.ts`, `tests/phone-sheets.test.ts`.  
- FR-039, contracts V62, `README.md`, `tasks.md` T173.  

## TWEAK141 Phone Maximized Floating Voting Instructions  
[X] Resolved  
[ ] Run Tests  


Looks great!  

Continuing just on the phone devices:  

Use the same floating Voting Instructions on the Maximized card as on the Grid view.  

### RECOMMENDATION

Logged 2026-12-02 05:13.  
Single recommendation, implemented.  
On a phone a maximized card's Voting Instruction "read more..." expanded the box in place, with an X (TWEAK101);  
a grid card's opens the floating panel (TWEAK86, TWEAK115).  

- `src/public/pollCard.js`: read more opens the floating panel when the card is not maximized or the layout is the phone's (`!isMaximized || isPhoneLayout()`);  
  above phones a maximized card still opens its box in full with the X.  
  The panel is the grid's own: edge to edge across the screen, its bottom on the box's bottom, dragged up and down within the card, following the face shown, closed by its X or when the card turns back to its front.  
  Maximizing still closes a panel opened on the grid.  
- `tests/client-voting-instruction-float.test.ts`: the TWEAK101 test (maximized phone box opens in full) is replaced by one checking that a maximized card on a phone opens the floating panel with the box's text, leaves the box at its lines with read more, and closes with the panel's X;  
  the test for a maximized card above phones is unchanged.  
- Contracts V59 (now above the phone layout only), `tasks.md` T174.  

Not seen in the browser: the demonstration poll's instruction fits in the maximized box, so it shows no read more.  

### ACCEPTED RECOMMENDATION

Accepted 2026-12-02 05:13: implemented.  
✅ Updated: 2026-12-02 05:13  
Tests written, not run (Run Tests is empty).  

- `src/public/pollCard.js`: a maximized phone card's read more opens the floating panel.  
- `tests/client-voting-instruction-float.test.ts`;  
  contracts V59, `tasks.md` T174.  

## TWEAK142 Phone Maximized Card Shows All Bars  
[X] Resolved  
[ ] Run Tests  

Maximize view, on phone devices   
I'm going to see the response from testing by rendering   
by default 
on the front face, Poll Results tab, 
all the bars,  
as if "Show all <n> choices" had been clicked.  (if there is such an option)  
The "Show all" and "Show fewer" options will still be available and function as usual.

### RECOMMENDATION

- In `src/public/pollCard.js`, a new switch `MAXIMIZED_OPENS_ALL_CHOICES = true` makes `setMaximized(true)` start the front at `choiceView = 'all'`, the state "Show all <n> choices" leads to;  
  so a maximized phone card opens on Poll Results with every bar and "Show fewer choices" under them, however it was opened (a bar, the title, Maximize, or More choices).  
- "Show fewer choices" and "Show all <n> choices" work as before;  
  a poll of five choices or fewer, or one whose short view leaves nothing out, still shows every bar with no row.  
- Above phones nothing changes: the maximized front already lists every choice.  
- For your testing, set `MAXIMIZED_OPENS_ALL_CHOICES` to `false` to go back to the ten bars (and the voted choices from More choices).  
- Tests: `tests/client-phone-card.test.ts` (the maximized phone tests now start from every bar, press Show fewer choices for the short view, and reopen with every bar; its stale "ten bars outside the phone layout" test now expects every bar and no row, as V29 says) and `tests/client-entered-order.test.ts` (the phone case).  
- Artifacts: T175, V29, FR-031, README.  

### ACCEPTED RECOMMENDATION

Implemented as recommended;  
tests written, not run (Run Tests is empty).  

## TWEAK143 Who Voted On Narrow Screens  
[X] Resolved  
[ ] Run Tests  

Getting great feedback from testers on the new maximized phone card UI/UX.  

I'm going to start working on the contents of the tabs.  
The "Who Voted" table doesn't fit well at all.  
Do you have suggestions of how to render a table like this on a narrow viewport,   
while adhering to material 3 guidelines?  
Here is how it looks now:  
![alt text](image-68.png)

### RECOMMENDATION

Material 3 has no data-table component;  
on a compact window (under 600dp) its guidance is to show records as a **list**, with subheaders for groups, rather than squeeze columns.  
The table today has 3 columns in about 300px, so each column wraps and choice names break mid-word (`PollWOW.vote` → `PollW / OW.vo / te`).  
The options below apply to the phone layout only (`isPhoneLayout()`);  
above phones the table stays as it is.  
The Sort by Voter / Sort by Choice segmented button stays in every option.  

- **A. Grouped M3 list (recommended).**  
  `whoVoted.js` builds a `ul` in place of the `table` on phones, and rebuilds when the layout changes.  
  - Sort by Voter: each voter is a group header (title-small): the name, with the vote date as supporting text on the right (one date per voter);  
    under it, one list item (body-large) per choice voted for, in bar order.  
  - Sort by Choice: each choice is a group header with its voter count (`· 3 voters`);  
    under it, one list item per voter: the name, with the date as trailing supporting text (label-small).  
  - Groups are separated by a full-width divider (`--md-sys-color-outline-variant`) and alternate background as today;  
    text wraps at word boundaries (`overflow-wrap:break-word`), never mid-word, and the full width goes to names and choices.  
  - Screen readers hear a list of groups, each a heading and a list, instead of a 3-column table.  

- **B. Stacked rows ("card" table).**  
  Keep the `table` markup, and in `phone-card-m3.css` lay each row out as a block: `display:block` on `tr`/`td`, the column headings hidden and each cell prefixed with its label (`Choice: …`, `Date: …`) from a `data-label` attribute.  
  It is the least code, but repeats the labels on every line, and is not an M3 pattern.  

- **C. Two columns.**  
  Keep the table with 2 columns on phones: the group column, and the other value with the date under it in body-small (`PollWOW.vote` / `Dec 1, 2026`).  
  It halves the squeeze but keeps a narrow first column, so long names still wrap into 4–5 lines.  

- **D. Horizontal scroll.**  
  Keep all 3 columns at a minimum width (e.g. 480px), with the first column sticky and the table scrolling sideways inside the card.  
  Nothing changes on the page, but sideways scrolling inside a vertically scrolled card is awkward on a phone and hides the date.  

### ACCEPTED RECOMMENDATION

Option A, the grouped M3 list, implemented;  
tests written, not run (Run Tests is empty).  

- `src/public/whoVoted.js`: in the phone layout (its own `matchMedia('(max-width: 640px)')`) `render` builds `list()` in place of `table()`.  
  - Sort by Voter: an `h3` subheader per voter, the name and the vote's date (`time`, with the time as its title);  
    the choices, in bar order, under it.  
  - Sort by Choice: an `h3` subheader per choice, its label and "1 voter" / "<n> voters";  
    the voters, by name, each with its date, under it.  
  - Crossing the phone boundary redraws every shown section from its held report and sort, without a request;  
    a hidden section is not redrawn.  
- `src/public/who-voted-m3.css`: the list in M3 tokens only;  
  title-small subheaders, body-medium lines, body-small dates and counts in `on-surface-variant`, a divider over each group, even groups shaded as the table's are, and `overflow-wrap:break-word`.  
- Above phones the table is unchanged.  
- Tests: `tests/client-who-voted.test.ts` (both sorts as a list, the redraw on a layout change both ways, no redraw once hidden, and the stylesheet's tokens);  
  its page now stubs `matchMedia`.  
- Artifacts: T176, FR-040, contracts V63, README.  

## TWEAK144 Add Votes Dev Script  
[-] Resolved (accepted as-is)  
[ ] Run Tests  


Here are the requirements I need for testing the "Who Voted" tab: 
the command line to invoke it will be: 
```
npm addVotes <filename>.json
```
The script will be addVotes.ts created in:  
"devScripts/addVotes/addVotes.ts"  
If no filename is provided,  
output the usage help.  

The json file is expected to be found in:  
"pollData/<filename>.json" 
If that file doesn't exist, an error will be thrown.  

The schema of the JSON file is:  
{
  "title": "Color test 2",
  "vote_count": 1000,
  "days": 30,
  "users":[
    {name:"user1", votes_ratio: 5},
    {name:"user2", votes_ratio: 10},
    {name:"user3", votes_ratio: 15},
    {name:"user4", votes_ratio: 20},
    {name:"user5", votes_ratio: 25}
  ]
}

The poll that will be populated is the one specified in the JSON file by its "title" field.  
If there is more than one Poll with that title, throw an error. 

The days that will receive votes are determined by the "days" field in the JSON file.  
Each day, starting with the current date,  
and counting back one day at a time,  
for "days" days. 

Fictitious users will be created with the names in the "users" array of the JSON file.  

Votes will be distributed, one each day, according to the "votes_ratio" of each user.  
The numbers in votes_ratio will be normalized to a percentage.  
Each day will have the the same percentage per user.  
The total number of votes for each day will be:  
"vote_count" from the JSON file.  

If the schema of the json file does not match the expected format, throw an error.  

The database used will be what is found in:  
"devScripts/launch-dev.ps1"  
in the $env:ENV_DATABASE_URL variable.  
For example:  
$env:ENV_DATABASE_URL = "postgres://username:password@postgres@localhost:5432/app01"  

If there are any clarifications required, just ask.  

### CLARIFICATIONS

Grounded in `devScripts/populate/populate-poll.ts`, which already writes simulated votes through the vote consumer's `writeBatch`, then `reconcile` and `rebuildLineGraphTally`.  
The `votes` table keeps **one current vote per voter per poll** (`on conflict (poll_id, email)`);  
earlier votes stay only in `vote_history`, which the Voting Trend graph reads.  
Who Voted lists current votes only.  

1. **Who casts the 1,000 votes a day?**  
   With 5 users, each can hold only one current vote, so the poll would end with 5 votes and Who Voted with 5 rows.  
   - A (recommended): every vote is a distinct fictitious voter, named after its user with a number (`user3 #142`), and `votes_ratio` sets each user's share of the day's votes;  
     30 days × 1,000 gives 30,000 voters, and the bars and the graph look like a real poll.  
   - B: only the 5 named users vote, each many times a day;  
     the history and graph get 30,000 entries, but the poll ends with 5 votes and Who Voted with 5 rows.  
2. **Which choice does each vote go to?**  
   The JSON has no per-choice shares.  
   - A (recommended): a random choice, uniformly, for each vote.  
   - B: each user always votes for the same choice (user 1 → the first choice, user 2 → the second, wrapping round).  
   - C: add a `choices` object to the JSON giving each choice label's share.  
   On a multiple-choice poll, is one choice per vote enough?  
3. **Running it again:** may the script first remove the votes it added earlier to that poll (those of its fictitious voters, kept apart by their address domain, as `populate-poll.ts` does), so a rerun replaces them rather than adding more?  
4. **Database safety:** `devScripts/launch-dev.ps1` holds a commented-out line for the DigitalOcean database above the local one.  
   The script would read only the uncommented `$env:ENV_DATABASE_URL` line;  
   should it also refuse any host other than `localhost` / `127.0.0.1`, so it can never write fictitious votes into production?  

Not questions, but how I would do it unless you say otherwise:  

- npm runs a named script only with `run`, so the command is `npm run addVotes -- <filename>` (the `.json` may be left off), as `populate-poll` is run.  
- The poll is found by its title among all polls;  
  none or more than one is an error.  
  The script leaves the poll's settings alone, and warns when Who Voted will not show it (not a Private Poll, Anonymous Votes on, or not OPEN or CLOSED).  
- Each day's votes get random times in that day, today's no later than now.  
- The server keeps its counters in memory in development, so it must be restarted to show the new counts (`populate-poll.ts` says the same).  
- Tests: a Vitest file for the JSON validation, the ratio split (normalized, summing to `vote_count` each day), the days counted back from today and the `launch-dev.ps1` parsing, without a database.  

### ACCEPTED RECOMMENDATION

Resolution: accepted as-is by the developer (2026-12-02 11:57);  
the requirement will be clarified in a new tweak, and no code was changed.  

## TWEAK145 Add Votes Dev Script For Who Voted  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Here are the requirements I need for testing the "Who Voted" tab: 

- npm runs a named script only with `run`, so the command is 
`npm run addVotes -- <filename>` 
(the `.json` may be left off), as `populate-poll` is run.  

The script will be addVotes.ts created in:  
"devScripts/addVotes/addVotes.ts"  
If no filename is provided,  
output the usage help.  

The json file is expected to be found in:  
"pollData/<filename>.json" 
If that file doesn't exist, an error will be thrown.  

The schema of the JSON file is:  
{
  "title": "Color test 2",
  "user_count": 50,
  "days": 30,
  "choices":[
    {choice:"choice label 1", ratio: 5},
    {choice:"choice label 2", ratio: 10},
    {choice:"choice label 3", ratio: 15},
    {choice:"choice label 4", ratio: 20},
    {choice:"choice label 5", ratio: 25}
  ]
}

There will be an error check to ensure that the "votes_per_day" field is a positive integer <= 50. 
Otherwise, an error will be thrown.  

The poll that will be populated is the one specified in the JSON file by its "title" field.  
If there is more than one Poll with that title, throw an error. 

The days that will receive votes are determined by the "days" field in the JSON file.  
Each day, starting with the current date,  
and counting back one day at a time,  
for "days" days. 

Fictitious users will be created with the names 
`User <n>` 
where `<n>` is a number starting at 1 and incrementing up to user_count.  

The ratios in the "choices" array will be normalized to a percentage.  

Votes will be distributed, across all the days,  
to ensure that each choice listed has the correct percentage of votes at the end of the current day.  
The total number votes will be maximized while respecting the ratios specified for each choice,  
while attempting to give each user a fair distribution of votes according to the specified ratios.    

If the schema of the json file does not match the expected format, throw an error.  

The database used will be what is found in:  
"devScripts/launch-dev.ps1"  
in the $env:ENV_DATABASE_URL variable.  
For example:  
$env:ENV_DATABASE_URL = "postgres://username:password@postgres@localhost:5432/app01"  

Regarding the previous point made on database safety:  
```
4. **Database safety:** `devScripts/launch-dev.ps1` holds a commented-out line for the DigitalOcean database above the local one.  
   The script would read only the uncommented `$env:ENV_DATABASE_URL` line;  
   should it also refuse any host other than `localhost` / `127.0.0.1`, so it can never write fictitious votes into production?  
```
Populating production db will be required.  
To ensure that the user intended to populate production, the script should explicitly check the host in `$env:ENV_DATABASE_URL` and confirm it is the production database before proceeding.  
By typing "yes". 
If the user does not type "yes", the script should abort without making any changes to the database.

```
3. **Running it again:** may the script first remove the votes it added earlier to that poll (those of its fictitious voters, kept apart by their address domain, as `populate-poll.ts` does), so a rerun replaces them rather than adding more?  
```
Yes.


If there are any clarifications required, just ask.  

### RECOMMENDATION

- `"votes_per_day"` is read as `"user_count"`, the field the sample `pollData/Color test 2.json` has: a whole number from 1 to 50.  
- The 50 voters each hold one current vote (the `votes` table keeps one per voter per poll), so the most votes are one per voter per day: `user_count` × `days`, kept in `vote_history` for the Voting Trend graph.  
- Each day's votes are split by the normalized ratios with largest remainders (50 voters at 5:10:15:20:25 → 3, 7, 10, 13, 17), so today's current votes, the ones Who Voted lists, have the right percentages.  
- Each voter steps through the day's places by a stride coprime with `user_count`, so over the days each voter's own votes also follow the ratios.  
- One choice per vote, also on a multiple-choice poll.  
- The voters are names on the votes only (`User <n>`, address `user<n>@addvotes.crowdpolltest.test`), with no accounts, as `populate-poll.ts` does.  
- The database is the last uncommented `$env:ENV_DATABASE_URL` of `devScripts/launch-dev.ps1` (with its `ENV_DATABASE_CA_CERT` and `ENV_VALKEY_URL`);  
  a host other than `localhost` / `127.0.0.1` / `::1` is used only after typing `yes`, else nothing is changed.  
- The poll's settings are left alone;  
  warnings say when Who Voted will not show it (not Private, Anonymous Votes on, not OPEN or CLOSED) or when it is a Final-Vote Poll.  
- Tests (`tests/add-votes.test.ts`): the arguments and usage, the JSON checks, the `launch-dev.ps1` reading and host check, the days and the plan, and runs against the test database (votes, history, rerun, errors, warning).  

2026-12-02 12:45  

### ACCEPTED RECOMMENDATION

Implemented as recommended;  
tests postponed (Run Tests not ticked): `tests/add-votes.test.ts` written, not run, so the tweak is unverified by a run.  
The new files type-check;  
`npm run addVotes` with no file prints the usage, and with a missing file the error.  
The script was not run against a database.  

- `devScripts/addVotes/addVotes.ts` (new): `npm run addVotes -- <filename>`.  
  - Reads `pollData/<filename>.json`, the `.json` optional;  
    no name prints the usage, and a missing file, bad JSON or a schema mismatch is an error.  
  - Finds the poll by title (none or several is an error) and its choices by label (one it lacks is an error).  
  - Removes its own earlier votes, history and tally, then writes `user_count` votes a day for `days` days through `writeBatch`, then `reconcile`.  
  - Notes when the server must be restarted (no Valkey) or reconciled (remote database, local Valkey) to show the counts.  
- `package.json`: the `addVotes` script.  
- `.gitignore`: `devScripts/addVotes/addVotes.ts` is tracked.  
- Artifacts: `tasks.md` T177.  
  This is a development tool, so the spec, contracts and README are unchanged.  

2026-12-02 12:45  

## TWEAK146 Add Votes Skips Zero Ratios  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Followup to TWEAK145:

For this error:
```
[addVotes] Error: choices[13].ratio must be a number greater than 0
```
simply ignore those choices with a ratio of 0.0

### RECOMMENDATION

- In `devScripts/addVotes/addVotes.ts`, `parseVoteData` accepts a ratio of 0 and leaves that choice out of the votes;  
  a negative or non-numeric ratio is still an error, and so is a file whose ratios are all 0.  
- A left-out choice is not looked up on the poll, so it may even be missing from it;  
  the run logs `Ignored <n> choice(s) with a ratio of 0: …`.  
- The usage shows a ratio of 0.  
- Tests in `tests/add-votes.test.ts`: the parse (left-out choices, all 0 refused, -1 and "1" refused) and a database run where the zero-ratio choices get no votes and are logged.  
- Artifacts: T179.  

2026-12-02 13:02  

### ACCEPTED RECOMMENDATION

Implemented as recommended;  
tests postponed (Run Tests not ticked): the new and changed tests in `tests/add-votes.test.ts` were not run, so the tweak is unverified by a run.  
The script and its test type-check.  

- `devScripts/addVotes/addVotes.ts`: `VoteData.ignored`, the ratio check (0 or more), the left-out choices and their log line, and the usage.  
- Artifacts: `tasks.md` T179.  

2026-12-02 13:02  

## TWEAK147 Voting Instructions Float Up 4px  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A tiny visual TWEAK, but it will look better:  

Currently, the floating Voting Instructions panel is rendered in this location:  
![alt text](image-69.png)  

Move it up 4px, for all devices, and locations.
![alt text](image-70.png)

### RECOMMENDATION

- In `src/public/pollCard.js`, `alignInstructionFloat` opens the panel with its bottom 4px above the bottom of the shown face's Voting Instruction box (`instructionBoxBottom() - floatPanel.offsetHeight - INSTRUCTION_FLOAT_RAISE`, the new constant 4).  
- It is the one place that sets where the panel opens, so the change holds on every device and wherever it opens: a grid card's front or voting face, a card turning, and a phone's maximized card (TWEAK141).  
- Dragging and the clamp to the card are unchanged.  
- Tests: in `tests/client-voting-instruction-float.test.ts` the expected opening tops drop by 4px (20 → 16, 30 → 26, 50 → 46).  
- Artifacts: FR-035, contracts V54, T178.  

2026-12-02 13:00  

### ACCEPTED RECOMMENDATION

Implemented as recommended;  
tests postponed (Run Tests not ticked): the 3 updated assertions in `tests/client-voting-instruction-float.test.ts` were not run, so the tweak is unverified by a run.  

- `src/public/pollCard.js`: `INSTRUCTION_FLOAT_RAISE = 4` in `alignInstructionFloat`.  
- Artifacts: `spec.md` FR-035, `contracts/ui.md` V54, `tasks.md` T178.  

2026-12-02 13:00  

## TWEAK148 Voting Trend Legend Help Text  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-71.png) 

### RECOMMENDATION

- In `src/public/lineGraph.js`, a `p.line-graph-hint` reading "Click any label to highlight that choice" right after the legend;  
  it shows with the legend and hides with it when the graph shows a note instead (too little data, results not available, failure).  
- In `src/public/line-graph-m3.css`, `.line-graph-hint` in label-small italic, `--md-sys-color-on-surface-variant`, 2px under the legend, as in the mockup.  
- It is part of the graph, so it shows wherever the Voting Trend graph does: the phone's Voting Trend tab and the wide maximized view.  
- Tests: `tests/line-graph-many-lines.test.ts` (the hint follows the legend with that text, and its style) and `tests/line-graph-ui.test.ts` (hidden with the sparse-data note).  
- Artifacts: contracts V64, README, T180.  

2026-12-02 13:09  

### ACCEPTED RECOMMENDATION

Implemented as recommended;  
tests postponed (Run Tests not ticked): the new test and assertion were not run, so the tweak is unverified by a run.  

- `src/public/lineGraph.js`: `state.hintEl`, after the legend, shown in `renderLegend` and hidden in `renderNote`.  
- `src/public/line-graph-m3.css`: `.line-graph-hint`.  
- Artifacts: `contracts/ui.md` V64, `README.md`, `tasks.md` T180.  

2026-12-02 13:09  

## TWEAK149 Phone Maximized Bars Match The Grid  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For phone devices:  
This image shows the differencex between the Bars on  
Grid View vs Maximized View:  
![alt text](image-72.png)  
Where is this divergence specified?  

I am starting to use these tokens and want both views to be the same.

### RECOMMENDATION

The divergence was specified by TWEAK133 (Phone Maximized Menu Row And Smaller Bars, 2026-12-01), recorded in `tasks.md` T167:  

- `src/public/pollCard.js`: `PHONE_MAXIMIZED_BAR_HEIGHT = PHONE_BAR_HEIGHT - 2`, so a maximized card's bars were 26px against the grid's 28px;  
- `src/public/phone-card-m3.css`: `.maximized-card-flip .card-face .result-row.is-phone{ --bar-font-size:calc(var(--md-sys-typescale-label-large-size) * 1.125); }`, so its labels and percentages were 20.25px against the grid's 22.5px (Label Large × 1.25).  

Change, so both views draw the same bars and the `--crowdpoll-bar-{label,pct}-*` tokens act alike in both:  

- `pollCard.js`: `phoneBarLayout()` always gives 28px bars, 4px apart;  
  `PHONE_MAXIMIZED_BAR_HEIGHT` is removed.  
- `phone-card-m3.css`: the maximized `--bar-font-size` override is removed, so the row's Label Large × 1.25 applies everywhere on a phone.  
- Unchanged: the maximized results face still shows the percentage track beside each bar, as it lists every choice.  
- Tests: `tests/client-phone-card.test.ts` (maximized bars 28px) and `tests/phone-sheets.test.ts` (no maximized size override).  
- Artifacts: contracts V65, T181.  

2026-12-02 13:20  

### ACCEPTED RECOMMENDATION

Implemented as recommended;  
tests postponed (Run Tests not ticked): the 2 changed tests were not run, so the tweak is unverified by a run.  

- `src/public/pollCard.js`: `phoneBarLayout()` without the maximized height.  
- `src/public/phone-card-m3.css`: the maximized `--bar-font-size` rule removed.  
- Artifacts: `contracts/ui.md` V65, `tasks.md` T181.  

2026-12-02 13:20  



## TWEAK150 Grid Bars Have The Percentage Track Too  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Explain this further:  
```
- Unchanged: the maximized results face still shows the percentage track beside each bar, as it lists every choice. 
```  

Doesn't the Grid view also show the percentage track beside each bar? 

### RECOMMENDATION

Yes, it does;  
the TWEAK149 note was wrong.  

- Every results bar, in the grid and maximized, on a phone and above, is the same `li.result-row` built by one function in `src/public/pollCard.js`: a `.result-fill` (the coloured bar), a `.result-label` and a `.result-pct`.  
- The row's own background is the pale track (`pollCard-m3.css`: `.result-row{ background:var(--bar-track, var(--track)); }`), and the percentage sits at the row's right end, in both views.  
- In `image-72.png` the grid card is partly covered by the maximized screenshot laid over it, so its track and percentages were out of sight;  
  I read that as a difference without checking the code.  
- With TWEAK149 in place, a phone's grid and maximized bars are drawn alike: the same height, text size, track and percentage.  
  What still differs is which choices are listed (the maximized view shows more of them, TWEAK142) and the cursor when a bar cannot be voted on.  
- Nothing to change in the code or the artifacts.  

2026-12-02 13:23  

### ACCEPTED RECOMMENDATION

Answered;  
no code, tests or artifacts changed.  
The note in TWEAK149's recommendation ("the maximized results face still shows the percentage track") is corrected here: both views show it.  

2026-12-02 13:23  

## TWEAK151 Tab Bar Dropdown Menus  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I am going to make a significant change to the Tab Bar on all devices.  

The user feedback is that the menu has too many items and is a bit cluttered, making it difficult to navigate efficiently.  

So, as a solution, I am going to use a dropdown chevron beside each item. 
It will open a dropdown menu showing the additional options related to that item.  

It will work like what is seen on:  
https://wayground.com/ca/home

When the items are closed, just a chevron is visible beside each item.  
The items will maintain their appearance, with an icon and label,  
which differs slightly on devices and widths.  

Here is what the chevron looks like on wayground.com:  
![alt text](image-73.png)  

On mouseover, the dropdown menu appears, showing the additional options related to that item.  
Here is how it looks on wayground.com:  
![alt text](image-74.png)

The actual menu will have the appearance and layout as our kebab menu.  
i.e. 
- there will be a row for icons if there are any  
- the items may be groups with a separator between groups  
- each item will have an icon and a label   
- items may be active, enabled non-active and disabled  

Notice the animation that wayground.com has.  
This looks great and I would like to have you implement that.  

The current layout of items will be as follows:  

Home         
Your Polls
    Polls You Voted In (renamed from: Your Votes)
    Polls You Created (renamed from: Your Polls) 
    Private Polls Shared With You (renamed from: Shared With You)  
    Polls You Are Following (renamed from: Following)  
Popular     
    Trending  
    Newest  
Search  

If a menu item does not have items under it, suchs as Home and Search,  
then there will not be a dropdown chevron beside it,  
and clicking it will navigate directly to the corresponding page.  

Please suggest an icon for "Popular".  
Please suggest an icon for the new "Your Polls" which doesn't navigate directly but has a dropdown menu.  
The item, "Polls You Created", which was previously "Your Polls", will also need an icon suggestion.  
The item, "You Vote In" should adopts the icon that is used for the "Vote" item in the Maximized Poll menu on phones. (a ballot box)  

For your suggested icons, simply implement them so I can see and approve them.  

As a related change, the kebab menu will also change. 
Below is a very rough mockup demonstrating how the group titles (currently, Your Polls and Popular)  
will not have an icon so that they don't appear clickable,  
and they will be rendered using font:  
crowdpoll-branding-labels-font
![alt text](image-75.png)  

The item spacing on the kebab menu will be the same as currently.  
The font for the clickable items will be:  
crowdpoll-branding-title-font  

With this smalled number of items on the Tab menu, the Left and right scroll icons, << >>, will not be used,  
However, leave them in the implementation so that if, and when more main menu items are added, the scroll icons will appear when the viewport isn't wide enough. 

If there are any clarifications needed regarding the implementation of this dropdown chevron menu, just ask.

### CLARIFICATIONS

Grounded in `src/public/index.html` (the `#tabBar` tabs), `src/public/tabs.js` (`TAB_NAMES`, `PERSONAL_TABS`, the guest rules), `src/public/pageTabBar.js` (the same Tab Bar on `/admin`, `/profile` and `/settings`) and the kebab ("All tabs") menu.  
Tab names in routes and `?tab=` stay as they are (`your-polls`, `your-votes`, `shared-with-you`, `watching`, `trending`, `newest`), as Favorites and Follow already do;  
only the labels change.  

1. **Phones and tablets have no mouseover.**  
   Recommended: a tap on Your Polls or Popular opens its dropdown and a second tap, a tap outside or Escape closes it;  
   with a mouse, hovering opens it and a click on the item also toggles it.  
   Neither parent ever navigates.  
   Is that right?  
2. **The active tab:** when Trending is shown, recommended: Popular carries the active indicator with its own label and icon, and Trending is marked active in the dropdown and in the kebab menu.  
   Or should the parent's label change to the child's ("Trending")?  
3. **Live Results** (`data-tab="live"`, shown only while `ENV_LIVE_RESULTS` is on) is not in your layout.  
   Recommended: the last item under Your Polls, since it is a personal tab;  
   or under Popular?  
4. **Guests:** today the personal tabs show disabled, titled "Log in to use this tab", and Home is hidden.  
   Recommended: Your Polls stays, and its dropdown lists the four items disabled with that title, as the kebab menu shows a disabled item.  
   Or should Your Polls be hidden from guests?  
5. **The label:** the layout says "Polls You Voted In", the icon note says "You Vote In";  
   I will use "Polls You Voted In" unless you say otherwise.  
6. **Other pages:** should the Tab Bar on `/admin`, `/profile` and `/settings` (`pageTabBar.js`) get the same dropdowns?  
   Recommended: yes, so the bar is the same everywhere.  
7. **The animation:** I cannot watch wayground.com's motion from here.  
   Recommended: the dropdown fades in while sliding down 8px and growing from 96% to 100% height over about 200ms (M3 emphasized-decelerate easing), and closes in about 150ms;  
   the chevron turns 180° as it opens;  
   with `prefers-reduced-motion` it only fades.  
   If wayground does more (e.g. the panel resizing as you move between items), describe it or attach a short recording.  

2026-12-02 14:12  

**Answers** (the developer, 2026-12-02 14:21):  
1 yes;  
2 recommended;  
3 recommended;  
4 recommended;  
5 yes;  
6 yes;  
7 recommended.  

### RECOMMENDATION

Build the Tab Bar as Home, **Your Polls**, **Popular** and Search, with the answers above (1 yes, 2-4 recommended, 5 yes, 6 yes, 7 recommended).  
Your Polls opens Polls You Voted In, Polls You Created, Private Polls Shared With You, Polls You Are Following and Live Results;  
Popular opens Trending and Newest.  
Tab names in addresses stay as they are.  
Icons: Your Polls takes the person icon, Polls You Created a pencil, Polls You Voted In the Vote ballot box, and Popular a flame, each in the bar's disc style.  

2026-12-02 14:29  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/index.html`: the tabs of each group sit in `div.tab-group` behind a `button.tab-group-btn` (icon, label, chevron), so every `.tab`, its id and its panel are unchanged;  
  the labels are the new ones and Your Polls' tabs come in your order.  
- `src/public/tabBarScroll.js`: one dropdown, `#tabGroupMenu`, drawn in the row rather than the bar, whose faded edges would hide it.  
  A mouse over a group opens it, and leaving the group and the dropdown for 200ms closes it;  
  a click or tap toggles it;  
  a tap outside or Escape closes it;  
  Arrow Down opens it from the keyboard.  
  Choosing an item clicks the real tab, so a guest's greyed tab still leads to Log In.  
  The All tabs menu now lists Home, then each group's tabs under its title (labels font, no icon), then Search, with a line between sections.  
- `src/public/tabs.js`: the group holding the shown tab carries the indicator and the keyboard stop;  
  the arrow keys move over Home, the two groups and Search.  
- `src/public/pageTabBar.js`: the admin, profile and settings pages build the same groups.  
- CSS: the group buttons look like the tabs in every layout (`tabs.css`, `header-tab-bar-m3.css`, `single-column-m3.css`, `phone-m3.css`);  
  the dropdown is styled like the All tabs menu, and fades in while sliding down 8px over 200ms and closes in 150ms;  
  the chevron turns as it opens;  
  with reduced motion it only fades.  
- The << >> scroll arrows are untouched.  
- Tests (not run, Run Tests is empty): a new "the Tab Bar's dropdowns" block in `tests/client-tab-bar-scroll.test.ts`, whose All tabs menu tests now expect the new sections;  
  `tests/client-page-tab-bar.test.ts` (same groups on the other pages), `tests/client-home.test.ts` and `tests/client-tab-address.test.ts` (new labels and order, the group's indicator).  
- Artifacts: spec FR-041, contracts V66, tasks T182, README.  
- Left as they were: the admin page's help text and a notice in `tabs.js` still call the tabs "Shared With You" and "Following".  

2026-12-02 14:29  

## TWEAK152 Tab Menus Under The Poll Icons  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

While writing the requirements for the previous TWEAK,  
I noticed that for phones in maximized view,  
the menu has the two icons that are intended for the Poll under it.  
See this screenshot:  
![alt text](image-76.png)

### RECOMMENDATION

The cause is stacking, not the menu's content.  
The Tab Bar row is fixed at `z-index:40`;  
the maximized card's Share and Follow row (`.maximized-actions`, sticky, `z-index:40`) comes later in the page, so it paints over everything in the Tab Bar row, its menu included.  
The back arrow is also fixed at 40, and could cover TWEAK151's Your Polls dropdown the same way.  
Raise the Tab Bar row to `z-index:42` only while its All tabs menu or a dropdown is shown, so the header (41) keeps dropping its own menu over the bar the rest of the time.  

2026-12-02 14:32  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/header-fixed-m3.css`: `.tab-bar-wrap:has(> .tab-menu:not([hidden])){ z-index:42; }`;  
  the dropdown keeps the row lifted while it fades out, since it is hidden only after its 150ms close.  
- Tests (not run, Run Tests is empty): `tests/header-fixed-sheet.test.ts` checks the rule, and that Share and Follow, the back arrow and Back to top all stay below 42.  
- Artifacts: contracts V67, tasks T183.  

2026-12-02 14:32  

## TWEAK153 Bar Height And Spacing Tokens  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A followup to TWEAK149,  
the bars on grid view and phone view still differ.  
I think the only difference is the bar height and spacing between the bars.  

![alt text](image-77.png)  

Please create tokens:  
--crowdpoll-bar-height
--crowdpoll-bar-spacing

### RECOMMENDATION

Your screenshot is wider than the phone layout (above 640px).  
In the phone layout (up to 640px) both views already draw 28px bars 4px apart (`phoneBarLayout`, TWEAK149).  
Above it they are sized differently, by design of the earlier features:  
- the grid card stretches or shrinks its bars to fill the card's height (`measuredBarLayout`: 25 to 50px, the gap shrinking to 1px when crowded, as on your left);  
- the maximized card sizes its bars by the poll's number of choices (`maximizedBarLayout`: 50px for the fewest down to 25px for the most, 2px apart; about 37px for your 26 choices, on your right).  

The two tokens go in `m3-tokens.css` (`--crowdpoll-bar-height: 28px;` and `--crowdpoll-bar-spacing: 4px;`, the phone's values), and `pollCard.js` reads them.  
Where they apply is your choice:  
- **A (recommended)** Every results bar at every width, grid and maximized:  
  the grid card no longer stretches its bars to its height;  
  it shows as many 28px bars as fit and puts the rest under More choices, as it does now when they don't fit;  
  a card with few choices leaves space under its bars.  
- **B** Only the maximized view takes the tokens, at every width;  
  the grid card keeps filling its height, so the two still match only when the grid's bars happen to come out at 28px.  
- **C** Only the phone layout takes the tokens (no visible change; it just names the 28px and 4px).  

The ballot (Vote face) keeps its own rows (48px on phones, sized to the card above them) in every option;  
say if it should take the tokens too.  

2026-12-02 14:35  

### ACCEPTED RECOMMENDATION

Option A, accepted by the developer.  
- `src/public/m3-tokens.css`: `--crowdpoll-bar-height:28px;` and `--crowdpoll-bar-spacing:4px;` in the `:root` that both colour schemes share.  
- `src/public/pollCard.js`: `tokenBarLayout()` reads the two tokens (28 and 4 if unset);  
  every results bar takes them, in the grid and maximized, at every width.  
  The grid card no longer stretches its bars to its height: it shows as many as fit (`barsThatFit`) and puts the rest under More choices.  
  The ballot keeps its own sizing (48px rows on phones, sized to the card above them).  
- Tests (not run, Run Tests is empty): `tests/client-wide-card.test.ts` (its results area now holds ten 28px bars;  
  28px bars 4px apart with the More choices row right under them;  
  three bars in a 129px area;  
  the tokens are defined once and read by the card), and `tests/client-maximized.test.ts` (the bars at 28px 4px apart beside the unchanged ballot rows;  
  the same bars on the grid and maximized).  
- Artifacts: spec FR-042, contracts V68, tasks T184, README.  
- Also fixed: a garbled spec path in four earlier TWEAK comments (`pollCard.js`, `lineGraph.js`, `line-graph-m3.css`, `addVotes.ts`).  

2026-12-02 14:44  

## TWEAK154 Slower Menu Opening  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

As a followup to TWEAK151:  
SLow the animation down to take 2X as long for all three menu opening animations.  
- hamburger menu
- kebab menu
- tab bar menus

Keep the closing animations the same speed.

### CLARIFICATIONS

Only the Tab Bar dropdowns (Your Polls, Popular) animate today:  
they open in 200ms and close in 150ms (`.tab-menu.tab-group-menu`, `single-column-m3.css`).  
The hamburger menu (`.avatar-menu`, built in `app.js`) and the kebab menu (`#tabMenu`, `tabBarScroll.js`) have no animation;  
they appear and disappear at once.  

1. **The hamburger and kebab menus.** Recommended: give both the dropdown's opening, at the new speed (fade in while sliding down 8px, 400ms, only fading with reduced motion), and keep them closing at once, as they do now.  
   Or should they also get the dropdown's 150ms closing fade?  
   Or should they stay as they are, with only the Tab Bar dropdowns slowed down?  
2. **The Tab Bar dropdowns:** opening goes from 200ms to 400ms, the chevron's turn with it;  
   closing stays at 150ms.  

2026-12-02 15:07  

**Answers** (the developer, 2026-12-02 15:10):  
1 recommended;  
2 yes.  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- Tab Bar dropdowns (`single-column-m3.css`): open in 400ms instead of 200ms;  
  closing stays 150ms.  
- Chevron (`tabs.css`): turns over 400ms as its dropdown opens and back in 150ms as it closes;  
  with reduced motion it does not move.  
- Hamburger and All tabs (kebab) menus (`header-tab-bar-m3.css`): open with the dropdown's slide and fade over 400ms (`m3-menu-open`), only fading with reduced motion;  
  they still close at once.  
- Tests (not run, Run Tests is empty): `tests/client-tab-bar-scroll.test.ts` checks the 400ms opening, the 150ms closing, the chevron, and the two menus' opening animation.  
- Artifacts: spec FR-043, contracts V69, tasks T185, README.  

2026-12-02 15:10  

## TWEAK155 Bar Tokens On Phones  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Regarding these new tokens:  
--crowdpoll-bar-label-font
--crowdpoll-bar-label-weight
--crowdpoll-bar-label-tracking
--crowdpoll-bar-label-size-scale

--crowdpoll-bar-pct-font
--crowdpoll-bar-pct-weight
--crowdpoll-bar-pct-tracking
--crowdpoll-bar-pct-size-scale

--crowdpoll-bar-height:28px;
--crowdpoll-bar-spacing:4x;  

Question: are there any differences in how the tokens are used for phone vs non-phone devices?  
i.e. are the values later adjusted depending on the devices and/or viewport width?

### RECOMMENDATION

**Answer.**  
The tokens themselves are never adjusted by device or width: `m3-tokens.css` has no phone (`max-width: 640px`) override for any of them, and the Light and Dark blocks give the same values.  
- **Font, weight and tracking** (`--crowdpoll-bar-label-*`, `--crowdpoll-bar-pct-*`): the same on every device (`.card-face .result-label` and `.result-pct` in `pollCard-m3.css`).  
- **Size scales** (`--crowdpoll-bar-label-size-scale`, `--crowdpoll-bar-pct-size-scale`): the same, but they multiply the bar's own text size, `--bar-font-size`, which does differ:  
  - above phones `pollCard.js` sets it from the bar's height (9 to 16px), which with 28px bars is always 16px;  
  - on a phone `phone-card-m3.css` sets it to Label Large x 1.25, and Label Large is 18px in the phone type scale (14px above), so 22.5px.  
  That is the one size difference left between a phone and a wider screen.  
- **Bar height and spacing** (`--crowdpoll-bar-height`, `--crowdpoll-bar-spacing`): the same at every width since TWEAK153;  
  `pollCard.js` reads them for every results bar.  

Other differences on a phone that no token controls: the text sits 14px from the bar's ends (5 to 10px above phones, with the text size), a label may run up to 12px short of the percentage before it is cut (90% of the bar above phones), the bars have 10px corners, and the text takes Label Large's line height.  

Two things in `m3-tokens.css` worth knowing:  
- `--crowdpoll-bar-spacing:4x;` is not a CSS length;  
  it worked only because `pollCard.js` reads the leading 4.  
  Recommended: `4px`.  
- The Light block sets each label and percentage token twice;  
  the second set wins (weight `calc(500*2.0)` = 1000, tracking 0.2px), as in the Dark block.  
  The defaults in the later `:root` block are overridden by both scheme blocks.  
  Left as you wrote them.  

2026-12-02 15:11  

### ACCEPTED RECOMMENDATION

Answered above, and in `src/public/m3-tokens.css`:  
- `--crowdpoll-bar-spacing` corrected from `4x` to `4px`;  
- the TWEAK138 comment no longer mentions the x 1.125 maximized phone size that TWEAK149 removed.  
No other code changed; `tests/client-wide-card.test.ts` (TWEAK153) already expects `--crowdpoll-bar-spacing:4px;`.  

2026-12-02 15:11  

## TWEAK156 Even Slower Menu Opening  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A followup to TWEAK 154.  
Even slower opening.  
2X what it is now.

### RECOMMENDATION

Double TWEAK154's opening, from 400ms to 800ms, for the Tab Bar dropdowns, their chevron, and the hamburger and All tabs menus;  
closing stays as it is (150ms for the dropdowns and the chevron, at once for the two menus).  

2026-12-02 15:13  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/single-column-m3.css`: `.tab-menu.tab-group-menu.is-open` opens over 800ms.  
- `src/public/tabs.css`: the chevron turns over 800ms as its dropdown opens, and back in 150ms.  
- `src/public/header-tab-bar-m3.css`: the hamburger and All tabs menus' `m3-menu-open` runs 800ms.  
- Reduced motion is unchanged: the menus only fade and the chevron does not move.  
- Tests (not run, Run Tests is empty): `tests/client-tab-bar-scroll.test.ts` expects 800ms.  
- Artifacts: spec FR-043, contracts V69, tasks T186, README.  

2026-12-02 15:13  

## TWEAK157 Menu Speed Tokens  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A followup to TWEAK 154.  
The wayground.com menus open even slow and it looks nice.  

SO, to allow me to get just the right opening speed,  
create a variable that use to tweaks each of the menus' opening speed.  
Each one may end up being different.  
While we are at it, we might as well create one for the closing speed of each as well.

### RECOMMENDATION

Six tokens in `m3-tokens.css` (the `:root` both colour schemes share, beside the bar tokens), one opening and one closing time per menu, starting at today's speeds:  
- `--crowdpoll-hamburger-menu-open-duration:800ms;` and `--crowdpoll-hamburger-menu-close-duration:0ms;` (the header's menu);  
- `--crowdpoll-kebab-menu-open-duration:800ms;` and `--crowdpoll-kebab-menu-close-duration:0ms;` (the All tabs menu);  
- `--crowdpoll-tab-bar-menu-open-duration:800ms;` and `--crowdpoll-tab-bar-menu-close-duration:150ms;` (Your Polls and Popular, the chevron turning in the same times).  
The hamburger and kebab menus close at once today, so a closing time needs a closing animation: above 0 the menu fades out and slides up over that time before it is hidden;  
0 keeps today's instant close.  
Values may be in ms or s.  

2026-12-02 15:30  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/m3-tokens.css`: the six tokens.  
- `src/public/single-column-m3.css` and `src/public/tabs.css`: the dropdown and its chevron take the Tab Bar menu times.  
- `src/public/header-tab-bar-m3.css`: the hamburger and kebab menus open with their own opening time, and fade out over their closing time while `.is-closing` (only fading, both ways, with reduced motion).  
- `src/public/app.js` (hamburger) and `src/public/tabBarScroll.js` (kebab and dropdowns): read the closing time and wait for it before hiding the menu;  
  opening it again while it fades cancels the close.  
- Tests (not run, Run Tests is empty): `tests/client-tab-bar-scroll.test.ts` checks the six tokens and their defaults, the CSS that uses them, and the All tabs menu waiting for its closing time (or closing at once at 0).  
- Artifacts: spec FR-044, contracts V70, tasks T187, README.  

2026-12-02 15:30  

## TWEAK158 Menus Swipe Down  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Followup to TWEAK154:  

Now that I am able to slow the menu opening way down,  
I can see how it differs from the wayground.com animation.  

The animation I am after is a swipe down rather than a fade in.   
If you are able to view a screen recording, here is a clip of how their menu animates when opening:  
specs\20261129-003702-VOTING-FACE-INSTRUCTIONS\animatedMenu.mp4

### RECOMMENDATION

I could not watch `animatedMenu.mp4`: there is no video tool here (no ffmpeg) to pull frames from it.  
"A swipe down rather than a fade in" is taken as a reveal: the menu appears whole and fully opaque, uncovered from its top edge down to its bottom, as a blind is pulled down;  
it no longer fades or grows.  
Do this with `clip-path` on all three menus (Tab Bar dropdowns, hamburger, kebab), keeping each menu's opening and closing tokens from TWEAK157;  
a close over time swipes back up.  
With reduced motion each menu keeps its plain fade.  
If the clip shows something different (e.g. the panel itself sliding down from behind the bar), a few screenshots taken during the opening would show it.  

2026-12-02 15:46  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/single-column-m3.css`: the dropdown transitions `clip-path` from `inset(-4px -16px 100% -16px)` (shut) to `inset(-4px -16px -16px -16px)` (open, the negative insets keeping its shadow) in the Tab Bar menu times;  
  with reduced motion it fades instead.  
- `src/public/header-tab-bar-m3.css`: `m3-menu-open` and `m3-menu-close` now swipe the hamburger and kebab menus the same way, in their own times;  
  reduced motion keeps the fades.  
- The chevron and the tokens are unchanged.  
- Tests (not run, Run Tests is empty): `tests/client-tab-bar-scroll.test.ts` checks the swipe on all three, and that the dropdown no longer fades or grows.  
- Artifacts: spec FR-045, contracts V71, tasks T188, README.  

2026-12-02 15:46  

## TWEAK159 Dropdowns Open On Click  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Looks great. 

The feedback is that we should open the menu on a click rather than mouseover.  

That is consistent with how the kebab and hamburger menus are.  
And also how it behaves on phone. 

### RECOMMENDATION

Open and close the Your Polls and Popular dropdowns only on a click or a tap, as the hamburger and All tabs menus do;  
a mouse moving over a parent, or away from it, no longer opens or closes anything.  
Everything else stays: a click on the open parent, a click outside or Escape closes it, and Arrow Down opens it from the keyboard.  

2026-12-02 15:59  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/tabBarScroll.js`: the `pointerenter` and `pointerleave` handlers on the groups and the dropdown, the 200ms leave delay and its timer are removed.  
- Tests (not run, Run Tests is empty): `tests/client-tab-bar-scroll.test.ts` now checks that a mouse over a group does not open its dropdown, that a click opens it and moving away leaves it open, and that a tap toggles it.  
- Artifacts: spec FR-041, contracts V66, tasks T189, README.  

2026-12-02 15:59  

## TWEAK160 No Search Help Line  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

We decided there is no need for the following help text on the Search page: 
Enter your search terms in the 'Search CrowdPoll' field above.

### RECOMMENDATION

Remove the line from `src/public/searchTab.js` in both places it is shown: when the Search tab opens with no search yet, and after the search box is cleared with its X.  
The tab is then simply empty until a search is made;  
"No polls match" after a search with no results, and the message for a viewer who may not view polls, stay.  

2026-12-02 16:02  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/searchTab.js`: both calls now pass an empty line to `Tabs.emptyState`, which hides the tab's empty-state line.  
- Tests (not run, Run Tests is empty): `tests/client-search-tab-field.test.ts` now checks that clearing the search shows no line.  
- Artifacts: spec FR-046, contracts V72, tasks T190, README.  

2026-12-02 16:02  

## TWEAK161 Close Icons In The Menus  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For the kebab menu:  
1. left justify the Refresh icon in the top row
2. add a Close icon (X) in the top row, right justified

For the hamburger menu on the header row: 
1. add a top row for icons
2. a separator below the top row
3. a close icon (X) in the top row, right justified

### RECOMMENDATION

Kebab (All tabs) menu: keep its top row and divider, put Refresh at the row's left and add a Close icon (X) at its right.  
Hamburger (header) menu: add the same kind of top row above Home, holding a Close icon at its right, with a line below it.  
Close looks like the kebab's Refresh (a round light-control button, 30px, 36px on a phone), is a menu item reached with the arrow keys, closes its menu and puts focus back on the button that opened it.  

2026-12-02 17:16  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/tabBarScroll.js`: the top row is always built, Refresh (when the page has one) then Close;  
  Close closes the menu and returns focus to the button that opened it.  
- `src/public/app.js`: the header's menu starts with `.avatar-menu-actions` holding `.avatar-menu-close`, then a line;  
  Close closes the menu and focuses the menu button.  
- `src/public/single-column-m3.css`: the kebab row starts at the left and Close is pushed to the right.  
- `src/public/header-tab-bar-m3.css` and `src/public/phone-m3.css`: the header menu's row and its Close button, 30px (36px on a phone).  
- Tests (not run, Run Tests is empty): `tests/client-tab-bar-scroll.test.ts` (row order, arrow keys, Close closing the menu), `tests/client-create-poll-item.test.ts` (the header menu's rows and its Close), `tests/m3-assets.test.ts` and `tests/phone-sheets.test.ts` (the CSS).  
- Artifacts: spec FR-047, contracts V73, tasks T191, README.  

2026-12-02 17:16  

## TWEAK162 Maximized Bar Layout Still Needed  
[X] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

As a followup to TWEAK155:  

I'm tracing through the code to become very familiar with how the bar height and font-size are determined for different layouts and devices.  

I'm taking a close look at Maximized bar layout on non-phones.

The function:   
function maximizedBarLayout(count, bounds){  

Yields different bar heights but the actual bars are always rendered the same size: 28px 

Is this function required? 
Was it created for a purpose that is now deprecated?

### RECOMMENDATION

**Answer.**  
`maximizedBarLayout` is still used, but only for the voting side (the ballot) of a maximized card above phones;  
it no longer sizes any results bar.  
- It came with 021-MAXIMIZED-POLL-CARD, when both faces of a maximized card took their bar height from it: 50px at the fewest choices allowed (`minChoices`) down to 25px at the most (`maxChoices`), with a 2px gap.  
- TWEAK153 moved every results bar, grid and maximized, to the bar tokens (`resultsLayoutFor` gives `tokenBarLayout()`, 28px and 4px), which is why the bars you see are always 28px.  
- `layoutFor` is now reached only through `votingLayoutFor`: on a grid card the ballot fits its rows to the card's height (`measuredBarLayout`);  
  maximized, it takes `maximizedBarLayout`, so a 3-choice ballot's rows are about 49px tall while its results bars are 28px.  
- The ballot is drawn alongside the results even while the results side faces you, so the `console.log('maximizedBarLayout: …')` line (not in the last commit; added while tracing, it seems) prints heights you never see on the results side.  

So its first purpose (sizing the maximized results) is gone, and what remains is a maximized ballot whose rows differ in height from the results bars you flip from.  

Options:  
- **A** — Keep it: the maximized ballot keeps its 50-to-25px rows, larger and easier to click with few choices.  
  Only the `console.log` line is removed.  
- **B** (recommended) — Retire it: the maximized ballot takes the bar tokens too (28px rows, 4px apart), so flipping between results and ballot on a maximized card no longer changes the bars' height.  
  `maximizedBarLayout`, the `layoutFor` swap in `setMaximized` and the debug line go;  
  the grid ballot keeps fitting its rows to the card (`measuredBarLayout`), and phones are unchanged (48px voting rows).  
- **C** — As B, and the grid card's ballot takes the tokens as well, so every ballot above phones matches its results bars;  
  a long ballot then shows More choices sooner, as the results side does, rather than squeezing its rows.  

2026-12-02 17:39  

### ACCEPTED RECOMMENDATION

Option A, chosen by the developer.  
- `src/public/pollCard.js`: `maximizedBarLayout` stays, sizing the maximized ballot's rows above phones (50 to 25px by the number of choices, 2px apart);  
  its `console.log` line is removed, and a comment says what it still sizes.  
- No behaviour changed, so no test changed; tasks T192.  

2026-12-02 18:19  

## TWEAK163 Show All Choices On The Grid  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For the Poll Card on the Grid, for all devices,  
replace all the different "More" buttons  
with a button that read:  
"Show all <n> choices"

### RECOMMENDATION

A grid card has one such button, the row under the bars that stands for the choices left out;  
its label varies: "More choices · 18%" on a single-choice poll and "More choices" on a multiple-choice poll, on phones and wider screens alike.  
Make it read "Show all <n> choices" everywhere, <n> being the number of the poll's choices (not just those left out), with no percentage.  
It keeps its look, its place and what it does (it opens the poll maximized, where every choice is listed).  
The maximized phone card's own "Show all <n> choices · 18%" and "Show fewer choices" rows are not on the grid and stay as they are.  

2026-12-02 18:21  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/pollCard.js`: the grid card's `.more-row` text is `'Show all ' + data.length + ' choices'`.  
- Tests (not run, Run Tests is empty): `tests/client-phone-card.test.ts` and `tests/client-wide-card.test.ts` expect "Show all <n> choices" for single- and multiple-choice polls.  
- Artifacts: spec FR-048, contracts V74, tasks T193, README.  

2026-12-02 18:21  

## TWEAK164 Card Foot Line Spacing  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Where is the line-spacing of card-foot set,  
for both phone and non-phone devices.

### RECOMMENDATION

A question, so the answer is the resolution; no code changes.  
The foot's parts (count, You voted or the vote notice, why the poll is listed) are inline runs in `.card-foot` (TWEAK87), so each line's height is the larger of their `line-height` and the line height `.card-foot` itself inherits.  
- **Non-phone**: `src/public/pollCard-m3.css` lines 290-301 (`.card-face .poll-totals, .poll-voted, .poll-listed-because, …`) set `line-height:var(--md-sys-typescale-body-small-line-height)`, 16px (`src/public/m3-tokens.css` line 410).  
  `.poll-vote-notice` is not in that list; it keeps `line-height:1.4` from `src/public/site.css` line 269.  
  The 1.4 in `site.css` lines 250 and 269 is overridden for the other parts.  
- **Phone** (max-width 640px): `src/public/phone-card-m3.css` lines 194-202 set the same token for `.poll-totals`, `.poll-voted` and `.poll-vote-notice`;  
  the phone type scale in `m3-tokens.css` line 462 makes it 20px.  
  `.poll-listed-because` takes the 20px from the `pollCard-m3.css` rule.  
- **Both**: `.card-foot` sets no `line-height` itself, so it inherits `normal` from `body`;  
  at the inherited font size that is about 19px, taller than the 16px above phones, so above phones the wrapped foot's spacing actually comes from that inherited value.  
  To change the spacing on both, set `line-height` on `.card-face .card-foot` as well as on the parts.  
- Space above the foot: `margin-top:8px` (`site.css` line 259), 0px on phones (`phone-card-m3.css` line 194).  

2026-12-02 22:53  

### ACCEPTED RECOMMENDATION

Answered as recommended; nothing changed in the code, tests or feature artifacts.  
Say in a new tweak if the spacing should change.  

2026-12-02 22:53  


## TWEAK165 Smaller Grid Poll Card  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For non-phone devices,  on the Card Grid,  
reduce the fixed size of the Poll Card to 400px.

### CLARIFICATIONS

Above phones a grid card has two sizes, neither of them 400px today:  
- **Height**: 450px (`.card-flip{ min-height:450px; }` in `pollCard.css` and `pollCard-m3.css`, marked "on trial");  
  the bars and the More row fit inside it, so every card in the grid is this tall.  
- **Width**: at most 420px (`.card-viewport{ max-width:420px; }` in `pollCard.css`), in grid columns at least 350px wide;  
  in the 1280px home grid three cards sit side by side at about 417px each.  

1. Which size becomes 400px?  
   - **A** (recommended) — the height, 450px to 400px: the "fixed" one, since the width already gives way to the window;  
     one bar fewer fits before Show all on a card with many choices.  
   - **B** — the width, 420px to 400px: the grid keeps three columns at 1280px, the cards narrower with more space between them, or the columns follow (minimum 350px stays).  
   - **C** — both: a 400 x 400px card.  
2. Should the maximized card (also 420px wide at most) stay as it is?  
   Recommended: yes, the tweak is about the Card Grid.  

2026-12-02 18:54  

**Answers** (the developer, 2026-12-02 18:56):  
1 A;  
2 yes.  

### ACCEPTED RECOMMENDATION

Implemented as answered: the height.  
- `src/public/pollCard.css` and `src/public/pollCard-m3.css`: `.card-flip{ min-height:400px; }` (450px before).  
- Unchanged: the width (at most 420px), phones (no minimum) and the maximized card.  
  A card with many choices fits fewer bars before Show all, since the bars stay 28px.  
- Tests (not run, Run Tests is empty): `tests/m3-assets.test.ts` checks the 400px and that phones and the maximized card keep no minimum.  
- Artifacts: spec FR-049, contracts V75, tasks T194, README.  

2026-12-02 18:56  

## TWEAK166 Discard Dialog Icon And Wording  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Regarding the "Discard votes?"/ "Discard vote?"/"Discard changes?"/"Discard change?" confirmation dialog,  
1. render the ballot icon to the left of the title (the ballot icon is used for the "Polls You Voted In" Tab menu item)
2. Change the "Discard votes?" title to "Discard your votes?" 
3. change the "Discard vote?" title to "Discard your vote?" 
4. change the "Discard changes?" title to "Discard your changed votes?"
5. change the "Discard change?" title to "Discard your changed vote?"
6. under the title, render the the Poll Title, in the same green as the help text
7. on the "Discard your changed vote(s)?" dialog, change the "Keep my vote" link text to "Discard change(s)" 

### RECOMMENDATION

All seven points on the card's dialog (`leaveDialogWording` in `pollCard.js`, drawn by `discardDialog.js`):  
- the Polls You Voted In ballot icon left of the headline;  
- the poll's title under the headline, in the dialog text's green (`--md-sys-color-on-surface-variant`);  
- "Discard your vote?" and "Discard your votes?" for a new or changed selection;  
- "Discard your changed vote?" when the change removes the recorded vote, and "Discard your changed votes?" when it removes several;  
  their "Keep my vote" becomes "Discard change" / "Discard changes".  
"Discard changes?" is the poll admin page's dialog for unsaved poll edits, not a vote, so it stays as it is;  
the card's plural "changed votes" is the removal of several recorded votes.  

2026-12-02 19:26  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/discardDialog.js`: `ask` takes an optional `icon` (drawn before the headline) and `subtitle` (a line under it, read with the text);  
  the admin page passes neither.  
- `src/public/pollCard.js`: the new headlines, the icon, the poll title, and "Discard change(s)" in place of "Keep my vote".  
- `src/public/discard-dialog-m3.css`: a 32px icon beside the headline, and the title in Title Medium, green.  
- Tests (not run, Run Tests is empty): `tests/client-discard-choices.test.ts` (headlines, icon, title, the removal of one and of several votes) and `tests/client-maximized.test.ts`.  
- Artifacts: spec FR-050, contracts V76, tasks T195, README.  

2026-12-02 19:26  

## TWEAK167 Discard Dialog Icon Colours  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
Followup to the previous TWEAK.  
Color the icon:  
  --crowdpoll-color-control  
  --crowdpoll-color-on-control  

### RECOMMENDATION

Colour the discard dialog's ballot icon (TWEAK166) with the control tokens: the disc `--crowdpoll-color-control` and the ballot box and tick `--crowdpoll-color-on-control`, in place of the tab icon's fixed greys.  
Done in the dialog's stylesheet, so the Tab Bar's own icon keeps its greys and both colour schemes follow the tokens;  
the pair is already a Required pair in `devScripts/COLOR-CONTRAST.md` (the card's Show all button).  

2026-12-02 19:32  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/discard-dialog-m3.css`: `.modal-headline-icon svg circle` fills with `--crowdpoll-color-control`, `.modal-headline-icon svg g` strokes with `--crowdpoll-color-on-control`.  
- Tests (not run, Run Tests is empty): `tests/client-discard-choices.test.ts` checks both rules.  
- Artifacts: spec FR-051, contracts V77, tasks T196.  

2026-12-02 19:32  

## TWEAK168 Card Grid Footer Layout  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I am redesigning the card footer,  
on the Card Grid,  
for all devices.  

The goal is to be more readable,   
and be more compact in most cases.  

The possible elements in the footer are:  
- "Add your own choice" button  
- "Show all <n> choices" button  
- · Your poll  
- Other poll desriptors (such as: · You were invited · You voted · You were invited)  

The rough mockup below shows the 9 possible combinations of elements.  
The first row in the mockup shows the layout grid for the elements.

![alt text](image-79.png)

There is one more element: initialized 
When that is rendered none of the other elements are shown.
Currently, the card shows "0 votes" when a poll is in the intialized state.  
The new requirements is to not show "0 votes" with the initialized state.  
This case only shows for the Creator of the poll.

If clarifications are needed, just ask.  

### CLARIFICATIONS

How I read the mockup (`image-79.png`): the footer is two columns, each stacked from the top.  
- **Left**: Add your own choice, then the count and "· Your poll" on one line;  
  without Add your own choice the count moves up, level with Show all (C, D, E).  
- **Right**: Show all <n> choices, then the descriptors, one per line, each with its bullet;  
  without Show all the descriptors move up, beside Add your own choice (F, G).  
- Today the two buttons are the last row of the bar list (TWEAK116) and the foot is a separate run of text under Live Results (TWEAK87);  
  the redesign puts both in one footer under the bars, so the bars take whatever height the footer leaves in the 400px card.  

1. Which face?  
   - **A** (recommended) — the front (results) face only;  
     the voting face keeps Add your own choice in its own row above Cast, and has no foot.  
   - **B** — both faces: the voting face gets the same footer, with the count and descriptors.  
2. Where do the other foot items go?  
   - "N not yet voted" (shown on some polls after the count);  
   - the vote notice (vote queued, or vote removed), which today takes the place of "You voted";  
   - "Trending" and "You opened the link".  
   Recommended: "not yet voted" stays on the count's line ("0 voters · 3 not yet voted · Your poll");  
   the vote notice is the first line on the right, in place of "You voted";  
   Trending and You opened the link are descriptors like the others.  
3. Descriptor order on the right?  
   Recommended: You voted first, then the order the server lists the reasons (invited, linked, following, trending).  
4. Where the count sits beside a button (C, D, E), should it be centred on the button's height?  
   Recommended: yes, centred on the button, as the mockup shows.  
5. The Initialized poll (Your Polls tab, only its creator sees it): "Initialized" is shown and nothing else, so no count, no Add your own choice and no Show all.  
   - Where does "Initialized" go?  
     Recommended: the footer's left, where the count would be (today it is in the action row, where Live Results would be).  
   - With Show all hidden, a poll with more choices than fit shows only the bars that fit;  
     the card still opens maximized with every choice.  
     Is that right?  
     Recommended: yes.  
6. Phones: the same two columns, at the phone sizes?  
   Recommended: yes ("for all devices"), the columns sharing the card's width;  
   a long descriptor wraps within its column.  

2026-12-03 04:17  

**Answers** (the developer, 2026-12-03 04:26):  
1 A;  
2 as recommended, except "N not yet voted" goes on its own line under the count;  
3 yes;  
4 yes;  
5 yes;  
6 yes.  

### ACCEPTED RECOMMENDATION

Implemented as answered, on the front face of a grid card, on every device.  
- `src/public/pollCard.js`:  
  - the foot is two columns, `.card-foot-start` (Initialized, the count, not yet voted) and `.card-foot-end` (You voted, the vote notice, the other reasons);  
  - on the grid, Add your own choice and Show all leave the bar list for the heads of the two columns, and the bars take the height the foot leaves them;  
    Show all goes into the foot before the bars are counted again, since the foot may grow with it;  
  - "Your poll" follows the count, and "N not yet voted" is a line of its own under it;  
  - an Initialized poll's foot says "Initialized" alone (out of the action row), with no count, no Add your own choice and no Show all.  
- `src/public/pollCard-m3.css`: the grid's two-column foot;  
  a column without its button is padded so its first line is centred on the other's button;  
  a bullet before every descriptor;  
  the foot's line height is the Body Small token, so it no longer takes the taller inherited one (TWEAK164).  
  A maximized card keeps its foot as one run of text (TWEAK87), and its buttons in its bar list (TWEAK126).  
- `src/public/phone-card-m3.css`: the phone buttons' 48px tap targets placed so the drawn button starts at the column's top.  
- `src/public/site.css`: the unused `.card-foot-row` rule removed.  
- Unchanged: the voting face, as answered (1 A).  
- Tests (not run, Run Tests is empty): `tests/client-card-foot.test.ts` (new two-column and Initialized cases), and the tests that found the buttons in the bar list or the reason "Your poll" with the other reasons:  
  `client-add-choice`, `client-wide-card`, `client-phone-card`, `client-entered-order`, `client-maximized`, `client-remove-vote`, `client-home-tab`, `poll-card-assets`, `m3-assets`.  
- Artifacts: spec FR-052, contracts V78, tasks T197, README.  

2026-12-03 04:32  

## TWEAK169 Phone Search Field Size And Position  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

On phone devices, 
regarding the "Search" fields on the Search page: 

1. resize the field width to 50% of the width of the page
2. resize the height so that it is 30px high
3. center the field horizontally within the page
4. move it up so there is 8px of margin between it and the bottom of the Tab menu.

![alt text](image-80.png)

### RECOMMENDATION

In the phone layout only (`src/public/phone-m3.css`), the Search tab's field (`.search-tab-form`):  
- width half the page's: `calc((100% + 28px) / 2)`, the panel plus the container's 14px each side, and no 480px cap;  
- 30px high, the magnifier and the X keeping their 48px tap targets;  
- centred by its auto side margins, as now;  
- pulled up so its top is 8px under the Tab Bar's bottom edge, its bevel included, whether or not a card is maximized.  
On the grid the cards follow it 12px below, as now.  
With a card maximized (the screenshot), the card stays where it is, under the back arrow, so the field alone moves up.  

2026-12-03 09:13  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/phone-m3.css`: `.search-tab-form{ width:calc((100% + 28px) / 2); max-width:none; height:30px; margin-top:calc(...); padding:0 8px; }`, its top margin the Tab Bar's bottom plus its bevel plus 8px, less the container's 18px padding below the fixed chrome;  
  with the maximized back arrow shown, a bottom margin that keeps the card where it was.  
- Tests (not run, Run Tests is empty): `tests/m3-assets.test.ts`, a new case for the phone field's size and place.  
- Artifacts: spec FR-053, contracts V79, tasks T198, README.  

2026-12-03 09:13  

## TWEAK170 Search Fields In The Labels Font  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

This font for all Search fields on all devices and all pages:  
--crowdpoll-branding-labels-font

### RECOMMENDATION

There are three Search fields:  
- the header's "Search CrowdPoll" box (`.header-search input`), already in the labels font (`header-tab-bar-m3.css`);  
- the admin page's search fields (`.admin-search :is(button, input, select)`), already in the labels font (`admin-search-m3.css`);  
- the Search tab's field (`.search-tab-form input`), which takes `font:inherit`, the page's body face.  
Set the Search tab's field's face to `--crowdpoll-branding-labels-font` in `single-column-m3.css`, keeping its size from `font:inherit` and, on a phone, Body Large from `phone-m3.css`.  
Its placeholder follows the field.  

2026-12-03 10:47  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/single-column-m3.css`: `.search-tab-form input` adds `font-family:var(--crowdpoll-branding-labels-font);` after `font:inherit`.  
- Tests (not run, Run Tests is empty): `tests/m3-assets.test.ts`, a new case that all three Search fields are set in the labels font and no phone sheet sets another.  
- Artifacts: spec FR-054, contracts V80, tasks T199.  
  The README describes no fonts, so it is unchanged.  

2026-12-03 10:47  

## TWEAK171 Phone Voting Row Corners  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-82.png)

### RECOMMENDATION

A phone voting row (`.vote-row.is-phone`, `phone-card-m3.css`) is drawn inside 4px transparent top and bottom borders (its tap target), with `border-radius:14px`.  
The box it is drawn in therefore has corners 14px across but only 10px down, an ellipse, flatter than the round 8px corners of `pollCard.css` on other devices, and its state layer has corners of yet another size (10px).  
Give the phone row the other devices' corners: `border-radius:8px / 12px`, which leaves round 8px corners inside the 4px borders, and its state layer `border-radius:8px`.  
The tap targets, row heights and spacing are unchanged.  

2026-12-03 10:54  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/phone-card-m3.css`: `.card-face .vote-row.is-phone{ border-radius:8px / 12px; }` (was `14px`), its `::before` `border-radius:8px` (was `10px`).  
- Tests (not run, Run Tests is empty): `tests/phone-sheets.test.ts`, a new case for the phone row's corners against the other devices' 8px.  
- Artifacts: spec FR-055, contracts V81, tasks T200.  
  The README describes no corners, so it is unchanged.  
- Not seen in a browser: if the right end still differs from the left on a phone, a screenshot of it will show whether something else clips it.  

2026-12-03 10:54  

## TWEAK172 Phone Maximized View Icons Up  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

on phone devices,   
maximized view:  
move icons up as shown in image below:  
![alt text](image-83.png)

### RECOMMENDATION

Today, in the phone's maximized view, the back arrow (`#maximizedBack`, `phone-m3.css`) sits 22px under the Tab Bar, in a 40px row the Tab Bar keeps under it;  
Share and Follow (`.maximized-actions`, `phone-card-m3.css`) come after the Search field in the page, so they sit under it, about 100px under the Tab Bar.  
Both move up into one row under the Tab Bar: the back arrow at the left, the Search field in the middle (on Search; TWEAK169 put it 8px under the Tab Bar), Share and Follow at the right, every icon centred on the Search field's middle line, the same height on every tab.  
Share and Follow stay sticky under the Tab Bar as the page scrolls.  

The screenshot does not say whether the card moves up too:  
- **A (recommended)**: the card follows the icons up, 12px under that row, so the gap they leave closes.  
- **B**: only the icons move;  
  the card stays where it is now, with the gap above it.  

2026-12-03 11:10  

### ACCEPTED RECOMMENDATION

The developer chose **A**: the card follows the icons up.  
On every tab of the phone's maximized view the icons share one line, 30px high, its top 8px under the Tab Bar's bevel (the Search field's line, TWEAK169), and the card starts 12px under it.  
- `src/public/phone-m3.css`:  
  - the back arrow centred on the line, `top:calc(var(--tab-bar-bevel-height) + 8px + 15px - 18px)` (was 22px);  
  - TWEAK169's bottom margin that held a maximized card in place removed, so the card follows the field by its own 12px.  
- `src/public/phone-card-m3.css`:  
  - Share and Follow (`.maximized-actions`) centred on the line and still sticky under the Tab Bar, taken out of the flow (`height:50px; margin:-52px -8px 2px 54px`);  
  - the maximized grid's top margin places the card 12px under the line on the other tabs;  
    on Search the field's own margin does.  
- Tests (not run, Run Tests is empty): `tests/phone-sheets.test.ts` (the back arrow, the Share and Follow row, the card's place), `tests/m3-assets.test.ts` (TWEAK169's case).  
- Artifacts: spec FR-056 (and FR-053), contracts V82 (and V79), tasks T201, README.  
- Not seen in a browser.  

2026-12-03 11:19  

## TWEAK173 Maximized View Search Field And Icons Under The Tab Bar  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-84.png)

### RECOMMENDATION

Outside the phone layout, in the maximized view, the icon above the card is the back arrow (Share and Follow are in the card's head there).  
Today it sits 2px under the Tab Bar (641 to 900px wide) or 12px under it (wider), and on Search the field starts about 56px under it, the card about 50px further down.  
- The Search field's top 4px under the Tab Bar's bottom border, its bevel;  
- the back arrow centred on the field's 40px line, on every tab, so the two are aligned (a 36px arrow 6px under the bevel, a 40px one 4px under it on a wide screen);  
- the card 12px under that line on every tab, as on a phone (TWEAK172), so on Search it moves up by about 50px and elsewhere it moves at most 10px.  
In `src/public/pollCard-m3.css`, outside the phone layout only; the phone (TWEAK172) and the grid views are unchanged.  

2026-12-03 11:26  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/pollCard-m3.css`, outside the phone layout:  
  - the Search field's top margin, with the back arrow shown, places it 4px under the bevel;  
  - the maximized grid's top margin (its 32px top padding gone) places the card 12px under the field's line on the other tabs;  
    on Search the field's own 12px margin does;  
  - the back arrow centred on the line, in the single-column layout (36px, under the Tab Bar) and wider (40px, fixed).  
- Tests (not run, Run Tests is empty): `tests/phone-sheets.test.ts`, a new case for the rules and the measures they rest on.  
- Artifacts: spec FR-057, contracts V83, tasks T202, README.  
- Not seen in a browser.  

2026-12-03 11:26  

## TWEAK174 Name Of The White Inner Ring  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

How do I describe/refer to the white inset border shown in the image?
![alt text](image-85.png)

### RECOMMENDATION

A question, answered here; no code changes.  
Call it the **white inner ring** (or "inset ring");  
Material 3 has no name of its own for it, and the general design terms are "inner stroke" or "inset outline".  
- What it is: two inset box shadows on the drawn button (`::before`), a 3px band in `--crowdpoll-color-control` at the edge, then a 2px ring in `--crowdpoll-color-on-control` inside it, over the green fill.  
  `src/public/phone-card-m3.css`: `box-shadow:inset 0 0 0 3px var(--crowdpoll-color-control), inset 0 0 0 5px var(--crowdpoll-color-on-control);`  
- Where: in the phone layout only, on Add your own choice (`.add-own-btn`), Show all on the grid (`.more-row`) and Show all / Show fewer choices in the list (`.show-all-row`), since TWEAK110.  
  Other devices draw these buttons without it.  
- On keyboard focus the green band thins to 2px, so the white ring is 3px wide.  
- To refer to it in a tweak: "the white inner ring on the phone's Add your own choice button", with its band (3px) and ring (2px) widths and colours if you want them changed.  

2026-12-03 11:30  

### ACCEPTED RECOMMENDATION

Answered as above; nothing changed in the code, the tests or the artifacts.  

2026-12-03 11:30  

## TWEAK175 No Inner Ring On Add Your Own Choice  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-86.png)

### CLARIFICATIONS

TWEAK175 holds only `image-86.png`, which is byte for byte the same picture as TWEAK174's `image-85.png`: the phone's Add your own choice button with its white inner ring.  
There is no text saying what to change.  
1. What should change?  
   For example:  
   - A: give the buttons on other devices the white inner ring too (Add your own choice and Show all, which today have it on a phone only);  
   - B: remove the white inner ring on the phone;  
   - C: change the ring (its width, colour or distance from the edge; say which);  
   - D: something else (please describe), or attach the intended picture if `image-86.png` was the wrong file.  

2026-12-03 11:34  

**Answers** (the developer, 2026-12-03 11:36):  
remove the "inset ring" from the "Add your own choice" on all devices and in all views.  

### ACCEPTED RECOMMENDATION

Implemented as answered.  
- `src/public/pollCard-m3.css` (above phones): `.card-face .add-own-btn{ outline:none; }`, so the resting 2px inner ring (TWEAK125, an outline 5px inside the edge) is gone.  
- `src/public/phone-card-m3.css` (phones): `.card-face .add-own-btn::before{ box-shadow:none; }`, so the white inner ring (TWEAK110) is gone.  
- Both rules cover the grid card's foot and the maximized card's list.  
- Keyboard focus (Tab key only, not a tap or click) still draws the thicker focus ring, so the focused button stays visible;  
  say so if that should go too.  
- Show all, Show fewer choices and Cast this vote keep their rings.  
- Tests (not run, Run Tests is empty): `tests/poll-card-assets.test.ts`.  
- Artifacts: spec FR-058, contracts V84, tasks T203.  
  The README describes no rings, so it is unchanged.  

2026-12-03 11:36  

## TWEAK176 Items Of The Card Foot End  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Please enumerate all the is-foot-follower  
items that can appear in 
card-foot-end

### RECOMMENDATION

A question, answered here; no code changes.  
`.is-foot-follower` is set by `markFootFollowers()` in `src/public/pollCard.js` on the foot's parts (the `<p>` elements), not on their items: on every shown, non-empty part after the first.  
The first is always `.poll-totals` (the count) in `.card-foot-start`, so every part of `.card-foot-end` that shows is a follower.  
`.card-foot-end` holds three parts, in this order:  
- `.poll-voted`: "You voted".  
  Shown when the poll's `listedBecause` includes `voted` and no vote notice shows;  
  never on Your Polls.  
- `.poll-vote-notice`: in place of You voted, after a vote is cast on this page, one of:  
  - "Your vote is queued and will be processed as soon as possible." (`QUEUED_NOTICE`, `src/public/voteClient.js`);  
  - "Your vote was removed."  
- `.poll-listed-because`: one `.card-foot-item` per reason, in the order the server sends them (on Home: invited, linked, bookmarked), never on Your Polls:  
  - "You were invited" (`invited`);  
  - "You opened the link" (`linked`);  
  - "You are following" (`bookmarked`);  
  - "Trending" (`trending`, Home only, a poll listed by the trending rule, which then has no other reason).  
Not in `.card-foot-end`: "Your poll" (`created`) follows the count in `.card-foot-start` (TWEAK168), and "N not yet voted" has its own line there.  
An Initialized poll hides `.card-foot-end` altogether.  
Where the bullet is drawn: on a maximized card by `.is-foot-follower::before`;  
on the grid by every `.card-foot-end` item's own `::before` (`.card-foot-item` and `.poll-vote-notice`), whether or not it is a follower.  

2026-12-03 11:39  

### ACCEPTED RECOMMENDATION

Answered as above; nothing changed in the code, the tests or the artifacts.  

2026-12-03 11:39  

## TWEAK177 Border On The Back Arrow  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-87.png)

### RECOMMENDATION

Every Back arrow is drawn by one rule, `.back-arrow` in `src/public/back-arrow-m3.css`: the maximized view's (`#maximizedBack`), the one `backArrow.js` adds to the FAQ, Contact, Privacy and Terms pages when they are opened from the site, and the admin page's.  
It is a filled circle in `--crowdpoll-color-light-control` with the arrow in `--crowdpoll-color-on-light-control`, and no border.  
Give it `border:1px solid currentColor`, so the border is always the arrow's colour, in both colour schemes, with `box-sizing:border-box` so the button keeps its size (40px, 36px under the Tab Bar, 48px on a phone).  
1px, as Material 3 draws an outlined icon button's border.  
The card's Back to results buttons (a page and an arrow, filled in the control green, on the voting face and the phone's vote bar) are not Back arrows and are left as they are.  

2026-12-03 11:50  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/back-arrow-m3.css`: `.back-arrow{ box-sizing:border-box; border:1px solid currentColor; }` (was `border:none`).  
- Tests (not run, Run Tests is empty): `tests/back-arrow-sheet.test.ts`, a new case for the border and that no other sheet overrides it.  
- Artifacts: spec FR-059, contracts V85, tasks T204.  
  The README describes no borders, so it is unchanged.  
- Say if the border should be thicker, or if the card's Back to results buttons should have one too.  

2026-12-03 11:50  

## TWEAK178 Card Foot End Wording And Follow Eye  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

`.poll-vote-notice`  
Change:   
"Your vote is queued and will be processed as soon as possible."  
To:  
  "Your vote is queued. It will be cast ASAP."   

Change:  
  - "You were invited" 
To:
  - "You have been invited" 

Change:
  - "You opened the link"
To:
  "You were sent the link to this poll"

For this one: 
"You are following"  
Render the eye icon before it.

For: 
`.poll-listed-because`
  - "Trending" 
Do not render "Trending" in `.card-foot-end`.

### RECOMMENDATION

As written, on every device and view.  
- `src/public/voteClient.js`: the queued notice (`QUEUED_NOTICE`) "Your vote is queued. It will be cast ASAP."  
- `src/public/pollCard.js`, the reasons' words: "You have been invited", "You were sent the link to this poll";  
  "You are following" after the eye of the card's Follow button when it is on (`#watching-eye-on`), in the item's colour and sized to its text, hidden from screen readers;  
  no word for `trending`, so a poll on Home only because it is trending shows no reason, and one also followed shows only "You are following".  

2026-12-03 12:23  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/voteClient.js`: `QUEUED_NOTICE`.  
- `src/public/pollCard.js`: the words map, and `setFootItems` taking `{ text, icon }` for an item with an icon (an `<svg class="card-foot-icon">` built from DOM nodes before the text).  
- `src/public/pollCard-m3.css`: `.card-foot-icon`, 1.25em, before the text.  
- Tests (not run, Run Tests is empty): `tests/client-card-foot.test.ts` (a new case for the words, the eye and no Trending), `tests/client-home-tab.test.ts` (the reasons it expects).  
- Artifacts: spec FR-060, contracts V86, tasks T205, README.  

2026-12-03 12:23  


## TWEAK179 Edit Your Poll From Its Card  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-88.png)

### CLARIFICATIONS

The icon is the Polls You Created pencil of the kebab menu (`pageTabBar.js`).  
Nothing today opens Poll Administration on one poll in Edit mode:  
`/admin` shows a capped list (your newest polls), and Edit is opened by clicking the poll's summary, which asks the server for an edit session.  
So this tweak also needs a new link into Poll Administration.  
A recommended answer is given for each question;  
"recommended" accepts them all.  

1. The link into Poll Administration.  
   Recommended: `/admin?PID=<pid>&edit=1`.  
   The page shows that poll even when it is not among the newest listed, opens it, and starts editing it as clicking its summary does;  
   the address then drops `&edit=1`, so a reload does not start a second edit.  
2. A poll that cannot be edited now (awaiting approval, archived, or being edited in another window).  
   Recommended: the page shows the poll opened, not editing, with the reason the server gives (as a refused Edit does today).  
3. Where the title-row icon shows.  
   Recommended: on the card of every poll you created (wherever "Your poll" would show, and on every card of the Your Polls tab, where "Your poll" is not shown), on both faces, on the grid and maximized, just before Share;  
   in the phone's maximized view, where Share and Follow move to the row under the Tab Bar (TWEAK172), it goes with them, before Share.  
   Only for an account that may use Poll Administration; for anyone else neither the icon nor the link shows ("Your poll" stays plain text).  
4. The footer's "Your poll".  
   Recommended: the pencil before it, then "Your poll" underlined as a link (both one link, in the footer's colours), opening the same address as the icon in the same tab;  
   if a changed ballot is open, leaving asks first, as other ways of leaving do.  

2026-12-03 12:32  

**Answers** (the developer, 2026-12-03 12:41):  
recommended  

### ACCEPTED RECOMMENDATION

Implemented as recommended (1 to 4).  
- Poll Administration:  
  - `src/routes/pollsApi.ts`, `src/polls/store.ts` (`adminRowById`): `GET /api/admin/polls?pid=<pid>` adds that poll after the newest when they do not hold it, only one of a creator's own; `postman/openapi.json` documents the parameter.  
  - `src/public/adminList.js`: `/admin?PID=<pid>&edit=1` opens on Newest (a creator's one list), asks with `pid`, opens and reveals the poll's row and starts editing it as a click on its summary does (a refusal shows the server's reason on the card);  
    `history.replaceState` then drops `edit`, so a reload shows the poll without starting a second edit.  
- The card:  
  - `src/public/index.html`: the sprite's `#edit-poll-pencil`, the Polls You Created pencil cut out of a disc in the icon's colour (so it shows what is behind it, as in the menu);  
    the phone's maximized row has a copy of the link before Share (`src/public/tabs.js` keeps it in step and presses the card's own).  
  - `src/public/pollCard.js`: the pencil link before Share on both faces' title rows, shown on a poll whose card says the viewer created it (`ownPoll`, so on every tab, the Your Polls tab included) when the account may use Poll Administration (`Session.canCreatePolls()`, followed as the session arrives);  
    "Your poll" in the footer becomes a link after the same pencil, its words underlined;  
    with a changed ballot on the page, either link first asks as the card's other ways of leaving do.  
  - `src/public/pollCard-m3.css`, `src/public/phone-card-m3.css`: the pencil in the control green, 22px (28px on a phone), one step inside Share and Follow, the subtitle keeping its width clear;  
    the footer link in the footer's colours.  
- Tests (not run, Run Tests is empty): `tests/client-admin-creator.test.ts` (the `pid` parameter, and the page opening and editing the linked poll), `tests/client-card-foot.test.ts` (the pencil, the link, who sees them, the sprite and the places).  
- Artifacts: spec FR-061, contracts V87, tasks T206, README.  
- Not seen in a browser.  

2026-12-03 12:41  

## TWEAK180 The Eye As The Following Bullet  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

In the card footer  
when the "eye" icon is rendered before "You are following"  
remove the bullet that is before it.  
The icon will serve as the bullet.

### RECOMMENDATION

A bullet can come before "You are following" three ways, and each goes when its eye shows:  
- on the grid, every item of the right column draws its own bullet;  
- after another reason, the bullet between items;  
- on a maximized card, when it is the part's first item, the bullet before the part (`.is-foot-follower`).  
`src/public/pollCard.js` marks that item (`.has-icon-bullet`) and its part when it leads it (`.starts-with-icon-bullet`);  
`src/public/pollCard-m3.css` draws no bullet before either.  
Only the eye: Your poll's pencil (TWEAK179) keeps the bullet before it.  

2026-12-03 12:41  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/pollCard.js`: You are following's item `iconIsBullet`, so `setFootItems` marks it and its part.  
- `src/public/pollCard-m3.css`: `content:none` for the bullet before the marked item, and before its part on a maximized card.  
- Tests (not run, Run Tests is empty): `tests/client-card-foot.test.ts`.  
- Artifacts: spec FR-062, contracts V88, tasks T207.  
  The README does not describe the bullets one by one, so it is unchanged.  

2026-12-03 12:41  


## TWEAK181 Envelope Before You Have Been Invited  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Render this icon before "You have been invited"  
![alt text](image-89.png)  

### RECOMMENDATION

An envelope with Share's mark at its lower right, drawn as the picture shows, before "You have been invited", in the reason's colour and size, as the eye before "You are following" is.  
As with the eye (TWEAK180), the icon stands in for the bullet before it, on the grid and maximized.  

2026-12-03 13:02  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/index.html`: the sprite's `#foot-invited`, stroked in the text's colour.  
- `src/public/pollCard.js`: You have been invited `{ icon: 'foot-invited', iconIsBullet: true }`.  
- Tests (not run, Run Tests is empty): `tests/client-card-foot.test.ts`.  
- Artifacts: spec FR-063, contracts V89, tasks T208.  
- Not seen in a browser: say if the envelope should be drawn differently.  

2026-12-03 13:02  

## TWEAK182 Ballot And Share Bullets And A Visible Pencil  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-90.png) 

### RECOMMENDATION

- The ballot of the Vote tab (the Poll Tab Menu) in place of the bullet before "You voted";  
- the card's Share icon in place of the bullet before "You were sent the link to this poll";  
  both in the text's colour and size, as the eye (TWEAK180).  
- The pencil before "Your poll": its disc was drawn through an SVG mask that cut the pencil out, and that mask is the most likely reason nothing paints, leaving an empty space.  
  Draw it instead as one even-odd path, the pencil a hole in the disc, with no mask;  
  the title row's pencil and the phone's maximized row use the same drawing.  
  The bullet before "Your poll" stays.  

2026-12-03 13:02  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/index.html`: the sprite's `#foot-ballot` and `#foot-share` (the Vote tab's and the card's own drawings), and `#edit-poll-pencil` as one even-odd path, its mask `#edit-poll-cutout` removed.  
- `src/public/pollCard.js`: You voted and You were sent the link `iconIsBullet`, with their icons.  
- Tests (not run, Run Tests is empty): `tests/client-card-foot.test.ts` (the icons and their bullets, the sprite, the pencil's path; the TWEAK178 and TWEAK180 cases follow).  
- Artifacts: spec FR-064, contracts V89, tasks T209.  
- Not seen in a browser: the mask was not seen failing either, so please check the pencil in both schemes.  

2026-12-03 13:02  

## TWEAK183 Your Poll Link On The Your Polls Tab  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-91.png)  

### RECOMMENDATION

The cause: `src/public/pollCard.js` says no reason in the footer on the Your Polls tab, since every poll there is the viewer's;  
"Your poll" is one of those reasons, so on that tab it was never written, on the grid or maximized, and with it went the link (TWEAK179).  
Write "Your poll" on Your Polls too, after the count, as the link with the pencil when the account may use Poll Administration;  
the other reasons (voted, invited, following) stay unsaid there, as before.  

2026-12-03 13:12  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/pollCard.js`: Your poll joins the totals when the reasons hold `created` or the card is on Your Polls.  
- Tests (not run, Run Tests is empty): `tests/client-card-foot.test.ts`.  
- Artifacts: spec FR-065, contracts V90, tasks T210.  
- Not seen in a browser.  
  The picture also shows no pencil before Share in the title row;  
  that one does not depend on the tab (it needs only the server's `ownPoll` and an account that may use Poll Administration), and no cause was found in the code;  
  if it is still missing after a reload, say so in a new tweak.  

2026-12-03 13:12  

## TWEAK184 Footer Icons Missing From A Stale Page  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The icon is not appearing before:
- You voted
- You were sent the link
- You have been invited

![alt text](image-92.png)  

![alt text](image-93.png)  

### RECOMMENDATION

The cause: the server.  
The three icons are drawn from symbols added to `src/public/index.html` in TWEAK181 and TWEAK182, but `src/routes/assets.ts` keeps each page's HTML in memory from its first request until the server stops, and `npm run dev` restarts only when a TypeScript file changes;  
so the running server still sends the `index.html` from before those symbols, while `pollCard.js` and the sheets, served fresh, already drop the bullets.  
The eye shows because its symbol is older.  
The same stale page explains the empty space before "Your poll" in TWEAK182's picture.  
Keep each page with its file's modification time and read it again when the file changes, so an edited page is served without a restart;  
production, whose files do not change, keeps its pages as before.  
Until the change is running, one restart of the server shows the icons.  

2026-12-03 13:15  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/routes/assets.ts`: a kept page is read again when its file's modification time differs.  
- Tests (not run, Run Tests is empty): `tests/build-assets.test.ts`.  
- Artifacts: spec FR-066, contracts V91, tasks T211.  
- Restart the development server once (this change is TypeScript, so `npm run dev` does it by itself); then reload the page.  
- Not seen in a browser.  

2026-12-03 13:15  


## TWEAK185 Your Poll At The Right Of The First Column  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Right justify "Your poll" in the 1st column.  
![alt text](image-95.png)

### RECOMMENDATION

On the grid the footer's first column spans all the room the second leaves, so "at its right end" would put Your poll at the card's right edge;  
the picture's line marks the right edge of Add your own choice instead.  
So the column is made as wide as its widest line (Add your own choice, as a rule), and Your poll, with its pencil, sits at its right end, the count staying at its left;  
without the button the column is as wide as the count and Your poll, so they stay side by side.  
The bullet before Your poll goes with it, as its bullet.  
The maximized card's foot, one run of text, is unchanged.  

2026-12-03 13:32  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/pollCard-m3.css`: the grid's first column shrinks to its widest line, the count line is a flex row, and Your poll takes `margin-left:auto`.  
- Tests (not run, Run Tests is empty): `tests/client-card-foot.test.ts`.  
- Artifacts: spec FR-067, contracts V92, tasks T212.  
- Not seen in a browser.  

2026-12-03 13:32  

## TWEAK186 Two Footer Columns On The Maximized View  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-96.png)

### RECOMMENDATION

On every device, give the maximized card's footer the grid's two columns, replacing its one run of text (TWEAK87):  
- left, the count, with Your poll at the column's right end (TWEAK185) and not yet voted under it;  
- right, You voted (or the vote notice), You have been invited, You were sent the link and You are following, one a line, each after its icon (or a bullet where there is none).  
The column rules become the grid's and the maximized view's alike;  
the rules for the footer's buttons (Add your own choice, Show all) stay the grid's, since the maximized view places those elsewhere.  
The text keeps each view's own size.  

2026-12-03 13:35  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/pollCard-m3.css`: the one-run rules (`display:contents`, `display:inline` and the bullet between parts) removed;  
  the foot's grid, its columns, the descriptors one a line and TWEAK185's first column apply to both views.  
- Tests (not run, Run Tests is empty): `tests/client-card-foot.test.ts` (TWEAK87's and TWEAK180's CSS cases rewritten;  
  TWEAK109's case now expects TWEAK179's `setFootItems` line, which it had not followed).  
- Artifacts: spec FR-068, contracts V93, tasks T213, README.  
- Not seen in a browser.  

2026-12-03 13:35  

## TWEAK187 Just An Envelope Before You Have Been Invited  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The icon before "You have been invited"  
is hard to see. 
REmove the share part of it and make it just an envelope.   
![alt text](image-97.png) 

### RECOMMENDATION

Draw only the envelope, without Share's mark, and let it fill the icon's width (20 of 24), so it reads at the footer's size as the ballot and the eye do;  
same stroke and colour as they have.  

2026-12-03 13:37  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/index.html`: `#foot-invited` is one envelope and its flap.  
- Tests (not run, Run Tests is empty): `tests/client-card-foot.test.ts`.  
- Artifacts: spec FR-069, contracts V94, tasks T214.  
- Not seen in a browser; reload the page (TWEAK184 serves the edited page without a restart, once that change is running).  

2026-12-03 13:37  


## TWEAK188 Sent The Link Opens Share  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests   

![alt text](image-98.png)

### RECOMMENDATION

Make "You were sent the link to this poll" a link, underlined after its Share icon as "Your poll" is, that opens Share exactly as the header's Share button does (the same `SharePoll.share`);  
on the grid and maximized, on every device.  
It is a button styled as a link, since it opens Share and goes nowhere;  
it shows as plain words while the header has no Share (a poll not yet open to sharing, e.g. while being edited).  

2026-12-03 13:42  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/pollCard.js`: the linked reason carries `action: 'share'` while the poll can be shared;  
  `setFootItems` makes it a button, and a click on it shares the poll;  
  the leave dialog's guard now covers the real links only.  
- `src/public/pollCard-m3.css`: the button looks like the footer's link, with a focus ring.  
- Tests (not run, Run Tests is empty): `tests/client-card-foot.test.ts`.  
- Artifacts: spec FR-070, contracts V95, tasks T215.  
- Not seen in a browser.  

2026-12-03 13:42  

## TWEAK189 Underline Only Link  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Followup to the previous TWEAK.  
The line under all the text doesnot look good.  
Let's try just underlining the word "link" and capitalize it "Link"

### RECOMMENDATION

The reason reads "You were sent the Link to this poll", and while it opens Share (TWEAK188) only "Link" is underlined;  
the whole line still opens Share when pressed, so the target stays large.  
As plain words (a poll that cannot be shared now) it keeps the capital and nothing is underlined.  

2026-12-03 13:50  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/pollCard.js`: the new wording and `linkWord: 'Link'`;  
  `setFootItems` underlines only that word.  
- Tests (not run, Run Tests is empty): `tests/client-card-foot.test.ts` (new case; the wording in TWEAK178's, TWEAK181's and TWEAK188's cases).  
- Artifacts: spec FR-071, contracts V96, tasks T216, README.  
- Not seen in a browser.  

2026-12-03 13:50  

## TWEAK190 Pencil Level With Its Neighbours  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-99.png)  

### RECOMMENDATION

- The pen in the title row: Share and Follow are drawn 6px up and 6px right of their boxes (`margin:-6px -6px 0 0`), and the pencil was not, so it sat 6px lower and 6px further in;  
  give it the same margin, on every device, so its bottom is level with theirs and the three are evenly spaced.  
- The pen in the footer: it stands in for the bullet before "Your poll", as the icons before the reasons do (TWEAK180);  
  without the pencil (an account that may not use Poll Administration) the bullet stays.  

2026-12-03 14:15  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/pollCard-m3.css`: the pencil link joins the margin rule of Share, Follow and Maximize.  
- `src/public/pollCard.js`: Your poll's link item `iconIsBullet`.  
- Tests (not run, Run Tests is empty): `tests/client-card-foot.test.ts`.  
- Artifacts: spec FR-072, contracts V97, tasks T217.  
- Not seen in a browser.  

2026-12-03 14:15  

## TWEAK191 Site Wordmark In The Email Header  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

In the invitation email, can the "CrowdPoll" brand in the header be shown as the same one in the site's header?  

![alt text](image-100.png)

### RECOMMENDATION

Yes, as a picture.  
The site's header draws "CrowdPoll™.vote" as an SVG in its own colours (green "Crowd", red "Poll", black "™.vote");  
Gmail and Outlook show no SVG and no web font, so in an email it has to be a PNG, made the way `email-logo.png` is (`devScripts/favicon-ico.ts`, headless Edge, 3x for sharp screens), with the alt text "CrowdPoll.vote" for readers who block images.  
Its colours cannot sit on the email's green band: the green "Crowd" and the black "™.vote" would vanish.  
Options:  
- A (recommended). A light band, the site header's colours, with the logo and the wordmark exactly as the site shows them, one picture (`email-brand.png`);  
  the green stays for the action button.  
- B. Keep the green band, with the logo and the wordmark in the site's lettering but all in white (one colour, so not quite the same).  
- C. Keep it as it is: the logo with "CrowdPoll" in plain bold text.  
A or B: `src/email/templates.ts`, `devScripts/favicon-ico.ts` (renders the new picture, which I would run once to make it), and the email tests (`tests/email-layout.test.ts`, `tests/mailer.test.ts`).  
Every email the site sends (sign-in link, invitations, notices) shares this header, so all of them change.  

2026-12-03 14:16  

**Answers** (the developer, 2026-12-03 14:27):  
A  

### ACCEPTED RECOMMENDATION

Implemented as option A.  
- `src/email/templates.ts`: the header is white with a 3px band of the site's green under it, and shows only `email-brand.png` (234 × 40, alt "CrowdPoll.vote");  
  every email shares it (sign-in, account, invitations, notices).  
- `devScripts/favicon-ico.ts`: also renders `src/public/email-brand.png` from the header's own logo and wordmark markup in `src/public/app.js`, laid out as the header lays them out, 3x on a transparent background;  
  run once: the picture is 702 × 120 px, 20.6 kB, and shows the logo and CrowdPoll™.vote in the site's green, red and black.  
  The run also rewrote `favicon.ico`, `email-logo.png` and `og-image.png`; they were put back as they were.  
- `email-logo.png` stays (served, no longer shown by any email).  
- Tests (not run, Run Tests is empty): `tests/email-layout.test.ts`, `tests/mailer.test.ts`, `tests/pages.test.ts`, `tests/favicon-ico.test.ts`;  
  the saved messages (`tests/fixtures/email-messages-before-heading-line-2.json`) now carry the new header, nothing else changed in them.  
- Artifacts: spec FR-073, contracts V98, tasks T218, README (`ENV_EMAIL_ASSET_ORIGIN`), ARCHITECTURE.md.  
- Development mail loads the picture from `ENV_EMAIL_ASSET_ORIGIN` (`https://crowdpoll.vote`), so it shows only once `npm run deploy` serves `email-brand.png`;  
  until then a sent email shows the alt text.  

2026-12-03 14:27  
## TWEAK192 Email Brand Picture Not Loading  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

What information would you like to diagnose this:  
![alt text](image-101.png)

### RECOMMENDATION

Nothing more is needed: the cause is found.  
The email loads its header picture from `ENV_EMAIL_ASSET_ORIGIN`, which the development settings (`.vscode/launch.json`, `devScripts/launch-dev.ps1`) set to `https://crowdpoll.vote`, since mail apps cannot reach `localhost`.  
`https://crowdpoll.vote/email-brand.png` answers 404 (checked at 2026-12-03 15:03), because the picture made in TWEAK191 is not deployed yet;  
`https://crowdpoll.vote/email-logo.png`, the old one, answers 200.  
So the mail app shows the alt text "CrowdPoll.vote" in a broken-image frame, as TWEAK191 said it would until the deploy.  
Either:  
- `npm run deploy` (with `src/public/email-brand.png` committed), after which every email, development mail included, shows it;  
- or, to see it before deploying, set `ENV_EMAIL_ASSET_ORIGIN` to the tunnel's address (`https://<name>.trycloudflare.com`) or leave it unset (the link's origin, the tunnel here), and restart: the development server serves `email-brand.png` itself.  
  Then set it back.  
The layout around it (white header, green band under it) shows as intended.  

2026-12-03 15:03  

### ACCEPTED RECOMMENDATION

Answered as above; nothing changed in the code, the tests or the artifacts.  

2026-12-03 15:03  



## TWEAK193 Email Content Full Width On A Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


Here is a screenshot of the invitation email from a phone:  
![alt text](image-102.png)  

I want to maximize the content of the email on a phone:  
![alt text](image-103.png) 

### RECOMMENDATION

On a phone (600px or narrower), every email (they share one layout):  
- no grey page margin around the card, so its white reaches the mail app's own edges, with square corners;  
- 16px instead of 24px at the sides of the header, the body and the footer, so the text runs wider, as the picture's arrows ask.  
A `<style>` media query does it (Gmail, Apple Mail and Outlook's apps honour it);  
a mail app that drops `<style>` keeps today's layout.  
The mail app's own margin, outside the email, stays.  

2026-12-03 15:24  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/email/templates.ts`: the media query in the head, and the classes `cp-page`, `cp-card`, `cp-pad` on the page cell, the card and its three cells.  
- Tests (not run, Run Tests is empty): `tests/email-layout.test.ts`;  
  the saved messages (`tests/fixtures/email-messages-before-heading-line-2.json`) carry the new head and classes, nothing else.  
- Artifacts: spec FR-074, contracts V99, tasks T219, ARCHITECTURE.md.  
- Not seen on a phone.  

2026-12-03 15:24  

## TWEAK194 Where The Phone Ballot Row Height Is Set  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

On phone devices,  
this poll with 6 choices, fits all the bars on the Card Grid.  
![alt text](image-104.png)

And the voting face fits on the Card Grid as well.  
However, we have decided that the bar height on the voting face is too big so the card grows too much.  
![alt text](image-107.png)  

Remind me, where can I set the bar height for phone devices for card on the Card Grid.  
We want to leave the height and font size on the Maximized view unchanged. 

### RECOMMENDATION

On a phone the voting face's rows are not sized by a token: 
one constant in `src/public/pollCard.js` sets them, 
`PHONE_VOTE_ROW_HEIGHT = 48` (px), 

used by `phoneVoteLayout()`, which `votingLayoutFor()` picks whenever `isPhoneLayout()` (640px or narrower);  

the 48px include the 4px transparent tap borders above and below each row (TWEAK171), so the drawn row is 40px.  

Its label size is 
`phone-card-m3.css`, 
`.card-face .vote-row.is-phone > .vote-label{ font-size:calc(var(--md-sys-typescale-label-large-size) * 1.25); }`.  

Neither tells the grid from the maximized view: both serve the two, so changing either one changes the maximized view too.  
(The results face's bars, by contrast, take the bar tokens `--crowdpoll-bar-height` and `--crowdpoll-bar-spacing` in `m3-tokens.css`, on every device and view.)  
To lower the grid's rows only, a new tweak would:  
- add a grid height beside it, e.g. `PHONE_GRID_VOTE_ROW_HEIGHT`, and have `phoneVoteLayout()` take it when the card is not maximized (`isMaximized`), keeping 48 for the maximized view;  
- if the label should shrink with it, scope a smaller size to `.card-flip:not(.maximized-card-flip)` in `phone-card-m3.css`, leaving the present rule for the maximized view.  


Say the height (and label size) you want and I will make it so.  

2026-12-03 16:00  

### ACCEPTED RECOMMENDATION

Answered as above; nothing changed in the code, the tests or the artifacts.  

2026-12-03 16:00  


## TWEAK195 No Side Padding In The Email On A Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For the invitation em ail:  
![alt text](image-106.png) 

### RECOMMENDATION

On a phone, set the side padding of the email's header, body and footer to 0 (TWEAK193 made it 16px), so the text starts at the mail app's own margin;  
every email shares it.  
The message box and the button keep their own inner padding, and the desktop layout is unchanged.  

2026-12-03 15:43  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/email/templates.ts`: the phone media query's `.cp-pad` side padding is 0.  
- Tests (not run, Run Tests is empty): `tests/email-layout.test.ts`; the saved messages follow.  
- Artifacts: spec FR-075, contracts V100, tasks T220, ARCHITECTURE.md.  
- Not seen on a phone.  

2026-12-03 15:43  


## TWEAK196 Phone Grid Ballot Row Height Setting  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A followup to TWEAK194:  
```
- add a grid height beside it, e.g. `PHONE_GRID_VOTE_ROW_HEIGHT`, and have `phoneVoteLayout()` take it when the card is not maximized (`isMaximized`), keeping 48 for the maximized view;  
- if the label should shrink with it, scope a smaller size to `.card-flip:not(.maximized-card-flip)` in `phone-card-m3.css`, leaving the present rule for the maximized view.  
```
Then I will manually make changes to get it just the way I want on a phone.  

### RECOMMENDATION

Add the two settings, each starting at today's value so nothing changes until you set it:  
- `src/public/pollCard.js`: `PHONE_GRID_VOTE_ROW_HEIGHT = 48` beside `PHONE_VOTE_ROW_HEIGHT = 48`;  
  `phoneVoteLayout()` takes the grid one when the card is not maximized.  
  Both count the 4px tap borders above and below a row, so the drawn row is 8px less.  
- `src/public/phone-card-m3.css`: a grid-only label rule, `.card-flip:not(.maximized-card-flip) .card-face .vote-row.is-phone > .vote-label{ font-size:calc(var(--md-sys-typescale-label-large-size) * 1.25); }`, after the shared one, which stays the maximized view's;  
  change its `1.25`.  

2026-12-03 16:06  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/pollCard.js`, `src/public/phone-card-m3.css` as above; the grid looks as before until the values change.  
- Tests (not run, Run Tests is empty): `tests/phone-sheets.test.ts` (the settings exist and are wired, whatever values you give them).  
- Artifacts: spec FR-076, contracts V101, tasks T221.  

2026-12-03 16:06  


## TWEAK197 Manage Your Polls Menu Item  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

On all devices:  
Change the menu item:  
"Poll Administration"  
To:
"Manage Your Polls"

### RECOMMENDATION

The profile menu's item (`src/public/app.js`, the one menu every page and device shares) reads "Manage Your Polls";  
its place, checklist icon and link to `/admin` stay.  
The page it opens keeps its name, Poll Administration, as do the comments, the Privacy Policy's `admin:tab` row ("the tab you were on in Poll Administration") and the README's other mentions of the page.  

2026-12-03 16:10  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/app.js`: the item's words.  
- Tests (not run, Run Tests is empty): `tests/client-create-poll-item.test.ts`, `tests/client-home.test.ts`, `tests/client-site-settings.test.ts`, `tests/pages.test.ts` (the menu's labels).  
- Artifacts: spec FR-077, contracts V102, tasks T222, README.  
- Not seen in a browser.  

2026-12-03 16:10  


## TWEAK198 Phone Voting Rows Tapped Where Drawn  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

On the phone device  
for the Voting face on the grid and maximized:  
Can the tap borders be made the same as on the Front face of the card?  

This image shows the the overall tap size on the front:  
![alt text](image-108.png)

And this image show the overall tap size on the Voting face:  
![alt text](image-109.png)  

### RECOMMENDATION

On the front a results bar is tapped exactly where it is drawn (28px), and the bars stand 4px apart (`--crowdpoll-bar-spacing`), a gap that answers no tap;  
a voting row instead adds 4px transparent tap borders above and below its drawn box (TWEAK171), with no gap between rows.  
Do as the front does, on the grid and maximized:  
- drop the transparent borders, so the row is tapped where it is drawn, with its 8px corners;  
- set the rows apart by the bar spacing, as the bars are.  
`PHONE_GRID_VOTE_ROW_HEIGHT` (28) and `PHONE_VOTE_ROW_HEIGHT` (40), as you set them, become the drawn and tapped height;  
so a grid row is now drawn as tall as a front bar (28px, 8px more than before), and a maximized one 40px (was 32);  
lower them if the face grows more than you want.  

2026-12-03 16:35  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/phone-card-m3.css`: the row keeps only its 8px corners.  
- `src/public/pollCard.js`: `phoneVoteLayout` takes the bar spacing as its row gap.  
- Tests (not run, Run Tests is empty): `tests/phone-sheets.test.ts` (TWEAK171's and TWEAK196's cases follow).  
- Artifacts: spec FR-079, contracts V104, tasks T224.  
- Not seen on a phone.  

2026-12-03 16:35  

## TWEAK199 Manage Your Polls In The Privacy Policy  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

On the Privacy Policy page: 
Change:  
remembers the tab you were on in Poll Administration  
To: 
remembers the tab you were on in the "Manage Your Polls" section

### RECOMMENDATION

The Privacy Policy's Cookie Use row for `admin:tab` (session storage) says it "remembers the tab you were on in the "Manage Your Polls" section", matching the menu item (TWEAK197);  
its key, kind and lifetime stay.  
The policy's "last updated" date (`PRIVACY_UPDATED`) stays too: the wording names the same storage for the same purpose, so nothing the policy promises changes.  

2026-12-03 16:29  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/privacy.html`: the row's purpose cell.  
- Tests (not run, Run Tests is empty): `tests/cookie-use-list.test.ts`.  
- Artifacts: spec FR-078, contracts V103, tasks T223.  

2026-12-03 16:29  



## TWEAK200 Manage Your Polls For Regular Users  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I am beginning to create a different "Manage Your Polls" interface for Admin users and regular users.  
The current interface is for Admin Users.  

Please create a copy of the current "Manage Your Polls" interface for regular users.  
Initially, it will be identical except the "non-edit" card for a poll  
will not have the "Created By" line,  
and it will not have the "Banned Voter Count" line.

### CLARIFICATIONS

Today one page, `/admin` (`src/public/admin.html`, `adminList.js`, `adminCard.js`, `admin.css`, `admin-card-m3.css`, `admin-search-m3.css`, about 6,800 lines), serves both:  
an administrator gets the views (Newest, Awaiting Approval, Rejected, Search);  
a poll creator who is not an administrator gets one list of their own polls and no views or search (`becomeCreatorView()` in `adminList.js`), the server refusing them the rest anyway.  
The non-edit card's "Created By" line is in `adminCard.js` (`createdByText`, with "Not your poll" on another's poll), and "Banned Voter Count" in its counts panel.  

1. How should the copy be made?  
   - A (recommended). A real copy for regular users: a new page (`src/public/manage.html`) with its own `manageList.js`, `manageCard.js` and copies of the three sheets, starting identical except for the two lines;  
     the admin files stay as they are, and from then on the two are changed separately (a fix to both is made twice).  
   - B. One shared code with a regular-user switch: the same files, `adminCard.js` leaving out the two lines when the viewer is not an administrator;  
     nothing duplicated, but the two interfaces can only differ where a switch is added.  
2. Which address does the regular users' page have?  
   - A (recommended). `/manage`, which "Manage Your Polls" and Create Poll open for a regular user; an administrator's stay `/admin`, and a regular user who opens `/admin` is sent to `/manage` (the card links of TWEAK179, `/admin?PID=…&edit=1`, follow).  
   - B. `/admin` for both, the page choosing its interface by the account.  
3. Who is a regular user?  
   - A (recommended). An account that may create polls (Create Poll and View Polls) and is not an administrator, the one `becomeCreatorView()` serves today.  
4. The tests of the creator's page (`tests/client-admin-creator.test.ts`) and the copy's own:  
   - A (recommended). Point the creator tests at the regular users' page, and add tests for the two missing lines;  
     the administrator's tests stay on `/admin`.  

2026-12-03 16:40  

**Answers** (the developer, 2026-12-03 16:49): 1 A, 2 A, 3 A, 4 A.  

### ACCEPTED RECOMMENDATION

Implemented as answered: a copy at `/manage` for regular users, `/admin` kept for administrators.  
- New files, copied from the admin page's and changed apart from them: `src/public/manage.html`, `manageList.js`, `manageCard.js`, `manage.css`, `manage-card-m3.css`, `manage-search-m3.css`, `phone-manage-m3.css`.  
- `manageCard.js`: the non-edit card has no Created By line and no Banned Voter Count line.  
- `src/routes/pages.ts`: `GET /manage` serves a regular user;  
  each page sends the other kind of user to their own, the query kept, so a card's Edit link (`/admin?PID=…&edit=1`) still opens the poll.  
- `src/public/app.js`: Create Poll (header and menu) and Manage Your Polls open `/manage` for a regular user, `/admin` for an administrator.  
- `src/routes/seo.ts`: `robots.txt` disallows `/manage`.  
- Left as they are: the card Edit links and the Your Polls tab's empty-tab link still name `/admin` and reach `/manage` through the redirect;  
  `adminList.js` still has its creator view, unused now that a creator is redirected.  
- Tests (not run, Run Tests is empty): `tests/client-admin-creator.test.ts` (the creator cases on `/manage`, the two lines, the redirects), `tests/pages.test.ts`, `tests/m3-assets.test.ts`, `tests/client-home.test.ts`, `tests/client-create-poll-item.test.ts`, `tests/seo.test.ts`.  
- Artifacts: spec FR-080, contracts V105, tasks T225, README.  
- Not seen in a browser.  

2026-12-03 16:49  

## TWEAK201 Discard Dialog When A Link Leaves The Page  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

On all devices,  
when a vote is made but not cast,  
and the "Manage Your Polls" menu item is selected,  
a "Leave site?" prompt appears.  
I'm not sure if this is a part of the app, or something else.  

If a vote has not been cast,   
please use the "Discord vote" dialog with all its variations,  
just as in the cast of flipping the card back to the front. 

![alt text](image-110.png)

### RECOMMENDATION

The "Leave site?" prompt is the browser's own: the app turns it on (`beforeunload` in `pollCard.js`) while a ballot holds an uncast change, and the browser writes and styles it.  
The discard dialog was asked only by the card's own ways of leaving (Back, the Poll Results tab, Minimize, the card's Edit and footer links);  
a link elsewhere on the page (the menu's Manage Your Polls, Create Poll, FAQ, the header) went straight to the browser's prompt.  
Ask with the discard dialog, in all its wordings, for every link that leaves the page and for Logout;  
Discard restores the recorded vote and goes on, Cast casts and goes on, Escape stays.  
The browser's prompt stays only for what the page cannot catch: closing the tab, a reload, an address typed in.  

2026-12-03 16:53  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/pollCard.js`: `window.PollCardLeave.confirm()` and a document click listener for links to another page.  
- `src/public/app.js`: Logout asks first.  
- Tests (not run, Run Tests is empty): `tests/client-discard-choices.test.ts`.  
- Artifacts: spec FR-081, contracts V106, tasks T226, README.  
- Not seen in a browser.  

2026-12-03 16:53  

## TWEAK202 Following This Poll Wording  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Change:  
bookmarked: { text: 'You are following', icon: 'watching-eye-on', iconIsBullet: true }
To:
bookmarked: { text: 'Following this poll', icon: 'watching-eye-on', iconIsBullet: true }

### RECOMMENDATION

Change the followed poll's footer reason in `pollCard.js` to "Following this poll", as written, and every test and README line that quotes the old words.  

2026-12-03 17:03  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/pollCard.js`: the `bookmarked` reason, and the comments naming it (also in `pollCard-m3.css`).  
- Tests (not run, Run Tests is empty): `tests/client-card-foot.test.ts`, `tests/client-home-tab.test.ts`, `tests/client-home.test.ts`.  
- Artifacts: spec FR-082, contracts V106a, tasks T227, README.  

2026-12-03 17:03  


## TWEAK203 Poll Action Wording And Next Step To Publish  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Both "Poll Administration" and "Manage Your Polls":  

Change Menu item and tool tip:  
"Duplicate poll"  
To:  
"Duplicate This Poll"
(with caps)  

Change tooltip:  
"Copy link to poll"  
To:  
"Copy Link To This Poll:"  

Change Menu item and tool tip:  
"Delete poll"  
To:  
"Delete This Poll"  
(with caps)  

On the non-edit Poll Card,  
if the "Poll State Is: "Initialized"  

Render a message under the "Poll State Is:" line  
that describes what the next step is to publish the poll.  
The nedxt step will be the first numbers tab that needs a value entered,  
and the field that needs a value entered. 
Or, if all required fields are filled,  
the final step is to click "Publish".  
So, render the Publish button with the same size, colors and font as the "Publish" button that appear under the numbered tabs in Edit mode.

### CLARIFICATIONS

Both pages (`adminCard.js` and its copy `manageCard.js`) get every change.  
Today the menu items read "Duplicate Poll", "Copy Poll Link" and "Delete Poll", and their tooltips (also the icon buttons' on a wide card) "Duplicate poll: <title>", "Copy link to poll: <title>", "Delete poll: <title>".  
The wizard's Publish is blocked until all six steps were visited, the Title is set, there are enough choices with no duplicate, and the dates are valid (Start before End, End in the future);  
which steps were visited is kept only while the page is open, so a saved draft reopened later counts only Step 1 as visited.  

1. The tooltips keep the poll's title after the colon?  
   - A (recommended). Yes: "Duplicate This Poll: <title>", "Copy Link To This Poll: <title>", "Delete This Poll: <title>";  
     the menu items read "Duplicate This Poll" and "Delete This Poll", and "Copy Poll Link" stays.  
   - B. No title: the tooltips are just "Duplicate This Poll", "Copy Link To This Poll:" (as written, colon kept) and "Delete This Poll".  
2. What decides the next step on an Initialized poll's card?  
   - A (recommended). Only the values that are missing or invalid, in step order: Step 2 Title & Tags (the Title), Step 3 Choices (at least the minimum, no repeated choice), Step 6 When to vote (Start before End, End in the future);  
     "visit all six steps" does not count on the card, since a saved draft forgets its visits;  
     when nothing is missing the message says the last step is to Publish.  
   - B. The wizard's rule exactly, visits included: a reopened draft would always say to visit Step 2 next.  
3. What does the card's Publish button do?  
   - A (recommended). Publishes at once, with the saved answers, as the wizard's Publish does (the edit session opened and closed for it), and the card shows the result;  
     it looks like the wizard's Publish (`btn-header-primary`).  
   - B. Opens editing at Step 6, where the wizard's own Publish is pressed.  
4. How is the message worded?  
   - A (recommended). "Next step to publish: Step 2, Title & Tags: give your poll a title." (likewise "add at least 2 choices", "remove the repeated choice", "set a Start before the End", "set an End in the future"), the step's name opening editing at that step;  
     when nothing is missing: "Last step: Publish your poll." followed by the Publish button.  

2026-12-03 17:52  

**Answers** (the developer, 2026-12-03 18:00): 1 A, 2 A, 3 A, 4 A.  

### ACCEPTED RECOMMENDATION

Implemented as answered, on both pages.  
- `src/public/adminCard.js`, `src/public/manageCard.js`:  
  - the menu items "Duplicate This Poll" and "Delete This Poll" ("Copy Poll Link" stays);  
    the tooltips of the menu and the icons "Duplicate This Poll: <title>", "Copy Link To This Poll: <title>", "Delete This Poll: <title>";  
  - an Initialized poll's card shows, under Poll State Is, "Next step to publish: Step n, <name>: <what is missing>." (the step's name opens editing there), or "Last step: Publish your poll." with the wizard's Publish button;  
  - that Publish opens the edit session, publishes the saved answers and shows the result; a refusal shows its reason in the wizard, as there.  
- `admin.css`, `manage.css`: the line under the state; `admin-card-m3.css`, `manage-card-m3.css`: its type and the link color.  
- Tests (not run, Run Tests is empty): `tests/client-admin-wizard.test.ts` (the wording, Publish, the step link, the default title, a published poll), `tests/poll-card-assets.test.ts`.  
- Artifacts: spec FR-083, contracts V107, tasks T228, README.  
- Not seen in a browser.  

2026-12-03 18:00  

## TWEAK204 New Poll Starts With No Title  
[X] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Curently, when a new poll is created,  
it is given a title, using the template:   
"newPoll <data-timestamp>"  

If this were just left blank,  
and the field has default text (same as the "Edit Profile" New User Name has "enter new user name"),  
"enter your new poll title"  

### RECOMMENDATION

A new poll is created by the server with the title "New Poll <date and time>" (`createDefaultPoll`), and the wizard treats that title as not given.  
Create it with an empty title instead, and give the wizard's Title field the hint "enter your new poll title", as Edit Profile's New User Name has its hint.  
An empty title is already handled where a title shows: the list row reads "(untitled)" and the summary leaves the title out;  
the card's next step (TWEAK203) and the wizard's Publish already ask for a title.  
The server now also keeps a poll with no title unpublished (its edits still save), with "Give your poll a title to publish.";  
older drafts that still carry a "New Poll …" title are treated the same.  

2026-12-03 18:18  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/polls/service.ts`: `createDefaultPoll` gives `title: ""`; `isAllDefaults` counts an empty title as the default.  
- `src/routes/pollsApi.ts`: publishing an untitled draft saves it and keeps it Initialized.  
- `src/public/adminCard.js`, `src/public/manageCard.js`: the Title field's hint.  
- Tests (not run, Run Tests is empty): `tests/polls-service.test.ts`, `tests/polls-admin-wizard.test.ts`, `tests/client-admin-wizard.test.ts`.  
- Artifacts: spec FR-084, contracts V108, tasks T229, README.  
- Not seen in a browser.  

2026-12-03 18:18  

## TWEAK205 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  


## TWEAK206 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK207 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK208 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK209 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK210 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  
