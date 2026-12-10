# Overview: `specs/20261206-110940-LOGIN-VERIFICATION-CODE`

## Document History

| Record | Value |
|---|---|
| Feature directory | `specs/20261206-110940-LOGIN-VERIFICATION-CODE` |
| Tweak file created | 2026-12-08 08:56 |
| Last updated | 2026-12-10 16:37 |

Legend: `[ ]` open · `[X]` Resolved · `[-]` Resolved (manually)  
(or accepted as-is) by the developer.
Tick `Ready for Implementation` when a tweak is written and may be implemented; leave it empty (the default) while you are still writing it.
Tick `Run Tests` to have this tweak's automated tests written and run; leave it empty (the default) to postpone the run.

"Next" always returns the first `[ ]` item below whose `Ready for Implementation` box is ticked.
"New" adds an empty tweak, numbered after the highest TWEAK in this file, at the end; "New 3" adds three (at most 5).

The developer is expected to create the individual tweak requirements in this file, and then run the `/speckit-tweak` command to have the AI implement them, one at a time.  
Each tweak requirement initially carries an empty checkbox; tick it when the item is resolved or consciously accepted.  


# Tweaks

## TWEAK01 Email Field Green After Code Sent  
[ ] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

In the new Log in dialog,  
after an email address is entered,  
The "Email address" field label,  
and the line under the field   
is rendered in red.  
This gives the appearance of an error.  

The new requirement is to render the field label and the line under the field  
in:  
--crowdpoll-green-100-percent  
  
  and render the message in the next larger font-size:  
  "Check your inbox for your code."  

![alt text](image-11.png)  

### RECOMMENDATION

Cause: the code entry keeps an empty `<p class="card-shell-status error code-entry-error">` in the card, so the card's field-error rule (`card-shell-m3.css` section 11, `.card-shell-face:has(.card-shell-status.error)`) paints the Email address label and line in `--md-sys-color-error` as soon as the code is sent.  

- `src/public/card-shell-m3.css`, after the `#login-form .login-send.has-code` rules, add three rules scoped by `#login-form:has(.login-send.has-code)`, which outrank section 11:
  - the label: `#login-form:has(.login-send.has-code) > label:not(.checkbox){ color:var(--crowdpoll-green-100-percent); }`  
  - the line, focused or not: `#login-form:has(.login-send.has-code) input[type="email"], …:focus{ box-shadow:inset 0 -2px 0 var(--crowdpoll-green-100-percent); }`  
  - the "Check your inbox for your code." status one size up, Body Small → Body Medium (size and line height), outranking the phone sheet's Body Small: `#login-form .login-send.has-code .card-shell-status:not(.error){ … }`; an error on that line keeps Body Small.  
- `tests/client-login-card.test.ts`: a TWEAK01 test asserting the three rules in `card-shell-m3.css`.  
  Tests postponed (Run Tests not ticked): written, not run.  
- `--crowdpoll-green-100-percent` is already the label's colour (`--crowdpoll-color-control`) in both schemes, so no new contrast pair.  
- Artifacts: `contracts/ui.md` C8 (the label and line in green, the status in Body Medium); `tasks.md` T039.  

2026-12-08 09:03  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  

- `src/public/card-shell-m3.css`: after the `#login-form .login-send.has-code` rules, three TWEAK01 rules:
  - `#login-form:has(.login-send.has-code) > label:not(.checkbox)` in `--crowdpoll-green-100-percent`;  
  - the Email address input's line, focused or not, `inset 0 -2px 0 var(--crowdpoll-green-100-percent)`;  
  - `#login-form .login-send.has-code .card-shell-status:not(.error)` in Body Medium (size and line height), over the Body Small of section 7 and the phone sheet.  
- `tests/client-login-card.test.ts`: a TWEAK01 test asserting the three rules.  
  Tests postponed (Run Tests not ticked): written, not run, so the tweak is unverified by a run.  
- Artifacts: `contracts/ui.md` (C8), `tasks.md` (T039 added).  

2026-12-08 09:04  

## TWEAK02 Code Sent Message In Body Large  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests

For all devices  

A followup to the previous TWEAK:  

Render the message:  
  "Check your inbox for your code."   
in font-size:    
--md-sys-typescale-body-large-size

### RECOMMENDATION

- `src/public/card-shell-m3.css`: in the TWEAK01 rule `#login-form .login-send.has-code .card-shell-status:not(.error)`, Body Medium → Body Large: `font-size:var(--md-sys-typescale-body-large-size)` and, so the line is not cramped, `line-height:var(--md-sys-typescale-body-large-line-height)`.  
  The rule already outranks the phone sheet's Body Small, so it holds on every device.  
- `tests/client-login-card.test.ts`: the TWEAK01 test expects the Body Large size and line height.  
  Tests postponed (Run Tests not ticked): updated, not run.  
- Artifacts: `contracts/ui.md` C8 (Body Large); `tasks.md` T040.  

2026-12-08 09:07  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  

- `src/public/card-shell-m3.css`: the TWEAK01 status rule now sets Body Large (16px / 24px) in place of Body Medium;
  it outranks the phone sheet's Body Small, so it holds on every device.  
- `tests/client-login-card.test.ts`: the TWEAK01 test expects the Body Large size and line height.  
  Tests postponed (Run Tests not ticked): updated, not run, so the tweak is unverified by a run.  
- Artifacts: `contracts/ui.md` (C8), `tasks.md` (T040 added).  

2026-12-08 09:08  

## TWEAK03 Wizard Steps Never Greyed Out  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For all devices  
all user types  

Regrading the numbered tab items,  
on the Poll Card edit mode  

New requirements:  
None of the numbered items will be greyed out.  
The user can now click on any item in any order.  

![alt text](image-12.png)
  



### RECOMMENDATION

Every numbered circle already opens its step in any order (TWEAK331 of `specs/20261129-003702-VOTING-FACE-INSTRUCTIONS`: each circle but the current one calls `goToStep`, and none is disabled);  
what reads as "greyed out" is the styling of a step not yet visited, its number and short name at 38% of on-surface.  

- `src/public/admin-card-m3.css` and `src/public/manage-card-m3.css`, section 4 (Named Circles):
  - `.poll-admin-card .is-unvisited .wizard-step-circle` and `.is-unvisited .wizard-step-label` in `var(--md-sys-color-on-surface)`, full strength, as a visited step's name;  
  - the ring stays outline-variant, so not-yet-visited is still told from visited (filled check) and current (thick ring);  
  - the section's comment drops "its number and name at 38%".  
- No change to `adminCard.js` / `manageCard.js`: clicking is already allowed.  
- `tests/client-admin-wizard.test.ts`: a TWEAK03 test that both sheets draw the unvisited number and name in on-surface with no 38% mix, and that every circle but the current one is an enabled button that opens its step.  
  Tests postponed (Run Tests not ticked): written, not run.  
- On-surface on the card is an existing pair, so no new contrast pair.  
- Artifacts: `tasks.md` T041.  
  The circles' look is specified in `specs/024-MATERIAL3-MERGE/spec.md` ("not yet visited"), another feature, left unedited.  

2026-12-08 09:12  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  

- `src/public/admin-card-m3.css` and `src/public/manage-card-m3.css`, section 4 (Named Circles): `.is-unvisited .wizard-step-circle` and `.is-unvisited .wizard-step-label` now `color:var(--md-sys-color-on-surface)` (was 38% of on-surface);  
  the ring stays outline-variant;  
  the section comment updated.  
- No script change: every circle but the current one already opens its step in any order (TWEAK331).  
- `tests/client-admin-wizard.test.ts`: two TWEAK03 tests, the unvisited colour in both sheets (no 38%), and circles 5 then 2 opening their steps from Step 1.  
  Tests postponed (Run Tests not ticked): written, not run, so the tweak is unverified by a run;  
  `npx tsc --noEmit` clean.  
- Artifacts: `tasks.md` (T041 added).  
  `specs/024-MATERIAL3-MERGE/spec.md` still says not-yet-visited steps are drawn at 38%; it belongs to another feature and was left unedited.  

2026-12-08 09:13  

## TWEAK04 Archive Dialog Says Hide  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All devices  
all user types  

Change the "Archive this poll?"  
to: 

"Hide this poll?"  
"This poll will be hidden from Crowdpoll users".  

Button: "Archive this poll"  

![alt text](image-13.png)

### RECOMMENDATION

The dialog is `askToArchivePoll` in `src/public/adminList.js` (the `/admin` page; `/manage` already says "Hide this poll?").  

- `src/public/adminList.js`:
  - headline "Archive this poll?" → "Hide this poll?";  
  - text "This poll will be archived. This cannot be undone." → "This poll will be hidden from CrowdPoll users." (the brand as spelled everywhere else, "CrowdPoll");  
  - the button keeps "Archive this poll", as the tweak lists it.  
- `tests/client-admin-creator.test.ts`: the `/admin` branch expects "Hide this poll?" and the new text;  
  `tests/polls-editing-eligibility.test.ts`: the TWEAK209 check expects `headline: "Hide this poll?"`.  
  Tests postponed (Run Tests not ticked): updated, not run.  
- Artifacts: `tasks.md` T042.  

2026-12-08 09:19  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  

- `src/public/adminList.js` (`askToArchivePoll`): headline "Hide this poll?", text "This poll will be hidden from CrowdPoll users.", button still "Archive this poll".  
- `tests/client-admin-creator.test.ts`: both pages expect "Hide this poll?", and each page its own text;  
  `tests/polls-editing-eligibility.test.ts`: the TWEAK209 check expects `headline: "Hide this poll?"`.  
  Tests postponed (Run Tests not ticked): updated, not run, so the tweak is unverified by a run.  
- Artifacts: `tasks.md` (T042 added).  

2026-12-08 09:20  

## TWEAK05 Other Archive Wording In The UI  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Question:  
are there any other places in the UI that refer to "Archive"?  

### RECOMMENDATION

Yes: after TWEAK04, these still say "Archive" to a person using the site (the `ARCHIVED` state itself is already shown as "Hidden" on cards and in the search state filter):  

- `/admin` only (`src/public/adminCard.js`, `adminList.js`):
  - the card menu item "Archive Poll" (`adminCard.js:2818`), and its screen-reader label "Archive poll: title";  
  - the dialog button "Archive this poll" (`adminList.js:190`), kept by TWEAK04.  
- Messages from the server that a poll owner can see on a card (`src/polls/service.ts`):
  - "This poll is archived and cannot be changed." (lines 233 and 763: an edit or a state change on a hidden poll);  
  - "A poll can only be archived from the CLOSED state." (line 804).  
  - "pollState must be OPEN, CLOSED or ARCHIVED." (line 759) names the API value, and is for API callers only.  
- `/manage` already says Hide everywhere (TWEAK255, TWEAK296).  

Options:  

- **Option A (recommended)**: say Hide everywhere a person reads it, except the button TWEAK04 kept:  
  "Archive Poll" → "Hide Poll" (label "Hide Poll: title", as on `/manage`);  
  "This poll is hidden and cannot be changed.";  
  "A poll can only be hidden once voting has ended.";  
  route names, the `ARCHIVED` value, `canArchive` and line 759 unchanged.  
  Tests: `tests/client-admin-creator.test.ts` (the `/admin` menu label) and any suite asserting the two messages, updated, not run (Run Tests not ticked).  
  - Pros: one word for one action across both pages;  
    no API change.  
  - Cons: the dialog button still says Archive unless it changes too.  
- **Option A+**: as A, and the dialog button "Archive this poll" → "Hide poll", as on `/manage`.  
  - Pros: no "Archive" left in the UI.  
  - Cons: reverses the button TWEAK04 asked to keep.  
- **Option B**: answer only; change nothing.  
  - Pros: no change.  
  - Cons: `/admin` keeps mixing Hide and Archive.  

Recommended: A+, if TWEAK04 kept "Archive this poll" only because it was not in question;  
otherwise A.  

2026-12-08 09:21  

### ACCEPTED RECOMMENDATION

Option A+ accepted, with the developer's wording "This poll is hidden." for the hidden-poll refusal.  

- `src/public/adminCard.js`: the `/admin` menu item "Archive Poll" → "Hide Poll", its label "Hide Poll: title", as on `/manage`.  
- `src/public/adminList.js`: the dialog button "Archive this poll" → "Hide poll" (replacing what TWEAK04 kept).  
- `src/polls/service.ts`: "This poll is archived and cannot be changed." → "This poll is hidden." (both places);  
  "A poll can only be archived from the CLOSED state." → "A poll can only be hidden once voting has ended.";  
  the API-only "pollState must be OPEN, CLOSED or ARCHIVED.", the `ARCHIVED` value, routes and `canArchive` unchanged.  
- Tests:
  - `tests/client-admin-creator.test.ts`: `/admin` now expects the "Hide Poll: Shelved" label and the "Hide poll" button, as `/manage`;  
  - `tests/polls-admin-crud.test.ts`: a TWEAK05 test for both 409 refusals in the new wording;  
  - `tests/polls-editing-eligibility.test.ts`: a TWEAK05 test for the "This poll is hidden." refusal.  
  Tests postponed (Run Tests not ticked): written, not run, so the tweak is unverified by a run;  
  `npx tsc --noEmit` clean.  
- Artifacts: `tasks.md` (T043 added).  

2026-12-08 09:25  

## TWEAK06 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK07 Next Step Link Styled As Summary Links  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All devices   
all user types  

The font styling referred to in the image below,  
refers to font family, color, size and underline

![alt text](image-15.png)

### RECOMMENDATION

The step link of the `Next step to "Go Live":` line (`.card-publish-step-link`, e.g. "Title and Notes") drawn as the Settings Summary's links (`.wizard-summary-link`, e.g. "Anyone you send the link to"), on `/admin` and `/manage`:  

- Family: both already in `--crowdpoll-branding-labels-font` (TWEAK211), no change.  
- `src/public/admin-card-m3.css` and `src/public/manage-card-m3.css`, the TWEAK203 block:
  - colour on-surface (was `--crowdpoll-color-control`), turning control on hover and focus, as the summary link;  
  - underline 2px in `--crowdpoll-color-control`, 3px below the text (was a thin underline in the text colour).  
- `src/public/phone-admin-m3.css` and `src/public/phone-manage-m3.css`: on a phone the link in Body Small with an 18px line, the summary sentences' size there (the rest of the line keeps Body Medium);  
  on wider screens both are already Body Medium.  
- `tests/phone-sheets.test.ts`: a TWEAK07 test of these declarations in the four sheets.  
  Tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `tasks.md` T044.  

2026-12-08 09:43  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  

- `src/public/admin-card-m3.css` and `src/public/manage-card-m3.css`: `.card-publish-step-link` in on-surface with a 2px `--crowdpoll-color-control` underline 3px below;  
  control on hover and focus, as `.wizard-summary-link`;  
  the family was already the labels font.  
- `src/public/phone-admin-m3.css` and `src/public/phone-manage-m3.css`: the link in Body Small, 18px line, as the Summary sentences on a phone.  
- `tests/phone-sheets.test.ts`: a TWEAK07 test for both card sheets and both phone sheets;  
  the TWEAK288 check now expects the offset among the link's phone declarations rather than alone.  
  Run Tests not ticked: the suite was not run;  
  only the two TWEAK07/TWEAK288 checks were run once, by mistake, and passed (2/2).  
- Artifacts: `tasks.md` (T044 added).  

2026-12-08 09:44  

## TWEAK08 Line Graph Answer Wording  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Change this: 
"Yes: the line graph is drawn on the Poll Details view of a poll."  
to this:  
"Yes: the line graph is shown on the Poll Details view."  

### RECOMMENDATION

The sentence is the line graph's Yes answer on the poll editor's View step and in the Settings Summary, in `src/public/adminCard.js` and `src/public/manageCard.js`.  

- Both files: "Yes: the line graph is drawn on the Poll Details view of a poll." → "Yes: the line graph is shown on the Poll Details view."  
- `tests/client-admin-info.test.ts`: `LINE_GRAPH_ON` expects the new sentence.  
  Tests postponed (Run Tests not ticked): updated, not run.  
- Artifacts: `tasks.md` T045.  

2026-12-08 09:46  

### ACCEPTED RECOMMENDATION

Implemented as recommended: the sentence changed in `src/public/adminCard.js` and `src/public/manageCard.js`;  
`tests/client-admin-info.test.ts` updated;  
tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
Artifacts: `tasks.md` (T045 added).  

2026-12-08 09:46  

## TWEAK09 Info Dialog Heading Style  
[x] Ready for Implementation  
[-] Resolved (manually)  
[ ] Run Tests  

FYI:  
I change the font styling  
in 
manage-card-m3.css  
admin-card-m3.css  
```css
.modal--info .modal-text .modal-info-heading{
  margin-bottom:2px;
  color:var(--md-sys-color-on-surface);
  font-size:var(--md-sys-typescale-title-medium-size);
  font-weight:900;
  line-height:var(--md-sys-typescale-title-medium-line-height);
  letter-spacing:var(--md-sys-typescale-title-medium-tracking);
}
```

### ACCEPTED RECOMMENDATION

Resolved manually by the developer (the tweak is an FYI);  
detected in the working tree:  

- `src/public/admin-card-m3.css` and `src/public/manage-card-m3.css`: `.modal--info .modal-text .modal-info-heading` changed from Title Small (size, weight, line height, tracking) to Title Medium size, line height and tracking at `font-weight:900`;  
  `margin-bottom:2px` and on-surface kept.  
- No test pinned the old rule.  
  Added to `tests/client-admin-info.test.ts`: a TWEAK09 test asserting the six declarations in both sheets.  
  Tests postponed (Run Tests not ticked): written, not run, so verification is postponed;  
  `npx tsc --noEmit` clean.  
- Artifacts: `tasks.md` (T046 added).  

2026-12-08 09:48  


## TWEAK10 Bordered Answers On Steps 3, 5 And 6  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For all devices  
all user types  

Currently, the Poll Management/Poll administration interface   
on numbered Tab 1,  
each option is in a black rounded box border.  
![alt text](image-16.png)  

Do the same for Step 3:  
![alt text](image-17.png)  

Do the same for Step 5:  
![alt text](image-19.png)  

Do the same for Step 6:  
![alt text](image-20.png)  

### RECOMMENDATION

Step 1 draws each answer as a `div.wizard-who-section` around its radio row: a 1px on-surface border, medium corners, 4px padding, 12px between sections (TWEAK349);  
the selected row's shading sits inside the border.  
Do the same for each answer of Step 3 (Results / Natural order, Voters may add choices), Step 5 (both questions) and Step 6 (start and end), on `/admin` and `/manage`:  

- `src/public/adminCard.js` and `src/public/manageCard.js`:
  - a small `boxed(row)` helper that wraps a radio row in `div.wizard-option-section`;  
  - `yesNoGroup` takes `boxed: true`, passed only by `buildEnteredOrderSwitch` and `buildAddChoicesSwitch` (Step 3), so Step 1's anonymity pair and Step 4's switches stay as they are;  
  - Step 5's four rows and Step 6's four rows (the date rows with their pickers) wrapped with `boxed`.  
- `src/public/admin-card-m3.css` and `src/public/manage-card-m3.css`: `.wizard-option-section` joins `.wizard-who-section` in the TWEAK349 border rule and the 12px list gap.  
- `tests/client-admin-wizard.test.ts`: a TWEAK10 test that every answer of Steps 3, 5 and 6 sits in its own `.wizard-option-section`, Step 4's do not, and the sheets give the class the Step 1 border.  
  Tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `tasks.md` T047.  

2026-12-08 09:55  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  

- `src/public/adminCard.js` and `src/public/manageCard.js`:
  - `boxRows(list)` moves each row of a radio list, in order, into its own `div.wizard-option-section`;  
  - `yesNoGroup` takes `boxed`, set only by `buildEnteredOrderSwitch` and `buildAddChoicesSwitch` (Step 3);  
  - Step 5 (`many`, `change`) and Step 6 (`starts`, `ends`) call `boxRows` before the list is placed.  
- `src/public/admin-card-m3.css` and `src/public/manage-card-m3.css`: `.wizard-option-section` shares the TWEAK349 rule with `.wizard-who-section` (1px on-surface border, medium corners, 4px padding), and the 12px gap between sections.  
- `tests/client-admin-wizard.test.ts`: two TWEAK10 tests, every answer of Steps 3, 5 and 6 alone in a `.wizard-option-section` (none on Steps 1 and 4), and the shared rule in both sheets.  
  Tests postponed (Run Tests not ticked): written, not run, so the tweak is unverified by a run;  
  `npx tsc --noEmit` clean.  
- Artifacts: `tasks.md` (T047 added).  

2026-12-08 09:56  


## TWEAK11 In-App Dialog On Reload  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For all devices  
all user types  

When a change has been made to a poll setup,  
and then the browser is refreshed,  

I see this:  
![alt text](image-21.png)  

Is it possible to make that dialog one that is generated by the webapp itself, rather than the browser? 

### RECOMMENDATION

Not for every reload.  
The "Reload site?" box is the browser's answer to the editor's `beforeunload` guard (`onBeforeUnload` in `adminCard.js` / `manageCard.js`, armed while the edit has unsaved changes);  
for a reload, closing the tab or a typed address, browsers show only their own box, and a page can neither restyle it nor replace it with its own dialog.  
Every in-site link already asks with the app's dialog (025 FIX10, `guardNavigation`).  

Options:  

- **Option A**: answer only; change nothing.  
  - Pros: no change;  
    no unsaved setup is lost on any kind of reload.  
  - Cons: the browser's box stays.  
- **Option B (recommended)**: catch the reload keys (F5, Ctrl+R, Ctrl+Shift+R, and Cmd+R on a Mac) while an edit has unsaved changes, and ask with the app's own discard dialog (the one Cancel and the back arrow use);  
  "Discard" disarms the guard and reloads, "Keep editing" stays.  
  The browser's toolbar reload button, closing the tab and a typed address still get the browser's box, which cannot be avoided.  
  Files: `src/public/adminCard.js`, `src/public/manageCard.js` (a keydown listener armed and disarmed with `onBeforeUnload`);  
  a test in `tests/client-discard-choices.test.ts` or `tests/client-admin-wizard.test.ts`, written, not run (Run Tests not ticked).  
  - Pros: the common reload (a key) gets the app's dialog.  
  - Cons: two different boxes depending on how the reload is started.  
- **Option C**: remove the browser box altogether by saving the unsaved setup in the tab (sessionStorage) and restoring it after a reload, with no question asked.  
  - Pros: no box at all, and nothing lost on a reload.  
  - Cons: a larger change (restore of every step, a new storage key needing a Cookie Use row in `privacy.html`);  
    closing the tab still loses the edit, or keeps the browser's box.  

2026-12-08 09:58  

### ACCEPTED RECOMMENDATION

Option B accepted.  

- `src/public/adminCard.js` and `src/public/manageCard.js`: `onReloadKey`, a `keydown` listener added and removed with `onBeforeUnload` in `armExitGuards` / `disarmExitGuards`, so it is live only while an edit is unsaved;  
  F5, Ctrl+R, Ctrl+Shift+R or Cmd+R is stopped and asks `confirmDiscard()` (the app's discard dialog, as Cancel and the back arrow);  
  Discard disarms both guards and reloads, so the browser's box does not follow;  
  Keep editing stays;  
  a second press while the dialog is open is ignored.  
- The toolbar's reload, closing the tab and a typed address still get the browser's box, which no page can replace.  
- `tests/polls-editing-eligibility.test.ts`: a TWEAK11 test of the handler and its arming in both files.  
  Tests postponed (Run Tests not ticked): written, not run, so the tweak is unverified by a run;  
  `npx tsc --noEmit` clean.  
- Artifacts: `tasks.md` (T048 added).  

2026-12-08 10:00  

## TWEAK12 Bordered Question Groups On Steps 3, 5 And 6  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I made a mistake in specifying TWEAK10.  

For Step 3,  
Put the black border around the entire  
radio groups:  
"What order are the Choices displayed on the Poll Card?"  
"Voters may add choices"  

For Step 5:  
"How many choices can each voter select?"  
"Can voters change their vote?"  

For Step 6:  
"When does voting start?"  
"When does voting end?"  

### RECOMMENDATION

Replace TWEAK10's one box per answer with one box per question: the question and its answers inside a single black rounded border, on `/admin` and `/manage`.  

- `src/public/adminCard.js` and `src/public/manageCard.js`:
  - TWEAK10's `boxRows` and its four Step 5/6 calls removed;  
  - Step 3: `yesNoGroup({ boxed })` now adds the class `wizard-option-group` to the group itself (heading and both rows), so the Step 3 layout is unchanged otherwise;  
  - Step 5: each question (`How many choices…`, `Can voters change…`) and its list in a `div.wizard-option-group`;  
  - Step 6: each question with its list, and the start's own error and "in the past" note, in a `div.wizard-option-group`;  
    the end error and the time zone line stay below the boxes.  
- `src/public/admin-card-m3.css` and `src/public/manage-card-m3.css`: TWEAK10's selectors removed from the Step 1 rules (back as they were);  
  a `.wizard-option-group` rule: 1px on-surface border, medium corners, 8px padding, column with 4px gap, 12px between boxes, the question with no outer margin;  
  for Step 3 the yes/no group's grey top rule becomes the box's border.  
- `tests/client-admin-wizard.test.ts`: TWEAK10's two tests replaced by TWEAK12 tests: Steps 3, 5 and 6 each show two `.wizard-option-group` boxes holding the question and its radios, no `.wizard-option-section` remains, Steps 1 and 4 have none, and both sheets carry the rule.  
  Tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `tasks.md` T047 marked superseded, T049 added.  

2026-12-08 10:08  

### ACCEPTED RECOMMENDATION

Implemented as recommended;  
TWEAK10's one box per answer is replaced.  

- `src/public/adminCard.js` and `src/public/manageCard.js`:
  - `boxRows` removed, `optionGroup(...parts)` added;  
  - Step 3: `yesNoGroup({ boxed: true })` gives the group itself the class `wizard-option-group` (the Order and the Voters may add choices groups);  
  - Step 5: each question and its radio list in one `wizard-option-group`;  
  - Step 6: the start question, its list, its schedule error and its "in the past" note in one box, the end question and its list in another;  
    the end-date error and the time zone line stay under the boxes.  
- `src/public/admin-card-m3.css` and `src/public/manage-card-m3.css`: the Step 1 rules back as before TWEAK10;  
  `.wizard-option-group` (and `.m3-yesno.wizard-option-group`, over the yes/no group's grey top rule): 1px on-surface border, medium corners, 8px padding, 4px gap, 6px more between boxes, the question with no margin.  
- `tests/client-admin-wizard.test.ts`: the TWEAK10 tests replaced by two TWEAK12 tests (two boxes on Steps 5 and 6 with their questions and two radios each, boxed groups on Step 3, none on Steps 1 and 4, no `.wizard-option-section` left;  
  the border rule in both sheets).  
  Tests postponed (Run Tests not ticked): written, not run, so the tweak is unverified by a run;  
  `npx tsc --noEmit` clean.  
- Artifacts: `tasks.md` (T047 marked superseded by T049, T049 added).  

2026-12-08 10:09  


## TWEAK13 Bordered Step 4 Questions And Choices Field  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Followup to TWEAK12  

Step 4 
Also place the same black box around the question.  

Step 3  
Place the same black box around the Choices field.  

### RECOMMENDATION

The TWEAK12 box (`.wizard-option-group`) on two more places, on `/admin` and `/manage`:  

- Step 4 (`buildColorsStep`): `boxed: true` on `buildLineGraphSwitch` (shown to site admins only) and `buildColorsSwitch`, so "Show the line graph" and "Select colors for the poll choices" each sit in a box with their Yes / No answers;  
  the colour pickers that open under a Yes stay below the box.  
- Step 3 (`buildStep3`): the Choices field's own element (`.m3-field--choices`: the field, its line and its "0 / 50 choices" counter) also gets the class `wizard-option-group`;  
  no wrapper is added, so the elements around it keep their places.  
- Files: `src/public/adminCard.js`, `src/public/manageCard.js`;  
  no CSS change (the TWEAK12 rule applies).  
- `tests/client-admin-wizard.test.ts`: the TWEAK12 test now expects boxes on Step 4 (the colours question) and the Choices field boxed on Step 3, and still none on Step 1.  
  Tests postponed (Run Tests not ticked): updated, not run.  
- Artifacts: `tasks.md` T050.  

2026-12-08 10:15  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  

- `src/public/adminCard.js`: `boxed: true` on `buildLineGraphSwitch` and `buildColorsSwitch` (Step 4), and the class `wizard-option-group` on the Choices field's element (Step 3).  
- `src/public/manageCard.js`: the same for `buildLineGraphSwitch` and the Choices field;  
  `/manage` has no colours question on Step 4.  
- No CSS change: the TWEAK12 rule draws the boxes.  
- `tests/client-admin-wizard.test.ts`: the TWEAK12 test now expects the Choices field boxed first on Step 3, the colours question boxed on Step 4, and still no box on Step 1.  
  Tests postponed (Run Tests not ticked): updated, not run, so the tweak is unverified by a run;  
  `npx tsc --noEmit` clean.  
- Artifacts: `tasks.md` (T050 added).  

2026-12-08 10:16  


## TWEAK14 Step 1 Spacing Between Boxes  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-22.png)

### RECOMMENDATION

The screenshot asks for Step 1's 12px between bordered boxes between the boxes of the other steps too;  
today Step 3's boxes are 30px apart (the step's 24px gap plus TWEAK12's 6px), Steps 5 and 6's 12px (10px on a phone).  

- `src/public/admin-card-m3.css` and `src/public/manage-card-m3.css`:
  - TWEAK12's `.wizard-option-group + .wizard-option-group{ margin-top:6px; }` removed;  
  - a step body holding a box spaces all its parts 12px apart: `.poll-admin-card .wizard-step-body:has(> .wizard-option-group){ row-gap:12px; }`, which outranks the step's own gap and the phone sheets' (on every device);  
    so the boxes are 12px apart on Steps 3 to 6, as on Step 1, and the lines among them (the time zone, the colours' help) 12px too.  
- `tests/client-admin-wizard.test.ts`: the TWEAK12 sheet test also expects the 12px rule and no `+ .wizard-option-group` margin.  
  Tests postponed (Run Tests not ticked): updated, not run.  
- Artifacts: `tasks.md` T051.  

2026-12-08 10:20  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  

- `src/public/admin-card-m3.css` and `src/public/manage-card-m3.css`: TWEAK12's 6px margin between boxes replaced by `.poll-admin-card .wizard-step-body:has(> .wizard-option-group){ row-gap:12px; }`;  
  boxes are now 12px apart on Steps 3 to 6 on every device, as on Step 1.  
- `tests/client-admin-wizard.test.ts`: the TWEAK12 sheet test expects the 12px rule in both sheets and no `+ .wizard-option-group` margin.  
  Tests postponed (Run Tests not ticked): updated, not run, so the tweak is unverified by a run;  
  `npx tsc --noEmit` clean.  
- Artifacts: `tasks.md` (T051 added).  

2026-12-08 10:21  

## TWEAK15 No Line Above The Choices Field  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All devices  
all user types  

On Step 3,  
remove the black line above the field.  

![alt text](image-23.png)

### RECOMMENDATION

The line is the choices preview's own top border (`.wizard-choices-preview{ border-top:1px solid on-surface }`, TWEAK299/TWEAK300 "a line above the preview like the one under it"), now inside the TWEAK13 box.  

- `src/public/admin-card-m3.css` and `src/public/manage-card-m3.css`: that `border-top` removed, and the rule's comment no longer mentions a line above;  
  the line under the field stays.  
- `tests/client-admin-wizard.test.ts`: a TWEAK15 test that the preview rule has no top border in either sheet.  
  Tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `tasks.md` T052.  

2026-12-08 10:22  

### ACCEPTED RECOMMENDATION

Implemented as recommended: the `border-top` of `.wizard-choices-preview` removed in `src/public/admin-card-m3.css` and `src/public/manage-card-m3.css`;  
a TWEAK15 test added to `tests/client-admin-wizard.test.ts`;  
tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
Artifacts: `tasks.md` (T052 added).  

2026-12-08 10:23  

## TWEAK16 Choices Field Help Text  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-24.png)

### RECOMMENDATION

Under the Choices field, at the left of the "3 / 50 choices" counter, the help line "Enter each Choice on a new line.", on `/admin` and `/manage`.  
The field already has a help line, left empty by TWEAK300, that a duplicate-choice or other error takes over and gives back when it clears.  

- `src/public/adminCard.js` and `src/public/manageCard.js` (`buildStep3`): `m3Field("Choices", id, "Enter each Choice on a new line.")`;  
  it shows with the editor open (as in the screenshot) and under the closed preview.  
- `tests/client-admin-choices-field.test.ts`: the TWEAK300 check of an empty help line now expects the new text.  
  Tests postponed (Run Tests not ticked): updated, not run.  
- Artifacts: `tasks.md` T053.  

2026-12-08 10:26  

### ACCEPTED RECOMMENDATION

Implemented as recommended: the help text set in `buildStep3` of `src/public/adminCard.js` and `src/public/manageCard.js`;  
`tests/client-admin-choices-field.test.ts` updated;  
tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
Artifacts: `tasks.md` (T053 added).  

2026-12-08 10:26  

## TWEAK17 Last Step Status And Go Live Button  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All devices  
all user styles  

![alt text](image-25.png)  

The "Go Live" buytton will be the same style as the "Copy poll link" button,  
especially the height.  

![alt text](image-26.png)

### CLARIFICATIONS

1. Which polls should read "Poll setup incomplete. Last step: (Go Live)" in the list row?  
   Today every poll still in setup (`INITIALIZED`) reads "Poll setup incomplete", whether it still lacks a title or choices or only needs "Go Live".  
   - A: only the polls whose next step is "Go Live" (everything else set), the others keep "Poll setup incomplete";  
   - B: every poll in setup.  
   Recommended: A, since for a poll without a title or choices "Last step: (Go Live)" would not be true.  
   The search filter's state option keeps "Poll setup incomplete" either way.  
2. Which "Go Live" button takes the "Copy poll link" style (the small tonal pill, Label Medium, about 20px tall)?  
   - A: the one on the closed card, under "Last step: Click "Go Live":";  
   - B: the one in the editor's top and bottom rows beside Cancel and Save;  
   - C: both.  
   Recommended: A, since the editor's Go Live sits in a row with Cancel and Save, which share its height.  
3. The "Copy poll link" colours too (light tan fill, dark outline), or only its height, shape and type, keeping Go Live's own colour?  

Answer here or in chat, then say "Next".  

2026-12-08 10:33  

Answers (in chat, 2026-12-08 10:35): 1 A;  
2 A, but to the right of the words on the same line, not below;  
3 the colours too.  

### RECOMMENDATION

- List rows (`src/public/adminCard.js`, `manageCard.js`, `adminList.js`, `manageList.js`): a new `rowStateWords(poll)` beside `stateWords`;  
  a poll in setup whose only step left is Go Live (a title, at least the minimum of choices, no repeat, a Start before the End, an End in the future: the card's `nextPublishStep` checks) reads "Poll setup incomplete. Last step: (Go Live)";  
  every other poll in setup keeps "Poll setup incomplete";  
  the search filter's option is unchanged.  
- The closed card's Go Live (`buildPublishStep`): `m3-tonal-btn card-publish-btn` in place of `btn-header-primary card-publish-btn`, and `.card-publish-btn` shares the Copy poll link rule (outline, padding, type, height), with the tonal colours;  
  its line does not wrap, so the button stays to the right of 'Last step: Click "Go Live":';  
  the 70% button height off a phone and the 24px phone height no longer apply to it.  
- Files: `src/public/admin-card-m3.css`, `manage-card-m3.css`, `phone-admin-m3.css`, `phone-manage-m3.css`.  
- Tests: `tests/client-admin-creator.test.ts` (the button's class), `tests/client-admin-wizard.test.ts` (TWEAK17: the row wording in five cases, and the button's rules in the four sheets).  
  Tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `tasks.md` T054.  

2026-12-08 10:37  

### ACCEPTED RECOMMENDATION

Implemented as recommended, with the developer's answers (1 A, 2 A on the same line, 3 colours too).  

- `src/public/adminCard.js`, `src/public/manageCard.js`: `readyToGoLive(poll)` and `rowStateWords(poll)` (exported on `window.AdminCard`);  
  the card's Go Live is `m3-tonal-btn card-publish-btn`.  
- `src/public/adminList.js`, `src/public/manageList.js`: the row's state from `rowStateWords(result.poll)`.  
- `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`: `.card-publish-btn` joins the `.wizard-summary-copy-link` rule;  
  `.card-publish-step:has(> .card-publish-btn){ flex-wrap:nowrap; }`;  
  the 70% height rule excludes it.  
- `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`: `.card-readonly-header .card-publish-btn{ height:auto; padding:1px 8px; line-height:1.2; }`, as the Copy poll link on a phone.  
- Tests: `tests/client-admin-creator.test.ts` updated;  
  two TWEAK17 tests added to `tests/client-admin-wizard.test.ts`.  
  Tests postponed (Run Tests not ticked): written, not run, so the tweak is unverified by a run;  
  `npx tsc --noEmit` clean.  
- Artifacts: `tasks.md` (T054 added).  

2026-12-08 10:37  

## TWEAK18 Hide Dialog Confirmation Wording  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For all devices  
all user types  

On the "Hide this poll?" dialog,  
Change:  
"This poll will be hidden. This cannot be undone."  
to:  
"Confirm that you want to hide this poll."  

### RECOMMENDATION

The quoted sentence is the `/manage` dialog's (`askToArchivePoll` in `src/public/manageList.js`);  
`/admin`'s "Hide this poll?" dialog reads "This poll will be hidden from CrowdPoll users." (TWEAK04) and is left as it is.  

- `src/public/manageList.js`: "This poll will be hidden. This cannot be undone." → "Confirm that you want to hide this poll.".  
- `tests/client-admin-creator.test.ts`: the `/manage` branch expects the new sentence.  
  Tests postponed (Run Tests not ticked): updated, not run.  
- Artifacts: `tasks.md` T055.  

2026-12-08 10:38  

### ACCEPTED RECOMMENDATION

Implemented as recommended: the sentence changed in `src/public/manageList.js`;  
`tests/client-admin-creator.test.ts` updated;  
tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
`/admin`'s TWEAK04 sentence unchanged.  
Artifacts: `tasks.md` (T055 added).  

2026-12-08 10:38  


## TWEAK19 Un-Hide A Hidden Poll  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All devices   
all user types  

This requirement follows up on a previous question about whether a Hidden/Archived poll can be reveresed.  

The new requirement is that a poll that is currently "Hidden"  
the "Hide poll" button  
will be enabled and the title will be changed to:  
"Un-Hide/Show Poll"  

![alt text](image-27.png)  

Clicking the button will do as expected,  
reverse the Hide Poll action.  

### RECOMMENDATION

Hiding was terminal by design (011 FR-050): the server refused every change out of `ARCHIVED`.  
Un-Hide takes the poll back to `CLOSED` ("Voting has ended"), the only state it can be hidden from;  
hiding wrote nothing but the state, so the poll returns exactly as it was.  

- Server (`src/polls/service.ts`): `validateStateAction` accepts `pollState: "CLOSED"` on a hidden poll and writes only the state;  
  any other change to a hidden poll is still refused with "This poll is hidden.";  
  a new capability `canUnhide` (true only when Hidden) drives the button, as `canArchive` does for Hide.  
- `src/polls/store.ts` (`updatePoll`): back from Hidden, `closed_at` is not re-stamped, so the poll keeps the date voting really ended (the home tab's recently-ended list and the bookmark expiry read it).  
- Cards (`src/public/adminCard.js`, `src/public/manageCard.js`): on a hidden poll, the "Hide poll" button is replaced by an enabled "Un-Hide/Show Poll" (tooltip "Show your poll again; voting stays ended");  
  it sends `CLOSED` through the existing `onState`, with no confirmation dialog, and the list reloads.  
- `postman/openapi.json`: `canUnhide` documented.  
- Not undone by Un-Hide: Favorites (bookmarks) of a hidden poll that the daily bookmark sweep has already removed stay removed.  
- Tests: `tests/polls-service.test.ts` (`canUnhide`), `tests/polls-state-machine.test.ts` (T088 rewritten: only CLOSED leaves Hidden, end date unchanged; T036 no longer lists ARCHIVED as refused for CLOSED), `tests/poll-lifecycle-e2e.test.ts` (G: show again, hide again), `tests/polls-admin-crud.test.ts` (re-hiding a hidden poll is the refusal now), `tests/openapi-contract.test.ts`, `tests/client-admin-creator.test.ts` (the button on both cards).  
  Tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `tasks.md` T056.  

2026-12-08 10:42  

### ACCEPTED RECOMMENDATION

Implemented as recommended: Un-Hide returns a hidden poll to "Voting has ended".  

- `src/polls/service.ts`: `canUnhide`;  
  `validateStateAction` lets `ARCHIVED` → `CLOSED` through.  
- `src/polls/store.ts`: `closed_at` kept when leaving `ARCHIVED`.  
- `src/public/adminCard.js`, `src/public/manageCard.js`: the "Un-Hide/Show Poll" button on a hidden poll;  
  `stateButton` takes an optional enabled title.  
- `postman/openapi.json`: `canUnhide`.  
- Tests: six files updated (see the recommendation).  
  Tests postponed (Run Tests not ticked): written, not run, so the tweak is unverified by a run;  
  `npx tsc --noEmit` clean.  
- Artifacts: `tasks.md` (T056 added).  

2026-12-08 10:42  


## TWEAK20 Cannot Delete Dialog Title  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


Change the dialog title:  
"This poll can't be deleted"  
to:  
"This poll can not be deleted"

### RECOMMENDATION

The title of the dialog shown when Delete is chosen for a poll that cannot be deleted, on `/admin` and `/manage` (`askToDeletePoll` in `src/public/adminList.js` and `src/public/manageList.js`):  
"This poll can't be deleted" → "This poll can not be deleted", matching the dialog's own text ("… can not be deleted.").  

- `tests/client-admin-creator.test.ts`: the headline check expects the new title.  
  Tests postponed (Run Tests not ticked): updated, not run.  
- Artifacts: `tasks.md` T057.  

2026-12-08 11:57  

### ACCEPTED RECOMMENDATION

Implemented as recommended: the title changed in `src/public/adminList.js` and `src/public/manageList.js`;  
`tests/client-admin-creator.test.ts` updated;  
tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
Artifacts: `tasks.md` (T057 added).  

2026-12-08 11:57  

## TWEAK21 Green Ring On Every Close X  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Make every "Close" "X" icon,  
have a border around the circle,  
of color:  
--crowdpoll-green-100-percent 

![alt text](image-28.png)

The Login dialog has a "X" icon that has a rounded rectangle outline.  
Change this too a circle, with the green border.   

### RECOMMENDATION

A 1px `--crowdpoll-green-100-percent` ring (`border-box`, so no control grows) on every Close X, each in the sheet that draws it:  

- the poll card's X on `/admin` and `/manage` (`.card-close`, the screenshot): `admin-card-m3.css`, `manage-card-m3.css`;  
- the avatar menu's X and the notice's X (`.avatar-menu-close`, `.tab-notice-close`): `header-tab-bar-m3.css`;  
- the tab menu's X (`.tab-menu-action[data-action="close"]`, not its Refresh): `single-column-m3.css`;  
- the maximized card's X and the Voting Instructions' X: `pollCard-m3.css`;  
- the card pages' X (Log in, Create Account, Profile, Site Settings and the other card-shell pages, `.card-shell-close`): `card-shell-m3.css`, which also makes it a circle in place of the production `.icon-btn`'s rounded square with a grey line.  

Fills, sizes and glyphs are unchanged.  
The notice's X sits on the dark notice bar, where the dark green ring shows little;  
it is ringed as asked ("every").  
The Live Results x on a poll card's back is a remove mark inside a link, not a Close control, and is left alone.  

- Tests: `tests/m3-assets.test.ts` (TWEAK21: the ring in all six sheets, after each control's own `border:0`, and the card pages' circle).  
  Tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `tasks.md` T058.  

2026-12-08 12:06  

### ACCEPTED RECOMMENDATION

Implemented as recommended: the ring added in `src/public/admin-card-m3.css`, `manage-card-m3.css`, `header-tab-bar-m3.css`, `single-column-m3.css`, `pollCard-m3.css` and `card-shell-m3.css` (the circle there too);  
`tests/m3-assets.test.ts` extended;  
tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
Artifacts: `tasks.md` (T058 added).  

2026-12-08 12:06  




## TWEAK22 Voting Notes Panel And No Articles Tab  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The meaning of the "notes" field of a "poll"  
has changed from being an article with a max of 6000 characters  
to being "Voting Notes" that assist the voter is casting their vote.  

In light of this,  
for phone devices,  
on the "Maximized"/"Poll Details" view,  
render the "Voting Notes" in a floating panel,  
just as they are on the Poll Grid view.  

And,  
disable the "Articles" tab,  
in the "Poll Details" view  
for all devices.

### CLARIFICATIONS

How it works today:  
on the Poll Grid a card shows the first lines of the Voting Notes;  
their "read more..." (or a tap on them) opens the Poll Details view at the notes:  
on a phone the Articles tab, above phones the Notes panel in the right-hand column.  
The floating panel on the grid belongs to the Voting Instructions (the "Voters choose …" box), not to the notes.  

1. Where should the Voting Notes open in a floating panel (the full notes, over the card, dragged up and down, closed with its X, as the Voting Instructions' panel)?  
   - A: from the notes' "read more..." everywhere: on the Poll Grid (every device) and on Poll Details (every device), instead of opening Poll Details at the notes;  
   - B: on a phone's Poll Details only;  
     the grid keeps opening Poll Details, where the notes' "read more..." then opens the panel.  
   Recommended: A, since with the Articles tab gone, the panel is the one place the whole notes can be read.  
2. The Articles tab exists only in the phone layout;  
   above phones the same notes are the Notes panel in Poll Details' right-hand column.  
   What does "disable the Articles tab for all devices" mean?  
   - A: remove the Articles tab from the phone's Poll Tab Menu, and the Notes panel from Poll Details above phones;  
   - B: remove the Articles tab only; keep the Notes panel above phones;  
   - C: keep the Articles tab, always greyed out (disabled), and the Notes panel above phones.  
   Recommended: A, since the notes then have one home, the floating panel, on every device.  

Answer here or in chat, e.g. "1A, 2A", then say "Next".  

2026-12-08 12:15  

Answers (in chat): 1 A;  
2 A.  

### RECOMMENDATION

- The Voting Notes panel (`src/public/pollCard.js`): the notes' "read more..." and a tap on the notes open a floating panel over the card, on the Poll Grid and maximized, on every device, in place of opening Poll Details at the notes.  
  It is the Voting Instructions' panel (`.voting-instruction-float`, with `.poll-notes-float`): the same placement, drag and X, opening with its top at the notes' top, headed "Voting Notes:".  
  It shows the preview at once and, when the notes are longer, the whole notes, asked of the card's owner (`opts.loadNotesHtml`, the card endpoint `tabs.js` already used).  
  It shares the one-open-at-a-time slot with the other floating panels, and closes on its X, when the card turns to its ballot, on maximizing or minimizing, and when the card leaves.  
- No Articles tab and no Notes panel: the tab and the `.maximized-notes` section leave `src/public/index.html`;  
  `tabs.js` loses `syncNotes`, `clearNotes`, `revealNotes` and the notes' tab state;  
  their rules leave `pollCard-m3.css` and `phone-card-m3.css`.  
- The maximized card keeps its own notes box: `pollCard-m3.css` no longer hides it (TWEAK118 had, for the Notes panel).  
- Tests: `client-poll-notes` (the panel on the grid and maximized, one fetch, none for short notes, the preview kept when the fetch fails), `client-phone-view`, `client-phone-card`, `client-wide-card`, `client-maximized` (panel layout without the notes panel), `client-who-voted`, `m3-assets`, `phone-sheets`.  
  Tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `tasks.md` T059.  

2026-12-08 12:23  

### ACCEPTED RECOMMENDATION

Implemented as recommended, with the developer's answers (1 A, 2 A).  

- `src/public/pollCard.js`: `openNotesFloat`, `closeNotesFloat`, `fillNotesFloat`, `placeNotesFloat`;  
  the notes' read more and tap open it.  
- `src/public/tabs.js`: `loadNotesHtml` in the card options;  
  the notes panel's code removed.  
- `src/public/index.html`: the Articles tab and the `.maximized-notes` section removed.  
- `src/public/pollCard-m3.css`, `src/public/phone-card-m3.css`: the notes panel's rules removed;  
  the panel's body in the notes' face;  
  the maximized card's notes box shown.  
- Tests: eight files updated (see the recommendation).  
  Tests postponed (Run Tests not ticked): written, not run, so the tweak is unverified by a run;  
  every test file and both scripts parse.  
- Artifacts: `tasks.md` (T059 added).  

2026-12-08 12:23  

## TWEAK23 Where The Notice Bar Shows  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
A followup to TWEAK21,  
what is the "Notice" bar and how do I see it to see how the "X" icoin looks on the dark background? 

### RECOMMENDATION

A question, answered; no code change.  

The notice bar (`#tabNotice`, `.tab-notice`) is the home page's snackbar: a dark (inverse-surface) bar at the bottom of the window, above the cookie banner, with one sentence in it (`notice()` in `src/public/tabs.js`).  
Most notices close themselves after 3 to 6 seconds and have no X ("Please wait 4 s and try again.", "This poll could not be opened.", a landing link's notice).  
Only a notice given no time stays, with the X (`.tab-notice-close`) that TWEAK21 ringed in green:  
today that is "You are refreshing too quickly.", shown when Trending or Newest opens after the server refused the page load with `429 too-many-loads` (more than `ENV_PAGE_LOADS_PER_MINUTE`, 120 by default, page loads a minute).  

To see it:  

- quickest: on the home page, in the browser's developer console, run `Tabs.notice("Test notice")`;  
  a notice with no time keeps its X, and the X closes it;  
- as a user meets it: start the dev server with `ENV_PAGE_LOADS_PER_MINUTE=2`, then reload the home page (on Trending or Newest) three times within a minute.  

Check it in Light and Dark (Site Settings), on a phone width and wider.  

2026-12-08 12:25  

### ACCEPTED RECOMMENDATION

Answered in chat and here; nothing implemented, no tests, no artifact changed.  
If the ring reads poorly on the dark bar, a new tweak can give the notice's X a lighter ring or none.  

2026-12-08 12:25  


## TWEAK24 Query To Clear Every Poll's Notes  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
Write me a query that will clear the "notes" field of the "polls" table  
for every poll.  

Do not run it.  
I will run it manually.

### RECOMMENDATION

A query for the developer to run by hand (PostgreSQL); not run, no code change.  
`polls.notes` is `text not null default ''`, so "cleared" is the empty string, not `null`.  
As the app does on a notes change, the query also bumps each changed poll's `content_version` and queues it in `search_outbox` (the pattern of migration 007), so OpenSearch re-indexes it;  
the PostgreSQL `search` column is generated and follows by itself.  
It also blanks the notes of a change waiting for review (`pending_update`), so approving it does not bring them back.  

```sql
BEGIN;

WITH changed AS (
  UPDATE "polls"
     SET "notes" = '',
         "pending_update" = CASE
           WHEN "pending_update" ? 'notes' THEN jsonb_set("pending_update", '{notes}', '""'::jsonb)
           ELSE "pending_update"
         END,
         "content_version" = "content_version" + 1
   WHERE "notes" <> '' OR "pending_update" ? 'notes'
   RETURNING "id", "content_version"
)
INSERT INTO "search_outbox" ("poll_id", "version", "reason")
  SELECT "id", "content_version", 'content' FROM changed
ON CONFLICT ("poll_id") DO UPDATE SET "version" = excluded."version", "reason" = excluded."reason";

-- Check: both should be 0.
SELECT count(*) FILTER (WHERE "notes" <> '') AS polls_with_notes,
       count(*) FILTER (WHERE "pending_update" ->> 'notes' <> '') AS pending_with_notes
  FROM "polls";

COMMIT;  -- or ROLLBACK; to undo
```

After running it:  

- The cards' notes come from the cached poll projection (`poll:<pid>`), which a SQL update does not refresh.  
  In development the cache is in-process: restart the server.  
  In production (Valkey) delete the projections, which are rebuilt from the table on the next read:  
  `valkey-cli --scan --pattern 'poll:*' | xargs -r valkey-cli del` (with the Valkey connection options).  
- Run it while no poll is open in the editor: an open edit session still holds the old notes and would save them back.  
- It cannot be undone after `COMMIT`; take a backup (or copy `id, notes` to a table) first if the notes may be wanted again.  

2026-12-08 12:31  

### ACCEPTED RECOMMENDATION

The query is given above and in chat, for the developer to run;  
it was not run, and no code, test or artifact changed.  

2026-12-08 12:31  

## TWEAK25 Bar Palettes In Sync  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

It has been a requirement that I keep the color palettes in  
barPalette.ts  
and  
pollCard.js  

in sync.  

Are they currently in sync?

### RECOMMENDATION

A question, answered; no code change.  
Yes: compared entry by entry (name and hex, in order), the two files agree.  

| List | `src/polls/barPalette.ts` | `src/public/pollCard.js` | Result |
|---|---|---|---|
| Light palette | `RESULTS_PALETTE` (15) | `RESULTS_PALETTE_ENTRIES` (15) | identical |
| Dark palette | `RESULTS_PALETTE_DARK` (15) | `RESULTS_PALETTE_ENTRIES_DARK` (15) | identical |
| Yes, Light | `AFFIRMATIVE_COLOR` = `CROWDPOLL_GREEN` #006120 | `SEMANTIC_AFFIRMATIVE_COLOR` #006120 | same |
| No, Light | `NEGATIVE_COLOR` = `CROWDPOLL_RED` #EC0606 | `SEMANTIC_NEGATIVE_COLOR` #EC0606 | same |
| Yes, Dark | `AFFIRMATIVE_COLOR_DARK` #00872C | `SEMANTIC_AFFIRMATIVE_COLOR_DARK` #00872C | same |
| No, Dark | `NEGATIVE_COLOR_DARK` = `CROWDPOLL_RED` #EC0606 | `SEMANTIC_NEGATIVE_COLOR_DARK` #EC0606 | same |

`tests/bar-palette.test.ts` is the standing check that keeps them in step.  
It will fail for another reason while `PALETTE_PREVIEW_FILL` in `src/public/pollCard.js` is `true`: that temporary switch, for choosing the palettes, draws every bar half filled whatever its share, and is to be set to `false` (or removed) once the palettes are final.  

2026-12-08 12:40  

### ACCEPTED RECOMMENDATION

Answered here and in chat: the palettes are in sync;  
`PALETTE_PREVIEW_FILL` is still `true`.  
No code, test or artifact changed.  

2026-12-08 12:40  


## TWEAK26 Light Bars Drawn As Dark (Trial)  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I want to try using the same bar colors and bar background colors,   
and bar font colors   
on LIGHT mode as DARK mode.  

The screenshot below shows that it should look good with sufficient contrast.

![alt text](image-29.png)

### RECOMMENDATION

A trial switch in `src/public/pollCard.js`: `LIGHT_BARS_AS_DARK = true` makes `barColorsOf` give Light the colours Dark draws (fill, track, text on the track, text on the fill, the selected vote row's fill), from the Dark palette, on the white Light card.  
`false` brings back the Light rules unchanged (`barColorsFor` is kept).  

Measured with the page's own code, every Light palette colour, Yes and No, drawn as Dark on white:  

- the text in a bar keeps its contrast: 7.0:1 or more on the track, 12.8:1 or more on the fill;  
- the track is dark (7.2 to 7.8:1 on white), so each bar reads as a dark band with a pale fill in it;  
- maroon, darkslateblue, black and purple fills are dark (15 to 21:1 on white);  
  the other twelve are pale, only 1.15 to 1.65:1 against the white card (gray's yellow 1.15:1), below the Light rules' 3:1 for a fill (`devScripts/COLOR-CONTRAST.md`, item 4);  
  they still stand out against their dark track.  

Not changed: the line graph's colours (it draws on the card with its own shade rule) and the creator's colour picker (it shows the Light colour and what Dark voters see).  

- Tests: `tests/client-line-colors.test.ts` (TWEAK26: while the switch is on, Light equals Dark for Yes, No and three palette colours).  
  The existing Light bar tests (`client-line-colors` "draws each colour's line in its bar's fill", `color-contrast` "draws white text on No and olive in Light" and the Light bar rules) fail while the switch is on, by design of the trial;  
  tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `devScripts/COLOR-CONTRAST.md` (a note on the trial), `tasks.md` T060.  

2026-12-08 12:48  

### ACCEPTED RECOMMENDATION

Implemented as recommended, as a trial: `LIGHT_BARS_AS_DARK = true` in `src/public/pollCard.js`.  
To keep it: make the Light bar tests and `devScripts/COLOR-CONTRAST.md` describe it, in a later tweak;  
to drop it: set the switch to `false`.  
Tests postponed (Run Tests not ticked): written, not run.  
Artifacts: `devScripts/COLOR-CONTRAST.md`, `tasks.md` (T060 added).  

2026-12-08 12:48  

## TWEAK27 Dark Bars Drawn As Light (Trial)  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I guess I worded the previous TWEAK incorrectly.  
What I really want is to use the LIGHT bar colors in DARK mode.  

### RECOMMENDATION

TWEAK26's trial reversed, in `src/public/pollCard.js`:  
`LIGHT_BARS_AS_DARK` (TWEAK26) set to `false`, so Light is drawn as before;  
a new switch, `DARK_BARS_AS_LIGHT = true`, makes `barColorsOf` give Dark the colours Light draws (the Light palette, through the Light rules: fill, pale track, deep text on the track, white or black on the fill, the selected vote row's fill), on the Dark card (`#707070`).  
`false` brings back Dark's palette and rules unchanged.  

Measured with the page's own code, every Light palette colour, Yes and No, drawn as Light on the Dark card:  

- the text in a bar keeps its contrast: 7.0:1 or more on the track, 4.5:1 or more on the fill;  
- the pale track stands about 3:1 (2.98 to 3.29) from the grey card, so each bar reads as a light band;  
- the fills stand only 1.02 to 2.09:1 from the card (black 4.24:1), below the Dark rules' 3:1 for a fill (`devScripts/COLOR-CONTRAST.md`, item 4);  
  they stand out against their own pale track.  

Not changed: the line graph's colours and the creator's colour picker.  

- Tests: `tests/client-line-colors.test.ts`: TWEAK26's test replaced by one for both switches (never both on; while one is on, Light and Dark draw alike, and with `DARK_BARS_AS_LIGHT` the Light fill).  
  The Dark bar tests (`color-contrast`'s Dark fills and text, `client-line-colors`'s Dark line fill) fail while the switch is on, by design of the trial;  
  the Light ones pass again.  
  Tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `devScripts/COLOR-CONTRAST.md` (the trial note now describes this one), `tasks.md` T061.  

2026-12-08 12:51  

### ACCEPTED RECOMMENDATION

Implemented as recommended, as a trial: `DARK_BARS_AS_LIGHT = true`, `LIGHT_BARS_AS_DARK = false` in `src/public/pollCard.js`.  
To keep it: make the Dark bar tests and `devScripts/COLOR-CONTRAST.md` describe it, in a later tweak;  
to drop it: set the switch to `false`.  
Tests postponed (Run Tests not ticked): written, not run.  
Artifacts: `devScripts/COLOR-CONTRAST.md`, `tasks.md` (T061 added).  

2026-12-08 12:51  

## TWEAK28 Keep Dark Bars Drawn As Light  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Yes, keep the   
DARK_BARS_AS_LIGHT  

Rewrite the tests and rules as necessary. 

### RECOMMENDATION

Keep `DARK_BARS_AS_LIGHT = true` in `src/public/pollCard.js` (its comment no longer calls it a trial) and make the tests and rules describe it:  

- `tests/color-contrast.test.ts`: the test pinning Dark's lightened fills and black text replaced by one checking every result colour's Dark bar equals its Light bar (No's text white);  
  the per-colour rule holds the fill to 3:1 from the card in Light only, and keeps the track, 7:1 track text and 4.5:1 fill text in both schemes.  
- `tests/client-bar-colours.test.ts`: a row's Dark fill equals its Light fill (was 3:1 on `#707070`); No's Dark text is white (was black).  
- `tests/client-line-colors.test.ts`: a bar's Dark fill is its Light line shade; the switch test now requires `DARK_BARS_AS_LIGHT` on.  
- `devScripts/COLOR-CONTRAST.md`: the trial note becomes the rule (Dark bars are Light's; the Dark palette and Dark rules now serve the graph's Dark lines and the picker's `darkHex`), and Technique 4 says 3:1 on the Light card.  
- `README.md`: on a dark screen a bar looks exactly as on a light one.  

Not changed: the results graph still draws Dark lines from the Dark palette, so in Dark a bar and its line can differ; the creator's picker still shows the Dark twin.  
Tests postponed (Run Tests not ticked): written, not run.  

2026-12-08 12:55  

### ACCEPTED RECOMMENDATION

Implemented as recommended: `DARK_BARS_AS_LIGHT` kept on; tests and `devScripts/COLOR-CONTRAST.md` rewritten to it; `README.md` updated.  
Tests postponed (Run Tests not ticked): written, not run.  
Artifacts: `devScripts/COLOR-CONTRAST.md`, `README.md`, `tasks.md` (T062 added).  

2026-12-08 12:55  

## TWEAK29 State Buttons Styled Like Invite  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All devices,  
all user types,  
all LIGHT and DARK mode  

Make the buttons:  
- Start Voting
- End voting
- Hide Poll
- Un-hide Poll/Show poll 

have the same style as the "Invite" button:  
![alt text](image-30.png)

### RECOMMENDATION

Draw the poll state buttons (`.admin-state-btn`: Start voting, End voting, Hide poll, Un-Hide/Show Poll) like Invite (`.invitees-invite-btn`): CrowdPoll tan-light (`--crowdpoll-tan-light`), black text, no border, the same on hover.  
Disabled, they fade to 38% as Invite does, in place of the grey outline.  
One rule at the end of `src/public/admin-card-m3.css` and `src/public/manage-card-m3.css`, so it covers `/admin` and `/manage`, every device (the phone sheets keep only each button's height and padding) and both schemes (the tan and black text are the same in both, 4.5:1 or more per `color-contrast`'s invitee chip test).  
Each button keeps its own height (70% off a phone, 24px on one); Re-attempt screening keeps its outline.  

- Tests: `tests/m3-assets.test.ts` (TWEAK29: the rule in both sheets, after the outlined, hover and disabled rules it overrides).  
  Tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `tasks.md` T063.  

2026-12-08 12:59  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
Tests postponed (Run Tests not ticked): written, not run.  
Artifacts: `tasks.md` (T063 added).  

2026-12-08 12:59  

## TWEAK30 Natural Order Renamed  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Change the label:  
"Natural Order"   
to  
"Order entered above"  

And in the help dialog,  
the heading  
"Natural order"  
to: 
"Order entered in Choices"

### RECOMMENDATION

In `src/public/adminCard.js` and `src/public/manageCard.js` (Choices step):  

- the radio's label "Natural order" becomes "Order entered above" (its description under it is unchanged);  
- the help dialog's heading "Natural order" becomes "Order entered in Choices";  
- the help dialog's line "Here are some examples of Natural Order: " becomes "Here are some examples of Order entered in Choices: ", so the old name is gone from the dialog.  

- Tests: `tests/client-admin-choices-field.test.ts`, `tests/client-admin-info.test.ts` expect the new wording.  
  Tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `README.md`, `tasks.md` T064.  

2026-12-08 13:05  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
Tests postponed (Run Tests not ticked): written, not run.  
Artifacts: `README.md`, `tasks.md` (T064 added).  

2026-12-08 13:05  


## TWEAK31 Un-hide/Show Poll Label Case  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Change the button label:  
"Un-hide/Show Poll"  
to  
"Un-hide/Show poll"  

### RECOMMENDATION

The hidden poll's button label `Un-Hide/Show Poll` becomes `Un-hide/Show poll` in `src/public/adminCard.js` and `src/public/manageCard.js` (its aria-label follows: "Un-hide/Show poll: title").  
Code comments that name the button (TWEAK19, TWEAK29) are left as written.  

- Tests: `tests/client-admin-creator.test.ts` expects the new label.  
  Tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `tasks.md` T065.  

2026-12-08 13:08  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
Tests postponed (Run Tests not ticked): written, not run.  
Artifacts: `tasks.md` (T065 added).  

2026-12-08 13:08  

## TWEAK32 Choices Help Only While Editing  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Only make the help text:  
Enter each Choice" on a new line.  

Only appear when the editor is open:  
![alt text](image-31.png)  

Not when closed:  
![alt text](image-32.png) 

### RECOMMENDATION

In Step 3 (`buildStep3` in `src/public/adminCard.js` and `src/public/manageCard.js`), the Choices field's help line "Enter each Choice on a new line." is given only while the editor is open (`wizard.choicesOpen`);  
with the one-line preview showing, the line is empty.  
An error (a duplicate, or why the choices cannot be published) still takes the line's place in both states, and the "5 / 50 choices" counter stays.  
Opening the editor redraws the step, so the help line appears as it opens.  

- Tests: `tests/client-admin-choices-field.test.ts` (U13): empty help line on the preview; the help line once the editor is open.  
  Tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `tasks.md` T066.  

2026-12-08 13:11  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
Tests postponed (Run Tests not ticked): written, not run.  
Artifacts: `tasks.md` (T066 added).  

2026-12-08 13:11  


## TWEAK33 Read Me Prefix On Voting Notes Panel  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All devices  
all user types  


When the Voting Notes floating panel is shown,  
render the prefix:  
"(?) Read Me: "  
similar to 
"(?) Voting Instructions: "  
is rendered.   

### RECOMMENDATION

In `fillNotesFloat` (`src/public/pollCard.js`), the Voting Notes floating panel's bold label "Voting Notes:" becomes "Read Me:", after the same (?) icon the Voting Instructions panel puts before "Voting Instructions:" (a copy of the card's `.voting-instruction-icon`, already styled for the floating panels).  
The prefix stays on its own line above the notes, which are paragraphs and lists.  
One panel serves every device and user type, so all are covered.  
The panel's accessible name stays "Voting Notes" (its X "Close Voting Notes").  

- Tests: `tests/client-poll-notes.test.ts` (the label and the icon before it), `tests/client-wide-card.test.ts`, `tests/client-phone-card.test.ts` (the label).  
  Tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `README.md`, `tasks.md` T067.  

2026-12-08 13:19  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
Tests postponed (Run Tests not ticked): written, not run.  
Artifacts: `README.md`, `tasks.md` (T067 added).  

2026-12-08 13:19  

## TWEAK34 Read Me Prefix On Card Notes  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The changes from TWEAK33 look great.  

Also add the prefix when the Voting Notes are not in the floating panel.

### RECOMMENDATION

The notes on the card (grid, phone and maximized: one markup in `src/public/pollCard.js`) open with "(?) Read Me:" too:  
a `.poll-notes-prefix` (the same (?) icon and a bold "Read Me:") before `.poll-notes-body`, in the two-line notes box.  
The body is drawn inline (`src/public/pollCard-m3.css`), so the notes run on after the prefix on its first line, as the instructions run on after "(?) Voting Instructions:";  
the preview HTML is inline (line breaks only), so the two-line clamp, the ellipsis and read more work as before.  
The notes' own HTML is unchanged (the prefix is in the markup, not in the notes).  

- Tests: `tests/client-poll-notes.test.ts` (the prefix, its icon and label before the body, the text "Read Me: Bring a plate", the inline body rule).  
  Tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `README.md`, `tasks.md` T068.  

2026-12-08 13:30  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
Tests postponed (Run Tests not ticked): written, not run.  
Artifacts: `README.md`, `tasks.md` (T068 added).  

2026-12-08 13:30  

## TWEAK35 Outside Press Closes Floating Panel  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Whenever a floating panel is shown,  
clicking outside the panel will also close it.  

### RECOMMENDATION

One `pointerdown` listener on the document (capture phase, `src/public/pollCard.js`), beside `openFloatClose`, the close function of the one floating panel open on the page:  
a press anywhere outside `.voting-instruction-float` / `.add-own-float` calls it, so the Voting Instructions, Voting Notes and Add your own choice panels close as with their X (Add your own choice empties, as on its X).  
A press inside the panel (its text, X or a drag) is left to the panel.  
The capture phase sees presses that a card's own handlers stop.  
Pressing the line that opened the panel closes it and the click then opens it again, so it stays open.  
Not changed: the instructions panel shown on the creator's own unpublished poll, which is not one of the page's open panels (`openFloatClose`) and keeps its own close.  

- Tests: `tests/client-poll-notes.test.ts` (a press inside the Voting Notes panel keeps it; one on the page closes it).  
  Tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `tasks.md` T069.  

2026-12-08 13:39  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
Tests postponed (Run Tests not ticked): written, not run.  
Artifacts: `tasks.md` (T069 added).  

2026-12-08 13:39  


## TWEAK36 Notes Panel Text On The Prefix Line  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Start the Notes on the same line as the prefix:  
![alt text](image-34.png)  

Just as done for the Voting Instructions:  
![alt text](image-35.png) 

### RECOMMENDATION

In the Voting Notes floating panel, the notes start on the line of the `(?) Read Me:` prefix and run on after it, as the instructions run on after `(?) Voting Instructions:`:  

- `src/public/pollCard-m3.css`: `.poll-notes-float .poll-notes-float-body` is `display:inline` (was a block with `margin-top:4px`);  
  the notes keep their own face and line spacing.  
- `src/public/pollCard.js` (`fillNotesFloat`): a space after the `Read Me:` label.  

The notes' HTML holds only inline marks and line breaks (`src/polls/notes.ts`), so the blank lines between paragraphs stay as written.  

- Tests: `tests/client-poll-notes.test.ts` (the space after the label, the inline body rule with no top margin);  
  tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `tasks.md` T070.  

2026-12-08 13:41  

### ACCEPTED RECOMMENDATION

Implemented as recommended in `src/public/pollCard-m3.css` and `src/public/pollCard.js`.  
Tests: `tests/client-poll-notes.test.ts` updated;  
tests postponed (Run Tests not ticked); not run.  
Artifacts: `tasks.md` (T070 added).  

2026-12-08 13:41  

## TWEAK37 Outside Press Only Closes The Panel  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A followup to TWEAK35,  

I don't know if this is possible,  

I would like a click outside the floating panel to just close the panel,  
and not trigger any actions of what is clicked.  

After the floating panel is closed,  
then the user can click anything with the usual action taken.      

For example, if a bar is clicked below the floating panel,  
the Poll Card doesn't go to the Voting face.

### RECOMMENDATION

It is possible: the page's own `pointerdown` listener (TWEAK35, capture phase, `src/public/pollCard.js`) sees the press before anything under it.  
When that press closes the open floating panel:  

- it is stopped there (`stopPropagation`), so no handler under it sees it (a card's press lift, for one);  
- the `click` it ends in is dropped by a capture `click` listener (`preventDefault` and `stopPropagation`), so a bar does not turn the card to its Voting face, and a link or button does nothing;  
- the next press acts as usual.  

The flag is cleared by the next press or any key press, so a press that ended in a drag, with no click, never swallows a later click or Enter.  
A press inside a panel is untouched.  
Pressing the line that opened the panel now just closes it (TWEAK35 reopened it).  

- Tests: `tests/client-poll-notes.test.ts` (the closing press and its click reach nothing under them; the next press and click do);  
  tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `tasks.md` T071.  

2026-12-08 13:48  

### ACCEPTED RECOMMENDATION

Implemented as recommended in `src/public/pollCard.js`.  
Tests: `tests/client-poll-notes.test.ts` (one added);  
tests postponed (Run Tests not ticked); not run.  
Artifacts: `tasks.md` (T071 added).  

2026-12-08 13:48  

## TWEAK38 Voting Notes Limit 400  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Increase the editor enforced limit on Voting Notes from 300 to 400. 

As currently is implemented, if the poll record has longer instructions, the entire instructions will be rendered.  
Only in the editor is the limit enforced. 

### RECOMMENDATION

Raise `NOTES_MAX` from 300 to 400 in its two definitions, kept equal by `tests/field-limits.test.ts`:  

- `src/public/notesEditor.js`: the editor's counter (`n / 400`) and its disabled Done above it;  
- `src/polls/notes.ts`: the save check in `src/polls/service.ts` (`Notes must be at most 400 characters.`) and `devScripts/populate/populate-poll.ts`, which read it.  

The server checks the limit as well as the editor, on save only, so the two must move together;  
a poll that already holds longer notes is still drawn whole, as before.  
`NOTES_PREVIEW_CHARS` (the card's 300-character preview) is a separate limit and stays 300.  

- Tests: `tests/field-limits.test.ts`, `tests/poll-notes.test.ts` (400 saved, 401 refused), `tests/populate-poll.test.ts`, `tests/client-notes-editor.test.ts` (`401 / 400` disables Done), `tests/client-admin-wizard.test.ts` (`19 / 400`);  
  tests postponed (Run Tests not ticked): written, not run;  
  `npx tsc --noEmit` passes.  
- Artifacts: `tasks.md` T072.  

2026-12-08 13:50  

### ACCEPTED RECOMMENDATION

Implemented as recommended in `src/polls/notes.ts` and `src/public/notesEditor.js`.  
Tests: the five files above updated;  
tests postponed (Run Tests not ticked); not run.  
Artifacts: `tasks.md` (T072 added).  

2026-12-08 13:50  


## TWEAK39 Notes Save Refused At 300  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

In the screenshot below,  
is the warning (highlighted by the red rectangle)  
what you were referring to when you wrote,  
"`NOTES_PREVIEW_CHARS` (the card's 300-character preview) is a separate limit and stays 300. "  

This is preventing me from saving the changes,  
even though the editor allowed me to enter up to 400 characters.

![alt text](image-36.png)

### RECOMMENDATION

No, that warning is not `NOTES_PREVIEW_CHARS`.  
The preview limit only cuts what the card shows (the first 300 characters, then `read more...`);  
it never refuses a save.  

The warning is the server's save check, `validateFieldLength(body.notes, NOTES_MAX, "Notes")` in `src/polls/service.ts`, whose message is built from `NOTES_MAX`.  
In the code `NOTES_MAX` is 400 (TWEAK38, `src/polls/notes.ts`), so a server running that code says `Notes must be at most 400 characters.` and accepts 400.  
The message says 300 because the running server was started before TWEAK38:  

- `.vscode/launch.json` (`Debug server`) runs `npx tsx src/server.ts` without watch, so a change to server code takes effect only after a restart;  
- the browser, though, loads `src/public/notesEditor.js` fresh, so the editor already allowed 400.  

Fix: restart the dev server.  
No code change;  
`tests/poll-notes.test.ts` already asserts that the server saves 400 characters and refuses 401 (TWEAK38).  

2026-12-08 13:58  

### ACCEPTED RECOMMENDATION

Resolved without a code change: the server must be restarted to load `NOTES_MAX = 400`.  
Tests: none added (the server's 400 limit is asserted by TWEAK38's tests, not run).  
Artifacts: none needed.  

2026-12-08 13:58  

## TWEAK40 Choices Done Bar Over The Text  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

While testing I discovered something strange:  

![alt text](image-37.png)  

In the Choices editor,   
the "Done" button is rendered within the text.  

### RECOMMENDATION

The Done bar (`.notes-editor-bar`) is `position:sticky` with `top:var(--fixed-chrome-height,0px)` in `src/public/admin-card-m3.css` and `src/public/manage-card-m3.css`, so it stays under the site header while the page scrolls.  
On a phone the card is in the card dialog (POLL-CARD-MODAL), which scrolls the card itself and already starts below the header;  
there the same offset holds the bar a header's height below the dialog's top, part way down the list, over the choices.  

- `src/public/card-dialog-m3.css`: `.card-dialog .poll-admin-card .notes-editor-bar{ top:0; }`, so in the dialog the bar sticks to the dialog's top;  
  it covers the Voting Notes editor too, whose bar is the same.  
  Off a phone (no dialog) nothing changes.  

- Tests: `tests/m3-assets.test.ts` (the dialog's rule, and the cards' own offset kept);  
  tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `tasks.md` T073.  

2026-12-08 14:18  

### ACCEPTED RECOMMENDATION

Implemented as recommended in `src/public/card-dialog-m3.css`.  
Tests: `tests/m3-assets.test.ts` (one added);  
tests postponed (Run Tests not ticked); not run.  
Artifacts: `tasks.md` (T073 added).  

2026-12-08 14:18  

## TWEAK41 Second Choices Done Row On Phones  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

As a followup to TWEAK40,  
For phone devices,  
add a "Done" button row to the bottom of the Choices editor, as well.  
Place it below the line "Enter each Choice on a new line."  

### RECOMMENDATION

While the Choices editor is open, a second `Done` row sits under the field's help line `Enter each Choice on a new line.` (and its counter), on phones only:  

- `src/public/adminCard.js`, `src/public/manageCard.js`: `buildChoicesBar` takes an optional row class;  
  `buildStep3` appends `buildChoicesBar("choices-done-row")` to the field after its help line, the same `Done` with the same action (close the list, redraw, focus the preview).  
- `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`: `.choices-done-row` hidden off a phone;  
  `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css` (640px and under): a flex row, `Done` at the right, padded as the top bar.  
- It is not sticky (the top bar is);  
  it is not a `.notes-editor-bar`, so the top bar's rules and tests stay as they are.  

- Tests: `tests/client-admin-choices-field.test.ts` (the row after the help line, its one `Done`, which keeps the typed list and closes the editor), `tests/m3-assets.test.ts` (hidden off a phone, a row on one);  
  tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `tasks.md` T074.  

2026-12-08 14:19  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
Tests: two added (`tests/client-admin-choices-field.test.ts`, `tests/m3-assets.test.ts`);  
tests postponed (Run Tests not ticked); not run.  
Artifacts: `tasks.md` (T074 added).  

2026-12-08 14:19  



## TWEAK42 Choice Capitalized In Voting Instructions  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Please make a small change to the text that is generated for the "Voting Instructions".  

Anywhere the text refers to a "choice" (with lower-case "c"),  
change it to "Choice" (with capital "C"). 
Also for "choices", plural. 

For example:  
```
Voting Instructions:
Select one or more of the 34 choices.
Then click "Cast this vote".
You may select more than one choice.
``` 

becomes:  
```
Voting Instructions:
Select one or more of the 34 Choices.
Then click "Cast this vote".
You may select more than one Choice.
```

### RECOMMENDATION

Every line of the Voting Instructions that names a choice is written by one function, `votingHowLine` in `src/public/pollCard.js`;  
its string literals now write `Choice` and `Choices` (11 places), e.g. `Select one or more of the 34 Choices.`, `You may select more than one Choice.`, `select a Choice`, `one of the other Choices`.  
Only the text it writes changed: `poll.choices`, `choiceMode` and the comments are untouched, and the bold phrases (`INSTRUCTION_BOLD`) match in any case, so they stay bold.  
Other wording (`Add your own choice`, `Show all 34 choices`, the wizard) is not Voting Instructions and is unchanged.  

- `devScripts/VOTING-INSTRUCTIONS.md` regenerated with `npm run voting-instructions` (190 instructions, only `choice`/`Choice` differs);  
  `devScripts/COLOR-CONTRAST.md` quotes the hint as `You may select more than one Choice.`.  
- Tests: the expected instruction text in `tests/client-voting-instruction.test.ts`, `tests/client-maximized.test.ts`, `tests/client-wide-card.test.ts` and `tests/voting-instructions-script.test.ts` (41 places);  
  tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `tasks.md` T075.  

2026-12-08 14:22  

### ACCEPTED RECOMMENDATION

Implemented as recommended in `src/public/pollCard.js`;  
`devScripts/VOTING-INSTRUCTIONS.md` regenerated.  
Tests: four files updated;  
tests postponed (Run Tests not ticked); not run.  
Artifacts: `tasks.md` (T075 added).  

2026-12-08 14:22  


## TWEAK43 Bottom Choices Done Row Tinted  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-38.png) 

### RECOMMENDATION

The phone's second `Done` row under the Choices help line (TWEAK41, `.choices-done-row`) takes the top bar's background, `--crowdpoll-color-light-control`, and its text colour, `--crowdpoll-color-on-light-control`, in both schemes;  
its rounded corners are at the bottom, where the top bar's are at the top.  
One rule in `src/public/phone-admin-m3.css` and `src/public/phone-manage-m3.css`, after the row's layout rule;  
off a phone the row stays hidden.  
The pair is the top bar's, so its contrast is already held.  

- Tests: `tests/m3-assets.test.ts` (the tint rule on both phone sheets, and the top bar's same colours);  
  tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `tasks.md` T076.  

2026-12-08 14:26  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
Tests: `tests/m3-assets.test.ts` (one added);  
tests postponed (Run Tests not ticked); not run.  
Artifacts: `tasks.md` (T076 added).  

2026-12-08 14:26  


## TWEAK44 Poll List Title In Card Subtitle Face  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All devices  
all user types  

On the zebra-striped Poll list,  
render the title and subtitle using:  

  --crowdpoll-card-subtitle-font
  --crowdpoll-card-subtitle-weight
  --crowdpoll-card-subtitle-tracking

![alt text](image-39.png)  

### RECOMMENDATION

On the zebra-striped poll list (`/admin` and `/manage`), the title and subtitle (`.admin-result-title`, `.admin-result-subtitle`) take a poll card's subtitle face:  
`font-family:var(--crowdpoll-card-subtitle-font)`, `font-weight:var(--crowdpoll-card-subtitle-weight)` and `letter-spacing:var(--crowdpoll-card-subtitle-tracking)` (`src/public/m3-tokens.css`).  

- One rule in `src/public/admin-search-m3.css` and `src/public/manage-search-m3.css`, after the list's own weights, so it replaces the title's `title-medium` weight, the subtitle's `body-large` weight and their tracking;  
  sizes, line heights and the alternate rows' text colour are unchanged.  
- Every device and user type: the phone sheets set only size and line height for these, so they keep the new face.  

- Tests: `tests/m3-assets.test.ts` (the rule on both sheets, after the weights it replaces, and the three tokens defined);  
  tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `tasks.md` T077.  

2026-12-08 14:30  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
Tests: `tests/m3-assets.test.ts` (one added);  
tests postponed (Run Tests not ticked); not run.  
Artifacts: `tasks.md` (T077 added).  

2026-12-08 14:30  

## TWEAK45 Poll List Title And Subtitle Sizes  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A followup to TWEAK44: 

For the Title:   
set the font-size to: 
--md-sys-typescale-label-large-size  

set the font-weight to 400  


For the Subtitle:   
set the font-size to: 
--md-sys-typescale-body-small-size

set the font-weight to 300  

### RECOMMENDATION

After TWEAK44's rule in `src/public/admin-search-m3.css` and `src/public/manage-search-m3.css`:  

- `.admin-result-title`: `font-size:var(--md-sys-typescale-label-large-size)`, `font-weight:400`, with the matching `--md-sys-typescale-label-large-line-height`;  
- `.admin-result-subtitle`: `font-size:var(--md-sys-typescale-body-small-size)`, `font-weight:300`, with the matching `--md-sys-typescale-body-small-line-height`.  

The weights replace the card subtitle weight (250) TWEAK44 set;  
its font family and tracking stay.  
Each size takes its own line height, since the list's `body-large` line height (24px) would leave wide gaps under the smaller text.  
On every device, as TWEAK44:  
`src/public/phone-admin-m3.css` and `src/public/phone-manage-m3.css` no longer size the title and subtitle (they were in the phone's `label-small` group, which still sizes the row's other text);  
on a phone the two tokens are larger (`label-large` 18px, `body-small` 15px).  

- Tests: `tests/m3-assets.test.ts` (both rules after TWEAK44's, their weights, and no phone size for them);  
  tests postponed (Run Tests not ticked): written, not run.  
- Artifacts: `tasks.md` T078.  

2026-12-08 14:44  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
Tests: `tests/m3-assets.test.ts` (one added);  
tests postponed (Run Tests not ticked); not run.  
Artifacts: `tasks.md` (T078 added).  

2026-12-08 14:44  

## TWEAK46 Voting Notes Line In The Labels Font  
[ ] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All user types  
all devices  
all viewport sizes:  


![alt text](image-41.png)

### RECOMMENDATION

2026-12-08 17:01  

- The `Voting Notes:` line of the creator's poll card summary was kept out of the labels font on purpose (TWEAK211's `:not(.wizard-summary-notes)`), so it fell back to the body font while the sharing paragraph below it used `--crowdpoll-branding-labels-font`.  
- Drop that exception in `admin-card-m3.css` and `manage-card-m3.css`, so the notes line takes the labels font like every other summary sentence.  
  Its size, colour and one-line ellipsis are already the same as the paragraph's, so only the typeface changes.  
- This applies on every device and viewport size, for every user type, since the phone sheets do not set a typeface for the summary.  

### ACCEPTED RECOMMENDATION

2026-12-08 17:01  

- Implemented as recommended, picked from the candidate list (Ready for Implementation was not ticked).  
- `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`: the rule is now `.poll-admin-card .wizard-summary-text{ font-family:var(--crowdpoll-branding-labels-font); }`.  
- `tests/phone-sheets.test.ts`: the TWEAK211 test now expects the rule without the exception, and that no `:not(.wizard-summary-notes)` remains.  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T079.  

## TWEAK47 Link Preview Message Line And Type Off Phones  
[ ] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For viewport larger than 640-px:

![alt text](image-44.png)

### RECOMMENDATION

2026-12-08 17:18  

- Wider than 640px, Step 1's Link Preview Message showed its text in Body Large in the default font, with only the field's line below it.  
  On a phone it is in the labels font at `max(16px, body-medium)`, 24px lines, with 8px above and below.  
- Add a rule to `admin-card-m3.css` and `manage-card-m3.css`, inside `@media not all and (max-width: 640px)`, that gives the message (shown and being edited) the phone's type and spacing.  
- Draw a 1px line above the shown message in the colour of the field's line below (`inset 0 1px 0 var(--md-sys-color-on-surface)`).  
- Phones and the Custom Email Message are unchanged.  

### ACCEPTED RECOMMENDATION

2026-12-08 17:18  

- Implemented as recommended, picked from the candidate list (Ready for Implementation was not ticked).  
- `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`: the TWEAK47 block at the end of each sheet.  
- `tests/m3-assets.test.ts`: 1 test, for both sheets.  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T080.  

## TWEAK48 Copy Manual Admin CSS Edits To Manage  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I have made manual changes to 
admin-card-m3.css 
manage-card-m3.css  
phone-admin-m3.css  
phone-manage-m3.css   

And my mistake has been not making the corresponding changes in the other related CSS files.  

Please check the diffeences between the  
manage and admin versions.

### RECOMMENDATION

2026-12-08 17:36  

- The uncommitted hand edits are all in the /admin sheets; `manage-card-m3.css` and `phone-manage-m3.css` had none of them:  
  - `admin-card-m3.css`: the typed fields at `18px` (the shorthand `font:400 17px/1.4 …` split into `font-weight`, `font-size:18px`, `line-height:1.4`, `font-family`);  
  - `admin-card-m3.css`: TWEAK47's Link Preview Message at `max(14px, var(--md-sys-typescale-body-small-size))` on `16px` lines;  
  - `phone-admin-m3.css`: the typed fields, previews, editor and date inputs on `16px` lines instead of `24px`.  
- Copy the three to the /manage sheets.  
- Leave the other differences between the twins alone: each is labelled with its own tweak (TWEAK200, TWEAK213, TWEAK228, TWEAK239, TWEAK247, TWEAK275, TWEAK278, TWEAK288, TWEAK291) and is meant.  
- Bring TWEAK47's comment and the tests that pinned the old values into line.  

### ACCEPTED RECOMMENDATION

2026-12-08 17:36  

- Implemented as recommended.  
- `src/public/manage-card-m3.css`: the typed fields at `18px`; TWEAK47's size and lines as on /admin.  
- `src/public/phone-manage-m3.css`: the typed fields on `16px` lines.  
- `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`: TWEAK47's comment now states the size and lines in use.  
- Tests updated: `tests/m3-assets.test.ts` (TWEAK47's values), `tests/phone-sheets.test.ts` (16px lines, both phone sheets), `tests/poll-card-assets.test.ts` (18px, both card sheets).  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T081.  

## TWEAK49 Link Preview Message Line On Phones  
[ ] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For all user types  

Render a line above the Link Preview message field 
for 640px and less,  
just as for greater than 640px

![alt text](image-45.png)

### RECOMMENDATION

2026-12-08 17:41  

- TWEAK47 drew the line above the Link Preview Message inside `@media not all and (max-width: 640px)`, so phones had none.  
- Move that `box-shadow` out of the media query into its own rule in `admin-card-m3.css` and `manage-card-m3.css`, so every device draws it, for every user type.  
- The message's type and spacing stay as they are on each side of 640px.  

### ACCEPTED RECOMMENDATION

2026-12-08 17:41  

- Implemented as recommended, picked from the candidate list.  
- `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`: `.poll-admin-card .m3-field--link-preview .wizard-notes-preview{ box-shadow:inset 0 1px 0 var(--md-sys-color-on-surface); }` after the TWEAK47 block, outside the media query.  
- `tests/m3-assets.test.ts`: the TWEAK47 test checks the line is outside the media query.  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T082.  

## TWEAK50 Custom Email Message Styled As Link Preview Message  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Style the  
Custom Email Message field 
exactly like the
Link Preview Message field,  
including the line above the field.

### RECOMMENDATION

2026-12-08 17:48  

- The two fields already share the help above the field and the counter below it (TWEAK282), and on phones the 8px above and below (TWEAK286).  
- They differed in two places:  
  - wider than a phone, TWEAK47's type and spacing and TWEAK49's line above were written for `.m3-field--link-preview` only;  
  - on phones, TWEAK289 and TWEAK290 made the Custom Email Message taller (`min-height:30px`) with its text at the bottom.  
- Write the TWEAK47 and TWEAK49 rules for `:is(.m3-field--link-preview, .m3-field--email-message)` in `admin-card-m3.css` and `manage-card-m3.css`.  
- Remove the TWEAK289 and TWEAK290 rules from `phone-admin-m3.css` and `phone-manage-m3.css`.  
- Only the content still differs: the label, the help text and the limit (`100` and `1000`).  

### ACCEPTED RECOMMENDATION

2026-12-08 17:48  

- Implemented as recommended.  
- `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`: the TWEAK47 and TWEAK49 rules cover both fields.  
- `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`: the TWEAK289 and TWEAK290 rules removed, a comment left in their place.  
- Tests updated: `tests/m3-assets.test.ts` (both fields), `tests/phone-sheets.test.ts` (no phone rule of the Custom Email Message's own).  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T083.  

## TWEAK51 Link Preview Message On Manage Styled As Custom Email Message  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I can't figure by looking at the CSS  
why on viewports > 640px  
the Link Pfeview Message field   
![alt text](image-47.png)

differs from the Custom Email Message field  
![alt text](image-46.png)    

Please ensure that for all size  
and Manage user vs Admin users  
both fields  
are styled the same,  
including the line above the field.

### RECOMMENDATION

2026-12-08 18:07  

- Why they differ: on /manage the Link Preview Message is not the rich text field /admin uses.  
  TWEAK213 (VOTING-FACE-INSTRUCTIONS) made it a plain text area for regular users (`m3LinkPreviewField` in `manageCard.js`: no heading bar, Done or B I U).  
  The TWEAK47 to TWEAK50 rules style `.wizard-notes-preview` and `.notes-editor-text`, the rich field's parts, so they never reach that text area.  
  It keeps the general `.m3-field-input` style instead: `18px` on `1.4` lines, growing to its whole text, with no line above.  
- The Custom Email Message is a rich text field on both pages, and the Link Preview Message is one on /admin, so those three already match.  

Options:  

- **A (recommended): style the /manage text area like the rich field's preview.**  
  In `manage-card-m3.css`, give `.m3-field--link-preview .m3-field-input` the labels font, `max(14px, Body Small)` on `16px` lines and `8px` above and below wider than a phone, and the line above on every device.  
  On phones the text area already takes the phone's typed-field size and lines (TWEAK48), so only the line is added there.  
  Regular users keep the plain text area TWEAK213 chose.  
  It still grows to show the whole message where the rich preview stops at two lines, which suits a 100-character limit.  
- **B: give /manage the rich text field /admin uses.**  
  Replace `m3LinkPreviewField()` with the same `m3RichTextField({...})` call as `adminCard.js`, undoing TWEAK213.  
  Every TWEAK47 to TWEAK50 rule then applies as is, but regular users get the B I U editor with its Done bar.  
  The TWEAK213 test in `tests/client-admin-creator.test.ts` would be rewritten.  

### ACCEPTED RECOMMENDATION

2026-12-08 18:09  

- Option A, chosen by the developer.  
- `src/public/manage-card-m3.css`: a TWEAK51 block at the end of the sheet.  
  - Wider than a phone, `.m3-field--link-preview .m3-field-input` has `min-height:24px`, `padding-block:8px`, the labels font, `max(14px, var(--md-sys-typescale-body-small-size))` and `16px` lines.  
  - On every device it has the line above, `box-shadow:inset 0 1px 0 var(--md-sys-color-on-surface)`.  
- On phones the text area already has the phone's typed-field size and lines (TWEAK48) and `min-height:40px; padding-block:8px`, the rich preview's 24px plus 8px above and below.  
- Regular users keep the plain text area (TWEAK213).  
  It still grows to show the whole message.  
- `tests/m3-assets.test.ts`: 1 test.  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T084.  

## TWEAK52 Voting Notes Styled As Custom Email Message  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Now, make the Voting Notes field  
is the same as the Custom Email Message field
as all sizes and
and Manage user vs Admin users  
including the line above the field

### RECOMMENDATION

2026-12-08 18:12  

- The Voting Notes (Step 2) are the same rich text field as the Custom Email Message, on /admin and /manage alike, but styled apart from it in three ways:  
  - their help sat below the field beside the counter; the Custom Email Message's sits under its label (`supportAbove`, TWEAK282);  
  - wider than a phone they were `17px` on `1.4` lines (TWEAK279), then `1.2` lines on every device (TWEAK324);  
  - they were not in the TWEAK47 to TWEAK50 rules (type, `8px` above and below, the line above).  
- Pass `supportAbove: true` for the Voting Notes in `adminCard.js` and `manageCard.js`.  
- Add `.m3-field--poll-notes` to the TWEAK47 to TWEAK50 selectors in both card sheets.  
- Remove the TWEAK279 `17px` rule and the TWEAK324 `1.2` rule, which would otherwise override them.  
- On phones the field then takes the same `.m3-field--support-above` spacing and typed-field size and lines as the Custom Email Message.  
- The Voting Notes keep their own content: the info button, the help text and the `400` limit.  

### ACCEPTED RECOMMENDATION

2026-12-08 18:12  

- Implemented as recommended.  
- `src/public/adminCard.js`, `src/public/manageCard.js`: `supportAbove: true` in `m3NotesField`.  
- `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`: `.m3-field--poll-notes` in the three TWEAK47 to TWEAK50 rules; the TWEAK279 `17px` and TWEAK324 `1.2` rules removed, a comment left in their place.  
- Tests updated: `tests/m3-assets.test.ts`, `tests/poll-card-assets.test.ts`, `tests/phone-sheets.test.ts`, `tests/client-admin-wizard.test.ts` (the help under the label).  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T085.  

## TWEAK53 Link Preview Message Not Clickable On Manage  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The Link Preview Message is no longer clickable  
for Manage users.

### CLARIFICATIONS

2026-12-08 18:16  

- What was found: on /manage the Link Preview Message is a plain text area (TWEAK213), not the rich field.  
  No rule from TWEAK47 to TWEAK52 sets `pointer-events`, covers it or disables it.  
  TWEAK51 only gave it a type, `8px` above and below and a line above.  
  The summary's `A Link Preview Message has been entered` link is coded the same on both pages.  
- Q1: Which one does not respond?  
  - a) In Step 1, clicking the message's text area does not place the cursor, so you cannot type.  
  - b) In the poll's summary, `A Link Preview Message has been entered` does not open Step 1.  
  - c) Something else (please say what).  
- Q2: At which screen width: wider than 640px, a phone, or both?  
- Q3: Where: on Digital Ocean (the release with tweaks 26 to 45) or on your local server with today's uncommitted changes?  
  If both, please say whether it worked on Digital Ocean.  
- Answers:  
  - Q1: on /manage it is a text field, but a rich field on /admin.  
  - Q2: both.  
  - Q3: local server.  

### RECOMMENDATION

2026-12-08 18:23  

- Read from the answers: the field should be the rich text field on /manage too, its preview clicked to open the editor, as on /admin; that is TWEAK51's option B.  
- In `manageCard.js`, replace `m3LinkPreviewField()` with the same `m3RichTextField({...})` call as `adminCard.js`, and remove the text area's code (`LINK_PREVIEW_MAX`, `plainRuns`, `plainOfStored`, `m3LinkPreviewField`).  
  This undoes TWEAK213: regular users get the B I U editor and its Done bar for this message.  
- Remove the rules written for the text area, now unused: TWEAK51's block and the TWEAK213 and TWEAK228 rules in `manage-card-m3.css`, and the `.m3-field--link-preview .m3-field-input` rule in `phone-manage-m3.css`.  
  The TWEAK47 to TWEAK52 rules then style it as on /admin.  

### ACCEPTED RECOMMENDATION

2026-12-08 18:23  

- Implemented as recommended.  
- `src/public/manageCard.js`: the rich text field for the Link Preview Message; the text area's code removed.  
- `src/public/manage-card-m3.css`, `src/public/phone-manage-m3.css`: the text area's rules removed (TWEAK51, TWEAK213, TWEAK228 and the phone rule).  
- Tests updated: `tests/client-admin-creator.test.ts` (the TWEAK213 and TWEAK228 tests now check the rich field on both pages and that no text-area rule is left), `tests/phone-sheets.test.ts`, `tests/m3-assets.test.ts` (TWEAK51's test).  
  Tests written, not run (Run Tests not ticked); `npx tsc --noEmit` passes.  
- `tasks.md`: T086.  

## TWEAK54 Manage Styled Exactly As Admin  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I can't think of any styling differences between the Manage users UI/UX  
and the Admin users UI/UX.  
I think it is just some features aren't available to Manage users compared to Admin users.  

Please check if there are any styling differences.

### RECOMMENDATION

2026-12-08 18:27  

- The two pages load matching sheets: `admin.css`/`manage.css`, `admin-card-m3.css`/`manage-card-m3.css`, `admin-search-m3.css`/`manage-search-m3.css`, `phone-admin-m3.css`/`phone-manage-m3.css`.  
  Compared with their comments ignored, the search sheets were identical; the others differed in these rules:  
  - on a phone, the toolbar and view tabs: /admin `min-height:30px`, tabs `48px`, bar margin `-6px 0 10px` (TWEAK278); /manage `64px`, `64px`, `0 0 16px`;  
  - on a phone, the summary lines: /admin `24px`, /manage `18px` (TWEAK238), so /manage also had `6px` above Copy poll link (TWEAK288);  
  - on a phone, /manage's help lines at three quarters of their line spacing (TWEAK238); /admin's at full spacing;  
  - `.m3-field-support`: `margin: 0 0 8px 0` in `admin.css`, `margin: 0` in `manage.css`;  
  - two rules for /manage's old Link Preview text area (TWEAK213, TWEAK228), now in `admin-card-m3.css` only and unused since TWEAK53.  
- The toolbar and view tab rules of TWEAK247 and TWEAK275, copied by hand into both card sheets, were already alike.  
- Make /manage match /admin, the sheets the developer edits first, and drop the two unused text-area rules.  
  The pages then differ only in what they offer (features), not in how it looks.  

### ACCEPTED RECOMMENDATION

2026-12-08 18:27  

- Implemented as recommended.  
- `src/public/phone-manage-m3.css`: the toolbar and tabs as /admin's, `24px` summary lines, the TWEAK288 margin and TWEAK238 help line spacing removed.  
- `src/public/manage.css`: `.m3-field-support { margin: 0 0 8px 0; … }`.  
- `src/public/admin-card-m3.css`: the two text-area rules removed.  
- Ignoring comments, each pair of sheets is now identical.  
- Tests updated: `tests/phone-sheets.test.ts` (TWEAK278, TWEAK238, TWEAK288), `tests/poll-card-assets.test.ts` (TWEAK247's toolbar, TWEAK275, TWEAK247's tabs, which the hand copies had made stale), `tests/client-admin-creator.test.ts`.  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T087.  

## TWEAK55 Choices Preview Line Height On Phones  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For all user types  
viewports 640px and less  

Please increase the line-height slightly  
of the Choice preview field:  

![alt text](image-48.png)

### RECOMMENDATION

2026-12-08 18:38  

- On a phone the Choices preview (Step 3) shares the typed fields' rule: `max(16px, Body Medium)` on `18px` lines, set by hand on both phone sheets since TWEAK48's `16px`.  
- Give it `line-height:20px` in its own phone rule (`.wizard-choices-preview{ min-height:48px; … }`) in `phone-admin-m3.css` and `phone-manage-m3.css`, so its lines sit a little further apart while the other typed fields keep `18px`.  
- Bring TWEAK48's comment in `phone-manage-m3.css` and its test up to the hand-set `18px`.  

### ACCEPTED RECOMMENDATION

2026-12-08 18:38  

- Implemented as recommended.  
- `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`: `.poll-admin-card .wizard-choices-preview{ min-height:48px; line-height:20px; }`.  
- `tests/phone-sheets.test.ts`: 1 test added; TWEAK48's typed-field test now expects `18px` lines.  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T088.  

## TWEAK56 Device Events Switched Off In Production  
[x] Ready for Implementation  
[-] Resolved (manually)  
[ ] Run Tests  

The app has been deployed and 
a couple testers are currently reviewing it.  

I noticed that the "device-events" table is not getting new records.  

Is there a flag that turns this on?  

### RECOMMENDATION

2026-12-08 19:29  

- Yes: `ENV_DEVICE_EVENTS_ENABLED`.  
  `false`, the default, records nothing; `true` records a device fingerprint at each login and vote, once the current Terms are accepted (`.claude/rules/environment.md`).  
- Production sets it off: `infra/app.tf` has `ENV_DEVICE_EVENTS_ENABLED = "false"` in the web service's settings.  
- The other half is ready: `ENV_DEVICE_EVENTS_KEY` comes from `device_events_key` in `infra/secrets.auto.tfvars`, which holds a 64-character key (32 needed).  
  `privacy.html` already describes the device evidence (`#device-evidence`).  
- It is read at run time only (`web_run_time_settings`), so turning it on needs a `terraform apply`, which also restarts the app; no code change.  

Options:  

- **A: turn it on in production.**  
  I change the line in `infra/app.tf` to `"true"`; you run `./devScripts/terraform.ps1 plan`, check that `ENV_DEVICE_EVENTS_ENABLED` is the only setting that changes (besides the secrets the plan always lists), then `./devScripts/terraform.ps1 apply`.  
  Records start with each tester's next login or vote; nothing is recorded for what they did before.  
- **B: leave it off.**  
  Nothing changes; this tweak records the answer.  

### ACCEPTED RECOMMENDATION

2026-12-08 20:10  

- Option A, made by the developer: `infra/app.tf` sets `ENV_DEVICE_EVENTS_ENABLED = "true"`, and `terraform apply` ran (state saved 19:55).  
- Verified: the line reads `"true"`; `infra/app.tf` is changed and not yet committed.  
- From the next login or vote of each tester who has accepted the current Terms, `device_events` gets its records.  
- `tasks.md`: T089.  

## TWEAK57 CreatePoll Brand Mark Sample  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


I want to experiment with making 
"Create Poll"  
a Brand mark  

Please render a sample SVG 
the 
"CrowdPoll"   
in the logo,  
except with the words
"CreatePoll"

### RECOMMENDATION

2026-12-08 20:13  

- The wordmark (`.brand-wordmark` in `src/public/app.js`) is drawn as outlines, not text, so the missing letters `e`, `a`, `t` must be drawn to match.  
- Its letters are Oswald 700 (committed as `src/public/fonts/oswald-latin.woff2`): fitted against `Crowd`, scale `0.3085`, slant `0.19` (about 11°), tracking `-24`, every letter edge within about 2 units of 1,000.  
- Build the sample from the wordmark's own `C`, `r` and red `Poll`, with `eate` set in Oswald by that fit, and `Poll` moved along by the difference (27.8 units).  
  `.vote` and `™` are left out, as asked ("CreatePoll").  
- A sample only: nothing on the site changes.  

### ACCEPTED RECOMMENDATION

2026-12-08 20:13  

- Implemented as recommended.  
- `specs/20261206-110940-LOGIN-VERIFICATION-CODE/createpoll-brand-mark-sample.svg`: the sample, in the wordmark's colours (`#006120`, `#EC0606`), which the site's `.brand svg` rules recolour for the dark scheme if it is placed in the header.  
- `createpoll-brand-mark-preview.png`: the wordmark above the sample, at the same height.  
  ![CreatePoll preview](createpoll-brand-mark-preview.png)  
- No tests: nothing in the app changed.  
- `tasks.md`: T090.  

## TWEAK58 CreatePoll Mark In The Header  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Looks great.

In the header  
all devices  
all viewport sizes  

Let's try replaceing the 
"Create Poll" in the header  
with the SVG you jsut made.  

Make it half the height as the "CrowdPoll" logo.  

Then let me know how much the User Name space  
needed to be reduced  
for Phone 480px.  

### RECOMMENDATION

2026-12-08 20:23  

- Replace the words of the header's Create Poll link with TWEAK57's CreatePoll mark, inline, after the ⊕ icon, which stays.  
- Half the wordmark's height: `18.25px` wider than a phone (the wordmark is `36.5px`), `13px` on a phone (`26px`).  
- Colour it as the wordmark is (`--crowdpoll-green`, `--crowdpoll-red`, both schemes); name it `Create Poll` (`role="img"`, `aria-label` and `<title>`), so screen readers and the link's text are unchanged.  
- Measure the header at 480px in Chrome, before and after.  

### ACCEPTED RECOMMENDATION

2026-12-08 20:23  

- Implemented as recommended.  
- `src/public/app.js`: `CREATE_POLL_WORDMARK` in `CREATE_POLL_NAV`.  
- `src/public/header-tab-bar-m3.css`: `.header-nav-wordmark{ display:block; flex:0 0 auto; width:auto; height:18.25px; }` and its two ink rules; `src/public/phone-m3.css`: `height:13px`.  
- Measured in headless Chrome at 480px, a member with an administrator's link:  
  - the link: `53.4px` → `80.9px` wide (the mark `54.9 × 13px`);  
  - the user name: `152.8px` → `125.3px`, **27.5px less**; a long name (`Alexandra Montgomery-Smithson`) still fits its two lines;  
  - nothing else moved; the header fit ladder took no step.  
  - Wider than a phone (1200px): the mark is `77 × 18.25px`, the link `133px`.  
  ![Header at 480px](createpoll-header-480.png)  
- Wider screens' `wrap-create` step (`headerFit.js`) no longer has words to wrap; it leaves the mark as it is, and the next step (`no-name`) still applies.  
- Tests: `tests/client-create-poll-item.test.ts` (the mark, its name and inks), `tests/phone-sheets.test.ts` (1 test added).  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T091.  

## TWEAK59 Phone Header Squeezed, CreatePoll With TM  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Looks great.
For phones 
480px and less

I'm going to try to squeeze every pixel of space for the header elements.  

Move the the logo icon (left most in the header)  
to the left 2 px.  

Reduce the space between the brand icon and Brand logo by 2px.  

Reduce the spcae between the Pluys sign icon and the new "CreatePoll" mark by 2px.  
![alt text](image-51.png)  

Scale the new "CreatePoll" down horizontally to 95%.  

An a final change to the "CreatePoll" mark:  
add a TM symbol.  

### RECOMMENDATION

2026-12-08 20:49  

- Phones of 480px or less (they are drawn 480px wide), in a new `@media (max-width: 480px)` block at the end of `phone-m3.css`:  
  - `.brand{ margin-left:-2px; gap:3px; }`: the logo icon 2px further left, and 2px closer to the wordmark (`5px` → `3px`);  
  - `.header-nav-icon{ margin-right:2px; }`: the ⊕ 2px closer to the CreatePoll mark (`4px` → `2px`);  
  - `.header-nav-wordmark{ width:58.47px; }`: 95% of the mark's width at 13px tall, the mark drawn with `preserveAspectRatio="none"` so it narrows rather than shrinks.  
- The TM: the wordmark's own `™` after `Poll`, at the same distance as in the wordmark, on every screen (the mark is one drawing); in the dark scheme it takes the wordmark TM's ink.  

### ACCEPTED RECOMMENDATION

2026-12-08 20:49  

- Implemented as recommended.  
- `src/public/app.js` (`CREATE_POLL_WORDMARK`: viewBox `0 0 1273.6 269`, `preserveAspectRatio="none"`, the TM path), `src/public/phone-m3.css`, `src/public/header-tab-bar-m3.css` (the TM's dark ink).  
- Measured in headless Chrome at 480px, against TWEAK58:  
  - the logo icon's left edge `8px` → `6px`; icon to wordmark `5px` → `3px`; ⊕ to mark `4px` → `2px`;  
  - the mark `54.9px` → `58.5px` wide (the TM adds 6.5px, the 95% takes 2.9px back); the link `80.9px` → `82.5px`;  
  - the user name `125.3px` → `127.7px`, 2.4px more.  
  - At 13px tall, the TM is about 3px high.  
  ![Header at 480px](createpoll-header-480-tweak59.png)  
- Tests: `tests/phone-sheets.test.ts` (1 test added), `tests/client-create-poll-item.test.ts` (the TM, `preserveAspectRatio`).  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T092.  

## TWEAK60 CreatePoll Mark 5% Larger On Phones  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Now,  let's try scaling the "CreatePoll" mark  
up 5%, keeping the aspect ratio as is.  

### RECOMMENDATION

2026-12-08 20:55  

- Following TWEAK59, on phones of 480px or less: the mark `58.47 × 13px` → `61.39 × 13.65px`, both sides × 1.05, so TWEAK59's 95% proportions stay.  
- Wider screens keep `18.25px`.  

### ACCEPTED RECOMMENDATION

2026-12-08 20:55  

- Implemented as recommended: `src/public/phone-m3.css` `.header-nav-wordmark{ width:61.39px; height:13.65px; }` in the `max-width: 480px` block.  
- Measured at 480px: the link `82.5px` → `85.4px`; the user name `127.7px` → `124.8px` (2.9px less; 0.5px less than before TWEAK58's mark had its TM and squeeze).  
  ![Header at 480px](createpoll-header-480-tweak60.png)  
- `tests/phone-sheets.test.ts`: TWEAK59's test now expects the new size.  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T093.  

## TWEAK61 CreatePoll Mark 10% Larger On Phones  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Undo the previous tweak,  
and then  
scale the "CreatePoll" mark  
up 10%, keeping the aspect ratio as is.  

### RECOMMENDATION

2026-12-08 20:57  

- Undo TWEAK60's 5% (back to TWEAK59's `58.47 × 13px`), then × 1.1: `64.32 × 14.3px`, on phones of 480px or less, TWEAK59's 95% proportions kept.  

### ACCEPTED RECOMMENDATION

2026-12-08 20:57  

- Implemented as recommended: `src/public/phone-m3.css` `.header-nav-wordmark{ width:64.32px; height:14.3px; }`, replacing TWEAK60's rule.  
- Measured at 480px: the link `85.4px` → `88.3px`; the user name `124.8px` → `121.8px` (TWEAK59: `127.7px`; before the mark, `152.8px`).  
  ![Header at 480px](createpoll-header-480-tweak61.png)  
- `tests/phone-sheets.test.ts`: TWEAK59's test now expects the new size.  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T094.  

## TWEAK62 CreatePoll Mark 20% Larger On Phones  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Undo the previous tweak,  
and then  
scale the "CreatePoll" mark  
up 20%, keeping the aspect ratio as is.  

### RECOMMENDATION

2026-12-08 20:58  

- Undo TWEAK61's 10% (back to TWEAK59's `58.47 × 13px`), then × 1.2: `70.16 × 15.6px`, on phones of 480px or less, TWEAK59's 95% proportions kept.  

### ACCEPTED RECOMMENDATION

2026-12-08 20:58  

- Implemented as recommended: `src/public/phone-m3.css` `.header-nav-wordmark{ width:70.16px; height:15.6px; }`, replacing TWEAK61's rule.  
- Measured at 480px: the link `88.3px` → `94.2px`; the user name `121.8px` → `116px`.  
  At this width a long name (`Alexandra Montgomery-Smithson`) no longer fits its two lines: the second is cut short (`Montgomery-…`).  
  ![Header at 480px](createpoll-header-480-tweak62.png)  
- `tests/phone-sheets.test.ts`: TWEAK59's test now expects the new size.  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T095.  

## TWEAK63 CreatePoll Mark Underlined In Red  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

And now add an underline  
in 
--crowdpoll-red  
under the "CreatePoll" brand mark. 
Leave a couple pixels space so that it makes it look like a link.  

### RECOMMENDATION

2026-12-08 21:08  

- A 2px `--crowdpoll-red` line, 2px below the mark, across its full width (the TM included), on every screen.  
- Drawn as the mark's own background in a 4px bottom padding, `box-sizing:content-box`, so the mark keeps its size (the site sizes everything `border-box`) and nothing else in the header moves.  

### ACCEPTED RECOMMENDATION

2026-12-08 21:08  

- Implemented as recommended: `src/public/header-tab-bar-m3.css` `.header-nav-wordmark{ box-sizing:content-box; padding-bottom:4px; background:linear-gradient(var(--crowdpoll-red) 0 0) left bottom / 100% 2px no-repeat; }`.  
- Measured at 480px: the mark `70.2 × 15.6px` → `70.2 × 19.6px` with its underline; the link and the user name unchanged (`94.2px`, `116px`).  
  ![Header at 480px, 2×](createpoll-header-480-tweak63.png)  
- `tests/phone-sheets.test.ts`: 1 test added; TWEAK58's test reads the mark's first rule with `toContain`.  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T096.  

## TWEAK64 Underline Under The Words, Not The TM  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The making the underline just under the words and not the TM.

### RECOMMENDATION

2026-12-08 21:10  

- End TWEAK63's underline where `Poll` ends: at 1125.2 of the mark's 1273.6 units, `88.35%` of its width, the same on every screen since the mark is drawn with `preserveAspectRatio="none"`.  

### ACCEPTED RECOMMENDATION

2026-12-08 21:10  

- Implemented as recommended: `src/public/header-tab-bar-m3.css`, the underline's `background-size` `100% 2px` → `88.35% 2px`.  
  ![Header at 480px, 2×](createpoll-header-480-tweak64.png)  
- `tests/phone-sheets.test.ts`: TWEAK63's test expects `88.35%`.  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T097.  

## TWEAK65 Brand Marks Instructions File  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Create a file  
`devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md`  
to record the instructions for generating the SVGs for the  
- Brand Logo  
- Brand word mark "CrowdPoll"  
- Brand mark "CreatePoll"  

This will allow us to have a single source of truth for the instructions on generating the SVGs for the brand elements, ensuring consistency and ease of maintenance.  

### RECOMMENDATION

2026-12-08 21:23  

- One file, `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md`, with a section per drawing: where each copy lives, its geometry or lettering, its sizes, what to rerun and which tests pin it; the inks and their dark-scheme rules once for all three.  
- Brand logo: written out by hand (no generator); its geometry recorded, with its three copies (`app.js`, `og-logo.svg`, `favicon.svg`) and `devScripts/favicon-ico.ts` for the PNGs and ICO.  
- Wordmark: its outlines predate the project's records; fitted now against the committed Oswald: `CrowdPoll` Oswald 700, scale 0.3085, slant 0.19, tracking −24 (within about 2 units); `.vote` Oswald 600 upright, 0.185, −8 (about 2.5); the `™` only roughly Oswald (about 7), so it is reused as drawn.  
- CreatePoll mark: the full recipe as a runnable Python script (fontTools), reading only `app.js` and the committed font, that prints the `<svg>` `CREATE_POLL_WORDMARK` holds; with its CSS sizes and the underline's `88.35%`.  
- A `!devScripts/…` line in `.gitignore`, so the file is committed.  

### ACCEPTED RECOMMENDATION

2026-12-08 21:23  

- Implemented as recommended: `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md`, `.gitignore`.  
- Verified: the file's script, run as written, prints `CREATE_POLL_WORDMARK` in `src/public/app.js` character for character.  
- No tests: no app code changed.  
- `tasks.md`: T098.  

## TWEAK66 Device Events With Names SQL  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Generate the sql to 

select
users.name, users.email, device_events.account_id, device_events.event, device_events.at

### RECOMMENDATION

2026-12-08 21:30  

- The accounts table is `"user"` (BetterAuth's; `user` is a reserved word, so it is quoted), not `users`; `device_events.account_id` is its `id`.  
- Newest first:  

```sql
select u.name, u.email, de.account_id, de.event, de.at
from device_events de
join "user" u on u.id = de.account_id
order by de.at desc;
```

### ACCEPTED RECOMMENDATION

2026-12-08 21:30  

- Answered with the query above; nothing in the project changed.  
- `tasks.md`: T099.  

## TWEAK67 Tab Bar Tighter On Small Phones  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For all user types  
phone 480px and less 

For the Main Tab Bar menu 
Refer to the iamge below:  

A: reduce the left margin/padding of the bar to 50% of what it is now.  

B: reduce the left padding of each item by 2px.  

C: reduce the right padding of each item by 2px.  

![alt text](image-53.png) 

### RECOMMENDATION

2026-12-08 21:40  

- On phones of 480px or less, in `phone-m3.css`'s `@media (max-width: 480px)` block:  
  - A: `.tab-bar-wrap{ padding-left:8px; }`, half the bar's `16px` (`padding-inline:16px` on every phone); the right side keeps 16px.  
  - B and C: `#tabBar :is(.tab, .tab-group-btn, .tab-more){ padding-left:8px; padding-right:8px; }`, each item's `10px` sides 2px less.  

### ACCEPTED RECOMMENDATION

2026-12-08 21:40  

- Implemented as recommended: `src/public/phone-m3.css`.  
- Measured at 480px: the first item starts at `8px` (was `16px`); every item `8px` either side (was `10px`), so Home is `69.6px` wide (was `73.6px`).  
  ![Tab bar at 480px](tab-bar-480-tweak67.png)  
- `tests/phone-sheets.test.ts`: 1 test added.  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T100.  

## TWEAK68 Create Poll In The Tab Bar On Small Phones  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
For all user types  
phone 480px and less 

For the Main Tab Bar menu  

Let's try rendering the "CreatePoll" brand mark  
on the Tab bar as the last item after (?) Search.  

The (+) icon will be the size as the other icons on the Tab bar.  
And the SVG will be the same size as it is on the header.  

Also remove "CreatePoll" vrom the header.  

### RECOMMENDATION

2026-12-08 21:48  

- The main tab bar is on the home page only (`index.html`), so on phones of 480px or less:  
  - the home page shows Create Poll as the tab bar's last item, right after Search, and hides the header's (`.has-tab-bar`);  
  - every other page (/admin, /manage, a poll's page, …) has no tab bar and keeps Create Poll in the header, so it is never lost.  
- The item is a link, like the header's, for the same users (`canCreatePolls`), to the same page (`/admin` or `/manage`), rebuilt with the header; not a `.tab`, so the tab scripts and the All tabs menu pass it by.  
- Its ⊕ at the tabs' icon size (`20px`), the mark at its header size (`70.16 × 15.6px`, with its underline).  
- Wider screens: no change.  

### ACCEPTED RECOMMENDATION

2026-12-08 21:48  

- Implemented as recommended.  
- `src/public/app.js`: `renderTabBarCreatePoll(me)`, called from `renderSiteHeader`.  
- `src/public/header-tab-bar-m3.css`: `.tab-create-poll{ display:none; }`.  
- `src/public/phone-m3.css`, the `max-width: 480px` block: `.has-tab-bar .site-header .header-nav{ display:none; }`, `#tabBar .tab-create-poll{ display:inline-flex; … }`, its `.tab-icon` 20px.  
- Measured at 480px, a creator named `Alexandra Montgomery-Smithson`: the tab bar holds Home, Your Polls, Popular, Search and Create Poll without scrolling; the user name `116px` → `220.1px`, on one line.  
  ![Header and tab bar at 480px](tab-bar-480-tweak68.png)  
- Tests: `tests/client-create-poll-item.test.ts` (1 test added), `tests/phone-sheets.test.ts` (1 test added).  
  Tests written, not run (Run Tests not ticked).  
- `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md`: the mark's second place recorded.  
- `tasks.md`: T101.  

## TWEAK69 Tab Bar And Menus Tidied, CreatePoll Mark In The Menus  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All user types, including Guest  
Phone device 480px and less 

![alt text](image-54.png) 

![alt text](image-55.png) 

All devices, at all sizes

![alt text](image-56.png)  

![alt text](image-57.png)  

For Guest users  
do not grey out "Your Polls" items, since clicking them will navigate to Login page.  
![alt text](image-58.png)  

### RECOMMENDATION  

2026-12-09 09:58  

- Phones of 480px or less, the main tab bar:  
  - Home shows its icon alone; the word stays for screen readers.  
  - Every item's icon sits 2px closer to its words (6px → 4px).  
- All devices:  
  - the hamburger menu's Create Poll is drawn as the CreatePoll mark, for every user (a guest's still leads to Login);  
  - the kebab (All tabs) menu gets Create Poll after Home, with its ⊕ and the mark, for users who may create polls, as the tab bar's link is.  
- A guest's Your Polls items in the kebab menu and the Your Polls dropdown are no longer greyed; choosing one opens Login, as before.  

### ACCEPTED RECOMMENDATION  

2026-12-09 09:58  

- Implemented as recommended.  
- `src/public/index.html`, `src/public/pageTabBar.js`: Home's word in `<span class="tab-label">`.  
- `src/public/phone-m3.css`, the `max-width: 480px` block: Home's `.tab-label` visually hidden; `#tabBar :is(.tab, .tab-group-btn, .tab-more, .tab-create-poll){ gap:4px; }`.  
- `src/public/app.js`: the hamburger's Create Poll label holds `CREATE_POLL_WORDMARK` (its `<title>` keeps the name; a member's "Needs permission" reason still follows it).  
- `src/public/tabBarScroll.js`:  
  - `createPollItem()` copies the tab bar's `.tab-create-poll` link into the menu after Home, as `<a class="tab-menu-item tab-menu-create-poll" role="menuitem">`; choosing it closes the menu and follows the link;  
  - `menuItem` no longer copies a tab's `aria-disabled`.  
- `src/public/single-column-m3.css`: `.tab-menu-item.tab-menu-create-poll{ color:var(--header-link); text-decoration:none; }`.  
- Measured at 480px: Home `36px` wide, icon only.  
  ![Tab bar at 480px](tab-bar-480-tweak69.png)  
- Tests:  
  - `tests/client-create-poll-item.test.ts`: 3 tests added;  
  - `tests/phone-sheets.test.ts`: 1 test added;  
  - `tests/client-tab-bar-scroll.test.ts`: 2 tests now expect ungreyed items.  
  Tests written, not run (Run Tests not ticked).  
- `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md`: the mark's menu places recorded.  
- `tasks.md`: T102.  



## TWEAK70 Contact Us Page  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All users 
All devices

Time to complete the 
Contact us page  

in the style of the Terms of Service page.

Privacy Concerns: privacy@crowdpoll.vote
General Inquiries: contact@crowdpoll.vote
Support: support@crowdpoll.vote

Make the email address use font:  
--crowdpoll-branding-mono-font

### RECOMMENDATION  

2026-12-09 10:47  

- Fill in `contact.html`, which already has the Terms of Service page's header, sheets and layout (`legal-doc`):  
  - a line: Write to the address that fits your question;  
  - three sections, each a heading, a line on what it is for, and its address as a `mailto:` link:  
    - Privacy concerns: `privacy@crowdpoll.vote`, linking the Privacy Policy's rights section;  
    - General inquiries: `contact@crowdpoll.vote`;  
    - Support (logging in, your account, a poll, the Terms): `support@crowdpoll.vote`.  
- Each address uses `--crowdpoll-branding-mono-font`.  

### ACCEPTED RECOMMENDATION  

2026-12-09 10:47  

- Implemented as recommended.  
- `src/public/contact.html`: the sections `#privacy`, `#general` and `#support`, with `<a class="contact-email">`; its description meta updated.  
- `src/public/legal-m3.css`: `.legal-doc .contact-email{ font-family:var(--crowdpoll-branding-mono-font); }`.  
  ![Contact Us](contact-us-tweak70.png)  
- Tests, in `tests/legal-pages.test.ts`:  
  - the shell test now allows content on Contact Us, and FAQ stays empty;  
  - 1 test added for the three addresses.  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T105.  


## TWEAK71 Home Tab For Guests  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All devices at all sizes
Guest users 
add Home item to Tab Bar menu.  
It navigates to Trending on Grid View.  

### RECOMMENDATION  

2026-12-09 10:03  

- Show the Home tab to guests, on every device and size, in the tab bar and in the kebab (All tabs) menu, which copies the bar.  
- Choosing it opens Trending as a grid: `select("home")` already sends a guest to Trending and closes any maximized card. Home itself stays a logged-in tab, so Trending is the highlighted tab.  
- Pages with a copied tab bar (/admin, /manage, /profile, /settings): a guest's Home links to `/?tab=trending`.  
- On a 480px phone it is the icon alone, as TWEAK69 made it.  

### ACCEPTED RECOMMENDATION  

2026-12-09 10:03  

- Implemented as recommended.  
- `src/public/tabs.js`, `applyGuestState`: the Home tab is no longer hidden from guests.  
- `src/public/pageTabBar.js`, `applyState`: Home always shown; a guest's links to `/?tab=trending`.  
- Tests:  
  - `tests/client-home-tab.test.ts`: 3 tests updated (the guest's landing, now also clicking Home from Newest; the arrow keys; sign-out keeps Home);  
  - `tests/client-page-tab-bar.test.ts`: 1 test updated.  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T103.  



## TWEAK72 Title Font In The Menus  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


![alt text](image-60.png)

### RECOMMENDATION  

2026-12-09 10:34  

- Set these in `--crowdpoll-branding-title-font` (Oswald), as the Tab Bar menu's items already are:  
  - the Tab Bar (kebab) menu's group titles, Your Polls and Popular (`.tab-menu-group-title`, Carlito until now);  
  - the poll card's ⋮ menu items, such as Duplicate This Poll, Copy Poll Link and Delete This Poll (`.actions-menu` links and buttons, Carlito until now), on /admin and /manage. This includes the invitee rows' ⋮ menus, which share the rule.  
- Sizes, weights and colours unchanged.  

### ACCEPTED RECOMMENDATION  

2026-12-09 10:34  

- Implemented as recommended.  
- `src/public/single-column-m3.css`: `.tab-menu-group-title` `font-family:var(--crowdpoll-branding-title-font)`.  
- `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`: `.actions-menu :is(a, button){ font-family:var(--crowdpoll-branding-title-font); }` after the shared labels-font rule. The two sheets stay alike.  
- Tests:  
  - `tests/single-column-sheets.test.ts`: 1 test added;  
  - `tests/client-tab-bar-scroll.test.ts`: the group title's font expectation updated.  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T104.  


## TWEAK73 Hamburger Menu Above The Phone Card Dialog  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-61.png)

### RECOMMENDATION  

2026-12-09 11:10  

- Cause:  
  - `.page` (`tabs.css`) is a stacking context of its own (`position:relative; z-index:1`), and the site header lives inside it;  
  - the phone card dialog and its scrim were added to `<body>` at z-index 40, so they rose above the whole of `.page`, the header's 41 and its menu included;  
  - the header itself stayed visible only because the dialog starts below it, so the menu was covered where it dropped below the header.  
- Fix: place the scrim and the dialog inside `.page`, beside the header. Their 40 is then compared with the header's 41, as the POLL-CARD-MODAL design intended (R2, R3), so the hamburger menu opens over the card.  
- Back to top sits on `<body>`, so it would now be above the dialog. It is hidden while a dialog is open, which is how it looked before.  
- /admin and /manage only: the home page doesn't use the card dialog.  

### ACCEPTED RECOMMENDATION  

2026-12-09 11:10  

- Implemented as recommended.  
- `src/public/cardDialog.js`, `open`: `(document.querySelector("body > .page") || document.body).append(scrim, box)`.  
- `src/public/card-dialog-m3.css`:  
  - the stacking note;  
  - `html.card-dialog-open .back-to-top-fab{ visibility:hidden; }`.  
- Tests, in `tests/client-card-dialog.test.ts`:  
  - the placement test now expects `.page` as the parent;  
  - 1 test added.  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T106.  


## TWEAK74 Contractions Still In User-Facing Text  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I removed many contractions, i.e. won't -> will not, can't -> cannot, etc.  
for the markup.  

Please find other instances of contractions and  
I will decide whether to replace them with their expanded forms. 

### RECOMMENDATION  

2026-12-09 11:19  

I scanned all the HTML pages (comments, scripts and styles left out), the client scripts and the server's emails and error messages (code comments left out). The pages have none left; 18 wordings remain, with 26 copies. Reply with the numbers to expand (e.g. `1 4 11`), `all`, or `none`.  

| # | Where | Now | Expanded |  
|---|---|---|---|  
| 1 | Not-yet-launched notice: `src/auth/allowlist.ts:6`, `loginCard.js:22`, `profileCard.js:61-62` (4 copies) | CrowdPoll hasn't launched yet. | has not |  
| 2 | Login email, closing (`src/email/templates.ts:137`) | If you didn't ask to log in, … | did not |  
| 3 | New-account code email (`templates.ts:152`) | … but there's no account for it yet. | there is |  
| 4 | New-account code email, closing (`templates.ts:155`) | If it wasn't you, … | was not |  
| 5 | Email-change email, closing (`templates.ts:171`) | If you didn't ask for this change, … | did not |  
| 6 | Address-changed email (`templates.ts:201`) | If you didn't make this change, … | did not |  
| 7 | Invitation email (`templates.ts:245`) | It's an Invitation Only private poll: … | It is |  
| 8 | Invitation email, closing (`templates.ts:251-252`, 2 copies) | If you'd rather not take part, … the only reminder we'll send … | you would; we will |  
| 9 | Poll card, schedule note (`adminCard.js:2446`, `manageCard.js:2157`) | … sees that voting hasn't started yet. | has not |  
| 10 | Choices limit error (`adminCard.js:3486`, `manageCard.js:3196`) | That's the limit — N choices maximum. | That is |  
| 11 | Empty list: /admin, /manage, Polls You Created tab (`adminList.js:775`, `manageList.js:777`, `tabs.js:132`) | You haven't created any polls yet. | have not |  
| 12 | Empty Home tab (`tabs.js:131`) | … and what's trending will appear here. | what is |  
| 13 | Empty Polls You Voted In tab (`tabs.js:134`) | You haven't voted in any polls yet. | have not |  
| 14 | Empty Polls You Are Following tab (`tabs.js:135`) | You aren't following any polls yet. | are not |  
| 15 | Linked poll notice (`tabs.js:1542`) | That poll isn't available. | is not |  
| 16 | Linked unpublished poll notice (`tabs.js:1543`) | This poll hasn't been published yet. It's waiting … once it's published. | has not; It is; it is |  
| 17 | Add-a-choice error (`src/routes/pollsApi.ts:258`) | Couldn't check this choice. Try again. | Could not |  
| 18 | Add-a-choice error (`src/votes/votePath.ts:158`) | This poll doesn't take new choices. | does not |  

Also found: a typo in the invitation email, `templates.ts:252`: "We wil not contact you again". I recommend fixing it to "will" whatever you choose above.  

Tests that check these wordings will be updated with them.

### ACCEPTED RECOMMENDATION  

2026-12-09 11:31  

- All 18 expanded, as the developer asked ("Make all the recommended changes"), on top of the developer's own edits made meanwhile:  
  - the invitation email's typo fixed and its preheader expanded;  
  - the empty Home line now ends "trending polls";  
  - the unpublished-poll notice ends "after it is Live";  
  - the add-choice refusal reads "allow new choices to be added";  
  - the stale-choice error reads "please select another Choice".  
- 25 lines changed: `src/auth/allowlist.ts`, `src/email/templates.ts`, `src/public/adminCard.js`, `adminList.js`, `loginCard.js`, `manageCard.js`, `manageList.js`, `profileCard.js`, `tabs.js`, `src/routes/pollsApi.ts`, `src/votes/votePath.ts`. A rescan finds no contraction left in user-facing text.  
- `postman/openapi.json`: three example messages updated.  
- Tests updated to the new wordings, the developer's included:  
  - `add-choice`, `client-admin-creator`, `client-admin-info`, `client-home-tab`, `client-home`, `client-human-check` ("You are invited to a poll"), `client-landing`, `client-login-code`, `client-tabs-026`, `email-layout`, `invitation-email`, `polls-pending-update`;  
  - the fixture `tests/fixtures/email-messages-before-heading-line-2.json`.  
  Tests written, not run (Run Tests not ticked).  
- The invitation email's "can see vote in or view it": the developer fixed it to "can vote in or view it"; `tests/invitation-email.test.ts` follows.  
- `tasks.md`: T107.  


## TWEAK75 Footer Links To Contact Us  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Now that the Contact Us page is complete  
Please change the footer so that the email addresses 
are replaced with a link to the Contact Us page.

![alt text](image-62.png)

### RECOMMENDATION  

2026-12-09 11:41  

- In the footer, drop the line "Privacy: privacy@… · Other questions: support@…".  
- Add a Contact Us link (`/contact`) to the footer's links, after Cookie Use and before Delete Account. Delete Account shows only to a logged-in user, so Contact Us is never left at the end of a dangling dot.  
- The footer is then the links line and the copyright.  

### ACCEPTED RECOMMENDATION  

2026-12-09 11:41  

- Implemented as recommended.  
- `src/public/app.js`, `renderSiteFooter`: Contact Us added to the links; the addresses paragraph removed.  
  ![Footer](footer-tweak75.png)  
- Tests:  
  - `tests/client-footer.test.ts`: 3 tests updated (the links, with no `mailto:`; the nav's text; only the copyright paragraph is left).  
  - `tests/legal-pages.test.ts`: the TWEAK70 test now follows the developer's new Contact Us layout, with each address in its heading.  
  Tests written, not run (Run Tests not ticked).  
- Also repaired: the spec path in 12 tweak comments (TWEAK05, TWEAK69, TWEAK75, in `src/public/app.js`, `index.html`, `pageTabBar.js`, `phone-m3.css`, `single-column-m3.css`, `tabBarScroll.js`, `tests/client-login-card.test.ts`, `tests/client-login-code.test.ts`, `tests/helpers/code-pages.ts`, `tests/client-footer.test.ts`). An edit script had turned `specs\2026…` into an invisible control character.  
- `tasks.md`: T108.  


## TWEAK76 CreatePoll Mark 1.2 Times Larger  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Let's try scaling up the "CreatePoll" SVG  
from:  
viewBox="0 0 1273.6 269"  
to scale it up 1.2X

### RECOMMENDATION  

2026-12-09 11:44  

- The mark's size is set by its CSS height (its viewBox only sets the shape), so scale the three size rules by 1.2. The viewBox `0 0 1273.6 269` stays, and the mark keeps its proportions and its underline (a percentage of its width):  
  - wider than a phone: height `18.25px` → `21.9px`;  
  - phones up to 640px: `13px` → `15.6px`;  
  - phones of 480px or less: `70.16 × 15.6px` → `84.19 × 18.72px` (keeping TWEAK59's 95% width).  
- Every place the mark appears grows with it: the header, the small-phone tab bar, and the hamburger and kebab menus.  

### ACCEPTED RECOMMENDATION  

2026-12-09 11:44  

- Implemented as recommended.  
- `src/public/header-tab-bar-m3.css`, `src/public/phone-m3.css` (the 640 and 480 blocks).  
- Seen at 480px, user name `Alexandra Montgomery-Smithson`:  
  - home page: the tab bar still holds Home, Your Polls, Popular, Search and Create Poll without scrolling;  
    ![Tab bar at 480px](tab-bar-480-tweak76.png)  
  - a page without a tab bar (/contact): the header's mark fits, and the long name wraps and is cut short, as it was already at TWEAK62's size.  
    ![Header at 480px](createpoll-header-480-tweak76.png)  
- `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md`: the sizes table and History updated.  
- Tests: `tests/phone-sheets.test.ts`, 3 expectations updated.  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T109.  


## TWEAK77 Outline Pencil On The Poll Card  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


![alt text](image-63.png)

### RECOMMENDATION  

2026-12-09 12:08  

- The poll card's Edit poll pencil (title row, beside Share and Follow) is drawn as Share is: a 2px round-capped outline in `currentColor`, which is the card's green, with no disc around it.  
- The footer's "Your poll" bullet keeps the disc pencil (`#edit-poll-pencil`), which it shares with the Polls You Created tab.  

### ACCEPTED RECOMMENDATION  

2026-12-09 12:08  

- Implemented as recommended.  
- `src/public/pollCard.js`: both faces' `.edit-poll-icon` drawn inline as an outline pencil (body and ferrule line), in place of `<use href="#edit-poll-pencil"/>`.  
- `src/public/pollCard-m3.css`: a note beside the icon's size rule.  
  ![Before and after, beside Share and Follow](pencil-tweak77.png)  
- Tests: `tests/client-card-foot.test.ts`, 1 test updated (no `<use>`; an outline with Share's stroke width).  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T110.  


## TWEAK78 Ring Around The Poll Card's Pencil  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-64.png)

### RECOMMENDATION  

2026-12-09 13:44  

- Keep TWEAK77's outline pencil in the card's green and put a thin outline circle around it, as in the screenshot. The circle is not filled, so it is not TWEAK77's disc.  
- Draw the pencil at 60% inside the circle so the circle fits in the same 22px icon (28px on a phone), with the circle's line at 1.5 and the pencil's at 1.6, both thinner than Share's 2.  

### ACCEPTED RECOMMENDATION  

2026-12-09 13:44  

- Implemented as recommended.  
- `src/public/pollCard.js`: both faces' `.edit-poll-icon` gain `circle.edit-poll-ring` (r 10.75), and the pencil is redrawn smaller inside it.  
- `src/public/pollCard-m3.css`: a note beside TWEAK77's.  
  ![Before, after and at actual size beside Share](pencil-tweak78.png)  
- Tests: `tests/client-card-foot.test.ts`, 1 test extended (the ring is there and is not filled).  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T111.  


## TWEAK79 Pencil Sized And Level With Share  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-65.png)

### RECOMMENDATION  

2026-12-09 13:48  

- **Level:** on a phone, Share and Follow drop the -6px margin they have on a wide screen, but the pencil kept it, so it sat 6px higher and further right. Give the pencil `margin:0` there too.  
- **Size:** the TWEAK78 ring (r 10.75) was wider than Share's drawing, which spans about 20 of its 24 units. Make the ring 20 wide (r 9.25) and draw the pencil smaller inside it, so they match.  

### ACCEPTED RECOMMENDATION  

2026-12-09 13:48  

- Implemented as recommended.  
- `src/public/phone-card-m3.css`: the title row's `.edit-poll-link` gets `margin:0`.  
- `src/public/pollCard.js`: both faces' ring r 9.25, with the pencil redrawn at about half size and stroke 1.5.  
- `src/public/pollCard-m3.css`: a note beside TWEAK78's.  
  ![Before, after, and at phone size beside Share and Follow, on a centre line](pencil-tweak79.png)  
- Tests: `tests/client-card-foot.test.ts`, 2 tests updated (the ring's radius; the phone pencil's margin).  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T112.  


## TWEAK80 Larger Pencil On The Poll Card  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Increase the size of the Pencil icon.  
It is just a couple pixels smaller than the Share icon as shown in this image:  
![alt text](image-66.png)

### RECOMMENDATION    

2026-12-09 13:57  

- Make the ring and pencil a tenth larger: the ring goes from 20 to 22 units of the icon's 24 (r 9.25 → 10.25), with the pencil scaled with it. That is about 2.3px more at the phone's 28px icon, and 2px at the desktop's 22px. The icon's box and position do not change, so TWEAK79's alignment holds.  

### ACCEPTED RECOMMENDATION  

2026-12-09 13:57  

- Implemented as recommended.  
- `src/public/pollCard.js`: both faces' ring r 10.25, the pencil scaled to match.  
- `src/public/pollCard-m3.css`: a note beside TWEAK79's.  
  ![Before and after beside Share, at full and phone size](pencil-tweak80.png)  
- Tests: `tests/client-card-foot.test.ts`, 1 test updated (the ring's radius).  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T113.  


## TWEAK81 Closer Title Row Icons On A Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-67.png)

### RECOMMENDATION  

2026-12-09 14:08  

- On a phone (≤ 640px) the pencil, Share and Follow are 28px icons in 48px targets, 64px apart, which leaves 36px between the icons. Halve that to 18px with a 46px step: Share at `right:38px` (was 56), the pencil at 38 or 84px (was 56 or 120).  
- The subtitle's clearance follows: 94px for two icons (was 112) and 140px for three (was 176). One icon stays at 48px.  
- The 48px targets now overlap by 2px, which is harmless. The wide-screen layout, already 6px apart, is unchanged.  

### ACCEPTED RECOMMENDATION  

2026-12-09 14:08  

- Implemented as recommended.  
- `src/public/phone-card-m3.css`: the steps and the subtitle's padding, with a note.  
  ![Before and after spacing at phone size](spacing-tweak81.png)  
- Tests: `tests/phone-sheets.test.ts` (1 updated) and `tests/client-card-foot.test.ts` (1 updated), the new offsets.  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T114.  


## TWEAK82 Hamburger Menu Items At The Phone's Size  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

This is the hamburger menu at greater than 900px:  
![alt text](image-69.png)

This is the hamburger menu at 480px and less:  
![alt text](image-68.png)  

This is the menu between 640 and 900px:
![alt text](image-70.png)

Notice that menu items at greater than 900px are relatively small,  
especially compared to the "CreatePoll" item.  
The "CreatePoll" item should stay at it is.  

At 640-900 the menu items are smaller. 

At 480px and less, the menu items are ideal.  

Pleaes adjust the menu item sizes 640-900 and 900+.  
This excludes the "CreatePoll" item, which should remain at its current size.

### RECOMMENDATION  

2026-12-09 14:27  

- The items' text was `title-small` times the Tab Bar's label scale: 14px above 900px, 12.6px from 640 to 900px (scale 0.9), and 18px at 640px and below (the phone's `title-small`). Give it the phone's 18px / 25px at every width, through two new tokens (`--crowdpoll-hamburger-item-size`, `--crowdpoll-hamburger-item-line-height`), without the label scale.  
- Make the menu the phone's 280px wide at every width (min-width was 200px), so the larger items keep their margins.  
- Create Poll's mark is sized by its own height rule (`.header-nav-wordmark`) and does not change. The icons stay 24px, as on the phone.  

### ACCEPTED RECOMMENDATION  

2026-12-09 14:27  

- Implemented as recommended.  
- `src/public/m3-tokens.css`: the two tokens.  
- `src/public/header-tab-bar-m3.css`: `.avatar-menu a, .avatar-menu button` use them; `.avatar-menu` min-width 280px.  
- Checked in headless Chrome at 1000px and 800px: the menu opens with 18px items.  
- Tests: `tests/header-fixed-sheet.test.ts`, 1 test added (the tokens, the rule without the label scale, the 280px width).  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T115.  


## TWEAK83 Black Menu Items And Icons  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Make the Hamburger  menu items BLACK including the icons to the left of the text:  
![alt text](image-71.png)  
The (X) close icon should stay the same.   
The "CreatePoll" SVG stays as it is.  

For the kebab menu,   
the items stay black,  
The section titles should be black and the same size as the items,  
![alt text](image-72.png)  
The (+) icon should be black like the others.  
The current item and black should also be black (current dark green)  
and still be underlined as currently.  

The icons in the top row stay as is.

### RECOMMENDATION  

2026-12-09 14:48  

- **Hamburger menu:** the items were `on-surface-variant`, which is the brand green in the light scheme. Make them `on-surface` (black), as the kebab menu's items. The disc icons are drawn in `currentColor`, so they turn black with the text. Close keeps its own colours, and the CreatePoll mark keeps its own inks.  
- **Kebab menu:** make the group titles (Your Polls, Popular) `on-surface` and the items' size, `title-small × label scale 1.0`, where they were 1.15 times. On a phone they get the items' `title-small` too. Make Create Poll's (+) `on-surface` (it was `--header-link` green), and the current item `on-surface` with its green underline kept.  
- The top-row icons (Refresh, Close) are unchanged. In the dark scheme `on-surface` is white, as the other items already are.  

### ACCEPTED RECOMMENDATION  

2026-12-09 14:48  

- Implemented as recommended.  
- `src/public/header-tab-bar-m3.css`: `.avatar-menu a, .avatar-menu button` colour `on-surface`.  
- `src/public/single-column-m3.css`: `.tab-menu-group-title` (colour, size), `.tab-menu-item.is-active`, `.tab-menu-item.tab-menu-create-poll`.  
- `src/public/phone-m3.css`: `.tab-menu-group-title` at `title-small` on a phone.  
  ![The hamburger menu at a phone's width](menu-tweak83.png)  
- Tests: `tests/single-column-sheets.test.ts`, 2 tests added.  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T116.  


## TWEAK84 Card Menu Styled As The Hamburger Menu  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Make the kebab menuy in the Poll Management/Poll Administration section,  
have the same styling as the Hamburger menu, incluyding the icons.

![alt text](image-73.png)

### RECOMMENDATION  

2026-12-09 15:00  

- **Panel:** the hamburger menu's look on /admin and /manage. A surface panel with an outline-variant border, a medium corner and the same shadow, in place of the light-control tint.  
- **Items:** the title font at weight 500, the hamburger's 18px / 25px tokens (TWEAK82), black (`on-surface`), 10px 16px padding and a 12px gap. On a phone, the hamburger's sizes too: 280px wide, with 44px rows in place of 64px.  
- **Icons:** each item leads with a 24px round icon like the hamburger's, a disc in the item's colour with the glyph in the page colour. Duplicate, Copy Link and Delete reuse the card's own glyphs (copy, link, trash). Re-attempt Screening gets a circular arrow and Hide Poll a crossed-out eye.  
- The invitee row's menu (Resend invitation, Remove) shares the panel and item styling but gets no icons, as its Resend can carry a reason line below it.  

### ACCEPTED RECOMMENDATION  

2026-12-09 15:00  

- Implemented as recommended.  
- `src/public/adminCard.js`, `src/public/manageCard.js`: `menuItem` takes an optional icon (`menuIcon`, `MENU_GLYPHS`); the five card-menu items pass theirs.  
- `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`: the panel, item and `.actions-menu-icon` rules.  
- `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`: 280px, 44px rows, the hamburger's size.  
  ![A mock of the menu with its icons (fallback font)](menu-tweak84.png)  
- Tests: `tests/client-admin-wizard.test.ts` (1 extended: every item leads with a round icon); `tests/single-column-sheets.test.ts` (2 added, one per page's sheets).  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T117.  


## TWEAK85 Menu Item Highlight On Hover  
[ ] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Another change to the 3 menus:  
- main Hamburger menu
- main kebab menu
- Poll Administration/Poll Management kebab menu  

This screenshot shows a menu on another site that highlights the menu item on mouse-over: 
![alt text](image-75.png)  
Please implement this hover effect for all three menus mentioned above.  

This applies to using a mouse.  

What is equivalent on a phone device?

### RECOMMENDATION  

2026-12-09 15:09  

- **Today:** the hamburger and card menus shade the whole row edge to edge at 8% on hover, and the Tab Bar's kebab menu has no hover at all.  
- **One highlight for all three:** a rounded band (8px corners) set 8px in from the menu's sides and 2px from the row's top and bottom, as in the screenshot. It is drawn in the item's colour at the M3 state-layer opacities, which gives a light grey behind black items.  
- **Mouse:** the band shows on hover, only on devices that can hover (`@media (hover:hover)`).  
- **Phone equivalent:** a touch screen has no hover, and its "hover" sticks after a tap. There the band shows only while the finger is down (`:active`, the pressed opacity), the same feedback Android and iOS menus give, and a stuck hover is cleared (`@media (hover:none)`).  
- **Keyboard:** the band shows on focus as well, beside the existing focus ring. The Close buttons keep their round layer, and disabled items show no band.  

### ACCEPTED RECOMMENDATION  

2026-12-09 15:09  

- Implemented as recommended (taken from the list with "1").  
- `src/public/header-tab-bar-m3.css`: one rule set for `.avatar-menu a`, `.avatar-menu button` (not Close), `.tab-menu-item`, `.actions-menu a` and `.actions-menu button`. That sheet is on every page with these menus, including /admin and /manage.  
- Tests: `tests/single-column-sheets.test.ts`, 1 test added.  
  Tests written, not run (Run Tests not ticked). The hover itself was not checked in a browser.  
- `tasks.md`: T118.  


## TWEAK86 Empty Grid Message Styled As The App  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

When a page that has a Grid View,  
and there are no items,  
a message is displayed, 
as shown in this screen shot example:  
![alt text](image-76.png)  

It appears quite plain and not consistent with the rest of the webapp.  

What do you recommend to make this message more visually consistent with the rest of the webapp?

### RECOMMENDATION  

2026-12-09 15:23  

The home page's tabs (Home, Your Polls, Shared With You, Polls You Voted In, Trending, Newest, Following, Live, Search) show one centred line of body text (`.tab-empty`, `empty-tab-line-m3.css`) on the page background. Three ways to bring it in line with the rest of the app:  

- **A. Empty-state card (recommended).** A white card with medium corners and the cards' shadow, one card wide and centred, holding:  
  - the tab's own icon from the Tab Bar, at 48px in the brand green;  
  - a short headline in the title font, e.g. "No votes yet";  
  - the existing sentence as supporting text;  
  - where there is a next step, a green filled button like Cast: Your Polls → "Create Poll" (in place of today's inline link); Polls You Voted In and Following → "See Trending polls"; Home and Shared With You have no button.  
  It reads as part of the card grid, uses the app's colours, fonts and icons, and gives the visitor something to do. It is the Material 3 empty-state pattern.  
- **B. Icon and headline, no card.** The same icon, headline and sentence on the page background, with no button. Lighter, but it still floats on the page as today.  
- **C. Tonal note.** The sentence in a grey rounded box with a yellow (?) disc, as the cards' Voting Instructions, with the next step as a green underlined link. The smallest change.  

![A mock of the three options for Polls You Voted In](empty-tweak86.png)  

With A or B, each tab gets a headline: Home "Nothing here yet", Your Polls "No polls yet", Shared With You "Nothing shared yet", Polls You Voted In "No votes yet", Following "Not following any polls", Trending/Newest/Live "No polls yet", Search "No matches". The "no permission to view" message keeps its own text, with no button.

### ACCEPTED RECOMMENDATION  

2026-12-09 15:28  

- Option A ("a"): the empty-state card.  
- `src/public/tabs.js`: `emptyState` builds a `.tab-empty-card` once around each panel's `.tab-empty` line (the line, its text and its focus are unchanged). The card holds:  
  - the tab's icon, cloned from its Tab Bar button;  
  - the headline (`EMPTY_TITLES`);  
  - an action: Create Poll for those who may create, in place of the inline link; See Trending polls on Polls You Voted In and Following, which switches tabs in place.  
  A line under a full grid, and the no-permission line, stay plain (`.is-plain`), with no icon, headline or button.  
- `src/public/empty-tab-line-m3.css`: the card (420px wide at most, 20px corners as the poll cards, elevation 2, surface), the 48px icon in the brand green, the headline in the title font at title-large, and the action as a filled button.  
  ![Polls You Voted In, empty, in headless Chrome at 900px](empty-card-tweak86.png)  
- Tests: `tests/client-tabs-026.test.ts`, 2 updated (the action in place of the inline link) and 1 added (icon, headline, line, and See Trending polls switching tabs).  
  Tests written, not run (Run Tests not ticked).  
- `tasks.md`: T119.  


## TWEAK87 Decisions For The Older Test Failures  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

```
The 33 older failures need a decision for each: whether the test or the code is now right.
```

Provide a list of the decisions I need to make to fix the test failures.   

### RECOMMENDATION  

2026-12-10 10:51 — the decisions, one per line of difference, from the 2026-12-09 full run (37 failed; 33 of them already failed on `11274d8`).  
"Test is behind" means the code is the newer, deliberate change and only the test needs updating: say "agree" and it is done.  
The others are real choices.  

**Real choices**  

D1. **darkcyan vs teal** (`color-contrast` light and dark, `poll-card-assets`): tweaks 20–25 darkened darkcyan `#399FA2` → `#2D7F80`, now ΔE 4.4 from teal `#007A7E`; the rule is ΔE ≥ 13. (a) pick a new darkcyan or teal that keeps ΔE 13 and the Required contrast pairs; (b) keep `#2D7F80` and exempt that one pair; (c) go back to `#399FA2`.  
D2. **The Dark bar palette** (`bar-palette`): `pollCard.js` keeps the old Dark twins (`#500010` maroon …), used only if TWEAK27's trial switch `DARK_BARS_AS_LIGHT` is turned off; `barPalette.ts` already lists Dark = Light. (a) make TWEAK27 permanent: `pollCard.js`'s Dark list becomes the Light list (or goes, with the switch); (b) keep the trial switch, and the test compares the list the switch selects.  
D3. **Notes over 300 characters** (`client-admin-wizard` "refuses Done, Next and Save above 300 characters"): the notes editor closes on Done at 301 characters. This may be a real bug (Step 2's notes field may no longer be the one the test opens). Agree to a debug run of that one test, then fix the code or the test.  
D4. **Un-hide decided in the browser** (`polls-editing-eligibility`): TWEAK19 chooses Hide or Un-hide/Show from `pollState === "ARCHIVED"` in `adminCard.js`, and the rule says the action menu follows the server's booleans only. (a) choose by the server's `canUnhide` (Un-hide when it is true); (b) allow this one read of `pollState` in the test.  
D5. **The 480px phone block** (`phone-sheets` "one phone-query block holding only tokens" and "no older boundary left"): TWEAK59 and TWEAK67–69, 76 added a second `@media (max-width: 480px)` block of rules to `phone-m3.css`. (a) move it to `header-tab-bar-m3.css` (the header and Tab Bar's own sheet) and allow 480px there; (b) allow a 480px block in `phone-m3.css`.  
D6. **Read more letter spacing** (`m3-assets`): the notes' and voting instruction's Read more use −1.0 × label-medium tracking; the test wants 0.75 ×. Which?  
D7. **Poll title line height** (`m3-assets` "paints a poll card's title section"): the card title is `line-height:1.2` (Colour contrast tweaks); the test wants 1.0. Which?  
D8. **Phone bar labels** (`phone-sheets`, 2 tests): `--bar-font-size` is 1.2 × label-large (VOTING-FACE-INSTRUCTIONS tweaks 142–250); the tests want 1.25 ×. Which?  
D9. **Tab Bar dropdown close time** (`client-tab-bar-scroll`): `--crowdpoll-tab-bar-menu-close-duration` is 0ms; the test wants 150ms. Which?  
D10. **Add your own choice** (`client-add-choice`, 2 tests): the field's bottom margin is 10px (TWEAK123 says 4px below its line), and a viewer who may add sees 7 bars where the test wants 9. Keep 10px and 7, or bring back 4px and 9?  
D11. **Phone maximized view** (`client-phone-view`, 2 tests): after Discard vote the maximized view closes (the test wants it to stay open on the card), and a poll with no extras shows the Results section (the test wants none). Keep today's behaviour (the tests are updated), or restore the old?  
D12. **Device events in production** (`infra-config`): `infra/app.tf` has `ENV_DEVICE_EVENTS_ENABLED = "true"` (tweaks 56–68); the test wants collection off by default. Keep it on (the test is updated), or turn it off?  

**The test is behind** (agree, and only the tests change)  

D13. One button row in the wizard (POLL-CARD-MODAL removed the top footer): the two footer tests, and the line-graph banner's place (3 tests).  
D14. "Archive Poll" is "Hide Poll" in the menu (TWEAK05): `client-card-dialog`.  
D15. Go Live on the next-step line is `m3-tonal-btn card-publish-btn` (TWEAK17), no longer `btn-header-primary`.  
D16. The link preview help reads "Optional. If you would like a message…" (tweaks 46–55).  
D17. The Choices preview has no line above it (removed in tweaks 01–19), and the preview is found before the list opens: `client-admin-choices-field`, 2 tests.  
D18. The help under a message's label is italic (`font-style:italic`): `phone-sheets`, 2 tests (admin and manage).  
D19. The tests read the wrong rule: the Close X ring (the ring is in a later rule of the same selector), the 70% button height (a later `@media not all and (max-width:640px)` block), `.admin-result-title`'s label-small size (the rule is now grouped). The tests find the rule the way the sheets now write it.  
D20. The E1 email says "did not" (TWEAK74, no contractions): `email-layout`.  
D21. The Contact Us title is "Contact Us · CrowdPoll™": `legal-pages`.  

**Not in the 33:** the three `extractPolitico` reference-page tests (they run only where the git-ignored reference pages exist) extract about a tenth of the expected points. That is a separate decision, D22: investigate the extractor, or re-record the expected counts.  

Answer with the letters, e.g. "D1 a, D2 a, D3 agree, D4 a, D5 a, D6 0.75, … D13–D21 agree"; any line left out stays as it is.  

### ACCEPTED RECOMMENDATION  

2026-12-10 10:51 — the list above is the deliverable (TWEAK87 asks only for the decisions); no code or test changed. The fixes follow as new tweaks, or in reply to the list.

## TWEAK88 Settle The Older Test Failures  
[ ] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


D1. **darkcyan vs teal** (`color-contrast` light and dark, `poll-card-assets`): tweaks 20–25 darkened darkcyan `#399FA2` → `#2D7F80`, now ΔE 4.4 from teal `#007A7E`; the rule is ΔE ≥ 13. (a) pick a new darkcyan or teal that keeps ΔE 13 and the Required contrast pairs; (b) keep `#2D7F80` and exempt that one pair; (c) go back to `#399FA2`.  
D2. **The Dark bar palette** (`bar-palette`): `pollCard.js` keeps the old Dark twins (`#500010` maroon …), used only if TWEAK27's trial switch `DARK_BARS_AS_LIGHT` is turned off; `barPalette.ts` already lists Dark = Light. (a) make TWEAK27 permanent: `pollCard.js`'s Dark list becomes the Light list (or goes, with the switch); (b) keep the trial switch, and the test compares the list the switch selects.  
D3. **Notes over 300 characters** (`client-admin-wizard` "refuses Done, Next and Save above 300 characters"): the notes editor closes on Done at 301 characters. This may be a real bug (Step 2's notes field may no longer be the one the test opens). Agree to a debug run of that one test, then fix the code or the test.  
D4. **Un-hide decided in the browser** (`polls-editing-eligibility`): TWEAK19 chooses Hide or Un-hide/Show from `pollState === "ARCHIVED"` in `adminCard.js`, and the rule says the action menu follows the server's booleans only. (a) choose by the server's `canUnhide` (Un-hide when it is true); (b) allow this one read of `pollState` in the test.  
D5. **The 480px phone block** (`phone-sheets` "one phone-query block holding only tokens" and "no older boundary left"): TWEAK59 and TWEAK67–69, 76 added a second `@media (max-width: 480px)` block of rules to `phone-m3.css`. (a) move it to `header-tab-bar-m3.css` (the header and Tab Bar's own sheet) and allow 480px there; (b) allow a 480px block in `phone-m3.css`.  
D6. **Read more letter spacing** (`m3-assets`): the notes' and voting instruction's Read more use −1.0 × label-medium tracking; the test wants 0.75 ×. Which?  
D7. **Poll title line height** (`m3-assets` "paints a poll card's title section"): the card title is `line-height:1.2` (Colour contrast tweaks); the test wants 1.0. Which?  
D8. **Phone bar labels** (`phone-sheets`, 2 tests): `--bar-font-size` is 1.2 × label-large (VOTING-FACE-INSTRUCTIONS tweaks 142–250); the tests want 1.25 ×. Which?  
D9. **Tab Bar dropdown close time** (`client-tab-bar-scroll`): `--crowdpoll-tab-bar-menu-close-duration` is 0ms; the test wants 150ms. Which?  
D10. **Add your own choice** (`client-add-choice`, 2 tests): the field's bottom margin is 10px (TWEAK123 says 4px below its line), and a viewer who may add sees 7 bars where the test wants 9. Keep 10px and 7, or bring back 4px and 9?  
D11. **Phone maximized view** (`client-phone-view`, 2 tests): after Discard vote the maximized view closes (the test wants it to stay open on the card), and a poll with no extras shows the Results section (the test wants none). Keep today's behaviour (the tests are updated), or restore the old?  
D12. **Device events in production** (`infra-config`): `infra/app.tf` has `ENV_DEVICE_EVENTS_ENABLED = "true"` (tweaks 56–68); the test wants collection off by default. Keep it on (the test is updated), or turn it off?  

**The test is behind** (agree, and only the tests change)  

D13. One button row in the wizard (POLL-CARD-MODAL removed the top footer): the two footer tests, and the line-graph banner's place (3 tests).  
D14. "Archive Poll" is "Hide Poll" in the menu (TWEAK05): `client-card-dialog`.  
D15. Go Live on the next-step line is `m3-tonal-btn card-publish-btn` (TWEAK17), no longer `btn-header-primary`.  
D16. The link preview help reads "Optional. If you would like a message…" (tweaks 46–55).  
D17. The Choices preview has no line above it (removed in tweaks 01–19), and the preview is found before the list opens: `client-admin-choices-field`, 2 tests.  
D18. The help under a message's label is italic (`font-style:italic`): `phone-sheets`, 2 tests (admin and manage).  
D19. The tests read the wrong rule: the Close X ring (the ring is in a later rule of the same selector), the 70% button height (a later `@media not all and (max-width:640px)` block), `.admin-result-title`'s label-small size (the rule is now grouped). The tests find the rule the way the sheets now write it.  
D20. The E1 email says "did not" (TWEAK74, no contractions): `email-layout`.  
D21. The Contact Us title is "Contact Us · CrowdPoll™": `legal-pages`.  

**Not in the 33:** the three `extractPolitico` reference-page tests (they run only where the git-ignored reference pages exist) extract about a tenth of the expected points. That is a separate decision, D22: investigate the extractor, or re-record the expected counts.  

### RECOMMENDATION

The list has no choices marked, so here is a recommended choice for each line.  
The rule behind most of them: the code is what you approved on screen, tweak by tweak, so the test follows the code unless the code breaks a rule of the project.  
Accept takes every line as recommended;  
to differ, name the lines, e.g. `Accept, but D6 0.75 and D12 off`.  
Tests are written or updated for every line but not run (Run Tests is not ticked);  
D3 alone needs one run of one test to find the cause.

- **D1 darkcyan vs teal:** already settled by your palette (TWEAK90): `#387000` passes ΔE 13.  
  What is left goes with TWEAK91 (the name darkgreen, the preview switch, the two stale overrides, `poll-card-assets`).
- **D2 Dark palette:** already done, as (a), by your edit: `pollCard.js`'s Dark list is the Light list.
- **D3 Notes over 300 characters:** run that one test with a trace, then fix whichever is wrong.  
  If the editor really closes, the code is fixed (Done must not close above 300);  
  if the test opens the wrong field, the test is fixed.
- **D4 Un-hide:** (a) choose by the server's `canUnhide` in `adminCard.js`, as the rule asks; no server change, `canUnhide` is already sent.
- **D5 The 480px block:** (a) move it from `phone-m3.css` to the end of `header-tab-bar-m3.css`, whose rules it changes (the brand, the Tab Bar, Create Poll);  
  `phone-sheets` then allows a 480px query in that sheet only.
- **D6 Read more letter spacing:** keep the code's −1.0 × and update `m3-assets`.
- **D7 Poll title line height:** keep the code's 1.2 and update `m3-assets`.
- **D8 Phone bar labels:** keep the code's 1.2 × and update `phone-sheets` (2 tests).
- **D9 Tab Bar dropdown close time:** keep the code's 0ms and update `client-tab-bar-scroll`.
- **D10 Add your own choice:** keep 10px and 7 bars and update `client-add-choice` (2 tests).
- **D11 Phone maximized view:** keep today's behaviour and update `client-phone-view` (2 tests).  
  If Discard vote closing the view is not what you want, say `D11 restore` and the code changes instead.
- **D12 Device events:** keep them on in production (`ENV_DEVICE_EVENTS_ENABLED = "true"`, turned on with TWEAK66's work) and update `infra-config`.
- **D13–D21:** agree;  
  only the tests change, each to what the code now does.
- **D22 `extractPolitico`:** not part of this tweak;  
  it needs its own investigation of the extractor, best as a new tweak.

Files: `src/public/adminCard.js` and `manageCard.js` (D4), `src/public/phone-m3.css` and `header-tab-bar-m3.css` (D5), possibly `src/public/notesEditor.js` or `adminCard.js` (D3), and the tests `client-admin-wizard`, `client-admin-choices-field`, `client-card-dialog`, `client-add-choice`, `client-phone-view`, `client-tab-bar-scroll`, `m3-assets`, `phone-sheets`, `polls-editing-eligibility`, `email-layout`, `infra-config`, `legal-pages`.  
Artifacts: `tasks.md` (a T-line for this tweak).  
2026-12-10 12:05

### ACCEPTED RECOMMENDATION

Accepted as recommended, with two changes found while doing it (D3, D5).  
Tests postponed (Run Tests not ticked);  
every updated test below was written but not run, so the tweak is unverified by a run.  
`npx tsc --noEmit` passes.

- **D1, D2:** done by your palette edit (TWEAK90);  
  the rest goes with TWEAK91.
- **D3:** no run was needed.  
  TWEAK38 raised the notes limit to 400 (`NOTES_MAX = 400`), so 301 characters is allowed and the test was behind.  
  `client-admin-wizard` "refuses Done, Next and Save above 400 characters" now types 401.
- **D4:** `adminCard.js` and `manageCard.js` choose Un-hide/Show by `current.canUnhide`, not `pollState`;  
  the server sets `canUnhide` exactly when the poll is hidden, so nothing changes on screen.  
  `polls-editing-eligibility` passes as written.
- **D5: option (b), not (a).**  
  `header-tab-bar-m3.css` loads before `phone-m3.css` on every page, so the moved rules would lose to `phone-m3.css`'s own 640px rules (`.tab-bar-wrap{ padding-inline:16px; }` would undo TWEAK67's 8px).  
  The block stays in `phone-m3.css`;  
  `phone-sheets` allows it there only: the one-block test accepts one `@media (max-width: 480px)` block after the 640px one, and the boundary test allows that one query.
- **D6:** `m3-assets` Read more letter spacing: −1.0 × label-medium tracking.
- **D7:** `m3-assets` card title `line-height:1.2`.
- **D8:** `phone-sheets` bar labels 1.2 × label-large (2 tests);  
  the ballot's labels stay 1.25 × (that assertion could never match before: it kept spaces that `declarationsOf` removes).
- **D9:** `client-tab-bar-scroll`: every menu closes at once, the Tab Bar's dropdowns at 0ms.
- **D10:** `client-add-choice`: the two viewers must see the same number of bars, whatever the area holds (no fixed 9);  
  `.add-own-field` margin 10px.
- **D11:** `client-phone-view`: Discard vote closes the maximized view;  
  a poll with no extras shows its results in their place.
- **D12:** `infra-config`: collection is on in production (`"true"`).
- **D13:** `client-admin-wizard`: one button row (2 footer tests);  
  the step circles follow the status line.
- **D14:** `client-card-dialog`: Hide Poll.
- **D15:** `client-admin-wizard`: Go Live is `button.card-publish-btn`.
- **D16:** `client-admin-wizard`: the link preview help begins `Optional.`.
- **D17:** `client-admin-choices-field`: the preview is checked before the list opens;  
  no line above it.
- **D18:** `phone-sheets`: the help under a message's label is italic (admin and manage).
- **D19:** `m3-assets` Close X ring read from the selector's last rule;  
  `phone-sheets` 70% height read from the off-phone block that holds it, with Go Live left out as the Copy poll link is;  
  the admin list's title and subtitle are sized by `admin-search-m3.css` on every device (TWEAK45), and the phone sheet must not size them.
- **D20:** `email-layout`: `If you did not ask to log in`.
- **D21:** `legal-pages`: `Contact Us · CrowdPoll™`.
- **D22:** not part of this tweak.

Code: `src/public/adminCard.js`, `src/public/manageCard.js`.  
Tests: `client-admin-wizard`, `client-admin-choices-field`, `client-card-dialog`, `client-add-choice`, `client-phone-view`, `client-tab-bar-scroll`, `m3-assets`, `phone-sheets`, `infra-config`, `email-layout`, `legal-pages`.  
Artifacts: `tasks.md` (T123).  
2026-12-10 12:11

## TWEAK89 Does The Dark Palette Choice Resolve D1  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For  
D2. **The Dark bar palette**  
(a) make TWEAK27 permanent: `pollCard.js`'s Dark list becomes the Light list  

Does this resolve D1?  

### RECOMMENDATION  

2026-12-10 11:47 — **No: D2 (a) does not resolve D1.**  
D1 fails because two Light palette colours are too close: darkcyan `#2D7F80` and teal `#007A7E` are ΔE 4.4 apart, and the rule is ΔE 13.  
Dark already draws those two colours as Light (TWEAK27's switch is on): the failing Dark test reports the same fills, `#2D7F80` and `#007A7E`.  
Making TWEAK27 permanent only removes `pollCard.js`'s unused Dark list, which fixes `bar-palette` (D2) and nothing else.  
D1 still needs one of its own options: (a) a new darkcyan or teal at least ΔE 13 apart, (b) exempt the pair, or (c) darkcyan back to `#399FA2`.  
After D2 (a), a change made for D1 is checked once, in Light, and Dark follows it.  

### ACCEPTED RECOMMENDATION  

2026-12-10 11:47 — answered: D2 (a) does not resolve D1; no code or test changed.  

## TWEAK90 Does The New Palette Pass The Tests  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I changed the color pallete in  
`main/src/polls/barPalette.ts` and `main/src/public/pollCard.js` to replace darkcyan `#2D7F80` with `#387000`. 
And reordered the colors a bit.  

Does this new palette pass the tests?

### RECOMMENDATION  

2026-12-10 11:59 — **Mostly yes: the new palette passes the colour checks. One test still pins the old list, and the preview switch was left on.** Checked against the tests' own arithmetic, without running the suite (Run Tests is not ticked).  

- **`color-contrast` ΔE, Light and Dark (D1): passes.** The closest pair is now darkslateblue `#1A539E` and cornflowerblue `#0579C7`, ΔE 16.5 (the rule is 13). `#387000`'s nearest neighbour is olive `#7B7924`, ΔE 26.8. White text on `#387000` is 6.0:1, above the selected row's 4.5.  
- **`bar-palette` (D2): passes.** `pollCard.js`'s Dark list is now the Light list, as in `barPalette.ts`, so D2 (a) is done.  
- **`poll-card-assets` "draws results from the fifteen base palette colours, in order": still fails.** It pins the old list and order (`#399FA2` darkcyan fifth). It needs updating to the new list.  
- **`PALETTE_PREVIEW_FILL` is `true` in `pollCard.js`.** Every bar is drawn half filled, whatever its share. Its guard test looks for the old name `PALETTE_PREVIEW_HALF_FILL`, so it will not catch this. Any test that checks a bar's fill width is likely to fail while it is on. Set it to `false` before the full run and before a release, and point the guard at the new name.  
- **The name:** `#387000` is a green; the nearest CSS name is **darkgreen** (ΔE 10.8), not darkcyan. A name test does not exist, but the creator's picker shows the name.  
- **Left behind:** `TEXT_ON_FILL_OVERRIDES` and its Dark twin in `pollCard.js` still hold `'#2D7F80'` entries, which nothing uses now. `#387000` needs no override.  

Recommended follow-up, as one tweak: rename `#387000` to darkgreen in both lists, set `PALETTE_PREVIEW_FILL` to `false` and fix its guard's name, remove the two `#2D7F80` overrides, and update `poll-card-assets` to the new list.  

### ACCEPTED RECOMMENDATION  

2026-12-10 11:59 — answered: the palette passes the ΔE and Dark-list checks; `poll-card-assets` needs the new list, and `PALETTE_PREVIEW_FILL` is still `true`. No code or test changed.  

## TWEAK91 Palette Follow-Up After TWEAK90  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

```
Recommended follow-up, as one tweak: rename `#387000` to darkgreen in both lists, set `PALETTE_PREVIEW_FILL` to `false` and fix its guard's name, remove the two `#2D7F80` overrides, and update `poll-card-assets` to the new list.  
```  
Accept

### RECOMMENDATION

As written (the follow-up from TWEAK90):  
rename `#387000` in both lists of `pollCard.js` and `barPalette.ts`, set `PALETTE_PREVIEW_FILL` to `false` and point its guard test at that name, settle the two `#2D7F80` overrides, and update `poll-card-assets` to the new list.  
2026-12-10 12:14

### ACCEPTED RECOMMENDATION

Done, with two changes found while doing it:

- **The name is `olivedrab`, not `darkgreen`.**  
  The Yes colour is already named `darkgreen`, and `bar-palette` requires every name in the creator's palette to be unique;  
  `olivedrab` is the next-nearest CSS name (ΔE 15.1) and is not used.  
  In `RESULTS_PALETTE_ENTRIES` and `RESULTS_PALETTE_ENTRIES_DARK` (`pollCard.js`), and `RESULTS_PALETTE` and `RESULTS_PALETTE_DARK` (`barPalette.ts`).
- **The `#2D7F80` overrides are replaced by `#387000`, not removed.**  
  `TEXT_ON_FILL_OVERRIDES` and `TEXT_ON_FILL_OVERRIDES_DARK` list every palette colour (white text in Light, black in Dark), so `#387000` takes darkcyan's entries and is drawn as the others are.
- `PALETTE_PREVIEW_FILL` is `false`: bars are drawn at their real share again.
- Tests: `bar-palette` "draws bars at their real share" now looks for `const PALETTE_PREVIEW_FILL = true;`;  
  `poll-card-assets` "draws results from the fifteen base palette colours, in order" pins the new list (`#387000 olivedrab` after peru).  
  Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.
- Artifacts: `tasks.md` (T124).  
2026-12-10 12:14

## TWEAK92 Which Tests Remain To Be Fixed  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

What test remain to be fixed?

### RECOMMENDATION

Of the 37 failures in the 2026-12-09 full run, only the three `extractPolitico` reference-page tests (D22) are left without a fix.  
Everything else has been addressed, but none of it has been confirmed by a run.

- **Addressed (34), written but not run:**
  - `client-home` "shows the queued notice …" (2026-12-10, before TWEAK87);
  - the 33 older failures: TWEAK88 (D3–D21), and the palette ones (D1, D2) by TWEAK90 and TWEAK91 (`bar-palette`, `poll-card-assets`, `color-contrast` Light and Dark).
- **Left (3), D22:** `tests/extract/integration/extractPolitico.test.ts`: Macron, Spain and UK reference pages give about a tenth of the expected points (324 of 3,446; 507 of 5,430; 563 of 6,018).  
  They run only where the git-ignored reference pages exist.  
  The extractor has not changed since `11274d8`, so either the reference pages on disk changed or the extractor never handled them in full;  
  that needs its own tweak to investigate.
- **Worth watching in the next run:** the tests TWEAK88 rewrote against behaviour rather than text (D10's bar count, D11's closed view and `results` section, D13's step-circle position), and `client-bar-colours`, whose list of white-text colours still names `#399FA2` (harmless: `#387000` gets white by contrast too).

Next step: a full `npm test` run (about 30 minutes) to confirm the 34, then a tweak for D22.  
2026-12-10 12:15

### ACCEPTED RECOMMENDATION

2026-12-10 12:15 — answered: only D22 (`extractPolitico`, 3 tests) remains unfixed;  
the other 34 are fixed in the tests or code but unverified until the next full run.  
No code or test changed.

## TWEAK93 Politico Reference Pages Extracted In Full  
[ ] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

```
- **Left (3), D22:** `tests/extract/integration/extractPolitico.test.ts`: Macron, Spain and UK reference pages give about a tenth of the expected points (324 of 3,446; 507 of 5,430; 563 of 6,018).  
  They run only where the git-ignored reference pages exist.  
  The extractor has not changed since `11274d8`, so either the reference pages on disk changed or the extractor never handled them in full;  
  that needs its own tweak to investigate.  
```  

Make a recommendation.

### RECOMMENDATION

**The cause is a real extractor bug, exposed by the pages saved again on 2026-12-08.**  
Their date axis runs over a whole calendar year: `2026, Feb … Oct, Nov, Dec`, with the focus date `Nov 29, 2026`.  
`dateTicks` (`devScripts/extract/politicoGraph.ts`) dates a month label later than the focus month in the year before, so `Dec` became December 2025;  
the scale, drawn from the first tick to the last, then ran backwards, and each line came out reversed over about 324 days.  
The full history is still in the page (France: 3,484 points per line, back to x = −10,266).  
The Dec 8 JSON files in `polldata/` are wrong in the same way (UK ends `06/16/27` with the 2010 values).

- **Fix:** a month label takes the year of the nearest 4-digit label to its left;  
  only months with no year label before them keep the focus-date rule.
- **Unit test** (`tests/extract/unit/politicoGraph.test.ts`): an axis `2026 … Nov, Dec` with the focus on `Nov 29, 2026` dates `Dec` as December 2026.
- **Reference tests** (`extractPolitico.test.ts`): re-recorded from the fixed output on the Dec 8 pages.
- Tests written, not run (Run Tests not ticked).  
2026-12-10 12:30

### ACCEPTED RECOMMENDATION

Done as recommended.

- `devScripts/extract/politicoGraph.ts` `dateTicks`: months take the year of the year label to their left.
- Checked by running the extractor (not the tests) on the three Dec 8 pages: full histories, dates strictly increasing, the same warnings as before.
  - France: 3,484 points, `05/17/17` to `11/29/26`;  
    warning `line "No Opinion" has 1 point(s); left out`.
  - Spain: 5,458 points, `12/15/11` to `11/23/26`;  
    warning `legend "AR" has no drawn line; left out`.
  - UK: 6,053 points, `05/06/10` to `11/30/26` (the focus date);  
    no warning.
- Tests: `politicoGraph.test.ts` "keeps months after the focus month in the year labelled to their left" (added);  
  `extractPolitico.test.ts` reference pages: counts, first and last points re-recorded (France's first point is now 53.6 / 35.5 and Spain's 45.5 / 27.9, as the new pages draw them).  
  Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.
- **Not done:** the three JSON files in `polldata/` (git-ignored) still hold the wrong Dec 8 output.  
  `npm run extract-all-polldata` skips them, since their inputs are unchanged;  
  regenerate each with `npm run extract-politico polldata/<name>.yaml`, and reload any poll loaded from them since Dec 8.
- Artifacts: `tasks.md` (T126).  
2026-12-10 12:30

## TWEAK94 Settle The Six Remaining Test Failures  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

1,2a,3a,4,5a,6

### RECOMMENDATION

The six failures of the full run of 2026-12-10, with the choices given in the requirement:

1. `client-admin-creator`: look for `current.canUnhide ? stateButton(…Un-hide…)` (TWEAK88's code).
2. (a) `polls-editing-eligibility`: the test leaves out `rowStateWords` (the status words), which offers no action.
3. (a) `pollCard.js` `SEMANTIC_AFFIRMATIVE_COLOR_DARK` `#00872C` → `#006120`, as `barPalette.ts` has it (Dark drawn as Light);  
   `devScripts/COLOR-CONTRAST.md` says the same.
4. `line-graph-ui`: blue's Dark line is `#4444FD`, not royalblue `#006EFE`.
5. (a) `phone-sheets`: the three hand-set scales below 1 join the allowed list (`body-medium-size × 0.9`, `body-medium-line-height × 0.8`, `body-large-size × 0.9`).
6. `client-phone-view`: settled from the code, without a debug run.  
   The `Bare` poll is a tap poll, so `tabs.js` hides its Vote tab;  
   the view stays on Poll Results, and the greyed Voters tab does not move it.  
   The test now expects that.

Tests written, not run (Run Tests not ticked).  
2026-12-10 15:02

### ACCEPTED RECOMMENDATION

Done as recommended.

- Code: `src/public/pollCard.js` (Dark Yes `#006120`), `devScripts/COLOR-CONTRAST.md`.
- Tests: `client-admin-creator`, `polls-editing-eligibility`, `line-graph-ui`, `phone-sheets`, `client-phone-view`;  
  `bar-palette` passes with the code change.
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.
- Artifacts: `tasks.md` (T127).  
2026-12-10 15:02

## TWEAK95 Load The Regenerated Politico Polls  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The three yaml files have been updated:  
```
- **Not done:** the three JSON files in `polldata/` (git-ignored) still hold the wrong Dec 8 output.  
  `npm run extract-all-polldata` skips them, since their inputs are unchanged;  
  regenerate each with `npm run extract-politico polldata/<name>.yaml`, and reload any poll loaded from them since Dec 8.
- Artifacts: `tasks.md` (T126).  
```
What's next ? 

### RECOMMENDATION

The three Politico JSON files in `polldata/` were regenerated on 2026-12-10 and are now right:

- France: 3,484 points, `05/17/17` to `11/29/26`.
- Spain: 5,458 points, `12/15/11` to `11/23/26`.
- UK: 6,053 points, `05/06/10` to `11/30/26`.
- Dates strictly increasing in all three, the same as the extractor's check in TWEAK93.

Next: load them into the database, replacing the Dec 8 polls.

- Run `npm run populate-all-polls` with the development settings (it needs `ENV_DATABASE_URL`).  
  It loads only JSON files that changed since its last run, so here the three Politico polls;  
  each poll keeps its id and choices (matched by label) and its simulated votes are rewritten.
- Without a shared cache (`ENV_VALKEY_URL`), restart the server afterwards to see the new counts.
- No code, test or artifact changes.  
2026-12-10 15:05

### ACCEPTED RECOMMENDATION

Verified the three JSON files;  
the reload (`npm run populate-all-polls`) is the developer's step, since it writes to the development database with the developer's settings.

- No code, test or artifact changes;  
  no task line added.  
2026-12-10 15:05

## TWEAK96 Poll Card Width In The Grid View On Phones  
[ ] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Question:  
One phone devices 480px,  
what is the preset width of Poll Cards in the Grid view?  

### RECOMMENDATION

Answer: **420px**, centred.  
On a 480px-wide phone the Grid view has one column, and a Poll Card is 420px wide with 30px on each side.

- `tabs.css` and `phone-card-m3.css`: at 640px and below, `.card-grid` is one column (`minmax(0, 1fr)`).
- `phone-m3.css`: `.container` has `padding-inline:14px`, so the column is 480 − 28 = 452px wide.
- `pollCard.css`: `.card-viewport` is `width:100%; max-width:420px; margin:0 auto`, so the card stops at 420px and is centred;  
  no phone sheet changes that cap.
- Below 448px a card fills the column: viewport − 28px (362px on a 390px phone, 347px on 375px).
- The 480px block in `phone-m3.css` (TWEAK59, TWEAK67–69, 76) changes the header and Tab Bar only, not the card width.

A question only: no code, test or artifact changes.  
2026-12-10 15:27

### ACCEPTED RECOMMENDATION

Answered: 420px on a 480px phone (the card's `max-width:420px`), centred in a 452px column.

- No code, test or artifact changes;  
  no task line added.  
2026-12-10 15:27

## TWEAK97 Grid Card At Most 370px On Small Phones  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
on phone devices at 480px viewport:  

 As a temporary change for the purposes of experimenting with the design,  
 set the max width of a Po0ll Card in the Grid view to 370px

### RECOMMENDATION

A temporary limit in the 480px block of `src/public/phone-m3.css` (the block TWEAK59 started, sized to phones up to 480px wide):

- `.card-grid .card-viewport:not(.maximized-card-viewport){ max-width:370px; }`.
- Grid cards only: the maximized card (`.maximized-card-viewport`, in its own grid) keeps its width;  
  the card stays centred (`margin:0 auto` in `pollCard.css`).
- On a 480px phone the card is 370px with 55px each side, instead of 420px with 30px;  
  phones under 398px are unchanged (the column is already narrower than 370px).
- No comment in the sheet: `phone-sheets` allows no `/*` in `phone-m3.css`, so the TWEAK97 note is on the test.
- To undo: delete that one line, and the test `the Grid card on a small phone`.
- Test: `tests/phone-sheets.test.ts` `the Grid card on a small phone` (the rule is inside the 480px block).

Tests written, not run (Run Tests not ticked).  
2026-12-10 15:31

### ACCEPTED RECOMMENDATION

Done as recommended.

- `src/public/phone-m3.css`: the 370px limit in the 480px block.
- `tests/phone-sheets.test.ts`: `the Grid card on a small phone` (added).  
  Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.
- Artifacts: `tasks.md` (T128).  
2026-12-10 15:31

## TWEAK98 Brushed Metal Page Background  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I have what I need from the previous design test.  
I reverted the change.  

Now I would like to experiment with a background for the page, not including the header,  
that uses the following CSS class:
```css
.brushed-metal {
    background:
        repeating-linear-gradient(
            0deg,
            #ffffff12 0px,
            #ffffff12 1px,
            #00000009 1px,
            #00000009 2px,
            transparent 2px,
            transparent 4px
        ),
        linear-gradient(
            110deg,
            #999999 0%,
            #e3e3e3 26%,
            #b5b5b5 49%,
            #efefef 72%,
            #a0a0a0 100%
        );

    border: 1px solid #929292;
    border-radius: 7px;

    box-shadow:
        inset 0 1px 1px #ffffffb0,
        0 3px 6px #00000022;
}
```

### RECOMMENDATION

Draw the brushed metal on `.page-decor`, the fixed layer every page already has behind its content (today it holds the four glows):

- `src/public/m3-tokens.css`, after `:root .page-decor{ … }`: `:root:not([data-theme="dark"]) .page-decor{ background: <the class's two gradients> }`.
- The header (`#site-header`, `background:var(--header-paper)`, z-index 41) and the Tab Bar (`--tab-bar-background`) keep their own backgrounds, so the metal is not under them.
- Light only: the metal is a light surface, and in Dark it would sit behind dark cards with light text;  
  Dark keeps the glows.
- Left out: the class's `border`, `border-radius` and `box-shadow`.  
  They belong to a panel;  
  the page layer fills the window and has no edge to draw them on.
- Every page with `.page-decor` gets it (home, Manage, Admin, the sign-in and legal pages);  
  the admin card's backdrop (`var(--page-decor-background)`) does not.
- To undo: delete that one rule.
- Your revert of TWEAK97 left its test behind (`phone-sheets` "the Grid card on a small phone"), which would now fail;  
  it is removed.
- Test: `tests/m3-assets.test.ts` "the brushed-metal page background" (the Light rule holds both gradients, no Dark rule, the header keeps its own background).

Tests written, not run (Run Tests not ticked).  
2026-12-10 16:09

### ACCEPTED RECOMMENDATION

Done as recommended.

- `src/public/m3-tokens.css`: the brushed-metal `.page-decor` rule for Light.
- `tests/m3-assets.test.ts`: "the brushed-metal page background" (added);  
  `tests/phone-sheets.test.ts`: the TWEAK97 test removed, with its reverted rule.  
  Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.
- Artifacts: `tasks.md` (T129).  
2026-12-10 16:09

## TWEAK99 Brand Green Brushed Metal  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The background looks great.  

I would like to experiment with giving it a subtle brand green color.  

Perhaps using:  
  --crowdpoll-green-10-percent:#EAF0ED;
  --crowdpoll-green-20-percent:#D5E1DA;
  --crowdpoll-green-30-percent:#C0D2C8;
  --crowdpoll-green-40-percent:#ABC3B5;

### RECOMMENDATION

Make the brushed metal brand green by swapping its five grey stops for the four CrowdPoll green tints, keeping the metal's light and dark bands in the same places:

| Stop | Grey (TWEAK98) | Green (TWEAK99) |
|---|---|---|
| 0% | `#999999` | `--crowdpoll-green-40-percent` `#ABC3B5` |
| 26% | `#e3e3e3` | `--crowdpoll-green-20-percent` `#D5E1DA` |
| 49% | `#b5b5b5` | `--crowdpoll-green-30-percent` `#C0D2C8` |
| 72% | `#efefef` | `--crowdpoll-green-10-percent` `#EAF0ED` |
| 100% | `#a0a0a0` | `--crowdpoll-green-40-percent` `#ABC3B5` |

- The fine brushed lines (the `repeating-linear-gradient`) are unchanged.
- The tints are lighter than the greys (darkest `#ABC3B5` against `#999999`), so the sheen is softer: subtle, as asked.
- The stops use the tokens (`var(--crowdpoll-green-…-percent)`), so a change to a tint follows here.
- Light only, as before;  
  your blank lines in the rule are kept.
- Test: `tests/m3-assets.test.ts` "the brushed-metal page background" now expects the green stops.

Tests written, not run (Run Tests not ticked).  
2026-12-10 16:20

### ACCEPTED RECOMMENDATION

Done as recommended.

- `src/public/m3-tokens.css`: the metal's stops are the CrowdPoll green tints.
- `tests/m3-assets.test.ts`: "the brushed-metal page background" updated.  
  Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.
- Artifacts: `tasks.md` (T130).  
2026-12-10 16:20

## TWEAK100 Brushed Metal Colours Final For Light  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I manually tweaked the colors in the page-decor background.  
The current colors are final for LIGHT mode.  

### RECOMMENDATION

Your stops stay as they are, and the code, test and colour record are brought in line with them:

- `src/public/m3-tokens.css`: the comment no longer calls the background an experiment, and describes your stops as final for Light;  
  the rule itself is untouched.
- `tests/m3-assets.test.ts` "the brushed-metal page background": expects your 13 stops (`--crowdpoll-metal-1`, `--paper`, green 5, 10 and 20%) and `--crowdpoll-metal-1: #d6dce2;`.
- `devScripts/COLOR-CONTRAST.md`: a change-log entry for the page background;  
  no Required pair changes, since cards, header and Tab Bar keep their own backgrounds.

Tests written, not run (Run Tests not ticked).  
2026-12-10 16:37

### ACCEPTED RECOMMENDATION

Done as recommended.

- Edited: `src/public/m3-tokens.css` (comment only), `tests/m3-assets.test.ts`, `devScripts/COLOR-CONTRAST.md`.  
  Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.
- Artifacts: `tasks.md` (T131).  
2026-12-10 16:37

## TWEAK101 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK102 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK103 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK104 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK105 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  
