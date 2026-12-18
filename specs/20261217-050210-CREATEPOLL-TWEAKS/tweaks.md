# Overview: `specs/20261217-050210-CREATEPOLL-TWEAKS`

## Document History

| Record | Value |
|---|---|
| Feature directory | `specs/20261217-050210-CREATEPOLL-TWEAKS` |
| Tweak file created | 2026-12-17 05:02 |
| Last updated | 2026-12-18 12:14 |

Legend: `[ ]` open · `[X]` Resolved · `[-]` Resolved (manually)  
(or accepted as-is) by the developer.
Tick `Ready for Implementation` when a tweak is written and may be implemented; leave it empty (the default) while you are still writing it.
Tick `Run Tests` to have this tweak's automated tests written and run; leave it empty (the default) to postpone the run.

"Next" always returns the first `[ ]` item below whose `Ready for Implementation` box is ticked.
"Add" adds an empty tweak, numbered after the highest TWEAK in this file, at the end; "Add 3" adds three (at most 5).

The developer is expected to create the individual tweak requirements in this file, and then run the `/speckit-tweak` command to have the AI implement them, one at a time.  
Each tweak requirement initially carries an empty checkbox; tick it when the item is resolved or consciously accepted.  


# Tweaks

## TWEAK01 No Create Poll In The Hamburger Menu  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Remove the "CreatePlll" menu item from the main hamburger menu

### RECOMMENDATION

- `src/public/app.js`: remove the Create Poll item from the header's hamburger menu (`.avatar-menu`), with its greyed `Needs permission to create polls` form.  
  Draw the line before `Poll Administration` / `Manage Your Polls` only when that item is shown, so no menu has two lines together.  
  The Tab Bar's Create Poll link and the All tabs menu's item stay.  
- `src/public/header-single-column-m3.css` and `src/public/phone-m3.css`: remove the item's rules, which nothing matches any more.  
- Tests: `tests/client-create-poll-item.test.ts`, `tests/client-home.test.ts` and `tests/single-column-sheets.test.ts` follow the menu without the item.  

2026-12-17 05:04

### ACCEPTED RECOMMENDATION

- `src/public/app.js`: the hamburger menu has no Create Poll item for anyone: guest, member, creator or administrator.  
  `Poll Administration` / `Manage Your Polls` keeps its own group, drawn only when it is shown.  
  The Tab Bar's Create Poll link and the All tabs menu's item are unchanged.  
- `src/public/header-single-column-m3.css`: the three rules for the item and its reason removed.  
- `src/public/phone-m3.css`: the reason's font-size rule removed.  
- Tests updated:  
  - `tests/client-create-poll-item.test.ts`: the menu holds no Create Poll item, reason, `create=1` link or mark for any user;  
    the label lists and groups for an administrator, a member and a guest, with no empty group;  
    the icon test counts 8 links.  
  - `tests/client-home.test.ts`: the signed-in menu lists without `Create Your Own Polls`.  
  - `tests/single-column-sheets.test.ts`: no sheet styles `.avatar-menu-create-poll`.  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
- Not changed: contract C7 in `specs/20261210-220626-STREAMLINE-POLL-CREATION/contracts/ui.md` still describes the greyed menu item;  
  this session has no artifacts of its own.  

2026-12-17 05:04

## TWEAK02 Go Live Row Says You May Come Back Later  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

In the Poll Management/admin section,  

When the "Go Live" step setup-row-line reads:  
Final step: Click "Go Live"  

Change it to: 
Final step: Click "Go Live"  
You may come back later to do this.  

![alt text](image.png)

Also, 

### CLARIFICATIONS

1. The requirement ends with `Also,` and nothing after it.  
   Is there a second change still to be written, or is `Also,` left over?  
2. An invitation-only poll's ready row reads `Final step: Click "Go Live" and invite 3`.  
   Should `You may come back later to do this.` appear under that wording too, or only under `Final step: Click "Go Live"`?  
   - Recommended: under both, since both are the same ready row;  
     the change would go in `fillFinal()` in `src/public/setupChecklist.js`, which draws the row for both cards and the read view.  

2026-12-17 10:27

Answers (2026-12-17 10:29): 1 no, `Also,` is left over;  
2 yes, under both wordings.  

### ACCEPTED RECOMMENDATION

- `src/public/setupChecklist.js`: `fillFinal()` adds a second line, `You may come back later to do this.`, under the ready Go Live row's words.  
  It shows under `Final step: Click "Go Live"` and under `Final step: Click "Go Live" and invite 3`, on both cards and in the read view.  
  The blocked and live rows are unchanged.  
- Tests updated:  
  - `tests/client-setup-checklist.test.ts`: the ready row holds both lines;  
    the live row holds one line.  
  - `tests/client-setup-invitees.test.ts`: the invitation-only ready row holds `… and invite 3` and the new line.  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
- Not changed: the Go Live row's wording in `specs/20261210-220626-STREAMLINE-POLL-CREATION/contracts/ui.md` (C39) does not mention the new line;  
  this session has no artifacts of its own.  

2026-12-17 10:29

## TWEAK03 Card Header Like The Query Form Bar, Tighter Rows  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Refer top this image:  
![alt text](image-1.png)  

1. give the header of the Poll Card in the Poll Management/admin section  
the same style as the header of the Admin Search form,  
seen here:    
![alt text](image-2.png)  

If the card-state-value doesn't fit on one line, make it wraps as necessary.  

2. remove 1px margin/padding above and below each setup-row-head.  

3. reduce the line height in card-dates-pane to 75% of what it is. 

### RECOMMENDATION

All in `src/public/setup-checklist-m3.css`, the sheet both pages load, so the twin card sheets stay as they are.  

1. The card's header (`.card-readonly-header`) takes the look of the Admin Search form's `Collapse query form` bar (`.admin-search-toggle`):  
   - the tan `--crowdpoll-color-alternate-control` fill, a 1px `--crowdpoll-color-control` border, corners `20px 20px 0 0`, at least 40px high, padding `0 12px 0 16px`, the labels font;  
   - the text is `--crowdpoll-color-on-alternate-control` (black), not the bar's green;  
     green on tan is about 4.3:1, below the 4.5:1 that `devScripts/COLOR-CONTRAST.md` asks of text, and black on tan is already a Required pair;  
   - the state's detail, the hint and the header's icon buttons take the same black, so none is light text on tan in Dark;  
   - `.card-state` takes `flex:1 1 0; min-width:0` and `.card-state-value` wraps (`overflow-wrap:anywhere`), so a long state wraps and the icons stay on its line.  
2. `.setup-row-head` padding goes from `8px` to `7px` above and below, on wide screens (`7px 12px`) and on a phone (`7px 16px`).  
3. In `.card-dates-panel`, the labels' and values' line height becomes 75% of its token (`calc(… * 0.75)`), with the phone's smaller label token on a phone.  

Tests, written but not run: `tests/client-setup-checklist.test.ts` gets the header's rule, the 7px paddings in place of 8px, and the dates panel's line heights.  

2026-12-17 10:57

### ACCEPTED RECOMMENDATION

- `src/public/setup-checklist-m3.css`, on both the admin and the manage page:  
  1. The card's header (`.card-readonly-header`) has the query form bar's tan fill, green 1px border, `20px 20px 0 0` corners, 40px least height, padding and labels font.  
     Its text, the detail, the hint and the icon buttons are black (`--crowdpoll-color-on-alternate-control`), since green on tan is below 4.5:1.  
     The state takes the rest of the line and wraps (`overflow-wrap:anywhere`), so the icons stay on its line.  
  2. `.setup-row-head` padding is `7px 12px`, and `7px 16px` on a phone (was 8px above and below).  
  3. `.card-dates-panel` labels and values have 75% of their line height, with the label-small token on a phone.  
- Tests updated in `tests/client-setup-checklist.test.ts`:  
  - a new `the card’s header and dates panel` group: the header's rule matches the bar's, the state wraps, and the dates panel's line heights, the phone's included;  
  - the row head's padding tests expect 7px.  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
- No artifacts in this session.  

2026-12-17 10:58


## TWEAK04 Full-Width Card Header, Title Font, Tan Close X  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A followup to the previous TWEAK, item 1:  

![alt text](image-4.png)  

1. expand the header to the size of the panel

For the card-state-value:  
font-family: var(--crowdpoll-branding-title-font);
font-size: var(--md-sys-typescale-title-small-size);
font-weight: var(--md-sys-typescale-title-small-weight);
line-height: var(--md-sys-typescale-title-small-line-height);
letter-spacing: var(--md-sys-typescale-title-small-tracking)

card-state-hint
font-family: var(--crowdpoll-branding-labels-font);
font-size: var(--md-sys-typescale-body-medium-size);
font-weight: var(--md-sys-typescale-body-medium-weight);
line-height: calc(var(--md-sys-typescale-body-medium-line-height) * 0.75);
letter-spacing: var(--md-sys-typescale-body-medium-tracking);

For card-close:  
--crowdpoll-color-alternate-control:var(--crowdpoll-tan-light);
  --crowdpoll-color-on-alternate-control:#000000;

### RECOMMENDATION

- `src/public/setup-checklist-m3.css`:  
  1. The header reaches the card's edges and top, over the card's 1px border, so its green border and top corners take the card's place there:  
     `margin:-17px -19px 12px` (the card's `16px 18px` padding plus its border), and on a phone `margin-top:-11px; margin-inline:-21px` (the phone's `10px` / `20px` padding).  
  2. `.card-state-value` in the header takes the five declarations given, in the title font and Title Small.  
  3. `.card-state-hint` already has exactly the five declarations given;  
     no change.  
- `src/public/admin-card-m3.css` and `src/public/manage-card-m3.css`: `.card-close` takes `background:var(--crowdpoll-tan-light); color:#000000`, as the given `--crowdpoll-color-alternate-control` and `--crowdpoll-color-on-alternate-control` values say, keeping its green ring.  
- Tests, written but not run: `tests/client-setup-checklist.test.ts` (the header's margins and the state's and hint's type) and `tests/m3-assets.test.ts` (the X's colours in both sheets).  

2026-12-17 11:14

### ACCEPTED RECOMMENDATION

- `src/public/setup-checklist-m3.css`:  
  - the header's `margin:-17px -19px 12px`, with `margin-top:-11px; margin-inline:-21px` on a phone, where the phone sheets' `margin-bottom:16px` still applies;  
  - `.card-readonly-header .card-state-value`: the title font and Title Small's size, weight, line height and tracking.  
- `.card-state-hint`: unchanged, since it already matched.  
- `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`: the Close X is `--crowdpoll-tan-light` with a black cross;  
  black on tan-light is the pair the state buttons already use.  
- Tests updated:  
  - `tests/client-setup-checklist.test.ts`: two tests added to `the card’s header and dates panel`: the margins, the phone's included;  
    and the state's and hint's type;  
  - `tests/m3-assets.test.ts`: one test added to `every Close X (TWEAK21)`: the admin and manage X in tan-light with black.  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
- No artifacts in this session.  

2026-12-17 11:15

## TWEAK05 More Advanced Settings, Who-Voted Question Unfolded  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


Refer to this image:  
![alt text](image-5.png)  

1. For the "Who" step, "Title" step, "Choices" step:
change the text:  
"More options"  
To:  
"More advanced settings"  

2. For the "Who" step, 
"Anyone you send the link to" setting:   
Move the "Users can see who voted for what"  
question out of the "More options" section.  

For the "Who" step, 
"Users can see who voted fopr what" setting:   
Move the "Users can see who voted for what"  
question out of the "More options" section.  

### RECOMMENDATION

- Read the second paragraph of item 2, the one naming the `Users can see who voted fopr what` setting, as the `Only people you invite` setting, the other answer that has the question.  
- `src/public/adminCard.js` and `src/public/manageCard.js`, changed alike:  
  1. `moreOptions()`: the button and its region's `aria-label` read `More advanced settings`, on the Who, Title and Choices steps.  
  2. `buildStep1()`: `Users can see who voted for what` stands under the chosen answer, above `More advanced settings`, for `Anyone you send the link to` and `Only people you invite`;  
     only the message is left inside, so More advanced settings opens by itself only when the message has text.  
- `README.md`: the name, and where the question stands.  
- Tests, written but not run: `tests/client-setup-wording.test.ts` and `tests/client-admin-wizard.test.ts`.  

2026-12-17 11:30

### ACCEPTED RECOMMENDATION

- `src/public/adminCard.js`, `src/public/manageCard.js`:  
  - `More options` is now `More advanced settings` (the button and its region's `aria-label`) on the Who, Title and Choices steps;  
  - on the Who step the who-voted question is drawn after the chosen answer and before `More advanced settings`, for both private answers;  
    the step's own Tab order already puts it with the step's questions, before the step's button.  
- `README.md`: `More options` renamed throughout;  
  the Who passages say the question stands above `More advanced settings`.  
- Tests updated:  
  - `tests/client-setup-wording.test.ts`: the button's and region's name;  
    the question is outside the region and just above it;  
    Yes on the question no longer opens step 1's `More advanced settings`.  
  - `tests/client-admin-wizard.test.ts`: for both private answers, the question follows the answer, `More advanced settings` follows the question, and holds only the message.  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
- Not changed: C34 and C61 in `specs/20261210-220626-STREAMLINE-POLL-CREATION/contracts/ui.md` still say `More options` and put the question inside it;  
  this session has no artifacts of its own.  

2026-12-17 11:31


## TWEAK06 Close X Ring As Thick As The Icons  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Make the round outline of the X icon,  
have about the same thickness as the lines of the "Duplicate" icon and the "Copy link" icon.  

![alt text](image-6.png)

### RECOMMENDATION

- The Duplicate and Copy link icons are drawn with `stroke-width="2"` on a 24-unit box shown at 24px, so their lines are 2px thick (about 2.3px on a phone, at 28px).  
- `src/public/setup-checklist-m3.css`: `.poll-admin-card .card-readonly-header .card-close{ border-width:2px; }`, so the X's ring goes from 1px to 2px on both pages;  
  the button stays 30px, its border inside that size.  
- The twin card sheets keep their 1px ring rule, which `every Close X (TWEAK21)` in `tests/m3-assets.test.ts` checks for every Close X on the site.  
- Test, written but not run: `tests/client-setup-checklist.test.ts`.  

2026-12-17 11:34

### ACCEPTED RECOMMENDATION

- `src/public/setup-checklist-m3.css`: the card header's Close X has a 2px ring, the thickness of the Duplicate and Copy link icons' lines;  
  its colour, size and cross are unchanged.  
- Test added to `tests/client-setup-checklist.test.ts`: the 2px rule, and the `stroke-width="2"` of `icon-copy` and `icon-link` on both pages.  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
- No artifacts in this session.  

2026-12-17 11:34

## TWEAK07 Invitees Row Words, No Nobody-Invited Dialog, OK And Cancel  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

1. click the "Finish Set Up" button on the When step:  
![alt text](image-7.png)

2. for the Invitees row:  
![alt text](image-9.png)  
Change the text on the "Invitees" step from:  
"Enter email addresses"  
to: 
```
Enter email addresses
You may do this after "Go Live".    
```
3. The "Nobody is invited yet" dialog can be removed.  
The state will be "Go Live anyway"  
![alt text](image-10.png)     

4.  
![alt text](image-11.png)  
When the poll is Live but no Invitees have been entered,  
Change the text from:  
"Enter email addresses"
To: 
```
Enter email addresses
You may come back later to do this.  
```

When the poll is "Live" and there are no Invitees:  
change the card-state-hint  
from:  
"Click a step below to make a change"  
to: 
Final step: add email addresses to Invite participants.

5.  
![alt text](image-12.png)  
When the Invitees step is open  
is needs an OK Cancel row like the other steps:  
![alt text](image-13.png)

### RECOMMENDATION

In `src/public/adminCard.js` and `src/public/manageCard.js` alike:  

1. Item 1 sets the scene (after `Finish Set Up`);  
   nothing to change for it.  
2. `inviteRowLines()`: with nobody invited, `Enter email addresses` over `You may do this after "Go Live".` while the poll has not gone live.  
3. `goLive()`: no `Nobody is invited yet` dialog;  
   Go Live goes live at once, as `Go Live anyway` did.  
4. With nobody invited on a poll that has gone live: `Enter email addresses` over `You may come back later to do this.`;  
   a new `stateHint()` gives the live poll's `card-state-hint` the words `Final step: add email addresses to Invite participants.`, kept up to date when invitations change.  
5. Cancel and OK on the open Invitees row:  
   - in the wizard, `hasFooter()` no longer leaves them out (Cancel and OK already handle the row);  
   - on the read view, where the row opens in place, a new `readOnlyInviteFooter()` through `SetupChecklist.render`'s `foot`: both close the row, since its invitations are already sent, and Cancel drops addresses typed but not invited.  
- Artifacts: C40 in `specs/20261210-220626-STREAMLINE-POLL-CREATION/contracts/ui.md`, its `quickstart.md` and `README.md`.  
- Tests, written but not run: `tests/client-setup-invitees.test.ts` and `tests/client-admin-invitees.test.ts`.  

2026-12-17 13:40

### ACCEPTED RECOMMENDATION

- `src/public/adminCard.js`, `src/public/manageCard.js`:  
  - `inviteRowLines()`: `Enter email addresses` over `You may do this after "Go Live".` before Go Live, over `You may come back later to do this.` after it;  
  - `goLive()` publishes at once, with no dialog;  
  - `stateHint()`: `Final step: add email addresses to Invite participants.` on a live invitation-only poll with nobody invited, else `Click a step below to make a change`;  
    `refreshInviteRow()` updates the hint;  
  - `hasFooter()`: every open row has Cancel and OK, the Invitees row included;  
  - `readOnlyInviteFooter()`: Cancel and OK on the read view's open Invitees row, both closing it and putting the focus on its head.  
- Artifacts: C40 (`specs/20261210-220626-STREAMLINE-POLL-CREATION/contracts/ui.md`), step 3 of that folder's `quickstart.md`, and `README.md`.  
- Tests:  
  - `tests/client-setup-invitees.test.ts`: the row's two lines before Go Live;  
    `goes live with nobody invited without asking …` replaces the dialog test;  
    a new group checks both cards' live-poll lines, hint, read-view Cancel and OK, and the missing dialog.  
  - `tests/client-admin-invitees.test.ts`: the row's two lines, and the open row's Cancel and OK.  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  

2026-12-17 13:47



## TWEAK08 List Every Setup, Set-up And Set up  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I think I haven't been using consistent use of the terms:  
"Setup"  
"Set-up"   
"Set up"  
in text the user sees.  

Please enumerate all instances where these terms appear and I will then make a decision a subsequent TWEAK.  
After providing the list, mark this TWEAK "Resolved". 

### RECOMMENDATION

- Search `src/` (pages, client scripts, server messages and emails) for `Setup`, `Set-up` and `Set up` in any case, keeping only text a user sees or hears;  
  list each with its file and line, and change no code.  

2026-12-17 11:37

### ACCEPTED RECOMMENDATION

Every user-facing instance, as of this tweak.  
Each line in `adminCard.js` has a twin at nearly the same line in `manageCard.js`, and each line in `admin.html` has one in `manage.html`.  

**`Setup` (one word)**  

- `Poll setup incomplete`, the state of a poll that has not gone live:  
  - `src/public/adminCard.js:266` (`manageCard.js:266`): the card's state words, `Poll setup incomplete`;  
  - the same entry's lower-case form, `poll setup incomplete`, ends a disabled state button's tooltip: `… is not available while poll setup incomplete.` (`adminCard.js:2995`, `manageCard.js:2668`);  
  - `src/public/adminCard.js:296` (`manageCard.js:296`): a list row's state once every step is passed, `Poll setup incomplete. Last step: (Go Live)`;  
  - `src/public/admin.html:102` (`manage.html:102`): the Poll Query form's state list, the option `Poll setup incomplete`.  

**`Set-up` (hyphenated)**  

- `src/public/adminCard.js:2538` (`manageCard.js:2211`): the last step's button, `Finish set-up`.  

**`Set up` (two words)**  

- No visible text uses `set up` exactly.  
- Close to it, for the decision:  
  - `src/public/setupChecklist.js:305`: the new poll's status line, `This is your new poll. Proceed through every step below to set it up.`;  
  - `Setting up`, the state of a poll being edited: `adminCard.js:267` (and its lower-case `setting up` in the same tooltip as above), `Setting up in another tab` at `adminCard.js:292`, and the Poll Query option `Setting up` at `admin.html:102`;  
  - spoken only, as screen-reader names: the Finish button's `Save and finish setting up` (`adminCard.js:2538`) and Go Live's `Continue setting up poll: <title>, at <step>` / `Continue setting up poll: <title>` (`adminCard.js:3009`, `3032`).  

**Not shown to users**  

- The `setup-incomplete` error code that `/publish` returns (`src/routes/pollsApi.ts:661`), the server's log lines, class names, file names and comments.  

No code was changed;  
no tests apply.  

2026-12-17 11:38



## TWEAK09 Name The Step Being Edited When Editing Ends  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

When the message:  
Your poll is no longer being edited in this tab. 

Is it possible to know which step was the last one being edited?  

### RECOMMENDATION

Yes.  
The card already keeps it: when the edit session is lost, `loseSession()` in `src/public/adminCard.js` (and `manageCard.js`) stores the open step in `lastStep` before drawing the read view, and `focusSummary()` puts the keyboard focus back on that step's row.  
It is not shown in words.  

- **Option A (recommended)**: name the step in the message, from `WIZARD_STEPS`:  
  `Your poll is no longer being edited in this tab. You were on the "Title" step.`  
  The words are omitted when no step was open, and the invitees row is named `Invitees`.  
  - Pros: one line in each card;  
    the reader sees at once where to pick up.  
  - Cons: the message gets longer.  
- **Option B**: Option A, and that step's row in the read view is highlighted until it is pressed or the card is closed.  
  - Pros: the place shows on the card as well as in words.  
  - Cons: a new row state and its CSS on both pages, for a rare event.  
- **Option C**: no change;  
  the answer above is the resolution.  
  - Pros: nothing changes.  
  - Cons: only keyboard users notice the focus going back to the row.  

Tests for A or B, to be written but not run: `tests/client-setup-read-view.test.ts` (the message names the step that was open, and has no step part when none was).  

2026-12-17 12:04

### ACCEPTED RECOMMENDATION

Option A, with the developer's wording (2026-12-17 12:05).  

- `src/public/adminCard.js` and `src/public/manageCard.js`, `loseSession()`: when a step was open, the message reads `After a period of inactivity, you are no longer editing the "Title" step.`, naming the step by its short name (`Who`, `Title`, `Choices`, `How`, `When`, or `Invitees` for the invitees row).  
  With no step open, the message stays `Your poll is no longer being edited in this tab.`  
- Test added to `tests/polls-editing-eligibility.test.ts`: both cards work out the step before leaving the wizard, word the message as above, and keep the old message when no step was open.  
  It reads the source, as that file's lost-session test does, because no test drives a lost heartbeat.  
- Tests postponed (Run Tests not ticked);  
  `npx tsc --noEmit` passes.  
- No artifacts in this session.  

2026-12-17 12:08

## TWEAK10 Hint Directly Under The Card State  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Refer to this image:  
![alt text](image-15.png)  

1. when the card-state-value  
only requires 1 line,  
eliminate the space between it and the  
card-state-hint.  
If in the future the card-state-value  
requires more than 2 lines, make the header grow to fit.  
The card-state-hint will always appear below the card-state-value,  
with a normal amount of space.  

### RECOMMENDATION

- The gap comes from the header's flex line: the state shares its first line with the 40px icons (32px on a phone), so the state sits in the middle of that line and the hint wraps to a line of its own below it, with a further 8px `row-gap` on a phone.  
- `src/public/setup-checklist-m3.css`, only when the header holds a hint (`.card-readonly-header:has(> .card-state-hint)`): a two-column grid;  
  the state in row 1 resting on the hint (`align-self:end`), the hint in row 2 (`align-self:start`), the icons spanning both rows at the right, `row-gap:0`.  
  A state of one line then has the hint directly under it;  
  a state of two or more lines makes row 1, and so the header, taller.  
- Headers without a hint keep their present layout.  
- Artifacts: C55 in `specs/20261210-220626-STREAMLINE-POLL-CREATION/contracts/ui.md`.  
- Test, written but not run: `tests/client-setup-checklist.test.ts` (the grid rules).  

2026-12-17 13:54

### ACCEPTED RECOMMENDATION

- `src/public/setup-checklist-m3.css`: four rules under the hint's rule make a header with a hint a grid, the state directly over the hint and the icons spanning both lines;  
  a longer state grows the header.  
- `specs/20261210-220626-STREAMLINE-POLL-CREATION/contracts/ui.md`: C55 names the layout, and TWEAK07's second hint wording.  
- `tests/client-setup-checklist.test.ts`: `is a line of its own in the type of a row’s value line` checks the grid rules.  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
  The layout itself is unverified in a browser (jsdom does no layout).  

2026-12-17 13:56

2. add some padding under the card-state-hint  

3.  make the circle in the X/Clise icon the same color as the X.  
And make the thickness of the X, the same as the circle's border,  
which is the same as the boxes in the Duplicate Poll icon.

## TWEAK11 Set Up, Capitalized, Everywhere  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


Followup to TWEAK10

All the various forms are going to use "Set Up", capitalized since it is treated as a proper noun for the action of completing the poll setup. 

"setup"/"Setup"  -> "Set Up"  
"set-up"/"Set-up" -> "Set Up"  
"to set it up"  -> "complete the Set Up"  
"Setting up in another tab"  -> "Finishing the Set Up in another window"  

`Continue setting up poll: <title>, at <step>` -> `<title>: finish Set Up at <step> step`  

`Continue setting up poll: <title>` -> `<title>: finish Set Up`  

`Save and finish setting up` -> `Save and Finish Set Up`  


In the Poll query option:
"Setting up" -> "Finishing Set Up"

The state-mark  
![alt text](image-8.png)  
needs to change to:  
"FinishingSetUp"

### RECOMMENDATION

- Apply each mapping as written, in `src/public/adminCard.js` and `src/public/manageCard.js` alike, `admin.html` and `manage.html` alike, and `src/public/setupChecklist.js`.  
- Read `FinishingSetUp` as the mark's words `Finishing Set Up`: the mark shown, `Setting Up`, also reads without spaces at its size.  
  Regenerate it with `specs/20261210-220626-STREAMLINE-POLL-CREATION/state-mark.py --all`, which writes `src/public/stateMarks.js`.  
- Give the EDITING state's own words the Poll Query option's new words, `Finishing Set Up`, since the option list and the state words are tested to match.  
- Update the tests that hold the old words, `README.md` and `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md`.  

2026-12-17 12:20

### ACCEPTED RECOMMENDATION

- `src/public/adminCard.js`, `src/public/manageCard.js`:  
  - INITIALIZED: `Poll Set Up incomplete` (`poll Set Up incomplete` in a disabled button's tooltip), and `Poll Set Up incomplete. Last step: (Go Live)` on a list row;  
  - EDITING: `Finishing Set Up` (`finishing Set Up`), and on a card `Finishing the Set Up in another window`;  
  - the last step's button `Finish Set Up`, read as `Save and Finish Set Up`;  
  - Go Live's names `<title>: finish Set Up at <step> step` (the step's full name, e.g. `Title and Notes`) and `<title>: finish Set Up`.  
- `src/public/admin.html`, `src/public/manage.html`: the Poll Query options `Poll Set Up incomplete` and `Finishing Set Up`.  
- `src/public/setupChecklist.js`: `This is your new poll. Proceed through every step below to complete the Set Up.`  
- `src/public/pollCard.js`: Your Polls' title for an EDITING poll, `Finishing Set Up`;  
  TWEAK10's list missed it.  
- The INITIALIZED mark reads `Finishing Set Up`:  
  `STATES` in `specs/20261210-220626-STREAMLINE-POLL-CREATION/state-mark.py` changed, then `--all` rewrote `src/public/stateMarks.js` and added `state-mark-finishing-set-up.svg`;  
  the other marks came out unchanged.  
- `README.md` and the section 5 table of `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md` follow.  
- Tests updated: `tests/client-admin-creator.test.ts`, `tests/client-admin-wizard.test.ts`, `tests/client-card-dialog.test.ts`, `tests/client-setup-checklist.test.ts`;  
  the wizard test also checks the button's `Save and Finish Set Up` name.  
- Not changed, for a later decision: the poll card's `Click here to finish setting up your poll.` / `Tap here to finish setting up your poll.` (`pollCard.js`), which TWEAK10's list also missed.  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  

2026-12-17 12:35


## TWEAK12 List The Known Test Failures And Their Decisions  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


"No full test run is in progress. The last full run left 107 failures, and after fixing 14 files there are 10 known failures awaiting your decision, with the tweak test changes (commit 5780b24) still unrun. I'm continuing with TWEAK11, which touches about 9 test files that expect the old setup wording."

Please list the the test suite failures,  
and what decision need to be made.

### RECOMMENDATION

- List the 10 failures left after the 14 failing files were fixed, by file and test, each with its cause and the decision it needs;  
  add the two colour-contrast test changes that wait for approval.  
  No code changes and no test run.  

2026-12-17 12:40

### ACCEPTED RECOMMENDATION

These are the failures known when each file was last run on its own, before tweaks 01–11.  
The tests those tweaks added or changed have not been run, so the next full run may show others.  

**1. The words `Complete all of the steps` (6 tests)**  

- The Go Live row's words while a step is not Done: `src/public/setupChecklist.js` (`FINAL_WORDS.blocked`) says `Complete all the steps above`;  
  the tests, contract C30, `quickstart.md` and STREAMLINE-POLL-CREATION TWEAK63 say `Complete all of the steps`, and no tweak records the change.  
- Tests:  
  - `tests/client-admin-wizard.test.ts`: `offers Continue set-up, not Go Live, while a step with every value set was not passed yet`;  
    `marks the first step with a missing value, and Continue set-up opens editing there`;  
    `asks for a title first, while the poll keeps its default one`.  
  - `tests/client-setup-checklist.test.ts`: `says to complete the steps, with the crossed box, while a step is not Done, and carries on when pressed`.  
  - `tests/client-setup-read-view.test.ts`: `offers Continue set-up, which opens the first row that is not Done, a Default one included`, and one more in the same file.  
- Decision: which words are right.  
  Either the code goes back to `Complete all of the steps`, or the tests (and C30, `quickstart.md`) take `Complete all the steps above`.  

**2. The Go Live row loses the invite count (2 tests)**  

- After `Finish Set Up`, the read view's `readOnlyFinal()` in `adminCard.js` / `manageCard.js` builds the row without its words, so it reads `Final step: Click "Go Live"` instead of `Final step: Click "Go Live" and invite 3`.  
  C39 and STREAMLINE-POLL-CREATION TWEAK56 require the count;  
  it looks like a regression, probably from TWEAK154.  
- Tests: `tests/client-setup-invitees.test.ts`: `names how many people Go Live invites`, and one more about the Go Live row's words.  
- Decision: confirm it is a bug to fix (recommended), or that the count is no longer wanted.  

**3. Comments in two phone sheets (2 tests)**  

- `src/public/phone-admin-m3.css` and `src/public/phone-manage-m3.css` gained `/* … */` comments;  
  `tests/phone-sheets.test.ts` requires the phone sheets to hold none.  
- Decision: remove the comments (recommended), or let the phone sheets have comments.  

**4. Literal colours in `setup-checklist-m3.css` (1 test)**  

- `#000000` on the Next Step button, and `#FFFFFF` / `#000000` in its Dark block;  
  `tests/m3-assets.test.ts` allows only tokens in that sheet.  
- Decision: use tokens (e.g. `--crowdpoll-color-on-alternate-control` for black), or let this sheet use the literals.  

**Two test changes that wait for approval** (they pass, but relax a colour rule)  

1. `tests/color-contrast.test.ts` now expects Light `--crowdpoll-color-light-control` to be the 20% green `#D5E1DA`, not the 10% green;  
   the colour was changed in the code, and `devScripts/COLOR-CONTRAST.md` was not.  
   Decision: keep the 20% green and update `COLOR-CONTRAST.md`, or put the colour and the test back.  
2. The same test lets `.card-status-line` put on-surface text on the light-control tint, as STREAMLINE-POLL-CREATION TWEAK107 does, with a check that the pair reaches 4.5:1 in both schemes.  
   Decision: accept it, or change the status line's colours.  

2026-12-17 12:41

## TWEAK13 Settle The Known Test Failures  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Test decision: 

1. the tests (and C30, `quickstart.md`) take `Complete all the steps above`.  
2. the count is no longer wanted.  
3. the comments in the phone sheets should be removed.  
4. use tokens  

Next set: 
1. keep the 20% green and update `COLOR-CONTRAST.md` accordingly.  
2. accept it

Then run those tests again.

### RECOMMENDATION

- Apply the six decisions as written:  
  1. `Complete all the steps above` in the tests, C30, `quickstart.md` (and `README.md`);  
  2. drop the Go Live row's invite count from both cards, its tests, C39, `quickstart.md` and `README.md`;  
  3. remove the `/* … */` comments from `phone-admin-m3.css` and `phone-manage-m3.css`;  
  4. replace the literal colours in `setup-checklist-m3.css` with tokens that are the same in both schemes: `--crowdpoll-color-on-alternate-control` (black) and `--crowdpoll-color-on-control` (white);  
  5. record the Light 20% green in `devScripts/COLOR-CONTRAST.md`;  
  6. add the status line's pair to its Required pairs.  
- Then run the seven files with the failures, one at a time.  

2026-12-17 12:42

### ACCEPTED RECOMMENDATION

- `src/public/adminCard.js`, `src/public/manageCard.js`: `goLiveWords()` removed;  
  the ready Go Live row reads `Final step: Click "Go Live"` on every poll, named `Go Live: <title>`.  
- `specs/20261210-220626-STREAMLINE-POLL-CREATION/contracts/ui.md` (C30, C39), `quickstart.md` and `README.md`: `Complete all the steps above`, and no count on the Go Live row.  
- `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`: the three comments in each removed.  
- `src/public/setup-checklist-m3.css`: the live poll's Next uses `--crowdpoll-color-on-alternate-control`;  
  the card's Dark block uses `--crowdpoll-color-on-control` and `--crowdpoll-color-on-alternate-control` for its white and black.  
- `devScripts/COLOR-CONTRAST.md`: a Change log entry for the Light 20% green (the 100% green on it at 4.79:1), and a Required pair, `--md-sys-color-on-surface` on `--crowdpoll-color-light-control`, for `.card-status-line` (15.61:1 in Light).  
- Tests updated: `client-admin-wizard`, `client-setup-checklist`, `client-setup-read-view` (the new words);  
  `client-setup-invitees` (no count);  
  `client-setup-checklist` (the Next's token, the Dark block read through its tokens, six `line-height:calc(` since TWEAK03).  
- Run, one file at a time:  
  - `client-admin-wizard` 165/165, `client-setup-checklist` 115/115, `client-setup-read-view` 20/20, `client-setup-invitees` 18/18, `phone-sheets` 128/128, `color-contrast` 209/209;  
  - `m3-assets` 121/122: `holds only M3 tokens in the set-up checklist sheet` still fails, now on a different line, which the literal colours had hidden:  
    `font-size:calc(var(--md-sys-typescale-label-small-size) * 1.25)` (the placeholders of the notes and keywords boxes), where only `var(--md-sys-typescale-…)` is allowed.  
    Left for a decision: a plain typescale token (which changes the size), or a test that allows a token times a number.  

2026-12-17 12:53

## TWEAK14 Placeholder Size As A Plain Token  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
From previous test run,  
decision needed:  
  a plain typescale token (which changes the size)

### RECOMMENDATION

- `src/public/setup-checklist-m3.css`: the notes and keywords placeholders take `font-size:var(--md-sys-typescale-body-medium-size)` in place of `calc(var(--md-sys-typescale-label-small-size) * 1.25)`.  
  Body Medium is the nearest token: 14px for 13.75px, and on a phone 18px for 18.75px.  
- The Subtitle's own `calc(…)` in `admin-card-m3.css` / `manage-card-m3.css` stays, since those sheets allow it.  
- Test, written but not run: `tests/client-setup-checklist.test.ts`;  
  `tests/m3-assets.test.ts` `holds only M3 tokens in the set-up checklist sheet` should then pass.  

2026-12-17 13:20

### ACCEPTED RECOMMENDATION

- `src/public/setup-checklist-m3.css`: the placeholders of the Voting Notes and the Keywords boxes are Body Medium (`--md-sys-typescale-body-medium-size`): 0.25px larger than before on wide screens, 0.75px smaller on a phone.  
- `tests/client-setup-checklist.test.ts`: `sets both like the Title's placeholder` expects the token and no `font-size:calc(`.  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
- No artifacts in this session.  

2026-12-17 13:20

## TWEAK15 Invitees Panel Without Its Heading, Count By Invite  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

When the Invitiees step is open:  
![alt text](image-16.png)  

Remove the "Invitees" label from the step.  

Move the N of 100 per poll  
down to the "row wher the "Invite" button is.  
Make it left justified.  

Reduce the margin/padding between the invitee-count-labels  
and the invitees-add-actions row
to 4px.

As shown in this rough mockup:  
![alt text](image-17.png)  

### RECOMMENDATION

In `src/public/adminCard.js` and `src/public/manageCard.js` alike:  

- Drop the panel's `invitees-heading` (the `Invitees` title);  
  the panel keeps its name for assistive technology as `aria-label=Invitees`.  
- Move `invitees-capacity` (`N of 100 per poll`) into `invitees-add-actions`, first, before the timing line and the Invite button.  
- `src/public/setup-checklist-m3.css`: the count takes `margin-right:auto` (left-justified);  
  `invitee-counts` directly after the add block moves up to 4px below the Invite line (`-8px` against the 12px panel gap, `-12px` on a phone, where the gap is 8px and the line has 8px below it).  
- Tests, written but not run: `tests/client-admin-invitees.test.ts`, `tests/client-setup-checklist.test.ts`.  

2026-12-17 14:05

### ACCEPTED RECOMMENDATION

- `src/public/adminCard.js`, `src/public/manageCard.js`: no heading in the Invitees panel (named by `aria-label`);  
  the Invite line holds the count, the timing line and the button, in that order.  
- `src/public/setup-checklist-m3.css`: the count at the left of that line;  
  the counts by status 4px under it, on wide screens and phones.  
- Tests:  
  - `tests/client-admin-invitees.test.ts`: no `.invitees-title`, the panel's `aria-label`, and the Invite line's order;  
  - `tests/client-setup-checklist.test.ts`: a new group for the two rules.  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
  The 4px is worked out from the sheets, not measured in a browser.  
- No artifacts needed: C30–C40 and `README.md` do not describe the panel's heading or where the count stands.  

2026-12-17 14:06

## TWEAK16 Header Spacing And Its Outer Corners  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Refer to this image:  
![alt text](image-18.png)  

1. add 4px padding under the card-state-hint  

2. reduce this margin/padding to 50% of what it is now 

3. change the color of the area outside the rounded corners   

### RECOMMENDATION

All in `src/public/setup-checklist-m3.css`:  

1. The hint (in the header's grid from TWEAK10) takes `padding-bottom:4px`.  
2. The space under the header is its `margin-bottom`: 12px on wide screens, and 16px on a phone, from `phone-manage-m3.css` / `phone-admin-m3.css`.  
   It becomes 6px, and 8px on a phone, through a rule specific enough to win over the phone sheet, which may hold no comments.  
3. In the card's dialog, the card paints a 20px band of `--header-paper` (the site header's colour, as `#site-header` uses it) across its top.  
   The header covers it except at its rounded corners.  
   The cards in a list are left as they are.  
- Test, written but not run: `tests/client-setup-checklist.test.ts`.  

2026-12-17 14:08

### ACCEPTED RECOMMENDATION

- `src/public/setup-checklist-m3.css`:  
  - `.card-state-hint` in a header with a hint: `padding-bottom:4px`;  
  - `.card-readonly-header`: `margin:-17px -19px 6px`, and on a phone `.card-readonly-header.card-header{ margin-bottom:8px; }`;  
  - `.card-dialog > .poll-admin-card:has(> .card-readonly-header)`: a 20px band of `--header-paper` at the top, showing only outside the header's rounded corners.  
- `tests/client-setup-checklist.test.ts`: the margin, the phone rule, the band and the hint's padding.  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
  Not seen in a browser.  
- No artifacts needed.  

2026-12-17 14:09

## TWEAK17 Header Corners, State Spacing, Close X Like The Icons  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Refer to this image:  
![alt text](image-19.png)  

1. make the color of the area ouytside the top corners,  be the same as the line above the top border.  

2. add some margin/padding above the card-state-value so that there is the same space as there is above the icons on the right.  

3.  make the circle in the X/Close icon the same color as the X.  
And make the thickness of the X, 
the same as the boxes in the Duplicate Poll icon.

### RECOMMENDATION

All in `src/public/setup-checklist-m3.css`:  

1. The line above the header is the header's own top border, `--crowdpoll-color-control`;  
   TWEAK16's band behind the corners takes that colour in place of `--header-paper`.  
2. The state, in a header with a hint, takes `padding-top:4px`, so its words stand about as far below the header's top as the icons' glyphs, which sit inside their buttons.  
3. The Close ring takes `border-color:currentColor` (the X's black, in place of the 100% green).  
   The X's stroke is set in screen pixels (`vector-effect:non-scaling-stroke`) to match the Duplicate icon: `2px` (2 units of a 24px icon), and on a phone, where that icon is 28px, `calc(2px * 28 / 24)`.  
- Test, written but not run: `tests/client-setup-checklist.test.ts`.  

2026-12-17 14:17

### ACCEPTED RECOMMENDATION

- `src/public/setup-checklist-m3.css`:  
  - the dialog's corner band is `--crowdpoll-color-control`;  
  - `.card-state` in a header with a hint: `padding-top:4px`;  
  - `.card-readonly-header .card-close`: `border-color:currentColor`;  
    its `path` `stroke-width:2px` with `vector-effect:non-scaling-stroke`, and `calc(2px * 28 / 24)` on a phone.  
- `tests/client-setup-checklist.test.ts`: the band's colour, the state's padding, the ring's colour and the X's stroke.  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
  Not seen in a browser.  
- No artifacts needed;  
  `devScripts/COLOR-CONTRAST.md` names no pair for the Close ring.  

2026-12-17 14:18

## TWEAK18 Make The Corner Colour And State Space Take Effect  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A followup to TWEAK17.  
I restared the server, just in case,  
and did a hard refresh,  
but the color outside th rounded corners hasn't changed,  
and the space aove the card-state-value hasn't changed. 

![alt text](image-21.png)

### RECOMMENDATION

Why TWEAK17 showed nothing:  

- **Corners:** the card itself has `border-radius:20px` (`manage.css`, `admin.css`, `phone-m3.css`), as round as the header.  
  The band was painted inside the card and clipped by the same curve, so the light area outside the corners is not the card at all: it is what lies behind the card.  
- **Space above the state:** the icons (40px, 48px on a phone) are taller than the state and the hint together.  
  The grid shared that spare height between the two rows, and the state, set at the bottom of its row, took the 4px out of its share.  

The fix, in `src/public/setup-checklist-m3.css`:  

1. In the dialog, the card's top corners are square (`border-top-left-radius:0; border-top-right-radius:0`), so the green band fills what the header's rounded corners leave.  
2. The header's grid gets `grid-template-rows:auto 1fr`;  
   the icons and the state stand at the top (`align-self:start`), with the hint directly under the state, and any spare height falls under the hint.  
   The state takes `padding-top:5px`, and `6.5px` on a phone, so its words are level with the icons' glyphs.  
   That is half of the button less the glyph (8px; 10px on a phone) less Title Small's half-leading (3px; 3.5px).  
- Test, written but not run: `tests/client-setup-checklist.test.ts`.  

2026-12-17 14:22

### ACCEPTED RECOMMENDATION

- `src/public/setup-checklist-m3.css`:  
  - `.card-dialog > .poll-admin-card:has(> .card-readonly-header)`: square top corners;  
  - a header with a hint: `grid-template-rows:auto 1fr`;  
    `.card-state` `align-self:start; padding-top:5px` (`6.5px` on a phone);  
    `.card-actions` `align-self:start`.  
- `tests/client-setup-checklist.test.ts`: the square corners, the rows, the state's padding on both widths and the icons' alignment.  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
  Not seen in a browser: the padding is worked out from the tokens.  
- No artifacts needed;  
  C55 still holds.  

2026-12-17 14:23

## TWEAK19 Ticks On A Live Poll's Steps  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

When a Poll is live,  
render the green checkmark beside the steps,  
just as there is beside the "Go Live" and "Invitees" step. 

![alt text](image-22.png)

### RECOMMENDATION

In `src/public/adminCard.js` and `src/public/manageCard.js` alike:  

- Read view: `buildReadOnlyRows()` passes no statuses for a poll that has gone live;  
  it passes `done` for all five steps, so each shows the green tick (a Done row has no tag).  
- Editor of a live poll: `shownStatuses()` turned `done` into no status;  
  it now passes each step's status, so Done rows are ticked and a row that needs fixing still shows its Problem.  
- Artifacts: C27 in `specs/20261210-220626-STREAMLINE-POLL-CREATION/contracts/ui.md`, `README.md`.  
- Tests, written but not run: `tests/client-admin-wizard.test.ts` (3 assertions), `tests/client-setup-read-view.test.ts` (1 updated, 1 added).  

2026-12-17 14:24

### ACCEPTED RECOMMENDATION

- `src/public/adminCard.js`, `src/public/manageCard.js`:  
  - `buildReadOnlyRows()`: `statuses` is `done` for every step of a poll that has gone live;  
  - `shownStatuses()` returns `stepStatuses()` unchanged.  
- Artifacts: C27 and `README.md` say the five Done rows show their tick.  
- Tests:  
  - `tests/client-admin-wizard.test.ts`: the live editor's rows are `done` (two tests), and an ended poll's When row is `done`;  
  - `tests/client-setup-read-view.test.ts`: the live editor's rows are `done`;  
    the live read view's five step icons are `done`.  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  

2026-12-17 14:26

## TWEAK20 Colour Outside The Header's Corners  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Sorry for the trouble.  
The area outside the corners is a dark green now:  
![alt text](image-23.png)

### RECOMMENDATION

The requirement can be read two ways, so here are two options.  
Since TWEAK18 the corners take `--crowdpoll-color-control`, the dark green of the header's own border, as TWEAK17 asked.  

- **Option A — keep the dark green.**  
  The corners are as TWEAK17 asked;  
  mark this tweak done with no change.  
  - Pros: no change;  
    the corners join the header's border into one dark frame.  
  - Cons: the corners stand out against the grey-green site header above them.  
- **Option B — the site header's colour (recommended).**  
  The band behind the corners takes `--header-paper`, the colour `#site-header` paints (TWEAK16's first wording), in `src/public/setup-checklist-m3.css`.  
  The test in `tests/client-setup-checklist.test.ts` is updated to match, written but not run.  
  - Pros: the header's rounded corners stand out from the site header, as in TWEAK16's picture;  
    the screenshot shows the dark corners as heavy.  
  - Cons: reverses TWEAK17's wording.  

Recommended: Option B, because the first request (TWEAK16) pointed at the site header and the dark corners now look heavy.  

2026-12-17 14:30

### ACCEPTED RECOMMENDATION

Option B, chosen by the developer.  

- `src/public/setup-checklist-m3.css`: in the card's dialog, the band behind the header's rounded corners is `--header-paper`, the site header's colour, in place of `--crowdpoll-color-control`.  
  The square top corners from TWEAK18 stay.  
- `tests/client-setup-checklist.test.ts`: the band's colour.  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
- No artifacts needed.  

2026-12-17 14:26

## TWEAK21 Space Above And Below The Hint  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Add 4px padding above and below the card-state-hint:  
![alt text](image-24.png)

### RECOMMENDATION

- `src/public/setup-checklist-m3.css`: the hint in the header's grid takes `padding-block:4px` in place of TWEAK16's `padding-bottom:4px`.  
- The hint's line is `0.75` of Body Medium's line height, so its descenders reach past its line box and use up part of the 4px below.  
  If the space still looks too small, the next step is a larger bottom padding.  
- Test, written but not run: `tests/client-setup-checklist.test.ts`.  

2026-12-17 14:32

### ACCEPTED RECOMMENDATION

- `src/public/setup-checklist-m3.css`: `.card-state-hint` in a header with a hint has `padding-block:4px`.  
- `tests/client-setup-checklist.test.ts`: the hint's rule.  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
- No artifacts needed.  

2026-12-17 14:33

## TWEAK22 Site Header Green Above The Card Header  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
I wasn't clear enough with my specification: 

This image shows what is there now,  
and what we require:  
![alt text](image-25.png)

### RECOMMENDATION

- The light strip above the yellow header, and the corners, are TWEAK20's band.  
  It used `--header-paper`, but the green the site header shows is not that colour: it is its row background, `--header-row-background` (`header-fixed-m3.css`), drawn on `--crowdpoll-green-40-percent`.  
- `src/public/setup-checklist-m3.css`: the band takes `--crowdpoll-green-40-percent`, so the strip and the corners continue the site header's green under its dark lower edge, as in the After picture.  
- Test, written but not run: `tests/client-setup-checklist.test.ts`, which also checks that the row background is still drawn on that green.  

2026-12-17 14:44

### ACCEPTED RECOMMENDATION

- `src/public/setup-checklist-m3.css`: the dialog's band behind the card header is `--crowdpoll-green-40-percent`.  
- `tests/client-setup-checklist.test.ts`: the band's colour, and `--header-row-background` drawn on the same green.  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
  Not seen in a browser.  
- No artifacts needed.  

2026-12-17 14:44

## TWEAK23 How Long The New Poll Greeting Shows  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Regarding the message that appear for 20 seconds:  
"This is your new poll. Proceed through every step below to complete the Setup."  

If there a CONST for settiong the duration it appears?

### RECOMMENDATION

- Yes.  
  `NEW_POLL_STATUS_MS = 20000` in `src/public/setupChecklist.js` (line 307), beside the message itself, `NEW_POLL_STATUS`.  
  Both cards (`adminCard.js`, `manageCard.js`) read it through `statusPassingMs()`, so changing that one number changes the time on both pages.  
- The greeting also leaves earlier, when the creator moves on to the next step (`dropGreeting()` in each card).  
- No code change: the tweak asks a question.  
  No test needed, because nothing changes.  

2026-12-17 17:32

### ACCEPTED RECOMMENDATION

- Answered: the duration is `NEW_POLL_STATUS_MS` (20000 ms) in `src/public/setupChecklist.js`.  
- No code, test or artifact changed.  

2026-12-17 17:32

## TWEAK24 New Poll Greeting As A Dark Box  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For the NEW POLL message mentioned above,   

![alt text](image-26.png)  

1. remove the current message.  

2. Add a black and white dialog, similar to the "Keep voting" dialog after voting.  
It will be displayed for NEW_POLL_STATUS_MS.

### RECOMMENDATION

- `src/public/setupChecklist.js`: new `greeting(onClose)` builds `div.setup-greeting` (`role=status`, hidden), with the message `NEW_POLL_STATUS` and a `button.setup-greeting-close` showing `X` (`aria-label` `Close`);  
  `placeGreeting(box, card)` sets its top level with the card's first step row.  
  `statusPassingMs()` no longer knows the greeting, since it is no longer a status.  
- `src/public/adminCard.js`, `src/public/manageCard.js`: a new poll calls `greet()` instead of putting the message in `.card-status-line`.  
  The box shows for `NEW_POLL_STATUS_MS`, and leaves sooner on its X, on a `Next Step` button (`dropGreeting()`), or when the wizard is left (it is drawn only while the wizard is open).  
- `src/public/setup-checklist-m3.css`: the box is drawn like the `Keep voting` snackbar (`--md-sys-color-inverse-surface` on `--md-sys-color-inverse-on-surface`, extra-small corners, elevation 3, Body Medium), laid over the right of the steps, 260px wide at most.  
  It sits inside the card rather than being the page's snackbar, because the card dialog (z-index 40) would cover an anchored snackbar and scrolls on its own.  
- Tests, written but not run:  
  - `tests/client-admin-wizard.test.ts`: the new poll shows the box and no status line;  
    its X and the `Next Step` button hide it;  
    a draft opened again does not show it.  
  - `tests/client-setup-checklist.test.ts`: `greeting()`'s element, role and Close button, the 20-second constant, and the box's rule.  
- Contract C59 in STREAMLINE `contracts/ui.md` follows.  

2026-12-17 17:50

### ACCEPTED RECOMMENDATION

- `src/public/setupChecklist.js`: `greeting()` and `placeGreeting()`;  
  `statusPassingMs()` drops the greeting's case.  
- `src/public/adminCard.js`, `src/public/manageCard.js`: `greet()` and `dropGreeting()` show and hide the box;  
  `renderCard` keeps it in the card while the wizard is open.  
- `src/public/setup-checklist-m3.css`: the box and its Close X.  
- Tests updated: `tests/client-admin-wizard.test.ts` (two tests), `tests/client-setup-checklist.test.ts` (the status test);  
  also `tests/client-setup-checklist.test.ts`'s invitees-panel test, which still expected the code before TWEAK15 and would have failed.  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
  Not seen in a browser.  
- Artifacts: STREAMLINE `contracts/ui.md` C59.  

2026-12-17 17:50

## TWEAK25 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK26 Phone Card Header Stays, Card Scrolls Up To Its Dates  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

This TWEAK only applies to phone devices.

Refer to this screenshot of a Poll Card in Management/Admin section:  
![alt text](image-28.png)  
Currently, when the users scrolls the entire card scrolls up and down, including the header.  
The card height actually grows and shrinks.  This is good.

Notice in this screenshot,  
![alt text](image-27.png)  

1. the new requirement is that the header remains fixed while scrolling the card content.  
2. under the card is the existing Poll List, greyed out slightly, and not clickable.  

This screenshot show how currently the user can't scroll past the bottom of the card,  
even though the card starts out that way.  
![alt text](image-29.png)  
The new requirement will allow the user to scroll and as the card shrinks the content under the card can be exposed, though greyed out.  

As shown in this image:  
![alt text](image-31.png)  
the Poll Card can be scrolled all the way to the cards-dates-panel  .
That panel will be considered the minimum.


Also, I changed NEW_POLL-STATUS_MS to 10000.

### RECOMMENDATION

- The card dialog (`cardDialog.js`, `card-dialog-m3.css`) is used only on a phone, so the change is phone-only by itself.  
- Header fixed: `src/public/card-dialog-m3.css` makes the card's `.card-readonly-header` sticky at the dialog's top (`position:sticky; top:0; z-index:4`).  
  The notes editor's Done bar, which stuck at the dialog's top, now sticks under that header (`top:var(--card-dialog-header, 0px)`).  
- Scrolling past the card's bottom: the dialog gets room under the card, `.card-dialog::after` with `height:var(--card-dialog-room)`.  
  `src/public/cardDialog.js` sets that room, in a new `leaveRoom()`, to the dialog's height less the header and the card from `.card-dates-panel` down.  
  Scrolled to the end, the card shows only its header and, under it, the dates panel and Close, as in image-31.  
  The room is transparent, so the list under the card shows there, greyed by the scrim and inert as before.  
  It is worked out again whenever the card resizes and when the window does.  
- A press in that room closes the dialog, as a press on the scrim does.  
- The dialog's height keeps its rule: the tallest the card has been, at most the screen.  
- `NEW_POLL_STATUS_MS` was still `20000` in `src/public/setupChecklist.js`, so it is set to `10000`;  
  its test and contract C59 follow.  
- Tests, written but not run:  
  - `tests/client-card-dialog.test.ts`: the room and header height set from the card's measurements, a press in the room dismissing as the scrim, and the two new rules.  
  - `tests/m3-assets.test.ts`: the Done bar's new `top`.  
  - `tests/client-setup-checklist.test.ts`: `NEW_POLL_STATUS_MS` is `10000`.  

2026-12-17 18:16

### ACCEPTED RECOMMENDATION

- `src/public/cardDialog.js`: `leaveRoom()` sets `--card-dialog-room` and `--card-dialog-header` on open, on the card's resize and on the window's;  
  a press on the box itself (the room) dismisses as the scrim.  
- `src/public/card-dialog-m3.css`: the room under the card, the sticky header, and the Done bar under it.  
- `src/public/setupChecklist.js`: `NEW_POLL_STATUS_MS = 10000`.  
- Tests: `tests/client-card-dialog.test.ts` (one added), `tests/m3-assets.test.ts` (one updated), `tests/client-setup-checklist.test.ts` (one line).  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
  Not seen on a phone.  
  The header's rounded top corners may show the card's content scrolling behind them, since the green band behind them scrolls away with the card.  
- Artifacts: STREAMLINE `contracts/ui.md` C59 (10 seconds).  

2026-12-17 18:16

## TWEAK27 Greeting Leaves On Any Control  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Is it possible to make the new "New poll" dialog disappear early if the user clicks omne of the controls on the card?  

if so, please implement.

### RECOMMENDATION

- Yes.  
- `src/public/setupChecklist.js`: new `pressesControl(event, box)` tells whether a press lands on a control (`button`, link, `input`, `select`, `textarea`, `label`, `role=button`, `role=menuitem`, editable text) other than the greeting's own X.  
- `src/public/adminCard.js`, `src/public/manageCard.js`: each card listens for clicks in the capture phase, so a control that stops the click still counts, and calls `dropGreeting()` while the greeting shows.  
  A press on plain text or empty space leaves it.  
- Tests, written but not run:  
  - `tests/client-admin-wizard.test.ts`: a press on the card header leaves the greeting, a press on a control in the open step hides it.  
  - `tests/client-setup-checklist.test.ts`: `pressesControl()` for a button's inner text, a field, plain text and the X.  
- Contract C59 in STREAMLINE `contracts/ui.md` follows.  

2026-12-17 18:20

### ACCEPTED RECOMMENDATION

- `src/public/setupChecklist.js`: `pressesControl()`.  
- `src/public/adminCard.js`, `src/public/manageCard.js`: a capture-phase click listener drops the greeting.  
- Tests: `tests/client-admin-wizard.test.ts` (one added), `tests/client-setup-checklist.test.ts` (the status test extended).  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
- Artifacts: STREAMLINE `contracts/ui.md` C59.  

2026-12-17 18:20

## TWEAK28 Open Step Scrolls Up Under The Header  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The new scrolling feature works perfectly.  

Now, that we have scrolling under the header,  
this new requirement is that when a Step is open for editing,  
the step-row-head will be scrolled  
to be just below the header.  

Here's and example of the scrolling when the  
"When" Step is open.  
![alt text](image-32.png)

This feature makes sense since a typical configuration Wizard goes from left to right.  
With the pointed ends of the "Previous" and "Next Step..." buttons,  
it should appear as if the Steps are going to the left and right when they are open.  

### RECOMMENDATION

- `src/public/setupChecklist.js`: `reveal()`, which both cards call whenever a step opens, scrolls the open row's head to the top (`block: start`) when the card is in the phone's card dialog;  
  elsewhere it keeps `nearest`.  
- `src/public/card-dialog-m3.css`: the open row's head gets `scroll-margin-top:var(--card-dialog-header, 0px)`, so it stops just under the sticky card header rather than behind it.  
  The room TWEAK26 left under the card lets even the last step (When) reach the top.  
- The left-and-right feel is left to the position: each step opens in the same place, between the pointed `Previous` and `Next Step` buttons.  
  No sideways animation is added;  
  that would be a tweak of its own.  
- Test, written but not run: `tests/client-card-dialog.test.ts`, the head scrolled with `start` after `Next Step`, and the rule.  
- No artifact names this scrolling.  

2026-12-17 18:33

### ACCEPTED RECOMMENDATION

- `src/public/setupChecklist.js`: `reveal()` uses `block: start` inside `.card-dialog`.  
- `src/public/card-dialog-m3.css`: `scroll-margin-top` on the open row's head.  
- Tests: `tests/client-card-dialog.test.ts` (one added).  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
  Not seen on a phone.  
- No artifacts needed.  

2026-12-17 18:33

## TWEAK29 No Finish Set Up Button, OK And Cancel Scroll To Top  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

When the last step "When" is open,  
the current button "Finish Set Up" replaces the "Next Step:..." button that is on the other steps.  
We realized that the wording "Finish Set Up" is a bit misleading  
so we are going to remove the "Finish Set Up" button on the "When" step.  
The user can click "OK" to accomplish the same action.  

![alt text](image-33.png)  

When the OK or Cancel buttons are clicked,  
the cards will be scrolled back to the top.

### RECOMMENDATION

- `src/public/adminCard.js`, `src/public/manageCard.js`: the last step (When) of a first set-up draws no step button, only `Previous`;  
  `primaryStep()` loses its `Finish Set Up` case.  
  OK already ran the same `finishStep()`, so it saves, marks When passed and closes every row as `Finish Set Up` did, and the server's Go Live gate is unchanged.  
  A live poll's disabled `Next Step` on the last step stays as it was.  
- OK and Cancel: new `toCardTop(card)` in `src/public/setupChecklist.js` scrolls the phone's card dialog to its top once no step is open.  
  Both cards call it after the wizard's OK and Cancel, and after the read view's Invitees OK and Cancel.  
  A save that fails keeps its step open, so the dialog stays where the notice is.  
- On the When step, Enter on an option no longer finishes the set-up, since there is no step button to press.  
- Tests, written but not run:  
  - `tests/client-admin-wizard.test.ts`: the last step's foot reads `Previous`, `Cancel`, `OK`;  
    the `next` helper presses OK on the last step.  
  - `tests/client-setup-checklist.test.ts`: the step-button labels end at `Next Step: When`;  
    OK closes every row;  
    the `press` helper presses OK on the last step.  
  - `tests/client-setup-invitees.test.ts`: `closeRows` presses OK.  
  - `tests/client-card-dialog.test.ts`: OK in place of `Finish Set Up`, and a new test that OK and Cancel scroll the dialog to the top.  
- Artifacts: STREAMLINE `contracts/ui.md` C23 and C53, `quickstart.md` step 5, `README.md`.  
  This changes requirement R9 (`step 5 is left with Finish set-up`), which `CLAUDE.md` also states;  
  it is not edited here.  

2026-12-17 19:02

### ACCEPTED RECOMMENDATION

- `src/public/adminCard.js`, `src/public/manageCard.js`: no step button on the last step;  
  OK and Cancel call `toCardTop()`.  
- `src/public/setupChecklist.js`: `toCardTop()`.  
- Tests: `tests/client-admin-wizard.test.ts`, `tests/client-setup-checklist.test.ts`, `tests/client-setup-invitees.test.ts`, `tests/client-card-dialog.test.ts` (one added).  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
  Other suites may still press the step button on the When step;  
  the full run will show them.  
- Artifacts: STREAMLINE `contracts/ui.md` (C23, C53), `quickstart.md`, `README.md`.  

2026-12-17 19:02

## TWEAK30 Inactivity Message As A Dark Box  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Do the same for the "After a period of inactivity..." message appearing above the card  
as we did for the new poll message.  
It won't have a timeout, but rather goes away when the user clicks the X  
or outside the dialog.  

![alt text](image-34.png)

### RECOMMENDATION

- `src/public/setupChecklist.js`: `greeting(onClose, text)` takes an optional message, so the same dark box can carry another one.  
- `src/public/adminCard.js`, `src/public/manageCard.js`: `loseSession()` calls a new `showLostNotice()` instead of `showStatus()`, for both of its messages:  
  - `After a period of inactivity, you are no longer editing the "<step>" step.`  
  - `Your poll is no longer being edited in this tab.`  
- The box sits over the read view's first step row, like the new poll's greeting.  
  It has no timeout.  
  It goes on its X, or on any press outside it anywhere on the page (a capture-phase listener on the document, removed when it goes).  
- Tests, written but not run:  
  - `tests/polls-editing-eligibility.test.ts`: `loseSession()` uses the box, not the status line, with no timer and the outside-press listener.  
  - `tests/client-setup-checklist.test.ts`: `greeting()` with another message.  
- No artifact describes this message.  

2026-12-17 19:03

### ACCEPTED RECOMMENDATION

- `src/public/setupChecklist.js`: `greeting()` takes a message.  
- `src/public/adminCard.js`, `src/public/manageCard.js`: `showLostNotice()`, `dropLostNotice()` and the outside-press listener;  
  the read view draws the box.  
- Tests: `tests/polls-editing-eligibility.test.ts` (extended), `tests/client-setup-checklist.test.ts` (one line).  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
- No artifacts needed.  

2026-12-17 19:03

## TWEAK31 Other Messages Above The Card  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
Are there any other messages that can appear above the Poll Card?

### RECOMMENDATION

- Yes, one kind is left in the status line above the card (`.card-status-line`, set by `showStatus()`):  
  the refusal when a step is pressed but the poll cannot be edited (`POST /edit-session` not granted).  
  Its text comes from the server (`src/polls/service.ts`), or the card's own fallback:  
  - `This poll is currently being edited. Please try again shortly.`  
  - `This poll is awaiting approval and cannot be edited.`  
  - `This poll is hidden.`  
  - `Changes are being reviewed. Try again shortly.`  
  - `Your poll cannot be edited right now.` (no answer, or one without a message)  
- It stays until the next message replaces it, or the card clears it when editing starts or ends.  
- `statusPasses()` still lets a `Saved…` message leave by itself after 5 seconds, but no code shows one any more.  
- No change: the tweak asks a question.  
  These could move into the dark box too, in a tweak of their own.  

2026-12-17 19:04

### ACCEPTED RECOMMENDATION

- Answered: only the edit-refusal messages listed above still use the status line.  
- No code, test or artifact changed.  

2026-12-17 19:04

## TWEAK32 Edit Refusals In The Dark Box  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Followup to TWEAK31  
Render these in the dark box above the card instead of the status line.  
Now there will be no way for the Poll Card to be scrolled down.  

### RECOMMENDATION

- `src/public/adminCard.js`, `src/public/manageCard.js`: the refusal when editing cannot start now calls `showLostNotice()` (TWEAK30) instead of `showStatus()`.  
  It shows in the dark box over the card's first step row, with no timeout, and goes on its X or any press outside it.  
- Nothing calls `showStatus()` with a message any more, so `.card-status-line` stays hidden and never pushes the card down.  
  The line and `showStatus("")` stay, as they are harmless;  
  removing them would be a cleanup of its own.  
- Tests, written but not run: `tests/client-admin-wizard.test.ts`:  
  - the pending-review refusal is in the box, and a press outside hides it;  
  - two tests that list the card's children now include the greeting box after the status line.  
    TWEAK24 had added it there, and those tests would have failed.  
- No artifact describes these messages.  

2026-12-17 19:06

### ACCEPTED RECOMMENDATION

- `src/public/adminCard.js`, `src/public/manageCard.js`: edit refusals use `showLostNotice()`.  
- Tests: `tests/client-admin-wizard.test.ts` (three tests updated).  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
- No artifacts needed.  

2026-12-17 19:06

## TWEAK33 Card State Level With The Icons  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Refer to this screenshot:  
![alt text](image-35.png)  

Add margin/padding above card-state-value,  
so the top lines up with the top of the icons to the right.

### RECOMMENDATION

- A header without a hint (a poll being set up) still centred its state against the icons, so a state of two lines started above them.  
- `src/public/setup-checklist-m3.css`: with or without a hint, the state stands at the top with `padding-top:5px` (on a phone `6.5px`), and the icons at the top too.  
  That is TWEAK18's measure: half the button less the glyph, less Title Small's half-leading, so the words start level with the glyphs.  
- Test, written but not run: `tests/client-setup-checklist.test.ts`, the three rules.  
- No artifact needed.  

2026-12-17 19:10

### ACCEPTED RECOMMENDATION

- `src/public/setup-checklist-m3.css`: the header's state and icons start at the top, the state 5px (phone 6.5px) down.  
- Tests: `tests/client-setup-checklist.test.ts` (one added).  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
  Not seen in a browser.  
- No artifacts needed.  

2026-12-17 19:10

## TWEAK34 Rich Text Editor With Its Bar At The Foot  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Currently, here is how every rich text editor appears.  
![alt text](image-36.png)  

Here is the new requirement:  
![alt text](image-37.png)  

The editor does not need a title. The title already appears above it.  
Much less vertical space is needed for the Bold Underline Italic toolbar.  
The Done bar will be moved to the bottom.  
The character counter will be moved to the bottom bar, left justified. 

### RECOMMENDATION

- `src/public/notesEditor.js` (Notes, Custom Email Message, Link Preview Message): no `h3.notes-editor-heading`;  
  the editor is the toolbar, the text, then `.notes-editor-bar` holding the counter at the left and Done at the right.  
  The editor keeps its name in its `aria-label` (`<label> editor`).  
- `src/public/setup-checklist-m3.css`, shared by both pages:  
  - the B, I, U buttons are 24px tall (they were 40px, 48px on a phone) in a toolbar with no padding above or below;  
    on a phone their touch area is still widened by the phone sheet's `::after`.  
  - the bar at the foot has the bottom corners and a line above it, and sticks at the bottom (`bottom:0`) while the text is long;  
  - the counter in it is left-aligned, in the bar's colour, red when over the limit.  
- The Keywords box's own Done bar stays on top: the new rules apply only inside `.notes-editor`.  
- Tests, written but not run:  
  - `tests/client-notes-editor.test.ts`: no heading, the order of the editor's parts and of the bar's.  
  - `tests/client-admin-wizard.test.ts`: the message editors named by their `aria-label` instead of a heading.  
  - `tests/client-setup-checklist.test.ts`: the new rules.  
- `README.md`: Done sits at the editor's foot, beside the count.  

2026-12-17 19:25

### ACCEPTED RECOMMENDATION

- `src/public/notesEditor.js`: no heading;  
  the bar with the counter and Done is at the foot.  
- `src/public/setup-checklist-m3.css`: the short toolbar, the foot bar, the counter in it.  
- Tests: `tests/client-notes-editor.test.ts`, `tests/client-admin-wizard.test.ts` (two lines), `tests/client-setup-checklist.test.ts` (one added).  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
  Not seen in a browser.  
- Artifacts: `README.md`.  

2026-12-17 19:25

## TWEAK35 Dark Box X Like The Close Icon, Tighter Text  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For the new Poll Card edit-mode  
black and white notification dialog,  
make the "X" look like the X that is in the "Close" icon above it in this screenshot:  
![alt text](image-39.png)  
Still white and no circle around it though.    

Also, start the text on the line just under the X.  
Reduce the line-spacing of the text slightly.  
Reduce the padding around the box border a couple pixels.

### RECOMMENDATION

- `src/public/setupChecklist.js`: the box's close button draws the card's Close X (the same `svg` path) instead of the letter `X`;  
  it keeps its `aria-label` `Close`.  
- `src/public/setup-checklist-m3.css`:  
  - the X is 18px with a 2px stroke, as on the Close icon, white (the box's text colour), with no ring;  
  - the box is a column: the X on a line of its own at the top right (24px, pulled up 4px), the text starting just under it;  
  - line spacing 2px less than Body Medium's;  
  - padding 2px less on every side (`10px 6px 10px 14px`).  
- This box carries the new poll's greeting, the inactivity message and the edit refusals alike.  
- Test, written but not run: `tests/client-setup-checklist.test.ts`, the X's path and the new rules.  
- No artifact needed.  

2026-12-17 19:39

### ACCEPTED RECOMMENDATION

- `src/public/setupChecklist.js`: the Close X `svg` in the box's button.  
- `src/public/setup-checklist-m3.css`: the X on its own line above the text, tighter lines and padding.  
- Tests: `tests/client-setup-checklist.test.ts` (extended).  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
  Not seen in a browser.  
- No artifacts needed.  

2026-12-17 19:39

## TWEAK36 Voting Notes Label Above Its Box  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Update the "Voting Notes" field when not in edit mode 
from this:    
![alt text](image-40.png)  

to this:  
![alt text](image-41.png)  

### RECOMMENDATION

- `src/public/setup-checklist-m3.css`: in the Title step's More options, the Voting Notes field keeps its `m3-field--side-label` class, but:  
  - its label and `?` take a row of their own above the box, across both columns, with no rules and 4px under them, in every state (focus and error too);  
  - the box and the line under it (help text and counter) span both columns, so `enter voting notes here` starts at the left under the label.  
- The Keywords field keeps its label at the side.  
- The editor opened from the box stands in the same place, under the label, as the Who step's message editors do.  
- Test, written but not run: `tests/client-setup-checklist.test.ts`, the two rules.  
- No artifact needed.  

2026-12-17 19:44

### ACCEPTED RECOMMENDATION

- `src/public/setup-checklist-m3.css`: the Voting Notes' label above its box, the box and its line across the field.  
- Tests: `tests/client-setup-checklist.test.ts` (one added).  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
  Not seen in a browser.  
- No artifacts needed.  

2026-12-17 19:44

## TWEAK37 Choices Count, Message And Done In One Bar  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Here is how the Choice edit field currently appears now:  
![alt text](image-43.png)  

Here is the new requirement:  
![alt text](image-42.png)  

### RECOMMENDATION

- `src/public/adminCard.js`, `src/public/manageCard.js`: when the Choices box is open, the field's line under the box (`.m3-field-below`, the help or error and the count) moves into the Done bar at the field's foot.  
- `src/public/setup-checklist-m3.css`: in that bar, the count stands at the left, the help or the error in the middle (centred, red when it is an error), Done at the right.  
  The bar keeps its light green and its bottom corners.  
- The message keeps its wording, `Add at least 2 choices.` with its period, as the Choices row also shows it.  
- The closed box keeps its line under it.  
- Tests, written but not run:  
  - `tests/client-admin-choices-field.test.ts`: the bar is the field's last part, holding the line with the help and the count, and no line is left under the box.  
  - `tests/client-setup-checklist.test.ts`: the new rules.  
- No artifact needed.  

2026-12-17 19:50

### ACCEPTED RECOMMENDATION

- `src/public/adminCard.js`, `src/public/manageCard.js`: the open Choices box's count and message go into its Done bar.  
- `src/public/setup-checklist-m3.css`: count left, message centred, Done right.  
- Tests: `tests/client-admin-choices-field.test.ts` (one updated), `tests/client-setup-checklist.test.ts` (one added).  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
  Not seen in a browser.  
- No artifacts needed.  

2026-12-17 19:50

## TWEAK38 Shorter Invitee Address Box  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

REduce the height of the "Enter the email addresses, one per line" field  
by 20% of what it is now.  
![alt text](image-44.png)

### RECOMMENDATION

- The box's height came from its three rows: three lines, the padding above and below and the border (82px, on a phone 106px).  
- `src/public/setup-checklist-m3.css`: `textarea.invitees-input` gets `height` at 80% of that, worked out from the type tokens (about 66px, on a phone about 85px), and no `min-height`.  
  It can still be dragged taller.  
- Test, written but not run: `tests/client-setup-checklist.test.ts`, both rules.  
- No artifact needed.  

2026-12-17 19:57

### ACCEPTED RECOMMENDATION

- `src/public/setup-checklist-m3.css`: the invitees' address box at 80% of its former height, on every width.  
- Tests: `tests/client-setup-checklist.test.ts` (one added).  
- Tests postponed (Run Tests not ticked), not run;  
  `npx tsc --noEmit` passes.  
  Not seen in a browser.  
- No artifacts needed.  

2026-12-17 19:57

## TWEAK39 List Every Editing And Edit Poll  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

In TWEAK08 I addressed inconsistent use of of setup/set-up/set up.

For this TWEAK please list the uses of 
editing, edit poll  

I may try to chang these to Set Up  

### RECOMMENDATION

- Search `src/` (pages, client scripts, server messages) for `edit`, `edits`, `edited`, `editing` and `Edit poll`, keeping only text a user sees or hears;  
  list each with its file and line, and change no code.  

2026-12-18 10:04

### ACCEPTED RECOMMENDATION

Every user-facing instance, as of this tweak.  
Each line in `adminCard.js` has a twin in `manageCard.js` (line given in brackets), and each line in `adminList.js` has one at the same line in `manageList.js`.  

**`Edit poll` (the pencil that opens a poll's set-up)**  

- `src/public/pollCard.js:3405` and `3470`: the pencil beside a poll's title, `title` and `aria-label` `Edit poll`;  
  `pollCard.js:1977` sets its `aria-label` to `Edit poll: <title>`.  
- `src/public/index.html:205`: the same pencil on a maximized card, `title` and `aria-label` `Edit poll`.  

**`editing` / `being edited` (a poll held by a set-up session)**  

- The card, when a session ends:  
  - `src/public/adminCard.js:4112` (`manageCard.js:3783`): `After a period of inactivity, you are no longer editing the "<step>" step.`;  
  - `adminCard.js:4113` (`manageCard.js:3784`): `Your poll is no longer being edited in this tab.`;  
  - `adminCard.js:4075` (`manageCard.js:3746`): a refusal with no message of its own, `Your poll cannot be edited right now.`  
- The discard dialog: `adminCard.js:86` (`manageCard.js:86`), the button `Keep editing`;  
  `adminCard.js:14` (`manageCard.js:14`), its text `Your edits will be lost.`  
- The poll list: `src/public/adminList.js:161`, a refused delete, `<title> is being edited and can not be deleted. First, finish or cancel the editing.`;  
  `adminList.js:234`, a held row's tooltip, `Finish editing the open poll first`.  
- Server messages a user can read:  
  - `src/polls/service.ts:192`, `src/routes/pollsApi.ts:388`, `496` and `722`: `This poll is currently being edited. Please try again shortly.`;  
  - `src/polls/service.ts:196`: `This poll is awaiting approval and cannot be edited.`;  
  - `src/polls/service.ts:816`: `The poll's choices are being edited. Try again shortly.`;  
  - `src/routes/pollsApi.ts:818`: `This poll is no longer being edited in this tab.`;  
  - `src/routes/pollsApi.ts:453` and `483`: `Colors can only be saved from the open edit session.`  

**`Edit <field>` (screen-reader names of a field's editor, not the poll's)**  

- `adminCard.js:1215` (`manageCard.js:1210`) `Edit link preview message`;  
  `adminCard.js:1225` (`manageCard.js:1220`) `Edit custom email message`;  
  `adminCard.js:1548` (`manageCard.js:1426`) `Edit notes`;  
  `adminCard.js:1746` (`manageCard.js:1596`) `Edit choices`;  
  `adminCard.js:1533` `Edit keywords` (the admin card only).  

**Already `Set Up`, for comparison**  

- The state of a poll being edited reads `Finishing Set Up` (`adminCard.js:267`) and, on a card held elsewhere, `Finishing the Set Up in another window` (`adminCard.js:293`).  

**Not shown to users, or not about a poll**  

- `Edit Profile` in the avatar menu (`src/public/app.js:422`) is about the profile.  
- The `edit=1` link parameter, the `/edit-session` routes, the `POLL_EDITING` code and the `EDITING` state name, class names, log lines and comments.  

No code was changed;  
no tests apply.  
No artifacts needed.  

2026-12-18 10:04

## TWEAK40 Set Up In Place Of Editing, And Its State-Mark  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

**`Edit poll` (the pencil that opens a poll's set-up)**  

Change to  
Set Up Poll  


**`editing` / `being edited` (a poll held by a set-up session)**  

`After a period of inactivity, you are no longer editing the "<step>" step.`  
Change to:  
`After a period of inactivity, the "<step>" Set Up step has closed.`  


`Your poll is no longer being edited in this tab.`  
Change to:  
`Poll Set Up has closed in this window.`  

`Your poll cannot be edited right now.`   
Change to:  
`You cannot Set Up your poll at this time.`   

`Keep editing`  
Change to:    
`Continue Poll Set Up`    

`Your edits will be lost.`   
Change to:  
`Your Poll Set Up changes will be lost.`
  
`<title> is being edited and can not be deleted. First, finish or cancel the editing.`  
Change to:  
`<title> is being Set Up and can not be deleted. First, finish or cancel the Set Up.`  

`Finish editing the open poll first`.   
Change to:  
`Finish the open Poll Set Up first`.

`This poll is currently being edited. Please try again shortly.`  
Change to:  
`This poll is currently being Set Up. Please try again shortly.`  

`This poll is awaiting approval and cannot be edited.`  
Change to:  
`This poll is awaiting approval and cannot be Set Up.`  

`The poll's choices are being edited. Try again shortly.`  
Change to:  
`The poll's choices are being Set Up. Try again shortly.`  

`This poll is no longer being edited in this tab.`  
Change to:  
`Poll Set Up has closed in this window.`  

`Colors can only be saved from the open edit session.`   
Change to:  
`Colors can only be saved from the open Poll Set Up session.`  

`Edit link preview message`  
Change to:  
`Set Up link preview message`  

`Edit custom email message`  
Change to:  
`Set Up custom email message`  

`Edit notes`  
Change to:  
`Set Up notes`  

`Edit choices`  
Change to:  
`Set Up choices`  

`Edit keywords`  
Change to:  
`Set Up keywords`    

`Edit keywords`  
Change to:  
`Set Up keywords`    


Finally, the "EDITING" state-mark should be updated to reflect the new terminology:
`Editing` → `SetUpInProgress`  
![alt text](image-45.png)  
It will be a long state-mark and reduce how much of the title that can be rendered,  
but it is a transitory state and will only be seen in another windows that the user has open.  

### RECOMMENDATION

Every wording change is made as written, in both cards, both lists, the server and the tests that quote it.  
The pencil's `Edit poll: <title>` becomes `Set Up Poll: <title>`.  
One point needs your choice: the state-mark's words.  

- **Option A (recommended): `Set Up In Progress`, with spaces.**  
  - Pros: reads like the other seven marks (`Finishing Set Up`, `Voting Not Started`), and `Set Up` matches the rest of this tweak.  
  - Cons: none beyond the length you already accepted.  
- **Option B: `SetUpInProgress`, exactly as written.**  
  - Pros: a little shorter.  
  - Cons: the only mark without spaces, and harder to read at 22px.  

Either way:  

- `specs/20261210-220626-STREAMLINE-POLL-CREATION/state-mark.py`: `("EDITING", "Editing")` takes the new words;  
  `--all` regenerates the SVGs and `src/public/stateMarks.js`.  
  The old `state-mark-editing.svg` is left in place.  
- `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md` section 5: the EDITING row, plus a History line.  
- Server messages: `src/polls/service.ts`, `src/routes/pollsApi.ts`, and `postman/openapi.json` where it quotes them.  
- Client: `adminCard.js`/`manageCard.js`, `adminList.js`/`manageList.js`, `pollCard.js`, `index.html`.  
- Tests, written but not run: every test that quotes an old string (`client-admin-*`, `client-setup-checklist`, `client-card-dialog`, `polls-editing-*`, `polls-admin-wizard` and others), plus a test that the EDITING mark is drawn from the new words.  
- `README.md` where it quotes these words.  

2026-12-18 10:56

### RECOMMENDATION

TWEAK41 settles the choice above.  
The generator sets a mark's words without spaces (`Finishing Set Up` is drawn `FinishingSetUp`), so Options A and B draw the same mark.  
Single recommendation:  

- `state-mark.py`: EDITING's words are `Set Up In Progress`, drawn `SetUpInProgress`, and the file is `state-mark-set-up-in-progress.svg`, like the other marks.  
- Every other change as listed in the first recommendation.  

2026-12-18 12:14

### ACCEPTED RECOMMENDATION

- Wording, each as written in the requirement:  
  - `src/public/adminCard.js`, `manageCard.js`: the discard dialog's `Continue Poll Set Up` and `Your Poll Set Up changes will be lost.`;  
    `the "<step>" Set Up step has closed.`, `Poll Set Up has closed in this window.` and `You cannot Set Up your poll at this time.`;  
    the editors' names `Set Up link preview message`, `Set Up custom email message`, `Set Up notes`, `Set Up choices` and `Set Up keywords`.  
  - `src/public/adminList.js`, `manageList.js`: `<title> is being Set Up and can not be deleted. First, finish or cancel the Set Up.` and `Finish the open Poll Set Up first`.  
  - `src/public/pollCard.js`, `index.html`: the pencil's `title` and `aria-label` `Set Up Poll`, and `Set Up Poll: <title>`.  
  - `src/polls/service.ts`, `src/routes/pollsApi.ts`: `…currently being Set Up…`, `…cannot be Set Up.`, `The poll's choices are being Set Up…`, `Poll Set Up has closed in this window.` and `…the open Poll Set Up session.`  
  - `README.md`: the held Search tooltip.  
- State-mark: `state-mark.py` (`("EDITING", "Set Up In Progress")`), rerun with `--all`;  
  only EDITING changed in `src/public/stateMarks.js` (viewBox `0 0 2478.3 415`), and `state-mark-set-up-in-progress.svg` was added.  
  `state-mark-editing.svg` is left in place, unused.  
- `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md` section 5: the EDITING row and a History line.  
- `postman/openapi.json` quotes none of these messages;  
  unchanged.  
- Tests, updated for the new wording: `add-choice`, `client-admin-choices-field`, `client-admin-discard`, `client-admin-rows`, `client-admin-search`, `client-admin-wizard`, `client-setup-checklist`, `field-limits`, `polls-admin-participants`, `polls-editing-eligibility`, `polls-editing-lock`.  
  Added: `client-state-marks.test.ts`, the EDITING mark has the generated SVG's size.  
- Tests postponed (Run Tests not ticked);  
  only `client-state-marks.test.ts` was run, to check the new test (4/4).  
  `npx tsc --noEmit` passes.  
  Not seen in a browser.  

2026-12-18 12:14

## TWEAK41 State-Mark Words Without Spaces  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


Regarding Option A from the previous tweak.  
I want to make sure we are referring to the same thing.  
For example, the state-mark for "Finishing Set Up" is:  
![alt text](image-46.png)  
i.e "FinishingSetUp"

### RECOMMENDATION

- Answer the question;  
  no code change.  

2026-12-18 12:14

### ACCEPTED RECOMMENDATION

- Yes, the same thing.  
  `state-mark.py` joins a mark's words with no space between them, so `Finishing Set Up` is drawn `FinishingSetUp`, as `image-46.png` shows.  
- So TWEAK40's Options A and B came to the same mark:  
  EDITING's words are now `Set Up In Progress`, and the mark reads `SetUpInProgress`.  
- No code changed for this tweak;  
  no tests apply.  

2026-12-18 12:14

## TWEAK42 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK43 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK44 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK45 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK46 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  
