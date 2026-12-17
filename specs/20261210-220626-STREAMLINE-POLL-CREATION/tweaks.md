# Overview: `specs/20261210-220626-STREAMLINE-POLL-CREATION`

## Document History

| Record | Value |
|---|---|
| Feature directory | `specs/20261210-220626-STREAMLINE-POLL-CREATION` |
| Tweak file created | 2026-12-11 17:48 |
| Last updated | 2026-12-16 18:59 |

Legend: `[ ]` open · `[X]` Resolved · `[-]` Resolved (manually)  
(or accepted as-is) by the developer.
Tick `Ready for Implementation` when a tweak is written and may be implemented; leave it empty (the default) while you are still writing it.
Tick `Run Tests` to have this tweak's automated tests written and run; leave it empty (the default) to postpone the run.

"Next" always returns the first `[ ]` item below whose `Ready for Implementation` box is ticked.
"Add" adds an empty tweak, numbered after the highest TWEAK in this file, at the end; "Add 3" adds three (at most 5).

The developer is expected to create the individual tweak requirements in this file, and then run the `/speckit-tweak` command to have the AI implement them, one at a time.  
Each tweak requirement initially carries an empty checkbox; tick it when the item is resolved or consciously accepted.  


# Tweaks

## TWEAK01 Underline CreatePoll On The Manage Pages  
[x] Ready for Implementation  
[-] Resolved (accepted as-is)  
[ ] Run Tests  

Question and recommendation only:  
If CreatePoll is on the main Tab Bar,  
should it be underlined as the current item  
when in Poll Management/Admin section?

### RECOMMENDATION

How it is today.  
On `/manage` and `/admin` the Tab Bar is built by `pageTabBar.js`, and `app.js` (`renderTabBarCreatePoll`) adds `a.tab-create-poll` to it.  
No item of that bar is highlighted there: every tab is a link back to the home page, and the file's own comment says `No tab is open here, so none is highlighted`.  
The underline is the `is-active` indicator of `header-tab-bar-m3.css`, which today means `this tab's list is what you are looking at`.  

- **Option A (recommended): do not underline it.**  
  - CreatePoll is an action, not a place: pressing it starts a new poll (`?create=1`).  
    An underline says `you are here`, and pressing the item you are on should do nothing; this one would start another poll.  
  - The page holds every poll you manage, not only the one being created; its name in the main menu is `Manage Your Polls` or `Poll Administration`.  
  - Profile and Settings show the same bar with nothing underlined, so the manage pages stay consistent with them.  
  - Pros: no change; the underline keeps one meaning; no new state to keep right.  
  - Cons: the bar gives no sign of where you are on these pages (the page heading and the main menu do).  

- **Option B: underline it whenever the page is `/manage` or `/admin`.**  
  - The link gets `is-active` and `aria-current="page"`, and the indicator rule is extended to `.tab-create-poll`.  
  - Pros: a visible `you are here` on the bar.  
  - Cons: it marks an action as the current place, also while you only look at or edit old polls;  
    a marked item that still does something when pressed (it starts a new poll);  
    the brandmark's two-colour wordmark needs its own indicator colour and a contrast check in both schemes.  

- **Option C: underline it only while a new poll is being set up.**  
  - The card tells the bar when a never-published poll's wizard opens and closes.  
  - Pros: the underline is true when shown: you are creating a poll.  
  - Cons: new coupling between the card, the list and the bar for a small cue; the wizard is already the whole screen's subject;  
    pressing the marked item mid-set-up still has to be guarded (`Finish editing the open poll first`).  

Recommended: Option A.  
If a cue is wanted later, Option C is the honest one; Option B is not recommended.  
Tests that would be written for B or C: `tests/client-create-poll-item.test.ts` (the class and `aria-current` on each page), `tests/phone-sheets.test.ts` (the rule), `tests/color-contrast.test.ts` (the indicator pair); not run, since `Run Tests` is not ticked.  
No code was changed: the tweak asks for a question and a recommendation only.  

2026-12-11 17:55

### ACCEPTED RECOMMENDATION

Resolution: accepted as-is by the developer (2026-12-11 18:06)  
CreatePoll stays without an underline on `/manage` and `/admin` (Option A).  
No code, test or artifact was changed.  

## TWEAK02 CreatePoll At The Right Of The Tab Bar  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Since the CreatePoll logo isn't actually a navigation item,  
![alt text](image.png) 

A: Move the CreatePoll logo to the right, just 2 pixels to the left of the Kebab icon.  
I can be that close since th TM (trademark symbol) makes it appear there is more space,  
and we are trying to conservewr as many pixels as possible.  

B: Move the ">>" right scroll arrows to the left of the CreatePoll logo. 

### RECOMMENDATION

A and B are read as two parts of one change, not as alternatives.  
Today `a.tab-create-poll` is a child of `#tabBar`, after Search, so it scrolls with the tabs and the right scroll arrow comes after it.  

- `src/public/app.js` (`renderTabBarCreatePoll`): put the link in `.tab-bar-wrap`, directly before `#tabMenuBtn`, which is after `#tabScrollRightArrow`.  
  It then stays at the right while the tabs scroll, and the arrow is to its left (B).  
- `src/public/header-tab-bar-m3.css`: the rule becomes `.tab-bar-wrap > .tab-create-poll`, with `order:1`, `align-self:center`, no right padding and `margin-right:-14px`.  
  The kebab icon is 8px inside its 40px button and the bar’s gap is 8px, so 8 + 8 - 14 leaves 2px (A).  
- `src/public/single-column-m3.css`: at 900px and less the gap is 2px, so `margin-right:-8px` there.  
- ’src/public/phone-m3.css`: the 480px rule that sets the link`s icon gap to 4px gets the new selector.  
- `src/public/tabBarScroll.js` (`createPollItem`): find the link in the wrap, so the All tabs menu keeps its CreatePoll item.  
- Tests to write, not run (`Run Tests` is not ticked): `tests/client-create-poll-item.test.ts`, `tests/phone-sheets.test.ts`, `tests/client-home.test.ts`.  
- Artifacts: `contracts/ui.md` C1 and `README.md`.  

2026-12-11 18:35  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/app.js`: `renderTabBarCreatePoll` inserts the link before `#tabMenuBtn` (after the right arrow when there is no such button).  
- `src/public/tabBarScroll.js`: `createPollItem` reads the link from the wrap.  
- `src/public/header-tab-bar-m3.css`, `src/public/single-column-m3.css`, `src/public/phone-m3.css`: the rules above.  
- Tests written:  
  - `tests/phone-sheets.test.ts`: new `Create Poll beside the tabs` (the two margins, the order, no `#tabBar .tab-create-poll` rule left); two pinned selectors updated.  
  - `tests/client-create-poll-item.test.ts`: the link is a child of the wrap, between `tabScrollRightArrow` and `tabMenuBtn`, and not inside `#tabBar`.  
  - `tests/client-home.test.ts`: the link’s selector.  
- Tests postponed (`Run Tests` not ticked); none was run, so the tweak is unverified by a run.  
  `node --check` passes on both scripts.  
- The 2px distance is computed from the sheets (gap, button and icon sizes); it was not looked at in a browser.  
- Artifacts: `contracts/ui.md` C1, `README.md` (Create new poll).  

2026-12-11 18:35  

## TWEAK03 CreatePoll Tooltip Wording  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Change the tooltip for CreatePoll log in all 4 places   
from:  
"Create Poll"  
to:  
"Create Your Own Polls"

### RECOMMENDATION

The tooltip is the `<title>` inside the wordmark drawing, `CREATE_POLL_WORDMARK` in `src/public/app.js`.  
All four places draw that one constant: the Tab Bar link, the All tabs menu item (a copy of the link), the main menu item, and the `Create new poll` button on `/manage` and `/admin` (`window.SiteGlyphs.createPollMark`).  

- Change `<title>Create Poll</title>` to `<title>Create Your Own Polls</title>`, once.  
- Leave `aria-label` as `Create Poll`, and the button’s `Create new poll`: the tweak asks for the tooltip, and the spoken name stays short.  
- Tests to write, not run (`Run Tests` is not ticked): the menu-label expectations that read the drawing’s text in `tests/client-create-poll-item.test.ts`, `tests/client-home.test.ts` and `tests/client-site-settings.test.ts`; one new test of the tooltip.  
- Artifacts: none; no contract names the tooltip.  

2026-12-11 18:48  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- ’src/public/app.js`: the wordmark`s `<title>` reads `Create Your Own Polls`; its `aria-label` is unchanged.  
- Tests written:  
  - `tests/client-create-poll-item.test.ts`: new `the CreatePoll mark’s tooltip`; five menu-label expectations updated.  
  - `tests/client-home.test.ts`: two menu-label expectations updated.  
  - `tests/client-site-settings.test.ts`: two menu-label expectations updated.  
- Tests postponed (`Run Tests` not ticked); none was run, so the tweak is unverified by a run.  
  `node --check src/public/app.js` passes.  
- On the main menu item of a member without the permission, the link’s own tooltip `You need permission to create polls` still shows around the drawing.  
- Artifacts: none needed.  

2026-12-11 18:48  

## TWEAK04 Next Step Button Label And Tooltip  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Change the label:  
"Next: Title"  
to:  
"Next Step: Title"  

and all the other named Next buttons.  

Also, make the tool tip for these buttons read "Next Step: <stepname>" as well.


### RECOMMENDATION

The label is built in `primaryStep()` of ’src/public/manageCard.js` and `src/public/adminCard.js`: `Next: ` followed by the next step`s short name.  

- Both files, alike: the text becomes `Next Step: ` and the short name (`Next Step: Title`, `Choices`, `View`, `How`, `When`), and the same text is set as the button’s `title`.  
- A button blocked by a duplicate choice keeps its tooltip `Remove the duplicate choice first.`, which says why it does nothing.  
- Unchanged: `Finish set-up`, `Go to: <step>`, `Go Live`, and the plain `Next` of a poll that has gone live; the `aria-label` (`Save and go to <step name>`).  
- Tests to write, not run (`Run Tests` is not ticked): the labels in `tests/client-admin-wizard.test.ts` and `tests/client-setup-checklist.test.ts`, and the tooltip in the latter.  
- Artifacts: `contracts/ui.md` C20, `spec.md` (the story and FR-025 examples), `quickstart.md`, `README.md`.  

2026-12-11 18:51  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/manageCard.js`, `src/public/adminCard.js`: `primaryStep()` returns `Next Step: <short name>` as the text and the `title`; `buildFooter()` sets the `title` before a block may replace it.  
- Tests written:  
  - `tests/client-setup-checklist.test.ts`: the five labels, and each step button’s `title` equals its text.  
  - `tests/client-admin-wizard.test.ts`: three label expectations.  
- Tests postponed (`Run Tests` not ticked); none was run, so the tweak is unverified by a run.  
  `node --check` passes on both card files.  
- Artifacts: `contracts/ui.md` (C20), `spec.md`, `quickstart.md`, `README.md`.  

2026-12-11 18:51  

## TWEAK05 Arrow-Shaped Step Buttons  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Change the "Next Step" button to have pointed ends as shown in this very rough mockup:  
![alt text](image-1.png)  

Also, do the same for the "Prev" button except pointing to the left.  
Change the "Prev" label to "Previous"

### RECOMMENDATION

The mockup shows the button as an arrow: a point at its right end and a notch in its left end.  

- `src/public/manageCard.js`, `src/public/adminCard.js`, alike:  
  - `prevButton()`: the label `Prev` becomes `Previous` (its `aria-label` is already `Previous step`).  
  - `buildFooter()`: the step button gets the class `wizard-next-step` while it reads `Next Step: …`.  
- `src/public/setup-checklist-m3.css`: `clip-path` polygons, 12px deep.  
  `.wizard-next-step` points right with a notch at the left; `.wizard-prev` is its mirror image.  
  Both lose their rounded ends and border, since a clipped button shows neither a diagonal border nor an outline.  
  A disabled Previous is drawn by a 12% fill, and keyboard focus is two bars inside the shape.  
- Unchanged: `Finish set-up`, `Go to: <step>`, `Go Live`, `Save changes`, and the plain `Next` of a poll that has gone live, which stay ordinary buttons.  
- Tests to write, not run (`Run Tests` is not ticked): the `Previous` label in `tests/client-admin-wizard.test.ts`, `tests/client-setup-checklist.test.ts` and `tests/client-setup-read-view.test.ts`; the class and the two shapes in `tests/client-setup-checklist.test.ts`.  
- Artifacts: `contracts/ui.md` C19 and C27, `README.md`, `ARCHITECTURE.md`.  

2026-12-11 18:59  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/manageCard.js`, `src/public/adminCard.js`: `Previous`; `wizard-next-step` on the step button.  
- `src/public/setup-checklist-m3.css`: the two shapes, the disabled fill of Previous and the focus bars.  
- Tests written:  
  - `tests/client-setup-checklist.test.ts`: new `the step buttons’ shape` (two tests); the class is on the button only while it reads `Next Step: …`; one label.  
  - `tests/client-admin-wizard.test.ts`: six expectations read `Previous`.  
  - `tests/client-setup-read-view.test.ts`: one expectation reads `Previous`.  
- Tests postponed (`Run Tests` not ticked); none was run, so the tweak is unverified by a run.  
  `node --check` passes on both card files and `npx tsc --noEmit` is clean.  
- The shape was not looked at in a browser.  
  To check by eye: the depth of the points (12px), the text’s room at 640px and less, and the focus bars.  
- On a poll that has gone live, an arrow-shaped Previous now stands beside an ordinary `Next`; the tweak named only the `Next Step` button.  
- Artifacts: `contracts/ui.md` (C19, C27), `README.md`, `ARCHITECTURE.md`.  

2026-12-11 18:59  

## TWEAK06 Left Justify The Previous Button  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
Left justify the "Previous" button

### RECOMMENDATION

Today the footer has two groups: `Cancel` and `Finish later` at the left (`.wizard-footer-left`), `Previous` and the step button at the right (`.wizard-footer-right`).  
On a wide card they share one row; on a narrow one the right group wraps to a second row, pushed to the right edge.  
`Left justify` can be read three ways.  

- **Option A (recommended): the step buttons always have their own row, `Previous` at its left edge and the step button at its right edge.**  
  - `src/public/setup-checklist-m3.css`: `.wizard-footer-right` takes the full width with `justify-content:space-between`; a footer with no `Previous` (every row closed) keeps its one button at the right.  
  - Pros: the two arrows sit at opposite ends, like a pager, and the footer looks the same at every width; no script change.  
  - Cons: the footer is two rows on a wide card too.  
- **Option B: the same, but only at 640px and less; a wide card keeps one row.**  
  - Pros: nothing changes on a desktop.  
  - Cons: `Previous` is left justified only on a phone; a card between 640px and the width where the row fits still wraps with both buttons at the right.  
- **Option C: `Previous` joins the left group, after `Finish later`.**  
  - `buildFooter()` and `buildChangesFooter()` in both card files append it to `.wizard-footer-left`.  
  - Pros: one row on a wide card, with `Previous` at the left.  
  - Cons: `Previous` stands beside `Cancel` and `Finish later`, away from the step button, and on a narrow card the left group is three buttons that may wrap.  

Recommended: Option A.  
Tests that would be written, not run (`Run Tests` is not ticked): the rule in `tests/client-setup-checklist.test.ts`; for Option C the footer order in `tests/client-admin-wizard.test.ts`, `tests/client-setup-checklist.test.ts` and `tests/client-setup-read-view.test.ts`.  
Artifacts: `contracts/ui.md` C19 and `README.md`.  

2026-12-11 19:01  

### ACCEPTED RECOMMENDATION

Option A, chosen by the developer, with the step buttons as the first row.  

- `src/public/manageCard.js`, `src/public/adminCard.js`: both footers are built as notice, step buttons, then `Cancel` (and `Finish later`), so the order on screen is also the keyboard order.  
- `src/public/setup-checklist-m3.css`: `.wizard-footer-right` takes the whole first row at every width; `.wizard-prev` has `margin-right:auto`, which puts it at the left edge and leaves the other buttons at the right.  
  With no `Previous` (every row closed), the one button stays at the right.  
- A poll that has gone live: `Previous` at the left, `Next` and `Save changes` at the right, `Cancel` under them.  
- Tests written:  
  - `tests/client-setup-checklist.test.ts`: new test of the row rule; one footer order.  
  - `tests/client-admin-wizard.test.ts`: five footer orders.  
  - `tests/client-setup-read-view.test.ts`: one footer order.  
- Tests postponed (`Run Tests` not ticked); none was run, so the tweak is unverified by a run.  
  `node --check` passes on both card files.  
  Other tests that pin the footer’s button order in another form may still expect `Cancel` first; the next full run will show them.  
- Artifacts: `contracts/ui.md` (C19, C27), `README.md`.  

2026-12-11 19:11  

## TWEAK07 Whole Option Row Selects Its Radio  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-2.png)

### RECOMMENDATION

Read from the screenshot: a click or tap anywhere on an option’s grey highlight should select its radio button, and today a band just inside the highlight does nothing.  
Cause: an option with a help button is built by `m3RadioRow` as a `div`, not a `label`, because a button may not sit inside a label.  
Only its two text lines are labels, so the padding, the gap between the lines, the `Most polls use this` mark and the room beside the words are dead.  

- `src/public/manageCard.js`, `src/public/adminCard.js`, alike: such a row takes a click listener that selects its radio, unless the option is disabled or the click was on the help button, a link, the radio or a label (which already work).  
- No style change: the row already shows the pointer.  
- This covers every option row with a help button, in all steps, not only `Who can vote?`.  
- Tests to write, not run (`Run Tests` is not ticked): `tests/client-admin-field-click.test.ts`.  
- Artifacts: none; no contract describes the click area.  

2026-12-11 19:17  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/manageCard.js`, `src/public/adminCard.js`: the click listener in `m3RadioRow`.  
- Tests written: `tests/client-admin-field-click.test.ts`, new `an option with a help button` (a click on the row, a click on its text block, and the help button not selecting).  
- Tests postponed (`Run Tests` not ticked); none was run, so the tweak is unverified by a run.  
  `node --check` passes on both card files.  
- Artifacts: none needed.  

2026-12-11 19:17  

## TWEAK08 Right Justify The Footer Second Row  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Right justify the buttons on the 2nd row of the footer.

### RECOMMENDATION

The footer’s second row is `Cancel` and `Finish later` (`.wizard-footer-left`), or `Cancel` alone on a poll that has gone live.  

- `src/public/setup-checklist-m3.css`: `.wizard-footer-left` gets `margin-left:auto` and `justify-content:flex-end`, so the row’s buttons sit at the right edge, under the step button.  
- The order of the buttons is unchanged: `Cancel`, then `Finish later`.  
- Tests to write, not run (`Run Tests` is not ticked): the rule in `tests/client-setup-checklist.test.ts`.  
- Artifacts: `contracts/ui.md` C19, `README.md`.  

2026-12-11 19:17  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: the rule above.  
- Tests written: `tests/client-setup-checklist.test.ts`, one new test in `the step buttons’ shape`.  
- Tests postponed (`Run Tests` not ticked); none was run, so the tweak is unverified by a run.  
- Artifacts: `contracts/ui.md` (C19), `README.md`.  

2026-12-11 19:17  

## TWEAK09 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
On the title step:  
make "Voting notes" and "Keywords"  
only shown after clicking "> More options"

## TWEAK10 Optional As Help Text  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-3.png)  
A: move the "Optional" text to be help text under the field.  

B: Remove the "Optional" text from the Voting notes field.  The help text already indicates that the field is optional.

### RECOMMENDATION

A and B are two parts of one change, on the Title step.  
`Optional` is a mark (`span.setup-optional`) that `markOptional` puts after a field’s label.  

- A, the Subtitle: no mark; `Optional` is the field’s help text, in the line under the field, left of its counter.  
  In `buildStep2()` of `src/public/manageCard.js` and `src/public/adminCard.js` the text is passed to `m3TextField` as its support text and `markOptional(subtitle)` goes.  
- B, the Voting Notes: `m3NotesField()` no longer calls `markOptional`; its help text `Optional notes to guide the voters` stays.  
- Unchanged: the Link Preview Message and the Custom Email Message keep the mark; the tweak names neither.  
  Their help texts also begin with `Optional.`, so the same reasoning as B would apply to them.  
- Tests to write, not run (`Run Tests` is not ticked): `tests/client-setup-wording.test.ts`, `tests/client-admin-wizard.test.ts`.  
- Artifacts: `contracts/ui.md` C33, `README.md`.  

2026-12-11 19:31  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/manageCard.js`, `src/public/adminCard.js`: the two changes above.  
- Tests written:  
  - `tests/client-setup-wording.test.ts`: the Title step has no mark; the Subtitle’s help text is `Optional`, under the field; the notes keep their help text.  
  - `tests/client-admin-wizard.test.ts`: the Subtitle’s box holds its label and input only, and its help text reads `Optional`.  
- Tests postponed (`Run Tests` not ticked); none was run, so the tweak is unverified by a run.  
  `node --check` passes on both card files.  
- The help text shares its line with an error message, as on every field; the Subtitle has no error of its own, so `Optional` always shows.  
- Artifacts: `contracts/ui.md` (C33), `README.md`.  

2026-12-11 19:31  

## TWEAK11 Voting Notes And Keywords Under More Options  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

On the Title step:  
Move the "Voting Notes" and "Keywords" field behind  
"> More options"  

And lay them out as shown in this image:  
![alt text](image-4.png)  

Initialize the "Voting Notes" field with "enter voting notes here",  
just like the Title field has "enter your new poll title".  
Then change "enter your new poll title" to "enter your new poll title here". 

Initialize the "Keywords" field with "enter keywords here".  

Change "Comma separates keywords (keyword1, keyword 2)."  
to: 
"Comma separates keywords (kw1, kw2 ).

### RECOMMENDATION

- `src/public/manageCard.js`, `src/public/adminCard.js`, `buildStep2()`: the Voting Notes, and on `/admin` the Keywords of a public poll, go into `moreOptions(2, …)` after the Subtitle.  
  The creator’s card has no Keywords field, so there it holds the Voting Notes alone.  
  As on the other steps, More options stands open by itself when the poll already has notes or keywords, so what was entered is never hidden.  
- Layout, read from the image: the label (and its help button) stands left of the box; the box is ruled above and below; the help text and the counter are under the box.  
  New class `m3-field--side-label`, styled in `src/public/setup-checklist-m3.css`; the two boxes share the label column, so they line up.  
  The Voting Notes help text moves from above the box to under it.  
- Placeholders: the Title reads `enter your new poll title here`; an empty Voting Notes box shows `enter voting notes here`; the Keywords input shows `enter keywords here` while the poll has no keyword.  
- Keywords help: `Comma separates keywords (kw1, kw2).`; the space before `)` in the tweak is read as a typing slip.  
- Enter in the Subtitle moves to the Keywords only while More options is open.  
- Tests to write, not run (`Run Tests` is not ticked): `tests/client-setup-wording.test.ts`, `tests/client-admin-wizard.test.ts`, `tests/phone-sheets.test.ts`.  
- Artifacts: `contracts/ui.md` C34, `README.md`.  

2026-12-11 19:51  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/manageCard.js`, `src/public/adminCard.js`: `buildStep2()`, the `placeholder` option of `m3RichTextField`, and in `adminCard.js` the Keywords placeholder and help text.  
- `src/public/setup-checklist-m3.css`: the `m3-field--side-label` rules and the notes placeholder.  
- Tests written:  
  - `tests/client-setup-wording.test.ts`: two new tests (folded and closed while empty, with the three placeholders and the help text; open by itself when the poll has notes).  
  - `tests/client-admin-wizard.test.ts`: the notes field’s layout class and help position; the Title placeholder.  
  - `tests/phone-sheets.test.ts`: the Keywords help text.  
- Tests postponed (`Run Tests` not ticked); none was run, so the tweak is unverified by a run.  
  `node --check` passes on both card files and `npx tsc --noEmit` is clean.  
- The layout was not looked at in a browser; it uses a CSS subgrid, and its spacing was set from the image by reading, not by measuring.  
- The notes placeholder shows in the closed box only, not inside the open editor.  
- `TWEAK09` asks for the same move and is still open and not ticked.  
- Artifacts: `contracts/ui.md` (C34), `README.md`.  

2026-12-11 19:51  

## TWEAK12 Placeholder Shown And Sized Like The Title  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Referring to this screenshot:  
![alt text](image-5.png) 

1. Initialize the "Voting Notes" field with "enter voting notes here".  

2. Make the size of the field initializers the same size at that on the Title field.

### RECOMMENDATION

Both points are faults left by `TWEAK11`, reproduced by rendering the two fields with the site’s own sheets in headless Edge.  

1. The words `enter voting notes here` were set but never drawn.  
   `TWEAK11` drew them as generated content of `.wizard-notes-text`, a line-clamped block, which shows none.  
   Fix: draw them on `.wizard-notes-preview[data-placeholder]::before`.  
2. The Keywords placeholder took the input’s 18px, larger than the Title’s.  
   Fix: both placeholders take the Title’s setting: `calc(var(--md-sys-typescale-label-small-size) * 1.25)`, `letter-spacing:-0.7px`, the labels font and `on-surface-variant`.  

- `src/public/setup-checklist-m3.css` only; no script change.  
- Tests to write, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: none; the contract does not describe a placeholder’s size.  

2026-12-11 20:03  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: the two rules above.  
- Checked by eye in headless Edge, on a static page built from the real sheets and the two fields’ markup, at 520px and 900px wide: the notes’ words show, and both placeholders match the Title’s size.  
  This was not the running site.  
- Tests written: `tests/client-setup-checklist.test.ts`, new `the words an empty Voting Notes or Keywords box starts with` (two tests).  
- Tests postponed (`Run Tests` not ticked); none was run.  
- The notes’ words still show in the closed box only, not inside the open editor.  
- Artifacts: none needed.  

2026-12-11 20:03  

## TWEAK13 Next Step Button With Top And Bottom Bars  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
Make the Next button look like this:  
![alt text](image-6.png)

### RECOMMENDATION

Read from the image: the gold arrow of `Next Step: View` with a black bar along its top and its bottom edge.  
That is the look the button has today only under keyboard focus; the tweak asks for it at all times.  

- `src/public/setup-checklist-m3.css`: `.wizard-next-step` always carries `box-shadow:inset 0 3px 0 currentColor, inset 0 -3px 0 currentColor`.  
  The bars take the button’s text colour, so they keep its contrast in both schemes.  
- Keyboard focus must still be visible: the bars thicken to 5px on Next Step; Previous keeps its 3px pair on focus.  
- Unchanged: Previous at rest, and the plain `Next` of a poll that has gone live; the tweak shows the `Next Step` button.  
- Tests to write, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: `contracts/ui.md` C19.  

2026-12-11 20:05  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: the bars at rest, and the two focus rules.  
- Tests written: `tests/client-setup-checklist.test.ts`, one new test and one reworded in `the step buttons’ shape`.  
- Tests postponed (`Run Tests` not ticked); none was run.  
- Not looked at in a browser; the look is the former focus state, which the image shows.  
- Artifacts: `contracts/ui.md` (C19).  

2026-12-11 20:05  

## TWEAK14 Thinner Next Step Bars On Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

On desktop, the Next button looks good.  
![alt text](image-7.png)  

On phone:  
![alt text](image-8.png)  
it seems a bit cramped.  

Let's try making the the top and bottom black border 1px on phone device.

### RECOMMENDATION

- `src/public/setup-checklist-m3.css`: at 640px and less (the site’s phone width), the bars of `.wizard-next-step` are 1px in place of 3px.  
- Keyboard focus on a phone: 3px, so it still differs from the resting look; above 640px it stays 5px.  
- Desktop is unchanged.  
- Tests to write, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: `contracts/ui.md` C19.  

2026-12-11 20:25  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: one `@media (max-width: 640px)` block with the two rules.  
- Tests written: `tests/client-setup-checklist.test.ts`, one new test in `the step buttons’ shape`.  
- Tests postponed (`Run Tests` not ticked); none was run.  
- Not looked at in a browser.  
- Artifacts: `contracts/ui.md` (C19).  

2026-12-11 20:25  

## TWEAK15 Taller Step Buttons On Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Undo the previous tweak.  

Add 4px to the height of the next and previous buttons on phones.

### RECOMMENDATION

- Undo `TWEAK14`: its `@media (max-width: 640px)` block goes, so the bars of `.wizard-next-step` are 3px on a phone again (5px under keyboard focus), as on a desktop.  
  Its test and its words in `contracts/ui.md` C19 go with it; its section in this file stays as the record.  
- On a phone the card’s buttons are 24px tall (`phone-manage-m3.css`, `phone-admin-m3.css`).  
  `src/public/setup-checklist-m3.css`: at 640px and less, `.wizard-next-step`, `.wizard-prev` and `.wizard-next` are 28px.  
  `.wizard-next` is the plain `Next` of a poll that has gone live; it stands beside Previous, so it takes the same height.  
- The other footer buttons (`Cancel`, `Finish later`, `Finish set-up`, `Go Live`, `Save changes`) stay 24px.  
- Tests to write, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: `contracts/ui.md` C19.  

2026-12-11 20:35  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: the `TWEAK14` block replaced by the one height rule.  
- Tests written: `tests/client-setup-checklist.test.ts`, the `TWEAK14` test replaced by one of the height.  
- Tests postponed (`Run Tests` not ticked); none was run.  
- Not looked at in a browser.  
  On a step whose button is not an arrow (`Finish set-up`, `Go Live`), a 28px Previous stands beside a 24px button.  
- Artifacts: `contracts/ui.md` (C19).  

2026-12-11 20:35  

## TWEAK16 Checklist Fonts And Problem Tag Border  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For the  
setup-row-name
setup-heading-title  
setup-heading-subtitle
![alt text](image-10.png)  

--crowdpoll-branding-title-font

Make the setup-tag to:  
--crowdpoll-branding-poll-labels-font  

When a setup-tag is "Problem" give the button a border the same color as the text.

### RECOMMENDATION

All in `src/public/setup-checklist-m3.css`; no script change.  

- `--crowdpoll-branding-title-font` (Oswald) for `.setup-row-name` and for the heading’s title and subtitle.  
  The title (`.setup-heading-title`) is in the labels font today; the subtitle already has the title font; the row name has no font of its own.  
- `--crowdpoll-branding-poll-labels-font` (Economica) for `.setup-tag`.  
- The Problem tag gets a border in the colour of its text (`border-color:currentColor`).  
  Every tag gets a 1px transparent border, so all four tags stay one size and nothing shifts when a status changes.  
- Sizes, weights and colours are unchanged.  
- Tests to write, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: none; no contract names these fonts.  

2026-12-11 20:56  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: the four rules above.  
- Tests written: `tests/client-setup-checklist.test.ts`, new `the fonts of the checklist` (two tests).  
- Tests postponed (`Run Tests` not ticked); none was run.  
- Not looked at in a browser.  
  Each tag is 2px taller and wider than before, for its border; Economica is a narrow face, so the tags’ words will look smaller at the same size.  
- Artifacts: none needed.  

2026-12-11 20:56  

## TWEAK17 Keywords Edited Like The Choices  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
For consitency,  
make the Keyword edit field,  
the same text editor (not rich text)  
as the Choice field.  

When the editor is open,  
the help text is:  
Enter keywords, one per line.  

When the editor is not open, the text in the field will be created with commas separating the keywords, the same as the Choices.

### RECOMMENDATION

`src/public/adminCard.js` only: `/manage` has no Keywords field.  

- `m3KeywordsField()` is rewritten on the Choices pattern; the chips go.  
  - Closed: a `.wizard-choices-preview` that lists the keywords with commas between, or `enter keywords here`; a click, Enter or Space opens it.  
    Help text: `Keywords are used by Search.` (the line about commas no longer describes how they are entered).  
  - Open: a plain `textarea`, one keyword on each line, with a `Done` button.  
    Help text: `Enter keywords, one per line.`  
- Rules kept from the chips: capitals become lower case; only letters, digits and spaces stay; a repeated keyword is kept once; 200 characters in all.  
  A typed or pasted comma becomes a new line.  
  Over 200 characters the field shows the error and stays open: `Done`, leaving the step, saving and Go Live all wait (`commitKeywords()` joins `commitNotes()` and `commitChoices()`).  
- A voted poll’s frozen keywords: the lock moves from the chip controls to the new box.  
- `src/public/setup-checklist-m3.css`: the side-label layout and the placeholder rule name `.wizard-keywords` in place of the chip row.  
- Tests to write, not run (`Run Tests` is not ticked): `tests/client-setup-wording.test.ts`, `tests/phone-sheets.test.ts`, `tests/client-setup-checklist.test.ts`.  
- Artifacts: `contracts/ui.md` C34, `README.md`.  

2026-12-11 21:07  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/adminCard.js`: `keywordsFromText`, `keywordsProblem`, `openKeywordsList`, `commitKeywords`, the new `m3KeywordsField`, `keywordsOpen`, the six guard lines and the lock selector.  
- `src/public/setup-checklist-m3.css`: the selectors, and two rules for the keywords box.  
- Checked by eye in headless Edge, on a static page built from the real sheets, at 520px and 900px wide: the empty box, the box with three keywords, and the open list.  
  This was not the running site, and the behaviour (typing, Done, the 200 limit) was not exercised.  
- Tests written:  
  - `tests/client-setup-wording.test.ts`: two new tests (edit and close; the list stays open over 200 characters); the closed box’s placeholder and help text.  
  - `tests/phone-sheets.test.ts`, `tests/client-setup-checklist.test.ts`: the pinned strings.  
- Tests postponed (`Run Tests` not ticked); none was run.  
  `node --check` passes on `adminCard.js`; the three test files parse.  
- Left in place: the chip rules in the sheets (`.m3-chip…`), which nothing draws now; tests pin them, so removing them is a tweak of its own.  
- Artifacts: `contracts/ui.md` (C34), `README.md`.  

2026-12-11 21:07  

## TWEAK18 Row Lines Indented, Title And Subtitle In Card Fonts  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All devices:  

setup-row-line for the Title with  
same font and letter spacing as the Title on the Poll Card.  

setup-row-line for the Subtitle with  
same font and letter spacing as the Subtitle on the Poll Card.   

Indent each setup-row-line 30px.

### RECOMMENDATION

- A row’s lines are plain text today, so the sheet cannot tell the title from the subtitle.  
  `titleLines()` in `src/public/manageCard.js` and `src/public/adminCard.js`: the title goes in `span.setup-row-title`, the subtitle in `span.setup-row-subtitle`; the words are unchanged.  
  `No title yet` stays a plain line: it is not a title.  
- `src/public/setup-checklist-m3.css`, at every width:  
  - `.setup-row-title`: `--crowdpoll-card-title-font` and `--crowdpoll-card-title-tracking`, the poll card’s own tokens.  
  - `.setup-row-subtitle`: `--crowdpoll-card-subtitle-font` and `--crowdpoll-card-subtitle-tracking`.  
  - `.setup-row-line`: `padding-left:30px`, on every row.  
- The weight and the size are not changed: the tweak names the font and the letter spacing.  
  (The card’s title is weight 450 and its subtitle 250.)  
- Tests to write, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: none; no contract names these fonts or the indent.  

2026-12-11 21:12  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/manageCard.js`, `src/public/adminCard.js`: `titleLines()`.  
- `src/public/setup-checklist-m3.css`: the three rules.  
- Tests written: `tests/client-setup-checklist.test.ts`, new `a row’s value lines` (three tests).  
- Tests postponed (`Run Tests` not ticked); none was run.  
  `node --check` passes on both card files; the test file parses.  
- Not looked at in a browser.  
  On a phone the lines have 30px less room, so long values wrap sooner.  
- Artifacts: none needed.  

2026-12-11 21:12  

## TWEAK19 Voting Notes Box Height On Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
On phone device:  

The Voting notes field needs more space between the line above and below it,  
just like the Keywords field.
![alt text](image-11.png)

### RECOMMENDATION

Cause: on a phone the notes box got its 8px above and below from `m3-field--support-above`, which `TWEAK11` took off the field; the Keywords box is a choices box, 48px tall there.  

- `src/public/setup-checklist-m3.css`, at 640px and less: the Voting Notes box under More options gets `padding-block:15px`, which with its 18px line makes the same 48px.  
  Its enlarged touch area (12px beyond the box, for the old 24px box) is no longer needed and is set back to the box itself.  
- Desktop is unchanged.  
- Tests to write, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: none.  

2026-12-11 21:14  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: one `@media (max-width: 640px)` block with the two rules.  
- Checked by eye in headless Edge, on a static page built from the real sheets, at 520px wide: the notes box and the Keywords box are the same height, each with its words midway between its rules.  
  This was not the running site.  
- Tests written: `tests/client-setup-checklist.test.ts`, new `the Voting Notes box on a phone` (one test).  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Artifacts: none needed.  

2026-12-11 21:14  

## TWEAK20 Help Button Closer To Its Side Label  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The space between the label and the (?) can now be reduced to 50% of what it is now:  
![alt text](image-12.png)

### RECOMMENDATION

The space is 28px today: the heading’s 4px gap and the help button’s 24px left margin.  

- `src/public/setup-checklist-m3.css`: beside a side label (`.m3-field--side-label`, the Voting Notes under More options) the margin is 10px, which makes 14px.  
- Every other help button keeps its 28px; the tweak shows this field.  
- Tests to write, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: none.  

2026-12-11 21:19  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: one rule.  
- Tests written: `tests/client-setup-checklist.test.ts`, new `the help button beside a side label` (one test).  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Not looked at in a browser.  
  The label column is 14px narrower, so the Voting Notes and Keywords boxes are 14px wider.  
- Artifacts: none needed.  

2026-12-11 21:19  

## TWEAK21 Help Buttons 6px From Their Labels  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Followup to the previous TWEAK,  
remove 8px more.    

Then apply that to all (?) buttons beside a side label.

### RECOMMENDATION

- `TWEAK20` left 14px between the Voting Notes label and its help button; 8px less is 6px: the heading’s 4px gap and a 2px margin.  
- `Apply that to all (?) buttons beside a side label` is read as: every help button that stands beside a label, which is every one inside a `.m3-row-heading` (the options, the switches and the fields of all six steps).  
  The `TWEAK20` rule already covered every `.m3-field--side-label`, so the narrower reading would change nothing.  
- `src/public/setup-checklist-m3.css`: the `TWEAK20` rule becomes `.poll-admin-card .m3-row-heading .wizard-info{ margin-inline-start:2px; }`.  
- Unchanged: the help button beside a step’s question and beside the time zone, which is not beside a label and keeps its 28px margin.  
- Tests to write, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: none.  

2026-12-11 21:22  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: the one rule.  
- Tests written: `tests/client-setup-checklist.test.ts`, the `TWEAK20` test reworded as `the help button beside a label`.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Not looked at in a browser.  
  Every option and switch with a help button now has it 22px closer to its label than before.  
- Artifacts: none needed.  

2026-12-11 21:22  

## TWEAK22 Heading Margin On Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Title and Subtitle needas to have some margin:  
![alt text](image-13.png)

### RECOMMENDATION

Read from the image: on a phone, the title and the subtitle over the settings rows touch the card’s left edge.  
Cause: there the read view (`.card-readonly`) has `margin-inline:-20px`, so that the rows run to the card’s edges; the heading inside it runs to the edge with them.  

- `src/public/setup-checklist-m3.css`, at 640px and less: `.card-readonly > .setup-heading{ padding-inline:16px; }`, which lines the title up with the card’s header text above it.  
- Desktop, and the heading of a poll being set up (which has no such bleed), are unchanged.  
- Tests to write, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: none.  

2026-12-11 21:30  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: one `@media (max-width: 640px)` block with the rule.  
- Tests written: `tests/client-setup-checklist.test.ts`, new `the read view’s heading on a phone` (one test).  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Not looked at in a browser; the 16px was read from the image, not measured.  
- Artifacts: none needed.  

2026-12-11 21:30  

## TWEAK23 Line Graph For Every Poll: The Overhead  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Take your time in determining this, if necessary:  
We are considering enabling the Line Graph for every poll.  
And then possibly, in a subsequent feature, implement a feature that disables the Line Graphs for Polls where it doesn't makes sense.  
For example, a Private Poll with very few participants and a short duration.  

The main thing we want to ensure is that the overhead of computiong a Line Graph for every poll is acceptable and the system currently can handle it without performance degradation.

### RECOMMENDATION

Finding: the overhead is acceptable, and most of it is already being paid for every poll today.  

What the code does:  

- Write side: every vote already updates the graph's records, whatever the poll's setting (`recordLineGraphTally`, called by `writeBatch`, `recordVote` and `insertVoteHistory`; `line_graph_enabled` is never read there).  
  Switching the graph on for every poll adds nothing to a vote, and no storage.  
- Read side: nothing is computed until someone opens a poll's maximized view; `polls.line_graph_enabled` only decides whether `tabs.js` mounts the graph and whether `GET /api/polls/:pid/line-graph` answers.  
  An open graph asks once per `ENV_LINE_GRAPH_REFRESH_INTERVAL` (60 s), and the answer is cached per poll for the same time, so all viewers of a poll share one computation a minute.  
  On a phone the request waits until the Graph view is chosen.  
- The route is behind the `refresh` shedding, floor and budget, like the other refresh requests.  

Measured on this machine, embedded PostgreSQL, cache switched off (every call a miss), six calls each:  

| Poll | Tally rows | One computation | Answer size |
|---|---|---|---|
| 2 choices, 3 hours old | 9 | 2 ms | 0.3 KB |
| 4 choices, 3 days old | 360 | 3 ms | 3.5 KB |
| 10 choices, 30 days old | 7,920 | 15 ms | 14 KB |
| 10 choices, 1 year old | 96,624 | 140 ms | 34 KB |
| 30 choices, 1 year old | 272,304 | 395 ms | 86 KB |

- The two one-year rows are an upper bound: they assume every choice changed in every hour of the year.  
- The write that every vote already pays: 5 ms for one vote, 13 ms for a batch of 500 (`ENV_VOTE_BATCH_SIZE`).  
- Not measured: production's Managed PostgreSQL and Valkey, and many viewers at once.  

So the small polls the tweak worries about (few voters, short life) are the cheapest: a few rows, 2 to 3 ms, at most once a minute, and only while someone has the poll maximized.  
Such a poll shows the note `Not enough voting data to graph yet` until it has two points; that is a display question, not a load one.  

Two weaknesses exist today, and a graph on every poll makes them easier to meet:  

1. No single flight: when a poll's cached answer expires, every request that arrives before the new one is stored computes it again.  
   For a long-lived poll with many viewers that is several 140 ms computations at once, once a minute.  
2. A computation runs one grouped query per scale, up to four, each over the poll's whole tally; two (hourly and daily) would give the same answer.  

Options:  

- **A (recommended)**: record this finding and change nothing now; the feature that enables the graph for every poll then carries weakness 1 as a requirement.  
- **B**: enable it now.  
  A migration sets `line_graph_enabled` to `true` on every poll and as the column default; new polls start with `lineGraphEnabled: true` (`src/polls/service.ts`, two places); the Administrator's switch stays, to turn one poll's graph off.  
  Touches the View step's wording, the admin search flag `polls_line_graph_created`, tests and `README.md`/`ARCHITECTURE.md`.  
- **C**: B, and fix weakness 1 (one computation per poll at a time in each instance) and weakness 2 (two queries, not four).  

A is recommended because the tweak asks for a determination, and enabling is described as still under consideration.  

2026-12-12 02:53  

### ACCEPTED RECOMMENDATION

Option B, chosen by the developer.  

- `src/db/migrations/027-line-graph-on.ts` (registered in `index.ts`): every poll's `line_graph_enabled` becomes `true`, each changed poll's `content_version` goes up by one, and `true` is the column's default.  
- `src/polls/service.ts`: a new poll and a duplicate start with `lineGraphEnabled: true`.  
- `src/public/adminCard.js`, `src/public/manageCard.js`: on **Show the line graph**, `Most polls use this` now marks Yes.  
- The switch itself, the route and the graph are unchanged; weaknesses 1 and 2 above are not fixed (that was option C).  
- Tests written: `tests/line-graph-setting.test.ts` (the migration test rewritten, one test added), `tests/polls-entered-order.test.ts` and `tests/client-setup-wording.test.ts` (one expectation each).  
- Tests postponed (`Run Tests` not ticked); none of these was run; they parse, and `npx tsc --noEmit` passes.  
- The measurement in the recommendation came from a temporary test file, run once and deleted.  
- Artifacts: `data-model.md`, `README.md`, `ARCHITECTURE.md`.  
- Not done: `CLAUDE.md` still says this feature has two migrations.  
- To check after deploying: a card cached before the migration keeps saying the graph is off until that card is next written; the `content_version` change makes the tab listing write it again, but that was not tried against Valkey.  
- `devScripts/populate/populate-poll.ts` still switches the graph off for a data file whose `type` does not say "line graph".  

2026-12-12 02:58  

## TWEAK24 Open Row And Its Step As One Block  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

We have determined that it is not obvious that the  
setup-row-head  and the  
setup-row-body  
belong together,  
and the the next sETup-row-head is not part of them.  

The solution is to give the setup-row-body the same background color of the setup-row-head.  
And render a bold dark shade of the background color as the top and bottom border of the two of them,  
with a 1px line between the two.  
The background color would not be applied to the individual settings controls.  

This is shown in the rough mockup below:  
![alt text](image-14.png)

### RECOMMENDATION

Read from the image: the open row's head and its step are one tinted block, a thick dark green bar above the head and below the step, a thin line between the two, and the boxed questions white.  

- `src/public/setup-checklist-m3.css`: `.setup-row.is-open` gets `border-block:4px solid var(--crowdpoll-color-on-light-control)`, the dark shade of the head's tint; the row after it loses its own top line.  
- The open row's `.setup-row-body` takes the head's `--crowdpoll-color-light-control`, and its top line, already 1px, takes the dark shade.  
- The controls keep the card's colour (`--paper-raised`): `.wizard-option-group`, `.m3-field-box`, and the notes and keywords boxes of the side-label fields.  
- Shared sheet, so `/manage` and `/admin` change alike; no script change.  
- Tests to write, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: `contracts/ui.md` C13.  

2026-12-12 03:04  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: one new block, `The open row as one block`.  
- Tests written: `tests/client-setup-checklist.test.ts`, new `the open row as one block` (two tests).  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Looked at on a static page in headless Edge at phone width, with the How step and the Title step open: it matches the mockup.  
- Not looked at in the running site, in the dark scheme, or on the other steps (Who, What, View, When, Invite); a control there that is not one of the three kinds above sits on the tint.  
- The 4px of the bars was read from the mockup.  
- Artifacts: `contracts/ui.md` C13.  

2026-12-12 03:04  

## TWEAK25 Voters May Add Choices Before The Order Setting  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-15.png)

### RECOMMENDATION

Read from the image: on the Choices step, under More options, the note `Change the order of these two settings` points at `What order are the Choices displayed on the Poll Card?` and `Voters may add choices`.  

- `src/public/adminCard.js`, `src/public/manageCard.js`: `buildStep3()` gives `moreOptions` the add-choices setting first, then the order setting.  
- A public poll has no `Voters may add choices`, so it shows the order setting alone, as before.  
- The Choices row already names `Voters may add choices` before `Shown in the order entered`.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-admin-choices-field.test.ts`.  
- Artifacts: `contracts/ui.md` C34, `README.md`.  

2026-12-12 03:05  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/adminCard.js`, `src/public/manageCard.js`: the one line in `buildStep3()`.  
- Tests changed: `tests/client-admin-choices-field.test.ts`, one test's name and its expected order.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Not looked at in a browser.  
- Artifacts: `contracts/ui.md` C34, `README.md`.  

2026-12-12 03:05  

## TWEAK26 Setup Card In Dark On Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For this CreatePoll/Setup Poll feature, we are going to use the same color scheme for DARK as LIGHT uses.  

It appears that this is currently being done for non-phone devices.  
Shown in this screenshot for non-phone devices:  
![alt text](image-17.png)

Here is what it looks like for phone devices:  
![alt text](image-18.png)  
Quite un-readable.

Please make a recommendation of whether this reqires a new set of tokens specifally for the 
CreatePoll/Setup Poll feature,  
or whether the feature in all modes can be configured to use the light mode settings? 

### RECOMMENDATION

No new set of tokens is needed: the card can be told to use the Light values in Dark, and on a desktop it already is.  

- Cause: on a desktop the card stands inside its open result row, and `admin-search-m3.css` / `manage-search-m3.css` give that row the Light values in Dark (`:root[data-theme="dark"] :is(.admin-result:nth-child(even), .admin-result.admin-result--open)`: `color-scheme:light` and nine colour tokens).  
  On a phone the card is moved into the dialog (`.card-dialog`, `cardDialog.js`), outside any row, so it gets the Dark values: white text, the `#707070` card and the near-black tint, over parts that are light anyway.  
- `src/public/setup-checklist-m3.css`: the same declarations on `:root[data-theme="dark"] :is(.card-dialog, .poll-admin-card)`, so the card is Light wherever it stands.  
- The rows' own rule stays, for the row around the card; that makes three copies of the ten declarations, and a test holds them equal.  
- Tests to write, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: `contracts/ui.md` C13.  

2026-12-12 03:34  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: one new block, `The card in Dark`.  
- Tests written: `tests/client-setup-checklist.test.ts`, new `the card in Dark` (one test).  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Looked at on a static page in headless Edge, Dark, phone width, with the How step open inside a `.card-dialog`: the card reads as in Light.  
- Not looked at in the running site.  
- Not covered: the Dark tokens outside those ten (for example `--md-sys-color-outline` and `--crowdpoll-color-control-on-card`) keep their Dark values in the card, on a desktop as before; and a help dialog opened from the card stands outside it, so it stays Dark.  
- Artifacts: `contracts/ui.md` C13.  

2026-12-12 03:34  

## TWEAK27 Paler Step Background, In Dark Too  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

To experiment, we manually added the new CSS variable `--crowdpoll-color-light-control-alt-bg`  
to the relevant blocks in `src/public/setup-checklist-m3.css`.  
We want the body to be slightly distinct from the header.  

After TWEAK26, it looks like something would need to be done to make this work on DARK mode as well.

![alt text](image-19.png)

### RECOMMENDATION

Read from the image: in Dark on a phone the open step's background is near black, with dark text on it.  
Cause: the step takes `--crowdpoll-color-light-control-alt-bg`, whose Dark value is `#1C211D`, and the rule of TWEAK26 that gives the card the Light values in Dark does not name the new variable.  

- `src/public/setup-checklist-m3.css`: the card's Dark rule also sets `--crowdpoll-color-light-control-alt-bg:var(--crowdpoll-green-5-percent)`, its Light value.  
- `src/public/admin-search-m3.css`, `src/public/manage-search-m3.css`: the rows' rule gets the same line, so the three copies stay equal.  
- `src/public/setup-checklist-m3.css`: the step's rule keeps one `background`, the new variable (the experiment left the old line above it); its comment follows.  
- `src/public/m3-tokens.css`: a comment on the new variable in the Light block; no value changed.  
- Tests to write, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: `contracts/ui.md` C13.  

2026-12-12 03:57  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- The four sheets above, as listed.  
- Tests changed: `tests/client-setup-checklist.test.ts`, the step's background test and the Dark test each expect the new variable.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Not looked at in a browser.  
- Left as found: `m3-tokens.css` now gives Light `--crowdpoll-color-light-control` the 20% green, while the Dark rules for the card and its row still say the 10% green, so the open row's head is darker in Light than in Dark; and `tests/color-contrast.test.ts` still expects the 10% green in Light.  
- Not done: `devScripts/COLOR-CONTRAST.md` does not list the new variable.  
- Artifacts: `contracts/ui.md` C13.  

2026-12-12 03:57  


## TWEAK28 Console Snippet For A Lighter Colour  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

In the past we had a js snipped that we could paste into the Dev console to calculate a 
color that is a certain % lighter than a given base color.  
Can you find that snippet anywhere in the repo?

### RECOMMENDATION

The snippet itself is not in the repository.  
Searched: the working tree outside `node_modules`, `.git`, `dist` and `polldata` (the `.md`, `.js`, `.ts`, `.mjs`, `.html`, `.txt` and `.ps1` files, `fileRemote/`, `devScripts/`, `prototypes/`, `specs/` and `requirements/` included), for the words lighten, lighter and toward white, for hex arithmetic, and for functions named tint, mix, lighten, shade or blend.  
The git history was searched for the word lighten only, and no commit holds such a snippet under that word.  

The nearest things found:  

- `prototypes/POLL-CARD-MATERIAL3/pollCard.js`, `mixWithWhite(hex, amount)`: the same arithmetic, but it needs that file's `hexToRgb`, so it cannot be pasted alone.  
- `src/public/pollCard.js`, `mixWith(hex, base, amount)`: the same toward any base colour.  
- `devScripts/COLOR-CONTRAST.md`, "CrowdPoll green shades": the table of the shades, with no code.  

A snippet that can be pasted in the console, written now; it gives all eleven shades of that table from `#2C6A46` (checked with Node):  

```js
const lighter = (hex, percent) => '#' + hex.replace('#', '').match(/../g)
  .map((c) => Math.round(255 - (255 - parseInt(c, 16)) * percent / 100).toString(16).padStart(2, '0'))
  .join('').toUpperCase();
lighter('#2C6A46', 10);   // "#EAF0ED": 10% of the colour, 90% white
```

The percent is how much of the base colour is kept, as in the names `--crowdpoll-green-10-percent` … `-100-percent`; for "N% lighter", pass `100 - N`.  

2026-12-12 03:41  

### ACCEPTED RECOMMENDATION

Answered; nothing in the product changed.  

- No file edited besides this one; no test written, since there is no code change.  
- Artifacts: none.  

2026-12-12 03:41  

## TWEAK29 Lighter Colour Snippet In COLOR-CONTRAST.md  
[X] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A followup to TWEAK28  
please put that snippet in COLOR-CONTRAST.md  
as a resource for future use.

### RECOMMENDATION

- `devScripts/COLOR-CONTRAST.md`, section "CrowdPoll green shades": the `lighter(hex, percent)` snippet of TWEAK28 under the table of shades, with two lines saying what `percent` means.  
- No code and no test changes.  

2026-12-12 03:43  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `devScripts/COLOR-CONTRAST.md`: the snippet and its two lines, between the shades table and the paragraph on CrowdPoll tan.  
- No test written or run: a document change only. `tests/color-contrast.test.ts` reads this file's tables, which are unchanged.  
- Artifacts: none.  

2026-12-12 03:43  

## TWEAK30 Colors On The Choices Step, No View Step  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The "Select Colors for Poll Choices" in the View Step  
can be moved to the Choices Step,  
in the More Options section as the first setting before "What order are the choices..." setting.  

Then the View Step is no longer needed because the Line Graph setting is not neede because it was configured to be always on in TWEAK23.  

### RECOMMENDATION

The wizard becomes five steps: Who, Title, Choices, How, When.  

- `src/public/adminCard.js`: `Select colors for the poll choices` and its pickers go first under More options on the Choices step, before `Voters may add choices` and the order setting; More options stands open when colors are set by hand.  
- `src/public/manageCard.js`: its View step held only `Show the line graph`, so on `/manage` nothing moves; the step goes.  
- Both cards: `WIZARD_STEPS` loses View, How becomes step 4 and When step 5; the `Show the line graph` setting is removed and the cards stop sending `lineGraphEnabled`; the colors line (`N colors set by hand` with its swatches) moves to the Choices row, and `Colors chosen automatically` and `The line graph is shown` are no longer written.  
- `src/public/setupChecklist.js` and `src/polls/service.ts`: the step count is 5, so Go Live needs steps 1–5.  
- `src/db/migrations/028-setup-steps-five.ts`: in `polls.setup_steps_seen` a stored 4 is dropped and 5 and 6 become 4 and 5, so a poll being set up keeps its progress.  
- Tests to change, not run (`Run Tests` is not ticked).  
- Artifacts: `contracts/ui.md`, `contracts/api.md`, `data-model.md`, `quickstart.md`, `README.md`, `ARCHITECTURE.md`, `CLAUDE.md`, `postman/openapi.json`.  

2026-12-12 04:07  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: the two cards, `setupChecklist.js`, `service.ts`, `store.ts` (a comment), migration `028-setup-steps-five` registered in `index.ts`; `buildStep5`/`buildStep6` are now `buildHowStep`/`buildWhenStep`.  
- Both cards parse (`node --check`) and `npx tsc --noEmit` passes.  
- Tests changed: `tests/polls-setup-progress.test.ts`, `tests/client-setup-checklist.test.ts`, `tests/client-setup-read-view.test.ts`, `tests/client-setup-wording.test.ts`, `tests/client-admin-info.test.ts`, `tests/client-admin-field-click.test.ts`, `tests/client-admin-choices-field.test.ts`, parts of `tests/client-admin-wizard.test.ts`, and the all-steps list `[1, 2, 3, 4, 5, 6]` in fifteen test files.  
- Tests postponed (`Run Tests` not ticked); none was run; the changed files parse.  
- Tests known to be out of date and not rewritten, because their flows cannot be reworked reliably without running them: in `tests/client-admin-wizard.test.ts` the color tests that open row 4 or expect `How are the results shown?` (around `openColors`, `the View row's line for colors`, `colors follow their labels`), the whole `the line graph switch on the View step` block, and the bordered-box test that names Step 4; other suites that count presses of the step button or open the line graph switch (`tests/line-graph-ui.test.ts`, `tests/client-card-dialog.test.ts`, `tests/client-setup-invitees.test.ts`, `tests/client-home.test.ts`) were not checked line by line.  
- No test was written for migration 028.  
- Not looked at in a browser.  
- No way is left in the wizard to switch one poll's line graph off; the routes still accept `lineGraphEnabled` from an Administrator.  
- While the Choices list is open for editing, the color pickers under it show the choices as they were when the step was drawn; they follow once the list is closed with Done.  
- A browser that still runs the old script after the deploy sends step numbers up to 6; the server drops the 6, and that poll's When step reads as not passed until the page is reloaded.  
- The wizard's state still carries `lineGraph`, unused.  

2026-12-12 04:07  


## TWEAK31 Who Step Panels Keep The Card Colour  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Followup to TWEAK24

The background color would not be applied to the individual settings controls.  

This is shown in the rough mockup below:  
![alt text](image-14.png)

i.e. inside the "How many choices" panel the color remains unchanged, not reflecting the background color set for the overall section.

### RECOMMENDATION

Read as: a boxed panel inside an open step is still taking the step's background somewhere, where TWEAK24 meant it to keep the card's own colour.  
Found: the rule of TWEAK24 names `.wizard-option-group`, the box of the How, When and Choices steps, so the `How many choices` panel is already on `--paper-raised`.  
The three boxes of the Who step are `.wizard-who-section`, which the rule does not name, so they show the step's tint, as in the screenshots of TWEAK26 and TWEAK27.  

- `src/public/setup-checklist-m3.css`: `.wizard-who-section` joins the rule, so the Who step's boxes keep the card's colour too.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: none.  

2026-12-12 04:08  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: the one selector.  
- Tests changed: `tests/client-setup-checklist.test.ts`, `leaves the step's controls on the card's own colour`.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Not looked at in a browser.  
- The reading above is this skill's: if the panel that looks wrong is on another step, name the step.  
- With the step now on the 5% green of TWEAK27, a white panel differs from it only slightly (`#FFFFFF` on `#F4F8F6`).  
- Artifacts: none needed.  

2026-12-12 04:08  

## TWEAK32 Read View Title And Subtitle Indented  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Title and subtitle need to be indented:   
![alt text](image-20.png)

### RECOMMENDATION

Found: the read view runs 18px past the card's padding at each side so that its rows reach the card's edges, and its heading was given a margin of its own only at 640px and narrower.  
On a wider window the title and subtitle therefore stand at the card's edge, as in `image-20.png`.  

- `src/public/setup-checklist-m3.css`: the heading of the read view gets `padding-inline:18px` at every width, which puts the title under `Poll setup incomplete`; the phone's `16px` stays.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: none.  

2026-12-14 11:47  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: the one rule, shared by `/admin` and `/manage`.  
- Tests changed: `tests/client-setup-checklist.test.ts`, the read view's heading test.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Not looked at in a browser.  
- The wizard's heading is not changed: it stands inside the card's padding already.  
- Artifacts: none needed.  

2026-12-14 11:47  

## TWEAK33 Status Icon Before Each Step's Name  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

We have found that it newedsa to be made more clear to the user which Steps are okay and which need to be completed.  

We are going to render an icon to the left of the Step name  
as shown in this very rough mockup:  
![alt text](image-26.png)  

To make it fit we moved the step-row-name and the step-row-line to the right.  
We reduced the space between the step-row-name and the step-row-line to make room for the icon.  
We moved the setup-tag over to the right, only about 4px margin/padding is needed to the right of them.  

Here are the rough mockups of the icons we are going to use.  
Please generate SVGs for them.  

DONE  
![alt text](image-21.png)  

PROBLEM  
![alt text](image-22.png)  

NEEDS INPUT  
DEFAULT  
![alt text](image-23.png)  

### RECOMMENDATION

- `src/public/setupChecklist.js`: a row that has a status starts with an icon, drawn as an SVG by the shared script, so `/admin` and `/manage` get it alike and the pages need no new symbols.  
- The three drawings follow the mockups: a ringed tick with a long tail for Done, a box for Needs input and Default, the same box crossed by two strokes for a Problem.  
- Done is the brand green (`--crowdpoll-green-100-percent`); the others the error red (`--md-sys-color-error`).  
- The icon is decoration for a screen reader: the tag already says the status in words.  
- `src/public/setup-checklist-m3.css`: with an icon the row is four columns, icon `24px`, name `56px` (`72px` before), value, tag; `8px` between columns; the value's indent is `8px` (`30px` before), none on a phone; the row ends `4px` after the tag and starts `8px` before the icon.  
- A list without statuses (a poll that has gone live) has no icons and keeps its layout.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: `contracts/ui.md`, `README.md`.  

2026-12-14 13:08  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/setupChecklist.js` (`statusIcon`, `STATUS_ICONS`), `src/public/setup-checklist-m3.css`; the script parses (`node --check`).  
- The three drawings were rendered once in a browser, large and at `24px`, and compared with the mockups; the rows themselves were not looked at in a browser or on a phone.  
- Tests changed: `tests/client-setup-checklist.test.ts`: three new tests under `a row's status icon`, one row test extended, the count of line rules updated.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Default has the same red box as Needs input, as the mockup shows, although a Default step needs nothing from the creator; say so if it should look different.  
- The cross's thin outline takes the card's surface colour, so on the open row's tinted head it shows as a light edge.  
- No row was added to `devScripts/COLOR-CONTRAST.md` for the two icon colours on the row's backgrounds; they were not measured.  
- Artifacts: `contracts/ui.md` (C49), `README.md`.  

2026-12-14 13:08  


## TWEAK34 Phone: Row Value Beside Its Name  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

On phone devices  
we need to minimize the vertical space used,  
so that the creator can see as much of the Poll Setup as possible.  

First thing is to put the setup-row-line  
and the same row as the setup-row-title.  
This screenshot shows how it is currently on the next line:    
![alt text](image-24.png)  

But on non-phone devices it is on the same line:  
![alt text](image-25.png)

### RECOMMENDATION

Found: at 640px and narrower a row's head becomes two columns, its name and its tag on the first line and its value across the whole row under them.  

- `src/public/setup-checklist-m3.css`: on a phone the head keeps the three columns of a wider window, name, value, tag, so the value starts on the name's line.  
- To leave the value room, the name's column is `56px` there (`72px` elsewhere), the gap between columns `8px` (`12px`), and the value loses its `30px` indent.  
- A row with one short line is then one line tall where it was two.  
- A problem's message stays under the value, as on a wider window.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: none.  

2026-12-14 12:34  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: the phone block of the settings rows, shared by `/admin` and `/manage`, the read view and the wizard.  
- Tests changed: `tests/client-setup-checklist.test.ts`, `indents every line 30px, except on a phone` and a new test for the phone's columns.  
- Tests postponed (`Run Tests` not ticked); none was run; the test files parse.  
- Not looked at in a browser or on a phone.  
- The value's column is narrower than the whole row was, so a long value wraps sooner: on a 375px phone beside a `Needs input` tag it has about 150px, and the When row's two-line value may run to three or four lines.  
- If that costs more height than it saves, the tag could go under the name instead; say so.  
- Also corrected, left over from TWEAK30: six-row expectations in `tests/client-setup-checklist.test.ts`, `tests/client-setup-invitees.test.ts` and `tests/client-home.test.ts`.  
- Artifacts: none needed.  

2026-12-14 12:34  

## TWEAK35 Research: Less Height For The Poll Setup  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Research request:  
Find other ways that the vertical space used for the Poll Setup can be minimized.  
This should apply to both phone and non-phone devices.  

### RECOMMENDATION

Research only: nothing is changed yet.  
The heights below are worked out from the style sheets and the screenshots of TWEAK32 and TWEAK34, not measured in a browser.  
Where the height goes today: a closed row is `48px` for one line of value and about `68px` for two; the title and subtitle above the rows take about `60px`; `Continue set-up` has a line of its own, about `40px`; the status line (`Saved: you can finish later.`) about `45px`; the wizard's footer is two lines of buttons, about `70px`; an open step starts with its question as a heading, about `36px`.  

- **Option A** _(recommended)_: no title and subtitle above the rows.  
  The Title row says both already, two lines lower.  
  Saves about `60px` on every card, read view and wizard, phone and wider.  
  The heading stays in the page for screen readers, since it names the phone dialog.  
  Cons: a poll's title is no longer the largest text on its card.  
- **Option B** _(recommended)_: closed rows show one line while a step is open.  
  A closed row keeps its first line, cut with an ellipsis; the read view still shows every line.  
  Saves about `20px` for each row of two lines or more, typically `40px` to `80px` (Title with a subtitle, Choices with colors, How, When).  
  Cons: while working on one step, the full value of another is one tap away instead of in view.  
- **Option C** _(recommended)_: tighter rows.  
  A row's padding goes from `12px` to `8px` above and below; a one-line row is `40px` on a wider window and stays `48px` on a phone, where it is a touch target.  
  Saves `8px` a row: `40px` on a wider window, and `8px` for each row of two lines or more on a phone.  
  Cons: the list reads denser.  
- **Option D**: the wizard's footer on one line.  
  `Previous` at the left, then `Cancel`, `Finish later` and the step button at the right, wrapping to two lines only where they do not fit.  
  Saves about `34px` on a wider window; on a phone the buttons mostly still need two lines.  
  Cons: four buttons side by side; the primary one stands out less.  
- **Option E**: `Continue set-up` / `Go Live` on the line of the card's state.  
  Saves about `40px` on the read view of a wider window; a phone has no room for it beside the icons.  
  Cons: the header gets crowded at the card's `420px`; with a long state text it wraps and saves nothing.  
- **Option F**: no question heading in an open step where the first control asks it anyway.  
  How and When open with `How many choices can each voter select?` and `When does voting start?` straight under the step's heading; Who, Title and Choices would keep theirs.  
  Saves about `36px` on two steps.  
  Cons: the steps no longer all start alike.  
- **Option G**: the status line shown for a few seconds, then gone.  
  Saves about `45px` whenever a status is showing.  
  Cons: a message such as `Your poll is no longer being edited in this tab.` should stay, so only the `Saved` ones could go; a reader who looks away misses it.  

A, B and C together take about `140px` to `180px` off a wizard with a step open, on a phone about `110px` to `150px`, and change no wording.  
Answer with the letters to apply, for example `A B C`.  

2026-12-14 12:36  


### ACCEPTED RECOMMENDATION

The developer chose options A, B, C, F and G; D and E are not applied.  

- A: the card's title and subtitle above the rows are no longer drawn, on the read view and in the wizard; they stay in the page for screen readers and still name the phone dialog. The margins TWEAK32 gave that heading are removed with it.  
- B: while a row is open, each closed row shows the first line of its value, on one line, cut with an ellipsis; a Problem's message stays.  
- C: a row has `8px` above and below and is `40px` at least; on a phone it stays `48px` at least, its one line centred.  
- F: the How and When steps no longer show `How do people vote?` and `When can people vote?`; the headings stay for screen readers.  
- G: a status that starts with `Saved` leaves the card after 5 seconds; every other status stays until replaced.  
- Code: `src/public/setup-checklist-m3.css`, `src/public/setupChecklist.js` (`statusPasses`, `STATUS_PASSING_MS`), `src/public/adminCard.js` and `src/public/manageCard.js` alike. All three scripts parse (`node --check`).  
- Tests changed: `tests/client-setup-checklist.test.ts`: the read view's heading test is replaced by four under `the height of the set-up`, and the phone row's rule is updated.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Not looked at in a browser or on a phone; the heights in the recommendation remain estimates.  
- On a phone a closed row's value that is a row of color swatches or another element, not text, is cut by its box, without an ellipsis.  
- The style rules for the heading's title and subtitle fonts are left in the sheet, unused, because two tests name them.  
- Artifacts: `contracts/ui.md` (C48), `README.md` (also three mentions of the View step left from TWEAK30).  

2026-12-14 12:52  

## TWEAK36 Status Icons: Pen Stroke Ends, White Edge, 32px  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Refer top this mockup image:  
![alt text](image-28.png) 

A: In the icon on the top (checkmark),  
the pointed end of the pen strokes is what we want, as circled in green.    
In the bottom image, please make the ends that are circled in green match the pointed style of the top icon.  

B: In the icon on the top (checkmark),  
the rounded end of the pen strokes is what we want, as circled in black.    
In the bottom image, please make the ends that are circled in black match the rounded style of the top icon.  

C: where the pen strokes overlap the border (either a circle or a square)  
render a white boundary as pointed to by C.  

Increase the size of these icons to 32X32 px. Currently they are 24X24.

### RECOMMENDATION

- `src/public/setupChecklist.js`: the two strokes of the Problem cross are redrawn like the tick: each starts in a point at the top (A) and ends round at the bottom (B).  
- C: the tick gets the edge the cross already had, and the edge is twice as wide (`1.2` on the icon's 24 grid, about `1.6px` at the new size), in the card's surface colour, so every stroke stands off the ring or box it crosses.  
- `src/public/setup-checklist-m3.css`: the icon is `32px` by `32px` and its column `32px`; it reaches `6px` into the row's padding above and below, so a row is no taller than before.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: `contracts/ui.md`.  

2026-12-14 13:45  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/setupChecklist.js`, `src/public/setup-checklist-m3.css`; the script parses (`node --check`).  
- The icons were rendered in a browser, large and at `32px`, on white and on the open row's tint, and compared with `image-28.png`; the rows themselves were not looked at in a browser or on a phone.  
- Tests changed: `tests/client-setup-checklist.test.ts`: the icon's size and column, and a new test for the strokes' edge.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- The edge runs round the whole stroke, not only where it crosses: on the white card that is the same, on the open row's tinted head the stroke has a thin white outline all round.  
- The value's column is `8px` narrower than with the `24px` icon.  
- Artifacts: `contracts/ui.md` (C49).  

2026-12-14 13:45  

## TWEAK37 Status Icons: Wider White Edge, Cross Lower  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Almost there.  

Make the white at the pen stroke boundaries about double what it is now.  

Lower the X pen strokes of the X down a bit.    
Similar to this rough mockup:  
![alt text](image-30.png)  

Here is how the X is now:  
![alt text](image-31.png)

### RECOMMENDATION

- `src/public/setup-checklist-m3.css`: the edge of a pen stroke is twice as wide, `2.4` on the icon's 24 grid (`1.2` before), about `1.6px` of white at each side of a stroke at `32px`; the tick's edge widens with the cross's.  
- `src/public/setupChecklist.js`: the two strokes of the cross are moved down `1.5` on the 24 grid, `2px` at `32px`: their points start just above the box's top and their round ends rest inside its bottom corners.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: none.  

2026-12-14 14:08  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/setupChecklist.js`, `src/public/setup-checklist-m3.css`; the script parses (`node --check`).  
- A first try moved the cross down `2.5`; rendered, its points no longer rose above the box, so `1.5` was used.  
- The icons were rendered in a browser, large and at `32px`, on white and on the open row's tint; the rows themselves were not looked at in a browser or on a phone.  
- Tests changed: `tests/client-setup-checklist.test.ts`, the width of the strokes' edge.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Artifacts: none needed.  

2026-12-14 14:08  

## TWEAK38 Problem Row Shows Only What To Fix, In Red  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

To reduce the vertical space a bit,  
when a Step has a "Problem", just render the setup-row-problem on the same row as the icon and setup-tag,  
and don't render the setup-row-line text, since it is redundant.  
Even if there is some setup-row-line text from another setting,  
we only need to display the problem that needs to be fixed.   

Here is how it looks now:  
![alt text](image-32.png)  

Here is how we would like it:  
![alt text](image-33.png) 

And render the setup-row-problem in RED.  

### RECOMMENDATION

- `src/public/setup-checklist-m3.css`: on a row with a Problem the value lines are not displayed, and the problem's message takes their place, on the line of the icon, the name and the tag.  
- The message is in the error red (`--md-sys-color-error`, `#EC0606`), the icon's colour.  
- Done in the style sheet only: the row's markup is unchanged, so the value is still there for the scripts and tests that read it, and a screen reader hears the problem and not the value.  
- A Problem row is then one line tall where it was two or more.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: `contracts/ui.md`, `README.md`.  

2026-12-14 14:15  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: three rules, shared by `/admin` and `/manage`, the read view and the wizard.  
- Tests changed: `tests/client-setup-checklist.test.ts`: the problem's column, and a new test for the hidden value and the colour.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Not looked at in a browser or on a phone.  
- Contrast, worked out and not measured: `#EC0606` on the card's white is about 4.6 to 1, just over the 4.5 that small text needs; on the open row's tinted head it is under 4.5 (about 3.6 on the 20% green).  
- The Problem tag's own dark red (`--setup-tag-on-problem`, `#7A1212`) would pass everywhere; say so if the message should use it.  
- No row was added to `devScripts/COLOR-CONTRAST.md` for this pair.  
- Artifacts: `contracts/ui.md` (C50), `README.md`.  

2026-12-14 14:15  

## TWEAK39 Half The Space Between Icon And Name  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Reduce the margin/padding between the icon and the text to 50% of what it is now. 

![alt text](image-34.png)

### RECOMMENDATION

Found: the space marked in `image-34.png` is two things, the `8px` between the columns (`6px` on a phone) and about `5px` of the icon's own width that lies right of its box; together about `13px` (`11px`).  

- `src/public/setup-checklist-m3.css`: the icon reaches `6px` into the gap after it (`5px` on a phone), so the name starts about `6px` from the box, half of what it was.  
- The gap between the other columns, name, value and tag, is not changed.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: none.  

2026-12-14 14:17  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: `margin-inline-end` on the icon, `-6px` and `-5px` on a phone.  
- Tests changed: `tests/client-setup-checklist.test.ts`, the icon's column test.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Not looked at in a browser or on a phone.  
- The Done tick's tail reaches the full width of the icon, further right than the boxes: its tip now ends about `2px` before the name, at the top of the line.  
- Artifacts: none needed.  

2026-12-14 14:17  

## TWEAK40 Problem Message The Size Of A Value Line  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Make the font-size of the setup-row-problem the same as the setup-row-line.

### RECOMMENDATION

Found: a value line takes the row's own size, `body-medium`; the problem's message set a smaller one of its own, `body-small`.  

- `src/public/setup-checklist-m3.css`: the message no longer sets a size, line height or letter spacing, so it has the row's, like a value line; it keeps its heavier weight.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: none.  

2026-12-14 14:18  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: the one rule.  
- Tests changed: `tests/client-setup-checklist.test.ts`, the Problem row's test.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Not looked at in a browser.  
- The message stays heavier than a value line; say so if it should be the same weight too.  
- Artifacts: none needed.  

2026-12-14 14:18  

## TWEAK41 Question: What The Publish Step Row Can Hold  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Question only:  
On the row where the card-publish-step is,  
enumerate what can be rendered there.

### RECOMMENDATION

An answer only; nothing is changed.  
Read from `buildPublishStep` and `buildReadOnlyHeader`, the same in `src/public/adminCard.js` and `src/public/manageCard.js`.  

The row `div.card-publish-step` is drawn only on the read view of a poll that has never gone live (`Poll setup incomplete`).  
A poll in any other state has no such row.  
It is a line of its own in the card's header, the full width, under the line with the state and the icons.  
It holds exactly one button, one of these two:  

1. `Continue set-up` (`button.card-continue-setup`): when at least one of the five rows is not Done, that is Needs input, Default or Problem. It opens the wizard at the first such row.  
2. `Go Live` (`button.card-publish-btn`): when all five rows are Done. It starts the edit and publishes the poll; while that runs the button is `aria-disabled`.  

Nothing else is ever drawn in it: no text beside the button (the lead text `card-publish-step-lead` no longer exists), no second button, no message.  
The row's style still allows several items that wrap, left from when it had a lead text.  
Not in this row, though in the same header: the state and its detail, `Re-attempt screening`, and the icons (duplicate, copy link, delete, the menu, close).  
The status line (`Saved: you can finish later.`) is a separate line above the header.  

2026-12-14 14:20  

### ACCEPTED RECOMMENDATION

Answered; no code, test or artifact changed.  

2026-12-14 14:20  

## TWEAK42 Question: What The Card's State Text Can Say  
[x ] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Question only:
Enumerate what can be rendered for card-state-value.  
If there is anthing else that can be rendered in that location, please enumerate that as well. 

### RECOMMENDATION

An answer only; nothing is changed.  
Read from `STATE_WORDS`, `stateDetailText` and `buildReadOnlyHeader`, the same in `src/public/adminCard.js` and `src/public/manageCard.js`.  

`span.card-state-value` is drawn on the read view of every poll, first in the card's header; the wizard has no such text.  
It says the poll's stored state in words, one of eight:  

1. `Poll setup incomplete` (stored `INITIALIZED`): never gone live.  
2. `Setting up` (`EDITING`): being edited in an edit session, in this tab or another.  
3. `Being approved` (`AWAITING APPROVAL`).  
4. `Rejected` (`REJECTED`).  
5. `Waiting for voting to start` (`WAITING TO OPEN`).  
6. `Voting has started` (`OPEN`).  
7. `Voting has ended` (`CLOSED`).  
8. `Hidden` (`ARCHIVED`).  

A state that is none of these would be shown as stored, in capitals; the server has no other today.  
The text is written when the card is drawn and changes only when the card is drawn again.  

In the same place, the block `div.card-state`, two more things can follow it:  

- `span.card-state-detail`, hidden when it has nothing to say, else one of:  
  - while `Being approved`: `queued`, or the time since it was sent for approval, as `45s` or `2m 5s`;  
  - while `Rejected`: the reason given, or `no reason given`;  
  - in any other state, `changes pending review` when saved changes are being reviewed;  
  - else `changes rejected: ` and the reason, when the last saved changes were rejected.  
- The button `Re-attempt screening` (`button.admin-rescreen-btn`), when the server says the poll's screening can be tried again.  

Beside that block on the same line are the icons (duplicate, copy link, delete, the menu, close); the line under it, for a poll never gone live, is the one of TWEAK41.  

2026-12-14 14:21  

### ACCEPTED RECOMMENDATION

Answered; no code, test or artifact changed.  

2026-12-14 14:21  


## TWEAK43 How Step Wording: A Voter, Voters Select  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
Where the setup-row-line reads:   
"Each voter selects from 1 to 2 choices"  
to:  
"Voters select from 1 to 2 choices" 

Whereever the UI reads:  
"How many choices can each voter select?"  
change it to: 
"How many choices may a voter select?"

Change:  
"How many choices may each voter select?"  
to:  
"How many choices may a voter select?"

Change:  
"One choice: each voter may select exactly one of the choices."  
to:  
"One choice: a voter may select exactly one choice."  

Change:  
"One or more choices: each voter may select one or more of the choices."  
to:  
"One or more choices: a voter may select one or more choices."

Change:  
"Yes: each voter may change their vote as often as they like until voting ends. Only their latest vote counts."  
to:  
"Yes: a voter may change their vote as often as they like until voting ends. The latest vote counts."  

Change:  
"No: a voter's first vote is final. A voter's first vote counts, and cannot be changed."  
to:  
"No: the first vote is final and cannot be changed."  

### RECOMMENDATION

All seven wordings are in `src/public/adminCard.js` and `src/public/manageCard.js`, alike; nowhere else in the site.  

- The How row's first line: `Each voter selects …` becomes `Voters select …` for every form of it: `Voters select one choice`, `Voters select exactly 2 choices`, `Voters select from 1 to 2 choices`.  
- The question on the How step and its group's name for a screen reader: `How many choices may a voter select?`.  
- The help dialog's heading and its four texts, as written in the tweak.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-admin-info.test.ts`, `tests/client-admin-wizard.test.ts`, `tests/client-setup-checklist.test.ts`.  
- Artifacts: none; no document quotes these words.  

2026-12-14 14:34  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: the two cards; both parse (`node --check`).  
- Tests changed: the wordings in the three test files.  
- Tests postponed (`Run Tests` not ticked); none was run; the test files parse.  
- Not looked at in a browser.  
- Left as they are, not being in the tweak: the row's second line (`Voters can change their vote`, `A vote is final`), the option `No, their first vote is final` and its line `Once a vote is cast, it cannot be changed.`.  
- Also corrected, left over from TWEAK30: two tables in `tests/client-admin-info.test.ts` and `tests/client-admin-wizard.test.ts` that still numbered How and When as steps 5 and 6.  
- Artifacts: none needed.  

2026-12-14 14:34  


## TWEAK44 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
A followup to TWEAK41.  


## TWEAK45 Delete Poll Button Beside Hide Poll  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

We are adding a "Deletepoll" button to the right of the "Hide poll" button.  
![alt text](image-35.png)  

And remove the "Delete poll" icon (trash can).  
Remove the "Delete poll" kebab menu item. 

### RECOMMENDATION

- `src/public/adminCard.js` and `src/public/manageCard.js`, alike: a fourth button, `Delete poll`, after `Hide poll` (or `Un-hide/Show poll`) in the read view's row of state buttons, in their style.  
- It is always enabled, as the icon was: on a poll that cannot be deleted yet it opens the same dialog with the reason.  
- Its name for a screen reader stays `Delete This Poll: <title>`; its tooltip is `Delete your poll`.  
- The trash icon in the card's header and the menu's `Delete This Poll` item are removed; the `icon-trash` symbol goes from `admin.html` and `manage.html`, nothing else using it.  
- Tests to change, not run (`Run Tests` is not ticked).  
- Artifacts: `contracts/ui.md`, `README.md`.  

2026-12-14 14:38  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: the two cards (`deleteButton`), `src/public/admin.html`, `src/public/manage.html`; both cards parse (`node --check`).  
- Tests changed: `tests/client-admin-creator.test.ts`, `tests/client-admin-wizard.test.ts`, `tests/client-card-dialog.test.ts`, `tests/poll-card-assets.test.ts`, `tests/polls-editing-eligibility.test.ts`.  
- Tests postponed (`Run Tests` not ticked); none was run; the test files parse.  
- Not looked at in a browser or on a phone.  
- The button has the look of the three beside it, and unlike them is never greyed; nothing marks it as the one that destroys.  
- Four buttons may wrap to a second line on a narrow card.  
- The button is on the read view only, as the icon was; the wizard has no delete.  
- Artifacts: `contracts/ui.md` (C51), `README.md`.  

2026-12-14 14:38  

## TWEAK46 Four State Buttons On One Line  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

We want to ensure that the four buttons appear on the same line:  
![alt text](image-36.png)  

So, reduce the margin/padding on the left and right of the row.  
Then space the buttons evenly across the row. This means the spacing between buttons will likly be reduced.  

![alt text](image-37.png)

### RECOMMENDATION

Found: the row had `12px` of its panel at each side (`16px` on a phone), `8px` between buttons (`16px`), and wrapped when the four did not fit.  

- `src/public/setup-checklist-m3.css`, shared by `/admin` and `/manage`: the row does not wrap; it reaches `6px` further to each side, leaving `6px` to the panel's edge; the buttons are spread evenly, first at the left edge, last at the right, with `4px` between them at least.  
- So that four fit, each button has `12px` at its sides (`16px` before); on a phone `8px` (`20px`).  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: none.  

2026-12-14 14:48  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: one block.  
- Tests changed: `tests/client-setup-checklist.test.ts`, a new test.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Not looked at in a browser or on a phone; that four buttons fit a phone's width was worked out, not seen.  
- A hidden poll's third button reads `Un-hide/Show poll`, which is longer; on a narrow phone that row may be wider than its panel.  
- Also corrected, left over from TWEAK45: two tests in `tests/client-admin-creator.test.ts` and `tests/client-admin-wizard.test.ts` that still listed three state buttons.  
- Artifacts: none needed.  

2026-12-14 14:48  

## TWEAK47 Go Live Mark In The Wordmark's Lettering  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

We need a "Go Live" SVG where the letters are rendered in the style of the "CreatePoll" svg.  

There will be a space between Go and Live .  
The colors used will be:  
--crowdpoll-color-alternate-control
--crowdpoll-color-on-alternate-control

It will be in a rounded rectangle with the shape of our current standard buttons.  

And document this in 
CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md

Once we have the SVG the way we want it, we will then place it on the CreatePoll interface. 

### RECOMMENDATION

- A sample only, as with the first CreatePoll mark: `golive-brand-mark-sample.svg` in this folder, with a preview `golive-brand-mark-preview.png`; nothing on a page changes.  
- The letters: `Go Live` set from the committed Oswald font at weight 700, with the wordmark's own scale, slant and tight tracking (`devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md`, section 2), and the font's own space between the words.  
- The button: a fully rounded rectangle in the proportions of a standard button, twice the capitals' height, with the standard button's room at each side.  
- The inks are the two tokens themselves, `--crowdpoll-color-alternate-control` for the button and `--crowdpoll-color-on-alternate-control` for the letters, each with its Light value as the fallback, so the file also shows by itself.  
- `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md`: a section 4 with the geometry and the script that prints the SVG, and a line in its history.  
- Tests: none; nothing in the site uses the mark yet.  

2026-12-14 14:54  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- New: `golive-brand-mark-sample.svg` (`viewBox="0 0 1492.3 500"`) and `golive-brand-mark-preview.png` in this folder.  
- `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md`: section 4, the history line, and the opening now counts four drawings.  
- The script in section 4 was run again after it was tidied and printed the same file.  
- The preview was rendered in a browser and looked at: the mark at 120px, 32px and 24px high, and on a dark ground.  
- No test was written or run.  
- Both words are in the one `on` colour; the green and red of the other marks are not used, the tweak naming two colours only.  
- At a standard button's `32px` height the capitals are `16px` high, larger than a standard button's own label; the mark is then `95.5px` wide.  
- In Dark the preview shows the Light colours, because an image file cannot read the page's tokens; inline in a page the tokens apply.  
- Artifacts: none.  

2026-12-14 14:54  




## TWEAK48 Question: Setting Up While Edited In This Tab  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

When the card-state-value is  
`Setting up` (`EDITING`)  being edited in an edit session, in this tab or another.  

When is it possible that the poll is being edited in this tab and that message shows?  

### RECOMMENDATION

An answer only; nothing is changed.  
Read from the code of the two cards (`requestEdit`, `sendHeartbeat`, `loseSession`, `releaseSession`, `onPageHide`) and `src/polls/sweeps.ts`; none of the cases below was tried in a browser.  

While this tab is the one editing, never.  
The state text is part of the read view's header, and the wizard has no such header: while the wizard is open in this tab the card shows no state text at all.  
For a poll that has gone live the wizard's status line says it instead: `Your poll is being edited in this tab. Poll state: Setting up.` on `/admin`, `Your poll is being edited.` on `/manage`.  
So the answer of TWEAK42 was too wide: `in this tab` should have read `in a tab that has since stopped editing`.  

`Setting up` can show in this tab only after this tab's own edit has ended here while the server still holds the poll as being edited:  

1. The end of the edit did not reach the server: Cancel or the page's reload or close sent its release and the request failed, for example with the network down. The read view then shows `Setting up` until the server gives the edit up by itself.  
2. The tab was reloaded, or left and reopened, during an edit, and the release sent as the page went away did not arrive. The new page does not take the old edit up again, so it shows the poll as `Setting up`.  
3. The edit was lost: a heartbeat came back saying the edit is no longer alive, for example after the computer slept. The card goes back to the read view with `Your poll is no longer being edited in this tab.`, drawn from what the card last knew of the poll; if that was the state during the edit, it reads `Setting up` until the list is next refreshed.  

In all three the server ends an edit whose heartbeat is older than twice the heartbeat interval (`ENV_POLL_EDIT_HEARTBEAT_INTERVAL`, 10 seconds unless set), and the next refresh of the list shows the state the poll had before.  

Otherwise `Setting up` means another tab, window or device is editing the poll: the same person's, or on `/admin` an Administrator's or the creator's.  

2026-12-14 14:57  

### ACCEPTED RECOMMENDATION

Answered; no code, test or artifact changed.  

2026-12-14 14:57  


## TWEAK49 Card State: Setting Up In Another Tab  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A followup to TWEAK48,  
for the poll-state context only,  
when the text is "Setting up"  
change it to "Setting up in another tab"  

### RECOMMENDATION

Read as: the state text at the top of a poll's card (`span.card-state-value`), and nothing else.  

- `src/public/adminCard.js` and `src/public/manageCard.js`, alike: a poll being edited reads `Setting up in another tab` there.  
- Unchanged: the poll's row in the list and the search dialog's `Poll State` field (`Setting up`), the wizard's own status line (`… Poll state: Setting up.`), and a disabled state button's tooltip (`… while setting up.`).  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-admin-creator.test.ts`.  
- Artifacts: `README.md`.  

2026-12-14 15:04  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: the two cards (`cardStateWords`); both parse (`node --check`).  
- Tests changed: `tests/client-admin-creator.test.ts`, a new test that reads the two scripts.  
- Tests postponed (`Run Tests` not ticked); none was run.  
- Not looked at in a browser.  
- In the three leftover cases of TWEAK48 the words are not literally true: the edit was this tab's own and has ended here, and for a few seconds the card says `in another tab`.  
- `Another tab` also covers another window, device or person.  
- The row of the same poll still says `Setting up`, so row and card differ; say so if the row should follow.  
- Artifacts: `README.md`.  

2026-12-14 15:04  




## TWEAK50 State Buttons Take The Row's Spare Room  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For the row of 4 buttons,  
I guess we can add a few pixels of left and right padding inside the button.  
There seems to be lots of room now.  
![alt text](image-38.png)

### RECOMMENDATION

Found: the spare room of the row went between the buttons; in `image-38.png` that is about `22px` in each of the three gaps.  
A fixed number of extra pixels would fit that width and not a narrower phone, where the four buttons only just fit.  

- `src/public/setup-checklist-m3.css`: the buttons grow to fill the row, each by an equal share of the spare room, with a fixed `8px` between them (`6px` on a phone).  
- At the width of `image-38.png` that gives each button about `6px` more at each side; on a narrower phone less, and never under the `8px` it has now (`12px` on a wider window).  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: none.  

2026-12-14 15:05  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: the block of TWEAK46.  
- Tests changed: `tests/client-setup-checklist.test.ts`, the test of TWEAK46.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Not looked at in a browser or on a phone; the `6px` is worked out from the screenshot.  
- The four buttons now end flush with the row's two ends, and a longer label keeps a wider button.  
- Artifacts: none needed.  

2026-12-14 15:05  

## TWEAK51 Go Live Mark: Room Between The Letters Of Live  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

As a followup to TWEAK47,  
For this SVG, give the leteres "L", "I", "V", and "E"  
a tiny bit of whitespacer similar to the spacing between "G" and "o" in "Go Live" 

### RECOMMENDATION

Found, measured in the font: with the wordmark's tight tracking `G` and `o` stand `4.1` apart (in the mark's units), while `L` and `i`, `i` and `v`, `v` and `e` overlap by `2.7`, `5.5` and `9.8`.  

- `golive-brand-mark-sample.svg`: `6.8` is added after `L`, `9.6` after `i` and `10` after `v`, so each pair stands about as far apart as `G` and `o`.  
- `v` and `e` get a little less than the measure asks, because their nearest points are at different heights and they would otherwise look wider apart than the rest.  
- The mark is `26.4` wider for it: `viewBox="0 0 1518.7 500"`; `Go` and the button's shape are unchanged.  
- `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md`: section 4 and its script follow, with a line in the history.  
- Tests: none; nothing in the site uses the mark yet.  

2026-12-14 15:09  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Regenerated: `golive-brand-mark-sample.svg` and `golive-brand-mark-preview.png`, from the script now in section 4 of the instructions.  
- The old and the new mark were rendered one above the other in a browser and compared: the four letters of `Live` no longer touch, and their gaps look like the one in `Go`.  
- No test was written or run.  
- At `32px` high the mark is now `97.2px` wide (`95.5px` before).  
- Artifacts: none.  

2026-12-14 15:09  


## TWEAK52 Go Live As The List's Last Row  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

We are adding a 6th step  for GO Live.    
It will not have page the way the other steps have.  

But rather it will ewither be:  
1. a X icon  with the problem text "Complete all of the steps"  
2. an empty green circle when the Poll is ready but hasn't been "Go Live" yet  
with the text "Final step: Click "Go Live"  , with the new Go Live SVG where the setup-tags are.  
It is clickable to Go Live. 
The entire row will actuyally be clickable to trigger the Go Live action.
3. a checkmark icon when the Poll is live with the text, "Your poll is live."

The green circle SVG will need to be created.  

![alt text](image-40.png)

The "Continue setup" button row is not needed anymore since the step rows claerly show what still needs to be done.  

### RECOMMENDATION

- A sixth row, `Go Live`, ends the list of steps on `/admin` and `/manage`. It is not a step: it has no page, no number and nothing stored; the server and the five steps are unchanged.  
- `src/public/setupChecklist.js`, the shared script, draws it in one of three states:  
  1. a step is not Done: the crossed box and, in red, `Complete all of the steps`;  
  2. every step is Done: a new icon, an empty green ring, the words `Final step: Click "Go Live"`, and the Go Live mark of TWEAK51 where a step has its tag; the whole row is one button that goes live;  
  3. the poll has gone live: the tick and `Your poll is live.`, as plain text.  
- Beyond the tweak: on the read view the row of state 1 can be pressed too, and opens the first step that is not Done, which is what `Continue set-up` did; otherwise removing that button leaves no single way to carry on.  
- The header's line with `Continue set-up` / `Go Live` is removed from both cards.  
- The row is drawn in the wizard as well, under the steps; there state 1 is plain text, since the footer's button already leads to the step.  
- Tests to change, not run (`Run Tests` is not ticked).  
- Artifacts: `contracts/ui.md`, `quickstart.md`, `README.md`, `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md`.  

2026-12-14 15:26  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/setupChecklist.js` (`fillFinal`, `goLiveMark`, the `ready` icon, the option `final` of `render` and `refresh`), `src/public/adminCard.js` and `src/public/manageCard.js` alike (`readOnlyFinal`, `wizardFinal`; `buildPublishStep` removed), `src/public/setup-checklist-m3.css`. The three scripts parse (`node --check`).  
- The row was drawn once outside the site, by the shared script with the site's style sheets, in its three states, and looked at: the icons, the red message, the mark and the rule above the row are as in `image-40.png`; its two buttons answered a press. The cards themselves were not opened in a browser, and going live from the row was not tried.  
- Tests changed: `tests/client-setup-checklist.test.ts` (seven new tests), `tests/client-setup-read-view.test.ts`, `tests/client-admin-wizard.test.ts`, `tests/client-admin-creator.test.ts`, `tests/client-card-dialog.test.ts`.  
- Tests postponed (`Run Tests` not ticked); none was run; the test files parse.  
- Other tests may still expect the old header line or count the buttons of a card; they were searched for by name only.  
- On a poll that has gone live the five steps have no icons and the Go Live row has one, so its name and words stand further right than theirs.  
- `Your poll is live.` is shown on every poll that has gone live, also one whose voting has ended or that is hidden.  
- The style rules for `.card-publish-step` and `.card-publish-btn` are left in the sheets, unused, because tests name them.  
- In the wizard the row can go live while a step is open, if all five are Done; it does what the footer's `Go Live` does.  
- `CLAUDE.md` still describes five steps and is right: the row is not a step.  
- Artifacts: `contracts/ui.md` (C30), `quickstart.md`, `README.md`, `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md`.  

2026-12-14 15:26  

## TWEAK53 Swept Chevron On The Poll List  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

On the zebra striped poll list,  
replace the chevron with an SVG that looks like this:  

![alt text](image-42.png)

### RECOMMENDATION

- `src/public/manageList.js` and `src/public/adminList.js`, alike: the chevron's path in `resultChevron()` becomes one filled shape, two swept arms that meet in a point below, as in `image-42.png`.  
- `src/public/manage-search-m3.css` and `src/public/admin-search-m3.css`, alike: `.admin-result-chevron` is filled with `currentColor` and no longer stroked.  
- Its size (`24px`, `28px` on a phone), its place, and its turning over when the row opens are unchanged.  
- Its colour stays the row's text colour, not the green of the picture: the rows have several grounds (the two stripes, the open row, both schemes) and the text colour is readable on all of them.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/admin-search-assets.test.ts`.  

2026-12-14 15:40  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/manageList.js`, `src/public/adminList.js`, `src/public/manage-search-m3.css`, `src/public/admin-search-m3.css`.  
- The shape was drawn once outside the site, large and at `24px` and `28px`, and looked at beside the old chevron; the list itself was not opened in a browser.  
- At `24px` the arms are thin, about `2px` at their thickest, and the mark is `20px` wide where the old one was `12px`.  
- Tests changed: `tests/admin-search-assets.test.ts`, one new test.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Colour: left as the row's text colour; say so if it should be the brand green, which then needs its pairs in `devScripts/COLOR-CONTRAST.md`.  
- No artifact names the chevron's drawing; none changed.  

2026-12-14 15:40  

## TWEAK54 Go Live Mark 50% Larger On Its Row  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Make the stylized "Go Live" button SVG 50% larger than it is now. 

### RECOMMENDATION

- `src/public/setup-checklist-m3.css`: the mark on the Go Live row is `36px` high (`24px` before), so `109.3px` wide (`72.9px`).  
- It reaches `8px` into the row's padding above and below, so the row keeps its height: `40px`, `48px` on a phone.  
- The drawing itself and its sample file are unchanged; only its size on the row.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md`.  

2026-12-14 15:33  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: the mark's rule.  
- Tests changed: `tests/client-setup-checklist.test.ts`, the Go Live row's rule test.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Not looked at in a browser or on a phone.  
- The mark now fills the row's height but for `2px` above and below on a wider window.  
- It takes `36px` more of the row's width, so on a phone `Final step: Click "Go Live"` has less room and may wrap to two lines.  
- Artifacts: `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md`.  

2026-12-14 15:33  

## TWEAK55 Tighter Line Spacing In Row Values  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Reduce the line-spacing opf the setup-row-lines   
to 75% of what it is now.

### RECOMMENDATION

- `src/public/setup-checklist-m3.css`: `.setup-row-line` gets `line-height:calc(var(--md-sys-typescale-body-medium-line-height) * 0.75)`.  
- That is `15px` for the `14px` type (`20px` before), and `18.75px` for a phone's `18px` type (`25px` before).  
- It applies to every value line: on the read view, in the wizard's closed rows, and on the Go Live row.  
- The row's name and a Problem row's red message keep their line height; the `2px` gap between two values of a row stays.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: `contracts/ui.md`.  

2026-12-14 15:37  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/setup-checklist-m3.css`: the `.setup-row-line` rule.  
- Tests changed: `tests/client-setup-checklist.test.ts`, two new tests.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Not looked at in a browser or on a phone.  
- The lines are now almost as tight as the type allows: `15px` for `14px` letters, so the tail of a `g` nearly meets the top of a `d` on the line below where a value wraps.  
- A row with one short value is no lower for it: the row's least height (`40px`, `48px` on a phone) and the icon decide that; rows of two or more lines are lower.  
- Another test may pin the old `.setup-row-line` rule as text; one was looked for and none found.  
- Artifacts: `contracts/ui.md` (C52).  

2026-12-14 15:37  

## TWEAK56 No Go Live Button In The Footer  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The 2nd Go Live button does not n eed to be rendered now.  
![alt text](image-43.png)

### RECOMMENDATION

- `src/public/adminCard.js` and `src/public/manageCard.js`, alike: when every step is Done and none is open, the wizard's footer has no primary button; `Cancel` and `Finish later` remain.  
- The Go Live row above it is then the one way to go live.  
- Beyond the tweak: that button read `Go Live and invite 3` on an invitation-only poll with invitees. So that the count is not lost, the row then reads `Final step: Click "Go Live" and invite 3` (`src/public/setupChecklist.js`, a new option `words`).  
- The footer's `Next Step: …`, `Finish set-up` and `Go to: …` buttons are unchanged.  
- Tests to change, not run (`Run Tests` is not ticked).  
- Artifacts: `contracts/ui.md`, `quickstart.md`.  

2026-12-14 15:42  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/adminCard.js`, `src/public/manageCard.js`, `src/public/setupChecklist.js`. The three scripts parse (`node --check`).  
- Not looked at in a browser; going live from the row was not tried.  
- Tests changed: `tests/client-admin-wizard.test.ts`, `tests/client-setup-checklist.test.ts`, `tests/client-setup-invitees.test.ts`, `tests/client-card-dialog.test.ts`.  
- Tests postponed (`Run Tests` not ticked); none was run; the test files parse.  
- Other tests may still press the footer's `Go Live` through a helper of their own; eight test files name `.wizard-primary` and four were changed.  
- Found and corrected on the way: `tests/client-card-dialog.test.ts` took the list's last button for the last step, which since TWEAK52 is the Go Live row.  
- With every step Done the footer's right side is empty, so the footer is one line of two buttons.  
- When the finished list is drawn anew, the keyboard focus goes to the Go Live row, as it went to the button before.  
- Artifacts: `contracts/ui.md` (C39), `quickstart.md`, `README.md`.  

2026-12-14 15:42  

## TWEAK57 Poll List Chevron Twice As Large, In Green  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
A followup to TWEAK53:  
Make the new Chevron SVG twice a large, and render it in  
--crowdpoll-green-100-percent

### RECOMMENDATION

- `src/public/manage-search-m3.css` and `src/public/admin-search-m3.css`, alike: the chevron is `48px` (`24px` before); the phone sheets make it `56px` (`28px`).  
- It reaches into the row's padding, so a row keeps its `64px`.  
- Colour: `--crowdpoll-green-100-percent` on the white rows, and on the striped and open rows, which are the 30% green in both schemes (`4.08:1`).  
- One exception: in the Dark scheme the unstriped rows are the grey `#707070`, where that green is `1.3:1` and would not be seen. There the chevron takes `--crowdpoll-color-control-on-card`, the green already used for icons on that grey (`3.68:1`). In Light that token is the 100% green, so Light is all as asked.  
- `devScripts/COLOR-CONTRAST.md`: a Required pair for the chevron on the striped rows; the pair on the card colour is already listed.  
- Tests to change, not run (`Run Tests` is not ticked).  

2026-12-14 15:43  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/manage-search-m3.css`, `src/public/admin-search-m3.css`, `src/public/phone-manage-m3.css`, `src/public/phone-admin-m3.css`.  
- Not looked at in a browser, in either scheme or on a phone.  
- Tests changed: `tests/admin-search-assets.test.ts`, `tests/phone-sheets.test.ts`.  
- Tests postponed (`Run Tests` not ticked); none was run, `tests/color-contrast.test.ts` included, which reads the new pair; the contrast figures are worked out by hand.  
- The chevron is `48px` wider than before, so a row's title and facts have that much less room; on a phone, `28px` less.  
- On a phone the chevron is `56px` in a `64px` row.  
- Artifacts: `devScripts/COLOR-CONTRAST.md`.  

2026-12-14 15:43  


## TWEAK58 Open-Poll Icon 50% Larger  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
Make the admin-result-open icon 50% larger than it is now.

### RECOMMENDATION

- `src/public/manage-search-m3.css` and `src/public/admin-search-m3.css`, alike: the icon that opens a poll, at the left of each row of the list, is `54px` (`36px` before).  
- Its link, the area that takes the click and shows the focus ring, grows from `48px` to `56px` to hold it, and moves `4px` up and left so the icon keeps its centre.  
- A row keeps its `64px` and its text keeps its place, `8px` after the link.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/admin-search-assets.test.ts`.  

2026-12-14 15:46  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/manage-search-m3.css`, `src/public/admin-search-m3.css`.  
- Not looked at in a browser or on a phone.  
- Tests changed: `tests/admin-search-assets.test.ts`.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- The icon now nearly fills the row's height: `54px` of `64px`, `5px` clear above and below.  
- The focus ring, `2px` at `2px` from the `56px` link, reaches the row's top and bottom edge.  
- On a phone the link's touch area grows with it, from `64px` to `72px`, and so reaches `4px` over the rows above and below.  
- No artifact names the icon's size; none changed.  

2026-12-14 15:46  

## TWEAK59 Title And Subtitle In Body-Large  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Increase the font of the title and sub title on the Poll List,  
and in the Title step to:  

body-large

### RECOMMENDATION

- Poll List (`src/public/manage-search-m3.css`, `src/public/admin-search-m3.css`, alike): a row's title goes from `label-large` (`14px`) and its subtitle from `body-small` (`12px`) to `body-large`: `16px` on `24px` lines, `20px` on `30px` on a phone.  
- Their font, weights (`400` and `300`) and letter spacing stay; only the size and line height change.  
- Title step (`src/public/setup-checklist-m3.css`): "in the Title step" is read as the Title row of the set-up list, where the poll's title and subtitle are shown. Both go from `14px` to `body-large`, on lines three quarters of that type's line height (`18px`), as TWEAK55 set for the other values.  
- The two boxes the title and subtitle are typed into are left as they are: their size is shared with the placeholders of Voting notes and Keywords, which would no longer match.  
- Tests to change, not run (`Run Tests` is not ticked).  

2026-12-14 15:48  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/manage-search-m3.css`, `src/public/admin-search-m3.css`, `src/public/setup-checklist-m3.css`.  
- Not looked at in a browser or on a phone.  
- Tests changed: `tests/m3-assets.test.ts`, `tests/client-setup-checklist.test.ts`.  
- Tests postponed (`Run Tests` not ticked); none was run; the test files parse.  
- A row of the Poll List with a title and a subtitle is now `48px` of text, `36px` before; with its facts under them it is taller than before.  
- On a phone the title and subtitle are `20px`, so long titles wrap sooner.  
- In the Title row the title and subtitle are now larger than the values of the other rows (`14px`).  
- If the typing boxes of the Title step were meant, say so; they are one rule in each card sheet.  
- No artifact names these sizes; none changed.  

2026-12-14 15:48  

## TWEAK60 No Most Polls Use This Mark  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Remove the text:  
"Most poll use this" from the Step pages.  

What other steps have a seleci

### RECOMMENDATION

- `src/public/adminCard.js` and `src/public/manageCard.js`, alike: no option carries the mark `Most polls use this` any more; the list of the options that carried it goes too.  
- `src/public/setup-checklist-m3.css`: the mark's rule is removed.  
- The option a new poll starts with is still the one selected; only its grey mark is gone.  
- The tweak's last line stops in the middle, at `What other steps have a seleci`. Read as "which steps have such a selection", the answer is: four of the five, nine settings in all.  
  - Who: who can vote (`Everyone on CrowdPoll`), and showing voters' names (`No`).  
  - Choices: the order of the choices, voters adding choices, and on `/admin` the choices' colours (each `No`).  
  - How: how many choices (`one`), and changing a vote (`can change`).  
  - When: when voting starts (`now`) and ends (`no end`).  
  - Title has none.  
- The mark is removed from all of them.  
- This withdraws requirement FR-036 of `spec.md` and contract C32.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-wording.test.ts`.  

2026-12-14 15:53  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/adminCard.js`, `src/public/manageCard.js`, `src/public/setup-checklist-m3.css`. The two scripts parse (`node --check`).  
- Not looked at in a browser.  
- Tests changed: `tests/client-setup-wording.test.ts`: the test that each setting has one marked option now checks that no step has the mark.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- If the unfinished last line asked for something else, it is not done; write it as a new tweak.  
- Artifacts: `spec.md` (User Story 4, FR-036), `contracts/ui.md` (C32), `quickstart.md`, `README.md`.  

2026-12-14 15:53  

## TWEAK61 Title Step: No Heading, Full-Width Field Rules  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
![alt text](image-44.png)

### RECOMMENDATION

The tweak is the picture alone; it asks two things.  

- **The heading.** `What is your poll called?` is no longer drawn on the Title step (`src/public/adminCard.js`, `src/public/manageCard.js`, alike). Like the headings of How and When since TWEAK31, it stays in the page for screen readers and is only hidden from sight.  
- **The three lines.** Under More options, the line above and below Voting Notes and the line above Keywords now start at the label, as the line under Keywords does in the picture, instead of at the box (`src/public/setup-checklist-m3.css`).  
  - "Just like this line" is read as: the same length, from the label's start to the box's end.  
  - The label is ruled together with its box, and the gap between them is closed, so each line is unbroken.  
  - With the keyboard focus in the field, or an error on it, the thicker coloured lower line runs under the label too.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  

2026-12-14 15:59  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/adminCard.js`, `src/public/manageCard.js`, `src/public/setup-checklist-m3.css`. The two scripts parse (`node --check`).  
- Not looked at in a browser. The lines are a change of layout made from the style sheet alone; they need a look.  
- In the picture the line under Keywords already starts at the label, which the style sheet does not explain. If something else draws that line, it may now show twice there.  
- The label's side is on the step's pale ground and the box is white, as before; the lines cross both.  
- Who and Choices keep their headings.  
- Tests changed: `tests/client-setup-checklist.test.ts` (two new tests, and the count of hidden headings).  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- No artifact describes the heading or these lines; none changed.  

2026-12-14 15:59  

## TWEAK62 Choices Step: No Heading  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Remove the title:  
"What are the choices?"  

### RECOMMENDATION

- `src/public/adminCard.js` and `src/public/manageCard.js`, alike: `What are the choices?` is no longer drawn on the Choices step.  
- As for Title, How and When, it stays in the page for screen readers and is only hidden from sight.  
- Who is now the one step that shows its heading, `Who can vote?`.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  

2026-12-14 16:02  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/adminCard.js`, `src/public/manageCard.js`. The two scripts parse (`node --check`).  
- Not looked at in a browser.  
- Tests changed: `tests/client-setup-checklist.test.ts`, the count of hidden headings.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- A test elsewhere may look for a visible heading on the Choices step; those that read the heading's words still find them.  
- No artifact describes the heading as drawn; none changed.  

2026-12-14 16:02  



## TWEAK63 Greyed Go Live Mark While Steps Remain  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

When the Go Live step has the text:  
"Complete all of the steps"  
render the new GoLive SVG greyed out.

### RECOMMENDATION

- `src/public/setupChecklist.js`: while a step is not Done, the Go Live row carries the Go Live mark too, in the same place and size as when the poll is ready, marked `is-waiting`.  
- `src/public/setup-checklist-m3.css`: a waiting mark has no colour and 38% opacity, the usual look of a control that cannot be used yet, in both schemes.  
- It applies on the read view and in the wizard, on `/admin` and `/manage`.  
- The mark stays decoration, hidden from screen readers; the row's words say what to do.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: `contracts/ui.md`, `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md`.  

2026-12-14 16:04  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/setupChecklist.js`, `src/public/setup-checklist-m3.css`. The script parses (`node --check`).  
- Not looked at in a browser, in either scheme.  
- Tests changed: `tests/client-setup-checklist.test.ts`.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- On the read view that row can still be pressed, and opens the first step that is not Done; the greyed mark may read as "nothing happens here".  
- The red message now shares its line with the mark, `109px` wide, so on a phone `Complete all of the steps` may wrap to two lines.  
- Artifacts: `contracts/ui.md` (C30), `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md`.  

2026-12-14 16:04  

## TWEAK64 Confirmation Dialog Text And Actions  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For confirmation dialogs that have this style:  
![alt text](image-45.png)  

render the modal-text:  
body-medium  
BLACK  

render the action the same as the model-headline,  
this means font- size, color.  

### RECOMMENDATION

- "Dialogs that have this style" is read as every dialog with a headline: the confirmations and notices drawn by `discardDialog.js` (delete, discard, go live with nobody invited, and the like), on the home page, `/manage` and `/admin`.  
- `src/public/discard-dialog-m3.css`, one new section:  
  - the text is `body-medium` (`14px`; it was `body-small`, `12px`) in the headline's colour, `--md-sys-color-on-surface`, which is black in the Light scheme;  
  - an action (`OK`, `Cancel`, `Discard` …) is set in the headline's size, `headline-small` (`24px`, `30px` on a phone), and its colour; it was `14px` and green.  
- The colour is the headline's token, not a literal black, so in the Dark scheme the text follows the headline there.  
- A filled action keeps its own text colour on its green fill and takes only the size.  
- An action is as tall as the larger type needs, at least `40px`.  
- Dialogs without a headline, such as the home page's notices with only `OK`, are unchanged.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-discard-choices.test.ts`.  

2026-12-14 16:08  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/discard-dialog-m3.css`.  
- Not looked at in a browser, in either scheme or on a phone.  
- Tests changed: `tests/client-discard-choices.test.ts`.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- The actions keep the labels font and its weight; only size and colour follow the headline, as the tweak says.  
- A dialog with two or three actions is now much wider in its last row: `Invite people` and `Go Live anyway` at `24px` may not fit side by side on a phone and would wrap.  
- On a phone the actions are `40px` tall where they were `24px`.  
- The actions are no longer green, so they are told from the text by size and place alone.  
- No artifact describes the dialog's type; none changed.  

2026-12-14 16:08  

## TWEAK65 Green Border On The Create Poll Brandmark  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For the CreatePoll button in this location:  
![alt text](image-46.png)  

Give it a border of   
--crowdpoll-green-100-percent

### RECOMMENDATION

- `src/public/setup-checklist-m3.css`: the CreatePoll brandmark button above the poll list, on `/manage` and `/admin`, gets `border:1px solid var(--crowdpoll-green-100-percent)`; it had none.  
- The tweak gives no width; `1px` is taken, the width of the site's other outlines.  
- Its rounded corners, white ground and size stay; the border adds `1px` on each side.  
- The CreatePoll marks elsewhere (the Tab Bar, the avatar menu) are not changed.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  

2026-12-14 16:14  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/setup-checklist-m3.css`.  
- Not looked at in a browser, in either scheme or on a phone.  
- Tests changed: `tests/client-setup-checklist.test.ts`, one new test.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- In the Dark scheme the green is the same dark green; how it shows there depends on the ground behind the button, which was not checked.  
- No artifact describes the button's border; none changed.  

2026-12-14 16:14  

## TWEAK66 Cancel And Finish Later Stay On The Card  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

CLicking 
"Cancel" or "Finish later"  
![alt text](image-48.png)  

should go back to this:  
![alt text](image-47.png)  

and not back to the Poll List.  

From there the user can  
click "Close" or the "X" icon to get back to the list.

### RECOMMENDATION

- This is the phone layout, where a poll's card opens in a dialog over the list. On a wider screen Cancel and Finish later already leave the card open in its row.  
- `src/public/manageList.js` and `src/public/adminList.js`, alike: after `Cancel` or `Finish later` the dialog stays, showing the card's read view; `Close` or the X then leads back to the list.  
- `src/public/manageCard.js` and `src/public/adminCard.js`, alike: the two buttons say so when they report to the list.  
- The message `Saved: you can finish later.` then shows on the card, as on a wider screen, not in the snackbar.  
- Unchanged:  
  - a new poll that was never saved is deleted by `Cancel`, so there is no card to return to and the list shows;  
  - `Go Live` and `Save changes` still close the dialog;  
  - a tap outside the dialog, Escape and Back while setting up still cancel and close the dialog, since they are ways out of it.  
- `Cancel` while editing a poll that is already live stays on the card too.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-card-dialog.test.ts`.  

2026-12-14 16:31  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/manageList.js`, `src/public/adminList.js`, `src/public/manageCard.js`, `src/public/adminCard.js`. The four scripts parse (`node --check`).  
- Not tried in a browser or on a phone.  
- Tests changed: `tests/client-card-dialog.test.ts`: the test that the dialog closes after `Finish later` now checks that it stays after `Finish later` and `Cancel`, and closes on `Close`.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Other tests of the phone dialog may still expect it to close after `Cancel`; they were looked for by the buttons' names only.  
- After a tap outside, Escape or Back, the list is loaded before the dialog closes, where it closed first before; the end state is the same.  
- No artifact describes where these buttons lead on a phone; none changed.  

2026-12-14 16:31  

## TWEAK67 Title Step: Two Bordered Sections  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-50.png)

### RECOMMENDATION

The tweak is the picture alone: on the Title step, a rounded border round two sections, like the options of the Who step, with white inside.  

- **Title and Subtitle.** `src/public/manageCard.js` and `src/public/adminCard.js`, alike: the two fields are put in one new section, `wizard-field-group`.  
- **More options.** The fields shown under it (Voting Notes; on `/admin` Keywords too) are already one region; it takes the border while it is open.  
- `src/public/setup-checklist-m3.css`: both sections get the Who section's border (`1px`, the text colour, the medium corner), `8px` of room inside, and the card's own colour as their ground, which is white in the Light scheme.  
- The `More options` button stays between the two sections, outside both.  
- Inside its section a field's line ends at the section's inner edge; it reached `14px` further right before.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  

2026-12-14 16:48  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/manageCard.js`, `src/public/adminCard.js`, `src/public/setup-checklist-m3.css`. The two scripts parse (`node --check`).  
- Not looked at in a browser. This is a change of layout made from the style sheet alone; it needs a look, the right edge of the Title and Subtitle lines and their counters above all.  
- In the Dark scheme the ground inside is the card's grey, not white, as for the other steps' sections.  
- The fields are `9px` narrower on each side than before, for the border and its room.  
- Tests changed: `tests/client-setup-checklist.test.ts`, two new tests.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- A test that takes the Title field as a direct child of the step's body would now fail; none was found by name.  
- No artifact describes these sections; none changed.  

2026-12-14 16:48  

## TWEAK68 Keywords Box As Tall As Voting Notes  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

On non-phone devices,  
Make the space between the top and bottom border of "Keyword" field,  
the same as the "Voting Notes" field.

![alt text](image-51.png)  

### RECOMMENDATION

- Off a phone the Voting Notes box is `32px` between its two lines (a `16px` line with `8px` above and below) and the Keywords box `24px`.  
- `src/public/setup-checklist-m3.css`: off a phone the Keywords box is at least `32px` too; its words are already centred between the lines.  
- On a phone nothing changes: there the two boxes are already alike, `48px`.  
- With several lines of keywords the box still grows as before.  
- Keywords show on `/admin` only, so only that page changes.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  

2026-12-14 17:08  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/setup-checklist-m3.css`.  
- Not looked at in a browser. The two heights are worked out from the style sheets (`32px` and `24px`), which agrees with the picture; they were not measured on the page.  
- The open Keywords box, the list being typed into, is not changed.  
- Tests changed: `tests/client-setup-checklist.test.ts`, one new test.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- No artifact describes these heights; none changed.  

2026-12-14 17:08  


## TWEAK69 Voting Notes Help Text  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Change this:  
```
Voting Notes
You can give the voters guidance beyond just the basic site-wide instructions on how to cast a vote.

Such as, why the poll was created or how the results will be used.

You could also provide background information or where to find more details related to the topic.

The Voting Notes appear on the Poll Details view.
```

to this:  
```
Voting Notes
When the Title, Subtitle and Choices aren't explanatory enough, you can give the voters the information they need to be able to cast their vote.  

This could be an explanation of what each choice represents.  

This could also be an explanation of why the Poll Creator launched the poll and how the results can give them feedback on the topic.  

The Voting Notes appear on the Poll Details view.  
```

### RECOMMENDATION

- `src/public/adminCard.js` and `src/public/manageCard.js`, alike: the first three paragraphs of the help that the (?) beside `Voting Notes` opens are replaced by the tweak's three, word for word.  
- The heading `Voting Notes` and the last paragraph, `The Voting Notes appear on the Poll Details view.`, are unchanged.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-admin-info.test.ts`.  

2026-12-14 17:17  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/adminCard.js`, `src/public/manageCard.js`. The two scripts parse (`node --check`).  
- Not looked at in a browser.  
- Tests changed: `tests/client-admin-info.test.ts`, the three lines it expects.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- No artifact quotes this help text; none changed.  

2026-12-14 17:17  


## TWEAK70 Invite Box Wording  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Change:  
"Paste or type addresses, separated by commas, spaces or new lines"  
To:  
"Enter the email addresses, one per line."  

Also, remove the text that reads:  
"Ctrl+Enter"  
![alt text](image-53.png)  

### RECOMMENDATION

- `src/public/adminCard.js` and `src/public/manageCard.js`, alike: the empty invite box reads `Enter the email addresses, one per line.`.  
- The words `Ctrl+Enter` beside the `Invite` button are removed.  
- Only the wording changes: addresses separated by commas or spaces are still accepted, and Ctrl+Enter still invites; it is just no longer advertised.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-admin-invitees.test.ts`.  
- Artifacts: `README.md`.  

2026-12-14 17:17  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/adminCard.js`, `src/public/manageCard.js`. The two scripts parse (`node --check`).  
- Not looked at in a browser.  
- Tests changed: `tests/client-admin-invitees.test.ts`, one new test; the test that Ctrl+Enter invites is kept.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- The style rule for the removed words, `.invitees-hint`, is left in both card sheets, unused.  
- Say so if Ctrl+Enter should stop inviting as well.  
- Artifacts: `README.md`.  

2026-12-14 17:17  

## TWEAK71 Step Buttons At The Foot Of The Step  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Moive the "Previous"  "Next Step" buttons to the bottom of the step panels,  
as shown in this image:  

![alt text](image-54.png)

### RECOMMENDATION

- `src/public/manageCard.js` and `src/public/adminCard.js`, alike: `Previous` and the step's own button (`Next Step: …`, or `Finish set-up` on the last step) are built at the foot of the open step, inside it, in a new line `wizard-step-nav`; `Previous` at the left edge, the other at the right.  
- The footer under the rows keeps `Cancel` and `Finish later`, and the notice line.  
- With no step open there is no step to hold a button, so the footer still shows `Go to: …`, which leads to the first step that is not Done.  
- A poll that has gone live: its `Previous` and `Next` move into the open step the same way; `Save changes` and `Cancel` stay in the footer.  
- `src/public/setup-checklist-m3.css`: the arrow shapes of the two buttons apply in their new place; the line is laid out as the footer's first row was.  
- Tests to change, not run (`Run Tests` is not ticked).  
- Artifacts: `contracts/ui.md`.  

2026-12-14 17:26  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/manageCard.js`, `src/public/adminCard.js`, `src/public/setup-checklist-m3.css`. The two scripts parse (`node --check`).  
- Not looked at in a browser or on a phone, and no step was walked through.  
- On a phone the footer is pinned to the bottom of the dialog; the step's buttons now scroll with the step, so on a long step they are reached by scrolling down.  
- The buttons sit inside the step's padding, `12px` under its last section; in the picture they reach the step's edges.  
- Tests changed: `tests/client-setup-checklist.test.ts` (two new tests), and the helpers that list or find the wizard's buttons there and in `tests/client-admin-wizard.test.ts`, `tests/client-admin-choices-field.test.ts`, `tests/client-setup-read-view.test.ts`, which now look in the step as well as the footer.  
- Tests postponed (`Run Tests` not ticked); none was run; the test files parse.  
- Tests that look for these buttons in the footer alone, or count the footer's buttons, would now fail; those found by name were changed.  
- Artifacts: `contracts/ui.md` (C53).  

2026-12-14 17:26  

## TWEAK72 More Options Chevron: Down To Open, Up To Close  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Make the icon that is to the left of the "More options" link,  
a down chevron to open, 
and an up chevropn to close,  
just like the zebra-striped Poll List. 

### RECOMMENDATION

- The marker left of `More options` pointed right while folded and down once open. It now points down while folded and up once open, as a row of the Poll List does.  
- "Just like the Poll List" is also taken for the drawing: the marker becomes the list's swept chevron of TWEAK53, `24px`, turning over in the same `150ms`.  
- `src/public/setupChecklist.js`, the shared script, draws it (`chevron`); `src/public/manageCard.js` and `src/public/adminCard.js`, alike, put it in the button.  
- `src/public/setup-checklist-m3.css`: the old marker's rules are replaced.  
- Its colour is the button's text colour, not the list's green: the steps have other grounds than the list's rows, and the text colour is readable on all of them.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  

2026-12-14 17:36  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/setupChecklist.js`, `src/public/manageCard.js`, `src/public/adminCard.js`, `src/public/setup-checklist-m3.css`. The three scripts parse (`node --check`).  
- Not looked at in a browser.  
- The chevron's drawing is now written in three files (the two lists and the shared script); the new test checks they agree.  
- The marker is `24px` wide where the old one was `8px`, so the words `More options` start `16px` further right.  
- Tests changed: `tests/client-setup-checklist.test.ts`, one new test.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- A test that pins the old marker's rule would now fail; none was found by name.  
- No artifact describes the marker; none changed.  

2026-12-14 17:36  

## TWEAK73 Less Space Above The Step Buttons, Live Next As An Arrow  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

As we continue to reduce vertical height of the Poll Steps,  
reduce the margin/padding above the "Previous" and "Next" buttons to 50% of what it is now.  

![alt text](image-58.png)  

Also, as shown in the image above,  
when a Poll is Live,  
the "Next" button doesn't look like the  
"Next Step: XXXXX"  
that is shown when the Poll is still be setup.

### RECOMMENDATION

- `src/public/setup-checklist-m3.css`: the space above `Previous` and `Next` was `24px`, the step's own `12px` gap plus the line's `12px` margin. The margin goes, which leaves `12px`, half.  
- A live poll's `Next` gets the arrow shape of `Next Step: …`, its two bars and its tan fill with black text, in `src/public/manageCard.js` and `src/public/adminCard.js`, alike.  
- Its word stays `Next`; it does not name the step it leads to.  
- On the last step, where it is unavailable, it is greyed as `Previous` is on the first.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: `contracts/ui.md`.  

2026-12-14 17:49  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/manageCard.js`, `src/public/adminCard.js`, `src/public/setup-checklist-m3.css`. The two scripts parse (`node --check`).  
- Not looked at in a browser.  
- A live poll's step now shows a tan `Next` arrow while `Save changes`, also tan, is in the footer; say so if `Next` should be green like `Previous`.  
- Say so if `Next` should read `Next Step: …` as well.  
- Tests changed: `tests/client-setup-checklist.test.ts`, one new test and one corrected.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Artifacts: `contracts/ui.md` (C54).  

2026-12-14 17:49  

## TWEAK74 Half The Room Around More Options  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

REduce the margin/padding above and below the "More options" link  
to 50% of what it is now. 

![alt text](image-59.png)

### RECOMMENDATION

- `src/public/setup-checklist-m3.css` only.  
- The room around the link has three parts: the gap above it, what the link's own height adds around its words, and the gap under it. Each is halved.  
- On a phone, as in the picture: `26px` above and below the words become `13px`. On a desktop: `34px` above and `22px` below become `17px` and `11px`.  
- The link keeps its height to press, `40px`, and `48px` on a phone; it overlaps its neighbours by `5px` or `7px` instead of getting shorter.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  

2026-12-14 17:53  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/setup-checklist-m3.css`.  
- Not looked at in a browser.  
- The gap above is halved in the Title and Choices steps, where the link stands among the step's fields. In the Who step it stands inside the option's section, with another gap above it, which is left; the rest is halved there too.  
- The figures are worked out from the style sheets, not measured on a page.  
- Tests changed: `tests/client-setup-checklist.test.ts`, one new test.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- No artifact describes this spacing; none changed.  

2026-12-14 17:53  

## TWEAK75 Live Poll Hint: Click A Setting To Change It  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

When a poll is "Live",    
under the "Voting has started" text,  
render "Click a setting below to make a change"  

![alt text](image-57.png)  

Use the same font styling as the setup-row-line.

### RECOMMENDATION

- `src/public/manageCard.js` and `src/public/adminCard.js`, alike: a poll whose state reads `Voting has started` shows `Click a setting below to make a change` on a line of its own under those words.  
- It shows only to someone who may edit the poll, since for anyone else the settings do not open.  
- `src/public/setup-checklist-m3.css`: the line takes the type of `.setup-row-line`: the same family, size, weight, letter spacing and three-quarter line height.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-read-view.test.ts`, `tests/client-setup-checklist.test.ts`.  
- Artifacts: `contracts/ui.md`, `quickstart.md`.  

2026-12-14 17:49  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/manageCard.js`, `src/public/adminCard.js`, `src/public/setup-checklist-m3.css`. The two scripts parse (`node --check`).  
- Not looked at in a browser.  
- "Live" is taken as the state `Voting has started` only; a poll whose voting has ended, or that is hidden, shows no hint, though its settings open too.  
- The word is `Click` on a phone as well.  
- Tests changed: `tests/client-setup-read-view.test.ts` and `tests/client-setup-checklist.test.ts`, one new test each.  
- Tests postponed (`Run Tests` not ticked); none was run; the test files parse.  
- Artifacts: `contracts/ui.md` (C55), `quickstart.md`.  

2026-12-14 17:49  

## TWEAK76 Card Icons Back On The First Line  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Please move the icons back to the original position  
at the top of the poll card.

![alt text](image-60.png)

### RECOMMENDATION

- Cause: the hint of TWEAK75 was placed inside the state, which made the state as wide as the hint and left no room for the icons beside it, so they dropped to a second line.  
- `src/public/manageCard.js` and `src/public/adminCard.js`, alike: the hint becomes a line of the header's own, after the state and the icons.  
- `src/public/setup-checklist-m3.css`: it is the header's last line, across the card.  
- The first line is as it was before TWEAK75: `Voting has started` at the left, the icons at the right.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-read-view.test.ts`, `tests/client-setup-checklist.test.ts`.  
- Artifacts: `contracts/ui.md`.  

2026-12-14 18:01  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/manageCard.js`, `src/public/adminCard.js`, `src/public/setup-checklist-m3.css`. The two scripts parse (`node --check`).  
- The cause was reproduced on a small test page in headless Edge; the card itself was not looked at in a browser.  
- The hint is now under the icons as well as under the state, so it stands a little lower than in the picture of TWEAK75.  
- Tests changed: `tests/client-setup-read-view.test.ts` and `tests/client-setup-checklist.test.ts`, one test corrected in each.  
- Tests postponed (`Run Tests` not ticked); none was run; the test files parse.  
- Artifacts: `contracts/ui.md` (C55).  

2026-12-14 18:01  

## TWEAK77 Live Poll: Next Reads Next Step And The Step's Name  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The "Next"  button,  
should read "Next Step:XXXXX"  
as it does when a poll is not complete yet.

### RECOMMENDATION

- `src/public/manageCard.js` and `src/public/adminCard.js`, alike: on a poll that has gone live, `Next` reads `Next Step: Title`, `Next Step: Choices` and so on, naming the step it opens, as it does while a poll is being set up.  
- On the last step there is no step to name: it reads `Next Step` and stays unavailable, greyed. While setting up, that place holds `Finish set-up`, which a live poll has no use for.  
- It still only moves between the steps and saves nothing; `Save changes` is the one write.  
- Tests to change, not run (`Run Tests` is not ticked).  
- Artifacts: `contracts/ui.md`.  

2026-12-14 18:05  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/manageCard.js`, `src/public/adminCard.js`. The two scripts parse (`node --check`).  
- Not looked at in a browser.  
- Tests changed: `tests/client-setup-read-view.test.ts`, `tests/client-setup-checklist.test.ts`, `tests/client-admin-wizard.test.ts`; in the last, a check left stale by TWEAK71, which still looked for `Previous` and `Next` in the footer, is corrected as well.  
- Tests postponed (`Run Tests` not ticked); none was run; the test files parse.  
- Artifacts: `contracts/ui.md` (C54).  

2026-12-14 18:05  

## TWEAK78 Less Room Above The Time Zone Line, Cancel And Save Changes On One Line  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Refer to this image:  
![alt text](image-62.png)  

Reduce the margin/padding above the text:  
"Times are in your time zone....,"  
to 50% of what it is now.  
As marked by the red rectangle.  

The "Save changes" and "Cancel buttons should be on the same line,  
with the "Cancel button first.  
As marked b y the red oval.

### RECOMMENDATION

- `src/public/setup-checklist-m3.css`: the room above `Times are in your time zone…` is about `16px`: the step's `6px` gap, the line's own `6px` margin, and about `4px` that the (?) button's height adds. The margin goes and the line moves `2px` further up, which leaves about `8px`.  
- `src/public/manageCard.js` and `src/public/adminCard.js`, alike: the footer's buttons stand on one line, at the right, `Cancel` first and `Save changes` after it.  
- The footer of a poll still being set up follows the same rule: `Cancel`, `Finish later`, then `Go to: …` when it shows.  
- The buttons are built in the order they are read, so the Tab key meets `Cancel` first as well.  
- `src/public/phone-manage-m3.css` and `src/public/phone-admin-m3.css`, alike: a margin that would push the two apart on a phone is removed.  
- Tests to change, not run (`Run Tests` is not ticked).  
- Artifacts: `contracts/ui.md`.  

2026-12-14 18:15  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/manageCard.js`, `src/public/adminCard.js`, `src/public/setup-checklist-m3.css`, `src/public/phone-manage-m3.css`, `src/public/phone-admin-m3.css`. The two scripts parse (`node --check`).  
- Not looked at in a browser; the figures are worked out from the style sheets.  
- On a phone the step's gap is `4px`, so about `6px` is left above the line there.  
- Tests changed: `tests/client-setup-checklist.test.ts` (one test rewritten, one new), `tests/client-setup-read-view.test.ts`, `tests/client-admin-wizard.test.ts`.  
- Tests postponed (`Run Tests` not ticked); none was run; the test files parse.  
- A test that expects `Save changes` before `Cancel`, or presses the footer's buttons by position, would now fail; those found by name were changed.  
- Artifacts: `contracts/ui.md` (C56).  

2026-12-14 18:15  

## TWEAK79 Still Less Room Above The Time Zone Line  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

REduce the margin/padding above the "Times are in your time zone…" line even more,  
to 50% of what it is now.

### RECOMMENDATION

- A correction to TWEAK78 first: the gap between the When step's sections is `12px`, not the `6px` that TWEAK78 counted. So the room above the line was about `22px` before TWEAK78 and about `14px` after it, not `16px` and `8px`; TWEAK78 took off a third, not half.  
- `src/public/setup-checklist-m3.css`: the line now takes `9px` back from that gap, which leaves about `7px` above its words, half of `14px`.  
- About `4px` of what is left is added by the height of the (?) button on the line; `3px` is gap.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  

2026-12-14 18:23  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/setup-checklist-m3.css`.  
- Not looked at in a browser; the figures are worked out from the style sheets, as the wrong ones of TWEAK78 were.  
- The same on a phone: the `12px` gap holds there too.  
- Tests changed: `tests/client-setup-checklist.test.ts`, one test corrected.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- No artifact describes this spacing; none changed.  

2026-12-14 18:23  

## TWEAK80 Row Value On The Line Of Its Name  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The setup-row-line is aligned too high.  
It should be the same as the setup-row-problem.  
This is shown in the image below with the red lines:  
![alt text](image-63.png)

### RECOMMENDATION

- Cause: what to fix (`setup-row-problem`) is placed at the middle of its row; a value (`setup-row-line`) was placed at the row's top, and its lines are shorter than the name's, so it stood higher.  
- `src/public/setup-checklist-m3.css`: a row's value is placed at the middle of its row as well.  
- A value of one line moves down to where a problem stands. A value of two or more lines is the tallest thing in its row and stays where it is.  
- The `Go Live` row's line follows the same rule.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  

2026-12-14 18:27  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/setup-checklist-m3.css`.  
- Not looked at in a browser.  
- Tests changed: `tests/client-setup-checklist.test.ts`, one new test.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- No artifact describes this alignment; none changed.  

2026-12-14 18:27  

## TWEAK81 Title Step: More Options As Close As In Choices  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Move this "More options" link up,  
![alt text](image-64.png)  
the same as the "More options" link in this image:  
![alt text](image-65.png)

### RECOMMENDATION

- Cause: on a desktop the Title step keeps `24px` between its parts and the Choices step `12px`, so `More options` stood `12px` lower under the Title's section than under the Choices box.  
- `src/public/setup-checklist-m3.css`: the Title step keeps `12px` too.  
- On a phone the two steps already had the same gap; nothing changes there.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  

2026-12-14 18:33  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/setup-checklist-m3.css`.  
- Not looked at in a browser; the cause is read from the style sheets.  
- The opened options under the link are not affected: their distance from the link is the link's own.  
- Tests changed: `tests/client-setup-checklist.test.ts`, one new test.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- No artifact describes this spacing; none changed.  

2026-12-14 18:33  

## TWEAK82 Custom Email Message: Help Under The Field, No Optional Line  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Move the help text:  
"Optional. Added to the..."   
to below the field:  
![alt text](image-66.png)  

Also, remove the "Optional" text that is on its own line.

### RECOMMENDATION

- `src/public/manageCard.js` and `src/public/adminCard.js`, alike: the help text of the `Custom Email Message`, `Optional. Added to the invitation email…`, moves from above the box to under it, on the line of the counter.  
- The word `Optional` on a line of its own, under the label, is removed; the help text already starts with it.  
- The `Link Preview Message`, the same field for a poll shared by link, is changed the same way, so the two stay alike.  
- Under the field the help text is upright, as under every other field; above it, it was italic.  
- Tests to change, not run (`Run Tests` is not ticked).  
- Artifacts: `contracts/ui.md`, `quickstart.md`.  

2026-12-14 18:33  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/manageCard.js`, `src/public/adminCard.js`. The two scripts parse (`node --check`).  
- Not looked at in a browser.  
- The help text is long and shares its line with the counter, so it wraps to two or three lines beside it.  
- Say so if the `Link Preview Message` should have stayed as it was.  
- The style rules for help above a field (`m3-field--support-above`) and for the removed word (`setup-optional`) are left in the sheets, unused; tests name the first.  
- Tests changed: `tests/client-setup-wording.test.ts`, `tests/client-admin-creator.test.ts`.  
- Tests postponed (`Run Tests` not ticked); none was run; the test files parse.  
- Artifacts: `contracts/ui.md` (C57), `quickstart.md`.  

2026-12-14 18:33

## TWEAK83 A Done Step's Row Closes Its Panel  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

When a Step is completed, i.e. marked with the green checkmark icon,  
clicking the Step row above the panel,  
closes the panel:  
![alt text](image-67.png)

### RECOMMENDATION

- Until now a press on the open step's own row did nothing.  
- `src/public/setupChecklist.js`, the shared script: the list reports such a press (`onClose`).  
- `src/public/manageCard.js` and `src/public/adminCard.js`, alike: when that step is Done, the press closes its panel, and no step is open after.  
- On a step that is not Done the press still does nothing; it is left with its own buttons, which is what marks it Done.  
- Closing saves nothing, like pressing another row: what was typed is kept in the card until `Next Step`, `Finish later` or `Save changes`.  
- On a poll that has gone live every step is Done, so every open row closes this way.  
- `src/public/setup-checklist-m3.css`: the pointer shows over such a row.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: `contracts/ui.md`.  

2026-12-14 18:43  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/setupChecklist.js`, `src/public/manageCard.js`, `src/public/adminCard.js`, `src/public/setup-checklist-m3.css`. The three scripts parse (`node --check`).  
- Not tried in a browser.  
- A step that was Done and is made invalid while open (its title emptied, say) is no longer Done, so its row does not close it until it is fixed.  
- Leaving the Choices step this way asks about removed choices first, as leaving it by another row does.  
- Tests changed: `tests/client-setup-checklist.test.ts`, two new tests; neither opens a card and presses the row.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Artifacts: `contracts/ui.md` (C58).  

2026-12-14 18:43  

## TWEAK84 Any Step's Row Closes Its Panel  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

AS a followup to TWEAK83,  
let's try closing any Step by clicking the Step row above it.

### RECOMMENDATION

- `src/public/manageCard.js` and `src/public/adminCard.js`, alike: a press on the open step's own row closes its panel whatever the step's status, not only when it is Done.  
- Closing this way does not make a step Done: a step is Done only when it is left with `Next Step` or `Finish set-up`. A step closed by its row keeps the tag it had.  
- With no step open, the footer shows `Go to: …` for the first step that is not Done, as before.  
- `src/public/setup-checklist-m3.css`: the pointer shows over every open row.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: `contracts/ui.md`.  

2026-12-14 18:49  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/manageCard.js`, `src/public/adminCard.js`, `src/public/setup-checklist-m3.css`. The two scripts parse (`node --check`).  
- Not tried in a browser.  
- What was typed in a step closed this way is kept in the card and not saved, until `Next Step`, `Finish later` or `Save changes`.  
- Leaving the Choices step with a duplicate choice is still refused, as by any other way out of it.  
- Tests changed: `tests/client-setup-checklist.test.ts`, one test corrected.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Artifacts: `contracts/ui.md` (C58).  

2026-12-14 18:49  

## TWEAK85 Closing A Step By Its Row Saves It Like Next Step  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A followup to the two previous TWEAK:  
I know it's getting complicated now,  
when a row is clicked to close the Step,  
Save the settings, as if the "Next Step" button had been clicked.  

For example, the screenshot below shows the 
Choices as 1,2 yet the setup-tag is "Default".

![alt text](image-68.png)

### RECOMMENDATION

- `src/public/manageCard.js` and `src/public/adminCard.js`, alike: on a poll being set up, a press on the open step's own row leaves the step exactly as `Next Step` does, except that no step opens after: the step is saved and counted as seen.  
- So a valid step reads `Done` after, as in the example: Choices `1, 2` reads `Done`, not `Default`. An invalid one reads `Problem` and says what to fix, as after `Next Step`.  
- If the save fails, the step stays open and says it was not saved.  
- On a poll that has gone live, the row only closes the step and sends nothing, as its `Next Step` does; `Save changes` stays the one write.  
- Pressing another row to move there is unchanged: it does not save or mark the step left.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  
- Artifacts: `contracts/ui.md`, `CLAUDE.md`.  

2026-12-14 18:54  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/manageCard.js`, `src/public/adminCard.js`. The two scripts parse (`node --check`).  
- Not tried in a browser.  
- Closing a step you only looked at now marks it `Done` when its settings are valid, a default included.  
- Moving to another row by pressing that row still leaves the step unsaved and its tag as it was; say so if that should save too.  
- Tests changed: `tests/client-setup-checklist.test.ts`, one test corrected; no test opens a card, presses the row and checks the save.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- Artifacts: `contracts/ui.md` (C58), `CLAUDE.md` (the rule on when a step is Done).  

2026-12-14 18:54  

## TWEAK86 Custom Email Message: Taller Box And Starting Words  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For the "Custom Email Message" field, the spece between the line above and below the field needs to be larger:  
![alt text](image-69.png)  
and the dfault text should be "enter your custom email message here"  

Similar to the "Voting notes" field  
as shown in this screenshot:  
![alt text](image-70.png)

### RECOMMENDATION

- Cause of the narrow box: on a phone its height came from a rule for help text above the field, which TWEAK82 stopped using; the empty box was left `24px` tall with nothing in it.  
- `src/public/setup-checklist-m3.css`: on a phone the box is `48px` for one line, its words midway between the two lines, as the `Voting Notes` box is. Off a phone it already was `40px`, as `Voting Notes` is, and is left.  
- `src/public/manageCard.js` and `src/public/adminCard.js`, alike: the empty box starts with `enter your custom email message here`, set like the words of the empty `Voting Notes` box.  
- The `Link Preview Message` gets the same height and the words `enter your link preview message here`, so the two stay alike.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-wording.test.ts`, `tests/client-setup-checklist.test.ts`.  

2026-12-14 19:02  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/manageCard.js`, `src/public/adminCard.js`, `src/public/setup-checklist-m3.css`. The two scripts parse (`node --check`).  
- Not looked at in a browser.  
- The words for the `Link Preview Message` are mine; say so if they should differ, or if that field should have been left.  
- The label still stands above the box, not at its side as the `Voting Notes` label does.  
- Tests changed: `tests/client-setup-wording.test.ts` (two checks added), `tests/client-setup-checklist.test.ts` (one new test).  
- Tests postponed (`Run Tests` not ticked); none was run; the test files parse.  
- No artifact describes these words or this height; none changed.  

2026-12-14 19:02  

## TWEAK87 Phone: Date Field On The Line Of Its Radio Label  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

On phone device:  

This is how the "Poll starts immediately" and "Poll has no end date"  
field looks:"  
![alt text](image-71.png)  

Move the field up to the same line as the radio label:  
![alt text](image-72.png)

### RECOMMENDATION

- The requirement names `Poll starts immediately` and `Poll has no end date`; the pictures show the date fields of `Poll starts on` and `Poll ends on`, and those are what is changed.  
- Cause: the label's line wraps, and a phone's date field at its own width does not fit beside the words, so it dropped to a second line.  
- `src/public/setup-checklist-m3.css`, on a phone only: the label's line no longer wraps, and the date field takes what is left of it, shrinking when it must.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  

2026-12-14 19:14  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/setup-checklist-m3.css`.  
- Not looked at on a phone or in a browser.  
- On a very narrow phone the field may be too narrow for its whole date and time, and cut it at the right.  
- The field keeps its `48px` height to press, so the row is as tall as in the second picture.  
- Tests changed: `tests/client-setup-checklist.test.ts`, one new test.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- No artifact describes this layout; none changed.  

2026-12-14 19:14  

## TWEAK88 No Help Text Under The Two Dated Options  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
Remove the following help text:  
"Voting starts at the date and time you choose." 
"Voting ends at the date and time you choose."

### RECOMMENDATION

- `src/public/manageCard.js` and `src/public/adminCard.js`, alike: the lines `Voting starts at the date and time you choose.` and `Voting ends at the date and time you choose.` under `Poll starts on` and `Poll ends on` are removed.  
- The help of the other two options, `Voting starts after "Go Live".` and `Voting continues until you "End voting".`, stays.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-setup-checklist.test.ts`.  

2026-12-14 19:19  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/manageCard.js`, `src/public/adminCard.js`. The two scripts parse (`node --check`).  
- Not looked at in a browser.  
- The two dated options are now one line each, so they are shorter than the two options above them.  
- Tests changed: `tests/client-setup-checklist.test.ts`, one new test; no other test or document quoted the two lines.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- No artifact changed.  

2026-12-14 19:19  

## TWEAK89 Dialog Buttons In The Headline's Font  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Make the modal-action buttons have the same font as the  
modal-headline  

![alt text](image-73.png)

### RECOMMENDATION

- Since TWEAK64 a dialog's buttons have the headline's size, line height and letter spacing, but kept their own font family and weight.  
- `src/public/discard-dialog-m3.css`: they take the headline's family (`--crowdpoll-branding-title-font`) and weight as well, so `Cancel` and `Hide poll` are set as `Hide this poll?` is.  
- As with TWEAK64, this holds for every dialog that has a headline, on every page that loads this sheet.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-discard-choices.test.ts`.  

2026-12-14 20:08  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/discard-dialog-m3.css`.  
- Not looked at in a browser.  
- The headline's font is narrower than the buttons' was, so the buttons get narrower.  
- Tests changed: `tests/client-discard-choices.test.ts`, two checks added.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- No artifact describes the dialog's fonts; none changed.  

2026-12-14 20:08  

## TWEAK90 Dialog Buttons A Quarter Smaller  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
 Perfect.  
 Now make the modal-action buttons 25% smaller, or the next size down.

### RECOMMENDATION

- `src/public/discard-dialog-m3.css`: the buttons of a dialog with a headline are set at three quarters of the headline's size and line height, in the same font.  
- The next size down in the type scale is `20px` against the headline's `24px`, a sixth smaller; the quarter, `18px`, is taken.  
- A button keeps its `40px` least height to press.  
- Tests to change, not run (`Run Tests` is not ticked): `tests/client-discard-choices.test.ts`.  

2026-12-14 20:26  

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- Code: `src/public/discard-dialog-m3.css`.  
- Not looked at in a browser.  
- Tests changed: `tests/client-discard-choices.test.ts`, one check changed and one added.  
- Tests postponed (`Run Tests` not ticked); none was run; the test file parses.  
- No artifact changed.  

2026-12-14 20:26  

## TWEAK91 Invitees Row After Go Live  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

We are moving the Invitees section to a Step after Go Live,  
since it is something the creator will want to add Email addresses after the poll goes Live.  
And email don't get sent until the Voting Opens.  

First, remove the Invitees section from the Who step.  
![alt text](image-74.png)  

Second, a Step row will be added below the "Go Live" step,  
only if the Poll is "Only people you invite".  

Initially, the row will look like this:  
[X]  Enter email addresses   (Needs input)  

After 1 or more email addresses have been entered:    
(checkmark)  X Waiting   
             Y Send
             Z Delivered 
             A Seen
             B Opened
             C Voted

If any of the numbers (X, Y, Z, A, B, C) are zero, the corresponding line will not be shown.    

When the Step is opened to edit,  
the panel will be rendered exactly as it currently does in the "Who" step.

![alt text](image-75.png)

### RECOMMENDATION
Take the Invitees panel out of the Who step, and add a row after the Go Live row on a poll set to `Only people you invite`.  
Draw the row with the list's own parts: the box icon, `Enter email addresses` and the `Needs input` tag while nobody is invited; the tick, no tag and one line per status that anybody holds after that.  
Open, the row holds the Invitees panel unchanged.  
Keep the row out of the five steps: it is never saved as seen and never blocks Go Live.  

### ACCEPTED RECOMMENDATION
Accepted 2026-12-15 03:03, as the only recommendation.  
`SetupChecklist.render` and `refresh` in `setupChecklist.js` take an `after` row, drawn after the Go Live row as `li.setup-row.setup-row--after`, with its own status and handlers.  
`manageCard.js` and `adminCard.js` pass it as row `6` on both faces, and `buildStep1` no longer adds the panel.  
In the wizard the row opens and closes with `goToStep`, with no save; it has no Previous or Next.  
On the read view the row opens in place, without an edit session, and the panel no longer stands under the counts.  
`Invite people` in the `Nobody is invited yet` dialog opens this row.  
Decisions of mine, to check: the row is named `Invitees`, so its words line up with the other rows; it can be opened before Go Live as well as after; and a `Couldn't deliver` line is added to the six listed, so that failed invitations are not hidden.  
The second status line reads `Sent`, the status's name, where the tweak wrote `Send`.  
`contracts/ui.md` C36 and C40, `quickstart.md` section 5 and `README.md` follow.  
Tests changed in `client-setup-invitees.test.ts`, `client-admin-invitees.test.ts`, `client-invitee-status.test.ts` and `client-admin-wizard.test.ts`; none was run, as `Run Tests` is not ticked.  

## TWEAK92 Finish Later Saves Without A Message  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

We decided the message: 
"Saved: you can finish later."   
can be removed.

### RECOMMENDATION
Remove `Saved: you can finish later.` where it is made, so that nothing can show it again.  
The save route answers a Finish later with the poll's detail and no `message`.  
Both card files stop passing a message to the list after Finish later.  

### ACCEPTED RECOMMENDATION
Accepted 2026-12-15 02:52, as the only recommendation.  
`POST /api/admin/polls/:pid/save` in `src/routes/pollsApi.ts` no longer sends `message`.  
`saveWizard` in `manageCard.js` and `adminCard.js` refreshes the list with no message, so the card returns to its read view with an empty status line.  
`postman/openapi.json`, `contracts/api.md` and `README.md` no longer name the message.  
Tests changed in `polls-admin-wizard.test.ts`, `polls-setup-progress.test.ts`, `client-card-dialog.test.ts` and `client-setup-checklist.test.ts`; none was run, as `Run Tests` is not ticked.  

## TWEAK93 No Done Tag, Problem Tag Reads Fix  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

We decided the "Done" setup-tag can be removed as well.  
Change the text in the "Problem" setup-tag to "Fix".

### RECOMMENDATION
Draw no `.setup-tag` on a row whose status is Done; its green tick already says it.  
Word the Problem tag `Fix`, keeping the status name `problem` in the code and its red colours.  

### ACCEPTED RECOMMENDATION
Accepted 2026-12-15 02:56, as the only recommendation.  
`STATUS_WORDS` in `setupChecklist.js` has no `done` entry and words `problem` as `Fix`; `fillHead` adds a tag only for a status that has a word.  
The `.setup-tag[data-status="done"]` rule left `setup-checklist-m3.css`.  
The `--setup-tag-done-background` and `--setup-tag-on-done` tokens stay, because `devScripts/COLOR-CONTRAST.md` lists them as a required pair.  
The tick is `aria-hidden`, so a screen reader now hears no status on a Done row.  
`contracts/ui.md` C15 and C16, `quickstart.md` and `README.md` follow.  
Tests changed in `client-setup-checklist.test.ts` and `client-setup-read-view.test.ts`; none was run, as `Run Tests` is not ticked.  

## TWEAK94 Editing Timeout Before The Session Is Lost  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

How long is the editing timeout before the message "Your poll is no longer being edited in this tab." appears?

### RECOMMENDATION
Answer the question; change no code.  
There is no timeout for inactivity: an open, visible tab keeps its editing session for as long as it stays open.  
The tab signals the server every `10` seconds (`ENV_POLL_EDIT_HEARTBEAT_INTERVAL`, `10000` ms).  
A session whose last signal is older than twice that, `20` seconds, is stale; the sweep that releases stale sessions also runs every `20` seconds.  
So the session ends between `20` and `40` seconds after the last signal the server received.  
The message `Your poll is no longer being edited in this tab.` appears at the tab's next signal after that, when the server answers that the session is gone.  
The signals stop when the computer sleeps, the network drops, or the browser slows a hidden tab's timers; opening the poll for editing in another tab also ends this tab's session.  

### ACCEPTED RECOMMENDATION
Accepted 2026-12-15 02:58, as the only recommendation: answered, no file changed.  
To allow longer gaps, raise `ENV_POLL_EDIT_HEARTBEAT_INTERVAL`; the client's own `HEARTBEAT_INTERVAL_MS` in `manageCard.js` and `adminCard.js` is a separate constant of `10000` and would have to follow.  

## TWEAK95 No Emailed As Soon As You Invite Line  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

We decided the message:  
"Invitations are emailed as soon as you invite."  
can be removed.

### RECOMMENDATION
Remove `Invitations are emailed as soon as you invite.` from the Invitees panel of a poll whose voting is open.  
Keep `Invitations are emailed when voting starts.` for a poll that has not opened, since it says why nothing is sent yet.  

### ACCEPTED RECOMMENDATION
Accepted 2026-12-15 03:06, as the only recommendation.  
`invitationTimingText` in `manageCard.js` and `adminCard.js` returns no text for an open poll, and the `.invitees-timing` line is hidden while it is empty.  
One test was added to `client-admin-invitees.test.ts`; it was not run, as `Run Tests` is not ticked.  

## TWEAK96 Two Different Invitation Limits  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Refer to the image below and the 2 numbgeres circled in red:    

Is it expected that one place reads  
4 of 100  
below that it reads  
limit of 200?  
![alt text](image-76.png)

### RECOMMENDATION
Answer the question; change no code.  
Yes, it is expected: the two numbers are two different limits.  
`4 of 100` is this poll's own limit: 4 people invited of the 100 voters a private poll may have (`ENV_MAX_PRIVATE_POLL_VOTERS`, or the poll's voter limit).  
`200` is the creator's daily email limit: invitation and reminder emails in any rolling 24 hours, counted across all of their polls (`ENV_MAX_INVITATIONS_PER_DAY`).  
With 100 invitees at most on one poll, the daily limit is reached only by reminders or by inviting on several polls in one day.  

### ACCEPTED RECOMMENDATION
Accepted 2026-12-15 02:58, as the only recommendation: answered, no file changed.  
The sentence could say `your daily limit of 200 emails` to set the two apart; that wording change was not made, as the tweak only asks.  

## TWEAK97 Half The Space Between Icon And Row Name  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


The space between the icons and and setup-row-name can be reduced to 50% of what it is now.

### RECOMMENDATION
Move each row's name toward its icon by half of the space now seen between the icon's drawing and the name.  
Measured in headless Edge: the name starts `8px` after the icon's `32px` square, `6px` on a phone, and the box or ring is drawn `4.8px` inside that square, so the space seen is `12.8px`, `10.8px` on a phone.  

### ACCEPTED RECOMMENDATION
Accepted 2026-12-15 03:12, as the only recommendation.  
`.setup-row-head:has(> .setup-row-icon) > .setup-row-name` in `setup-checklist-m3.css` has `margin-inline-start:-6px`, and `-5px` on a phone.  
The space seen becomes `6.8px`, and `5.8px` on a phone; the tick's tail, which reaches further right above the name, ends about `2px` before it.  
The Go Live row and the Invitees row have an icon too, so they move alike; the values stay where they were.  
One test was changed in `client-setup-checklist.test.ts`; it was not run, as `Run Tests` is not ticked.  

## TWEAK98 Go To Button Reads Next Step  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

RFefer to this image:  
![alt text](image-78.png)  

The button that reads:  
"Go to: Title"  
Change to:  
"Next step: Title"  
and the same when "Title" is something else.

### RECOMMENDATION
Word the footer's button, shown while no row is open and a step is not Done, `Next Step: <short name>` in place of `Go to: <short name>`.  
Write `Step` with a capital, as the step's own button already reads `Next Step: Title`.  

### ACCEPTED RECOMMENDATION
Accepted 2026-12-15 03:14, as the only recommendation.  
`primaryStep` in `manageCard.js` and `adminCard.js` returns `Next Step: ` and the step's short name; its accessible name stays `Go to <step name>`, and it still opens the first row that is not Done without saving.  
`contracts/ui.md` C24 and C56 and `README.md` follow.  
Tests changed in `client-admin-wizard.test.ts` and `client-setup-checklist.test.ts`; none was run, as `Run Tests` is not ticked.  

## TWEAK99 Default Tag On A Changed Who Step  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
Refer to this image:  
![alt text](image-79.png) 

The line circled in red is the "Who" step with the setting "Only people you invite".  
The chip is "Default" yet the default for the "Who" step is  
"Everyone on CrowdPoll".  
The step was visited and set to "Only people you invite".  

Is this expected?
  
### RECOMMENDATION  
Answer the question; change no code.  
Yes, by the rule as it stands: the tag does not compare the value with the step's default value.  
`Default` means the step has not been confirmed: it was not left with its `Next Step` button, or closed by its own row.  
A step that was opened and changed, and then left by selecting another row, by `Cancel` or by `Finish later`, is not confirmed, so it keeps `Default` whatever its value.  
The poll in the image is a copy (`asdf Copy`): a copy takes the original's settings and starts with no step confirmed, which is why all five rows read `Default` with values that are not the defaults.  
The word is misleading there: it reads as if the value were the default one.  

### ACCEPTED RECOMMENDATION
Accepted 2026-12-15 03:19, as the only recommendation: answered, no file changed.  
Two changes would remove the confusion, neither made, as the tweak only asks: word the tag for what it means (for example `Not confirmed`), or let a copy start with the original's confirmed steps.  

## TWEAK100 A Copy Keeps The Confirmed Steps  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A followup to the previous TWEAK.  

Implement,  
"let a copy start with the original's confirmed steps. "

### RECOMMENDATION
Give a copy the steps its original had confirmed, in place of none.  
Count a poll that has gone live as having confirmed all five, since some live polls store none.  
Leave step 5, When, unconfirmed on the copy when the original had a start or an end: the copy's schedule is cleared, so its When is not what was confirmed.  

### ACCEPTED RECOMMENDATION
Accepted 2026-12-15 03:21, as the only recommendation.  
`copiedStepsSeen` in `src/polls/service.ts` works the list out, and `duplicatePoll` stores it as the copy's `setupStepsSeen`.  
A copy of a live poll with no schedule shows five ticks and can go live at once; a copy of a scheduled poll shows four and `Default` on When.  
The copy's list is never NULL, so it is still never discarded when an edit session ends.  
`data-model.md` follows.  
Tests changed in `polls-setup-progress.test.ts`; none was run, as `Run Tests` is not ticked.  

## TWEAK101 Tab Bar Dropdowns Use The Poll List Chevron  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The new Chevron icons you made for the Poll Management/Admin section  
is quite effective.  

So, on the main Tab Menu replace the existing chevrons with the new one as shown in the image below:  
![alt text](image-82.png)  
The size is 20px wide.  
Maintain the flipping animation.

### RECOMMENDATION
2026-12-15 09:48  
Draw the chevron of the Tab Bar's **Your Polls** and **Popular** dropdowns with the poll list's chevron drawing, 20px wide.  
Keep the `rotate(180deg)` transition, which is on `.tab-chevron` and does not depend on the drawing.  

### ACCEPTED RECOMMENDATION
2026-12-15 09:48  
The two chevrons in `index.html` and the one `pageTabBar.js` builds for the other pages now use the poll list's path, filled with `currentColor`.  
`.tab-chevron` is `20px` by `20px` in `tabs.css` (it was `16px`) and in the phone rule of `phone-m3.css` (it was `14px`).  
A negative `margin-block` (`-2px`, `-3px` on a phone) keeps the label's line as tall as before.  
The flip animation and its reduced-motion rule are unchanged.  
`tests/client-tab-bar-scroll.test.ts` checks the drawing and the size; it was not run, because `Run Tests` is not ticked.  

## TWEAK102 Query Form Toggle Uses The Poll List Chevron  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Followup to previous TWEAK101:  
same for Poll Admin "Collpase query form" dropdown:  
![alt text](image-83.png)

### RECOMMENDATION
2026-12-15 09:50  
Draw the chevron of the "Collapse query form" control with the poll list's chevron drawing, and turn it with a transition.  
Change the creator page's "Collapse search" control alike, because the two pages are twins.  

### ACCEPTED RECOMMENDATION
2026-12-15 09:50  
The control's chevron in `admin.html` and `manage.html` now uses the poll list's path, filled with `currentColor`.  
It still points up while the form is open and down while it is collapsed.  
Its box stays `24px` (`28px` on a phone), which draws the chevron about `20px` wide.  
`.admin-search-toggle svg` gained `transition:transform 150ms` in `admin-search-m3.css` and `manage-search-m3.css`, with `transition:none` under reduced motion; the control did not animate before.  
`tests/admin-search-assets.test.ts` checks the drawing and the transition; it was not run, because `Run Tests` is not ticked.  

## TWEAK103 Messages Above The Set-Up Rows  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Are there any messages that can be rendered in the location marked by the red rectangle in this screenshot?
![alt text](image-85.png)

### RECOMMENDATION
2026-12-15 10:01  
Answer the question; no code change is asked for.  

### ACCEPTED RECOMMENDATION
2026-12-15 10:01  
Yes: the card's status line (`.card-status-line`) is the first element of the card and is drawn in that place, as a light-green band, when it has a message.  
It is hidden while it is empty, so on a new poll the marked area is normally only the card's top padding.  
While the wizard is open it can show:  
- `Your poll is being edited.`, for a poll that has gone live, for as long as it is being edited (the administrator's page says `Your poll is being edited in this tab. Poll state: Setting up.`).  
- `Could not save.`, or the server's own reason, when "Save changes" fails; for example `This poll is no longer being edited in this tab.` or `Changes are already being reviewed. Try again shortly.`.  

On the read view the same line, in the same place, can show:  
- `Your poll is no longer being edited in this tab.`, after the edit session was lost.  
- The reason a poll could not be opened for editing: `This poll is currently being edited. Please try again shortly.`, `This poll is awaiting approval and cannot be edited.`, `This poll is hidden.`, `Changes are being reviewed. Try again shortly.` or `Your poll cannot be edited right now.`.  
- The message the server returns after "Go Live" or "Save changes", when it returns one.  

A new poll's own failures do not appear there: a failed "Next" or "Go Live" is shown in the notice beside the footer's buttons.  
The card's heading (the title, or `New poll`) also sits there, but it is not drawn; it is kept for screen readers.  
No code was changed.  

## TWEAK104 A New Poll Greets Its Creator  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A followup to the previouus TWEAK103  
When the user has just clicked "Create Poll",  
the card-status-line will display 
"This is your new poll. Complete the Steps below."

It goes away after 20 seconds.

### RECOMMENDATION
2026-12-15 10:22  
Show `This is your new poll. Complete the Steps below.` in `.card-status-line` when a poll has just been created, and remove it after 20 seconds.  

### ACCEPTED RECOMMENDATION
2026-12-15 10:22  
A poll made by CreatePoll (the button, a menu item or a `?create=1` link) opens its wizard with that message in the status line, on both pages.  
The message leaves after 20 seconds, or sooner when the wizard is left with Cancel or "Finish later".  
A draft opened again, a poll that replaces a discarded one, and a poll that has gone live do not show it.  
The wording and the 20 seconds are `NEW_POLL_STATUS` and `NEW_POLL_STATUS_MS` in `setupChecklist.js`; `statusPassingMs` there says how long any status stays.  
`contracts/ui.md` gained C59.  
`tests/client-setup-checklist.test.ts` and `tests/client-admin-wizard.test.ts` were updated and not run, because `Run Tests` is not ticked.  

## TWEAK105 Hide Previous On The First Step  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Rather than show a disabled "Previous" button,  
hide it.

### RECOMMENDATION
2026-12-15 10:34  
Hide the "Previous" button on the first step instead of showing it disabled.  

### ACCEPTED RECOMMENDATION
2026-12-15 10:34  
On step 1 the button is now `hidden` instead of `disabled`, in `manageCard.js` and `adminCard.js`; step 1 was the only place it was disabled.  
`setup-checklist-m3.css` gained `button.wizard-prev[hidden]{ display:none; }`, because the button's own `display` would otherwise show it.  
The step button stays at the right edge.  
`contracts/ui.md` C19 and `README.md` say so.  
`tests/client-admin-wizard.test.ts` and `tests/client-setup-checklist.test.ts` were updated and not run, because `Run Tests` is not ticked.  

## TWEAK106 Rename The Close Button  
[x] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  

Change this "Close" but to "

![alt text](image-86.png)

### CLARIFICATIONS
2026-12-15 10:36  
The requirement stops at `Change this "Close" but to "`: the new wording is missing.  
1. What should the button read in place of `Close`?  
2. Should its accessible name and tooltip change to the same words?  

Write the answer under the requirement; the tweak stays open until then.  

## TWEAK107 Status Line Text In Black  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
Change the font color of card-status-line BLACK.

### RECOMMENDATION
2026-12-15 10:36  
Write the text of `.card-status-line` with `--md-sys-color-on-surface`, which is black (`#000000`) in Light.  

### ACCEPTED RECOMMENDATION
2026-12-15 10:36  
`.poll-admin-card .card-status-line` now has `color:var(--md-sys-color-on-surface)` in `manage-card-m3.css` and `admin-card-m3.css`; it was the dark green `--crowdpoll-color-on-light-control`.  
The text is black in Light.  
In Dark the same token is white, because the line's ground there is `#1C211D` and black text could not be read on it.  
The ground is unchanged, and no Required pair of `devScripts/COLOR-CONTRAST.md` names this line.  
`tests/client-setup-checklist.test.ts` gained a check; it was not run, because `Run Tests` is not ticked.  

## TWEAK108 Cancel And Finish Later In The Light Tan  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Change the color of the "Cancel" and "Finish later" buttons to:  
--crowdpoll-color-alternate-control
--crowdpoll-color-on-alternate-control 

![alt text](image-87.png)

### RECOMMENDATION
2026-12-15 10:49  
Give the footer's "Cancel" and "Finish later" buttons the ground `--crowdpoll-color-alternate-control` and the text `--crowdpoll-color-on-alternate-control`.  

### ACCEPTED RECOMMENDATION
2026-12-15 10:49  
`.wizard-cancel` and `.wizard-finish-later` now share one rule in `manage-card-m3.css` and `admin-card-m3.css`: no border, the light tan ground and black text, at rest and on hover.  
"Cancel" was the medium tan, and "Finish later" was the pale green outlined button.  
The footer of a poll that has gone live uses the same "Cancel", so there it now has the same colour as "Save changes".  
`devScripts/COLOR-CONTRAST.md` names the two buttons on the light tan pair; the pair itself is unchanged (black on `#FFCD50`).  
`tests/client-admin-wizard.test.ts` was updated and not run, because `Run Tests` is not ticked.  

## TWEAK109 Copy Poll Link On The Who Row  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Move the "Copy poll link" button to the "Who" line.

![alt text](image-88.png)

### RECOMMENDATION
2026-12-15 10:53  
Move "Copy poll link" from under the rows to the end of the Who row's line on the read view.  
Put it beside the row's head, not inside it, because the head is itself a button.  

### ACCEPTED RECOMMENDATION
2026-12-15 10:53  
A row of the checklist may now carry its own control: `setupChecklist.js` draws a row's `action` in `span.setup-row-action`, after the head.  
`manageCard.js` and `adminCard.js` give the Who row the "Copy poll link" button, under the same condition as before (`canCopyLink` and a poll shared by link), and no longer put it under the rows.  
`setup-checklist-m3.css` lays such a row out as one line: the head takes the width that is left, and the button stands at the row's end.  
On a draft the button therefore comes after the row's status tag, not between the value and the tag.  
The wizard still has no "Copy poll link".  
`README.md` says where the button is.  
`tests/client-admin-wizard.test.ts` and `tests/phone-sheets.test.ts` were updated and not run, because `Run Tests` is not ticked.  

## TWEAK110 Where The Next Step Button Appears  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Regarding the "Next step:" button updated in TWEAK04  
I can't seem to duplicate the steps to make the button appear.  
How can I see it?

### RECOMMENDATION
2026-12-15 10:49  
Answer the question; no code change is asked for.  

### ACCEPTED RECOMMENDATION
2026-12-15 10:49  
The button appears in two places.  
1. At the foot of an open step: press CreatePoll, and step 1 shows `Next Step: Title` at its right; steps 2 to 4 show `Next Step: Choices`, `Next Step: How` and `Next Step: When`; step 5 shows `Finish set-up`. A poll that has gone live shows the same named buttons in its steps once a row is clicked, and a plain, unavailable `Next Step` on step 5.  
2. In the footer, beside "Cancel" and "Finish later", on a poll that has never gone live, only while no step is open and a step is still not Done: open a step, then click that step's own row heading to close it, and the footer shows `Next Step: ` followed by the first step that is not Done.  

It does not appear when all five steps are Done (the Go Live row takes over), on the read view of a draft (that shows "Complete all of the steps" in the Go Live row), or in the footer of a poll that has gone live (that has "Save changes").  
The label was `Next: Title` before TWEAK04, and the footer's wording was `Go to: <step>` until TWEAK98.  
No code was changed.  

## TWEAK111 New Poll Greeting Wording  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Change the card-status-line text:  
"This is your new poll. Complete the Steps below."  
To:  
"This is your new poll editor. Complete the steps below to set it up."

### RECOMMENDATION
2026-12-15 10:54  
Change the new poll's status line to `This is your new poll editor. Complete the steps below to set it up.`.  

### ACCEPTED RECOMMENDATION
2026-12-15 10:54  
`NEW_POLL_STATUS` in `setupChecklist.js` now reads `This is your new poll editor. Complete the steps below to set it up.`; both cards take it from there.  
It still leaves after 20 seconds.  
`contracts/ui.md` C59 has the new wording.  
`tests/client-setup-checklist.test.ts` and `tests/client-admin-wizard.test.ts` were updated and not run, because `Run Tests` is not ticked.  

## TWEAK112 Footer Next Step Button Drawn As The Arrow  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Change the "Next Step:..." rounded button that appears in the poll editor when no step is open:  
![alt text](image-90.png)  
to make the pointed style "Next Step:..." button that shows when a step is open:  
![alt text](image-91.png)

### RECOMMENDATION
2026-12-15 11:05  
Draw the footer's `Next Step: …` button, shown while no step is open, as the pointed button an open step shows.  

### ACCEPTED RECOMMENDATION
2026-12-15 11:05  
The footer's button now carries the class `wizard-next-step`, which the arrow's rules in `setup-checklist-m3.css` already cover for `.wizard-footer`; no style was added.  
It also has its text as its tooltip, like the step's own button.  
The change is in `primaryStep()` and `buildFooter()` of `manageCard.js` and `adminCard.js`.  
`contracts/ui.md` C24 says so.  
`tests/client-admin-wizard.test.ts` gained a check; it was not run, because `Run Tests` is not ticked.  

## TWEAK113 Finish Later Becomes Close Editor  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Change the text of the "Finish later" button on a Poll step editor from:  
![alt text](image-92.png)  
To:  
"Close Editor"

### RECOMMENDATION
2026-12-15 11:07  
Change the footer button's text from `Finish later` to `Close Editor`, with its tooltip and accessible name to match.  

### ACCEPTED RECOMMENDATION
2026-12-15 11:07  
The button reads `Close Editor` in `manageCard.js` and `adminCard.js`.  
Its tooltip is `Save and close the editor` and its accessible name `Save poll and close the editor: <title>`.  
It still saves the poll before closing, and its class `wizard-finish-later` is unchanged.  
`README.md`, `contracts/ui.md` and `quickstart.md` use the new wording; `spec.md` keeps the original.  
The tests' button texts were changed to match and not run, because `Run Tests` is not ticked.  

## TWEAK114 Close Editor Becomes Change Poll Editor  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Change:  
"Close Editor"  
to:  
"Change Poll Editor"

### RECOMMENDATION
2026-12-15 11:35  
Change the footer button's text from `Close Editor` to `Change Poll Editor`, as written.  

### ACCEPTED RECOMMENDATION
2026-12-15 11:35  
The button reads `Change Poll Editor` in `manageCard.js` and `adminCard.js`.  
Its tooltip (`Save and close the editor`) and accessible name (`Save poll and close the editor: <title>`) are unchanged, because the button still saves and closes.  
The wording was applied exactly as written; if `Close Poll Editor` was meant, the label is one string in each card file.  
`README.md`, `contracts/ui.md` and `quickstart.md` use the new wording.  
The tests' button texts were changed to match and not run, because `Run Tests` is not ticked.  

## TWEAK115 Card State Names The Next Step  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

When the card-state  
on the card-readonly-header  
reads "Poll setup incomplete"  
![  ](image-93.png)  
it will be more instructive to the creator to read:  
"Complete the STEPNAME setup below"  
where STEPNAME is the first step that does not have a green checkmark icon.  
![alt text](image-94.png)

### RECOMMENDATION
2026-12-15 11:40  
On the read view of a poll still being set up, replace `Poll setup incomplete` with `Complete the <step> setup below`, naming the first step that is not Done.  

### ACCEPTED RECOMMENDATION
2026-12-15 11:40  
`readOnlyStateWords()` in `manageCard.js` and `adminCard.js` writes the card's state: `Complete the Who setup below`, and likewise for Title, Choices, How and When.  
The step named is the first row without the green tick, so a row that reads Default, Needs input or Fix counts.  
When all five steps are Done and only Go Live is left, the card still reads `Poll setup incomplete`, because there is no step to name.  
The poll's row in the list and the Poll Query's state filter keep `Poll setup incomplete`.  
`contracts/ui.md` gained C60.  
`tests/client-setup-read-view.test.ts` and `tests/client-admin-creator.test.ts` were updated and not run, because `Run Tests` is not ticked.  

## TWEAK116 Tighter Invitees Panel  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-95.png)

### RECOMMENDATION
2026-12-15 11:44  
Apply the three notes of the image to the Invitees panel: remove the `Invite by email` text, halve the space between the Invite button and the timing line, and remove the thin line under that line.  

### ACCEPTED RECOMMENDATION
2026-12-15 11:44  
The `Invite by email` label is no longer drawn; the box keeps those words as its `aria-label`, in `manageCard.js` and `adminCard.js`.  
The timing line has `margin-top:-6px` (`-8px` on a phone), half of the panel's `12px` (`16px`) gap.  
The thin line was the top rule of the list of invitees, drawn although the list was empty; an empty list is now not displayed (`.invitee-list:empty`).  
With invitees in the list the rule is still drawn above the first one.  
The two style rules are in `setup-checklist-m3.css`.  
The now unused `.invitees-field-label` rules were left in the card and phone sheets, because other tests name them.  
`tests/client-admin-invitees.test.ts` and `tests/client-setup-checklist.test.ts` were updated and not run, because `Run Tests` is not ticked.  

## TWEAK117 Timing Line Beside The Invite Button  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Let's move the timing line text to the same row as the "Invite" button.

### RECOMMENDATION
2026-12-15 11:47  
Put the line that says when invitations are emailed on the Invite button's row, at its left, with the button at the right.  

### ACCEPTED RECOMMENDATION
2026-12-15 11:47  
`p.invitees-timing` is now the first child of `div.invitees-add-actions`, before the Invite button, in `manageCard.js` and `adminCard.js`.  
It takes the width the button leaves and wraps there when it is long, as with a start date in it.  
The `margin-top` rules TWEAK116 added for the line were removed from `setup-checklist-m3.css`, since the line no longer has a row of its own.  
The line is shown and hidden as before.  
`tests/client-setup-checklist.test.ts` was updated and not run, because `Run Tests` is not ticked.  

## TWEAK118 Button Reads Close Poll Editor  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
I made a mistake in TWEAK114  
"Change Poll Editor" button should have the text:  
"Close Poll Editor"

### RECOMMENDATION
2026-12-15 11:48  
Change the footer button's text from `Change Poll Editor` to `Close Poll Editor`.  

### ACCEPTED RECOMMENDATION
2026-12-15 11:48  
The button reads `Close Poll Editor` in `manageCard.js` and `adminCard.js`.  
Its tooltip (`Save and close the editor`) and accessible name are unchanged.  
`README.md`, `contracts/ui.md` and `quickstart.md` use the new wording.  
The tests' button texts were changed to match and not run, because `Run Tests` is not ticked.  

## TWEAK119 Any Row Can Be Opened  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Refer to this screenshot:  
![alt text](image-96.png)  

1. currently, in the state shown in the image,  
when the editor for all steps are closed,  
the only clickable rows are:  
- Who
- Title
- Choices 
These are the Steps that are complete, and the first Step that hasn't been setup.  

Change it so that any row is clickable,  
since now the user is guided to which steps are incomplete and so they can complete them in any order.

### RECOMMENDATION
2026-12-15 11:59  
Let every row of a poll being set up be opened, whatever the statuses of the rows above it.  

### ACCEPTED RECOMMENDATION
2026-12-15 11:59  
`reachable()` in `setupChecklist.js` now answers yes for every row, so no row is `aria-disabled` and the tooltip `Finish the steps above first.` is no longer shown.  
Both cards use that one rule, in the wizard and on the read view, so neither card file changed.  
A row opens whether or not another row is open.  
Opening a row from another row still does not mark the row that was open as Done; only its primary button or its own heading does.  
Go Live still needs all five steps Done, in the browser and on the server.  
This reverses FR-027's order rule: `contracts/ui.md` C17, `quickstart.md` and `README.md` say so; `spec.md` keeps the original.  
`tests/client-setup-checklist.test.ts` was updated and not run, because `Run Tests` is not ticked.  

## TWEAK120 Cancel And Close Under The Next Step Button  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

When all steps are closed,  
move the "Cancel" and "Close Poll Editor" button to a row beneath the "Next Step" button.
![alt text](image-97.png)

### RECOMMENDATION
2026-12-15 12:02  
When every row is closed and the footer shows `Next Step: …`, put that button on the footer's first line and "Cancel" and "Close Poll Editor" on the line under it, all at the right.  

### ACCEPTED RECOMMENDATION
2026-12-15 12:02  
Two rules in `setup-checklist-m3.css` do it with `order` and a full-width line each, only while `.wizard-footer-right` holds a `.wizard-next-step` button.  
The footer of an open step, the footer with all five steps Done, and a live poll's "Cancel" and "Save changes" keep one line.  
The buttons' order in the page is unchanged, so the keyboard still reaches "Cancel" and "Close Poll Editor" before "Next Step".  
`contracts/ui.md` C56 says so.  
`tests/client-setup-checklist.test.ts` gained two checks; it was not run, because `Run Tests` is not ticked.  

## TWEAK121 Invitees Panel Wording And Row Height  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Updates to the "Invite" step editor.  
Change "N of 100"  to "N of 100 per poll"  

Change "Invited Emails: N."  
to  
"Invitation Count: N."  

Change:  
Waiting 2  
To:  
Waiting: 2 
and for all the other counts that can be listed here.

Change the help text:  
"2 invitations are waiting. They are sent when voting starts; when your daily limit of 200 is reached, the rest follow the next day."  
To:  
"Waiting invitations are sent when voting starts. When your daily limit of 200 invitations across all polls is reached, the rest will follow the next day."  

REduce the margin/padding above and below the line that has:  
Email address   invitee-chip  kebab menu 
Reduce it to 25% of what it is now.  

![alt text](image-98.png)

### RECOMMENDATION
2026-12-15 12:20  
Apply the five changes to the Invitees panel as written: the capacity's `per poll`, `Invitation Count`, a colon after each count's name, the new waiting text, and a quarter of the space above and below an invitee's row.  

### ACCEPTED RECOMMENDATION
2026-12-15 12:20  
The capacity reads `N of 100 per poll`.  
The summary after inviting starts `Invitation Count: N.` in place of `Invited Emails: N.`.  
Each count's name ends with a colon: `Waiting: 2`, and likewise Sent, Delivered, Seen, Opened, Voted and Couldn't deliver.  
The waiting line reads `Waiting invitations are sent when voting starts. When your daily limit of 200 invitations across all polls is reached, the rest will follow the next day.`.  
With a start date it still names the date after `when voting starts`; a limit of 1 says `1 invitation`.  
The other waiting line, shown once voting has started and only the daily limit holds invitations back, is unchanged.  
An invitee's row has no minimum height and `1px` above and below (`2px` on a phone); its menu button keeps its size and reaches `4px` (`6px`) over the row's edges, so a row is about `34px` tall where it was `56px`.  
The wording is in `manageCard.js` and `adminCard.js`; the row's rules are in `setup-checklist-m3.css`.  
`tests/client-admin-invitees.test.ts`, `tests/client-invitee-status.test.ts` and `tests/client-setup-checklist.test.ts` were updated and not run, because `Run Tests` is not ticked.  

## TWEAK122 Empty Panel Under The Details View  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Is the empty panel at the bottom of this Details view expected:  
![alt text](image-99.png)

### RECOMMENDATION
2026-12-15 13:43  
No, the empty panel is not expected: it is a defect.  
The panel is the tab's empty-state card (`div.tab-empty-card`), the one that reads "No polls yet" on an empty tab.  
It was marked `hidden`, but its rule `.tab-empty-card:not(.is-plain){ display:flex; }` came after `.tab-empty-card[hidden]{ display:none; }` with the same weight, so the later rule won and the hidden card was drawn.  
It was blank because a hidden card has no headline or line filled in.  
It shows whenever the card is hidden without being a plain line, for example a poll opened in the Details view over a tab that lists no polls.  
Recommendation: put the `[hidden]` rule after the card's own display rule in `empty-tab-line-m3.css`.  

### ACCEPTED RECOMMENDATION
2026-12-15 13:43  
Answered: the empty panel is a defect, not expected.  
Moved `.tab-empty-card[hidden]{ display:none; }` after the `.tab-empty-card:not(.is-plain)` rule in `src/public/empty-tab-line-m3.css`, so a hidden card is no longer drawn.  
Added a test of the rule order to `tests/tab-bar-assets.test.ts`.  
Tests were not run (`Run Tests` is not ticked).  
No feature artifact needed a change.  

## TWEAK123 New Poll Status Line Wording  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


Change the card-status-line text:  
"This is your new poll editor. Complete the steps below to set it up."  
To:  
"This is your new poll. Use the Poll Editor Steps below to set it up." 

![alt text](image-100.png)

### RECOMMENDATION
2026-12-15 13:53  
Change `NEW_POLL_STATUS` in `setupChecklist.js` to "This is your new poll. Use the Poll Editor Steps below to set it up.".  
Both pages read the text from there, so one change covers the Manage and Admin cards.  

### ACCEPTED RECOMMENDATION
2026-12-15 13:53  
`NEW_POLL_STATUS` in `src/public/setupChecklist.js` now reads "This is your new poll. Use the Poll Editor Steps below to set it up.".  
Updated the expected text in `tests/client-admin-wizard.test.ts` and `tests/client-setup-checklist.test.ts`, and C59 in `contracts/ui.md`.  
Tests were not run (`Run Tests` is not ticked).  

## TWEAK124 When Step Without Question Lines  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I am further reducing the vertical height of the When Step.  
Here is the current layout:  
![alt text](image-101.png)  

Here is how we would like it:  
![alt text](image-102.png)

### RECOMMENDATION
2026-12-15 15:22  
The second picture differs from the first in one way: the lines "When does voting start?" and "When does voting end?" are gone, and each group's help button stands at the right end of its first option.  
Recommendation: stop drawing the two question lines, and give "Poll starts immediately" and "Poll has no end date" the help button, at the right end of the row.  
Each radio list keeps its question as its accessible name (`aria-label`), and each help button keeps its name, so assistive technology still announces the questions.  

### ACCEPTED RECOMMENDATION
2026-12-15 15:22  
`buildWhenStep` in `src/public/manageCard.js` and `src/public/adminCard.js` no longer draws `p.wizard-question`; `whenInfo` replaces `whenQuestion` and its button is passed to the first option of each group.  
`src/public/setup-checklist-m3.css` stretches the When step's option text across the row and puts the help button at its right end.  
Each group is about one line (roughly 28px) shorter.  
Updated the two tests in `tests/client-admin-wizard.test.ts` that looked for the question lines, and C48 in `contracts/ui.md`.  
Tests were not run (`Run Tests` is not ticked).  

## TWEAK125 Custom Tab Order In The Poll Editor Steps  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For the Poll Editor Steps,  
is it possible for us to specify the order of the tab stops  
that is not the sequential order they appear.   
We are trying to allow a poll to be setup by just entering values, selecting radio buttons with just hitting the minimum number of keys.

### RECOMMENDATION
2026-12-15 14:03  
Yes, the tab stops can follow an order other than the order on screen.  
There are three ways to do it.  
1. Positive `tabindex` values (`tabindex="1"`, `"2"`, …) set the order directly, but every numbered control is visited before all the others on the page, header and tab bar included, so it is fragile and is the one way accessibility guidance advises against.  
2. Putting the controls in the wanted order in the page's markup and placing them visually with CSS keeps `tabindex` out of it, but focus then jumps around the screen, which is hard to follow for anyone who watches the focus ring.  
3. Keeping the on-screen order and cutting the key presses instead: take the controls that are rarely needed out of the tab sequence (`tabindex="-1"`, still clickable), focus the step's first field when the step opens, and let `Enter` in a field press the step's primary button.  
Recommendation: way 3, because it reaches the stated goal (set up a poll with the fewest keys) without making the focus order differ from what is seen.  
A radio group is already one tab stop: `Tab` enters it and the arrow keys choose, so the radio buttons need no change.  
To have it built, write a tweak that lists, for each step, the controls to stop at and in which order, and the ones to skip.  

### ACCEPTED RECOMMENDATION
2026-12-15 14:03  
Answered only: a custom tab order is possible, and the recommended way is to keep the on-screen order and remove the stops that are not needed.  
No code, test or feature artifact was changed.  
Each step's present tab stops were not audited for this answer.  

## TWEAK126 Tab Order Follow-Up For The Title Step  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Followup to TWEAK125:  
I was going to go with Recommendation3,  

but as I was taking certain controls out of the sequence I realized that 
I needed more than that.  
For example, on the Title Step, after hitting Tab on the Subtitle field,  
we want to go to the "Next Step:..." button,  
but we still want the "Previous" button to be in the sequence.  
And the "More options" in the sequence.  

Question1: does Recommendation2 have advantages over Recommendation1 in this scenario?  

Question2: on the Title Step, when I press Enter on the Subtitle field,  
where does the focus go?

### RECOMMENDATION
2026-12-15 15:21  
Question 1: yes, Recommendation 2 is clearly the better of the two here.  
A positive `tabindex` does not mean "after the Subtitle": it means "before every unnumbered control on the whole page".  
Giving only "Next Step: …" `tabindex="1"` would make it the first stop on the page, ahead of the header, and `Tab` from the Subtitle would still go to "More options".  
To get Title, Subtitle, "Next Step: …" with Recommendation 1, all three must be numbered, and then they are visited before the header, the tab bar and every other card on the page.  
Recommendation 2 stays inside the step: the controls are written in the markup in the wanted order (Title, Subtitle, "Next Step: …", "Previous", "More options") and CSS draws them where they are now.  
Its cost is that a screen reader reads the controls in the markup's order, so "Next Step: …" is read before "More options", and that the step's markup must be rearranged in both card files for every step.  
Today the Title step's order is: Title, Subtitle, "More options" (and the notes when open), "Previous", "Next Step: …".  

Question 2: the focus goes nowhere.  
`Enter` on the Subtitle only removes the focus from the field (`subtitle.input.blur()`); no control has the focus afterwards.  
The next `Tab` normally continues from where the Subtitle was, so it lands on "More options", but that is the browser's choice, not the page's.  
`Enter` on the Title moves the focus to the Subtitle.  

Recommendation: make `Enter` on the Subtitle move the focus to "Next Step: …" (a second `Enter` then goes to the next step), and use Recommendation 2 only where `Tab` itself must skip ahead.  
That gives Title, `Enter`, Subtitle, `Enter`, `Enter` for the whole step without rearranging any markup.  

### ACCEPTED RECOMMENDATION
2026-12-15 15:21  
Answered only: Recommendation 2 has real advantages over Recommendation 1 in this scenario, and `Enter` on the Subtitle leaves the focus on no control.  
No code, test or feature artifact was changed.  
To have either change built, write it as a tweak.  

## TWEAK127 Next Step Clears The New Poll Message  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
When the card-status-line shows the message for 20 seconds:  
"This is your new poll. Use the Poll Editor Steps below to set it up."   
Also, remove it when a "Next step" button is clicked.

### RECOMMENDATION
2026-12-15 15:24  
Keep the 20 seconds, and also clear the message as soon as a "Next Step: …" button is pressed while it is showing.  
Only that message is cleared: any other status on the line is left alone.  

### ACCEPTED RECOMMENDATION
2026-12-15 15:24  
Added `dropGreeting()` to `src/public/manageCard.js` and `src/public/adminCard.js`: it empties `.card-status-line` when the line holds `NEW_POLL_STATUS`.  
Both "Next Step: …" actions of `primaryStep()` call it before they move on.  
"Previous", "Finish set-up", a row's own heading and "Close Poll Editor" do not clear it; the 20 seconds still do.  
Added a test to `tests/client-admin-wizard.test.ts` and updated C59 in `contracts/ui.md`.  
Tests were not run (`Run Tests` is not ticked).  

## TWEAK128 Shorter Closed Step Rows While Editing  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

On the Edit-mode , continuing to squeeze every pixel out of the vertical height,  
let's try removing 2px from the margin/padding above and below the step rows that aren't open,  
for all steps except the GoLive row, including the "Invite" row if it exists.  
The image below shows which space will be reduced:  
![alt text](image-103.png)

### RECOMMENDATION
2026-12-15 15:30  
While the poll editor is open, give every closed step row `padding-block:6px` in place of `8px`, and `min-height:36px` in place of `40px`.  
The minimum height has to drop with the padding, or the row would stay 40px tall.  
The Go Live row and the open row are left as they are; the Invitees row is a step row and gets the change.  
On a phone the rows stay as they are, because a row is a touch target of 48px there.  

### ACCEPTED RECOMMENDATION
2026-12-15 15:30  
Added `.poll-admin-card--new .setup-row:not(.is-open) > .setup-row-head{ min-height:36px; padding-block:6px; }` to `src/public/setup-checklist-m3.css`, inside `@media (min-width: 641px)`.  
`.poll-admin-card--new` is on the card only while its editor is open, so the read view is unchanged.  
Each closed row is 4px shorter: 16px less with four closed rows, 20px with the Invitees row.  
Added a test to `tests/client-setup-checklist.test.ts` and a sentence to C48 in `contracts/ui.md`.  
Tests were not run (`Run Tests` is not ticked).  

## TWEAK129 How To Specify Tab Order And Enter  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
Followup on TWEAK126, Recommendation2,  
how should I specify the order of Tabs,  
and what enter does on certain fields?

### RECOMMENDATION
2026-12-15 19:16  
Copy the form below into a new tweak, put each step's lines in the order you want, and change what follows `Enter:`.  
- The order of the lines is the `Tab` order; `Shift+Tab` goes the other way.  
- Write `skip` after a control that `Tab` should pass over; it can still be clicked.  
- `Enter:` takes `go to <control>` (moves the focus), `press <button>` (does what a click does), `new line` or `nothing`.  
- A step that you leave out keeps its present order.  

The form is filled in with the present order for a poll being set up, except where `Enter:` is marked `(suggested)`.  

```text
WHO
1. Chosen option (radio)            Enter: press Next Step (suggested; today: nothing)
2. ? of each option                 Enter: press it
3. More options                     Enter: press it
4. Next Step: Title                 Enter: press it

TITLE
1. Title                            Enter: go to Subtitle
2. Subtitle                         Enter: go to Next Step (suggested; today: leaves the field)
3. More options                     Enter: press it
4. Previous                         Enter: press it
5. Next Step: Choices               Enter: press it

CHOICES
1. Done (above the box)             Enter: press it
2. Choices box                      Enter: new line
                                    Ctrl+Enter: press Next Step (suggested; today: nothing)
3. Done (below the box)             Enter: press it
4. More options                     Enter: press it
5. Previous                         Enter: press it
6. Next Step: How                   Enter: press it

HOW
1. How many choices (radio)         Enter: go to Can voters change (suggested; today: nothing)
2. ? of its two options             Enter: press it
3. Can voters change (radio)        Enter: press Next Step (suggested; today: nothing)
4. ? of its two options             Enter: press it
5. Previous                         Enter: press it
6. Next Step: When                  Enter: press it

WHEN
1. Voting starts (radio)            Enter: go to Voting ends (suggested; today: nothing)
2. ? of Poll starts immediately     Enter: press it
3. Start date and time              Enter: go to Voting ends (suggested; today: the browser decides)
4. Voting ends (radio)              Enter: press Finish set-up (suggested; today: nothing)
5. ? of Poll has no end date        Enter: press it
6. End date and time                Enter: press Finish set-up (suggested; today: the browser decides)
7. ? of the time zone               Enter: press it
8. Previous                         Enter: press it
9. Finish set-up                    Enter: press it
```

What to know while filling it in:  
- A radio group is one stop: the arrow keys choose inside it, so its options are not listed one by one. A `?` of an option above the chosen one comes before the radio.  
- The Choices lines are for the open box; while the list is closed, one stop opens it with `Enter` or `Space`.  
- What "More options" opens comes right after that button, wherever you put it.  
- A date and time field has several stops of its own (year, month, day, and so on), which the browser sets.  
- The order is within a step: the other rows, "Cancel" and "Close Poll Editor" stay after the open step.  
- A button that is drawn low but reached early makes the focus ring jump; that is the cost of Recommendation 2 named in TWEAK126.  

Suggested order for every step: its fields, "Next Step: …", "More options", "Previous", then the `?` buttons.  
Rather than `skip`, put the `?` buttons last: with `skip`, someone who uses only the keyboard can not open the help.  

### ACCEPTED RECOMMENDATION
2026-12-15 19:16  
Answered only: the form above is how to specify the `Tab` order and what `Enter` does.  
The present order in it was read from the code of `src/public/manageCard.js`, not tried in a browser.  
No code, test or feature artifact was changed.  

## TWEAK130 Tab Order And Enter In The Steps  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

WHO
1. Chosen option (radio)            Enter: press Next Step (suggested; today: nothing)
4. Next Step: Title                 Enter: press it
3. More options                     Enter: press it
2. ? of each option                 Enter: press it

TITLE
1. Title                            Enter: go to Subtitle
2. Subtitle                         Enter: go to Next Step (suggested; today: leaves the field)
5. Next Step: Choices               Enter: press it
3. More options                     Enter: press it
4. Previous                         Enter: press it

CHOICES
2. Choices box                      Enter: new line
                                    Ctrl+Enter: press Next Step (suggested; today: nothing)
6. Next Step: How                   Enter: press it
5. Previous                         Enter: press it
4. More options                     Enter: press it
1. Done (above the box)             Enter: press it
3. Done (below the box)             Enter: press it

HOW
1. How many choices (radio)         Enter: go to Can voters change (suggested; today: nothing)
3. Can voters change (radio)        Enter: press Next Step (suggested; today: nothing)
6. Next Step: When                  Enter: press it
5. Previous                         Enter: press it
2. ? of its two options             Enter: press it
4. ? of its two options             Enter: press it

WHEN
1. Voting starts (radio)            Enter: go to Voting ends (suggested; today: nothing)
4. Voting ends (radio)              Enter: press Finish set-up (suggested; today: nothing)
9. Finish set-up                    Enter: press it
8. Previous                         Enter: press it
3. Start date and time              Enter: go to Voting ends (suggested; today: the browser decides)
6. End date and time                Enter: press Finish set-up (suggested; today: the browser decides)
2. ? of Poll starts immediately     Enter: press it
5. ? of Poll has no end date        Enter: press it
7. ? of the time zone               Enter: press it

### RECOMMENDATION
2026-12-15 19:31  
Give each step the `Tab` order of the list above, top line first, and the `Enter` actions as written, the suggested ones included.  
Do it with one shared key handler in `setupChecklist.js`, not by reordering the markup as Recommendation 2 of TWEAK126 had it.  
The `?` buttons and the date fields are inside the option rows, so CSS could not draw them in place if the markup put them last.  
The handler also keeps a screen reader's reading order the same as the order on screen.  

### ACCEPTED RECOMMENDATION
2026-12-15 19:31  
Added `wireKeys`, `tabStops` and `stepButton` to `src/public/setupChecklist.js`; `buildStepPanel` in `src/public/manageCard.js` and `src/public/adminCard.js` calls `wireKeys`.  
`Enter` on the Subtitle goes to the step's button; on the Admin page it no longer goes to Keywords when "More options" is open.  
`Ctrl+Enter` in the Choices box (`Cmd+Enter` on a Mac) presses the step's button.  
In the When step the two dates come after "Previous", as listed, so after choosing "Poll starts on" `Tab` goes to the end options, not to the start date.  
`Enter` on a date field's calendar icon now moves on; `Space` opens the calendar.  
Added three tests to `tests/client-admin-wizard.test.ts`, C61 to `contracts/ui.md` and a sentence to `README.md`.  
The order and `Enter` were tried on a small mock of the When step, not in a browser.  
Tests were not run (`Run Tests` is not ticked).  

## TWEAK131 Remove The Top Done From Choices  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Remove the top "Done" as shown in this image:  
![alt text](image-104.png)

### RECOMMENDATION
2026-12-15 19:32  
Remove the bar with "Done" above the Choices box, and keep the one under the box.  
The lower "Done" was shown on phones only, so it must now be shown at every width, or a wide screen would have none.  

### ACCEPTED RECOMMENDATION
2026-12-15 19:32  
`src/public/manageCard.js` and `src/public/adminCard.js` no longer put a "Done" bar above the Choices box.  
`.choices-done-row` in `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css` is now shown on wide screens too, with the tint of the removed bar.  
The notes and message editors keep their own "Done" bar.  
Updated `tests/client-admin-choices-field.test.ts`, `tests/m3-assets.test.ts` and `tests/client-admin-wizard.test.ts`, C61 and the new C62 in `contracts/ui.md`, and `README.md`.  
Tests were not run (`Run Tests` is not ticked).  

## TWEAK132 Setting Up Mark, First Sample  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I need 9 SVGs  
with text using the font style as the "GoLive" SVG,  
with the change that if there is more than one word,  
the words will be very close together  
as shown in this extremely ropugh mockup:   
![alt text](image-107.png)   

The font-color is:  
--crowdpoll-green  
A parallelgram shape should be used for the border.  
And the border color also:  
--crowdpoll-green  

Before I request all the SVGs,  
let's start with with the words
"SettingUp"  
so I can iterate to get it just right.

### RECOMMENDATION
2026-12-15 20:33  
Draw "SettingUp" from the committed Oswald 700 with the Go Live mark's scale and slant, in `--crowdpoll-green`, inside a parallelogram border of the same colour.  
Keep the two words nearly as close as two letters: 14 units between the words and 9 between letters, where a capital is 250 high.  
Make the border 20 units thick and the mark 450 high, so the tails of `g` and `p` clear the border; all nine marks can share that height.  
The one open choice is the border's slope: A follows the letters, B is steeper, as in the mockup.  

### ACCEPTED RECOMMENDATION
2026-12-15 20:33  
Added the two samples to this feature's folder: `state-mark-setting-up-a.svg` (recommended) and `state-mark-setting-up-b.svg`.  
`state-mark-setting-up-preview.png` shows both at 180px, 36px and 24px high.  
`state-mark.py` prints the mark for any words, from the project root: `python specs/20261210-220626-STREAMLINE-POLL-CREATION/state-mark.py "Setting Up"`; a slope such as `0.38` may follow.  
The inside of the border is transparent.  
The other eight marks are not made, and nothing on the site uses these files yet.  
There is nothing to test.  

## TWEAK133 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  




## TWEAK134 Where The Go Live Image Is  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Where is the GoLive png?

### RECOMMENDATION
2026-12-15 19:53  
The site uses no Go Live PNG: the mark is an SVG drawn by `goLiveMark()` in `src/public/setupChecklist.js`, from the constant `GO_LIVE_MARK`.  
The only PNG is a preview: `specs/20261210-220626-STREAMLINE-POLL-CREATION/golive-brand-mark-preview.png`, the mark at 120px, 32px and 24px high, and at 32px on the Dark ground.  
The SVG file is beside it: `golive-brand-mark-sample.svg`.  
How the mark is made is in `devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md`, section 4.  

### ACCEPTED RECOMMENDATION
2026-12-15 19:53  
Answered only: the preview PNG and the sample SVG are in this feature's folder, and the site draws the mark from code.  
No code, test or feature artifact was changed.  

## TWEAK135 Setting Up Mark, Rounded Corners  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Great.  
let's round two corners  
as mocked up in this image:  
![alt text](image-108.png)  

And then make the italicized slant match the left and right ends.

### RECOMMENDATION
2026-12-15 20:58  
The mockup is drawn on version B of TWEAK132, so continue from B, with its border slope of 0.38.  
Round the top left and bottom right corners with a large curve, radius 290 where the mark is 450 high, and keep the border as thick on the curves as on the straight sides.  
Slant the letters by 0.38 too, in place of 0.19, so they run parallel to the two ends.  

### ACCEPTED RECOMMENDATION
2026-12-15 20:58  
Added `state-mark-setting-up-2.svg` and `state-mark-setting-up-2-preview.png` (180px, 36px, 24px and 18px high) to this feature's folder.  
`state-mark.py` now draws this version; a corner radius may follow the words, such as `"Setting Up" 200`.  
The letters are now twice as slanted as the Go Live mark's.  
The samples A and B of TWEAK132 are kept, but the script no longer draws them.  
Nothing on the site uses these files yet, and there is nothing to test.  

## TWEAK136 Setting Up Mark, Thicker And Rounder  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I worked in the image editor to get the angles,  
and the rounded corners right.  
This image is close to what we have in mind.  
The rounded corners aren't quite right yet.  
I think the corners need to have a bigger radius than this image.  
The outline needs to be thicker as well.  
![alt text](image-110.png)   

Please generate an SVG of this rough mockup with the alterations mentioned.

### RECOMMENDATION
2026-12-15 21:23  
Take the angles, the proportions and the room around the letters from the mockup, measured in its pixels, and change the two things asked for.  
All sizes are for a mark 450 high.  
- Slope of the ends and the letters: 0.57 (the mockup's ends are about 0.58, its letters about 0.54).  
- Corner radius: 290, where the mockup's is about 165.  
- Outline: 42 thick, where the mockup's is about 30 and the last sample's was 20.  
- Letters: the capitals and the tails of `g` and `p` together stand in the middle, with 115 at each side.  

### ACCEPTED RECOMMENDATION
2026-12-15 21:23  
Added `state-mark-setting-up-3.svg` to this feature's folder.  
`state-mark-setting-up-3-preview.png` shows it at 180px, 36px, 24px and 18px high, and under it the same mark with a radius of 360, for comparison.  
`state-mark.py` now draws this version; a corner radius may follow the words, such as `"Setting Up" 360`.  
Nothing on the site uses these files yet, and there is nothing to test.  

## TWEAK137 Setting Up Mark, Lower And More Slanted Text  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Almost perfect.  
The image below shows the text barely above the bottom border.  
And uses the 360 corner radius.  
The last request I want to make is to give the italic letters a few degrees more slant.  
Keep the border the same.  
![alt text](image-111.png)

### RECOMMENDATION
2026-12-15 21:36  
Keep the border of the mockup exactly: the 360 corner radius, the 42 outline and the 0.57 ends.  
Lower the text until the tails of `g` and `p` are 8 units above the border, as measured in the mockup, where the mark is 450 high.  
Slant the letters 4 degrees more, from 29.7 to 33.7 degrees (0.667), turned about the middle of the capitals so the word stays where it is.  

### ACCEPTED RECOMMENDATION
2026-12-15 21:36  
Added `state-mark-setting-up-4.svg` and `state-mark-setting-up-4-preview.png` (180px, 36px, 24px and 18px high) to this feature's folder.  
The border's path is the same, number for number, as the 360 version of TWEAK136.  
`state-mark.py` now draws this version; `SLANT` is the letters' slant and `FOOT` the room under the tails.  
At 24px high the room under the tails is less than half a pixel, so the tails seem to touch the border there.  
Nothing on the site uses these files yet, and there is nothing to test.  

## TWEAK138 State Marks And New Layout For The Poll List  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
Okay, state-mark-setting-up-4.svg just needs a color change to:  
--crowdpoll-green-100-percent  

Generate a version for each of these:  
SettingUp  
Editing  
AwaitingApproval  
Rejected  
VotingNotStarted  
VotingStarted
VotingEnded
Hidden

And generate a version for  
"Live"  
that is the same as "GoLive".

These are going to be placed on the zebra-striped Poll List,  
whioch we be updated as mocked up in this image:  
![alt text](image-112.png)

1. the admin-result-open icon is resized down to 80%  
2. place the new "Live" icon under the admin-result-open icon  
3. position the chevron at the bottom of the row, in the column with 1. and 2.  
4. render the Subtitle under the Title, with very little line-spacing,  
and with the next smaller font than the Title  
5. render the Title on the top row, and spanning to the right border, with ellipsis if it all won't fit on one line  
6. place the appropriate new SVG on the same row as the Subtitle, right justified

The state mas to the new SVGs as follows:  

"INITIALIZED": "SettingUp"  
"EDITING": "Editing"  
"AWAITING APPROVAL": "AwaitingApproval"  
"REJECTED": "Rejected"  
"WAITING TO OPEN": "VotingNotStarted"  
"OPEN": "VotingStarted",
"CLOSED": "VotingEnded",
"ARCHIVED": "Hidden"

### RECOMMENDATION
2026-12-15 22:48  
Draw the eight state marks in `--crowdpoll-green-100-percent` and `Live` as the Go Live mark, from one generator.  
Put the marks in a new file, `stateMarks.js`, loaded by `/manage` and `/admin`, and lay the rows out as in `image-112.png`.  

### ACCEPTED RECOMMENDATION
2026-12-15 22:48  
`state-mark.py --all` writes nine SVG files (`state-mark-setting-up.svg` and the others) and `src/public/stateMarks.js`.  
`state-mark-setting-up.svg` is `state-mark-setting-up-4.svg` with only the colour changed.  
Each row: the View Poll icon at 80%, `Live` under it, the chevron at the bottom of the same column.  
The title has the top line to the right edge, with an ellipsis; the subtitle is close under it, one size smaller, with the state's mark at the right.  
The state's words left the row, as in the mockup; they are kept for screen readers.  
`Live` shows with the View Poll icon, so on a poll that is published and that the viewer can open.  
On the Dark scheme's grey rows the marks take the chevron's light green, because `--crowdpoll-green-100-percent` is hard to read there.  
Preview: `poll-list-marks-preview.png`.  
Tests written and updated, not run (`Run Tests` is empty).  

## TWEAK139 Choices Box Opens And Closes With The Focus  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
When the "Choices" field has focus,  
is it possible to automatically open the edit box?  
And when the user Tabs out, or the field loses focus anyh other way,  
the Edit Box closes automatically?  

If so, please implement.

### RECOMMENDATION
2026-12-15 22:59  
Yes, it is possible.  
Open the Choices box when the keyboard reaches it, and close it, keeping the text, when the focus leaves the field.  

### ACCEPTED RECOMMENDATION
2026-12-15 22:59  
`setupChecklist.js` has two new helpers, `openOnFocus` and `whenLeft`; both cards use them for the Choices field.  
When a click takes the focus away, the box closes after the click, so the button being pressed does not move.  
The box stays open while the focus is on `Done`, or when you switch to another window.  
`Done` now moves the focus to the step's button, because returning it to the box would open the box again.  
Opening the Choices step still puts the focus on its Next Step button, so the box is closed at first.  
Checked in headless Chrome on both cards with real key and mouse events.  
Tests written and updated, not run (`Run Tests` is empty).  

## TWEAK140 Filled State Marks And Poll List Row Order  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

My mistake with specifying the colors of the new SVGs.  
I overlooked the fact that the list rows alternate in color.  
So, to make them look good on both colors,  
render the SVGs using  
--crowdpoll-green-100-percent  
for the border and fill,  
and for the text use  
WHITE.  

![alt text](image-113.png)

And then some changes to the layout:  
![alt text](image-114.png)  
1. Live icon on top in the left column
2. admin-result-open icon under 1.  
3. bullets left justified in 2nd column 
4. chevron aligned with bottom of last line of text

### RECOMMENDATION
2026-12-15 23:15  
Fill the eight state marks with `--crowdpoll-green-100-percent` and make their letters white, on every row and in both schemes.  
Put `Live` first in the left column, the View Poll icon under it, the bullets at the text's left edge and the chevron level with the last line.  

### ACCEPTED RECOMMENDATION
2026-12-15 23:15  
Changed `state-mark.py` and wrote the eight state SVG files and `stateMarks.js` again; `Live` keeps its colours.  
The row styles of `/manage` and `/admin` follow `image-114.png`.  
The chevron's tip is level with the last line of text at every width; where the text is shorter than the left column, the bullets move down to meet it.  
On wide screens the first bullet of the row still has no dot, as before.  
Preview: `poll-list-marks-preview.png`.  
Tests updated, not run (`Run Tests` is empty).  

## TWEAK141 Clearer State Marks And Four-Part Poll List Rows  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The state marks needed some work because we found they were a bit diofficult to read when scaled down.  
So we iterated on them in Libre Draw.  
Here is what we came up with:  
![alt text](image-116.png)  

Now, all corners are rounded on the parallelogram.  
The letter spacing is increased.  
The slant of the letters is less than the slant of the shape.  
Please regenerate the state brand SVGs with these new specifications.

We also rearranged the Poll List layout again.  
![alt text](image-118.png)  

We have identified four main components of the admin-result-row/manage-result-row:

1. ICON COLUMN: admin-result-row-icon-column/manage-result-row-icon-column
2. CONTENT: admin-result-row-content/manage-result-row-content
3. HEADING: admin-result-row-heading/manage-result-row-heading
4. CONTROLS: admin-result-row-controls/manage-result-row-controls

1. The padding-left of the 1. column can be reduced by 2px.  
The "Live" SVG needs to have the text 50% larger, while reducing the padding within the icon.  
The "Live" icon will be at the top of the column, aligned on the bottom with the 3. heading row.  
The result-open icon will be scaled down to 80% of what it is now.  

2. The content column will contain the Subtitle, if it exists, follow by the current bulletted items with the bullets left justified.  
The Subtitler will have an ellipsis iof it can not fit on one line.  
The content column height will grow as necessary.  

3. The heading row will first render the state SVG. It will have padding-right that equals the padding-left of the 1. icon column.  
Then in the remaining space to the left, the title will be rendered on one line with ellipsis if necessary.  

4. The controls column will currently contains just the chevron (up or down) at the top of the column with 32px padding-top.  
It will have the same padding-right as the 1. icon column.

### RECOMMENDATION
2026-12-16 11:02  
Draw the marks again from the measurements of `image-116.png` and the settings in `state-brandmark-shapes.odg`.  
Build each row as a grid of the four named parts, placed as in `image-118.png`.  

### ACCEPTED RECOMMENDATION
2026-12-16 11:02  
The marks: Oswald Medium, letter spacing as in the drawing, letters slanted 21.3°, the shape 38°, all corners rounded by 1/6 of the height.  
`Live`: letters 50% larger and less padding; it is 22px high in the row.  
The parts are `admin-result-row-heading`, `-content`, `-icon-column` and `-controls` on `/admin`, and `manage-result-row-…` on `/manage`.  
The row's left and right padding is 6px (8px less 2px).  
The result-open icon went from 43px to 34px.  
The chevron's 32px is measured from the inside of the row's top padding, past the heading, as the picture shows.  
Preview: `poll-list-marks-preview.png`.  
Tests updated, not run (`Run Tests` is empty).  

## TWEAK142 Screening Rejection Message Says To Try Again  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
Revise the Acceptable Screening rejection message, to add the suffix,  
", as necessary and try again."

To this:
Acceptability Screening rejected this poll for unacceptable language (N terms). Please revise the title...... and choices, as necessary and try again.

### RECOMMENDATION
2026-12-16 11:08  
End the message built in `src/polls/screening.ts` with `and choices, as necessary and try again.`  

### ACCEPTED RECOMMENDATION
2026-12-16 11:08  
Changed the one place that builds the message, so every rejection by the screening says it.  
A poll already rejected keeps its stored message until it is screened again.  
Tests updated, not run (`Run Tests` is empty).  

## TWEAK143 No Extra Padding Over The Row Chevron  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
A followup to TWEAK141,  
I realized that the chevron already appears padded since it is 48px high.  
So remove any other explicit padding.

### RECOMMENDATION
2026-12-16 11:12  
Remove the controls column's `padding-top:32px` and start the column under the heading row.  

### ACCEPTED RECOMMENDATION
2026-12-16 11:12  
The controls column has no padding; the only room over the chevron is the empty part of its own drawing.  
The column starts under the heading, because at the row's top the chevron would lie on the state's mark.  
Tests updated, not run (`Run Tests` is empty).  

## TWEAK144 Larger Result-Open Icon Again  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

It looks like we better revert the 80% caling we did on the result-open icon.

### RECOMMENDATION
2026-12-16 11:18  
Undo the 80% of TWEAK141: the result-open icon goes from 34px back to 43px.  

### ACCEPTED RECOMMENDATION
2026-12-16 11:18  
The icon is 43px in a 44px target, centred in the icon column, 4px under the heading.  
The first 80%, of TWEAK138 (54px to 43px), stays.  
Tests updated, not run (`Run Tests` is empty).  

## TWEAK145 Result-Open Icon At 38px  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Still not quite right.  
Let's try 38X for the result-open icon.

### RECOMMENDATION
2026-12-16 11:19  
Read `38X` as 38px and make the result-open icon that size.  

### ACCEPTED RECOMMENDATION
2026-12-16 11:19  
The icon is 38px (it was 43px) in a 40px target, centred in the icon column, 4px under the heading.  
Tests updated, not run (`Run Tests` is empty).  

## TWEAK146 When The Live Icon Shows For A User  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


Provide the logic for determing when the "Live" icon appears for a specific poll  
on the Poll List of one user,  
but not another user for the same poll.  
Both users are admins.  
For example, the poll 65435576  
Not for this user:    
![alt text](image-119.png)  
but for this user:  
![alt text](image-120.png)   

I did a hard refrehs to be sure.

### RECOMMENDATION
2026-12-16 11:26  
Answer the question; no code change was asked for.  

### ACCEPTED RECOMMENDATION
2026-12-16 11:26  
`Live` shows exactly when the View Poll icon does: when the signed-in user may open the poll's card (`canWatch`, from `mayWatchMany` in `src/polls/access.ts`).  
All four must be true: the user may view polls (an administrator always may); the poll is published; the user is not banned from it; the user can reach it.  
Everyone can reach a public poll.  
An `Invitation Only` poll is reached only by its creator and by the email addresses invited to it.  
Any other private poll is reached by its creator and by users who opened its link, voted in it or were invited.  
Being an administrator does not count as reaching a private poll.  
Poll 65435576 is `Invitation only` and `devadmin02` created it, so `devadmin02` sees `Live`; the other administrator is not its creator, and is either not invited or banned.  
No code, test or document was changed.  

## TWEAK147 Live Icon On Every Poll That Has Gone Live  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Show the "Live" icon if the Poll has "Go Live" clicked successfully.  
Since, if the row appears in the Poll List, the user has edit permissions.  
And since, clicking "Live" will go to the Poll Admin/Manage for that poll, just like clicking other parts of the row.  
The "Live" iocon isn't an  indicator of whether the user can vote in the poll, but an indicator fo whether they can edit it.

### RECOMMENDATION
2026-12-16 11:40  
Decide `Live` from the poll's state instead of from `canWatch`.  

### ACCEPTED RECOMMENDATION
2026-12-16 11:40  
`Live` shows when voting has not started yet, has started or has ended, for every user whose list holds the poll.  
A poll being edited counts by its state before the edit.  
It does not show while the first Go Live is being approved, nor on a rejected or a hidden poll.  
The View Poll icon still shows only to a user who may open the poll.  
A click on `Live` opens the row, as anywhere else on it; on phones the View Poll icon's tap area no longer covers the bottom of `Live`.  
Tests updated, not run (`Run Tests` is empty).  

## TWEAK148 Closer Lines In Dialog Text  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Change line-height of modal-text to:  
calc(var(--md-sys-typescale-body-medium-line-height)*.75)

### RECOMMENDATION
2026-12-16 11:58  
Set the line height asked for in both rules that set it for `.modal-text`.  

### ACCEPTED RECOMMENDATION
2026-12-16 11:58  
Dialogs with a headline (`discard-dialog-m3.css`): 20px to 15px, and 25px to 18.75px on phones.  
The plain message box (`tabs-modal-m3.css`): 14.4px to 15px, and 18px to 18.75px on phones.  
Bold headings inside an info dialog keep their own line height.  
Tests updated, not run (`Run Tests` is empty).  

## TWEAK149 Screening Message Still Without Its Suffix  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
A followup to TWEAK142:  
I creatred a new poll with an unacceptable title.  

The message doesn't have the suffix:  
![alt text](image-121.png)

### RECOMMENDATION
2026-12-16 12:04  
Restart the development server; the code already has the suffix.  

### ACCEPTED RECOMMENDATION
2026-12-16 12:04  
The server on port 8080 was started on 2026-12-15 at 19:32 with `tsx src/server.ts`, which does not reload changed files.  
`src/polls/screening.ts` was changed on 2026-12-16 at 11:08, so that server still builds the old message.  
After a restart, a newly screened poll gets the suffix; a poll already rejected keeps its stored message until it is screened again.  
The server was not restarted by this tweak, and no code, test or document was changed.  

## TWEAK150 No Default Tag On A Visited Step  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

New logic for determining when a Poll Steps shown "Default".  
If the Step Edit panel has been visited, the Poll Steps should no longer show "Default".  


![alt text](image-122.png)

### RECOMMENDATION
2026-12-16 12:12  
Remember which steps have been opened, and leave the `Default` tag off their rows.  

### ACCEPTED RECOMMENDATION
2026-12-16 12:12  
A row loses its `Default` tag as soon as its step's panel opens, and does not get it back when another row is opened or the editor is closed.  
Its red box stays until the step is Done, so a visited step does not count as Done by itself.  
`Needs input` and `Fix` are unchanged.  
The visited steps are kept by the card in the page, not in the database: after a page reload, a step that was opened but not Done reads `Default` again.  
Tests updated, not run (`Run Tests` is empty).  

## TWEAK151 Next Step Wording On The Card  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

When the card-state-value is:  
"Complete the STEPNAME setup below"  
change it to:  
"Next: Complete the STEPNAME step below"

![alt text](image-124.png)

### RECOMMENDATION
2026-12-16 12:16  
Change the words in `readOnlyStateWords()` of both cards.  

### ACCEPTED RECOMMENDATION
2026-12-16 12:16  
The card of a poll being set up reads `Next: Complete the Title step below`, and likewise for Who, Choices, How and When.  
Tests updated, not run (`Run Tests` is empty).  

## TWEAK152 Step Name In Quotes On The Card  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Followup to the previous TWEAK.  
Put the STEPNAME in double quotes: "STEPNAME"

### RECOMMENDATION
2026-12-16 12:17  
Put the step's name in double quotes in `readOnlyStateWords()` of both cards.  

### ACCEPTED RECOMMENDATION
2026-12-16 12:17  
The card reads `Next: Complete the "Title" step below`, and likewise for the other steps.  
Tests updated, not run (`Run Tests` is empty).  

## TWEAK153 Next In Capitals On The Card  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Followup again to the previous TWEAK:  
NEXT: complete the "STEPNAME" step below

### RECOMMENDATION
2026-12-16 12:18  
Change the words in `readOnlyStateWords()` of both cards.  

### ACCEPTED RECOMMENDATION
2026-12-16 12:18  
The card reads `NEXT: complete the "Title" step below`, and likewise for the other steps.  
Tests updated, not run (`Run Tests` is empty).  

## TWEAK154 One Card for Reading and Editing a Poll  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

We have been working towards making the Poll non-edit mode, and the editor mode  
almost identical.  
Now we are ready to integrate them into a unified interface that handles both non-edit and editor modes seamlessly.  
  
Here is the current non-edit mode:  
![alt text](image-125.png)   
  
Here is the current editor mode:  
![alt text](image-128.png)  

To integrate them:    
When a Step row is clicked, open the Step editor in place,  
as shown here for the CHoices Step.  
![alt text](image-127.png)  

Notice, in the mockup,  
the Step editor, now has a row at the bottom with "Cancel" and "OK" buttons.  
"Cancel" reverts the changes made, and "OK" does what the "Close Poll Editor" button did previously.  
Both buttons close the Editor for that step.  

The user can still click another Step row. That will save the changes made on the current step.  
The user can also click "Close" or the "X" icon. That will also save the changes made on a Step, if there is one open in Editor mode.  

### RECOMMENDATION
2026-12-16 12:54  
Draw the card with one routine, whether or not a step is open, and put `Cancel` and `OK` in a green row at the foot of the open step, as in `image-127.png`.  
Save the open step when another row, `Close` or the `X` is pressed.  
On a poll that has gone live, keep the changes in the card while moving between rows and send them together, because one save can send the poll to be reviewed and ends the editing.  

### ACCEPTED RECOMMENDATION
2026-12-16 12:54  
The card now looks the same with and without an open step, and the old row with `Cancel`, `Close Poll Editor` and `Save changes` is gone.  
`Cancel` takes back what is not saved, after asking `Discard changes?`, and closes the step.  
`OK` saves the step, marks it Done when it is valid, and closes it; `Finish set-up` and a press on the open row's own head do the same.  
A press on another row saves the open step and opens the other one, without marking the first one Done.  
`Close` and the `X` save the open step and close the card, also without marking it Done; so do the poll's own row in the list and, on a phone, `Escape`, Back and a tap outside the card.  
`Duplicate`, `Delete poll` and the state buttons save the open step first and then act.  
On a poll that has gone live, moving to another row sends nothing; `OK`, `Close` or the `X` sends every change in one request, and `Cancel` takes back every change not yet sent.  
What cannot be saved, such as a repeated choice, asks `Discard changes?` when the card is closed; a save that fails keeps the step open and says so.  
On a poll just created and never saved, `Cancel` closes the step but keeps the poll open, and closing the card then discards the poll.  
The `Invitees` row saves its invitations itself, so it has no `Cancel` and `OK` unless something else is unsaved.  
On a wide screen a closed row no longer loses 4px of height while a step is open, and on a phone the buttons are no longer pinned to the bottom edge.  
Both pages were tried in headless Chrome against a stand-in server; no test suite was run, because `Run Tests` is empty.  

## TWEAK155 Green Line, Button Width And New Poll Message  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Looks great!
Now, we are going to make minor tweaks to the new interface.  

![alt text](image-130.png)  
1. give this border the same thinkk green line that is at the top of the Step editor.  
2. Make the "OK" button about the same size as the "Cancel" button.  
3. Change the message at the top for a new poll, to:  
This is your new poll. Proceed through every step below to set it up.  

### RECOMMENDATION
2026-12-16 13:00  
Draw the line above `Cancel` and `OK` in the same green as the thin line under the open row's head, give both buttons one width, and change the new poll's message.  

### ACCEPTED RECOMMENDATION
2026-12-16 13:00  
The line above `Cancel` and `OK` is now `1px` of `--crowdpoll-color-on-light-control`, as under the open row's head.  
"thinkk" was read as "thin", because the arrow in `image-130.png` starts at that thin line.  
`Cancel` and `OK` are both at least `88px` wide, on every screen width.  
A new poll's message now reads `This is your new poll. Proceed through every step below to set it up.`  
The changes are in `setup-checklist-m3.css` and `setupChecklist.js`, which both pages share.  
The tests were updated but not run, because `Run Tests` is empty.  

## TWEAK156 Closing A New Poll Scrolls To It  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

When the user clicks "Close" on a newly created Poll,  
the Poll List should scroll to the top so the new poll is in view.  

### RECOMMENDATION
2026-12-16 13:03  
When the card of a poll just created is closed, scroll the page to its top, where the new poll is the first row of the list.  

### ACCEPTED RECOMMENDATION
2026-12-16 13:03  
Closing the card of a newly created poll now scrolls the page to the top, with the new poll's row in view and focused.  
It happens for `Close`, the `X`, the poll's own row and, on a phone, `Escape`, Back and a tap outside the card.  
It happens the first time the card is closed; after that the poll behaves like any other, and closing it leaves the page where it is.  
On a phone the browser put the page back to its old place after the card closed, so `cardDialog.js` turns that off while the card is open.  
The changes are in `manageList.js`, `adminList.js` and `cardDialog.js`.  
One test was added for each page; they were not run, because `Run Tests` is empty.  

## TWEAK157 No Default For How Many Choices  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The "How many choices may a voter select?" setting will no longer have a default.  
The user MUST choose one of the two to complete the step.   

![alt text](image-131.png)  

### RECOMMENDATION
2026-12-16 13:12  
Start a new poll with neither option chosen, keep the How step not complete until one is, and make the server refuse Go Live without it.  

### ACCEPTED RECOMMENDATION
2026-12-16 13:12  
On a new poll neither `One choice` nor `One or more choices` is chosen.  
The How row reads `Choices per voter not chosen yet` with the tag `Needs input`.  
Left unanswered, it shows `Fix` and `Choose how many choices a voter may select.`; it is Done only once one is chosen.  
The server also refuses to publish such a poll (`409 setup-incomplete`, step 4 missing).  
Migration `029-choice-mode-unset` also clears the old default on polls that never went live and have not passed How, so their creators are asked too.  
A copy of a poll keeps the original's choice.  
Opening How now puts the keyboard focus on this first question; it went to the second one.  
`populate-poll.ts` relied on the default and now sets `Single-Choice Poll` itself.  
`Can voters change their vote?` keeps its default.  
Tests were added and updated; they were not run, because `Run Tests` is empty.  

## TWEAK158 Go Live Counts As The Next Step  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
When determining the next step the user must complete,  
also include those steps that have the green circle icon.  
i.e., the "Go Live" step.  

### RECOMMENDATION
2026-12-16 13:14  
When every other step is Done, name `Go Live` as the next step at the top of the card.  

### ACCEPTED RECOMMENDATION
2026-12-16 13:14  
With all five steps Done, the top of the card now reads `NEXT: complete the "Go Live" step below`.  
It read `Poll setup incomplete` before.  
It is the same on the read view and while the poll is edited.  
The poll's row in the list keeps its own words.  
The change is in `cardWords()` in `manageCard.js` and `adminCard.js`.  
Two tests were updated; they were not run, because `Run Tests` is empty.  

## TWEAK159 Next Step Choices Focuses The Choices Row  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A followup to TWEAK129.  

When the "Next Step: Choices" button has focus:  
![alt text](image-133.png)  

and the user clicks.  
focus goes to the Who row.  
![alt text](image-134.png)  

Let's make it go to the "Choices" row.  

The remaining "Next Step" button seem to work as expected.  

### RECOMMENDATION
2026-12-16 13:31  
Put the focus in the Choices box when the Choices step opens, as the other steps do with their first field.  

### ACCEPTED RECOMMENDATION
2026-12-16 13:31  
`Next Step: Choices` now moves the focus into the Choices row, to its box, which opens ready for typing.  
The closed box was not counted as a field, so the focus fell back to the card's first row, Who.  
The same holds when the step is reached with `Previous`, by pressing its row, or with `Enter`.  
`Done` still closes the box and moves the focus to `Next Step: How`.  
The change is in `renderWizard()` in `manageCard.js` and `adminCard.js`.  
One test was added; it was not run, because `Run Tests` is empty.  

## TWEAK160 Focus Lost On Each Sweep  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Here's something I didn't think of:  

When a row in the non-edit mode has focus,  
![alt text](image-137.png)  

on the next sweep, the focus is lost.  
![alt text](image-138.png)  

Hitting "tab" then goes to "Duplicate Poll" icon.  

I don't know if there is anything else that could be lost by the sweep.  

Please give me some suggestions of how to alleviate this, with pros and cons.  

### RECOMMENDATION
2026-12-16 13:39  
Each sweep throws the open card away and draws it again, even when nothing changed, so whatever was focused on it is gone.  
Tried in a browser on `/manage` and `/admin`, a sweep loses, on a card that is not being edited:  
- the focus, on any control of the card: every row, `Go Live`, the icons, the ⋮ button, `Delete poll`, `Close`, the `X`;  
- selected text, for example a name being copied;  
- a click, when the sweep lands between pressing and releasing the button.  

It does not lose an open ⋮ menu, the focus on a row of the poll list, or anything while a step is being edited.  

**Option A (recommended)**: redraw only when something changed, and then put the focus back on the same control.  
- Pros: with no change, which is nearly every sweep, nothing at all is lost; with a change, the focus still survives; less work for the browser.  
- Cons: the check must cover everything the card shows, or the card could show old values; on a real change, selected text and a click in progress are still lost.  

**Option B**: keep redrawing on every sweep, and only put the focus back on the same control.  
- Pros: the smallest change; no risk of old values on the card.  
- Cons: selected text and clicks in progress are still lost on every sweep; a screen reader may read the control out again each time.  

**Option C**: update only the parts of the card whose values changed, and leave the rest in place.  
- Pros: nothing is lost, even on a real change, unless the control itself goes away.  
- Cons: by far the largest change, to all of the card's drawing code on both pages; the most to test and the most likely to leave a part out of date.  

**Option D**: do not redraw the card while something on it has the focus.  
- Pros: simple; the focus and a click in progress are safe.  
- Cons: a card left focused shows old values, such as the vote count or `Being approved`, for as long as it stays so; on phones the open card nearly always has the focus, so it would hardly ever update.  

### ACCEPTED RECOMMENDATION
2026-12-16 13:51  
Option A: the card is redrawn only when something on it has changed, and the focus then goes back to the same control.  
With no change, the sweep leaves the card alone, so the focus, selected text and a click in progress are all kept.  
The seconds counted while a poll is being approved are updated on their own.  
After a real change, the focus returns to the same row, icon or button, also when the poll's title changed.  
When that control is gone or can not be used, the focus goes to the card's `X`.  
On a real change, selected text and a click in progress are still lost.  
The changes are in `manageCard.js`, `adminCard.js` (`cardSource()`, `update()`) and `setupChecklist.js` (`keepFocus()`).  
One test was added for both pages; it was not run, because `Run Tests` is empty.  

## TWEAK161 Why Edit Mode Keeps The Focus  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Another question related to TWEAK160.  
When a Step is open in Edit mode,  
what is done differently to avoid the problem?  

### RECOMMENDATION
2026-12-16 13:43  
Question only: no change is needed for edit mode.  
While a step is open, the sweep leaves that card alone, so nothing on it is redrawn and nothing is lost.  

### ACCEPTED RECOMMENDATION
2026-12-16 13:43  
Answered only; no code, test or feature artifact was changed.  
The sweep still runs and still updates the poll list, but `updateOpenCard()` in `manageList.js` and `adminList.js` stops at once when the card is being edited.  
When the list itself is put in order, the row being edited stays in place, and if it has to move, the focus and the caret are put back (`syncChildren()`).  
The card redraws itself only when the user does something, such as opening another step, and then sets the focus itself (`renderWizard()`).  
The cost is that the card shows the values from when the editing began: in a browser, its `Voter Count` stayed at 3 while the list row went to 99, and it became 99 after `Cancel`.  
That is acceptable for the short time a step is open, but not for a card that is only being read, which is why TWEAK160 does not recommend Option D, the same approach.  

## TWEAK162 Space Above The Query Form  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Give 8px of padding above the Admin Query form header,  
as shown by the red line in this screenshot:  

![alt text](image-140.png)  

### RECOMMENDATION
2026-12-16 13:56  
Add 8px above the query form's yellow bar in the phone layout, where it touches the line under the tabs.  

### ACCEPTED RECOMMENDATION
2026-12-16 13:56  
There are now 8px between the line under the tabs and the yellow `Collapse query form` bar.  
There was no space before.  
It is the same when the form is collapsed.  
The wide layout is unchanged: its bar is plain text with space of its own.  
The change is in `phone-admin-m3.css`, and in its twin `phone-manage-m3.css`.  
One test was updated; it was not run, because `Run Tests` is empty.  

## TWEAK163 Yellow Buttons 32px High  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For phone and non-phone devices, all viewport widths:  

For every clickable button in the Poll Admin/Manage interface  
that is this color:  
  --crowdpoll-color-alternate-control
  --crowdpoll-color-on-alternate-control  
and is less than 32px in height (not click region but actual button height appearance)   : 
make them 32px high.


Also, mnake the "Previous" and "Next Step:..." pointed end buttons,  
32px high.  

### RECOMMENDATION
2026-12-16 14:06  
Draw every yellow button of the poll card 32px high at every width, and the pointed `Previous` and `Next Step` buttons with them.  

### ACCEPTED RECOMMENDATION
2026-12-16 14:06  
These buttons are now 32px high on phones and on wider screens: `Copy poll link`, `Cancel`, `OK`, `Close`, `Start voting`, `End voting`, `Hide poll`, `Delete poll` and `Invite`.  
They were 21px to 28px high before.  
`Previous` and `Next Step` are 32px high too; they were 28px.  
`Re-attempt screening` shares the state buttons' rule, so it is also 32px.  
The notes editor's `B`, `I` and `U` turn yellow when they are on, so they are now at least 32px high.  
Yellow buttons that were already taller, such as `Run query` (48px), are unchanged.  
Text buttons without a yellow fill keep their height.  
Tests were updated; they were not run, because `Run Tests` is empty.  

## TWEAK164 Query Form Edge To Edge On Phones  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Some tweaks to the Admin Query interface: 

For phones devices:  
![alt text](image-141.png)  

1. When the query form is collapsed,  
give it the same square corner bottom to the header,  
as it has when expended.  

2. eliminate the margin/padding on the left and right of the query form.  

### RECOMMENDATION
2026-12-16 14:15  
On phones, keep the yellow bar's bottom corners square when the form is collapsed, and let the bar and the form reach both edges of the screen.  

### ACCEPTED RECOMMENDATION
2026-12-16 14:15  
1. The yellow bar has the same shape collapsed as expanded: round corners at the top, square corners at the bottom.  
2. The bar and the form now reach both edges of the screen, as the list of polls under them does.  
The space inside the form, between its edge and its fields, is unchanged.  
The wide layout is unchanged.  
The changes are in `phone-admin-m3.css`, and in its twin `phone-manage-m3.css`.  
Tests were updated; they were not run, because `Run Tests` is empty.  

## TWEAK165 Larger Help Icons  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

It looks like the (?) help dialog icons should be 50-% larger than they currently are.  
![alt text](image-142.png)  

### RECOMMENDATION
2026-12-16 14:17  
Draw every `?` help icon of the poll card 50% larger, at every width, without making its row taller.  

### ACCEPTED RECOMMENDATION
2026-12-16 14:17  
The `?` help icons are 50% larger: the drawing went from 20px to 30px, and its button from 24px to 36px.  
This applies to every step, on phones and on wider screens.  
The rows keep their height, and the area that takes a tap is as large as before or larger.  
The changes are in `manage-card-m3.css` and `phone-manage-m3.css`, and in their twins for `/admin`.  
Tests were updated; they were not run, because `Run Tests` is empty.  

## TWEAK166 Even Space Around Run Query On Phones  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
on phones,  
on the Admin Query form,  
reduce the padding above the "Run query" button,  
to match the padding below it. 

![alt text](image-143.png)  

This applies to the button at the top of the form and the button at the bottom of the form.  

### RECOMMENDATION
2026-12-16 14:21  
On phones, give both `Run query` buttons the same 9px above and below.  

### ACCEPTED RECOMMENDATION
2026-12-16 14:21  
The top `Run query` button now has 9px above it, the same as below it; it had 20px.  
The bottom button already had 9px above it, and the larger space (20px) was below it, so that space is now 9px.  
The wide layout is unchanged.  
The change is in `phone-admin-m3.css`, and in its twin `phone-manage-m3.css`.  
One test was updated; it was not run, because `Run Tests` is empty.  

## TWEAK167 Click A Step Below Wording  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

On the Admin/Manage non-edit poll card,  
when a poll is Live,  
change the text in the header from:  
"Click a setting below to make a change"  
to: 
"Click a step below to make a change"  

### RECOMMENDATION
2026-12-16 14:26  
Change the line in the header of a Live poll's card to `Click a step below to make a change`.  

### ACCEPTED RECOMMENDATION
2026-12-16 14:26  
The header of a Live poll's card now reads `Click a step below to make a change`, on `/manage` and `/admin`.  
The change is in `manageCard.js` and `adminCard.js`.  
One test was updated; it was not run, because `Run Tests` is empty.  

## TWEAK168 Reset Query Fields On One Line  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

On phone devices:  

on the Admin query form 

Render the "Reset query fields" text on one line.  
This will allow the "Run query" button to be reduced to 32 pixels high. 

Here is how it looks currently:  
![alt text](image-144.png)  

This applies to the buttons on top of the form and on bottom.  

### RECOMMENDATION
2026-12-16 14:28  
On phones, put `Reset query fields` on one line and draw `Run query` 32px high, at the top and the bottom of the form.  

### ACCEPTED RECOMMENDATION
2026-12-16 14:28  
On phones, `Reset query fields` is now on one line, with its X after it.  
`Run query` is now 32px high; it was 48px.  
This applies to the buttons at the top and at the bottom of the form.  
Both still take a tap up to 8px outside their edges, so the area to tap is 48px high.  
The wide layout is unchanged.  
The change is in `phone-admin-m3.css`, and in its twin `phone-manage-m3.css`.  
One test was updated; it was not run, because `Run Tests` is empty.  

## TWEAK169 Keep The Card Open After Go Live  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

When a poll is setup and the only step that remains is "Go Live"  

![alt text](image-145.png)  

After it is clicked,   
do not close the non-edit Poll Card.  
Keep focus on the "Go Live" row.  

### RECOMMENDATION
2026-12-16 14:32  
Leave the card open after `Go Live`, as it already is after `OK` and `Cancel`, and put the focus on the `Go Live` row.  

### ACCEPTED RECOMMENDATION
2026-12-16 14:32  
After `Go Live` is clicked, the poll's card stays open and shows the poll's new state.  
Only the phone layout closed it before.  
The focus stays on the `Go Live` row, on phones and on wider screens; on wider screens it used to jump to another row.  
The server's message, such as one about a review, is shown on the card; on phones it was a snackbar.  
The changes are in `manageCard.js`, `manageList.js`, their twins for `/admin`, `setupChecklist.js` and `setup-checklist-m3.css`.  
Tests were updated; they were not run, because `Run Tests` is empty.  

## TWEAK170 Page Head Spacing On Phones  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Refer to this image:  
![alt text](image-146.png) 

The screenshot on top is phone device.  
The screenshot on the bottom is a wider screen device.  

1. Reduce the padding above the "CreatePoll" button on phone devices to match that on non-phone.  

2. Ensure that there is a couple pixels of padding above the glow for a Tab item on phone devices as there is for non-phone.  

### RECOMMENDATION
2026-12-16 14:52  
Give the head of the page the same spacing on phones as on wider screens: 10px above `CreatePoll`, and 4px between it and the tabs.  

### ACCEPTED RECOMMENDATION
2026-12-16 14:52  
1. On phones there are now 10px above the `CreatePoll` button, as on wider screens; there were 22px.  
2. On phones the glow of a tab now starts 4px below the button, as on wider screens; it overlapped the button by 6px.  
The first change also applies to `/manage`, which has the same button and no tabs.  
The changes are in `phone-admin-m3.css`, and in its twin `phone-manage-m3.css`.  
Tests were updated; they were not run, because `Run Tests` is empty.  

## TWEAK171 Phone Query Form Layout On Wider Screens  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For Admin users  

The "Poll Query" form has been laid out very nicely on phone devices.  
None of that work has been applied to the non-phone interface yet.  

Currently, here is what it looks like on phones:  
![alt text](image-147.png)  

![alt text](image-148.png)  

Currently, here is what it looks like on wider screens:  
![alt text](image-149.png)  

The instruction is simple to give,  
though not as simple to implement maybe.  

Make the non-phone interface look  like the phone interface.  
It is very compact yet readable.  

### RECOMMENDATION
2026-12-16 15:04  
Give the wider layout the phone's query form: the same yellow bar, the same compact rows and the same small text, in sizes that suit its 420px column.  

### ACCEPTED RECOMMENDATION
2026-12-16 15:04  
On wider screens the `Poll Query` form now looks like the phone's.  
The `Collapse query form` control is the yellow bar on top of the form, with round corners at the top and square ones at the bottom.  
The fields are 40px high, and were 56px; the rows are 8px apart, and were 16px.  
`Run query` is 32px high, and was 48px.  
The radio buttons and checkboxes are closer together, and the two checkboxes stand in two columns, so their text fits on one line.  
The form keeps the width of the poll cards, 420px, and is centred; on phones it reaches both edges of the screen.  
The phone layout is unchanged.  
The changes are in `admin-search-m3.css`, and in its twin `manage-search-m3.css`.  
Tests were updated; they were not run, because `Run Tests` is empty.  

## TWEAK172 How To Turn On Email Events  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Explain how I turn on the Email Events.  

### RECOMMENDATION
2026-12-16 17:19  
A question: it is answered here, and no code changes.  

### ACCEPTED RECOMMENDATION
2026-12-16 17:19  
Email events are off until Terraform has an AWS key of its own; the code is already in place.  
1. Merge this feature into `main` and push it: production is released from `main`, which does not have it yet.  
2. In AWS, create an IAM user for Terraform that may manage the SES configuration set and the SNS topic, and make an access key for it.  
3. Put the key in `C:\crowdPoll\main\infra\secrets.auto.tfvars`, as `aws_admin_access_key_id` and `aws_admin_secret_access_key`.  
4. If the sending user's IAM policy names its resources, add the configuration set `crowdpoll-invitations` in `ca-central-1` to it.  
5. In `C:\crowdPoll\main`, set `DIGITALOCEAN_TOKEN`, then run `terraform -chdir=infra init`, `plan` and `apply`.  
6. Run `npm run deploy`.  
7. Run `terraform -chdir=infra apply -replace="aws_sns_topic_subscription.email_events[0]"` once, so that SNS asks the running app to confirm.  
8. Check in the SNS console that the subscription reads `Confirmed`, then invite a real address on a live poll.  
Run Terraform only in `C:\crowdPoll\main`: the state file `terraform.tfstate` is there and not in `poll-management`, where `apply` would try to create the whole hosting again.  
In development no report arrives; `npm run email-event -- <pid> <address> delivered` (or `opened`, `bounced`, `complaint`) records one.  

## TWEAK173 Console Access For The Terraform User  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

2. In AWS, create an IAM user for Terraform that may manage the SES configuration set and the SNS topic, and make an access key for it.   

![alt text](image-151.png)  

Does this user need access to AWS Console  

### RECOMMENDATION
2026-12-16 17:32  
A question: it is answered here, and no code changes.  

### ACCEPTED RECOMMENDATION
2026-12-16 17:32  
No: leave `Provide user access to the AWS Management Console` unticked.  
Terraform signs in with an access key only, so the user needs no console password.  
The access key is made after the user exists: open the user, then `Security credentials`, then `Create access key`.  
The secret is shown only once, so copy it straight into `C:\crowdPoll\main\infra\secrets.auto.tfvars`.  

## TWEAK174 Use Case For The Access Key  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Is the Use-case important?  

![alt text](image-152.png)  

### RECOMMENDATION
2026-12-16 17:37  
A question: it is answered here, and no code changes.  

### ACCEPTED RECOMMENDATION
2026-12-16 17:37  
No: the use case only changes the advice AWS shows on the next page.  
The access key is the same whichever one is chosen, and what it may do comes from the user's policy.  
`Application running outside AWS` or `Other` fits Terraform on this computer.  

## TWEAK175 Sending User's Policy For Email Events  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

4. If the sending user's IAM policy names its resources, add the configuration set `crowdpoll-invitations` in `ca-central-1` to it.

Is there something I need to add here?  

![alt text](image-153.png)  

### RECOMMENDATION
2026-12-16 18:39  
A question: it is answered here, and no code changes.  

### ACCEPTED RECOMMENDATION
2026-12-16 18:39  
Nothing is added on this page itself: the answer is inside the policy `sesSendEmail`, which the screenshot does not show.  
Open it with the `+` beside its name and look at `Resource`.  
If `Resource` is `"*"`, nothing needs to be added.  
If `Resource` lists ARNs, add `arn:aws:ses:ca-central-1:<account id>:configuration-set/crowdpoll-invitations` to the list, and keep what is there.  

## TWEAK176 Sending Policy With The Configuration Set  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Please update the JSON:  
```
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "SendAsCrowdPollOnly",
            "Effect": "Allow",
            "Action": [
                "ses:SendEmail",
                "ses:SendRawEmail"
            ],
            "Resource": "arn:aws:ses:ca-central-1:442426892613:identity/mail.crowdpoll.vote",
            "Condition": {
                "StringLike": {
                    "ses:FromAddress": [
                        "no-reply@mail.crowdpoll.vote",
                        "*<no-reply@mail.crowdpoll.vote>"
                    ]
                }
            }
        }
    ]
}
```

### RECOMMENDATION
2026-12-16 18:59  
Add the configuration set to `Resource`, and change nothing else.  

### ACCEPTED RECOMMENDATION
2026-12-16 18:59  
The policy `sesSendEmail` names one resource, so the configuration set is added beside it; no code changes.  
The actions and the `ses:FromAddress` condition stay as they were.  
The developer saves it in the AWS console; nothing was changed in AWS from here.  

```json
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "SendAsCrowdPollOnly",
            "Effect": "Allow",
            "Action": [
                "ses:SendEmail",
                "ses:SendRawEmail"
            ],
            "Resource": [
                "arn:aws:ses:ca-central-1:442426892613:identity/mail.crowdpoll.vote",
                "arn:aws:ses:ca-central-1:442426892613:configuration-set/crowdpoll-invitations"
            ],
            "Condition": {
                "StringLike": {
                    "ses:FromAddress": [
                        "no-reply@mail.crowdpoll.vote",
                        "*<no-reply@mail.crowdpoll.vote>"
                    ]
                }
            }
        }
    ]
}
```

## TWEAK177 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK178 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK179 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK180 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK181 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK182 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK183 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK184 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK185 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK186 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK187 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  
