# Overview: `specs/20261217-050210-CREATEPOLL-TWEAKS`

## Document History

| Record | Value |
|---|---|
| Feature directory | `specs/20261217-050210-CREATEPOLL-TWEAKS` |
| Tweak file created | 2026-12-17 05:02 |
| Last updated | 2026-12-17 12:08 |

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

## TWEAK07 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  

After clicking the "Finish 

![alt text](image-7.png)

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

## TWEAK10 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK11 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK12 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK13 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK14 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK15 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK16 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  
