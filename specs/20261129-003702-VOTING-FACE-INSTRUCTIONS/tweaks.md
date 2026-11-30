# Overview: `specs/20261129-003702-VOTING-FACE-INSTRUCTIONS`

## Document History

| Record | Value |
|---|---|
| Feature directory | `specs/20261129-003702-VOTING-FACE-INSTRUCTIONS` |
| Tweak file created | 2026-11-29 18:48 |
| Last updated | 2026-11-30 13:52 |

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


## TWEAK36 <short title here>  
[ ] Resolved  
[ ] Run Tests  

Reduce the letter-spacing for 
poll-notes-more
and
voting-intruction-more
to .75 of what it is now.
