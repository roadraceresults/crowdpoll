# Overview: `specs/20261206-110940-LOGIN-VERIFICATION-CODE`

## Document History

| Record | Value |
|---|---|
| Feature directory | `specs/20261206-110940-LOGIN-VERIFICATION-CODE` |
| Tweak file created | 2026-12-08 08:56 |
| Last updated | 2026-12-08 10:42 |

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


## TWEAK20 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK21 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK22 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK23 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK24 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  
