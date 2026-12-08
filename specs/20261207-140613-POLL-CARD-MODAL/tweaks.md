# Overview: `specs/20261207-140613-POLL-CARD-MODAL`

## Document History

| Record | Value |
|---|---|
| Feature directory | `specs/20261207-140613-POLL-CARD-MODAL` |
| Tweak file created | 2026-12-08 10:08 |
| Last updated | 2026-12-08 11:47 |

Legend: `[ ]` open · `[X]` Resolved · `[-]` Resolved (manually)  
(or accepted as-is) by the developer.
Tick `Ready for Implementation` when a tweak is written and may be implemented; leave it empty (the default) while you are still writing it.
Tick `Run Tests` to have this tweak's automated tests written and run; leave it empty (the default) to postpone the run.

"Next" always returns the first `[ ]` item below whose `Ready for Implementation` box is ticked.
"New" adds an empty tweak, numbered after the highest TWEAK in this file, at the end; "New 3" adds three (at most 5).

The developer is expected to create the individual tweak requirements in this file, and then run the `/speckit-tweak` command to have the AI implement them, one at a time.  
Each tweak requirement initially carries an empty checkbox; tick it when the item is resolved or consciously accepted.  


# Tweaks

## TWEAK01 Close X And Close Button On Read-Only Card  
[ ] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All devices  
all user types  

For the Poll Card in non-edit mode  
add an "X" icon and a "Close" button:  
![alt text](image-1.png)

The "X" icon will be the same as found in the hamburger menu:  
![alt text](image.png)  

The "Close" button will be the same styles as the "Save" button  
on the Poll Card edit-mode:  
![alt text](image-2.png)

### RECOMMENDATION

- `src/public/manageCard.js`, `src/public/adminCard.js`:
  - in `buildReadOnlyHeader`, add a `card-close` X button as the last of `.card-actions` (after the ⋮ trigger), with the hamburger menu's X SVG (`M6 6l12 12M18 6L6 18`), `aria-label`/`title` "Close poll: title";  
  - in `renderReadOnly`, end the card with a `card-readonly-footer` holding a "Close" button (`btn-header-ghost card-close-btn`, `aria-label` "Close poll: title");  
  - both call a new `deps.onClose(current)`.
- `src/public/manageList.js`, `src/public/adminList.js`: `deps.onClose` closes an open actions menu, closes the card (`closeResult`: the dialog on a phone, the row's panel on a wider screen) and focuses the poll's row.
- `src/public/manage-card-m3.css`, `src/public/admin-card-m3.css`:
  - `.card-close` is a 30px circle like `.avatar-menu .avatar-menu-close` (light control, on-light control);  
  - `.card-close-btn` joins the `.wizard-save` rule (alternate control, on-alternate control, no border);  
  - `.card-readonly-footer` puts the button at the bottom right.
- Tests (`tests/client-card-dialog.test.ts`, both pages): the X and Close close the read-only card in the dialog on a phone and the row's panel on a wide screen, with the focus on the row; the edit face shows neither.
  Written, not run (Run Tests not ticked).
- Artifacts: `contracts/ui.md` C5 (dismissals) and C7 (Close row); `spec.md` an FR for the Close controls; `tasks.md` a new task line.

2026-12-08 10:58

### ACCEPTED RECOMMENDATION

- `src/public/manageCard.js`, `src/public/adminCard.js`: new `closeX()` (a `.card-close` button with the site menu's X SVG, appended after the ⋮ trigger in `.card-actions`) and `closeFooter()` (a `.card-readonly-footer` with a "Close" `.btn-header-ghost.card-close-btn`, the card's last child in `renderReadOnly`);  
  both have `aria-label` "Close poll: title" and call `deps.onClose(current)`.
- `src/public/manageList.js`, `src/public/adminList.js`: `deps.onClose` → new `closeFromCard(pid)`, which closes an open actions menu, runs `closeResult()` (the dialog, popping its history entry, on a phone; the row's panel otherwise) and focuses the row.
- `src/public/manage-card-m3.css`, `src/public/admin-card-m3.css`: `.card-close-btn` uses the `.wizard-save` colours (alternate control / on-alternate control, no border);  
  `.card-close` copies `.avatar-menu .avatar-menu-close` (30px circle, light control / on-light control, 18px icon);  
  `.card-readonly-footer` right-aligns the button.
  No new colour pairs, so `COLOR-CONTRAST.md` is unchanged.
- Tests in `tests/client-card-dialog.test.ts`, for both /admin and /manage:
  - "closes the read-only card with its X and its Close button, in the dialog and in the row, giving the focus back to its row";  
  - "shows no X or Close on the editing face".
  Tests postponed (Run Tests not ticked); these 4 cases were written but not run, so this tweak hasn't been checked by a test run.
  `npx tsc --noEmit` passes.
- Artifacts: `spec.md` FR-035 added, FR-032 now references it;  
  `contracts/ui.md` C5a added and a C7 row for X / Close;  
  `quickstart.md` check 3 has a new line;  
  `tasks.md` T055 added.

2026-12-08 10:59

## TWEAK02 Full Summary Before Go Live  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For all devices  
all user types  

When a poll has not yet "Go Live"  
the Poll Summary text does not include all the settings:  
![alt text](image-4.png)  

Yet, when no settings have changed,  
but after the "Go Live" button is clicked,  
the Poll Summary now has all the settings:  
![alt text](image-5.png)  

The Poll Summary text should reflect all the settings that have been configured for the poll  
even if the poll has not yet gone live,  
and even if the setting are not complete.

### RECOMMENDATION

Cause: `buildSummary` (`manageCard.js`, `adminCard.js`) adds the keywords, choices, add-choices / order, colours, how-to-vote and when-to-vote lines only for steps in `answered`.
A poll still in setup gets `answered` from the last Save in this page (`wizardSaved`), or `[]` after a reload, so steps never "Next"-ed (here 5 and 6) have no line, even though the poll holds their settings.
After Go Live the poll is read by `pollAnswers()`, with every step answered.

- **Option A (recommended): every line on both faces.**
  `buildSummary` stops gating lines by `answered`; a line shows whenever its setting has something to say (choices only when there are real choices, not the default "Choice 1 / Choice 2").
  In the editor, a part still becomes a link only once its step is answered (`summaryPart` unchanged).
  - Pros: one rule everywhere, matching "all devices" and "even if the settings are not complete";
    the editor's summary and the read-only face say the same thing.
  - Cons: the editor's summary no longer grows step by step, as it was designed to (VOTING-FACE-INSTRUCTIONS); for a new poll it shows the default how/when lines from the start.
- **Option B: the read-only face only.**
  `readOnlyAnswers()` marks steps 1–6 answered for a poll in setup; the editor keeps its growing summary.
  - Pros: smallest change; the editor's step-by-step behaviour is untouched.
  - Cons: the editor's summary and the read-only face differ for the same poll.

Either way:
- Tests in `tests/client-admin-wizard.test.ts`: a poll in setup, saved after Step 3 and after a reload, shows the how and when lines on its read-only face (Option A: also in the editor's summary).
  Written, not run (Run Tests not ticked).
- Artifacts: `spec.md` (new FR-036), `tasks.md` (T056).

2026-12-08 11:24

### ACCEPTED RECOMMENDATION

Option A, chosen by the developer.

- `src/public/manageCard.js`, `src/public/adminCard.js` (`buildSummary`): the keywords, choices, add-choices / entered-order, colours, how-to-vote and when-to-vote lines no longer depend on `s.answered`;
  each shows whenever its setting has something to say (choices once there are real choices; add-choices, order, colours and keywords only when set, as before).
  The how-to-vote and when-to-vote lines are always shown.
  Links in the editor are still gated by `answered` (`summaryPart`, untouched); the phone editor's title-only summary is unchanged.
- Tests in `tests/client-admin-wizard.test.ts`, new `describe` "the Settings Summary of a poll still being set up":
  - "says how and when to vote in the editor before Steps 5 and 6 are answered";  
  - "shows every setting on the read-only face after a Save at Step 3, and again after a reload".
  Tests postponed (Run Tests not ticked); they were written but not run, so this tweak hasn't been checked by a test run.
  `npx tsc --noEmit` passes.
  Existing tests that expect a line to be missing before its step is answered may need updating when the suite runs.
- Artifacts: `spec.md` FR-036 added (FR-032 now references it);
  `tasks.md` T056 added.
- This reverses the earlier design in VOTING-FACE-INSTRUCTIONS (the summary grew step by step), so `designDocs/` may need the same change.

2026-12-08 11:29

## TWEAK03 Pull To Refresh With The Card Dialog Open  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I discovered a side-effect of making the 
Poll Management/Poll administration 
Poll Card  
a modal dialog  
is that on a phone,  
the user can not swipe up to refresh the browser page.  

Is this something that can be addressed?  
If not, the user can still use Refresh from the browser's menu.

### RECOMMENDATION

Cause: `src/public/card-dialog-m3.css` gives `.card-dialog` `overscroll-behavior:contain`.
The dialog covers the screen below the header, so a pull-down starts inside it, and `contain` stops that pull at the dialog's top from passing on to the browser, which is what pull-to-refresh needs.
`html.card-dialog-open{overflow:hidden}` (the page lock) does not by itself block pull-to-refresh in Chrome.

- **Option A (recommended): let the dialog's pull at its top reach the browser.**
  In `card-dialog-m3.css`, drop `overscroll-behavior:contain` from `.card-dialog` (keep `overflow-y:auto` and the page lock).
  A pull-down with the card scrolled to its top then refreshes the page, as on the page without the dialog; the reload drops the dialog's history mark (C6), so the list comes back with the card closed.
  - Pros: one CSS line; the browser's own gesture, no script.
  - Cons: can't be checked in jsdom, only on a phone;
    with `contain` gone, a scroll past the card's end passes to the page, which the page lock keeps still;
    iOS Safari's support for pull-to-refresh under the lock is less certain than Chrome's.
- **Option B: accept as-is.**
  Pull-to-refresh works once the card is closed; with it open, the browser menu's Refresh still works.
  - Pros: no change.
  - Cons: the gesture the user expects does nothing while a card is open.

Tests (Option A): in `tests/client-card-dialog.test.ts`, a stylesheet check that `.card-dialog` sets no `overscroll-behavior` (the dialog's rule in `card-dialog-m3.css`).
Written, not run (Run Tests not ticked); a manual check on a phone (Chrome Android, iOS Safari) goes into `quickstart.md` check 3.
Artifacts (Option A): `tasks.md` T057; `research.md` the page lock note; `quickstart.md` check 3.

2026-12-08 11:43

### ACCEPTED RECOMMENDATION

Option A, chosen by the developer.

- `src/public/card-dialog-m3.css`: `overscroll-behavior:contain` removed from `.card-dialog`, so a pull down at the card's top passes on to the browser and pull-to-refresh works with the dialog open;
  the page lock (`html.card-dialog-open{overflow:hidden}`) and the dialog's `overflow-y:auto` are unchanged.
- Test in `tests/client-card-dialog.test.ts`, new `describe` "pull-to-refresh with the dialog open": "lets a pull at the dialog's top pass on to the browser: the dialog's rule sets no overscroll-behavior".
  Tests postponed (Run Tests not ticked); it was written but not run, so this tweak hasn't been checked by a test run.
  The gesture itself can only be checked on a phone, in `quickstart.md` check 3.
- Artifacts: `research.md` R6 (pull-to-refresh note);
  `tasks.md` T009's `.card-dialog` rule no longer lists `overscroll-behavior:contain`, and T057 was added;
  `quickstart.md` check 3 has a new line for Chrome on Android and Safari on iOS.

2026-12-08 11:47

## TWEAK04 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK05 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK06 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  
