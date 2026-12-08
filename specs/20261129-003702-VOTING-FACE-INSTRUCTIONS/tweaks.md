# Overview: `specs/20261129-003702-VOTING-FACE-INSTRUCTIONS`

## Document History

| Record | Value |
|---|---|
| Feature directory | `specs/20261129-003702-VOTING-FACE-INSTRUCTIONS` |
| Tweak file created | 2026-11-29 18:48 |
| Last updated | 2026-12-07 19:32 |

Legend: `[ ]` open · `[X]` Resolved · `[-]` Resolved (manually)  
(or accepted as-is) by the developer.
Tick `Run Tests` to have this tweak's automated tests written and run; leave it empty (the default) to postpone the run.

"Next" always returns the first `[ ]` item below.

The developer is expected to create the individual tweak requirements in this file, and then run the `/speckit-tweak` command to have the AI implement them, one at a time.  
Each tweak requirement initially carries an empty checkbox; tick it when the item is resolved or consciously accepted.  


# Tweaks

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
Today the menu items read "Duplicate Poll", "Copy Poll Link" and "Delete Poll", and their tooltips (also the icon buttons' on a wide card) "Duplicate poll: title", "Copy link to poll: title", "Delete poll: title".  
The wizard's Publish is blocked until all six steps were visited, the Title is set, there are enough choices with no duplicate, and the dates are valid (Start before End, End in the future);  
which steps were visited is kept only while the page is open, so a saved draft reopened later counts only Step 1 as visited.  

1. The tooltips keep the poll's title after the colon?  
   - A (recommended). Yes: "Duplicate This Poll: title", "Copy Link To This Poll: title", "Delete This Poll: title";  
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
    the tooltips of the menu and the icons "Duplicate This Poll: title", "Copy Link To This Poll: title", "Delete This Poll: title";  
  - an Initialized poll's card shows, under Poll State Is, "Next step to publish: Step n, name: what is missing." (the step's name opens editing there), or "Last step: Publish your poll." with the wizard's Publish button;  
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
"newPoll data-timestamp"  

If this were just left blank,  
and the field has default text (same as the "Edit Profile" New User Name has "enter new user name"),  
"enter your new poll title"  

### RECOMMENDATION

A new poll is created by the server with the title "New Poll date and time" (`createDefaultPoll`), and the wizard treats that title as not given.  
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

## TWEAK205 Phone Next Step Line Placement  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

On phone devices:  
Eliminate the padding marked with a red rectangle in the images below:  
![alt text](image-116.png)

![alt text](image-115.png)

### RECOMMENDATION

Both marked gaps are side padding on the phone:  
- image-116: the page's 14px side padding (`phone-m3.css` `.container`) around the list of polls;  
- image-115: the opened row's 12px side padding (`.admin-result-panel`) around its card.  

On a phone, on both pages (`/admin` and `/manage`): let the list reach out over the page's padding, so it runs from edge to edge, without its side border and rounded corners, which would sit on the screen's edge;  
and drop the opened row's side padding, so the card spans the row.  
The toolbar (Back, Create New Poll) and the footer keep their padding.  

2026-12-03 18:56  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/phone-admin-m3.css` and its copy `src/public/phone-manage-m3.css`.  
- `phone-manage-m3.css` loses TWEAK200's header comment, since a phone sheet holds no comments.  
- Tests (not run, Run Tests is empty): `tests/phone-sheets.test.ts`;  
  it also now counts `phone-manage-m3.css` as a phone sheet and expects it last on `manage.html`, which TWEAK200 had left out.  
- Artifacts: spec FR-085, contracts V109, tasks T230.  
- The heading I completed earlier ("Phone Next Step Line Placement") no longer fits the rewritten requirement; rename it if you like.  
- Not seen on a phone.  

2026-12-03 18:56  


## TWEAK206 Who Can Vote Wording  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For Admin and regular users:  
On  
Step 1 · Who can vote  

Change:  
Private. Only people with the link can find and vote in your poll.  
To:  
Only people you send the link to will be able to view and vote in your poll.  

Change:  
Private. You'll add their email addresses after the poll is created.  
To:  
You will enter their email addresses after the poll is created. An invitation email will be sent to them. Nobody else will be able to view or vote in your poll.  

Change:  
Public. Anyone can find it in Trending, Newest and Search. Public polls are reviewed before they appear.  
To:  
This is a Public poll. Anyone will be able to view and vote in your poll.  


Change the content of the "Who can vote" (i) info dialog to: 
Anyone you send the link to

This is a Private poll. Only people you send the link to will be able to view and vote in your poll. It will be listed only in the "Private Polls Shared With You" page for the people you share it with. 

Only people you invite

This is a Private poll. Only the people whose email addresses you enter will be able to view and vote in your poll. It will be listed only in the "Private Polls Shared With You" page. Nobody else will be able to view or vote in your poll. 

Everyone on CrowdPoll

This is a Public poll. Anybody will be able to Search for your poll. Anybody will be able to view the results of your poll. Anybody will be able to vote in your poll.

### RECOMMENDATION

Replace Step 1's three support lines and the Who can vote dialog's three texts with the wording given, verbatim, on both pages (`adminCard.js` and its copy `manageCard.js`, `WHO_OPTIONS`);  
the answers' labels and what they store stay as they are.  

2026-12-03 19:51  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/adminCard.js`, `src/public/manageCard.js`: `WHO_OPTIONS`.  
- Tests (not run, Run Tests is empty): `tests/client-admin-info.test.ts`, `tests/client-admin-wizard.test.ts`.  
- Artifacts: spec FR-086, contracts V110, tasks T231.  

2026-12-03 19:51  

## TWEAK207 Regular Users Default To Link Sharing  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For "Manage Your Polls" page for regular users:  
the default "Who can vote" option is "Anyone you send the link to". 

### RECOMMENDATION

Step 1 shows what the new poll stores, and the server creates every new poll Public (`createDefaultPoll`).  
Make the default at creation: when the caller is not an administrator, `POST /api/admin/polls` creates the poll as Private Poll with Anyone With The Link, which Step 1 shows as "Anyone you send the link to";  
an administrator's new poll stays Public.  
Done on the server rather than in `manageCard.js`, so a regular user's saved draft that chose Public is never mistaken for an untouched one.  

2026-12-03 19:53  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/routes/pollsApi.ts`: `POST /api/admin/polls`.  
- Tests (not run, Run Tests is empty): `tests/client-admin-creator.test.ts` (the stored default for each kind of user, and the wizard's checked answer on `/manage`).  
- Artifacts: spec FR-087, contracts V111, tasks T232, README.  

2026-12-03 19:53  

## TWEAK208 Delete Poll Confirmation Dialog  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The current confirmation dialog for deleting a poll is shown below:  
![alt text](image-117.png)  

Please change it to use a dialog that looks like the other confirmation dialogs in the application.

### RECOMMENDATION

The pictured box is the browser's own `window.confirm` (`adminList.js` `actDelete`).  
Ask instead in the application's dialog (`discardDialog.js`), the one the admin card's Discard and Delete choices dialogs use, on both pages:  
- headline "Delete this poll?", the poll's title under it, the text "This poll will be deleted. This cannot be undone.";  
- Cancel first (focused, as the safer answer) and Delete This Poll, in the same colors as Keep editing and Discard;  
  Escape and a click outside cancel.  

Archive still asks with the browser's box too ("Archive this poll? This cannot be undone."); it can get the same dialog in a later tweak.  

2026-12-03 20:03  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/adminList.js`, `src/public/manageList.js`: `askToDeletePoll`.  
- Tests (not run, Run Tests is empty): `tests/client-admin-creator.test.ts` (both pages: the wording, Cancel, Delete, no browser box), `tests/polls-editing-eligibility.test.ts`.  
- Artifacts: spec FR-088, contracts V112, tasks T233.  
- Not seen in a browser.  

2026-12-03 20:03  

## TWEAK209 Archive Poll Confirmation Dialog  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Same for the "Archive this poll?" confirmation dialog.  
![alt text](image-118.png)  

### RECOMMENDATION

Archiving asks with the browser's `window.confirm` in two places (`adminList.js`: the menu's Archive and the card's Archive button).  
Ask in the same application dialog as deleting (TWEAK208), on both pages:  
"Archive this poll?", the poll's title, "This poll will be archived. This cannot be undone.", Cancel (focused) and Archive This Poll;  
Escape and a click outside cancel.  

2026-12-03 20:05  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/adminList.js`, `src/public/manageList.js`: `askToArchivePoll`, used by both ways of archiving; no `window.confirm` is left there.  
- Tests (not run, Run Tests is empty): `tests/client-admin-creator.test.ts` (both pages), `tests/polls-editing-eligibility.test.ts`.  
- Artifacts: spec FR-089, contracts V113, tasks T234.  
- Not seen in a browser.  

2026-12-03 20:05  

## TWEAK210 Link Preview Message Editor  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For Admin and regular users:

The help text for the poll's link preview message.  
Change from:  
Optional. Shown under the poll's title when its link is shared in a messaging app.  
To:  
If you would like a message to be displayed in a messaging app when the poll's link is shared, enter it here. This is optional.  


Remove the "...edit V" link since clicking the field itself allows editing the message.  
![alt text](image-119.png)  

![alt text](image-120.png)  

### CLARIFICATIONS

The new help text is clear and will be used word for word.  
image-120 asks for more than the text does:  
- remove the editor's Cancel button;  
- set the editor's heading in crowdpoll-branding-labels-font;  
- halve the padding in 4 places;  
- make the editing area start 3 lines tall.  

The editor is shared by three fields: Notes (Step 2), Link Preview Message and Custom Email Message (Step 1).  
The "... edit" link is on those three fields and on Choices (Step 3).  

1. Which fields get the editor changes (no Cancel, labels font, half padding, 3 lines)?  
   - A (recommended): all three, since they share one editor and should look and behave alike.  
   - B: Link Preview Message only.  
2. Which fields lose "... edit"?  
   - A (recommended): every field that has it (Notes, Link Preview Message, Custom Email Message, Choices).  
     The field's box itself then takes keyboard focus, and Enter or Space opens it, as clicking it does now.  
   - B: Link Preview Message only.  
3. Without Cancel, how are changes discarded?  
   - A (recommended): Escape still cancels and asks before discarding changes;  
     Done keeps them.  
   - B: there is no cancelling;  
     Done is the only way out.  
4. Which 4 places get half the padding?  
   - A (recommended): the top and bottom of the heading bar, and the top and bottom of the B I U toolbar, on desktop and phone.  
     On desktop that is 4px to 2px each;  
     on the phone, 8px to 4px.  
   - B: other places (please name them).  

2026-12-03 21:05  

**Answers** (the developer, 2026-12-03 21:08): 1 A, 2 A, 3 B, 4 A.  

### ACCEPTED RECOMMENDATION

Implemented with the answers, on both pages:  
- the Link Preview Message's help text reads as given, word for word;  
- Notes, Link Preview Message, Custom Email Message and Choices have no "... edit" link;  
  the box itself opens the field, by a click, or by Enter or Space once Tab reaches it, and returns the focus to the box after Done;  
- the message editor (Notes, Link Preview Message, Custom Email Message) has no Cancel;  
  Done is the only way out, and Escape does nothing (it still does not reach the card);  
- its heading is in crowdpoll-branding-labels-font;  
- the top and bottom padding of its heading bar and of its B I U toolbar is halved (desktop 4px to 2px, phone 8px to 4px);  
- its text area starts 3 lines tall.  

Choices keeps its own Cancel (it was not one of the three fields in question 1);  
its bar shares the editor's styles, so it gets the font and the padding too.  

- Code: `src/public/notesEditor.js`, `src/public/adminCard.js`, `src/public/manageCard.js`, `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/client-notes-editor.test.ts`, `tests/client-admin-wizard.test.ts`, `tests/client-admin-choices-field.test.ts`, `tests/client-admin-field-click.test.ts`, `tests/phone-sheets.test.ts`.  
- Artifacts: spec FR-090, contracts V114, tasks T235.  
- Not seen in a browser.  

2026-12-03 21:08  

## TWEAK211 Labels Font For Next Step And Summary  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-121.png)

### RECOMMENDATION`

Set the two boxed texts in crowdpoll-branding-labels-font, on both pages:  
- the next step to publish after "Next step to publish:" (the step's link already is; its ": give your poll a title." follows);  
- the summary's sentences ("Your poll is a Private Poll. Votes are anonymous. …" and the lines that follow), on the card and at the top of the wizard, which share them.  

The summary's notes keep their font, being the poll's own text;  
the title already uses the labels font.  

2026-12-03 21:10  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/admin-card-m3.css` and its copy `src/public/manage-card-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/phone-sheets.test.ts`.  
- Artifacts: spec FR-091, contracts V114a, tasks T236.  
- Not seen in a browser.  

2026-12-03 21:10  

## TWEAK212 Message Editor Closes On Outside Press  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For Admin and regular users, on all devices:  
for the Custom Email Message edit box on 1-Who tab,  
when tapping or clicking anywhere outside the field,  
the editor closes as if "Done" was tapped/clicked

### RECOMMENDATION

A click or tap anywhere outside the open editor acts as Done: the text is kept and the field shows it again.  
It goes in the editor itself (`notesEditor.js`), so Link Preview Message and Notes, which share it, behave the same, as TWEAK210 answer 1 A asked of the three.  
It reacts as the press starts, so a pressed field or button still gets the focus and does its job.  
Over the character limit the editor stays open, as Done does.  

2026-12-04 01:32  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/notesEditor.js`.  
- Tests (not run, Run Tests is empty): `tests/client-notes-editor.test.ts`, `tests/client-admin-wizard.test.ts`.  
- Artifacts: spec FR-092, contracts V115, tasks T237.  
- Not seen in a browser or on a touch screen.  

2026-12-04 01:32  

## TWEAK213 Plain Link Preview Message For Regular Users  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For regular users, all devices:  
![alt text](image-122.png)  

### RECOMMENDATION

For regular users only (`/manage`), as the tweak says, on every device:  
- the Link Preview Message becomes a plain text area, 3 lines tall to start, growing as the text needs, with no heading bar, Done or B I U;  
- its help text moves above it, under the "Link Preview Message" label;  
- the text is stored as before, so a typed `*` or `+` is never read as formatting;  
  an earlier message's bold, italic or underline is dropped once it is changed here;  
- the counter still counts to 100.  

Administrators (`/admin`) keep the rich text editor;  
the Custom Email Message and Notes keep it too.  

2026-12-04 01:36  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/manageCard.js` (`m3LinkPreviewField`), `src/public/manage-card-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/client-admin-creator.test.ts` (the text area on `/manage`, and the editor kept on `/admin`).  
- Artifacts: spec FR-093, contracts V116, tasks T238.  
- Not seen in a browser.  

2026-12-04 01:36  

## TWEAK214 One Line Notes In The Summary  
[X] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For admin and regular users, all devices:  

In the summary Paragraph,  
the Notes sentence,  
just show one line with ellipsis at the end of the line,  
and underline the "Notes" label rather than the sentence.

### RECOMMENDATION

On both pages and every device, in the summary (on the card and at the top of the wizard):  
- the Notes sentence shows on one line, ending in an ellipsis when it is longer;  
  the notes' own line breaks become spaces, so their first line does not end it early;  
- "Notes" is the underlined link to Step 2 (when the notes can change), and the notes after it are plain text, keeping their bold, italic and underline.  

This replaces the 4-line clamp (3 on a phone).  

2026-12-04 01:40  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/adminCard.js`, `src/public/manageCard.js`, `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/client-admin-wizard.test.ts`, `tests/phone-sheets.test.ts`.  
- Artifacts: spec FR-094, contracts V117, tasks T239.  
- Not seen in a browser.  

2026-12-04 01:40  

## TWEAK215 Log In Card Wording And Spacing  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-123.png) 

### RECOMMENDATION

On the Log in card, as image-123 marks it:  
- the title "Login" becomes "Log in";  
- the two lines under it become "Log in with a provider in one step," and "or enter your email address and we will send you a Log in link.";  
  "We do not store passwords." stays as it is (the image's "password" taken as a slip);  
- the space above and below "Stay logged in on this device for 30 days" is halved:  
  on desktop 35px to 19px above and 25px to 12px below;  
  on a phone, the row's 64px height becomes 48px, still a full touch target;  
- "or" becomes "OR", at twice its size;  
- the newcomers' hint becomes "New to CrowdPoll.vote?", then on its own line "Use one of the provider buttons above to create an account, or enter your email address and we will send you a link to create your account.";  
  where there are no provider buttons (email-only login), the second line is "Enter your email address and we will send you a link to create your account.";  
- the button "Email a login link" becomes "Email a Log in link".  

The menu's "Login" item, the page's tab title and the email-only and provider-only subtitles stay as they are.  

2026-12-04 02:00  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/loginCard.js`, `src/public/card-shell-m3.css`, `src/public/phone-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/client-login-card.test.ts`, `tests/client-human-check.test.ts` (its title checks).  
- Artifacts: spec FR-095, contracts V118, tasks T240.  
- Not seen in a browser;  
  the halved spacing is worked out from the style sheets, so check it on the page.  

2026-12-04 02:00  

## TWEAK216 Log In And Log Out Wording  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Anywhere in the app that it says: 
Login
change to "Log in"

Log In
change to "Log in"

Logout
change to "Log out"

Log Out
change to "Log out"

### RECOMMENDATION

Change every "Login" and "Log In" a person can see to "Log in", and every "Logout" and "Log Out" to "Log out":  
- the menu's Login and Logout items, and the header's Log In button;  
- the Log Out button on the Accept Terms card, and the Log In buttons on the Create Account and Profile cards;  
- the messages "Log in was cancelled." and "Log in with that provider failed. Please try again." (Log in and invitation cards);  
- the Log in page's browser tab title;  
- the Privacy Policy's "Log in, Create Account and invitation pages", "Log in sessions" and "Log in and email-change links".  

"Login with Amazon" stays, being Amazon's own name for its button.  
Server logs, code names, routes (`/login`) and the lower-case "login" in sentences stay as they are.  

2026-12-04 02:03  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/app.js`, `acceptTermsCard.js`, `createAccountCard.js`, `profileCard.js`, `loginCard.js`, `inviteCard.js`, `login.html`, `privacy.html`.  
- Tests (not run, Run Tests is empty): the tests that name these labels (`client-create-account-link`, `client-create-poll-item`, `client-home`, `client-login-card`, `client-oauth-login`, `client-site-settings`, `client-terms-box`, `pages`, `seo`).  
- Artifacts: spec FR-096, contracts V119, tasks T241, README.  
- Not seen in a browser.  

2026-12-04 02:03  

## TWEAK217 Your Poll Right Aligned Without Add Own Choice  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

This screenshot shows that the ( ) Your poll item is not right justified in the first column when there is no "Add you own choice" button above it.

![alt text](image-125.png) 

### RECOMMENDATION

The foot's first column is as wide as its widest line (TWEAK185), which is the Add your own choice button when there is one;  
without it, the column is only as wide as "0 voters Your poll", so Your poll follows the count.  
Without the button, let the first column fill its share of the foot, so Your poll sits at its right end, just before the second column (or at the card's right edge when the second column is empty);  
with the button nothing changes.  
This holds on the grid and maximized, on every device.  

2026-12-04 02:08  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/pollCard-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/client-card-foot.test.ts`.  
- Artifacts: spec FR-097, contracts V120, tasks T242.  
- Not seen in a browser.  

2026-12-04 02:08  

## TWEAK218 Log In OR Divider Size And Font  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For:
oauth-divider
font-size: 1.5em;
--crowdpoll-branding-title-font

### RECOMMENDATION

Set the Log in card's OR divider (`.oauth-divider`, `card-shell-m3.css`) at `font-size:1.5em`, in place of TWEAK215's 2em, and in `--crowdpoll-branding-title-font`;  
its line height and the rules on each side stay.  

2026-12-04 02:10  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/card-shell-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/client-login-card.test.ts`.  
- Artifacts: spec FR-098, contracts V121, tasks T243.  
- Not seen in a browser.  

2026-12-04 02:10  

## TWEAK219 Newcomers Hint On Three Lines  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Change this:  
```
New to CrowdPoll.vote?
Use one of the provider buttons above to create an account, or enter your email address and we will send you a link to create your account.
```
To this:   
```
New to CrowdPoll.vote? 
Use one of the provider buttons above to create an account, 
or enter your email address and we will send you a link to create your account.
```

### RECOMMENDATION

On the Log in card with provider buttons, break the newcomers' hint after "create an account,", so it reads on three lines as given;  
the email-only hint ("Enter your email address and we will send you a link to create your account.") stays on its two lines.  

2026-12-04 02:12  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/loginCard.js`.  
- Tests (not run, Run Tests is empty): `tests/client-login-card.test.ts`.  
- Artifacts: spec FR-099, contracts V122, tasks T244.  
- Not seen in a browser.  

2026-12-04 02:12  

## TWEAK220 Log In Subtitle Weight  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All devices:  
For the subitle on this dialog,  
reduce the font weight to 300:  

![alt text](image-126.png)  

### RECOMMENDATION

Set the Log in card's subtitle ("Log in with a provider in one step, …" and "We do not store passwords.") at font weight 300, on every device.  
The rule is on the sign-in cards, which share the card's look, so Create Account and Accept Terms get the same lighter subtitle;  
other cards (Profile, Site Settings) keep theirs.  

2026-12-04 02:17  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/card-shell-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/client-login-card.test.ts`.  
- Artifacts: spec FR-100, contracts V123, tasks T245.  
- Not seen in a browser.  

2026-12-04 02:17  

## TWEAK221 Invited Testers Message Under Email Field  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-128.png)

### RECOMMENDATION

When "Email a Log in link" is refused because CrowdPoll is open to invited testers only, show "CrowdPoll hasn't launched yet. For now, accounts are open to invited testers only." in red right under the Email address field's line (above "New to CrowdPoll.vote?"), from its left edge, instead of under the button.  
It goes as soon as the address is edited, or when the link is asked for again.  
Other outcomes (the link sent, too many requests, no connection, an invalid address) stay under the button.  

2026-12-04 02:25  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/loginCard.js`, `src/public/card-shell-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/client-not-launched.test.ts`.  
- Artifacts: spec FR-101, contracts V124, tasks T246.  
- Not seen in a browser.  

2026-12-04 02:25  

## TWEAK222 Phone Email Field Height  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For Phone devices: 
![alt text](image-129.png)

### RECOMMENDATION

On a phone, the card fields are at least 64px tall, their text centred, which leaves the marked gap under "Email address".  
Make the Log in card's Email address field 32px tall, half of that, on phones;  
the other cards' fields (Profile, Create Account) keep 64px.  
32px is under the 48px usually advised for a touch target, though the field is still easy to tap, being as wide as the card.  

2026-12-04 02:28  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/phone-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/client-login-card.test.ts`.  
- Artifacts: spec FR-102, contracts V125, tasks T247.  
- Not seen on a phone.  

2026-12-04 02:28  

## TWEAK223 Shorter Provider Buttons  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Can the height of the Provider Log in button be reduced?  
Or is the height specified by them?  

If it can be reduced, reduced the height to 75% of what it is now.

### RECOMMENDATION

Yes, it can be reduced: the height is ours (`card-shell-m3.css`), not given by the providers.  
Their guidelines set limits rather than one height: Google's sign-in button comes 32px or 40px tall, Apple asks for at least 30px, and Microsoft and Amazon show theirs at about 32px to 41px.  
At 75% the buttons are 33px on desktop (from 44px) and 42px on a phone (from 56px), all within those limits;  
they stay pill-shaped, and on a phone the area that answers a tap still reaches 50px.  

2026-12-04 02:28  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/card-shell-m3.css`, `src/public/phone-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/client-login-card.test.ts`.  
- Artifacts: spec FR-103, contracts V126, tasks T248.  
- Not seen in a browser.  

2026-12-04 02:28  

## TWEAK224 Less Space Around Stay Logged In  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Reduce the space above and below to 50% of what it is now:  
Stay logged in on this device for 30 days

### RECOMMENDATION

Halve again the space TWEAK215 left around "Stay logged in on this device for 30 days" on the Log in card:  
- desktop: about 19px to 10px above and 12px to 6px below;  
- phone: about 26px to 13px above and 19px to 9px below;  
  the row becomes 34px tall (from 48px), while the box's 48px tap circle stays.  

2026-12-04 02:38  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/card-shell-m3.css`, `src/public/phone-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/client-login-card.test.ts`.  
- Artifacts: spec FR-104, contracts V127, tasks T249.  
- Not seen in a browser;  
  the sizes are worked out from the style sheets.  

2026-12-04 02:38  

## TWEAK225 Mask Address On Another Device  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

When a Log in link is used on another device, should the email address be obscured (partially hidden for privacy) as is done when the user is already logged in with a different email address?
![alt text](image-130.png)

### RECOMMENDATION

Yes.  
This card appears exactly when the link is opened somewhere other than where it was asked for, for example from a forwarded email or on a shared computer, so it should not show the whole address;  
the invitation and create-account cards already show it masked.  
Show it as u•••@crowdpoll.vote: the first letter and the domain, enough for its owner to recognise.  
The masking is done by the server (`GET /api/auth/link-info`), so the full address never reaches that browser.  

2026-12-04 02:39  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/routes/api.ts`, `postman/openapi.json`.  
- Tests (not run, Run Tests is empty): `tests/signin-binding.test.ts`.  
- Artifacts: spec FR-105, contracts V128, tasks T250.  
- Not seen in a browser.  

2026-12-04 02:39  

## TWEAK226 Log In Subtitle Size And Weight  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


![alt text](image-131.png)  

### RECOMMENDATION

On the Log in card, set the two subtitle lines ("Log in with a provider in one step," and "or enter your email address …") at the size of "We do not store passwords.", and all three at font weight 400, in place of TWEAK220's 300.  
As TWEAK220's was, the rule is on the sign-in cards, so Create Account and Accept Terms match.  
On a phone the lines and the passwords line are already the same size, so only the weight changes there.  

2026-12-04 02:44  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/card-shell-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/client-login-card.test.ts`.  
- Artifacts: spec FR-106, contracts V129, tasks T251.  
- Not seen in a browser.  

2026-12-04 02:44  

## TWEAK227 Tooltip Hidden By Tab Bar  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I just noticed something that has probably been there for a while.  
The tooltip for Maximize on a Poll Card, gets partially hidden by the Tab Bar above when the card is on the first row.  

![alt text](image-132.png) 

### RECOMMENDATION

A tooltip opens above its control unless it would leave the window, but it does not know about the fixed header and Tab Bar, which cover the top of the window;  
so on a first-row card, Maximize's tooltip opens under them.  
Make the bottom of the header and Tab Bar the tooltip's top edge for any control below them: Maximize's tooltip (and any other near the top) then opens below the control.  
Tooltips of the header's own buttons are unchanged.  

2026-12-04 02:59  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/tooltip-m3.js`.  
- Tests (not run, Run Tests is empty): `tests/client-m3-tooltip.test.ts`.  
- Artifacts: spec FR-107, contracts V130, tasks T252.  
- Not seen in a browser.  

2026-12-04 02:59  

## TWEAK228 Link Preview Help Font And Phone Lines  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-133.png)

### RECOMMENDATION

On the regular users' Link Preview Message (`/manage`, TWEAK213's text area):  
- set the help ("If you would like a message …") in `--crowdpoll-branding-labels-font`, on every device;  
- on a phone, start the text area one line tall, growing as the text needs;  
  elsewhere it still starts three lines tall.  

2026-12-04 03:08  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/manageCard.js`, `src/public/manage-card-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/client-admin-creator.test.ts`.  
- Artifacts: spec FR-108, contracts V131, tasks T253.  
- Not seen on a phone.  

2026-12-04 03:08  

## TWEAK229 Maximize Hint Hidden By Tab Bar  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A followup to TWEAK227  
The tooltip of a first-row card is correctly under:  
![alt text](image-135.png) 

However, I forgot that there is the other UI/UX element that is intended to look like a tooltip for the Maximize icon 
that appears before the user has used the Maximize icon one time for the current session.  
![alt text](image-136.png)  
This will also need the previous fix.

### RECOMMENDATION

The first-use "Maximize Poll" hint is not a tooltip but a label placed by the style sheet above the Maximize button, so TWEAK227's fix does not reach it.  
Give it the same rule: when a card's front is pointed at, if the hint would sit under the fixed header and Tab Bar, it opens below the button instead, its arrow pointing up at it.  
It still shows only on a computer, and only until the first Maximize of the session.  

2026-12-04 09:21  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/pollCard.js`, `src/public/pollCard-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/client-maximized.test.ts`.  
- Artifacts: spec FR-109, contracts V132, tasks T254.  
- Not seen in a browser.  

2026-12-04 09:21  

## TWEAK230 Better Name For Maximize  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Related to the previous TWEAK, feedback from users is that there is probably a better description of what "Maximize" is.  
The purpose is to see everything related to the Poll, including maximizing the poll card to see all the bars.  

Provide a list of better options for the description of the current "Maximize" view.

### RECOMMENDATION

"Maximize" names what happens to the card, not what the visitor gets;  
the view shows the whole poll: every bar, the full notes, the voting side, Who Voted.  
Today the words are: the button's tooltip and first-use hint "Maximize Poll", its spoken name "Maximize Poll Card", and once open "Minimize Poll Card".  
Only these visible words change;  
the code's names (`maximize-btn`, `isMaximized`, …) stay, as Follow and Favorites did.  

Options (button tooltip and hint / spoken name / when open):  
- **A (recommended)** "Open Full Poll" / "Open the full poll" / "Close Full Poll".  
  Says what you get, in the words of the request ("see everything related to the Poll"), and pairs naturally with closing it.  
- **B** "See Whole Poll" / "See the whole poll" / "Back to Polls".  
  Friendliest;  
  "Back to Polls" says where closing takes you.  
- **C** "Poll Details" / "Show the poll's details" / "Hide Poll Details".  
  Familiar from shopping sites, but suggests extra information rather than the poll itself with all its bars.  
- **D** "Expand Poll" / "Expand the poll" / "Collapse Poll".  
  Closest to today's meaning, so the least change, but still describes the card rather than the content.  

Whichever is chosen, the README's "maximized" would become the same words (e.g. "opens the full poll").  

2026-12-04 09:43  

### CLARIFICATIONS

**Answers** (the developer, 2026-12-04 10:00, written in TWEAK231): a combination of the options: open "Show Poll Details", close "Back to Polls".

2026-12-04 10:00  

### ACCEPTED RECOMMENDATION

Implemented with the developer's wording.  
- The button's tooltip, first-use hint and spoken name: "Show Poll Details";  
  once open: "Back to Polls".  
- The wizard's help ("The entire notes appear on …", the line graph's On text) says "the Poll Details view".  
- Code names (`maximize-btn`, `isMaximized`, `.maximized-*`) are unchanged.  
- Files: `src/public/pollCard.js`, `src/public/adminCard.js`, `src/public/manageCard.js`, `README.md`.  
- Tests (not run, Run Tests is empty): `tests/client-maximized.test.ts`, `tests/client-m3-tooltip.test.ts`, `tests/client-admin-info.test.ts`.  
- Artifacts: spec FR-110, contracts V133, tasks T255.  
- The icons are TWEAK231's.  

2026-12-04 10:00  

## TWEAK231 Icons For Show Poll Details And Back To Polls  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

We are going with a combination of the suggestions:
Open: "Show Poll Details"  
Close: Back to Polls"  

So now the next step is to come up with suitable icons for each.  
Please provide proposals for suitable icons for each action.  

### RECOMMENDATION

Today both icons are a rounded square with two diagonal arrows: pointing out (Maximize) and pointing in (Minimize).  
They describe the card growing, not what the visitor gets.  
Each proposal is a Material Symbol (Apache 2.0), drawn inline as the current icons are, in the same 32px button.  

Show Poll Details:  
- **S1 (recommended)** `query_stats`: a line chart with a magnifying glass.  
  Says "look closely at this poll's results", and the view does hold the bars and the line graph.  
- **S2** `info`: an i in a circle.  
  Universally "details", but the site already uses the i for help (the info icons in the wizard), so it would read as help.  
- **S3** `open_in_full`: the current diagonal arrows, kept.  
  No change to learn, but the words and the picture keep saying different things.  
- **S4** `bar_chart` in a rounded square: the poll's own bars.  
  Ties to the card's content, but looks like a "results" or "statistics" button rather than "open".  

Back to Polls:  
- **B1 (recommended)** `close` (X), the same X as the site's other Close icons.  
  Clear that it ends the view, and does not compete with the back arrow already shown above the open poll.  
- **B2** `arrow_back`: says "back" literally, but there is already a back arrow on the row above the card, so two back arrows would appear.  
- **B3** `grid_view`: four squares, "back to the list of polls";  
  on a phone the polls are one column, so the picture is less true there.  
- **B4** `close_fullscreen`: the current inward arrows, kept, pairing with S3.  

Recommended pair: S1 with B1.  

2026-12-04 10:00  

### ACCEPTED RECOMMENDATION

Option S1 with B3, chosen by the developer (2026-12-04 10:08).  
- Show Poll Details: Material `query_stats` (a line chart with a magnifying glass);  
  Back to Polls: `grid_view` (four squares), on both faces of the card.  
- Both are filled icons in the same button size, replacing the stroked diagonal arrows.  
- `src/public/pollCard.js`.  
- Tests (not run, Run Tests is empty): `tests/client-maximized.test.ts` (the arrows test replaced).  
- Artifacts: spec FR-111, contracts V134, tasks T256.  
- Not seen in a browser;  
  the filled icons may look heavier than the outlined Share and Follow icons beside them.  

2026-12-04 10:08  

## TWEAK232 Arrow On Back To Polls Icon  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The feedback we got is that adding an arrow to "Back to Polls" would make it clearer that it navigates back to the list of polls.  
Here is a mockup, but you can probably make it look a bit better:  

![alt text](image-137.png)  

### RECOMMENDATION

In the mockup the arrow is drawn over the grid, so at 24px the two run together.  
Put them side by side instead: a left arrow on the left half, pointing back, and a smaller two-by-two grid of rounded squares on the right half, the polls it goes back to.  
Both drawn as lines of the same weight, so the icon reads as one picture;  
the same on both faces and on a phone (where it is drawn at 28px).  

2026-12-04 10:27  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/pollCard.js`.  
- Tests (not run, Run Tests is empty): `tests/client-maximized.test.ts`.  
- Artifacts: spec FR-112, contracts V135, tasks T257.  
- Not seen in a browser.  

2026-12-04 10:27  

## TWEAK233 Show Poll Details Hint Beside Its Tooltip  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The "until clicked once" tooltip is too far down, shown here:    
![alt text](image-139.png)  

The "real" tooltip is in a good placement.  
![alt text](image-140.png)  

We want both icons to appear a shown in the image below:  
![alt text](image-141.png)  

We want one on top of the other in the exact same location.  

### RECOMMENDATION

As in image-141, open both to the left of the Show Poll Details button, centred on it, 4px from it:  
- the tooltip (`tooltip-m3.js`), for this button only;  
  if there is no room on its left it falls back to above or below as before;  
- the first-use hint, moved there by the style sheet, in the tooltip's type and size, without its arrow, so the two lie exactly one over the other.  

Beside the button the hint can no longer go under the Tab Bar, so TWEAK229's below-placement is removed.  
Once open, Back to Polls' tooltip is in the same place.  

2026-12-04 10:43  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/tooltip-m3.js`, `src/public/pollCard-m3.css`, `src/public/pollCard.js` (TWEAK229's listener removed).  
- Tests (not run, Run Tests is empty): `tests/client-m3-tooltip.test.ts` (the above/below checks now use Follow), `tests/client-maximized.test.ts` (TWEAK229's test replaced), `tests/m3-assets.test.ts`.  
- Artifacts: spec FR-113, contracts V136, tasks T258.  
- Not seen in a browser.  

2026-12-04 10:43  

## TWEAK234 One Label At A Time  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Is it expected that two tooltips appear simultaneously?  

![alt text](image-142.png)  

### RECOMMENDATION

No.  
The first-use "Show Poll Details" hint shows whenever the pointer is over the card, and hides only when the pointer is on the Show Poll Details button itself;  
so pointing at Follow (or Share, or Edit) shows Follow's tooltip with the hint still beside it, partly under it.  
Show one label at a time:  
- the hint hides as soon as another control in the title row is pointed at;  
- and it hides while any tooltip on the page is showing.  

2026-12-04 10:47  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/tooltip-m3.js`, `src/public/pollCard-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/client-m3-tooltip.test.ts`.  
- Artifacts: spec FR-114, contracts V137, tasks T259.  
- Not seen in a browser.  

2026-12-04 10:47  

## TWEAK235 Creator Votes In Own Link Poll  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I would like an opinion.  
When a regular user or Admin creates a "ANy with the link" poll,  
should they have permission to vote in it?  
They can view it on the "Polls You Created" page, so they have the link to it.  

### RECOMMENDATION

Yes, and they already can: nothing needs changing.  
- `src/votes/votePath.ts` lets anyone with the link vote in an "Anyone you send the link to" poll, its creator included;  
  on an Invitation Only poll the creator may vote too, without an invitation.  
- Reasons to keep it: the creator is usually one of the group (a family choosing a restaurant, a team picking a date);  
  a creator who wants to stay out simply does not vote;  
  and stopping them would be easy to get round, since they could vote from a second account with the same link.  
- One difference to know about: on a link poll the creator's vote counts toward the poll's voter limit like anyone's;  
  on an Invitation Only poll it does not (it is outside the invitees' count).  
  If the creator should always be outside the limit, that would be a new tweak.  

2026-12-04 11:07  

### ACCEPTED RECOMMENDATION

Opinion given; no change to the code, tests or artifacts, as the current behaviour is the recommended one.  

2026-12-04 11:07  

## TWEAK236 Initialized Poll Instructions Link To Edit  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

When a poll is in the "INITIALIZED" state this is how the card currently appears to the creator of the poll on the "Polls You Created" page.  
![alt text](image-143.png)  

Currently, the Voting Instructions are something like this:  
"Voting Instructions: This is a Private Poll: only those who have been sent the link may vote in or view this poll."  
The particular wording depends on the poll type and its visibility settings.  

The new requirement is to remove the "initialized" text from the bottom of the Poll card.  
The Voting Instructions will have this text:  
```
Voting Instructions: Your Poll has not been Published and can receive no votes. Click/Tap here to complete the Poll configuration.
This is a Private Poll: only those who have been sent the link may vote in or view this poll.
```
Of course, the second line is what currently appears for the Voting Instructions.  
Those current instructions will will be on a new line.  

Clicking anywhere on this special case of floating Voting Instructions will navigate to the same location as clicking the pen icon in the Poll Card header.  

Finally, these special case Voting Instructions will initially appear in a slightly different location compared to the standard Voting Instructions, as shown in the image below.  
![alt text](image-144.png)  
i.e. with the top edge aligning with the bottom edge of the header. 

### CLARIFICATIONS

Today the instructions float only after read more..., opening with their bottom at the card's own box;  
an Initialized card's box shows the normal instructions and its foot says "Initialized".  
Before building, four points:  

1. When does the floating panel show?  
   - **A (recommended)** On its own, whenever an Initialized card is shown, at the header's bottom edge, until its X closes it;  
     the card's own box also shows the two new lines, and its read more... opens the panel again, at the header.  
   - **B** Only when read more... is clicked, but then at the header's bottom edge.  
2. "Clicking anywhere" on the panel:  
   - **A (recommended)** Anywhere except its X goes where the pencil goes (`/admin`, or `/manage` for a regular user);  
     dragging it up and down still works, since a drag is not a click.  
   - **B** The panel has no X and cannot be dragged: all of it is the link.  
3. "Click/Tap here":  
   - **A (recommended)** "Click here" with a mouse, "Tap here" on a touch screen.  
   - **B** Literally "Click/Tap here" everywhere.  
4. A maximized Initialized card (Show Poll Details):  
   - **A (recommended)** No floating panel;  
     its box shows the two lines and the first line is the link to the pencil's page.  
   - **B** The same floating panel as on the grid.  

2026-12-04 11:59  

**Answers** (the developer, 2026-12-04 12:05): 1 A, 2 A, 3 A, 4 A.

### RECOMMENDATION

As answered:  
- the foot no longer says "Initialized";  
- for the poll's creator the Voting Instructions begin "Your Poll has not been Published and can receive no votes. Click here to complete the Poll configuration." ("Tap here" on a touch screen), the usual instructions on the next line, in the card's box and in the floating panel;  
- on the grid the floating panel opens on its own, its top at the bottom of the card's header, until its X closes it;  
  read more... opens it there again;  
  other cards' panels do not close it;  
- a click anywhere on that panel but its X (a drag is not a click), or on the unpublished line in any box, goes where the pencil goes, through the pencil, so an unsaved ballot elsewhere still asks first;  
- a maximized card has no floating panel: its box (or the wide view's instruction panel) shows the two lines, the first a link.  

2026-12-04 12:05  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/pollCard.js`, `src/public/pollCard-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/client-card-foot.test.ts` (the Initialized foot test now expects it empty;  
  three new tests for the instructions, the panel and the sheet).  
- Artifacts: spec FR-115, contracts V138, tasks T260.  
- Not seen in a browser.  

2026-12-04 12:05  

## TWEAK237 Unpublished Line Wording And Underline  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

That looks great!  

A small change to the wording and an underline.  
Change this sentence:    
"Your Poll has not been Published and can receive no votes."   
To this:
"Your Poll has not been Published. Your Poll can not receive votes yet."   

And, underline '<verb> here'.  
To make it appear like a link. (in reality the entire floating panle is still clickable/tappable)

### RECOMMENDATION

Reword TWEAK236's first sentence to "Your Poll has not been Published. Your Poll can not receive votes yet.", and underline "Click here" ("Tap here" on a touch screen) wherever the line shows: the card's box, the floating panel and the maximized view's panel.  
The whole floating panel stays one link.  

2026-12-04 12:13  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/pollCard.js`, `src/public/pollCard-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/client-card-foot.test.ts`.  
- Artifacts: spec FR-116, contracts V139, tasks T261.  
- Not seen in a browser.  

2026-12-04 12:13  

## TWEAK238 Tighter Help Text On Phone Manage  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

On phone devices
Manage Your Polls page

![alt text](image-146.png) 

### RECOMMENDATION

On a phone, on the regular users' Manage Your Polls page (`/manage`), every step of the editor, set the help text at 75% of its line spacing:  
- the summary sentences at the top: 24px to 18px;  
- the radios' and switches' descriptions: 25px to 18.75px;  
- the fields' help and counters, and the time-zone, paste, locked and review notes: 20px to 15px;  
- the Link Preview Message's help: 75% of what it inherits.  

Only in the phone sheet `phone-manage-m3.css`;  
the admin page (`/admin`) and larger screens are unchanged.  

2026-12-04 12:30  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/phone-manage-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/phone-sheets.test.ts`.  
- Artifacts: spec FR-117, contracts V140, tasks T262.  
- Not seen on a phone;  
  at 75% the lines are as tall as the text, so descenders and ascenders of neighbouring lines may nearly touch.  

2026-12-04 12:30  

## TWEAK239 Manage Create And Copy Link Buttons  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

On phone devices,  
refer to the sreenshot below:  
![alt text](image-147.png) 

A - make this buytton rounder like the other buttons on the Manage Your Polls sections. 

B - reduce the height of the "Copy poll link" button to 50%, similar to how this button is on non-phone devices.

![alt text](image-148.png)  

Then on phone and non-phone devices, move the "Copy poll link" button to be in the Summary Text immediately after the "Anyone you send he link to can vote." sentence.

### RECOMMENDATION

On the regular users' Manage Your Polls page (`/manage`), as the tweak names it;  
the admin page is unchanged:  
- A: on a phone, Create New Poll fully rounded, like Cancel, Save and Publish;  
- B: on a phone, Copy poll link 24px tall instead of 48px (padding 12px a side), its touch area still 48px tall;  
- on every screen, Copy poll link moves into the summary's line, right after "Anyone you send the link to can vote.", before "A Link Preview Message has been entered.", instead of on a line of its own at the right.  

2026-12-04 13:21  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/manageCard.js`, `src/public/manage-card-m3.css`, `src/public/phone-manage-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/phone-sheets.test.ts`.  
- Artifacts: spec FR-118, contracts V141, tasks T263.  
- Not seen in a browser.  

2026-12-04 13:21  

## TWEAK240 Copy Poll Link Height On Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


For the Copy poll link button with less height:  

I see the height is set to 24px now, but the screenshot below show that it hasn't changed.  (except that it is now correctly on the line after the sentence)
I restarted the server (shouldn't matter though) and did a hard refresh.
```css
  .poll-admin-card .wizard-summary-copy-link{
    position:relative;
    display:inline-flex;
    align-items:center;
    vertical-align:middle;
    height:24px;
    margin:0 0 0 4px;
    padding:0 12px;
    font-size:var(--md-sys-typescale-label-large-size);
    line-height:22px;
  }
```
![alt text](image-149.png) 

### RECOMMENDATION

The cause: further down the same phone sheet, `.poll-admin-card :is(.m3-filled-btn, .m3-tonal-btn, .btn-header-primary, .btn-header-ghost){ height:48px; }` gives every filled and tonal button 48px;  
Copy poll link is a tonal button, and that rule is as specific as TWEAK239's and comes later, so it won.  
Make TWEAK239's rule more specific (`.poll-admin-card .wizard-summary .wizard-summary-copy-link`), so its 24px applies wherever the rules sit.  
TWEAK239's test only read the declarations, so it could not see the override;  
the test now also checks that no rule of the old, losing specificity remains.  

2026-12-04 13:50  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/phone-manage-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/phone-sheets.test.ts`.  
- Artifacts: contracts V142, tasks T264 (FR-118 is unchanged).  
- Not seen on a phone.  

2026-12-04 13:50  

## TWEAK241 Opened Bottom Row Hides Its Card  
[ ] Ready for Implementation  
[-] Resolved (accepted as-is)  
[ ] Run Tests  


![alt text](image-150.png)  

### ACCEPTED RECOMMENDATION

Resolution: accepted as-is by the developer (2026-12-06 13:05)  


## TWEAK242 Opened Row Scrolls To Top  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Regarding the zebra-striped Poll list in the Manage Your Poll section:  

When a row near the bottom of the viewport is clicked/tapped  
the actual Poll Card is largely hidden.  

The new requirement is: after clicking a row,  
the list will scroll up so the the clicked row is at the top,  
just under the Tab Menu bottom border.  

If the viewport can't be scrolls that far, scroll the list as far as possible.

### RECOMMENDATION

Today a clicked row scrolls only when it is partly out of view, so a row near the bottom stays there and its card opens below the fold.  
On the regular users' page (`/manage`), scroll every row opened by a click or tap to the top, its top just under the Tab Bar's bottom border (the rows' existing 8px scroll margin);  
the browser stops where the page can scroll no further, as asked.  
Closing a row, and the rows revealed by other paths (after saving, after a search), are unchanged.  

2026-12-04 13:53  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/manageList.js`.  
- Tests (not run, Run Tests is empty): `tests/client-admin-creator.test.ts`.  
- Artifacts: spec FR-119, contracts V143, tasks T265.  
- Not seen in a browser.  

2026-12-04 13:53  

## TWEAK243 Opened Row Scrolls On Admin Page  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I restarted he server, and did a hard refresh.  
Also, checked it on a phone.  

The Poll list doesn't scroll up yet.  
Am I doing something wrong?  

![alt text](image-152.png)

### RECOMMENDATION

Nothing wrong on your side.  
The screenshot is the administrators' page (devadmin01, every creator's polls): for an administrator, Manage Your Polls is `/admin`, run by `adminList.js`, and TWEAK242 changed only the regular users' copy, `manageList.js`.  
Make the same change in `adminList.js`, so an opened row scrolls to the top on both pages.  

2026-12-04 14:14  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/adminList.js`.  
- Tests (not run, Run Tests is empty): `tests/client-admin-creator.test.ts` (TWEAK242's test now runs on both pages).  
- Artifacts: spec FR-119, contracts V144, tasks T266.  
- Not seen in a browser.  

2026-12-04 14:14  

## TWEAK244 Poll Administration For Admins  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Excellent.  
I need to more careful when requesting changes just "Manage My Polls" thinking it refers to all Poll managment pages for all types of users.  

The reason I though it would refers to all users is because the Hamburger  menu shows "Manage My Polls" as an option for all types of users, giving the impression that it applies universally rather than just to regular users.  
This screenshot shows the menu for devadmin01, which is an administrator account.  
![alt text](image-153.png)  

To make it more clear, I would prefer if the menu still had "Poll Adminitration" for Admin users.

### RECOMMENDATION

In the profile menu, label the item "Poll Administration" for an administrator (it opens `/admin`), and keep "Manage Your Polls" for a regular user who may create polls (it opens `/manage`).  
Only the words change: the icon, the place in the menu and where it goes stay.  
The README says so too.  

2026-12-04 14:46  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/app.js`, `README.md`.  
- Tests (not run, Run Tests is empty): `tests/client-create-poll-item.test.ts` (two administrator menus now expect Poll Administration;  
  one new test for both labels).  
- Artifacts: spec FR-120, contracts V145, tasks T267.  
- Not seen in a browser.  

2026-12-04 14:46  

## TWEAK245 Copy Poll Link In Summary Font  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I see now there are four possible combinations of user type X device type.  
So I need to be careful when specifying.  

These requirements are for all users types and devices types.  

Regarding the "Copy poll link" button in the Summary text.  

The button should be just a few pixels taller than the font of the Summary text,   
the button should use the same font as the Summary text (size and family and weight)
and it should on the line immediately after the "Anyone you send the link to can vote." sentence.  

For example, admin users, non-phone:  
![alt text](image-154.png)  

For example, admin users, phone:  
![alt text](image-155.png) 

Regular users, phone, the font is a bit big:  
![alt text](image-156.png)

Regular users, non-phone, looks perfect.:  
![alt text](image-157.png)

### RECOMMENDATION

For administrators and regular users, on phones and wider screens:  
- Copy poll link sits in the summary's line, right after "Anyone you send the link to can vote." (the admin page now places it as `/manage` does);  
- it takes the summary text's font: family, size and weight;  
- its height follows that font: 1.2 times its size, plus 1px padding and a 1px border above and below, so 4 to 6 pixels taller than the text;  
- on a phone it keeps a 48px-tall touch area, and the sheets' 48px button height no longer reaches it.  

2026-12-04 14:55  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/adminCard.js`, `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/m3-assets.test.ts` (TWEAK04's pill test replaced for both sheets), `tests/phone-sheets.test.ts`, `tests/client-admin-wizard.test.ts` (the button now comes before the link preview sentence).  
- Artifacts: spec FR-121, contracts V146, tasks T268.  
- Not seen in a browser.  

2026-12-04 14:55  

## TWEAK246 Create New Poll Button Style  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Now TWEAKing the Poll management interface
all devices,  
all user types:  

Here is an example showing the admin on phone, showing the white on green button with square corners.  
![alt text](image-158.png)  
For all Restyle the "Create New Poll" button to match the other large buttons in the Poll Management interface.  
i.e. rounded corners, size and color (black on tan).  

Tighten up the padding above the "Create New Poll": button. 50% of what it is now.  
Here is an example of the button on phone, regular users:  
![alt text](image-159.png)  

### RECOMMENDATION

On both pages (`/admin` and `/manage`) and every screen:  
- Create New Poll as Save and Publish are drawn: fully rounded, 40px tall (48px on a phone, as now), Label Large, black on the light tan, instead of white on green with square corners;  
- half the space between the Tab Bar and it: from 20px to 10px above phones, from 26px to 13px on a phone (the page's top padding, plus the toolbar's spare height there).  

2026-12-04 15:35  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/poll-card-assets.test.ts` (the white-on-green test replaced).  
- Artifacts: spec FR-122, contracts V147, tasks T269.  
- Not seen in a browser;  
  the spacing was worked out from the style sheets, not measured.  

2026-12-04 15:35  

## TWEAK247 Admin Tab Bar Spacing  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For  Admin users on all devices,  
Reduce the margin/padding above the Poll Management tab bar.  
Reduce the padding below the Tab bar item text. 

![alt text](image-160.png)

### RECOMMENDATION

On the administrators' page (`/admin`) only, on every screen:  
- above the view tabs: on a phone the toolbar drops its spare 16px (8px of it was under Create New Poll), keeping TWEAK246's 13px above the button;  
  above phones the 14px between the toolbar and the tabs becomes 4px;  
- below each tab's label: on a phone the tabs are 48px tall instead of 64px (24px under the label becomes 16px);  
  above phones 40px instead of 48px (14px becomes 10px).  

The active tab's underline stays at the tabs' foot, and 48px keeps a phone's touch target.  

2026-12-04 15:36  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/admin-card-m3.css`, `src/public/phone-admin-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/poll-card-assets.test.ts`.  
- Artifacts: spec FR-123, contracts V148, tasks T270.  
- Not seen in a browser;  
  the spacing was worked out from the style sheets, not measured.  

2026-12-04 15:36  

## TWEAK248 Fixed Poll Management Header  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Poll management for all devices, all user types.  

Make the Back icon and "Create New Poll" row fixed when the zebra-striped poll list scrolls. 


In the case where there is a Tab bar for Admin users,  
make it also part of the fixed Poll management header. 

### RECOMMENDATION

On `/admin` and `/manage`, on every screen:  
- one head holds the Back arrow and Create New Poll row and, for an administrator, the view tabs (Newest, Awaiting Approval, Rejected, Search);  
- it sticks under the site's fixed bars while the poll list scrolls, so the rows pass beneath it;  
- it starts at the bars' foot and carries the page's top space as its own padding, so nothing moves before the list scrolls;  
- it repaints the page background (the glows, fixed to the window, over the paper colour), so it looks like the page around it;  
- a row scrolled to the top (opening a poll, TWEAK242/243) lands below the head, not under it;  
  the lists publish the head's height for that.  

The search form under the tabs scrolls with the list.  

2026-12-04 15:39  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/admin.html`, `src/public/manage.html`, `src/public/m3-tokens.css` (the page glows as one token, `--page-decor-background`), `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`, `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`, `src/public/admin-search-m3.css`, `src/public/manage-search-m3.css`, `src/public/adminList.js`, `src/public/manageList.js`.  
- Tests (not run, Run Tests is empty): `tests/poll-card-assets.test.ts`;  
  `tests/m3-assets.test.ts` now reads the glows from the token.  
- Artifacts: spec FR-124, contracts V149, tasks T271.  
- Not seen in a browser;  
  Safari on iPhone ignores a fixed background, so there the head's glows may not line up exactly with the page's.  

2026-12-04 15:39  

## TWEAK249 Poll Management Head Scrolls Away  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

What can I provide to diagnose.  
I restarted ther server.  
Did hard refresh in the browser.

Here is what I see for Admin user:  
![alt text](image-161.png)  

### RECOMMENDATION

Nothing more is needed to diagnose it: the screenshot shows the cause.  
The head from TWEAK248 is `position:sticky`, and a sticky element sticks to its nearest scroll box.  
`admin.css` and `manage.css` set `.page { overflow-x: auto; }` (since the first commit), which makes `.page` a scroll box;  
`.page` never scrolls (the window does), so the head scrolled away with the list as any other element would.  

Set `.page { overflow-x: clip; }` on both pages instead, as the other pages have (`tabs.css`): wide content is clipped rather than scrolled sideways inside the page, and the head then sticks to the window.  

2026-12-04 16:06  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/admin.css`, `src/public/manage.css`.  
- Tests (not run, Run Tests is empty): `tests/poll-card-assets.test.ts` (the TWEAK248 test now also checks `.page` is clipped, not a scroll box).  
- Artifacts: spec FR-125, contracts V150, tasks T272.  
- Not seen in a browser.  

2026-12-04 16:06  

## TWEAK250 Full Width Poll Management Head  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Almost perfect.  

Extend the header to the left and right extent.   

![alt text](image-162.png)

### RECOMMENDATION

Paint the Poll management head's background across the window's full width, past the page's side padding, as the site's Tab Bar does:  
- the head itself paints nothing;  
- a layer behind its contents, 100vw wide and centred on it, paints the page background (fixed to the window, so it still matches the page);  
- `.page` clips whatever passes the window's edge, so no sideways scroll appears.  

2026-12-04 16:09  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`.  
- Tests (not run, Run Tests is empty): `tests/poll-card-assets.test.ts`.  
- Artifacts: spec FR-126, contracts V151, tasks T273.  
- Not seen in a browser.  

2026-12-04 16:09  

## TWEAK251 Poll Management Head Bevel  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The image below shows the Poll management page on non-phone device.  
![alt text](image-163.png)  

As marked on the image, eliminate the region marked by a red rectangle.  
Then render the bottom border of the Poll Management Tab menu to match the bottom border of the Tab Menu that is part of the main app.

This also applies to the phone devices:  
![alt text](image-164.png)  

### RECOMMENDATION

On `/admin` and `/manage`, on every screen:  
- the space marked in red is the view tabs' 16px bottom margin, inside the head;  
  remove it, so the head ends at the tabs (or, without tabs, at Create New Poll);  
- draw the main Tab Bar's bevel (`--tab-bar-bevel`, `--tab-bar-bevel-height`) along the head's foot, the window's full width, as a layer like TWEAK250's background;  
  the head keeps that height as bottom padding, so the bevel never covers the first row at rest and the rows pass beneath it when scrolled;  
- on a phone the tabs' 1px outline border goes, as the bevel replaces it.  

Tests (written, not run): `tests/poll-card-assets.test.ts`, the Poll management head block.  
Artifacts: spec FR-127, contracts V152, tasks T274.  

2026-12-04 19:24  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`: the head's last row has no bottom margin;  
  the head keeps the bevel's height as bottom padding;  
  `.admin-head::after` paints `--tab-bar-bevel` across the window at its foot.  
- `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`: the view tabs' 1px outline border is gone.  
- On `/manage` for a regular user (no view tabs) the head now ends at Create New Poll, with the bevel under it.  
- Tests (not run, Run Tests is empty): `tests/poll-card-assets.test.ts` (the head's padding, last-row margin and bevel), `tests/phone-sheets.test.ts` (no line of the tabs' own, both phone sheets);  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-127, contracts V152, tasks T274.  
- Not seen in a browser.  

2026-12-04 19:24  

## TWEAK252 Where Poll States Are Shown  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Please enumerate the places in the webapp where the states fo a poll are displayed to the user.  

For example, 
the Poll Management Poll list says "Poll state: OPEN"  

![alt text](image-165.png)  

### RECOMMENDATION

Answer with the list (below), recorded here;  
no code, test or artifact changes, since nothing changes.  

2026-12-04 19:28  

### ACCEPTED RECOMMENDATION

The places a poll's state reaches the user.  
The stored states are INITIALIZED, EDITING, AWAITING APPROVAL, REJECTED, WAITING TO OPEN, OPEN, CLOSED, ARCHIVED.  

**Poll management (`/manage`, and `/admin` for administrators): the state word itself, upper case**  

1. The poll list row's facts: `Poll state: OPEN` (`manageList.js:368`, `adminList.js:366`, `paintResult`).  
2. The opened poll's header: `Poll State Is:` and the state (`.card-state-value`, `buildReadOnlyHeader`, `manageCard.js:2905`, `adminCard.js:2857`);  
   - beside it a detail: the time queued for AWAITING APPROVAL, the rejection reason for REJECTED, "changes pending review" or "changes rejected: …" (`stateDetailText`);  
   - on an INITIALIZED poll, a line under it naming the next step (TWEAK203).  
3. The Open / Close / Archive buttons' tooltips when disabled: "Close is not available while the poll is AWAITING APPROVAL" (`stateButton`).  
4. The status line when the poll is open for editing in another tab: "Your poll is being edited in this tab. Poll State Is: EDITING." (`manageCard.js:3540`, `adminCard.js:3496`).  
5. The administrators' Search view: the State drop-down (Any state, INITIALIZED … ARCHIVED; `admin.html:111`).  

**Poll management: the state put into words**  

6. The Summary Text's when-sentence, worded by the state (an EDITING poll as the state it came from, `wordedState`):  
   "Voting is open now" / "Voting opened …", "Voting opens as soon as your poll is published" (INITIALIZED), "… as soon as your poll is approved" (AWAITING APPROVAL, REJECTED), "… and closed …" / "has closed" (CLOSED, ARCHIVED) (`whenPhrases`, `adminCard.js:782`, and the same in `manageCard.js`).  

**Poll cards (Home, Your Polls, Popular, Search, `/poll/<pid>`): title case or sentences**  

7. Your Polls tab only, the front face's state message: Editing, Awaiting Approval, Rejected (with " — <reason>"), Archived (`STATE_TITLES`, `updateStateMessage`, `pollCard.js:1965`);  
   Initialized is not shown there (TWEAK168), the Voting Instruction says it instead.  
8. The Voting Instruction (both faces):  
   - INITIALIZED, to its creator: "Your Poll has not been Published. Your Poll can not receive votes yet. Click (Tap) here to complete the Poll configuration." (`unpublishedSentence`, TWEAK236/237);  
   - WAITING TO OPEN: "Voting opens on <date>[, and closes on <date>]." (`votingDatesLine`);  
   - OPEN: "Voting opened on …, and closes on …." or "Voting closes on …." (nothing when there is no end date);  
   - CLOSED: "Voting has closed." alone.  
9. CLOSED: "Poll closed on <date>" on the front and "This Poll closed on <date>" on the back (`updateClosedState`, `pollCard.js:1945`, `:1952`).  
10. EDITING: "This poll is momentarily unavailable to cast a vote. Please try again shortly." (`EDITING_MESSAGE`).  

**Not shown, only acted on**  

- A state that is not votable (INITIALIZED, AWAITING APPROVAL, REJECTED, ARCHIVED) hides Cast, Live Results and Follow and keeps the bars from opening the ballot; Share shows only in the shareable states; Who Voted only in its listed states (`whoVoted.js`).  
- Emails and invitations read the state (only OPEN polls are sent) but never print it.  

No code, tests or artifacts changed; nothing to test.  

2026-12-04 19:28  


## TWEAK253 Poll States In Words  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I am creating a mapping from internal poll states to friendlier and more descriptive messages for users,  
whenever the actual internal state is currently displayed to the users and regular users in the Poll Management interface:    
INITIALIZED -> Waiting to "Go Live"  
EDITING -> Setting up  
AWAITING APPROVAL -> Being approved  
REJECTED -> Rejected  
WAITING TO OPEN -> Waiting to open for voting  
OPEN -> Open for voting  
CLOSED -> Closed for voting  
ARCHIVED -> Hidden  
  
The strings that are rendered in the UI will be changed as follows (based on the internal poll states):   
"Close is not available while the poll is AWAITING APPROVAL" -> "The poll may not be closed for voting while being approved."  
"Your poll is being edited in this tab. Poll State Is: EDITING." -> "Your poll is being edited."  
"Voting is open now" -> "Open for voting"  
"Voting opened …" -> "Voting opened …"  
"Voting opens as soon as your poll is published" -> 'Voting opens after "Go Live"'  
"… as soon as your poll is approved" -> "… after your poll is approved"  
"… and closed …" -> "and voting closed …"  
"has closed" -> "voting closed"  
"Your Poll has not been Published. Your Poll can not receive votes yet. Click (Tap) here to complete the Poll configuration." -> 'Your Poll can not receive votes. It needs to "Go Live". Click (Tap) here to finish setting up your poll.'  
'Voting opens on <date>[, and closes on <date>].' -> 'Open for voting  <date>[, and closes on <date>].'  
"Voting opened on …, and closes on …." -> "Opened for voting on …, and closes …."  
"Voting closes on …." -> "Closing for voting …."  
"Voting has closed." -> "Closed for voting."  
'Poll closed on <date>' -> 'Closed for voting <date>'   
'This Poll closed on <date>' ->  'Closed for voting <date>'  
"This poll is momentarily unavailable to cast a vote. Please try again shortly." -> "This poll is momentarily unavailable for voting. Please try again shortly." 
"Publish" -> "Go Live"  

For all user-facing messages, not including the Poll Management Interface for Administrator users.   
To be clear, this includes the Poll Management Interface for regular users.  
And this includes the UI OUTSIDE the Poll Management for all user types.  

### RECOMMENDATION

Apply the mapping and the rewordings everywhere a user reads them, except `/admin` (`adminCard.js`, `adminList.js`), which keeps the state names:  
- `/manage`: one state-to-words table in `manageCard.js` (`stateWords`, also used by `manageList.js`) for the row's "Poll state: …", the card's "Poll State Is: …" and the disabled Open / Close / Archive tooltips;  
  the tooltip generalizes the example to "The poll may not be <opened for voting | closed for voting | hidden> while <the state in words>.";  
- `/manage`: the Summary Text's when-sentence, the edit status line, and every Publish to "Go Live" (button, its aria-label and tooltips, "Next step to "Go Live":", "Last step: "Go Live".", the When to vote help and note, "Could not "Go Live".");  
- every card (Home, Your Polls, Popular, Search, `/poll/<pid>`): the Voting Instruction's dates and unpublished sentences, the closed messages, the editing message, and the Your Polls state message;  
- the vote route's editing refusal (`src/polls/service.ts`), which the card shows.  

Tests (written, not run): `tests/client-admin-creator.test.ts` (new), the instruction, card-foot, home, remove-vote, tabs-026 and instructions-script suites updated;  
`devScripts/VOTING-INSTRUCTIONS.md` regenerated.  
Artifacts: spec FR-128 and the dates rows, data-model, `voting-instructions.md`, contracts V153, tasks T275, README.  

2026-12-04 21:01  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/manageCard.js`: `STATE_WORDS`, `stateWords` (on `window.AdminCard`) and `STATE_ACTIONS`;  
  the state value, the tooltips, `whenPhrases`, the When to vote texts, Publish to "Go Live", the edit status.  
- `src/public/manageList.js`: "Poll state: " in words.  
- `src/public/pollCard.js`: `votingDatesLine`, `unpublishedSentence` with `UNPUBLISHED_LINE` and `UNPUBLISHED_LINK_WORDS` (so "Click here" stays underlined and the line stays a link), the closed messages, `EDITING_MESSAGE`, `STATE_TITLES`.  
- `src/polls/service.ts`: the POLL_EDITING refusal.  
- `README.md`;  
  `devScripts/VOTING-INSTRUCTIONS.md` regenerated with `npm run voting-instructions`.  
- Taken as written:  
  'Open for voting <date>' for a poll that has not opened yet, and "…, and closes <date>." / 'Closing for voting <date>.' without "on".  
- Left alone: the server's refusals that name a state ("A poll in the CLOSED state cannot be opened.", "This poll is archived and cannot be changed.", "… to publish." from the publish route), the Archive button's name, and `/admin`.  
- Tests (not run, Run Tests is empty): `tests/client-admin-creator.test.ts` (4 new: the words for every state, the row, card and tooltip, `/admin` unchanged, Go Live), `tests/client-home.test.ts` (closed messages), `tests/client-voting-instruction.test.ts`, `tests/client-card-foot.test.ts`, `tests/client-remove-vote.test.ts`, `tests/client-tabs-026.test.ts`, `tests/voting-instructions-script.test.ts` updated;  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-128 and the dates sentences, `data-model.md`, `voting-instructions.md`, contracts V153, tasks T275.  
- This changes what FR-010 and FR-116 say; the requirements document may want the same wording.  
- Not seen in a browser.  

2026-12-04 21:01  

## TWEAK254 Archived Poll Is Final  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I want to confirm,  
after a poll has been ARCHIVED,  
there is no way to return it to any other state.  

So, from the a user who is a regular user, who has transitioned a poll they created to ARCHIVED,  
the poll is for all intents and purposes DELETED.
Correct?

### RECOMMENDATION

Answer the question from the code, recorded here;  
no code, test or artifact changes.  

2026-12-04 20:03  

### ACCEPTED RECOMMENDATION

The first part is correct: ARCHIVED is final, for everyone, administrators included.  
- `src/polls/service.ts:761`: a state change on an ARCHIVED poll answers 409 "This poll is archived and cannot be changed." (011 FR-050);  
- editing or updating it is refused: "This poll is archived and cannot be changed." (`service.ts:232`).  

The second part is correct for everyone else, but not for its creator: it is hidden, not deleted.  
What is gone:  
- it is on no tab, the creator's Your Polls included (`userPolls.ts:47`), and on no public list, search or sitemap (`PUBLIC_STATES`);  
- nobody can open its card or results, by link or otherwise (`mayViewResults` needs a published state; `sharedLink.ts:134`);  
- Copy Poll Link is gone (`canCopyLink`), invitations stop (`tokens.ts:38`), and the bookmark sweep removes its Favorites (`bookmarks.ts:57`).  

What remains:  
- the poll, its choices, votes and history stay in the database;  
- it still shows in its creator's Poll Management list (`/manage`) as "Poll state: ARCHIVED", read-only;  
- from there the creator can Duplicate This Poll (a new INITIALIZED copy with the same title, subtitle and choices, no votes, to be published and screened again; `duplicatePoll`, `service.ts:1192`);  
- or Delete This Poll, which removes it for good (`DELETABLE_STATES`: INITIALIZED, REJECTED, ARCHIVED).  

So for a regular user, archiving is "retired, kept for my records";  
deleting is the only true removal.  

No code, tests or artifacts changed; nothing to test.  

2026-12-04 20:03  

## TWEAK255 Manage Buttons And Go Live Date  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I forgot to mention some buttons and labels. 

Buttons:  
Open -> Open for voting  
Archive -> Hide Poll  
(note: Close button will not change the label)

Labels:  
Launched -> Go Live date 
not launched -> not Live

### RECOMMENDATION

As in TWEAK253, on `/manage` (`manageCard.js`, `manageList.js`) only; `/admin` keeps its names:  
- the state buttons read "Open for voting", "Close" and "Hide Poll";  
  their tooltips and aria-labels follow ("Open your poll for voting", "Hide your poll", 'Hide Poll: title');  
- Archive is "Hide Poll" in the actions menu too, and its confirmation dialog reads "Hide this poll?", "This poll will be hidden. This cannot be undone.", Cancel / Hide Poll;  
- the card's Launched field reads "Go Live date", and "not Live" before the poll goes live.  

Tests (written, not run): `tests/client-admin-creator.test.ts`.  
Artifacts: spec FR-129, contracts V154, tasks T276, README.  

2026-12-04 21:23  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/manageCard.js`: the three state buttons, `STATE_BUTTON_TITLES`, `STATE_ACTIONS` now keyed by the target state, the Hide Poll menu item, the Go Live date field and "not Live".  
- `src/public/manageList.js`: the Hide this poll? dialog.  
- `README.md`.  
- Tests (not run, Run Tests is empty): `tests/client-admin-creator.test.ts` (1 new: the buttons, the field, `/admin` unchanged;  
  the TWEAK209 archive test now expects Hide Poll on `/manage`);  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-129, contracts V154, tasks T276.  
- Not seen in a browser.  

2026-12-04 21:23  

## TWEAK256 Who Can Vote Support Wording  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A couple changes to Voting Instructions text:  

"Only people you send the link to will be able to view and vote in your poll." 
-> 
"Only people you send the link to will be able to view your poll and vote."

"You will enter their email addresses after the poll is created. An invitation email will be sent to them. Nobody else will be able to view or vote in your poll." 
-> 
"You will enter their email addresses after the poll is created. An invitation email will be sent to them. Nobody else will be able to view your poll or vote."

### RECOMMENDATION

These are Step 1's (Who can vote) support lines under the "Anyone you send the link to" and "Only people you invite" answers in the poll wizard, not the Voting Instruction on the cards.  
Reword both, word for word as given, in `WHO_OPTIONS` of `manageCard.js` and `adminCard.js` (the tweak names no page, and they share the wording since TWEAK206);  
the info dialog's longer texts and the Public line stay as they are.  

Tests (written, not run): `tests/client-admin-wizard.test.ts` (TWEAK206's support-line test).  
Artifacts: spec FR-130, contracts V155, tasks T277.  

2026-12-04 21:29  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/manageCard.js`, `src/public/adminCard.js`: the `support` of `link` and `invite`.  
- Tests (not run, Run Tests is empty): `tests/client-admin-wizard.test.ts` expects the new sentences.  
- Artifacts: spec FR-130, contracts V155, tasks T277.  
- Not seen in a browser.  

2026-12-04 21:29  



## TWEAK257 One Or More Choices  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Change the label:  
More than one
-> 
One of more choices  

Is there anywhere in the UI where the user sees "multiple-choice" , 
besides the Poll Search for Administators?

### RECOMMENDATION

- Rename Step 5's (How to vote) answer "More than one" to "One or more choices" (read "One of more" as a typo for "One or more"), with its heading in the How to vote info dialog, on `/manage` and `/admin`.  
- The question: no, a user sees "multiple-choice" nowhere else in the pages (answer below).  

Tests (written, not run): `tests/client-admin-info.test.ts`, `tests/client-admin-creator.test.ts`.  
Artifacts: spec FR-131, contracts V156, tasks T278.  

2026-12-04 21:32  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/manageCard.js`, `src/public/adminCard.js`: the radio's label, its info button and the `HOW_HELP` heading.  
- Tests (not run, Run Tests is empty): `tests/client-admin-info.test.ts` updated;  
  `tests/client-admin-creator.test.ts` (1 new: both pages).  
- Artifacts: spec FR-131, contracts V156, tasks T278.  
- Not seen in a browser.  

Where a user sees "multiple-choice":  
- the administrators' Search form only: its Choice mode radio "Multiple Choice" (`admin.html:122`);  
  `manage.html:123` has the same form, but `manageList.js` removes it for a regular user, so they never see it;  
- elsewhere the pages say it in words: "One or more choices" in the wizard, and the Voting Instruction's "select one or more of the <n> choices … You may select more than one choice.";  
- not on screen, but readable: the stored value "Multiple-Choice Poll" in the API's JSON (`postman/openapi.json`), and one API refusal, "choiceMode cannot be changed back to single-choice after the poll has received a vote." (`service.ts:536`), which the wizard prevents by disabling One choice after a vote.  

2026-12-04 21:32  


## TWEAK258 This Poll Tooltips  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


"The poll may not be closed for voting while being approved."  
->  
"This poll may not be closed for voting while being approved."  

`The poll may not be <hidden> while <the state in words>.`  
->  
`This poll may not be <hidden> while <the state in words>. Close it first.`

### RECOMMENDATION

In `manageCard.js` `stateButton` (`/manage` only, as TWEAK253):  
- every disabled state button's tooltip starts "This poll may not be …";  
- Hide Poll's ends " Close it first.", since only a closed poll can be hidden;  
  not on a poll that is already hidden, where it would make no sense.  

Tests (written, not run): `tests/client-admin-creator.test.ts`.  
Artifacts: spec FR-132, contracts V157, tasks T279.  

2026-12-04 21:39  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/manageCard.js`: `stateButton`.  
- Tests (not run, Run Tests is empty): `tests/client-admin-creator.test.ts`, TWEAK253's tooltip test now asserts it outright (it was conditional, and still looked for the old "Open" label) and checks Hide Poll's tooltip on an open poll;  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-132, contracts V157, tasks T279.  
- Not seen in a browser.  

2026-12-04 21:39  




## TWEAK259 Line Graph For Regular Users  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I can't remember whether a regular user is permitted to configure a poll to have a line graph.  
Please investigate.

### RECOMMENDATION

Answer the question from the code, recorded here;  
no code, test or artifact changes.  

2026-12-04 21:40  

### ACCEPTED RECOMMENDATION

No: only an Administrator may switch a poll's line graph on or off (line-graph-toggle spec, Q1: "Any Administrator").  
- In the wizard, the View step's "Show the line graph" switch is built only when the viewer is an administrator (`manageCard.js:2044`, `if (viewerIsAdmin)`), and its value is sent only then (`manageCard.js:2681`);  
  a regular user's page is `/manage`, so they never see the switch.  
- The server refuses it too: any create, save or publish carrying `lineGraphEnabled` from a non-administrator answers 403 "Only an Administrator can change the line graph." (`refusesLineGraphSetting`, `pollsApi.ts:514`, on all three routes), asserted by `tests/line-graph-setting.test.ts:271`.  
- A new poll starts with the line graph off, so a regular user's poll shows none unless an administrator turns it on from `/admin`;  
  once on, its creator's Summary Text says "The line graph is shown."  
- `README.md:352` says the same: an administrator also sees Show the line graph.  

No code, tests or artifacts changed; nothing to test.  

2026-12-04 21:40  

## TWEAK260 Line Graph For Every Creator  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I am going to reverse that decision and allow regular users to configure a poll to have a line graph.  

### RECOMMENDATION

Let a poll's creator switch its line graph on and off, as an administrator can (reversing TWEAK259's answer):  
- `manageCard.js`: the View step always shows "Show the line graph", and the wizard always sends its value;  
  the `/api/me` lookup that only served this check goes;  
- `pollsApi.ts`: drop `refusesLineGraphSetting` (the 403 "Only an Administrator can change the line graph.") from the create, save and colors routes;  
  who may edit the poll is already checked there;  
- `postman/openapi.json` and `README.md` follow.  

Tests (written, not run): `tests/line-graph-setting.test.ts` (the 403 test becomes "a creator's save stores it"), `tests/client-admin-creator.test.ts`.  
Artifacts: spec FR-133, contracts V158, tasks T280.  

2026-12-04 21:43  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/manageCard.js`: `viewerIsAdmin` and `lookupViewer` removed;  
  the switch and the field are unconditional.  
- `src/routes/pollsApi.ts`: `refusesLineGraphSetting` and its three calls removed.  
- `postman/openapi.json`: the field's description now says anyone who may edit the poll may change it;  
  the three line-graph 403 responses removed.  
- `README.md`: the View step and the graph's description.  
- Tests (not run, Run Tests is empty): `tests/line-graph-setting.test.ts`, `tests/client-admin-creator.test.ts` (1 new);  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-133, contracts V158, tasks T280.  
- This reverses a decision of the line-graph-toggle feature (its spec's Q1); its requirements may want the same note.  
- Not seen in a browser.  

2026-12-04 21:43  

## TWEAK261 View Your Poll Or Vote Wording  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

"Only people you send the link to will be able to view and vote in your poll."  
->  
"Only people you send the link to will be able to view your poll and vote."  

"You will enter their email addresses after the poll is created. An invitation email will be sent to them. Nobody else will be able to view or vote in your poll."   
->  
"You will enter their email addresses after the poll is created. An invitation email will be sent to them. Nobody else will be able to view your poll or vote."  

"Only people who have been invite may vote in or view this poll."  
->  
"Only people who have been invited may view this poll or vote."  

Voting Instructions
"**Voting Instructions:** You have been removed from this poll and cannot vote in it."  
->  
"**Voting Instructions:** You have been removed from this poll and cannot vote."   

"**Voting Instructions:** You have been removed from this poll and cannot vote in it. Open for voting Dec 1, 2026, 3:00 PM."  
->  
"**Voting Instructions:** You have been removed from this poll and cannot vote. Open for voting Dec 1, 2026, 3:00 PM."   

"**Voting Instructions:** You have been removed from this poll and cannot vote in it."  
->  
"**Voting Instructions:** You have been removed from this poll and cannot vote."  

"**Voting Instructions:** You have been removed from this poll and cannot vote in it. Open for voting Dec 1, 2026, 3:00 PM."  
->  
"**Voting Instructions:** You have been removed from this poll and cannot vote. Open for voting Dec 1, 2026, 3:00 PM."

### RECOMMENDATION

- Step 1's link help in `src/public/adminCard.js` and `src/public/manageCard.js`:  
  "Only people you send the link to will be able to view your poll and vote."  
- The invite support line already reads "Nobody else will be able to view your poll or vote." (TWEAK256);  
  nothing to change.  
- `votingWhoLine()` in `src/public/pollCard.js`, invited viewer only:  
  "This is a Private Poll: you have been invited. Only people who have been invited may view this poll or vote."  
  The other three who sentences keep "may vote in or view this poll", as the tweak names only this one.  
- The removed viewer's reason, in `src/votes/votePath.ts`, `src/polls/service.ts` and `src/routes/tabsApi.ts`:  
  "You have been removed from this poll and cannot vote."  
- `devScripts/generateVotingInstructions.ts`, then `npm run voting-instructions` to regenerate `devScripts/VOTING-INSTRUCTIONS.md`.  
- Tests (written, not run): `tests/client-admin-info.test.ts`, `tests/client-admin-wizard.test.ts`, `tests/client-voting-instruction.test.ts`, `tests/voting-instructions-script.test.ts`.  
- Artifacts: spec FR-033, `data-model.md`, `voting-instructions.md`, tasks T281.  

2026-12-05 08:19  

### ACCEPTED RECOMMENDATION

Implemented as recommended, plus the bold "vote".  
- `src/public/adminCard.js`, `src/public/manageCard.js`: Step 1's link help reads "Only people you send the link to will be able to view your poll and vote."  
- `src/public/pollCard.js`:  
  - `votingWhoLine()`: the invited viewer reads "Only people who have been invited may view this poll or vote.";  
  - `INSTRUCTION_BOLD` gains `this poll or vote`, so this sentence's "vote" stays bold like the other who sentences'.  
- `src/votes/votePath.ts`, `src/polls/service.ts`, `src/routes/tabsApi.ts`: "You have been removed from this poll and cannot vote."  
- `devScripts/generateVotingInstructions.ts`, and `devScripts/VOTING-INSTRUCTIONS.md` regenerated (`npm run voting-instructions`).  
- Tests (not run, Run Tests is empty): `tests/client-admin-info.test.ts`, `tests/client-admin-wizard.test.ts`, `tests/client-voting-instruction.test.ts` (1 new assertion: the invited sentence's bold words), `tests/voting-instructions-script.test.ts`, `tests/polls-vote.test.ts` (the removed voter's refusal now checked word for word);  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-011 and FR-033, `data-model.md`, `voting-instructions.md`, tasks T281.  
- The help lines "Only the people whose email addresses you enter will be able to view and vote in your poll." and "Nobody else will be able to view or vote in your poll." were not named and are unchanged.  
- Not seen in a browser.  

2026-12-05 08:20  


## TWEAK262 Room Below The Poll List  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Regrading the Poll Manaegement Poll List,  
the feature that scrolls the clicked item to the top if there is enough of the list below it to allow it to scroll:  
Is it possible to get it to scroll to the top by adding space wither below the list, or below the footer to enable enough scolling?  

The reason is the when it can't be scolled to the top, as seen in this image...:   
![alt text](image-167.png)   

the poll "Trump approval..." was opened.  
And then when the item is clicked again, it gets "lost" below in a different location.   
![alt text](image-169.png)  

As compared to when it is scrolled and then clicked to close the item remains at the top.  

### RECOMMENDATION

Add blank room below the list (above the footer, so the footer stays at the page's end), sized only as large as needed.  
- `src/public/manageList.js` and `src/public/adminList.js` (as TWEAK243 mirrored TWEAK242):  
  - a new `makeRoomFor(y)` keeps an `aria-hidden` `div.admin-list-room` right after `#pollList`;  
    its height is just enough for the page to scroll to `y`, and 0 when it already can;  
  - opening a row by a click or tap makes room for the row to reach the top under the head, then scrolls it there as before;  
  - closing it by a click or tap makes room for the page's current scroll, so the closed row stays where it is instead of being lost below;  
  - emptying the list (a view change) takes the room away.  
- Tests (written, not run): `tests/client-admin-creator.test.ts`, on `/manage` and `/admin`: the room after a last row opened near the page's end, and the same room kept when it is closed.  
- Artifacts: spec FR-119, contracts V159, tasks T282.  

2026-12-05 08:35  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/manageList.js`, `src/public/adminList.js`:  
  - `makeRoomFor(y)` keeps an `aria-hidden` `div.admin-list-room` right after `#pollList`, as tall as the page needs to scroll to `y` and no taller;  
  - `toggleResult` makes room for an opened row's top (less its `scroll-margin-top`) before scrolling it there, and for the current `scrollY` after closing a row, so it stays in place;  
  - `emptyList` takes the room away.  
- The room sits inside `<main>`, so the footer stays at the end of the page, below it.  
- Tests (not run, Run Tests is empty): `tests/client-admin-creator.test.ts`, 2 new (`/manage` and `/admin`): 400px of room for a last row at 1200 on a page reaching 800, kept when the row closes;  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-119, contracts V159, tasks T282.  
- Not seen in a browser.  

2026-12-05 08:36  

## TWEAK263 Schedule Error Follows The Edited Date  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Poll Management edit-mode
All devices
all user types:  

When the user enters a Poll end_at that is before the start_at,  
the message will say "End must be after start."  
rather than "Start must be before end."  
![alt text](image-170.png)  

When the user enters a Poll start_at that is after the end_at,  
the red error message will be rendered after the "Poll starts on" field,  
rather than after the "Poll ends on" field.  
![alt text](image-171.png)  

### RECOMMENDATION

Step 6 remembers which date was changed last, and words and places the order error for it.  
- `src/public/adminCard.js` and `src/public/manageCard.js` (both pages, every user type):  
  - the wizard state gains `lastDateEdited` (`"end"` when the step opens);  
    the start's date field and its "Poll starts on" row set it to `"start"`, the end's to `"end"`;  
  - `scheduleProblem()`: a start not before the end reads "End must be after start." after an end was changed, and "Start must be before end." after a start was changed;  
  - `buildStep6()`: "Start must be before end." is shown right after the "Poll starts on" field (its `aria-describedby` and `aria-invalid` on the start field);  
    every other schedule error stays after "Poll ends on".  
- Tests (written, not run): `tests/client-admin-wizard.test.ts` (an end before the start, then a start after the end), `tests/polls-editing-eligibility.test.ts` (the source check of the message).  
- Artifacts: spec FR-134, contracts V160, tasks T283.  

2026-12-05 09:55  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/adminCard.js`, `src/public/manageCard.js`:  
  - `lastDateEdited` in the wizard state, set by the start field and `pickStart`, the end field and `pickEnd`;  
  - `START_AFTER_END` / `END_BEFORE_START` returned by `scheduleProblem()` for the date changed last;  
  - `buildStep6()` shows "Start must be before end." right after the "Poll starts on" field, through a shared `scheduleError(text, input)` that sets the field's `aria-describedby` and `aria-invalid`.  
- The old "Start must be before End." becomes "Start must be before end.", as the tweak quotes it.  
- Tests (not run, Run Tests is empty): `tests/client-admin-wizard.test.ts` (1 new: an end before the start, then a start after the end), `tests/polls-editing-eligibility.test.ts` (the source check updated);  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-134, contracts V160, tasks T283.  
- Not seen in a browser.  

2026-12-05 09:56  

## TWEAK264 Poll State Is Label  
[ ] Ready for Implementation  
[-] Resolved (accepted as-is)  
[ ] Run Tests  

Regular users  
all devices:    



![alt text](image-172.png)

### ACCEPTED RECOMMENDATION

Resolution: accepted as-is by the developer (2026-12-06 13:06)  


## TWEAK265 Final Step Publish Wording  
[ ] Ready for Implementation  
[-] Resolved (accepted as-is)  
[ ] Run Tests  

All devices
all user types

when the card-publish-step  
reads:  
"Last step: Publish your poll."  
change it to:  
"Final step: Click 

![alt text](image-173.png)

### ACCEPTED RECOMMENDATION

Resolution: accepted as-is by the developer (2026-12-06 13:06)  


## TWEAK266 Initialized State Reads Completing Poll Setup  
[ ] Ready for Implementation  
[-] Resolved (accepted as-is)  
[ ] Run Tests  

Regular users  
all devices:  

When the state is INITIALIZED  
the user currently sees  
![alt text](image-174.png)    
"Poll State is: Waiting to "Go Live"   

Change the mapping from 
INITIALIZED -> Waiting to "Go Live"  
To:
INITIALIZED -> Completing Poll Setup  

### ACCEPTED RECOMMENDATION

Resolution: accepted as-is by the developer (2026-12-06 13:07)  


## TWEAK267 Where State Words Are Used  
[x] Ready for Implementation  
[-] Resolved (accepted as-is)  
[ ] Run Tests  

A question about the "EDITING" entry:  
  const STATE_WORDS = {
    "INITIALIZED": ['Waiting to "Go Live"', 'waiting to "Go Live"'],
    "EDITING": ["Setting up", "being set up"],
    "AWAITING APPROVAL": ["Being approved", "being approved"],
    "REJECTED": ["Rejected", "rejected"],
    "WAITING TO OPEN": ["Waiting to open for voting", "waiting to open for voting"],
    "OPEN": ["Open for voting", "open for voting"],
    "CLOSED": ["Closed for voting", "closed for voting"],
    "ARCHIVED": ["Hidden", "hidden"]
  };  

Where is the "being set up" used?  
And related, where are the lower case versions used?   
I'm asking because all the 2nd array elements are just the lower case versions of the 1st array elements.  

### RECOMMENDATION

The answer, from `src/public/manageCard.js` (only `/manage` uses `STATE_WORDS`;  
`/admin` shows the raw states):  
- The first element is the state shown on its own, through `stateWords()`:  
  - the card's "Poll State is:" value (`manageCard.js` `card-state-value`);  
  - the row's "Poll state: …" in the list (`manageList.js`, through `window.AdminCard.stateWords`).  
- The second element is used in one place only, a disabled state button's tooltip (`stateButton()`), after "while":  
  "This poll may not be opened for voting while open for voting." (TWEAK258);  
  so "being set up" appears in "This poll may not be closed for voting while being set up." on a poll in EDITING whose card shows its state buttons.  
- The second elements are not all lower-case copies:  
  - EDITING is "Setting up" but "being set up", because "while setting up" would say the viewer is setting it up;  
  - INITIALIZED keeps the capital in "Go Live", which a plain `toLowerCase()` would lose.  

Options:  
- **Option A (recommended): leave the code as it is.**  
  Pros: EDITING needs its own words, and the table shows each tooltip's wording at a glance;  
  Cons: seven of the eight second elements repeat the first with a small letter.  
- **Option B: keep only the first element, derive the tooltip's words by lowering the first letter, with an exception for EDITING ("being set up").**  
  Pros: one string per state;  
  Cons: a special case in code instead of in data, and a change to FR-128's contract and the TWEAK253/TWEAK258 tests for no visible difference.  

2026-12-05 10:42  

### ACCEPTED RECOMMENDATION

Resolution: accepted as-is by the developer (2026-12-05 13:18)  


## TWEAK268 New Poll State Words  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For regular users,  
all devices:  

Change this:  
  const STATE_WORDS = {
    "INITIALIZED": ['Waiting to "Go Live"', 'waiting to "Go Live"'],
    "EDITING": ["Setting up", "being set up"],
    "AWAITING APPROVAL": ["Being approved", "being approved"],
    "REJECTED": ["Rejected", "rejected"],
    "WAITING TO OPEN": ["Waiting to open for voting", "waiting to open for voting"],
    "OPEN": ["Open for voting", "open for voting"],
    "CLOSED": ["Closed for voting", "closed for voting"],
    "ARCHIVED": ["Hidden", "hidden"]
  };

  to this:  
  const STATE_WORDS = {
    "INITIALIZED": ['Completing setup', 'completing setup'],
    "EDITING": ["Setting up", "setting up"],
    "AWAITING APPROVAL": ["Being approved", "being approved"],
    "REJECTED": ["Rejected", "rejected"],
    "WAITING TO OPEN": ["Waiting for voting to start", "waiting for voting to start"],
    "OPEN": ["Voting is open", "voting is open"],
    "CLOSED": ["Voting has closed", "voting has closed"],
    "ARCHIVED": ["Hidden", "hidden"]
  };   

![alt text](image-175.png)

### RECOMMENDATION

Replace the table as written; nothing else changes.  
- `src/public/manageCard.js` `STATE_WORDS`: the eight pairs as given;  
  the list row's "Poll state: …", the card's "Poll State is:" value and a disabled state button's tooltip ("… while voting is open.") follow.  
- The state buttons' own names ("Open for voting", "Close", "Hide Poll") and the voting card's "Closed for voting <date>" are not state words and stay.  
- Tests (written, not run): `tests/client-admin-creator.test.ts` (TWEAK253's state words, row, card value and tooltips).  
- Artifacts: spec FR-128, contracts V153, `README.md`, tasks T284.  

2026-12-05 13:24  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/manageCard.js` `STATE_WORDS`: the table as written in the tweak.  
- Tests (not run, Run Tests is empty): `tests/client-admin-creator.test.ts`, the two TWEAK253 tests (the eight words, "Poll state: Voting is open", the card's "Voting is open", and the tooltips "… while voting is open.");  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-128, contracts V161 (new, beside V153), `README.md`, tasks T284.  
- Not seen in a browser.  
- This record was first written at 2026-12-05 13:25, lost when an older copy of this file was saved over it, and written again.  

2026-12-05 13:25  

## TWEAK269 Go Live For Administrators  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I am going to change a previous requirement for
Admin Users
All devices:  

Replace the use of Publish with "Go Live"  
same as regular users.  
On buttons, help text, labels...  
  
For example  
"Next step to publish:"  
is  
'Next step to "Go Live":'  

### RECOMMENDATION

Give `src/public/adminCard.js` the same "Go Live" wording `src/public/manageCard.js` already has (TWEAK253), string for string;  
`/admin` keeps its state names (INITIALIZED, OPEN …), which this tweak does not mention.  
- The Publish buttons (wizard footer and the card's last step) read "Go Live", their `aria-label` "Go Live: title";  
- the footer's reasons: 'Visit all six steps to "Go Live".', 'Give your poll a title to "Go Live".', and the choices and schedule reasons ending 'to "Go Live".';  
- the card's step line: 'Next step to "Go Live":' and 'Last step: "Go Live".';  
- 'Could not "Go Live".';  
- Step 6 and the Summary: 'Voting opens after "Go Live".', 'This is in the past: voting opens after "Go Live".', the time help, and the when-line 'Voting opens after "Go Live"' / 'Voting opened after "Go Live"'.  
- The server's "Give your poll a title to publish." (`src/routes/pollsApi.ts`) is left alone, as it was for regular users: the wizard stops an untitled poll first.  
- Tests (written, not run): `tests/client-admin-wizard.test.ts`, `tests/client-admin-info.test.ts`, `tests/client-admin-creator.test.ts`, `tests/polls-editing-eligibility.test.ts`.  
- Artifacts: spec FR-128 (no longer "`/manage` only" for Go Live), contracts, `README.md`, tasks T285.  

2026-12-05 13:31  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/adminCard.js`: every "Publish" a person reads is now "Go Live", word for word as on `/manage`:  
  the two buttons and their `aria-label`, the footer's reasons, the card's step line, the failure message, Step 6's start line, its past-date note, its help and the Summary's when-line.  
  The routes (`/publish`) and class names (`card-publish-step`) keep their names;  
  the state names stay as they were on `/admin`.  
- Also fixed: TWEAK263's comment in `adminCard.js` and `manageCard.js` had its folder name mangled into a control character;  
  it now names `specs` / `20261129-003702-VOTING-FACE-INSTRUCTIONS` again.  
- Tests (not run, Run Tests is empty): `tests/client-admin-wizard.test.ts` (8 footer-button lookups, the reasons, the step line, the when-lines), `tests/client-admin-info.test.ts`, `tests/client-admin-creator.test.ts` (the source checks now require "Go Live" on `/admin` and no "Publish"), `tests/polls-editing-eligibility.test.ts`;  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-128, contracts V162, `README.md` (the wizard's buttons and the Manage Your Polls paragraph), tasks T285.  
- This changes a requirement (FR-128 had kept "Publish" on `/admin`); the high-level requirements may want the same note.  
- Not seen in a browser.  

2026-12-05 13:32  


## TWEAK270 Remove The Poll State Label  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


For all user types,
all devices:  

Remove "Poll state:  
![alt text](image-176.png)

### RECOMMENDATION

The text names "Poll state:", but the picture boxes two labels:  
the list row's "Poll state: …" (`src/public/manageList.js`, `src/public/adminList.js`) and the card's "Poll State Is:" (`src/public/manageCard.js`, `src/public/adminCard.js`, `card-field-label`).  

- **Option A (recommended): remove both labels, on `/manage` and `/admin`.**  
  The row reads "Private (shared link) • Completing setup • Created by: …", and the card's head shows the state alone.  
  Pros: matches both boxes in the picture;  
  Cons: on `/admin` a bare "OPEN" or "INITIALIZED" in the row and the card says less on its own.  
- **Option B: remove only the row's "Poll state:".**  
  Pros: matches the text exactly; the card keeps its label;  
  Cons: leaves the card's boxed label.  

Either way, the "Poll State Is: EDITING." status message (`adminCard.js`) is a sentence, not a label, and stays.  
Tests (written, not run): `tests/client-admin-creator.test.ts`, `tests/client-admin-search.test.ts` (the row's parts), and for A `tests/client-admin-wizard.test.ts` (the card's label).  
Artifacts: spec, contracts, `README.md` if it quotes the label, tasks T286.  

2026-12-05 13:32  

### ACCEPTED RECOMMENDATION

Option A, chosen by the developer: both labels removed, on `/manage` and `/admin`.  
- `src/public/manageList.js`, `src/public/adminList.js`: the row's state cell is the state alone ("Voting is open" on `/manage`, "OPEN" on `/admin`).  
- `src/public/manageCard.js`, `src/public/adminCard.js`: no "Poll State Is:" label before the card's state;  
  the status sentence "… Poll State Is: EDITING." stays.  
- Tests (not run, Run Tests is empty): `tests/client-admin-creator.test.ts` (the row's state cell on both pages, no label in the row or the card), `tests/client-admin-search.test.ts` (the row's parts);  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-135 (new) and the FR that placed the next step "under Poll State Is", contracts V163, `README.md`, tasks T286.  
- Not seen in a browser.  

2026-12-05 13:36  


## TWEAK271 Click Before The Go Live Button  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A special case for 
card-publish-step-lead 

Some of the steps will be preceded with "Click" when the required action is a button that follows. 

For example:  
Last step: "Go Live": (Go Live)  
will change to:  
Last step: Click "Go Live": (Go Live)


![alt text](image-177.png)

### RECOMMENDATION

Only the last step's lead is followed by a button;  
the other leads ('Next step to "Go Live":') are followed by the step's name as a text link, so they stay.  
- `src/public/manageCard.js` and `src/public/adminCard.js` `buildPublishStep()`: the lead becomes 'Last step: Click "Go Live":', followed by the Go Live button as now.  
- Tests (written, not run): `tests/client-admin-wizard.test.ts` (the last step's line), `tests/client-admin-creator.test.ts` (the source check on `/manage`).  
- Artifacts: spec (the TWEAK203 FR still quoting "Last step: Publish your poll."), contracts, tasks T287.  

2026-12-05 13:39  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/manageCard.js`, `src/public/adminCard.js` `buildPublishStep()`: 'Last step: Click "Go Live":' before the Go Live button.  
- Tests (not run, Run Tests is empty): `tests/client-admin-wizard.test.ts` (the lead's exact text), `tests/client-admin-creator.test.ts` (the `/manage` source check);  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-083 (it still quoted "Last step: Publish your poll."), contracts V164, tasks T287.  
- Not seen in a browser.  

2026-12-05 13:40  

## TWEAK272 Half-Height Phone Buttons  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
For all user types  
phone device: 

In the Poll Management/ Poll Administration interface  

Reduce the height off all buttons that are currently full height by 50%.  

### RECOMMENDATION

On a phone (`phone-manage-m3.css`, `phone-admin-m3.css`, under 640px) the full-height buttons are 48px tall, each with an invisible touch area 8px beyond its edges (`::after`, `inset:-8px`).  
Halved, they are 24px tall and the touch area 40px, still above the 24px accessibility minimum.  

- **Option A (recommended): the text buttons only, 48px → 24px.**  
  Create New Poll, the state buttons (Open for voting, Close, Hide Poll) and Re-attempt Screening, the wizard's and card's buttons (Cancel, Save, Go Live, Save changes, Paste choices …), and the dialogs' buttons.  
  The round icon buttons (copy, link, delete, ⋮, the invitee pages), the chips, the fields and the search form's Clear stay 48px.  
  Pros: the buttons that read as bars shrink, the round icons keep their shape;  
  Cons: the icon buttons are now taller than the text buttons beside them.  
- **Option B: every 48px button, icon buttons included (48 × 48 → 24 × 24, their icons 28px → 20px).**  
  Pros: everything matches;  
  Cons: very small icons and the most cramped touch targets.  

Either way, the text inside keeps its size, and the 8px touch area stays.  
Tests (written, not run): `tests/phone-sheets.test.ts`, which pins these 48px heights.  
Artifacts: spec, contracts, tasks T288.  

2026-12-05 13:43  

### ACCEPTED RECOMMENDATION

Option A, chosen by the developer: the text buttons only.  
- `src/public/phone-manage-m3.css`, `src/public/phone-admin-m3.css` (under 640px), 48px → 24px:  
  Create New Poll, the state buttons and Re-attempt Screening, the filled, tonal and header buttons of the wizard and the card, the dialogs' buttons (`height`);  
  the Notes editor's Cancel and Done, Invite, and the invitee confirmation's buttons (`min-height`).  
- Their `::after` halo (8px beyond the button) is unchanged, so each touch area is 40px tall;  
  the base rules have no vertical padding, so the buttons are exactly 24px.  
- The round icon buttons, the Notes editor's B / I / U, the chips, the fields and the search form's Clear stay 48px.  
- Tests (not run, Run Tests is empty): `tests/phone-sheets.test.ts` (the existing 48px check now 24px, and 1 new test over both sheets);  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-136, contracts V165, tasks T288.  
- Not seen on a phone.  

2026-12-05 13:46  

## TWEAK273 Who Can Vote Words In The Poll List  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For regular users
all devices

a change to the text on the zebra-striped poll list  

Change
"public"  
to:  
"Open to everybody" 

Change  
"Private (shared link)"  
to:  
"Open to those who have been sent the link."  

Change
"Private (invitation)
to:
"Open to people you invite"

![alt text](image-178.png)

### RECOMMENDATION

- `src/public/manageList.js` `resultVisibility()` (`/manage` only; `/admin` keeps Public / Private (…)):  
  "Public" → "Open to everybody", "Private (shared link)" → "Open to those who have been sent the link", "Private (invitation)" → "Open to people you invite".  
- The second has no final period, like the others, since it sits mid-row between "•" separators.  
- Tests (written, not run): `tests/client-admin-creator.test.ts` (the row's visibility on `/manage`, the three cases).  
- Artifacts: `README.md`, spec, contracts, tasks T289.  

2026-12-05 13:52  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/manageList.js` `resultVisibility()`: "Open to everybody", "Open to those who have been sent the link" (no final period), "Open to people you invite";  
  `/admin`'s rows are unchanged.  
- Tests (not run, Run Tests is empty): `tests/client-admin-creator.test.ts`, 1 new (the three cases on `/manage`);  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-137, contracts V166, `README.md`, tasks T289.  
- Not seen in a browser.  

2026-12-05 13:53  

## TWEAK274 Start And End Voting Words  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All user types  
all devices  

The feedback I am getting is that "Open" and "Close" doesn't make as much sense to users as "Voting has started" and "Voting has ended".  
Or "Start voting" and "End voting"  

Here are some of the changes:  

Change:  
"Voting opens on Sun, Dec 6 at 10:00 AM and stays open until you close it."  
to  
"Voting starts Sun, Dec 6 at 10:00 AM and continues until you end it."  

Change:  
"Open for voting and stays open until you close it."  
to
"Voting has started and continues until you end it."  

Change:
"Voting opened after "Go Live" and voting closed on Sat, Dec 5 at 1:58 PM."  
to  
"Voting ended Sat, Dec 5 at 1:58 PM."  

The new internal state mapping to "friendly names" is:   
INITIALIZED -> Completing poll setup  
EDITING -> Setting up  
AWAITING APPROVAL -> Being approved  
REJECTED -> Rejected  
WAITING TO OPEN -> Waiting for voting to start
OPEN -> Voting has started    
CLOSED -> Voting has ended  
ARCHIVED -> Hidden  

A new requirement is that the "friendly" states will even be used in the Admin Search dialog.  
![alt text](image-179.png)  

The label of the State field will  
change from:  
"State (Initiualized, Open, Closed, etc. )"  
to:  
"Poll State"   


I plan to go through the endire webapp to find all strings that need to change based on the new "friendly" state names.  
However, if you can reduce the tediousness of this task please proceed to make changes,  
and ask for clarification if needed. 

### RECOMMENDATION

Every "open / close" a person reads about voting becomes "start / end";  
the stored states, routes and class names keep their names.  
The inventory, as I would change it:  

- **The state words** (`STATE_WORDS`): your table as written ("Completing poll setup", "Voting has started", "Voting has ended" …);  
  `/admin` gets the same table, so its rows and card stop showing INITIALIZED, OPEN … ("all user types").  
- **The search dialog** (`manage.html`, `admin.html`): the label "Poll State";  
  the options read "Any state", "Completing poll setup", "Setting up" … "Hidden", their values unchanged.  
- **The card's when-line** (`whenPhrases`, both cards), with no "on" before a date:  
  - 'Voting starts after "Go Live"', 'Voting starts Sun, Dec 6 at 10:00 AM', "Voting starts after your poll is approved";  
  - "Voting has started" (no start date), "Voting started Sun, Dec 6 at 10:00 AM";  
  - "… and ends Sat, Dec 5 at 1:58 PM", "… and continues until you end it";  
  - a closed poll: "Voting ended Sat, Dec 5 at 1:58 PM." alone, as in your example, even when it had a start date.  
- **The state buttons**: "Open for voting" / "Close" become "Start voting" / "End voting" (on `/admin` "Open" / "Close" too);  
  "Hide Poll" stays;  
  their tooltips "Start voting on your poll", "End voting on your poll", and when disabled "Voting may not start while being approved." / "Voting may not end while setting up.";  
  the hide button's "Close it first." becomes "End voting first.".  
- **The wizard's Step 4 and Step 6** (both cards):  
  "Yes, as often as they like until voting ends", "Voters can change their vote until voting ends.";  
  'Voting starts after "Go Live".', "Voting starts at the date and time you choose.", "Voting continues until you end it.", "Voting ends at the date and time you choose.", and the help texts to match;  
  "Voting has started, so the start can't change.", "Voting has ended, so its dates can't change.".  
- Not changed: the server's messages (`pollsApi.ts`, never read on these screens in normal use), "Close" on dialogs, and "Finish editing the open poll first" (an open card, not voting).  

Options for the voting card itself (`pollCard.js`):  
- **Option A (recommended): include the voting card.**  
  "Closed for voting Dec 5" becomes "Voting ended Dec 5";  
  the Voting Instruction's schedule line becomes "Voting started …, and ends …" / "Voting has ended.", and "until voting closes" becomes "until voting ends";  
  `devScripts/VOTING-INSTRUCTIONS.md` is regenerated.  
  Pros: one vocabulary everywhere, as "all user types" asks;  
  Cons: the largest change (FR-011 and the voting-instruction tests too).  
- **Option B: the management pages only (`/manage`, `/admin`, both search dialogs).**  
  Pros: smaller;  
  Cons: voters still read "Closed for voting" until a later tweak.  

Tests (written, not run): `tests/client-admin-creator.test.ts`, `tests/client-admin-wizard.test.ts`, `tests/client-admin-info.test.ts`, `tests/client-admin-search.test.ts`, `tests/polls-editing-eligibility.test.ts`, and for A `tests/client-voting-instruction.test.ts`, `tests/client-card-foot.test.ts`, `tests/voting-instructions-script.test.ts`.  
Artifacts: spec (FR-128, FR-135 and a new FR), contracts, `README.md`, tasks T290.  
Answer "A" or "B", and name any line above you want worded differently.  

2026-12-05 15:25  

### ACCEPTED RECOMMENDATION

Option A, chosen by the developer: the management pages and the voting card.  
- `src/public/manageCard.js`, `src/public/adminCard.js`:  
  - the state words as in your table, now on `/admin` too (`adminCard.js` has its own `STATE_WORDS` and exposes `stateWords`);  
  - the when-line in start / end words with no "on" before a date;  
    a closed or hidden poll reads only "Voting ended Sat, Dec 5 at 1:58 PM.";  
  - the state buttons "Start voting" and "End voting" ("Hide Poll" and `/admin`'s "Archive" stay), their tooltips, and "End voting first.";  
  - Step 4 ("Yes, as often as they like until voting ends"), the "Voters may add choices" switch, Step 6 and its help, and the two locked-dates lines;  
  - on `/admin`, the editing status line now ends "Poll state: Setting up." instead of "Poll State Is: EDITING.".  
- `src/public/adminList.js`: the row's state in words.  
- `src/public/manage.html`, `src/public/admin.html`: the search field is labelled "Poll State", and its options read "Completing poll setup" … "Hidden";  
  the values searched are unchanged.  
- `src/public/pollCard.js`: "Voting ended <date>" on a closed card;  
  the Voting Instruction's dates sentences "Voting starts …, and ends …", "Voting started …, and ends …", "Voting ends …", "Voting has ended.";  
  "until voting ends".  
  `devScripts/VOTING-INSTRUCTIONS.md` is regenerated.  
- Not changed: the server's messages (`pollsApi.ts`, `votePath.ts`, such as "Voting has closed."), "Close" on dialogs, and the stored states.  
- Tests (not run, Run Tests is empty): `tests/client-admin-creator.test.ts` (1 new: the search dialog on both pages;  
  the /admin row and card in words), `tests/client-admin-wizard.test.ts`, `tests/client-admin-info.test.ts`, `tests/client-admin-search.test.ts`, `tests/client-admin-invitees.test.ts`, `tests/client-admin-choices-field.test.ts`, `tests/client-home.test.ts`, `tests/client-voting-instruction.test.ts`, `tests/client-maximized.test.ts`, `tests/client-wide-card.test.ts`, `tests/voting-instructions-script.test.ts`;  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-138 (superseding FR-128's words, FR-129's buttons and FR-132's tooltips) and the dates sentences of FR-010, contracts V167, `voting-instructions.md`, `data-model.md`, `README.md`, tasks T290.  
- Not seen in a browser.  

2026-12-05 15:53  


## TWEAK275 Space Below Create New Poll  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Regular user
non-phone device: 

As the same padding below the "back" icon and "Create New Poll" button  
as there is above it.  
This is shown in the screenshot below.  
![alt text](image-180.png)  

### RECOMMENDATION

Above the toolbar there is 10px (TWEAK246);  
below it there is none, because on `/manage` the view tabs are removed, which makes the toolbar the head's last row, and the head's last row loses its bottom margin (TWEAK251).  
- `src/public/manage-card-m3.css`, wider than a phone only: `.admin-head > .admin-toolbar:last-child{ margin-bottom:10px; }`, so the back arrow and Create New Poll have 10px below them as above, before the head's bevel.  
- `/admin` (its view tabs follow the toolbar) and the phone layout are unchanged.  
- Tests (written, not run): `tests/poll-card-assets.test.ts`.  
- Artifacts: spec, contracts, tasks T291.  

2026-12-05 15:56  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/manage-card-m3.css`, wider than a phone: `.admin-head > .admin-toolbar:last-child{ margin-bottom:10px; }`;  
  the back arrow and Create New Poll now have 10px below them, as above, before the head's bevel.  
- `/admin` and the phone layout are unchanged.  
- Tests (not run, Run Tests is empty): `tests/poll-card-assets.test.ts`, 1 new;  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-139, contracts V168, tasks T291.  
- Not seen in a browser.  

2026-12-05 15:57  

## TWEAK276 Half-Size Phone Back Arrow  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Phone device  
all user types  

The Back icon can be reduced to 50% the size:  
![alt text](image-181.png)  

![alt text](image-182.png)  

### RECOMMENDATION

On a phone the round back arrow is 48 × 48px with a 28px arrow (`src/public/phone-m3.css`), and its invisible touch area reaches 8px beyond it.  
Halved, it is 24 × 24px with a 14px arrow;  
the touch area stays 8px beyond it, 40px across, as for TWEAK272's buttons.  
The same `.back-arrow` is on every page that has one (`/manage`, `/admin`, Home, FAQ, Contact, Privacy, Terms).  

- **Option A (recommended): every page's back arrow, on a phone.**  
  Pros: one back arrow across the site;  
  Cons: changes pages the screenshots don't show.  
- **Option B: only the back arrow beside Create New Poll on `/manage` and `/admin` (`phone-manage-m3.css`, `phone-admin-m3.css`).**  
  Pros: exactly the two screenshots;  
  Cons: the other pages keep the larger arrow.  

Either way, wider screens are unchanged.  
Tests (written, not run): `tests/phone-sheets.test.ts`.  
Artifacts: spec, contracts, tasks T292.  

2026-12-05 16:02  

### ACCEPTED RECOMMENDATION

Option A, chosen by the developer: every page's back arrow, on a phone.  
- `src/public/phone-m3.css` (under 640px): `.back-arrow` 48px → 24px, its arrow 28px → 14px;  
  the `::after` halo still reaches 8px beyond it, a 40px touch area.  
- Wider screens are unchanged (40px).  
- Tests (not run, Run Tests is empty): `tests/phone-sheets.test.ts` (the back arrow leaves the 48px touch-target list, the old 48px check is now 24px, and 1 new test);  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-140, contracts V169, tasks T292.  
- Not seen on a phone.  

2026-12-05 16:03  


## TWEAK277 30px Phone Back Arrow  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Looks like I went to small with the Back icon.  
The tap area seems to be good at 30X30,  
but the icon itself can also be 30X30:  
![alt text](image-183.png)

### RECOMMENDATION

Make the round back arrow 30 × 30px on a phone, on every page as TWEAK276 did, with its arrow 18px (the same share of the circle as the 26px arrow in the wider screens' 40px circle).  
- `src/public/phone-m3.css`: `.back-arrow` 24px → 30px, `.back-arrow svg` 14px → 18px.  
- The invisible touch area still reaches 8px beyond the circle, so it grows to 46px across;  
  the tap area you measured stays inside it.  
- Wider screens are unchanged.  
- Tests (written, not run): `tests/phone-sheets.test.ts` (TWEAK276's size checks).  
- Artifacts: spec FR-140, contracts V169, tasks T293.  

2026-12-05 16:18  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/phone-m3.css` (under 640px): `.back-arrow` 30 × 30px, its arrow 18px, on every page;  
  the touch area reaches 8px beyond it, 46px across.  
- Tests (not run, Run Tests is empty): `tests/phone-sheets.test.ts` (TWEAK276's two checks now 30px and 18px);  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-140 and contracts V169 rewritten for 30px, tasks T293.  
- Not seen on a phone.  

2026-12-05 16:18  

## TWEAK278 Less Space Above The Admin Tabs On A Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Phone device  
admin user  
I'm working to make the phone palyout as dense as possible.  
Next request,  
reduce the padding between the "Create New Poll" button and the Poll Administration Tab menu,  
as shown in the screenshot below.  
![alt text](image-184.png)

### RECOMMENDATION

The space comes from two 48px minimum heights in `src/public/phone-admin-m3.css`:  
the toolbar's (the 24px Create New Poll and 30px back arrow are centred in it, leaving about 9px under the arrow) and each tab's (its label centred in 48px, leaving about 16px above the words).  

- **Option A (recommended): shrink the toolbar to its tallest control, 48px → 30px.**  
  `margin-top` -5px → 4px, so the space above the back arrow stays as it is;  
  about 9px less space above the tabs.  
  Pros: no touch target shrinks;  
  Cons: the smaller saving.  
- **Option B: A, plus the tabs 48px → 36px tall, each with an invisible touch area reaching 6px above and below (48px, as now).**  
  About 15px less space in all, and the line under the active tab moves up with it.  
  Pros: the densest;  
  Cons: the touch areas of the tabs reach into the toolbar's space and the list's top edge.  

Either way, `/manage` (no tabs) and wider screens are unchanged.  
Tests (written, not run): `tests/poll-card-assets.test.ts` (TWEAK247's toolbar check), `tests/phone-sheets.test.ts` for B.  
Artifacts: spec, contracts, tasks T294.  

2026-12-05 16:29  

### ACCEPTED RECOMMENDATION

Option B, chosen by the developer, done another way for the tabs.  
- `src/public/phone-admin-m3.css` (under 640px):  
  - the toolbar's `min-height` 48px → 30px, `margin-top` -5px → 4px, so the space above the back arrow is unchanged and about 9px less is left under it;  
  - the tab bar's margin `0 0 16px` → `-6px 0 10px`: it sits 6px higher, and 6px less is left below it.  
- The tabs could not take an invisible touch area: their `::after` draws the line under the active tab, their `::before` the hover layer, and they clip what overflows.  
  So each tab keeps its 48px box (the touch target), and the bar overlaps the toolbar's foot by 6px instead;  
  the words sit about 15px higher in all and the list 21px higher, as with 36px tabs, but the active line is 6px further below the words than it would be on a 36px tab.  
- `/manage` and wider screens are unchanged.  
- Tests (not run, Run Tests is empty): `tests/poll-card-assets.test.ts` (TWEAK247's toolbar check), `tests/phone-sheets.test.ts` (1 new);  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-141, contracts V170, tasks T294.  
- Not seen on a phone.  

2026-12-05 16:32  

## TWEAK279 Title And Voting Notes  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I made a change to a font-size for
Regular and Admin users:  
  .poll-admin-card .m3-datetime{
    font-size:max(16px, var(--md-sys-typescale-body-medium-size));
    line-height:24px;
  }

I would also like to make some changes to the 
Poll Administration/Poll Management 
"Step 2 - Title & Tags" page,
all user types
all devices: 

Change  
"Step 2 - Title & Tags"   
to:
"Step 2 - Title and Notes"

Also, referring to this image:  
![alt text](image-185.png) 

A: Change the label 
"Notes"  
to  
"Voting Notes"  

B: change the font to  
--crowdpoll-branding-labels-font  
and make the size match the title and subtitle fields.  

c: change the help text to: 
"Optional notes to guide the voters"  

d: change the limit from 6000 to 300 characters

### RECOMMENDATION

Your `.m3-datetime` font-size change is already in the phone sheets and needs nothing more.  
In both cards (`src/public/manageCard.js`, `src/public/adminCard.js`):  
- Step 2's name becomes "Title and Notes", so its heading reads "Step 2 · Title and Notes" (the heading keeps its "·"), and the next-step line "Step 2, Title and Notes: …".  
- A: the field's label, its ⓘ dialog's heading and the Summary's link read "Voting Notes".  
- B: the notes, shown and while being edited, use `--crowdpoll-branding-labels-font` at the Title's size (17px wider than a phone;  
  on a phone the sheets already give both the same size), through a new class `m3-field--poll-notes` so the Custom Email Message keeps its font.  
- C: the help under the field reads "Optional notes to guide the voters".  
- D: the limit is 300 characters in the editor (`notesEditor.js`) and on the server (`src/polls/notes.ts` `NOTES_MAX`).  
  Notes already longer than 300 stay as they are until their owner edits them;  
  the editor then refuses Done, Next and Save until they are cut to 300, as it does now above 6000.  
- Tests (written, not run): `tests/client-admin-wizard.test.ts`, `tests/client-admin-choices-field.test.ts`, `tests/client-admin-info.test.ts`, `tests/client-admin-field-click.test.ts`, and a server test for the 300 limit.  
- Artifacts: spec, contracts, `README.md`, `postman/openapi.json` if it states the limit, tasks T295.  

2026-12-05 16:40  

### ACCEPTED RECOMMENDATION

Implemented as recommended.  
- `src/public/manageCard.js`, `src/public/adminCard.js`:  
  - Step 2 is "Title and Notes" ("Step 2 · Title and Notes", and "Step 2, Title and Notes: …" in the next-step line);  
  - the field, its ⓘ dialog and the Summary's link read "Voting Notes", and the help under it "Optional notes to guide the voters";  
  - the field carries the new class `m3-field--poll-notes` (a `fieldClass` option of `m3RichTextField`), so the Custom Email Message is untouched.  
- `src/public/manage-card-m3.css`, `src/public/admin-card-m3.css`: the notes, shown and being edited, in `--crowdpoll-branding-labels-font`, 17px / 1.4 wider than a phone, as the Title;  
  on a phone the phone sheets already size both alike.  
- `src/polls/notes.ts` and `src/public/notesEditor.js`: `NOTES_MAX` 6000 → 300;  
  the populate script follows it.  
  Notes already longer than 300 stay until edited, and the editor then refuses Done, Next and Save above 300.  
- Your `.m3-datetime` change in the phone sheets was left as you made it.  
- No API document or README line stated the 6000 limit.  
- Tests (not run, Run Tests is empty): `tests/client-admin-wizard.test.ts`, `tests/client-admin-choices-field.test.ts`, `tests/client-admin-info.test.ts`, `tests/client-admin-field-click.test.ts`, `tests/client-notes-editor.test.ts`, `tests/poll-notes.test.ts` and `tests/field-limits.test.ts` (300 on the server and in the editor), `tests/populate-poll.test.ts`, `tests/poll-card-assets.test.ts` (1 new: the font);  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-142, contracts V171, tasks T295.  
- Not seen in a browser.  

2026-12-05 17:20  

## TWEAK280 One-Line Message And Notes Fields  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I made some changes to fonts in:  
admin-card-m3.css  
tabs-modal-m3.css  
manage-card-m3.css  
phone-manage-m3.css  
phone-admin-m3.css
admin.css

For all devices  
add user types:  
![alt text](image-186.png)  

Set the height of the fields shown with a red rectable to one line height.

### RECOMMENDATION

Read "add user types" as "as the user types": each field starts one line tall and grows with its text.  
Your font changes stay as they are.  

- Link Preview Message, Custom Email Message and Voting Notes, shown and while being edited, start one line tall on every device;  
  on `/manage` the Link Preview Message text area starts with one row on larger screens too.  
- On a phone the shown field is 24px tall, with a halo that keeps its 48px touch target.  

### ACCEPTED RECOMMENDATION

- `src/public/manage-card-m3.css`, `src/public/admin-card-m3.css`: `.wizard-notes-preview` and `.notes-editor-text` start at one line (`--md-sys-typescale-body-large-line-height`) instead of two and three;  
  the Choices preview keeps its two lines.  
- `src/public/phone-manage-m3.css`, `src/public/phone-admin-m3.css`: both `min-height:24px`, and a `::after` halo (`inset:-12px 0`) on the shown field.  
- `src/public/manageCard.js`: the Link Preview Message text area has `rows = 1` on every device.  
- Tests: `tests/phone-sheets.test.ts` (updated) and `tests/client-admin-creator.test.ts` (a new larger-screen test);  
  written, not run (Run Tests not ticked).  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-143, contracts V172, tasks T296.  
- Not seen in a browser.  

2026-12-05 18:36  

## TWEAK281 Link Preview Help Under The Label On A Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-187.png)  

### RECOMMENDATION

On a phone, put the Link Preview Message's help directly under its label on `/admin`, as `/manage` already does;  
on both pages set that help at `/admin`'s size, letter spacing and line height for the help below a field.  
Larger screens are unchanged.  

### ACCEPTED RECOMMENDATION

- `src/public/adminCard.js`: the Link Preview Message passes `fieldClass: "m3-field--link-preview"`;  
  on a phone `m3RichTextField` moves that field's help into the field box, under the label;  
  the counter stays below the field.  
- `src/public/admin-card-m3.css`: the moved help gets `margin:0 0 4px` and the labels font, as on `/manage`.  
- `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`: `.m3-field--link-preview .m3-field-box > .m3-field-support` uses the body-small size, line height `* .8` and letter spacing `* .6`;  
  this replaces `/manage`'s `line-height:0.75lh`.  
- Tests: a new `/admin` phone and larger-screen test in `tests/client-admin-creator.test.ts`, a new CSS test and an updated one in `tests/phone-sheets.test.ts`;  
  the TWEAK213 test now expects one row (left over from TWEAK280).  
  Written, not run (Run Tests not ticked).  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-144, contracts V173, tasks T297.  
- Not seen in a browser.  

2026-12-05 19:00  



## TWEAK282 Message Help Under The Label On Every Device  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All device types 
All user types

Ensure that the support text for Link Preview Message  
and Custom Email Message is rendered under the label,  
not under the field.  

![alt text](image-188.png)  

### RECOMMENDATION

On every device, on `/manage` and `/admin`, put the Link Preview Message's and Custom Email Message's help directly under the label;  
keep the help at the size, letter spacing and line height of the help below a field, and leave the character counter alone at the right below the field.  
This extends TWEAK281, which did it on phones only.  

### ACCEPTED RECOMMENDATION

- `src/public/adminCard.js`, `src/public/manageCard.js`: `m3RichTextField` takes a new `supportAbove` option;  
  it adds `m3-field--support-above` and moves the help into the field box on every device.  
  The Link Preview Message (`/admin`) and the Custom Email Message (both pages) pass it;  
  `/manage`'s Link Preview text area, whose help was already above, carries the class too.  
  TWEAK281's phone-only move is replaced.  
- `src/public/admin-card-m3.css`, `src/public/manage-card-m3.css`: `.m3-field--support-above .m3-field-box > .m3-field-support` in the labels font, body-small size, line height `* .8`, letter spacing `* .6`, `margin:0 0 4px`;  
  `.m3-field--support-above .m3-field-below` puts the counter at the right.  
- `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`: TWEAK281's phone rules are removed, the card sheets now covering every device.  
- Tests: `tests/client-admin-creator.test.ts` checks both fields on both pages, on a phone and a larger screen;  
  `tests/phone-sheets.test.ts` checks the card-sheet rules.  
  Written, not run (Run Tests not ticked).  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-145, contracts V174, tasks T298.  
- Not seen in a browser.  

2026-12-05 19:11  

## TWEAK283 Shorter Title Fields And Keyword Chips On A Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

for phone device,  
all user types:  

![alt text](image-190.png)  

### RECOMMENDATION

On a phone, on `/manage` and `/admin`, make the Title and Subtitle fields 36px tall instead of 48px (25% less), and the keyword chips 24px instead of 48px (half);  
the keyword input beside the chips shrinks with them, and the remove (×) button keeps a 48px touch target through its halo.  

### ACCEPTED RECOMMENDATION

- `src/public/phone-manage-m3.css`, `src/public/phone-admin-m3.css`:  
  `textarea[id^="pollTitle-"]` and `textarea[id^="pollSubtitle-"]` take `min-height:36px; padding-block:6px` (the other fields keep 48px);  
  `.m3-chip` and `.m3-chip-input` are `height:24px`;  
  `.m3-chip-remove` is 24px square with `line-height:24px`, and its `::after` halo is `inset:-12px`.  
- Tests: `tests/phone-sheets.test.ts` checks both phone sheets;  
  written, not run (Run Tests not ticked).  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-146, contracts V175, tasks T299.  
- Not seen in a browser.  

2026-12-05 19:22  

## TWEAK284 Narrower Card Icons And Full-Width Panels On A Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Phone device,  
all user types  

reduce the left and right padding of the icons to 50% of what it is now  
as shown by the red lines in the image below.    
This will free up space for the state label so that they can all be on the same line.  

Eliminate the margin/padding marked by the red rectangle in the image

![alt text](image-192.png)

### RECOMMENDATION

On a phone, on `/manage` and `/admin`, make the icon buttons in a poll card's head 38px wide instead of 48px;  
that halves the space on each side of the 28px icon (10px to 5px), and their halo keeps the touch target.  
Remove the card's 20px side padding around its Summary, dates and other panels, so they reach the card's sides;  
the card's head (state and icons) keeps its padding.  

### ACCEPTED RECOMMENDATION

- `src/public/phone-manage-m3.css`, `src/public/phone-admin-m3.css`:  
  `.card-readonly-header .card-actions .admin-icon-btn` and `.actions-menu-trigger` are `width:38px`;  
  the ⋮ buttons in the invitee rows keep 48px.  
  `.card-readonly` takes `margin-inline:-20px`, cancelling the card's 20px phone padding (`phone-m3.css`) for the panels only.  
- Tests: a new test in `tests/phone-sheets.test.ts` for both phone sheets;  
  written, not run (Run Tests not ticked).  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-147, contracts V176, tasks T300.  
- Not seen in a browser.  

2026-12-05 19:35  

## TWEAK285 Full-Width Step Panels On A Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Eliminate the  margin/padding to the left and right of the Step panels  
as indicated by the red rectangles in the image.  
![alt text](image-194.png)

### RECOMMENDATION

On a phone, on `/manage` and `/admin`, remove the card's 20px side padding around the wizard's Step panel, so the panel reaches the card's sides, as TWEAK284 did for the read-only panels;  
the stepper, Cancel and Save changes keep the card's padding.  

### ACCEPTED RECOMMENDATION

- `src/public/phone-manage-m3.css`, `src/public/phone-admin-m3.css`: `.wizard-panel` takes `margin-inline:-20px`.  
- Tests: `tests/phone-sheets.test.ts` checks both phone sheets;  
  written, not run (Run Tests not ticked).  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-148, contracts V177, tasks T301.  
- Not seen in a browser.  

2026-12-05 19:43  

## TWEAK286 Padded Message Fields In The Labels Font On A Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Phone device,  
all user types:  

Previously, I requested one line of text for the  
Custom email message  
Link preview message
fields.  

That is too small in height.  
Let's make it still one line of text, but 8px padding above and below the text.  

![alt text](image-195.png)  

Also, the font for 
Custom email message  
Link preview message
Voting notes
will be 
--crowdpoll-branding-labels-font  

### RECOMMENDATION

On a phone, on `/manage` and `/admin`, keep the Link Preview Message and Custom Email Message one line tall, with 8px above and below the text (40px);  
their halo grows the touch target to 48px.  
Set those two and the Voting Notes in `--crowdpoll-branding-labels-font`, shown and while being edited.  

### ACCEPTED RECOMMENDATION

- `src/public/phone-admin-m3.css`, `src/public/phone-manage-m3.css`:  
  `.m3-field--support-above .wizard-notes-preview` takes `padding-block:8px`, its `::after` halo `inset:-4px 0`;  
  `.m3-field--notes .wizard-notes-preview` and `.notes-editor-text` take the labels font.  
- `src/public/phone-manage-m3.css`: `/manage`'s Link Preview text area (`.m3-field--link-preview .m3-field-input`) is `min-height:40px; padding-block:8px`;  
  it was already in the labels font.  
- The editor, once open, keeps its 12px padding.  
- Tests: `tests/phone-sheets.test.ts` checks both phone sheets;  
  written, not run (Run Tests not ticked).  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-149, contracts V178, tasks T302.  
- Not seen in a browser.  

2026-12-05 19:58  

## TWEAK287 Prev Button Beside The Step Heading  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A new requirement for the 
Poll Setup Steps.  
All user types  
all devices  

There will now be a "<< Prev" button.  
Of course, it navigates to the previous step,  
similar to how the "Next >>" button navigates to the next step.  

The Stepnumber and name will be centerd between the two buttons,  
of in the equivalent location when the buttons are not present on 
Step 1 (Prev)  and Step 6 (Next) steps.  

![alt text](image-196.png)

### RECOMMENDATION

On every device, on `/manage` and `/admin`, give each step a top row of "<< Prev", the centred "Step N · name" heading and "Next >>";  
Prev goes back one step and is never blocked;  
Step 1 has no Prev and Step 6 no Next, an empty spacer keeping the heading centred.  
The Next under the step stays as it is.  

### ACCEPTED RECOMMENDATION

- `src/public/manageCard.js`, `src/public/adminCard.js`: a new `prevButton()` (`m3-filled-btn wizard-prev`, aria-label "Previous step") calls `goToStep(wizard.step - 1)`, which keeps its usual checks (an open editor over its limit, duplicate choices, choice deletions);  
  `buildStepPanel` always builds the top row, which was phone-only and held Next alone.  
- `src/public/manage-card-m3.css`, `src/public/admin-card-m3.css`: `.wizard-panel-top` is a grid of `1fr auto 1fr`, with the heading centred, Prev at the start and Next at the end.  
- `src/public/phone-manage-m3.css`, `src/public/phone-admin-m3.css`: their flex rules for the row are removed.  
- Larger screens now show Next beside the heading as well as under the step.  
- Tests: `tests/client-admin-wizard.test.ts` has one updated test and two new ones (Prev and Next on larger screens, going back;  
  Step 6's spacer);  
  written, not run (Run Tests not ticked).  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-150, contracts V179, tasks T303.  
- Not seen in a browser.  

2026-12-05 20:06  

## TWEAK288 Copy Link Room, Narrower Icons And Step Name Link On A Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For phone device,  
regular users  
Add padding above the "Copy poll link" button,  
![alt text](image-197.png)

Just as there is for phone device, admin users:  
![alt text](image-198.png)  

For phone devices  
all user types  

Refer top this image:  
![alt text](image-199.png)  

A: reduce the left and right padding for the icons even further.  
75% of what it is now.  

B: Do not make the Step number a link. 

C: add space between the text and the underline for the Step N text,  
Just as there is in the Summary text.  

### RECOMMENDATION

On a phone:  

- Copy poll link (`/manage`): add 6px above it, the extra height `/admin`'s 24px summary lines give over `/manage`'s 18px, without changing `/manage`'s line spacing.  
- A (both pages): make the card head's icon buttons 36px wide;  
  4px each side of the 28px icon, 75% of 5px (3.75px) rounded to a whole pixel so the icons stay sharp.  
- B (both pages): "Step N, " becomes plain text;  
  only the step's name stays a link, and it still opens editing at that step.  
- C (both pages): set the step name's underline 3px below the text, as the Summary's links are.  

### ACCEPTED RECOMMENDATION

- `src/public/phone-manage-m3.css`: `.wizard-summary .wizard-summary-copy-link{ margin-top:6px; }`.  
- `src/public/phone-manage-m3.css`, `src/public/phone-admin-m3.css`: card head icons `width:36px`;  
  `.card-publish-step-link{ text-underline-offset:3px; }`.  
- `src/public/manageCard.js`, `src/public/adminCard.js` (`buildPublishStep`): "Step N, " is a text node before the link, which holds the step's name;  
  its aria-label is unchanged.  
- Tests: `tests/phone-sheets.test.ts` (updated) and `tests/client-admin-wizard.test.ts` (the link holds only the name);  
  written, not run (Run Tests not ticked).  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-151, contracts V180, tasks T304.  
- Not seen in a browser.  

2026-12-05 20:18  


## TWEAK289 Taller Custom Email Preview On A Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Phone devices 
all user types  
Double the height of the Custom Email field preview field:  
![alt text](image-200.png)

### RECOMMENDATION

On a phone, on `/manage` and `/admin`, make the Custom Email Message preview 80px tall, twice TWEAK286's 40px (one line and 8px above and below);  
the Link Preview Message keeps 40px.  

### ACCEPTED RECOMMENDATION

- `src/public/manageCard.js`, `src/public/adminCard.js`: the Custom Email Message field gets the class `m3-field--email-message`.  
- `src/public/phone-manage-m3.css`, `src/public/phone-admin-m3.css`: `.m3-field--email-message .wizard-notes-preview{ box-sizing:border-box; min-height:80px; }`.  
- Tests: `tests/phone-sheets.test.ts` and `tests/client-admin-creator.test.ts` (the class);  
  written, not run (Run Tests not ticked).  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-152, contracts V181, tasks T305.  
- Not seen in a browser.  

2026-12-05 20:27  

## TWEAK290 Custom Email Preview Text At The Bottom On A Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Phone device  
all user types  

Position the the Custom email Message preview  
down to just 2px above the black line  
as shown in this image:  
![alt text](image-201.png)

### RECOMMENDATION

On a phone, on `/manage` and `/admin`, set the Custom Email Message preview's text at the bottom, 2px above the field's line;  
the preview keeps the 40px height you set after TWEAK289 (one line and its padding), so the space moves above the text.  

### ACCEPTED RECOMMENDATION

- `src/public/phone-manage-m3.css`, `src/public/phone-admin-m3.css`: `.m3-field--email-message .wizard-notes-preview` is a column flexbox with `justify-content:flex-end` and `padding-bottom:2px`;  
  text running past two lines is still cut off, as before.  
- Tests: `tests/phone-sheets.test.ts`, which also now expects your 40px instead of TWEAK289's 80px;  
  written, not run (Run Tests not ticked).  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-153, contracts V182, tasks T306.  
- Not seen in a browser.  

2026-12-05 20:42  

## TWEAK291 Manage Step 1 Styled As On Admin  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Phone user  
all user types  

I am getting the styling of the Step 1 panel  
for regular users messed up.  
Rescue me from this issue.  

This image shows it for regular users:  
![alt text](image-203.png)  

This shows it for admin users:  
![alt text](image-202.png)  

Ask if you need clarification,  
but the fonts and font sizes,  
and line heights  
all seem to be branding-label font etc.

### RECOMMENDATION

`/manage`'s card and phone sheets differ from `/admin`'s in three uncommitted values;  
set each back to `/admin`'s, and leave everything else as it is:  

1. `manage-card-m3.css` `.poll-admin-card` was in `--crowdpoll-branding-labels-font`, so every heading, radio label, field label and switch label lost the title font;  
   `/admin` uses `--crowdpoll-branding-title-font`.  
2. `phone-manage-m3.css` set the fields' and previews' text on 16px lines, so a second line of the Custom Email Message overlapped;  
   `/admin` uses 24px.  
3. `phone-manage-m3.css` set the Link Preview and Custom Email Message previews' padding to 0px;  
   `/admin` uses 8px.  

### ACCEPTED RECOMMENDATION

- `src/public/manage-card-m3.css`: `.poll-admin-card{ font-family:var(--crowdpoll-branding-title-font); }`;  
  the support text, Summary sentences and message fields keep the labels font from their own rules.  
- `src/public/phone-manage-m3.css`: the fields' text `line-height:24px`;  
  `.m3-field--support-above .wizard-notes-preview{ padding-block:8px; }`.  
- Kept as you set them: the Custom Email preview's 30px minimum (both pages), and `/manage`'s older, tighter line heights for radio and switch support text.  
- Tests: `tests/phone-sheets.test.ts` now expects your 30px Custom Email preview (it expected TWEAK290's 40px);  
  the existing tests for the 24px line height and 8px padding pass again with the values restored.  
  Written, not run (Run Tests not ticked).  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-154, contracts V183, tasks T307.  
- Not seen in a browser.  

2026-12-05 20:52  



## TWEAK292 Tighter Card Head On A Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Phone device  
all user types  

Refer top this image:  
![alt text](image-204.png)  

A: reduce this margin/padding by 50%  

B: reduce the padding between icons even further to 50% of what it is now  

C: reduce the margin/padding by 50% 

### RECOMMENDATION

On a phone, on `/manage` and `/admin`, for a poll card's head:  

- A: halve the card's padding above the head, 20px to 10px.  
- B: halve the space between the icons, 24px to 12px:  
  each button 32px wide (2px each side of the 28px icon, from 4px) and the buttons 8px apart (from 16px).  
  The touch halos now overlap a little, so a tap between two icons goes to the nearer one.  
- C: halve the gap between the head's top row and the next-step line, 16px to 8px.  
  Part of the space that remains is the 48px-tall icon buttons, which are taller than the state text.  

### ACCEPTED RECOMMENDATION

- `src/public/phone-manage-m3.css`, `src/public/phone-admin-m3.css`:  
  card head icons `width:32px`;  
  `.card-readonly-header .card-actions{ gap:8px; }`;  
  `.poll-admin-card:has(> .card-readonly-header){ padding-top:10px; }`, so the setup wizard keeps its 20px;  
  `.card-readonly-header{ row-gap:8px; }`.  
- Tests: `tests/phone-sheets.test.ts` (the TWEAK284 test updated);  
  written, not run (Run Tests not ticked).  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-155, contracts V184, tasks T308.  
- Not seen in a browser.  

2026-12-05 21:04  

## TWEAK293 Poll Query Tab And Poll Setup Incomplete State  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Refer to this image:  
![alt text](image-205.png)  

For all devices  

For Admin user:
A: Change the Poll Administration Tab item  
from  
"Search"  
to  
"Poll Query"  

For All user types,  
All devices:  
B: Change the state Friendly Name  
From  
Completing poll setup  
TO  
Poll setup incomplete  

### RECOMMENDATION

- A: on `/admin` (the administrator's page), rename the tab "Search" to "Poll Query";  
  `/manage`'s tab, the panel's own Search button and the site's Search tab keep "Search".  
- B: on every page, for every user type, the INITIALIZED state reads "Poll setup incomplete" instead of "Completing poll setup":  
  the card head, the result rows and the search dialog's Poll State list.  

### ACCEPTED RECOMMENDATION

- `src/public/admin.html`: the search tab reads "Poll Query";  
  the INITIALIZED option reads "Poll setup incomplete".  
- `src/public/manage.html`: the INITIALIZED option reads "Poll setup incomplete".  
- `src/public/adminCard.js`, `src/public/manageCard.js`: `STATE_WORDS.INITIALIZED` is "Poll setup incomplete" ("poll setup incomplete" mid-sentence).  
- `README.md`: the state list.  
- Tests: `tests/client-admin-creator.test.ts` (the state words updated, a new test for the tab's name);  
  written, not run (Run Tests not ticked).  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-156, contracts V185, tasks T309.  
- Not seen in a browser.  

2026-12-05 22:03  


## TWEAK294 Sentence Case Button Labels  
[x] Ready for Implementation  
[-] Resolved (accepted as-is)  
[ ] Run Tests  

Material 3 button labels are to be Capitalized first word and lower case subsequent words.  

Enumerate all buttons where where this guideline is not followed,  
then I will decide if the text should change. 

### RECOMMENDATION

These labels are not in sentence case;  
each line gives the label, where it is, and the sentence-case form.  
Tell me which to change ("all", "all but 1d, 2", a list of numbers), and I will change the code, the tests and every instruction text that quotes the label.  

1. Buttons with visible text:  
   - a. "Create New Poll": `/manage`, `/admin` header → "Create new poll"  
   - b. "Awaiting Approval": `/manage`, `/admin` list buttons → "Awaiting approval"  
   - c. "Collapse Search" / "Expand Search": `/manage`, `/admin` → "Collapse search" / "Expand search"  
   - d. "Go Live": the card head, the wizard and the Summary, `/manage`, `/admin` → "Go live";  
     it is also quoted in the state names and instructions (`Waiting to "Go Live"`, `after "Go Live"`), which would change with it.  
   - e. "Re-attempt Screening": `/admin` card → "Re-attempt screening"  
   - f. "Hide Poll": `/manage` state button and its confirm dialog → "Hide poll"  
   - g. "Delete This Poll", "Archive This Poll": the confirm dialogs, `/manage`, `/admin` → "Delete this poll", "Archive this poll"  
   - h. "I Understand": the cookie banner → "I understand"  
   - i. "Create Account": create-account and invite cards → "Create account"  
   - j. "Save User Name", "Send Verification Link", "Delete Account": `/profile` → "Save user name", "Send verification link", "Delete account"  
   - k. "Email a Log in link": `/login` → "Email a log in link"  
2. Menu items (M3 menus use sentence case too):  
   - a. the card's actions menu, `/manage`, `/admin`: "Duplicate This Poll", "Copy Poll Link", "Re-attempt Screening", "Archive Poll", "Hide Poll", "Delete This Poll"  
   - b. the site menu: "Create Poll", "Edit Profile", "Site Settings", "Contact Us";  
     and the "Create Poll" link in an empty tab's notice.  
3. Tabs (not buttons, but M3 tabs use sentence case too):  
   - a. home tabs: "Your Polls", "Polls You Voted In", "Polls You Created", "Private Polls Shared With You", "Polls You Are Following", "Live Results"  
   - b. the poll's extras tabs (names shown as tooltips): "Poll Results", "Voting Trend", "Who Voted"  
4. Tooltips and screen-reader names of icon buttons only: "Show Poll Details", "Clear Search Terms", "View Poll", "Add to Live Results".  

Left out because they already follow the guideline or are names: "Sign in with Google" (and Apple, Microsoft), "Login with Amazon" (Amazon's own wording), "FAQ", "OK", "<< Prev", "Next >>", "Copy poll link", "Paste choices", "Save changes", "Cast this vote".  
If "Live Results" is the tab's proper name, it would stay capitalized in "Add to Live Results".  

2026-12-05 22:01  

### ACCEPTED RECOMMENDATION

Accepted as-is by the developer: no label changes.  
The list above stays as the record of the labels not in sentence case.  

2026-12-05 22:07  

## TWEAK295 Step Change Scrolls Back To The Poll On A Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For all user types  
phone device  

When a poll enters edit mode with the interface that has numbered tabs for each step,  
currently, the intial position is with the zebra-striped entry for that poll at the top, just under the 
row with Back icon and "Create New Poll"button.  

The new requirement is that every time the Step changes,  
either by clicking "<< Prev" or "Next >>" or by clicking a numbered icon,  
the edit panel is scrolled back to the initial position.  

### RECOMMENDATION

On a phone, on `/manage` and `/admin`, after each step change ("<< Prev", "Next >>" or a numbered circle), scroll the page back to where editing opened:  
the poll's zebra-striped row at the top, just under the row with the Back icon and "Create New Poll".  
Wider screens keep their position.  

### ACCEPTED RECOMMENDATION

- `src/public/manageCard.js`, `src/public/adminCard.js` (`goToStep`): after the new step is drawn, on a phone, call `deps.onStepChange(pid)`;  
  a step change refused (a duplicate choice, a declined deletion) does not scroll.  
- `src/public/manageList.js`, `src/public/adminList.js`: `rowToTop(pid)` makes room after the list and scrolls the row to the top, as a click on the row does.  
- Tests: `tests/client-admin-wizard.test.ts` (Next and Prev each scroll the row on a phone, none on wider screens);  
  written, not run (Run Tests not ticked).  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-157, contracts V186, tasks T310.  
- Not seen in a browser.  

2026-12-05 22:08  


## TWEAK296 Sentence Case For The Listed Buttons  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For TWEAK294,  
change all the items in 1. except Go Live.  
Go Live is a special case and should not be changed.  

Do not change 2., 3. or 4. 

### RECOMMENDATION

Put every button of TWEAK294's list 1 in sentence case except "Go Live" (1d):  

- a. "Create new poll";  
  b. "Awaiting approval";  
  c. "Collapse search" / "Expand search";  
  e. "Re-attempt screening" (the card's button);  
  f. "Hide poll" (the `/manage` state button and its dialog);  
  g. "Delete this poll", "Archive this poll" (the dialogs);  
  h. "I understand";  
  i. "Create account" (the button; the card's and page's title stays "Create Account");  
  j. "Save user name", "Send verification link", "Delete account" (the dialog's button; the footer link stays);  
  k. "Email a log in link".  
- The menu items, tabs, tooltips and screen-reader names (lists 2–4) keep their wording, so the actions menu still reads "Hide Poll", "Delete This Poll" and "Re-attempt Screening".  

### ACCEPTED RECOMMENDATION

- `src/public/admin.html`, `src/public/manage.html`: Create new poll, Awaiting approval, Collapse search.  
- `src/public/adminList.js`, `src/public/manageList.js`: Expand search / Collapse search;  
  the dialogs' Delete this poll, Archive this poll (`/admin`), Hide poll (`/manage`).  
- `src/public/adminCard.js`, `src/public/manageCard.js`: the Re-attempt screening button;  
  `/manage`'s Hide poll state button.  
- `src/public/app.js` (I understand), `src/public/createAccountCard.js` (Create account), `src/public/profileCard.js` (Save user name, Send verification link, Delete account), `src/public/loginCard.js` (Email a log in link).  
- Docs: `README.md` and `devScripts/COLOR-CONTRAST.md` where they name these buttons.  
- Tests updated to find the buttons by their new text: `client-admin-creator`, `client-admin-search`, `client-create-account-link`, `client-delete-account`, `client-honeypot`, `client-login-card`, `client-profile-snackbar`, `client-terms-box`;  
  written, not run (Run Tests not ticked).  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-158, contracts V187, tasks T311.  
- Not seen in a browser.  

2026-12-05 22:09  

## TWEAK297 Admin Search Panel Worded As A Query  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Admin users,  
all devices


As shown in the image below,  
rename "search" button to "Run query".  

Rename "Reset search fields"  
to "Reset query fields".  

Rename "Collapse search" to "Collapse query form".  

![alt text](image-206.png)  

And, not shown in image,  
rename "Expand search" to "Expand query form".  

### RECOMMENDATION

On `/admin` only (the administrators' page, as with TWEAK293's Poll Query tab), on every device:  

- "Search" → "Run query" (both copies, above and below the fields);  
- "Reset search fields" → "Reset query fields" (both copies);  
- "Collapse search" → "Collapse query form";  
  "Expand search" → "Expand query form".  

`/manage` keeps its Search wording.  

### ACCEPTED RECOMMENDATION

- `src/public/admin.html`: the two submit buttons, the two reset labels and the toggle's first label.  
- `src/public/adminList.js`: the toggle's text after folding and unfolding.  
- `README.md`: the Search entry names `/admin`'s wording.  
- Tests: `tests/client-admin-search.test.ts`, `tests/phone-sheets.test.ts` (the new wording), `tests/client-admin-creator.test.ts` (a new test: `/admin` worded as a query, `/manage` unchanged);  
  written, not run (Run Tests not ticked).  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-159, contracts V188, tasks T312.  
- Not seen in a browser;  
  on a phone, "Reset query fields" still wraps beside its icon as "Reset search fields" did.  

2026-12-06 00:17  


## TWEAK298 Shorter Add-Choices And Link Poll Summary Sentences  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


I changed some text in the  
    const WHO_OPTIONS = [ 
in  
      `src/public/manageCard.js`
      `src/public/adminCard.js`  

For all devices,  
all user types, 
In the Summary Text for a poll, 
change  the summary sentence:  
"Voters may add choices: Yes"  
to   
"Voters may add choices."  

Remove the summary sentence:  
"Voters may add choices: No."


For all devices,  
all user types:  
Change Summary Text.  
Change the following sentence:  
"Your poll is a Private Poll. Votes are anonymous. Anyone you send the link to can vote."  
to:  
"Anyone you send the link to can vote. Votes are anonymous."   

### RECOMMENDATION

On every device, for every user type, in the Summary Text on `/manage` and `/admin`:  

- Voters may add choices: say "Voters may add choices." (a link to Step 3) when the switch is on;  
  say nothing when it is off.  
- An *Anyone you send the link to* poll: "Anyone you send the link to can vote. Votes are anonymous.";  
  with who-voted-for-what shown, "Anyone you send the link to can vote. Users can see who voted for what.".  
  Copy poll link and the link preview sentence still follow.  
- Invitation and public polls keep "Your poll is a Private Poll. …" and "Your poll is a Public Poll. …".  
- Your `WHO_OPTIONS` text edits are kept as you made them.  

### ACCEPTED RECOMMENDATION

- `src/public/manageCard.js`, `src/public/adminCard.js` (`buildSummary`): the add-choices line only when on;  
  a link poll's line starts with its sharing sentence, then the anonymity sentence.  
- `README.md`: the summary and Voters may add choices entries.  
- Tests: `tests/client-admin-wizard.test.ts` and `tests/client-admin-choices-field.test.ts` (the new sentences, no line when off;  
  the voted-poll test reaches Step 3 through the choices link instead of "No");  
  written, not run (Run Tests not ticked).  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-160, contracts V189, tasks T313.  
- Not seen in a browser.  

2026-12-06 00:52  



## TWEAK299 One-Line Choices Preview Without Cancel  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All user types,  
all devices  

I am making changes to the Enter Choices UI/UX.  

This image shows the Before and After of the Enter Choices field.
![alt text](image-208.png)  

The new requirement is to have devault help text in the field:  
"enter your choices here" in italics.  

There will be a green line above the field as there currently is below the field. 

When the field is entered (tap or click)

The current method of add choices will still be used.  
The "cancel" button at the top of the edit area will be removed.  
The help text "Emoji are welcome." will be deleted.
![alt text](image-209.png)

### RECOMMENDATION

On every device, for every user type, on `/manage` and `/admin`, Step 3's Choices field:  

- At rest: every choice on one line, separated by commas ("one, two, three, four, five"), cut off with an ellipsis when it runs past the field;  
  a line above the field like the one under it;  
  with no choices, "Enter your choices here" in italics (kept with a capital E, sentence case, as the textarea's placeholder has it).  
- A tap or click still opens the one-choice-per-line list as now;  
  its bar keeps "Done" and loses "Cancel".  
  Done, Next, a step circle, Save or Go Live keeps the list, as before.  
- The help under the field loses "Emoji are welcome.";  
  on a computer with an emoji shortcut it still says "For emoji press …".  
- The choice counter and Paste choices stay.  

### ACCEPTED RECOMMENDATION

- `src/public/manageCard.js`, `src/public/adminCard.js`: the preview lists every choice;  
  the list's bar has Done only (`cancelChoicesList` removed);  
  `emojiHint` takes `welcome`, which the Choices field sets to `false`.  
- `src/public/manage-card-m3.css`, `src/public/admin-card-m3.css`: the preview is one line, centred in its height, with a 1px on-surface line above;  
  choices inline with ", " between them;  
  the placeholder in italics.  
  The phone sheets keep the preview 48px tall, so the line sits centred between the two rules.  
- `README.md`: the Choices entry.  
- Tests: `tests/client-admin-choices-field.test.ts` (every choice in the preview, no Emoji line, Done only, the sheets' rules;  
  the two Cancel tests replaced by a Done test);  
  written, not run (Run Tests not ticked).  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-161, contracts V190, tasks T314.  
- Not seen in a browser.  

2026-12-06 01:13  


## TWEAK300 Wrapped Choices Preview, No Help Or Paste Button  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Followup to TWEAK299  

The comma separed list of choices in the non-edit field should grow to as manuy lines as necessary to display all choices without the ellipsis.  

Remove the help text under the field entirely: "One choice per line. Press enter after each choice."

![alt text](image-210.png)  

Remove the 
"Paste choices" button.  
Remove the help text:  
"Adds choices copied from another app, one per line. Repeats are removed."

### RECOMMENDATION

On every device, for every user type, on `/manage` and `/admin`, Step 3:  

- The comma-separated choices wrap onto as many lines as they need, with no ellipsis.  
- No help text under the field ("One choice per line. Press Enter after each choice." and the emoji shortcut hint);  
  the place stays for an error such as a repeated choice, and the counter stays.  
- No "Paste choices" button and no caption under it;  
  pasting into the open list (Ctrl+V or a long press) still drops repeats.  

### ACCEPTED RECOMMENDATION

- `src/public/manageCard.js`, `src/public/adminCard.js`: the Choices field has empty help;  
  the Paste choices button, its caption and `pasteIntoPreview` are removed;  
  `emojiHint` is back to one argument (only the Title uses it).  
- `src/public/manage-card-m3.css`, `src/public/admin-card-m3.css`: `.wizard-choices-lines` wraps (`overflow-wrap:anywhere`), no ellipsis.  
- `README.md`: the Choices entry.  
- Tests: `tests/client-admin-choices-field.test.ts` (no help, no button, the wrap rule;  
  the two paste tests removed;  
  the order switch now follows the field) and `tests/client-admin-wizard.test.ts` (the paste steps removed);  
  written, not run (Run Tests not ticked).  
  `npx tsc --noEmit` passes.  
- Artifacts: spec FR-162, contracts V191, tasks T315.  
- Not seen in a browser.  

2026-12-06 01:20  

## TWEAK301 Shorter Summary Sharing Sentences  
[ ] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For all devices  
all user types  
in the Summary Text,  
remove the sentence:  
"Votes are anonymous." 

In the Summary Text,  
change:  
"continues until you end it"  
to:  
"continues until you "End voting".   

Change:  
"Your poll is a Public Poll. Everyone on CrowdPoll can find it and vote."  
to:  
"Everyone on CrowdPoll can vote in and view your poll."  

Remove:  
"Your poll is a Private Poll"  

Change:  
"Only people you invite by email can vote."  
to:  
"Only people you invite by email can vote in or view your poll."  

Change:  
"Anyone you send the link to can vote."  
to:  
"Anyone you send the link to can vote in and view your poll."  

### RECOMMENDATION

In `buildSummary` and `whenParts` of `src/public/manageCard.js` and `src/public/adminCard.js`:  
- drop the "Your poll is a Public/Private Poll." sentence (and the unused `kind`);  
- drop "Votes are anonymous.";  
  "Users can see who voted for what." stays, shown only when voters are shown.  
- public: "Everyone on CrowdPoll can vote in and view your poll."  
- invite: "Only people you invite by email can vote in or view your poll."  
- link: "Anyone you send the link to can vote in and view your poll."  
- no end date: "… and continues until you "End voting"."  
  The "Poll has no end date" radio's own support text is not Summary Text and stays.  

Tests (written, not run): `tests/client-admin-wizard.test.ts` summary and when-line expectations.  
Artifacts: FR-163, V192, T316, `README.md`.  
2026-12-06 12:11

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manageCard.js` and `src/public/adminCard.js`.  
- Tests: `tests/client-admin-wizard.test.ts` updated (who-line wordings for link, invite with and without voters shown, public;  
  the open-ended when line;  
  the linked parts, where "Everyone on CrowdPoll" now follows the subtitle);  
  tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-163, `contracts/ui.md` V192, `tasks.md` T316, `README.md`.  
2026-12-06 12:11

## TWEAK302 Admin Card Worded As On Manage  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For Admin users  
all devices:  

Change:  
"Launched"  
to   
"Go Live date"  
the same as for regular users.  

Change"  
"Archive" button 
to:  
"Hide poll" button  
same as for regular users.  

No need for the "Not your poll" chip, since the user name is already displayed there.

![alt text](image-211.png)

### RECOMMENDATION

In `renderReadOnly` of `src/public/adminCard.js`, as `manageCard.js` already does:  
- "Launched" → "Go Live date", and `formatLaunched` reads "not Live" (not "not launched") before the poll goes live;  
- the "Archive" state button → "Hide poll", its tooltip "Archive your poll" → "Hide your poll";  
- drop the "Not your poll" chip and the `card-field--not-own` class from the Created By line.  
  The chip's CSS rules stay, unused, since `tests/phone-sheets.test.ts` pins them.  
- The confirmation dialog ("Archive this poll?") and the actions menu are not named in the tweak and stay as they are.  

Tests (written, not run): `tests/client-admin-wizard.test.ts`, `tests/client-admin-creator.test.ts`, `tests/client-admin-search.test.ts`, `tests/client-home.test.ts`.  
Artifacts: FR-164, V193, T317, `README.md`.  
2026-12-06 12:12

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/adminCard.js`.  
- Tests updated:  
  - `tests/client-admin-wizard.test.ts`: the state buttons and the date labels;  
  - `tests/client-admin-creator.test.ts`: the /admin source now has "Hide poll", "Go Live date", "not Live", "Hide your poll" and no "Not your poll";  
  - `tests/client-admin-search.test.ts`: the date labels, and no chip on either poll;  
  - `tests/client-home.test.ts`: "Go Live date" and "not Live".  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-164, `contracts/ui.md` V193, `tasks.md` T317, `README.md`.  
2026-12-06 12:12

## TWEAK303 Who May Vote Wording In The Poll Rows  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I changed some working in  
manageList.js  
adminList.js  
in:  
function resultVisibility(poll)

### RECOMMENDATION

Keep the developer's wording in `resultVisibility()` of `src/public/manageList.js` and `src/public/adminList.js` as written:  
- public: "Anybody may vote in and view this poll";  
- invitation only: "Only people you invite may vote in or view this poll";  
- shared by link: "Only people who have been sent the link may vote in or view this poll".  

Bring the rest into line with it:  
- `tests/client-admin-creator.test.ts` (the /manage row wordings) and `tests/client-admin-search.test.ts` (the /admin row cells and the invitation row);  
  written, not run.  
- `README.md` *Poll rows*;  
- FR-165, V194, T318.  
2026-12-06 13:19

### ACCEPTED RECOMMENDATION

Applied as recommended;  
the developer's code in `src/public/manageList.js` and `src/public/adminList.js` is unchanged.  
- Tests updated: `tests/client-admin-creator.test.ts` (three /manage wordings), `tests/client-admin-search.test.ts` (three /admin row cells and the invitation row).  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- Artifacts: `spec.md` FR-165, `contracts/ui.md` V194, `tasks.md` T318, `README.md`.  
2026-12-06 13:19


## TWEAK304 Shorter Private Poll Row Wording  
[ ] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I again updated the wording in  
manageList.js  
adminList.js  
in:  
function resultVisibility(poll)

### RECOMMENDATION

Keep the developer's wording in `resultVisibility()` of `src/public/manageList.js` and `src/public/adminList.js` as written:  
- public: "Anybody may vote in and view this poll" (unchanged);  
- invitation only: "Invitation only";  
- shared by link: "Shared link".  

Bring the rest into line with it:  
- `tests/client-admin-creator.test.ts` and `tests/client-admin-search.test.ts`;  
  written, not run.  
- `README.md` *Poll rows*;  
- FR-166, V195, T319.  
2026-12-06 13:29

### ACCEPTED RECOMMENDATION

Applied as recommended;  
the developer's code in `src/public/manageList.js` and `src/public/adminList.js` is unchanged.  
- Tests updated: `tests/client-admin-creator.test.ts` (the two private /manage wordings), `tests/client-admin-search.test.ts` (the shared-link row cell and the invitation row).  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- Artifacts: `spec.md` FR-166, `contracts/ui.md` V195, `tasks.md` T319, `README.md`.  
2026-12-06 13:29


## TWEAK305 Everyone On CrowdPoll Row Wording  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I again updated the wording in  
manageList.js  
adminList.js  
in:  
function resultVisibility(poll)

### RECOMMENDATION

Keep the developer's wording in `resultVisibility()` of `src/public/manageList.js` and `src/public/adminList.js` as written:  
- public: "Everyone on CrowdPoll";  
- invitation only: "Invitation only" (unchanged);  
- shared by link: "Shared link" (unchanged).  

Bring the rest into line with it:  
- `tests/client-admin-creator.test.ts` and `tests/client-admin-search.test.ts`;  
  written, not run.  
- `README.md` *Poll rows*;  
- FR-167, V196, T320.  
2026-12-06 13:31

### ACCEPTED RECOMMENDATION

Applied as recommended;  
the developer's code in `src/public/manageList.js` and `src/public/adminList.js` is unchanged.  
- Tests updated: `tests/client-admin-creator.test.ts` (the public /manage wording), `tests/client-admin-search.test.ts` (the two public /admin row cells).  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- Artifacts: `spec.md` FR-167, `contracts/ui.md` V196, `tasks.md` T320, `README.md`.  
2026-12-06 13:31


## TWEAK306 Created On Date In The Manage Poll Rows  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For regular users  
all devices  
In Poll Management,  
on the zebre-striped Poll list  
change:  
"Created by: username on datatime"  
to: 
"Created on datatime"  

since only the current user's polls are listed.

![alt text](image-213.png)

![alt text](image-212.png)

### RECOMMENDATION

In `resultCreator()` of `src/public/manageList.js` (the `/manage` Poll list, which lists only the user's own polls):  
return "Created on <date>" alone, dropping "Created by: <user name> on";  
a poll with no creation date shows nothing there, as before.  
`adminList.js` keeps "Created by: … on <date>", since administrators see other creators' polls.  

Tests (written, not run): a new test in `tests/client-admin-creator.test.ts` that every /manage row's creator cell starts "Created on" and has no "Created by".  
Artifacts: FR-168, V197, T321, `README.md` *Poll rows*.  
2026-12-06 13:36

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manageList.js`.  
- Test added: `tests/client-admin-creator.test.ts` "says only Created on <date> in each row of /manage, with no creator (TWEAK306)".  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-168, `contracts/ui.md` V197, `tasks.md` T321, `README.md`.  
2026-12-06 13:36


## TWEAK307 Poll State Before Visibility In The Rows  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Swap the order of 
Poll State and Visibility

![alt text](image-214.png)

### RECOMMENDATION

Swap the first two row facts in `RESULT_FACTS` of `src/public/manageList.js` and `src/public/adminList.js`:  
`["state", "visibility", "creator", "voters"]`, so a row reads e.g. "Poll setup incomplete • Shared link • Created on … • 0 voters".  
Both lists, as with TWEAK303–305, so `/manage` and `/admin` rows stay alike;  
the bullets are positional CSS (`:not(:first-child)::before`), so no stylesheet changes.  

Tests (written, not run): `tests/client-admin-search.test.ts` (cell classes and cell texts in the new order) and a new `/manage` order test in `tests/client-admin-creator.test.ts`.  
Artifacts: FR-169, V198, T322, `README.md` *Poll rows*.  
2026-12-06 13:39

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manageList.js` and `src/public/adminList.js`.  
- Tests: `tests/client-admin-search.test.ts` updated;  
  `tests/client-admin-creator.test.ts` "puts the poll state before who may vote in each row of /manage (TWEAK307)" added.  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-169, `contracts/ui.md` V198, `tasks.md` T322, `README.md`.  
2026-12-06 13:39


## TWEAK308 No Choices Label Above The Open List  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Remove the label "Choices"  
as shown in this image:  
![alt text](image-215.png)

### RECOMMENDATION

In `buildChoicesBar()` of `src/public/manageCard.js` and `src/public/adminCard.js`, drop the `h3.notes-editor-heading` "Choices";  
the bar keeps only Done.  
Since the bar is `justify-content:space-between`, add `.poll-admin-card .m3-field--choices .notes-editor-actions{ margin-left:auto; }` to `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css` so Done stays at the right;  
the notes editors' bars, which keep their headings, are unaffected.  
The textarea keeps its accessible name "Choices".  

Tests (written, not run): `tests/client-admin-choices-field.test.ts` — no heading in the open list's bar, the bar reads only "Done", and the new CSS rule on both sheets.  
Artifacts: FR-170, V199, T323.  
2026-12-06 13:43

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manageCard.js`, `src/public/adminCard.js`, `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`.  
- Tests updated: `tests/client-admin-choices-field.test.ts` (the open-list test and the CSS test).  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-170, `contracts/ui.md` V199, `tasks.md` T323;  
  `README.md` did not mention the heading.  
2026-12-06 13:43


## TWEAK309 Can A Hidden Poll Be Un-Hidden  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Recently, I changed the friendly name of "ARCHIVED" to  
"Hidden"  
and the button to "Hide Poll".  

However, since it is actually Archived and not just Hidden,  
the rule is that an Archived Poll can not be Unarchived.

What would be the implications of allowing an Archived/Hidden poll to be Unarchived/Un-hidden?  

Is this just a rule we made, or is there something inherent in the system that prevents an Archived/Hidden poll from being Unarchived/Un-hidden?

### RECOMMENDATION

**Answer:** It is a rule we made, not a limit of the system.  
ARCHIVED is a row's `poll_state` like any other;  
nothing is deleted when a poll is archived, and the votes, vote history, choices, invitations and counters all stay.  
The rule is FR-050 of `specs/011-SIMPLIFY-POLL-STATES` ("refuse every state change on an archived poll"), enforced in one place, `src/polls/service.ts` (the 409 "This poll is archived and cannot be changed.").  

What already depends on "archived is final", and would have to be decided if it were reversible:  
- **Favorites are lost**: the daily sweep `removeExpiredBookmarks` (`src/polls/bookmarks.ts`) deletes every bookmark of an archived poll;  
  an un-hidden poll would come back without them.  
- **Archived polls can be deleted** (`DELETABLE_STATES` in `src/polls/store.ts`), CLOSED ones cannot;  
  that is how a voted poll is ever deleted (SC-012).  
- **They vanish everywhere but Poll Administration**: off every tab, the creator's included (`src/polls/userPolls.ts`), out of search (`src/polls/access.ts` `INDEXABLE_STATES`), the shared link answers as a deleted poll's (`src/polls/sharedLink.ts`).  
  These are all read-time checks, so they would come back by themselves on un-hiding;  
  the search index follows through the outbox on the state change.  
- **No editing** (`SESSION_BLOCKED_STATES`) and invitations count it as closed;  
  both would simply follow the new state.  
- Duplicating an archived poll is the documented way to re-run it (`src/polls/service.ts`), and stays.  

**Option A — Keep it final (recommended).**  
Leave the code alone;  
keep "Hide poll" as the label, since to every voter the poll is hidden, and the confirmation dialog already says "This cannot be undone.".  
- Pros: no change;  
  matches the spec (FR-050) and the delete rule;  
  Favorites behaviour stays consistent.  
- Cons: a creator who hides by mistake can only duplicate the poll.  

**Option B — Allow Un-hide (ARCHIVED → CLOSED).**  
Add an "Un-hide poll" state button and menu item on `/manage` and `/admin`;  
allow ARCHIVED → CLOSED only (not straight to OPEN) in `src/polls/service.ts`;  
drop "This cannot be undone." from the dialog;  
stop the bookmark sweep removing archived polls' Favorites (or accept they are lost);  
amend FR-050 and add tests.  
- Pros: a mistaken hide is recoverable with its results and votes intact.  
- Cons: a server rule and a feature spec change;  
  an archived poll is deletable but a closed one is not, so a poll could flip between deletable and not;  
  the Favorites sweep needs a decision.  

**Option C — Keep it final, and say "Archive" again.**  
Return the button, dialog and state word to "Archive"/"Archived", since the poll is archived, not merely hidden.  
- Pros: the word matches what the system does.  
- Cons: undoes TWEAK255/TWEAK296/TWEAK302's wording.  

Recommended: Option A.  
2026-12-06 15:07

### ACCEPTED RECOMMENDATION

Option A — an archived ("Hidden") poll stays final.  
No code, test or artifact change: FR-050 (`specs/011-SIMPLIFY-POLL-STATES`) and the 409 refusal in `src/polls/service.ts` stand, and "Hide poll" with "This cannot be undone." stays as the wording.  
No test was written, since nothing a test can observe changed;  
the refusal is already covered by `tests/polls-state-machine.test.ts` ("T088: archiving is terminal") and `tests/poll-lifecycle-e2e.test.ts` ("G: … is terminal").  
2026-12-06 15:12


## TWEAK310 Title And Subtitle Letter Spacing On A Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For phone devices  

Set the letter-spacing of the Title field and Subtitle field  
to .8em

![alt text](image-217.png)

### CLARIFICATIONS

1. Is the value `0.8em` (as written) or `0.08em`?  
   `0.8em` adds 80% of a letter's height between every two letters, so "P3 unpublished" would read roughly "P 3   u n p u b l i s h e d";  
   the widest spacing anywhere on the site today is `0.01em`, and the Title field currently has none of its own.  
2. Does it apply on both `/manage` and `/admin` (the same wizard), or `/manage` only?  
3. Only the typed text in the two fields, or also their labels ("Title", "Subtitle") and the help lines under them?  
2026-12-06 15:24

Answers (developer, 2026-12-06 15:26):  
1. `0.08em`;  
2. both `/manage` and `/admin`;  
3. the typed text only.  

### RECOMMENDATION

In `src/public/phone-manage-m3.css` and `src/public/phone-admin-m3.css`, under the phone query, add  
`.poll-admin-card textarea[id^="pollTitle-"], .poll-admin-card textarea[id^="pollSubtitle-"]{ letter-spacing:0.08em; }`  
— the two textareas by their ids, so the labels, the help lines and the other fields are untouched, and no script changes.  

Tests (written, not run): a new test in `tests/phone-sheets.test.ts` for the rule on both sheets, no letter-spacing on the shared field or label rules, and the ids it relies on in both cards.  
Artifacts: FR-171, V200, T324.  
2026-12-06 15:26

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/phone-manage-m3.css` and `src/public/phone-admin-m3.css`.  
- Test added: `tests/phone-sheets.test.ts` "spaces the typed title and subtitle 0.08em apart on a phone, on /manage and /admin, and nothing else".  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- Artifacts: `spec.md` FR-171, `contracts/ui.md` V200, `tasks.md` T324;  
  `README.md` does not describe the fields' spacing.  
2026-12-06 15:26


## TWEAK311 Smaller Poll State Dropdown Options  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Make the font-size the next size smaller  
for the friendly states in the 
Query "Poll State" dropdown: 

![alt text](image-218.png)

### RECOMMENDATION

The Poll State field is set in body-large;  
the next size smaller is body-medium.  
Add `.admin-search .m3-outlined select option{ font-size:var(--md-sys-typescale-body-medium-size); line-height:var(--md-sys-typescale-body-medium-line-height); }` to `src/public/admin-search-m3.css` and, so the two search forms stay alike, `src/public/manage-search-m3.css`.  
Only the listed options change;  
the closed field ("Any state") keeps body-large.  
A phone's native picker (Android, iOS) may ignore an option's size;  
desktop browsers and the screenshot's drop-down list honour it.  

Tests (written, not run): a new test in `tests/admin-search-assets.test.ts` for the rule on both sheets and the field's unchanged body-large.  
Artifacts: FR-172, V201, T325.  
2026-12-06 15:29

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/admin-search-m3.css` and `src/public/manage-search-m3.css`.  
- Test added: `tests/admin-search-assets.test.ts` "sets the listed states one size below the field, body-medium under body-large, on /admin and /manage".  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- Artifacts: `spec.md` FR-172, `contracts/ui.md` V201, `tasks.md` T325.  
2026-12-06 15:29


## TWEAK312 Why The Title Spacing Did Not Change  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I must not undersatnd how letter-spacing works.  

I have the title and subtitle letter-spacing down to 0px yet it still appears spaced the same.
```css
.poll-admin-card textarea[id^="pollTitle-"],
  .poll-admin-card textarea[id^="pollSubtitle-"]{ letter-spacing: 0.0px; }
```

![alt text](image-219.png)  

What am I doing wrong?

### RECOMMENDATION

**Answer:** the edit is in the other page's sheet.  
The screenshot is `/manage` (Cancel, Save, Go Live), which loads `phone-manage-m3.css`, not `phone-admin-m3.css`;  
the `letter-spacing: 0.0px` is in `phone-admin-m3.css` (line 233), so it only affects `/admin`.  
`/manage` uses the rule in `phone-manage-m3.css` (line 231), which now reads `letter-spacing:calc(var(--md-sys-typescale-body-medium-tracking) * .6)` = 0.25px × 0.6 = 0.15px.  

Even on the right sheet the change would be hard to see: 0.08em at 17px is about 1.4px, and 0.15px or 0px is a fraction of a pixel.  
`letter-spacing` only adds to (or, negative, takes from) the font's own spacing;  
`0` means "the font's natural spacing" (Carlito, the labels font), not "touching".  
To set letters closer than the font draws them, use a negative value, e.g. `-0.02em` (about −0.3px at 17px), as the poll card's title does on a phone (`phone-card-m3.css`).  

No code change: the values in both sheets are the developer's own and are left as they are.  
Note: `tests/phone-sheets.test.ts` ("spaces the typed title and subtitle 0.08em apart on a phone", TWEAK310) still expects `letter-spacing:0.08em;` on both sheets and will fail until it is updated to the value you settle on.  
2026-12-06 15:48

### ACCEPTED RECOMMENDATION

Answered; no code, test or artifact change.  
The developer's values stay: `phone-admin-m3.css` `letter-spacing: 0.0px`, `phone-manage-m3.css` `letter-spacing:calc(var(--md-sys-typescale-body-medium-tracking) * .6)`.  
The TWEAK310 test in `tests/phone-sheets.test.ts` and FR-171/V200 (0.08em) no longer match them;  
to be brought into line once the value is settled.  
2026-12-06 15:48


## TWEAK313 Title And Subtitle Letter Spacing Set To Zero  
[ ] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

```css  
  /* TWEAK310: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The typed title and subtitle only. */
  .poll-admin-card textarea[id^="pollTitle-"],
  .poll-admin-card textarea[id^="pollSubtitle-"]{ letter-spacing: 0.0px; }
```

![alt text](image-220.png)  

![alt text](image-221.png)

### RECOMMENDATION

Both phone sheets now carry the developer's `letter-spacing: 0.0px;` for the typed Title and Subtitle (`src/public/phone-manage-m3.css` line 231, `src/public/phone-admin-m3.css` line 233), as the two screenshots show on `/admin` and `/manage`.  
Keep the CSS as written and bring the rest into line with it:  
- `tests/phone-sheets.test.ts`: the TWEAK310 test expects `letter-spacing:0.0px;` on both sheets instead of `0.08em` (written, not run);  
- FR-173 (replaces FR-171's value), V202, T326.  
2026-12-06 15:55

### ACCEPTED RECOMMENDATION

Applied as recommended;  
the developer's CSS is unchanged.  
- Test updated: `tests/phone-sheets.test.ts` "sets the typed title and subtitle's letter spacing to 0 on a phone, on /manage and /admin, and nothing else (TWEAK310, TWEAK313)".  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- Artifacts: `spec.md` FR-173, `contracts/ui.md` V202, `tasks.md` T326.  
2026-12-06 15:55


## TWEAK314 Title And Subtitle Letter Spacing On Every Device  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I have the letter spacing for title and subtitle set as I want it  
on phone devices for all user types: 

```css
  .poll-admin-card textarea[id^="pollTitle-"],
  .poll-admin-card textarea[id^="pollSubtitle-"]{ letter-spacing: -0.7px; }
```  

Please do the same for  
non-phone devices as well.

### RECOMMENDATION

Add the developer's phone rule, unchanged, to the base card sheets `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`, right after `.m3-field-input::placeholder`:  
`.poll-admin-card textarea[id^="pollTitle-"], .poll-admin-card textarea[id^="pollSubtitle-"]{ letter-spacing:-0.7px; }`  
These sheets apply on every device, so tablets and desktops match the phone;  
the developer's rule in the phone sheets is left in place.  

Tests (written, not run): `tests/phone-sheets.test.ts`, the TWEAK310 test, now expects `-0.7px` on the two phone sheets and on the two card sheets.  
Artifacts: FR-174 (replaces FR-173's value), V203, T327.  
2026-12-06 16:06

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`;  
the phone sheets are unchanged.  
- Test updated: `tests/phone-sheets.test.ts` "sets the typed title and subtitle's letter spacing to -0.7px on every device, on /manage and /admin, and nothing else (TWEAK310, TWEAK313, TWEAK314)".  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- Artifacts: `spec.md` FR-174, `contracts/ui.md` V203, `tasks.md` T327.  
2026-12-06 16:06


## TWEAK315 Title And Subtitle Font Size On Every Device  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A followup to TWEAK314,  
please also make the font-size the same on  
phone and non-phone devices as well. 

### RECOMMENDATION

On a phone the typed Title and Subtitle are `max(16px, var(--md-sys-typescale-body-medium-size))` = 18px (the phone's body-medium);  
off a phone every wizard field is 17px (`.m3-field-input`'s `font:400 17px/1.4`).  
As in TWEAK314, the phone is the reference: add `.poll-admin-card textarea[id^="pollTitle-"], .poll-admin-card textarea[id^="pollSubtitle-"]{ font-size:18px; }` to `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`.  
Only the font size changes;  
the line height stays 1.4 (25px at 18px, against the phone's 24px), and the other fields stay 17px.  

Tests (written, not run): `tests/phone-sheets.test.ts`, the TWEAK310 test, now expects the 18px on the card sheets, and pins the phone's 18px (the phone body-medium token and the phone field's `max(16px, …)`).  
Artifacts: FR-175, V204, T328.  
2026-12-06 16:10

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`;  
the phone sheets are unchanged.  
- Test updated: `tests/phone-sheets.test.ts` (the TWEAK310/313/314 test).  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- Artifacts: `spec.md` FR-175, `contracts/ui.md` V204, `tasks.md` T328.  
2026-12-06 16:10


## TWEAK316 Title And Subtitle Text At The Label Size  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Followup to TWEAK315,    

For all devices,  
all user types:  

For the title and subtitle fields:  

Set the font-size to the same as the "Title" and "Subtitle" field-labels.

### RECOMMENDATION

The "Title" and "Subtitle" labels are `var(--md-sys-typescale-label-small-size)`: 11px off a phone, 15px on a phone.  
The typed text is now 18px everywhere (TWEAK315).  
Matching the labels exactly would put the typed text below 16px on a phone, and iOS Safari zooms the page in whenever a field under 16px is focused;  
the field rule says so ("16px+, so phones do not zoom in"), and that is why the phone sheet uses `max(16px, …)`.  

**Option A — Exactly the label's size.**  
`font-size:var(--md-sys-typescale-label-small-size)` on the two textareas in `manage-card-m3.css` / `admin-card-m3.css` (replacing TWEAK315's 18px): 11px off a phone, 15px on a phone.  
- Pros: exactly as asked; follows the label wherever its token changes.  
- Cons: on an iPhone, tapping Title or Subtitle zooms the page in;  
  11px typed text off a phone is small.  

**Option B — The label's size, but never under 16px (recommended).**  
`font-size:max(16px, var(--md-sys-typescale-label-small-size))`: 16px on a phone (the label is 15px, 1px smaller), 16px off a phone (the label is 11px).  
- Pros: no iPhone zoom;  
  as close to the label as the zoom rule allows;  
  the same rule shape the phone sheet already uses.  
- Cons: not exactly the label's size (1px larger on a phone, 5px larger off a phone).  

**Option C — The label's size on a phone only.**  
As Option B on a phone (16px), and exactly the label's 11px off a phone, where there is no zoom.  
- Pros: exact off a phone, no zoom on a phone.  
- Cons: phone and non-phone differ again, which TWEAK315 just removed;  
  11px is small to type in.  

Whichever is chosen: the line height stays as is, the other fields are unchanged, and `tests/phone-sheets.test.ts` (the TWEAK310–315 test) is updated (written, not run);  
artifacts FR-176, V205, T329.  
Recommended: Option B.  
2026-12-06 16:18

### ACCEPTED RECOMMENDATION

Option A, chosen by the developer: exactly the labels' size.  
- `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`: TWEAK315's `font-size:18px` on the two textareas becomes `font-size:var(--md-sys-typescale-label-small-size)`, the token of `.m3-field-label` — 11px off a phone, 15px on a phone.  
  The selector (`.poll-admin-card textarea[id^=…]`) outranks the phone sheets' `.poll-admin-card .m3-field-input{ font-size:max(16px, …) }`, so no phone sheet changed.  
  On an iPhone, focusing either field now zooms the page in.  
- Test updated: `tests/phone-sheets.test.ts` (the TWEAK310–316 test): the token on both card sheets, the same token on the label, and no size in the phone sheets' rule.  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- Artifacts: `spec.md` FR-176, `contracts/ui.md` V205, `tasks.md` T329.  
2026-12-06 16:26


## TWEAK317 Title Text Still Larger Than Its Label  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Followup to TWEAK316:  

On phone device:  
![alt text](image-222.png)  

On non-phone device:  
![alt text](image-223.png)  
the font-size in the title field is larger than the title label. 

### RECOMMENDATION

The two screenshots (`image-222.png` 16:24, `image-223.png` 16:25) were taken just before TWEAK316 was applied (`manage-card-m3.css` changed at 16:26);  
they show TWEAK315's 18px typed text.  
TWEAK316 (Option A) has since set the typed Title and Subtitle to `var(--md-sys-typescale-label-small-size)`, the labels' own token, on both pages and every device: 11px off a phone, 15px on a phone, the same as the "Title" and "Subtitle" labels.  
Reload the page (the sheets are served `no-cache`) to see it.  

No further change.  
One thing may still make them look different at the same size: the labels are set in a different font (weight 500, the card's heading font) from the typed text (Carlito 400), and the same pixel size looks larger in a tall, condensed face.  
If that is what still shows after the reload, it is a font choice, not a size, and a new tweak can name the font or size wanted.  

Tests: none new;  
`tests/phone-sheets.test.ts` (the TWEAK310–316 test) already asserts the shared token.  
2026-12-06 16:26

### ACCEPTED RECOMMENDATION

Resolved by TWEAK316, applied a minute after the screenshots;  
no code, test or artifact change.  
2026-12-06 16:26


## TWEAK318 Title Text Now Looks Smaller Than Its Label  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

You are correct.  
My mistake.  

non-phone  
![alt text](image-224.png)  

phone:  
![alt text](image-225.png)

Now it appears that the font-size is actually smaller.  

### RECOMMENDATION

The typed text and the labels are now the same pixel size (TWEAK316), but they are in different fonts:  
the labels inherit the card's font, Oswald (`--crowdpoll-branding-title-font`, `manage-card-m3.css` line 25 / `admin-card-m3.css`), at weight 500;  
the typed text is Carlito 400 (`--crowdpoll-branding-labels-font`).  
Oswald is tall and condensed, so its letters stand about a quarter taller than Carlito's at the same size;  
and the typed text's `letter-spacing:-0.7px`, chosen at 18px, is relatively much tighter at 11px or 15px, which squeezes it further.  

**Option A — Same font as the label.**  
Set the typed Title and Subtitle in the label's font and weight (Oswald 500) at the label size;  
keep or drop the -0.7px.  
- Pros: then they really do look the same size.  
- Cons: typing in a condensed headline face;  
  the typed title no longer matches the Carlito the summary and the poll card show it in.  

**Option B — Carlito, scaled to look the label's size (recommended).**  
`font-size:calc(var(--md-sys-typescale-label-small-size) * 1.25)` (about 14px off a phone, 19px on a phone), and `letter-spacing:0` (Carlito's own) in place of the -0.7px on all four sheets.  
- Pros: keeps the typing font;  
  matches the label by eye on both devices;  
  19px on a phone also ends the iPhone zoom TWEAK316 brought.  
- Cons: not the label's number;  
  the factor is a judgement (1.2–1.3 would all pass), and drops the developer's -0.7px.  

**Option C — Back to before TWEAK316.**  
TWEAK315's 18px everywhere, with the -0.7px.  
- Pros: the size the developer had settled on before.  
- Cons: TWEAK317 found it larger than the label.  

Whichever is chosen: only Title and Subtitle change, on `/manage` and `/admin`;  
`tests/phone-sheets.test.ts` (the TWEAK310–316 test) is updated (written, not run);  
artifacts FR-177, V206, T330.  
Recommended: Option B.  
2026-12-06 16:33

### ACCEPTED RECOMMENDATION

Option B, chosen by the developer.  
- `src/public/manage-card-m3.css`, `src/public/admin-card-m3.css`: the typed Title and Subtitle `font-size:calc(var(--md-sys-typescale-label-small-size) * 1.25)` (about 14px off a phone, 19px on a phone) and `letter-spacing:0`.  
- `src/public/phone-manage-m3.css`, `src/public/phone-admin-m3.css`: the developer's `letter-spacing: -0.7px` becomes `letter-spacing:0`, as the option said;  
  the phone sheets still set no size.  
  At 19px on a phone, iOS no longer zooms in on focus.  
- Test updated: `tests/phone-sheets.test.ts` (the TWEAK310–318 test).  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- Artifacts: `spec.md` FR-177, `contracts/ui.md` V206, `tasks.md` T330.  
2026-12-06 16:37


## TWEAK319 Title And Subtitle Letter Spacing Back To -0.7px  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Followup to TWEAK318  

I accepted to remove the -0.7px letter -spacing,  
so that I could set the font-size first, to get it how I wanted it.    

Now, please bring back the letter-spacing -0.7px  
on all devices,  
all user types.  

### RECOMMENDATION

Put `letter-spacing:-0.7px` back on the typed Title and Subtitle in the four sheets where TWEAK318 set `0`:  
`src/public/manage-card-m3.css`, `src/public/admin-card-m3.css` (every device) and `src/public/phone-manage-m3.css`, `src/public/phone-admin-m3.css` (phone).  
The size, `calc(var(--md-sys-typescale-label-small-size) * 1.25)`, is left as it is.  

Tests (written, not run): `tests/phone-sheets.test.ts` (the TWEAK310–318 test) expects `-0.7px` on all four sheets.  
Artifacts: FR-178, V207, T331.  
2026-12-06 16:41

### ACCEPTED RECOMMENDATION

Applied as recommended in the four sheets;  
the font size is unchanged.  
- Test updated: `tests/phone-sheets.test.ts`.  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- Artifacts: `spec.md` FR-178, `contracts/ui.md` V207, `tasks.md` T331.  
2026-12-06 16:41


## TWEAK320 Full-Width Card Panels Off A Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For 
non-phone devices 
all user types  

Same as phone devices,   
remove the margin/padding  
as shown in the screensots below with the red rectangle:  

![alt text](image-228.png)  

![alt text](image-230.png)

### RECOMMENDATION

On a phone the panels reach the card's sides by a negative margin equal to the card's 20px padding:  
`.card-readonly{ margin-inline:-20px }` (TWEAK284) and `.wizard-panel{ margin-inline:-20px }` (TWEAK285), in the phone sheets.  
Off a phone the card's side padding is 18px (`padding: 16px 18px` in `manage.css` / `admin.css`), so add to `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`:  
- `.poll-admin-card .card-readonly{ margin-inline:-18px; }` — the summary, dates and counts panels (first screenshot);  
- `margin-inline:-18px` on `.poll-admin-card .wizard-panel` — the Step panel (second screenshot).  
The card's head (state, icons, "Next step to Go Live"), the stepper and the Cancel / Save / Go Live row keep the padding, as on a phone;  
the phone sheets load later and keep their -20px.  

Tests (written, not run): a new test in `tests/phone-sheets.test.ts` for the 18px card padding, the -18px on both card sheets, and the phone's -20px.  
Artifacts: FR-179, V208, T332.  
2026-12-06 16:59

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`.  
- Test added: `tests/phone-sheets.test.ts` "lets the card's panels and Step panel reach the card's sides off a phone too, as on a phone (TWEAK320)".  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- Artifacts: `spec.md` FR-179, `contracts/ui.md` V208, `tasks.md` T332.  
2026-12-06 16:59


## TWEAK321 Title And Subtitle Beside Their Labels  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


Excellent.  
Now that we have the Title and Subtitle smaller font-size  
and letter-spacing adjusted,  

I am going to make the Step 2 panel more dense.  

All devices,  
all user types: 

The image below shows a very rough mockup.  
First, position the Title field on the same line as the Title label.  
Position the Subtitle field similarly, aligning it with its label.  
Remove the help text from the Title field.  
Reduce the Subtitle help text to "Optional" 

![alt text](image-232.png)  

Also, in case many of the letters in the Title field are wide,  
allow the field to go all the way to the right border of the panel. 

### RECOMMENDATION

In `buildStep2` of `src/public/manageCard.js` and `src/public/adminCard.js`:  
- the Title's help becomes empty (its "Give your poll a title." error still shows there), so "Required. For emoji press …" goes, and with it the now unused `emojiHint` and `emojiShortcut`;  
- the Subtitle's help becomes "Optional";  
- both fields get the class `m3-field--inline`.  

In `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`:  
`.m3-field--inline .m3-field-box{ flex-direction:row; align-items:baseline; gap:8px; margin-right:-14px; }`, its label `flex:none`, its input `flex:1; min-width:0`.  
The label and the typed text share a baseline, the underline runs under both, and the box reaches the Step panel's right border (its 14px right padding);  
on a phone the panel's padding is 16px, so `phone-manage-m3.css` / `phone-admin-m3.css` set `margin-right:-16px`.  
The counter and help line stay under the field;  
Voting Notes and Keywords are unchanged.  

Tests (written, not run): a new test in `tests/client-admin-wizard.test.ts` (the class, the label and input in one box, the empty Title help, "Optional", Notes unchanged) and one in `tests/phone-sheets.test.ts` (the rules and the paddings they cancel).  
Artifacts: FR-180, V209, T333.  
2026-12-06 17:25

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manageCard.js`, `src/public/adminCard.js`, `src/public/manage-card-m3.css`, `src/public/admin-card-m3.css`, `src/public/phone-manage-m3.css` and `src/public/phone-admin-m3.css`.  
- Tests added: `tests/client-admin-wizard.test.ts` "sets the Title and Subtitle beside their labels, …" and `tests/phone-sheets.test.ts` "sets the Title and Subtitle on their labels' line, …".  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-180, `contracts/ui.md` V209, `tasks.md` T333.  
2026-12-06 17:25


## TWEAK322 No Keywords Field For Regular Users  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Again, on Step2 panel  

All devices  
regular users:  

Remove the Keywords field.  
Only admins will add keywords.  

### RECOMMENDATION

In `src/public/manageCard.js` (`/manage`, regular users) only:  
- `buildStep2` no longer adds the Keywords field;  
  the Subtitle's Enter key reads "done" and leaves the field, as on a private poll today.  
- Remove what only the field used: `m3KeywordsField`, `keywordsTotal`, `KEYWORDS_TOTAL_MAX`, and Step 2's lock of `.m3-chip-input, .m3-chip-remove`.  
- A poll's keywords (e.g. added by an administrator) are kept in the wizard and sent back unchanged on Save / Go Live, so a regular user's edit never wipes them.  
- The Summary's "It can be found by searching for …" line still shows them, as plain text instead of a link to Step 2, since there is no field to open.  
`src/public/adminCard.js` (`/admin`) keeps the field.  

Tests (written, not run): a new test in `tests/client-admin-creator.test.ts` (no field or helpers in `manageCard.js`, keywords still sent, the plain summary part, the field still in `adminCard.js`).  
Artifacts: FR-181, V210, T334, `README.md` if it describes the field for creators.  
2026-12-06 17:27

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manageCard.js`;  
`src/public/adminCard.js` unchanged.  
- Test added: `tests/client-admin-creator.test.ts` "has no Keywords field on /manage, keeps a poll's keywords, and leaves the field on /admin".  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-181, `contracts/ui.md` V210, `tasks.md` T334, `README.md` (*Keywords*).  
2026-12-06 17:27


## TWEAK323 Tighter Step 2 Fields And Shorter Keywords Help  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Again, on Step 2 panel:  
On non-phone devices  

There can be less space 
Above the Subtitle field, the Voting Notes field 
and for Admin users, above the Keywords field  

![alt text](image-233.png)  

Also, the help text for trhe keywords field  
Change:  
Keywords are used by Search to help users find your poll.
Comma separates keywords (keyword1, keyword 2).
Can include letters, numbers and spaces.

To: 
Keywords are used by Search. 
Comma separates keywords (keyword1, keyword 2).

### RECOMMENDATION

The space marked in the screenshot is the 24px `gap` of `.wizard-fields` (`manage.css` / `admin.css`);  
on a phone it is already 12px (`phone-manage-m3.css` / `phone-admin-m3.css`).  
- Add `.poll-admin-card .wizard-fields:has(> .m3-field--inline){ gap:12px; }` to `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`:  
  Step 2 is the only step with the inline Title and Subtitle (TWEAK321), so the other steps keep their 24px.  
  That closes the space above the Subtitle, the Voting Notes and, on `/admin`, the Keywords.  
- In `src/public/adminCard.js` (the only card with Keywords since TWEAK322), the Keywords help becomes "Keywords are used by Search." and "Comma separates keywords (keyword1, keyword 2)." on two lines.  

Tests (written, not run): a new test in `tests/phone-sheets.test.ts` (the 24px it overrides, the new 12px rule, the phone's 12px, the new help text).  
Artifacts: FR-182, V211, T335.  
2026-12-06 17:42

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manage-card-m3.css`, `src/public/admin-card-m3.css` and `src/public/adminCard.js`.  
- Test added: `tests/phone-sheets.test.ts` "puts Step 2's fields 12px apart off a phone, as on a phone, and shortens the Keywords help (TWEAK323)".  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-182, `contracts/ui.md` V211, `tasks.md` T335.  
2026-12-06 17:42


## TWEAK324 Denser Step 2 Spacing, Inline Keyword Chips  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Still working on the Step 2 panel.  

on all devices  
all user types  

refer to this image:    
![alt text](image-235.png)

A: reduce the space by 50% of what it is now.  

B: change the keywords chips font to  
--crowdpoll-branding-labels-font  
font-size to same as the Keyword label.  
Start the chips on the same line as the label.  

C: line spacing of Voting Notes to 50% of what it is now.

### RECOMMENDATION

In `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css` (and `src/public/adminCard.js` for B):  
- **A** — Step 2's field spacing (TWEAK323's `.wizard-fields:has(> .m3-field--inline){ gap:12px }`, which also wins over the phone sheets' 12px) becomes 6px, on every device.  
- **B** — Keywords (on `/admin` only since TWEAK322):  
  - the field also gets `m3-field--inline`, so the chips start on the label's line, as the Title and Subtitle do;  
    `.m3-field--inline .m3-chip-row{ flex:1; min-width:0; }` lets the chips and the typing box fill the line and wrap under it.  
  - `.m3-chip{ font-family:var(--crowdpoll-branding-labels-font); font-size:var(--md-sys-typescale-label-small-size); }` — the labels font at the Keywords label's own token.  
- **C** — "line spacing to 50%" read as the space between the lines, not the line height (half the line height would overlap the lines):  
  1.4 at 17px off a phone (6.8px between lines) and 24px at 18px on a phone (6px) both become `line-height:1.2` (3.4px and 3.6px), for the Voting Notes shown and being edited.  

Tests (written, not run): a new test in `tests/phone-sheets.test.ts` (A, B and C), and TWEAK323's test now expects 6px.  
Artifacts: FR-183, V212, T336.  
2026-12-06 17:55

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manage-card-m3.css`, `src/public/admin-card-m3.css` and `src/public/adminCard.js`.  
- Tests: `tests/phone-sheets.test.ts` "puts Step 2's fields 6px apart, …" added;  
  the TWEAK323 test updated to 6px.  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-183, `contracts/ui.md` V212, `tasks.md` T336.  
2026-12-06 17:55


## TWEAK325 Cancel, Save And Go Live Above The Steps Off A Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For Poll Management/Poll Administration  

non-phone devices  

Render the buttons  
"Cancel" "Save"  "Go Live"  
above the numbered tab items  
just as they are for phone devices.

![alt text](image-236.png)

### RECOMMENDATION

On a phone `renderWizard` adds a copy of the footer (`buildTopFooter()`, `.wizard-footer--top`) above the step circles, kept in step with the one below the Step panel (TWEAK44).  
In `src/public/manageCard.js` and `src/public/adminCard.js`, drop the `isPhoneLayout()` condition so the top row is there on every device, as on a phone;  
the row below the Step panel stays, also as on a phone.  
No stylesheet change: the footer's layout is the same rule at every width.  

Tests (written, not run): `tests/client-admin-wizard.test.ts` — "has one footer, under the step, on wider screens" becomes "repeats the footer's buttons above the step circles on wider screens too, …" (two footers, the top one before the circles, the same buttons).  
Artifacts: FR-184, V213, T337.  
2026-12-06 18:01

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manageCard.js` and `src/public/adminCard.js`.  
- Tests updated: `tests/client-admin-wizard.test.ts` (TWEAK325);  
  `tests/client-admin-invitees.test.ts`, whose first `.wizard-footer` is now the top row, looks for the lower row (`:not(.wizard-footer--top)`).  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-184, `contracts/ui.md` V213, `tasks.md` T337.  
2026-12-06 18:01


## TWEAK326 Shorter Card Buttons Off A Phone  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For non-phone devices  
All user types  

For poll Management/Poll Administration  
For the Poll Card Edit mode and non-edit mode  

Reduce the height of all full height buttons (not including the "Copy poll link" button)  
to 70% of what they are now.  

This does not inlcude the "Create new poll" button.

### RECOMMENDATION

"Full height buttons" read as the poll card's pill-shaped text buttons;  
the round icon buttons, chips, fields and the dialogs' buttons are left as they are.  
At the end of `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`, in `@media not all and (max-width: 640px)` (the phone sheets are untouched):  
- the filled, tonal and outlined buttons (Cancel, Save, Go Live, Prev, Next, Paste and the like): 40px → `calc(40px * 0.7)` (28px), excluding `.wizard-summary-copy-link`;  
- the state buttons (Open, Close, Hide poll) and Re-attempt screening: 32px → `calc(32px * 0.7)` (22.4px);  
- the Notes editor's buttons, Invite and the invitee confirm buttons: `min-height` 40px → `calc(40px * 0.7)`.  
Create new poll (`.admin-create-btn`) is outside the card, so it keeps its 40px.  

Tests (written, not run): a new test in `tests/phone-sheets.test.ts`.  
Artifacts: FR-185, V214, T338.  
2026-12-06 18:15

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`.  
- Test added: `tests/phone-sheets.test.ts` "sets the card's text buttons at 70% of their height off a phone, not the Copy poll link (TWEAK326)".  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-185, `contracts/ui.md` V214, `tasks.md` T338.  
2026-12-06 18:15


## TWEAK327 Keyword Chips At The Label's Apparent Size  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Similar to TWEAK318,  
adjust the Keywords chip font-size so that it appears the same as the  
 Keywords label. 

![alt text](image-237.png)

### RECOMMENDATION

As TWEAK318 did for the Title and Subtitle: Carlito looks smaller than Oswald at the same size, so the chips (TWEAK324's rule in `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`) go from `var(--md-sys-typescale-label-small-size)` to `calc(var(--md-sys-typescale-label-small-size) * 1.25)`, on every device.  
The chips' height is left as it is.  

Tests (written, not run): the TWEAK324 test in `tests/phone-sheets.test.ts` now expects the `* 1.25` size.  
Artifacts: FR-186, V215, T339.  
2026-12-06 18:16

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`.  
- Test updated: `tests/phone-sheets.test.ts` (TWEAK324's test).  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-186, `contracts/ui.md` V215, `tasks.md` T339.  
2026-12-06 18:16


## TWEAK328 No Next Below The Step Panel  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All devices  
all user types  

remove the "Next>>" button that is rendered below the Step panels.  

### RECOMMENDATION

In `src/public/manageCard.js` and `src/public/adminCard.js`, `buildStepPanel` no longer appends `.wizard-panel-actions` with its "Next >>";  
the "Next >>" beside the step heading (TWEAK287) is the only one, on every device.  
`renderWizard`'s focus fallback looks for the Next in `.wizard-panel-top` instead.  
The `.wizard-panel-actions` rules in `manage.css`, `admin.css` and the phone sheets are left, now unused.  

Tests (written, not run): `tests/client-admin-wizard.test.ts` — the phone-layout test expects one Next and no `.wizard-panel-actions`;  
TWEAK287's test expects one Next.  
Artifacts: FR-187, V216, T340.  
2026-12-06 18:22

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manageCard.js` and `src/public/adminCard.js`.  
- Tests updated: `tests/client-admin-wizard.test.ts` (two tests).  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-187, `contracts/ui.md` V216, `tasks.md` T340.  
2026-12-06 18:22


## TWEAK329 Yes And No Radios Instead Of Switches  
[ ] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For all devices  
all user types:  

Regarding the Poll Management/Poll Administration interface  
when the Tobble Switches,  
Feedback from users is that they would like to see both options that are available when the Toggle Switches are used.  

So change all Toggle Switches to radio buttons, allowing users to see both options  
to help them make their decision.  

For example:  
![alt text](image-238.png)  

The radio buttons are "Yes..." and "No..."  
rather than "On" and "Off".  

The text after 
"Yes" and "No" is the same as it is now for the "On" and "Off" states.  

This applies to all Step panels that have Toggle Switches for user choices.  

### RECOMMENDATION

The wizard has five switches, the same on `/manage` and `/admin`:  
- Step 1 — Users can see who voted for what (private polls);  
- Step 3 — Display Choices in the order above, and Voters may add choices (private polls);  
- Step 4 — Show the line graph (administrators on `/admin`), and Select colors for the poll choices.  

In `src/public/manageCard.js` and `src/public/adminCard.js`:  
- A new `yesNoGroup` builds each one as its name (with its info button where it had one) over two radio buttons, "Yes: …" first, then "No: …";  
  the text after "Yes"/"No" is the switch's On/Off line, e.g. "Yes: voters' names are shown with their choices." and "No: votes are anonymous.".  
- The radios are the Step 1 / Step 5 radio rows (`m3RadioRow`), so they look, ripple and lock like the other radios;  
  each pair is a `radiogroup` labelled by the setting's name.  
- Defaults, saved values, the voted-poll lock of the voters setting, and the voters setting refusing a change while an over-long editor is open are kept;  
  `infoSwitchRow` and the switch-only focus code go.  
- The help texts say "No (the default)" / "Yes" instead of "Off" / "On", and "This setting allows you…" instead of "This toggle…".  

In `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`: `.m3-yesno` (the rule above it that the switch row had) and `.m3-yesno-label` (the switch label's Body Medium);  
the now unused `.m3-switch*` rules are left.  

Tests (written, not run): `tests/client-admin-wizard.test.ts`, `tests/client-admin-choices-field.test.ts` and `tests/client-admin-info.test.ts` drive the Yes / No radios instead of the switches;  
a new test in `tests/phone-sheets.test.ts`.  
`README.md` describes the Yes / No settings.  
Artifacts: FR-188, V217, T341.  
2026-12-06 18:45

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manageCard.js`, `src/public/adminCard.js`, `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`.  
- Tests updated: `tests/client-admin-wizard.test.ts` (the anonymity, colors, line graph, add-choices and editor tests), `tests/client-admin-choices-field.test.ts` (U8, U9), `tests/client-admin-info.test.ts` (help texts and the line graph line);  
  added: `tests/phone-sheets.test.ts` "styles the Yes / No groups …".  
  `tests/client-admin-info.test.ts`'s add-choices help still said "while it is open", against the code's "until voting ends" since before this tweak;  
  it now matches the code.  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-188, `contracts/ui.md` V217, `tasks.md` T341, `README.md`.  
2026-12-06 18:45


## TWEAK330 Prev And Next In The Control Colours  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


On POLL management/Poll administration pages,  
change the color of the "<< Prev" asnd "Next >>" button to be:

  --crowdpoll-color-control
  --crowdpoll-color-on-control
 

### RECOMMENDATION

The wizard's "<< Prev" and "Next >>" are filled buttons (`.m3-filled-btn`), so today they are the light tan with black text of every filled button on the card.  
At the end of `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`, one rule gives `.wizard-prev` and `.wizard-next` `background:var(--crowdpoll-color-control)` and `color:var(--crowdpoll-color-on-control)`, also on hover;  
it skips a disabled button, so a Next blocked by a duplicate choice keeps the disabled grey.  
The other filled buttons (Save, Go Live, Publish) stay tan.  
`--crowdpoll-color-control` / `--crowdpoll-color-on-control` is `#2C6A46` / `#FFFFFF` in both schemes, an existing pair in `devScripts/COLOR-CONTRAST.md`.  
Test (written, not run): a new test in `tests/phone-sheets.test.ts`.  
Artifacts: FR-189, V218, T342.  
2026-12-07 00:26

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`.  
- Test added: `tests/phone-sheets.test.ts` "colours the wizard's Prev and Next with the control colours …";  
  tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-189, `contracts/ui.md` V218, `tasks.md` T342.  
2026-12-07 00:26


## TWEAK331 Step Circles In Any Order  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


all devices  
all users  

The new requirement is that the numbered tab meny items can be clicked in any order, rather than sequentially.  

The new logic that creates "Next Step" instructions will guide the user to complete any required settings that are missed.  

### RECOMMENDATION

Today only a visited circle can be clicked, and Go Live waits until all six steps have been visited ("Visit all six steps to "Go Live".").  
In `src/public/manageCard.js` and `src/public/adminCard.js`, for every device and user:  
- `buildCircles`: every circle but the current one is enabled and opens its step, visited or not;  
  visited circles keep their check and unvisited ones their outlined number, so the user still sees which steps they have not opened.  
- Go Live no longer requires every step to be visited: it is blocked only by what the poll is missing, and its tooltip names the first of these: a repeated choice, a title, at least the minimum choices, a valid schedule;  
  `allStepsVisited` and the "Visit all six steps" text go.  
  The "Next step to "Go Live"" line under Poll State already names the first missing setting (never visits), so it is unchanged.  
- Leaving Step 3 with a repeated choice, or with voted choices to delete, still stops or asks first, whichever circle is clicked.  

Tests (written, not run): `tests/client-admin-wizard.test.ts` — the new-poll test expects no disabled circle, a new test opens Step 5 then Step 3 straight from their circles, and the Publish test's first reason is now the missing title.  
`README.md` says the circles open the steps in any order and Go Live needs a complete poll.  
Artifacts: FR-190, V219, T343.  
2026-12-07 00:30

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manageCard.js` and `src/public/adminCard.js`.  
- Tests updated: `tests/client-admin-wizard.test.ts` (the new-poll circles, the Next test's name, the Publish test's first reason);  
  added: "opens any step from its circle, in any order …".  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- Unvisited circles keep their 38% grey number and label, although they can now be clicked.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-190, `contracts/ui.md` V219, `tasks.md` T343, `README.md`.  
2026-12-07 00:30


## TWEAK332 Delete Always Enabled, Explained When Not Possible  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For all user types  
all devices:  

To make it more clear to the user how they can Delete a poll,  
the "Delete this Poll" menu item and Trach can icon will always be enabled.  

When clicked, if the Poll is not able to be delete,  
a dialog box will be shown explaining why the poll cannot be deleted.  
The dialog box will only have an "OK" button to dismiss it.  

For example, if the Poll is "Live" and "Voting starts..."   
then it can't be deleted.  

The dialog will read:  
```text
<POLL TITLE> is Live and can not be deleted.  
First, you must "End voting" and then "Hide poll".
```

### RECOMMENDATION

Which polls can be deleted stays the server's rule (`canDelete`: Poll setup incomplete, Rejected, Hidden);  
only how the page offers it changes, for every user and device, on `/manage` and `/admin`.  
- `src/public/manageCard.js`, `src/public/adminCard.js`: the "Delete This Poll" menu item is always in the ⋮ menu, and the trash icon is always enabled.  
- `src/public/manageList.js`, `src/public/adminList.js`: for a poll that cannot be deleted, Delete opens a dialog "This poll can't be deleted" with only **OK**, and nothing is deleted;  
  the text names the poll, why, and what to do first:  
  - Voting has started: `<title> is Live and can not be deleted. First, you must "End voting" and then "Hide poll".` (as requested);  
  - Waiting for voting to start: "… is waiting for voting to start and can not be deleted." with the same "First, …";  
  - Voting has ended: "… has ended voting and can not be deleted. First, you must "Hide poll".";  
  - Being approved: "… is being approved and can not be deleted. Once it is approved, you must "End voting" and then "Hide poll".";  
  - Setting up (being edited): "… is being edited and can not be deleted. First, finish or cancel the editing.".  
- A poll that can be deleted asks "Delete this poll?" as before.  

Test (written, not run): `tests/client-admin-creator.test.ts` "deleting a poll that cannot be deleted" on both pages.  
`README.md` describes it.  
Artifacts: FR-194, V223, T347.  
2026-12-07 11:03

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manageCard.js`, `src/public/adminCard.js`, `src/public/manageList.js` and `src/public/adminList.js`.  
- The dialog's headline "This poll can't be deleted" is added, since the application's dialog always has one;  
  the requested sentence is its text.  
- Test added: `tests/client-admin-creator.test.ts` (an OPEN poll: the enabled trash icon and menu item, the dialog's text and its single OK, no `DELETE` sent);  
  tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-194, `contracts/ui.md` V223, `tasks.md` T347, `README.md`.  
2026-12-07 11:03


## TWEAK333 Choices Display Order: Results Or Natural  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All user types  
all devices:  

Step3 - Choices panel  

Change:  
Display Choices in the order above  
To: 
Choices Display Order  

Change:  
Yes: choices are displayed in the order entered above.  
To:  
Natural order: choices are displayed in the order entered above.   

Change:  
No: choices are displayed from most votes to least votes.  
To:  
Results order: choices are displayed from most votes to least votes.  


Make "Results order" the first option and the default selection.

![alt text](image-239.png)


The Choices help dialog:  


Change:  
```
Choices

Display Choices in the order above

This setting allows you to override the default order of the poll's choices, which is most votes to least votes.

Using the order you enter the Choices makes sense when the Choices have a logical order, such as consecutive dates, or a sequence of numbers (1 Star, 2 Star, 3 Star, etc.).

Close
```

To: 
```
Choices Display Order  

Results order
This is the default order. It makes it clear which choices have the most votes by presenting them at the top of the list.  

Natural order
This displays the choices in the order they were entered.  
This order makes sense when the Choices have a logical order, such as consecutive dates, or a sequence of numbers (1 Star, 2 Star, 3 Star, etc.).  
Here are some examples of natural order:

Monday
Tuesday
Wednesday
Thursday
Friday
Saturday
Sunday

5 Stars
4 Stars
3 Stars
2 Stars
1 Star
```

### RECOMMENDATION

In `src/public/manageCard.js` and `src/public/adminCard.js`, for every device and user, on Step 3:  
- The setting is named "Choices Display Order".  
- Its radios are "Results order: choices are displayed from most votes to least votes." first, selected by default, then "Natural order: choices are displayed in the order entered above.";  
  `yesNoGroup` gains a `noFirst` option for this.  
  The stored setting (`choicesInEnteredOrder`) and the radio values are unchanged, so existing polls keep their order.  
- The help dialog is the requested text: "Results order" and "Natural order" as headings, each with its paragraph, then the two example lists, one item per line (`showInfo` gains a `lines` block for this).  
- The dialog's title is "Choices Display Order" on a public poll, as in the request;  
  on a private poll the same dialog also explains "Voters may add choices", so its title stays "Choices".  
- The Settings Summary's "Choices are shown in the order entered." is unchanged.  

Tests (written, not run): `tests/client-admin-choices-field.test.ts` (the new label and lines, Results order listed first) and `tests/client-admin-info.test.ts` (the label, the dialog's title and blocks, the example lists' line breaks).  
`README.md` describes Choices Display Order.  
Artifacts: FR-191, V220, T344.  
2026-12-07 10:23

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manageCard.js` and `src/public/adminCard.js`.  
- Tests updated: `tests/client-admin-choices-field.test.ts`, `tests/client-admin-info.test.ts`;  
  tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-191, `contracts/ui.md` V220, `tasks.md` T344, `README.md`.  
2026-12-07 10:23


## TWEAK334 A More Obvious Help Icon  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


Question:  

Regarding the (i) icon for Help with selcting Poll settings.  

The user feedbac is that the (i) isn't obvious,  
even though it is a WIDELY accept UI element.  
SHow in red here:  
![alt text](image-241.png)  

Would a Question mark (?) be more obvious to users?  
Is that also an excepted UI/UX element?  

Is there another way to make contexual help available here?

### RECOMMENDATION

Answers to the questions:  
- A question mark is also an accepted UI element, and for "explain this setting" it is the more usual one: `?` reads as "help", `i` as "more information".  
  Material 3's own symbol for this is `help` (a `?` in a circle).  
- What makes today's icon easy to miss is mostly its look, not its letter: a thin grey outline, the size of the text, beside a bold label.  
- Other ways: a short text link such as "What's this?" beside the label (the most obvious, but it takes room on every row);  
  or one Help button per step, in the step's heading, that opens the whole step's help (fewer icons, but further from the setting it explains).  

Options (each on every device, for every user, on `/manage` and `/admin`, for every info button the wizard has today; the dialogs are unchanged):  
- **A — Filled question mark (recommended).**  
  The icon becomes a `?` in a filled circle of `--crowdpoll-color-control` with `--crowdpoll-color-on-control`, a little larger than the text (about 20px), with the tooltip "Help";  
  its aria-label becomes "Help: <label>".  
- **B — Filled info icon.**  
  Keep the `i`, but draw it the same filled, larger way as A, with the tooltip "Help".  
- **C — "What's this?" link.**  
  Replace the icon with a small underlined "What's this?" text button after the label, in the control colour.  
- **D — One Help button per step.**  
  Remove the per-label icons;  
  a "? Help" button in each step's heading opens that step's help, all its entries in one dialog.  

Recommendation: A — the most familiar help sign, and the filled colour is what makes it noticed;  
C if the users still miss it.  
Tests for the chosen option: `tests/client-admin-info.test.ts` (labels and look) and a CSS test in `tests/phone-sheets.test.ts`;  
`README.md` would describe the help icon.  
2026-12-07 10:37

### ACCEPTED RECOMMENDATION

Option A — Filled question mark — applied in `src/public/manageCard.js`, `src/public/adminCard.js`, `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`.  
- `infoButton` draws a "?" (Material's help mark) on a filled disc;  
  the disc is `--crowdpoll-color-control` and the "?" `--crowdpoll-color-on-control` (`#2C6A46` / `#FFFFFF` in both schemes, an existing pair).  
- The icon keeps its 24px target and 20px drawing, its place beside each label and its dialog;  
  its tooltip is "Help" and its accessible name "Help: <label>" (was "About: <label>").  
- Tests updated: `tests/client-admin-info.test.ts` (the names, the tooltip and the disc and mark), `tests/client-admin-wizard.test.ts` (the Who can vote names);  
  added: `tests/phone-sheets.test.ts` "fills the help icon's disc …".  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-192, `contracts/ui.md` V221, `tasks.md` T345, `README.md`.  
2026-12-07 10:40


## TWEAK335 Poll Stuck In Editing After A Refresh  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I'm not sure if there is a solution to the following issue?  
Or, you might suggest that it is such a special case that nothing needs to be done.  

1. the user is setting up a poll, and a Poll Card is in edit mode:  
![alt text](image-244.png)

2. the browser tab is refreshed. 

3. the Poll now can't be setup again until a Sweep finds the stale editing session.  
![alt text](image-245.png)  

There may be other ways to get into this zombie state where a Poll can't be Setup until a Sweep resolves it.  

### RECOMMENDATION

Why it happens: opening the wizard takes an edit session (`POST /api/admin/polls/:pid/edit-session`), which puts the poll in `EDITING` under a random `clientGuid` made for that page load.  
The session ends only when the page sends `DELETE …/edit-session` (Cancel, Save, Go Live, leaving through the page's own links), or when `staleEditUpdateSweep` finds its heartbeat older than twice `ENV_POLL_EDIT_HEARTBEAT_INTERVAL`.  
A refresh, closing the tab, the browser's back button or typing another address skips that `DELETE`;  
the reloaded page has a new `clientGuid`, so its edit request is refused with "This poll is currently being edited. Please try again shortly." until the sweep runs.  
With the default 10 s heartbeat that is 20–40 s, but a development setting with a long interval makes it much longer.  
It is not such a rare case: refresh and closing the tab are everyday actions.  

Options (each on every device, for every user, on `/manage` and `/admin`; the sweep stays as the backstop for a crash or a lost connection):  
- **A — Release the session as the page goes away (recommended).**  
  On `pagehide`, while a session is held, the card sends the same `DELETE …/edit-session` with `keepalive: true`, which the browser completes after the page has gone.  
  Refresh, closing the tab, Back and a typed address then free the poll at once;  
  the reloaded page can edit it straight away.  
  The "Leave site?" prompt for unsaved answers is unchanged, and the answers are still lost if the user leaves, as today.  
  Client only, in `manageCard.js` and `adminCard.js`.  
- **B — A + let the same tab take its own session back.**  
  The card also keeps its `clientGuid` in `sessionStorage` per poll, and the server lets the holder of a session start it again;  
  this also covers the rare case where the `keepalive` request does not get through.  
  It needs a server change in `pollsApi.ts`, server tests, a new storage key and its Cookie Use row in `privacy.html`.  
- **C — A + a clearer message.**  
  When the edit request is refused because the poll is locked, the message says "This poll is still open for editing in another tab or window, or was left open. It will be free within a minute." and the card offers **Try again**.  
- **D — Nothing.**  
  The sweep frees the poll within 20–40 s at the default settings.  

Recommendation: A — one small client change that removes the everyday cases;  
B only if stuck polls are still seen after it.  
Tests for the chosen option: a jsdom test in `tests/client-admin-wizard.test.ts` that fires `pagehide` while editing and checks the `DELETE` (with `keepalive`), and none while not editing.  
2026-12-07 10:47

### ACCEPTED RECOMMENDATION

Option A — Release the session as the page goes away — applied in `src/public/manageCard.js` and `src/public/adminCard.js`.  
- While an edit session is held (from `startHeartbeat` to `stopHeartbeat`), a `pagehide` listener sends `DELETE …/edit-session` with the session's `clientGuid` and `keepalive: true`;  
  a refresh, a closed tab, Back or a typed address frees the poll at once, and the reloaded page can edit it straight away.  
- The "Leave site?" prompt for unsaved answers is unchanged;  
  the sweep stays the backstop for a crash or a lost connection.  
  No server change.  
- Tests added: `tests/client-admin-wizard.test.ts` "leaving the page while editing" (the keepalive `DELETE` with the held `clientGuid`, and nothing without a session);  
  the test's fetch spy now records `keepalive`.  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-193, `contracts/ui.md` V222, `tasks.md` T346, `README.md`.  
2026-12-07 10:52


## TWEAK336 Keywords Chips For Admins?  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Should Keywords chips be available to Admin users on the Setp2 - Title and Notes panel?

### RECOMMENDATION

Where things stand: TWEAK322 removed the Keywords field from `/manage` (regular users);  
`/admin` still has the Keywords chips on Step 2.  
Stored keywords are kept on every poll and still searched.  
Search weighs the title most, then the subtitle, then the choices, then keywords and notes (`src/search/openSearch.ts`: `title^4`, `subtitle^3`, `choice_labels^2`, `keywords`, `notes`);  
so a keyword only helps when it is a word the title, subtitle, choices and notes do not already contain, such as a synonym or topic ("election" on "Who should be mayor?").  

Options:  
- **A — Keep the chips for admins (recommended).**  
  Admins are few and know what Search is for;  
  they can add topic words to the polls they curate, at no cost to regular users.  
  No change.  
- **B — Remove them for admins too.**  
  Step 2 is the same on both pages (Title, Subtitle, Voting Notes);  
  stored keywords are kept and still searched, but nobody can add or change them any more.  
  `adminCard.js` loses its keywords field as `manageCard.js` did in TWEAK322, with its tests and `README.md`.  
- **C — Give the chips back to regular users.**  
  Undo TWEAK322 on `/manage`, so both pages have them again.  

Recommendation: A, unless Search results show that keywords add nothing beyond the other fields, then B.  
2026-12-07 11:17

### ACCEPTED RECOMMENDATION

Option A — Keep the chips for admins.  
- No change: `/admin` Step 2 keeps the Keywords chips for public polls (`src/public/adminCard.js` `buildStep2`), and `/manage` has none (TWEAK322);  
  stored keywords are kept on every poll and still searched.  
- No test or artifact change;  
  TWEAK338 checked the same behaviour.  
2026-12-07 12:51


## TWEAK337 Choices Help Dialog As In The Mockup  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For
all user types
all devices

Update the Help dialog for the Step 3 - Choices  
according to the mockup image below:  
![alt text](image-246.png)  

If there are any clarifications, just ask.

### RECOMMENDATION

The Step 3 help dialog (`src/public/manageCard.js`, `src/public/adminCard.js`), for every device and user, as in `image-246.png`:  
- **Results order**: its text, then two example lists in rounded boxes, side by side: Netflix … Apple TV+ and Hockey … Tennis.  
- **Natural order**: its two texts and "Here are some examples of natural order:", then three boxed lists: 2020 … 2026, 5 Stars … 1 Star, and < $50,000 … > $1,000,000;  
  the days of the week (TWEAK333) go.  
- **Voters may add choices** (private polls): three paragraphs, "No: only you set the choices. (the default)", the Yes line, and "This is only available for Private polls.".  
- The boxes: outlined in the text colour, 12px corners, Label Medium in bold, wrapping onto the next line when the dialog is narrow (`src/public/manage-card-m3.css`, `src/public/admin-card-m3.css`).  

Read from the mockup:  
- "$100-000-$200,000" is taken as "$100,000-$200,000", and "<"/">" get a space before the amount;  
- the bars at the right of the two Results order boxes are read as scroll bars of a drawing, not drawn;  
  every item is shown.  
- The title stays "Choices" on a private poll (as in the mockup) and "Choices Display Order" on a public one (TWEAK333).  

Tests (written, not run): `tests/client-admin-info.test.ts` (the paragraphs, the five lists and where they sit) and a CSS test in `tests/phone-sheets.test.ts`.  
`README.md` updated.  
Artifacts: FR-195, V224, T348.  
2026-12-07 11:59

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manageCard.js`, `src/public/adminCard.js`, `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`.  
- Tests updated: `tests/client-admin-info.test.ts`;  
  added: `tests/phone-sheets.test.ts` "sets the Choices help's example lists …".  
  Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-195, `contracts/ui.md` V224, `tasks.md` T348, `README.md`.  
2026-12-07 11:59


## TWEAK338 Keywords Missing For An Admin  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A followup to TWEAK336     

The screenshot of Admin user devadmin01,  
however, the Keywords field isn't available.  

![alt text](image-247.png)

### RECOMMENDATION

What the code does today: on `/admin` (the screenshot is `/admin`: it has the Poll Query tab), `src/public/adminCard.js` `buildStep2` adds the Keywords chips at the end of **Step 2 · Title and Notes**, after Voting Notes, for a public poll ("Everyone on CrowdPoll") only;  
on a private poll they are kept but hidden.  
`/manage` (`manageCard.js`) has no Keywords field since TWEAK322, for every user, administrators included.  
No stylesheet hides the field.  
The screenshot shows Step 3 · Choices, where Keywords never appear, so it does not show the field missing.  

If Keywords were missing on Step 2 of a public poll on `/admin`, the likely cause is the browser still running an older `adminCard.js` (a hard refresh, Ctrl+F5, loads the current one).  

Options:  
- **A — No change (recommended).**  
  Keywords stay on `/admin` Step 2 for public polls, as TWEAK336 option A keeps them.  
- **B — Show Keywords on `/admin` Step 2 for private polls too.**  
- **C — Show the Keywords on `/admin` Step 3 instead**, after Choices Display Order.  

Separately, found while checking: the display-order radios in `manageCard.js` and `adminCard.js` were edited by hand to "Results order: choices are displayed to the user from most votes to least votes." and "Natural order: choices are displayed to the userin the order you entered them above.";  
"userin" lacks a space, and `tests/client-admin-choices-field.test.ts` (TWEAK333's `OFF` / `ON`) still expects the earlier text, so it will fail until it follows the new wording.  
With A, B or C, the space can be added and the test brought in line with the new wording.  
2026-12-07 12:22

### ACCEPTED RECOMMENDATION

Option A — No change to Keywords: they stay on `/admin` Step 2 for public polls.  
- The display-order radios' wording is the developer's, edited by hand in `src/public/manageCard.js` and `src/public/adminCard.js` (the developer also added the missing space in "to the user in");  
  the code is not changed by this tweak.  
  The two pages' Results order lines now differ ("with most votes at the top and least votes at the bottom" on `/manage`, "from most votes to least votes" on `/admin`).  
- Test updated: `tests/client-admin-choices-field.test.ts` `OFF` / `ON` follow the `/admin` wording, the page it opens;  
  tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-191 no longer quotes the radios' exact text.  
2026-12-07 12:26


## TWEAK339 Order Radios As Label And Description  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

On Step 3 - Choices panel

I made some manual changes to the "CHoices order" help text in  
manageCard.js
adminCard.js  

All user types  
aLL DEVICE TYPES:  

A new request:  
remove the ":" after the Main labels "Results oder" and "Natural order".  

Change the font for the text after the main labels to  
--crowdpoll-branding-labels-font  
and set the font-size to match that used for  
"Only people you send the link to will be able to vote in and view your poll."  
on Step 1 panel. 

### RECOMMENDATION

The "main labels" are read as the Choices Display Order radios on Step 3 (the help dialog's "Results order" and "Natural order" headings have no colon).  
In `src/public/manageCard.js` and `src/public/adminCard.js`, for every device and user:  
- Each radio becomes a label, "Results order" or "Natural order", without the colon, with the rest of its text on the line below;  
- that line is the radio's description, as on Step 1 ("Only people you send the link to …"), so it is in `--crowdpoll-branding-labels-font` at the same size (Body Small), with no new CSS;  
- `yesNoGroup` accepts a `[label, description]` pair for this; the other Yes / No settings are unchanged.  
- The developer's own wording is kept on each page (`/manage`: "… with most votes at the top and least votes at the bottom.", `/admin`: "… from most votes to least votes."), starting lower-case as written.  

Test (written, not run): `tests/client-admin-choices-field.test.ts` (the labels and descriptions).  
Artifacts: FR-196, V225, T349.  
2026-12-07 12:52

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manageCard.js` and `src/public/adminCard.js`.  
- Test updated: `tests/client-admin-choices-field.test.ts`;  
  tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-196, `contracts/ui.md` V225, `tasks.md` T349.  
2026-12-07 12:52


## TWEAK340 New Label For The Display Order  
[x] Ready for Implementation  
[-] Resolved (manually)  
[ ] Run Tests  

I change the label in adminCard.js and manageCard.js  
    const ENTERED_ORDER_LABEL = "What order are the Choices displayed on the Poll Card";

### ACCEPTED RECOMMENDATION

Resolved manually by the developer: `ENTERED_ORDER_LABEL` is "What order are the Choices displayed on the Poll Card" in `src/public/manageCard.js` and `src/public/adminCard.js` (verified, the same in both).  
- It is the setting's label, its help icon's name ("Help: What order are the Choices displayed on the Poll Card") and, on a public poll, the Choices help dialog's title.  
- Brought in line: `tests/client-admin-choices-field.test.ts` (the label) and `tests/client-admin-info.test.ts` (the icon names and the public dialog's title);  
  tests postponed (Run Tests not ticked), not run.  
- `README.md` and `spec.md` FR-191 / FR-196 use the new label.  
2026-12-07 13:11


## TWEAK341 Selected Radio Row Stays Highlighted  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All user types  
all device types  
all Poll Administration/Poll Management Step panels

I noticed that when a radio button is clicked,  
The entire label and description area is highlighted until clicking outside the area. 
See this image:  
![alt text](image-248.png)  

This is very effective, and I would like that highlight to always indicate which item is selected. 

### RECOMMENDATION

The highlight in the image is the row's focus state layer: a click focuses the radio, and the row's `::before` shows at the focus opacity until focus leaves.  
In `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`, one rule gives every row whose radio is checked that same layer, focused or not;  
so on every step (Who can vote, the Yes / No settings, the display order, How to vote, When to vote), for every device and user, the selected item's row is always shaded and the others are not.  
Hover and press still darken any row as before.  
Test (written, not run): a CSS test in `tests/phone-sheets.test.ts`.  
Artifacts: FR-197, V226, T350.  
2026-12-07 13:12

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`.  
- A locked (disabled) row that is selected also keeps the shade, since it still shows the choice.  
- Test added: `tests/phone-sheets.test.ts` "keeps the selected radio's row highlighted …";  
  tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-197, `contracts/ui.md` V226, `tasks.md` T350.  
2026-12-07 13:12

## TWEAK342 Help Dialogs On Paper  
[ ] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All devices  
all user types  

All help dialogs in the Poll Administration/Poll Management interface 

Set the background of the help dialogs to:  
--paper  

The text will remain the same as now.

### RECOMMENDATION

Every help dialog of the Poll Management and Poll Administration pages is built by `showInfo` in `src/public/manageCard.js` / `src/public/adminCard.js` as `.modal.modal--info`;  
its background is today the dialogs' shared `--crowdpoll-color-light-control` (`tabs-modal-m3.css`).  
One rule at the end of `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css` gives `.modal.modal--info` `background:var(--paper)`, for every device and user;  
on these pages `--paper` is `#F1F3EE` in Light (`site.css`) and `#0A0E0B` in Dark (`m3-tokens.css`).  
The text, buttons and the other dialogs (Delete, Hide, Not saved) are unchanged.  
Test (written, not run): a CSS test in `tests/phone-sheets.test.ts`.  
Artifacts: FR-199, V228, T352.  
2026-12-07 13:31

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`.  
- Text on `--paper` is an existing Required pair (`--md-sys-color-on-surface` / `--paper`, 4.5) in `devScripts/COLOR-CONTRAST.md`.  
- Test added: `tests/phone-sheets.test.ts` "puts every help dialog on --paper";  
  tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-199, `contracts/ui.md` V228, `tasks.md` T352.  
2026-12-07 13:31


## TWEAK343 Step 3 Help Icons On Each Radio  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


![alt text](image-250.png)  

A: remove (?) help icon from the main labels  

B: move the help icon (?) to follow each radio button label  

c: move the supporting text from the "Voters may add choices": "Yes", "No" options  
to be smaller text on the next line, similar to how "choices are displayed..." is for "Results order"

### RECOMMENDATION

Step 3 (Choices), `src/public/manageCard.js` and `src/public/adminCard.js`, every device and user, as marked in `image-250.png`:  
- A: the "What order are the Choices displayed on the Poll Card" and "Voters may add choices" headings lose their help icon.  
- B: a help icon follows each radio's label: Results order, Natural order, Yes, No;  
  each opens the same Choices help dialog as before.  
  Their names are "Help: Results order", "Help: Natural order", "Help: Voters may add choices: Yes" and "…: No", so the two Yes / No icons can be told apart.  
- C: the Voters may add choices radios read "Yes" and "No" (no colon), with "voters can add a choice until voting ends." and "only you set the choices." on the next line in the smaller description style, as under Results order.  
- `yesNoGroup` takes a `rowInfo` for this;  
  the other Yes / No settings (Steps 1 and 4) keep their icon on the heading.  

Tests (written, not run): `tests/client-admin-info.test.ts` (the Step 3 icons and the dialog they open) and `tests/client-admin-choices-field.test.ts` (the Yes / No labels and descriptions).  
`README.md` updated.  
Artifacts: FR-198, V227, T351.  
2026-12-07 13:25

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manageCard.js` and `src/public/adminCard.js`.  
- Tests updated: `tests/client-admin-info.test.ts`, `tests/client-admin-choices-field.test.ts`;  
  tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-198, `contracts/ui.md` V227, `tasks.md` T351, `README.md`.  
2026-12-07 13:25


## TWEAK344 How Wide Is The Poll Card?  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

How is the width of the Poll Card edit/non-edit mode in Poll Management/Poll Administration section?

### RECOMMENDATION

The answer, the same on `/manage` and `/admin`, and the same in edit (wizard) and read-only mode, since both are drawn in one `.poll-admin-card` element:  
- The list (`.admin-card-list` with its rows) is `width:min(840px, 100%)`, centred (`manage.css` / `admin.css`).  
- An opened row shows its card in `.admin-result-panel`, padded 12px left and right (`manage-search-m3.css` / `admin-search-m3.css`);  
  on a phone (640px or narrower) that padding is 0 (`phone-manage-m3.css` / `phone-admin-m3.css`).  
- The card itself is `width:100%; max-width:420px; margin:0 auto` (`manage.css` / `admin.css`, "Fluid, capped at 420px and centred, like the Poll Card"), with 16px × 18px padding inside.  
- So off a phone the card is 420px wide, centred in an 840px row;  
  on a phone it is the screen's width less the page margins, up to 420px.  
- No rule changes the width for edit mode;  
  the wizard's panels fill the card's width (TWEAK320).  

Options:  
- **A — No change (recommended):** the card stays the Poll Card's 420px, as voters see it.  
- **B — A wider card off a phone,** e.g. `max-width:560px` (or the row's full 840px) for `.poll-admin-card` under `@media not all and (max-width: 640px)`;  
  say the width wanted, and whether it is for edit mode only.  
2026-12-07 13:45

### ACCEPTED RECOMMENDATION

Option A — No change.  
- The Poll Card on `/manage` and `/admin` stays `width:100%; max-width:420px; margin:0 auto`, in edit and read-only mode, centred in the 840px list off a phone.  
- No code, test or artifact change.  
2026-12-07 14:08


## TWEAK345 Keyword Chip Label Centred Vertically  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Center the label, vertically in the keyword chip:  
![alt text](image-251.png)

### RECOMMENDATION

The chip (`.m3-chip`) already centres its content (`align-items:center`), but the label's line box is the labels font's (Carlito), which leaves more room below the letters than above, so the letters sit low.  
In `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`, `.poll-admin-card .m3-chip-text` gets `text-box:trim-both cap alphabetic` (the line box trimmed from the capitals' top to the baseline) and `line-height:1`;  
the chip then centres the letters themselves, on every device (32px chips off a phone, 24px on one).  
Browsers without `text-box` (Firefox today) get the tighter `line-height:1`, which already lifts the letters most of the way.  
The × keeps its place.  
Test (written, not run): a CSS test in `tests/phone-sheets.test.ts`.  
Artifacts: FR-200, V229, T353.  
2026-12-07 14:14

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manage-card-m3.css` and `src/public/admin-card-m3.css`.  
- Not seen in a browser by the AI;  
  the result depends on the font's metrics, so a look at the chips on `/admin` Step 2 confirms it.  
- Test added: `tests/phone-sheets.test.ts` "centres a keyword chip's label on its letters";  
  tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-200, `contracts/ui.md` V229, `tasks.md` T353.  
2026-12-07 14:14


## TWEAK346 Remove Some Poll Card Edit Settings  
[ ] Ready for Implementation  
[-] Resolved (accepted as-is)  
[ ] Run Tests  

This TWEAK will remove some of the settings from the  
Poll Card edit mode:  
a) 

### ACCEPTED RECOMMENDATION

Accepted as-is by the developer: no settings are removed from the Poll Card edit mode, and nothing is changed.  
The requirement was left unfinished (no settings named), so no recommendation was made.  

2026-12-07 19:03


## TWEAK347 Help Dialogs In Separate Lines  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All user types  
all devices  

Allow the Help dialogs that is launched by clicking the (?) in the Poll Adminstration/Poll Management interface to have  
separate lines as this one is:  
```js
    const ENTERED_ORDER_HELP = [
      { heading: "Results order", text: "The choices are displayed with the choices receiving the most votes at the top of the Poll card and the choices with the least votes at the bottom." } ,
      { text: 
        "This order makes it clear which choices have the most votes by the order, " +
        "as well as by the size of the bar. " },
      { text: 
         "This is the default order." },
      { text: 
        "Here are some examples of Results Order: "},
      { examples: [ // TWEAK337: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Two lists as their votes might rank them.
        ["Netflix", "Amazon Prime Video", "Disney+", "Paramount+", "HBO Max",  "Apple TV+"],
        [ "U.S. Football", "Basketball", "Hockey", "Football/Soccer", "Rugby", "Golf", "Tennis"]
      
        ] 
      },
      { heading: "Natural order", text: "The choices are displayed in the order you entered them." },
      { text: "This order makes sense when the Choices have a logical order, " +
        "such as consecutive dates, or a sequence of numbers." },
      { text: "The size of the bar and the percentage label indicates which choices have the most votes."  },
      { text: "Here are some examples of Natural Order: " },
      { examples: [ // TWEAK337: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The mockup's examples.
        ["2020", "2021", "2022", "2023", "2024", "2025", "2026"],
        ["5 Stars", "4 Stars", "3 Stars", "2 Stars", "1 Star"],
        ["< $50,000", "$50,000-$100,000", "$100,000-$200,000", "$200,000-$500,000", "$500,000-$1,000,000", "> $1,000,000"]
        ] 
      }
    ];
```    

### RECOMMENDATION

`showInfo` already draws any list of blocks (`{ heading, text }`, `{ text }`, `{ examples }`), each `text` its own paragraph;  
only the Choices help (`ENTERED_ORDER_HELP`, `ADD_CHOICES_HELP`) is written that way.  
The others hold one string per heading, so all their sentences run together in one paragraph:  
- Who can vote: the three options' `help` in `WHO_OPTIONS`, and `VOTERS_SWITCH_HELP` ("No: votes are anonymous. Voters can see … Yes: a list of the voters …");  
- Voting Notes: `NOTES_HELP` (two sentences);  
- How to vote: `HOW_HELP` (an object of heading → one string);  
- When to vote: `WHEN_HELP` (a heading and one string each).  

Options (each in `src/public/manageCard.js` and `src/public/adminCard.js`, for every device and user; the wording is unchanged):  
- **A — Every help as a list of lines, one sentence per line (recommended).**  
  Each help above becomes an array written like `ENTERED_ORDER_HELP`: a heading with its first sentence, then one `{ text }` per further sentence;  
  e.g. Users can see who voted for what becomes "No: votes are anonymous." / "Voters can see how many votes each choice has, but not who cast them." / "Yes: a list of the voters …".  
  The developer can then add, remove or regroup lines in the code without touching `showInfo`.  
- **B — The same array form, but the paragraphs as they are now.**  
  Only the data's shape changes (one `{ text }` per heading), so the dialogs look the same until lines are split by hand.  

Recommendation: A.  
Tests for the chosen option: `tests/client-admin-info.test.ts` (each dialog's paragraphs) and `tests/client-admin-wizard.test.ts` (the Who can vote dialog);  
`README.md` unchanged.  
2026-12-07 14:51

### ACCEPTED RECOMMENDATION

Option A — Every help as a list of lines, one sentence per line — applied in `src/public/manageCard.js` and `src/public/adminCard.js`.  
- A new `helpLines(heading, lines)` turns a heading and its lines into the dialog's blocks: the heading with the first line, then one paragraph per further line.  
- Written as lines: the Who can vote options' `help`, `VOTERS_SWITCH_HELP`, `NOTES_HELP`, `HOW_HELP` and `WHEN_HELP`;  
  the Choices help (`ENTERED_ORDER_HELP`, `ADD_CHOICES_HELP`) already was, and is unchanged.  
- The wording is the cards' own (including the developer's recent edits), only split at the sentences;  
  "Only people you invite" says "Nobody else will be able to vote in or view your poll." twice, as written by the developer, and is left so.  
- Tests updated: `tests/client-admin-info.test.ts` (every dialog, now in the cards' current wording, which the tests had fallen behind: the Who, voters and Choices texts) and `tests/client-admin-wizard.test.ts` (the Who can vote dialog);  
  tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run.  
- `npx tsc --noEmit` passes.  
- Artifacts: `spec.md` FR-201, `contracts/ui.md` V230, `tasks.md` T354.  
2026-12-07 14:59


## TWEAK348 Pick Or Select A Choice?  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A question about terminoligoy used in the User Interface.  

Which phrase does the site use: 
"pick a choice"  
or 
"select a choice" 

Or which one is used more often?

### RECOMMENDATION

The answer: it depends on who is reading.  
- **Voters see "select"** — every Voting Instruction on the Poll Card (`src/public/pollCard.js` `votingInstruction…`): "Select one of the N choices", "Select one or more of the N choices", "You may select more than one choice.", "To change this, select a choice …", "Click a bar below. Then select one of the N choices.";  
  "pick" appears in no voter-facing sentence (only as a variable name).  
- **Poll creators see "pick"** — the wizard on `/manage` and `/admin` (`manageCard.js`, `adminCard.js`), Step 5 How to vote: "How many choices can each voter pick?", "Voters pick a single choice.", "Voters pick several choices.", the help's "each voter may pick exactly one / one or more of the choices", and the summary's "Each voter picks …";  
  the same step's help heading says "How many choices may each voter select?", and Step 4 has "Select colors for the poll choices".  
- By count of user-visible sentences the two are about even (about nine each), but "select" is the voters' word, and voters are by far the most readers.  

Options:  
- **A — "select" everywhere (recommended).**  
  The wizard's "pick" sentences become "How many choices can each voter select?", "Voters select a single choice.", "Voters select several choices.", "each voter may select exactly one / one or more of the choices" and "Each voter selects …";  
  creators then use the same word their voters will see, which is also the usual word for radio buttons and checkboxes.  
- **B — "pick" everywhere.**  
  The Voting Instructions say "Pick one of the N choices", "You may pick more than one choice", …; the wizard's "select" heading becomes "pick".  
- **C — Leave both as they are.**  

Recommendation: A.  
Tests for A: `tests/client-admin-wizard.test.ts`, `tests/client-admin-info.test.ts` and any test quoting the Step 5 text or the summary's "Each voter picks";  
`README.md` where it quotes them.  
2026-12-07 15:50

### ACCEPTED RECOMMENDATION

Option A — "select" everywhere — applied in `src/public/manageCard.js` and `src/public/adminCard.js` (FR-202, V231, T355).  
- Step 5: "How many choices can each voter select?" (the question and its radio group's name), "Voters select a single choice.", "Voters select several choices.".  
- Its help: "each voter may select exactly one of the choices." / "… may select one or more of the choices.".  
- The summary: "Each voter selects …".  
- The Voting Instructions on the Poll Card already said "select" and are unchanged;  
  "pick" remains only in code comments and names.  

Tests:  
- `tests/client-admin-info.test.ts`: the How help constant now follows the developer's restructured dialog (two question headings, one line per answer, with "select");  
  the icons are pressed by their own labels (`HOW_LABELS`);  
  new test "says select, never pick, in Step 5 and its help (TWEAK348)".  
- Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run;  
  `npx tsc --noEmit` and `node --check` pass.  

2026-12-07 17:43


## TWEAK349 Who Can Vote Answers In Bordered Sections  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All devices  
all user types  

Poll Administration/Poll Management

Changes to Step 1 - Who can vote Panel  

![alt text](image-253.png)

A: There are 3 sub-sections  
Each subsection will have a black border with rounded corners.  

B: The Private options (Anyone you send the link to, Only people you invite)  
will have the "Users can see who voted for what" option visible with the default of No.  
Even though the option can appear in two different sub-sections, there is just one setting saved with the poll.  
Previously the setting had just one location, and that was below the "Everyone on CrowdPoll" which is not when it applies.  
It only applies to Private polls.  

C: "the Users can see... "
option will be indented to ensure that it doesn't appear as a sub-section.

D: Currently there is  light green line between the sub-sections. 
Eliminate those.  

### RECOMMENDATION

Requirement: Step 1 Who can vote as three bordered sections, the anonymity setting inside the chosen private one, indented, with no dividers [tests postponed].  
Recommendation:  
- `src/public/manageCard.js`, `src/public/adminCard.js` (`buildStep1`): each answer gets a `div.wizard-who-section` holding its radio row and, when chosen, its field (Link Preview Message / Custom Email Message);  
  the chosen private answer's section also holds the "Users can see who voted for what" radios, after the field (one setting, `wizard.showVoters`, as before);  
  the `.wizard-who-divider` elements are removed.  
- `src/public/manage-card-m3.css`, `src/public/admin-card-m3.css`: `.wizard-who-section` with a 1px `on-surface` border (black in light mode, white in dark), `corner-medium` (12px) corners and 4px padding, 12px between sections;  
  the anonymity group indented 40px (under the radio labels) and without its own top rule, so it does not read as a further section;  
  the divider rule is removed.  
- `src/public/phone-manage-m3.css`, `src/public/phone-admin-m3.css`: 8px between sections on a phone (the list's gap is otherwise 0 there).  
- Tests: `tests/client-admin-wizard.test.ts` (section structure, no dividers, radios inside the chosen section), `tests/phone-sheets.test.ts` (the section and indent rules).  
- Artifacts: FR-203, V232, T356.  
2026-12-07 17:47

### ACCEPTED RECOMMENDATION

Applied as recommended.  
- A: three `.wizard-who-section` boxes, on-surface border, 12px corners.  
- B: "Users can see who voted for what" (No by default) appears inside the section of Anyone you send the link to or Only people you invite, whichever is chosen, and not under Everyone on CrowdPoll;  
  it is still one saved setting.  
- C: indented 40px, aligned under the radio labels, with no top rule.  
- D: the light green dividers are gone.  
- Tests: the two Step 1 field tests in `tests/client-admin-wizard.test.ts` now check the sections;  
  new "Step 1 answers as bordered sections (TWEAK349)" in `tests/phone-sheets.test.ts`.  
- Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run;  
  `npx tsc --noEmit` and `node --check` pass.  

2026-12-07 17:47


## TWEAK350 Compact Who Voted For What Option  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

A followup to the previous TWEAK349.  

The "User can see ..."  option can be tightned up to use less vertical space  
as shown in the very rough mockup image below:   
![alt text](image-254.png)

### RECOMMENDATION

Requirement: "Users can see who voted for what" in its Step 1 section takes less vertical space, as in the mockup [tests postponed].  
Recommendation:  
- `src/public/manage-card-m3.css`, `src/public/admin-card-m3.css`: inside `.wizard-who-section`, the anonymity group has no gap and no top padding;  
  its radio list has no gap;  
  each radio row is 32px tall (from 48px) with 2px top and bottom padding, the radio centred on its line.  
  It wins over the phone sheets' 48px rows by specificity, so phones get the same compact rows.  
- Test: `tests/phone-sheets.test.ts` ("Step 1 answers as bordered sections (TWEAK349)" checks the compact rows).  
- Artifacts: FR-204, V233, T357.  
2026-12-07 18:02

### ACCEPTED RECOMMENDATION

Applied as recommended in both card sheets.  
The anonymity setting now takes about 100px instead of about 150px.  
Rows are 32px tall, below Material's 48px touch target;  
the whole row (label and support) still selects its radio.  
Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run;  
`npx tsc --noEmit` passes.  

2026-12-07 18:02


## TWEAK351 Indent The Message Fields Too  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Followup to TWEAK349  

the indenting of "Users can see..."  is effective.  

Do the same for "Custom Email Message" field,  
and the "Link Preview Message" field.

### RECOMMENDATION

Requirement: indent the "Custom Email Message" and "Link Preview Message" fields in Step 1 as "Users can see who voted for what" is [tests postponed].  
Recommendation:  
- `src/public/manage-card-m3.css`, `src/public/admin-card-m3.css`: `.wizard-who-section > .m3-field--link-preview` and `> .m3-field--email-message` get `margin-inline-start:40px`, the same indent as the anonymity setting, so the field lines up under its answer's label;  
  the phone sheets set no margin on these fields, so phones get the same indent.  
- Test: `tests/phone-sheets.test.ts` (the TWEAK349 test also checks this rule).  
- Artifacts: FR-205, V234, T358.  
2026-12-07 18:21

### ACCEPTED RECOMMENDATION

Applied as recommended in both card sheets.  
Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run;  
`npx tsc --noEmit` passes.  

2026-12-07 18:21


## TWEAK352 Yes And No Rows Without Extra Space Below  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

![alt text](image-255.png)

### RECOMMENDATION

Requirement (from the screenshot, Step 4): reduce the space below each Yes / No radio option to match the space above, so each option is shorter [tests postponed].  
Cause: every radio row has `min-height:48px` (`manage.css`, `admin.css` and the phone sheets) with its content at the top and 8px padding;  
a one-line row's text is about 22px tall, so about 18px of the 48px is left empty below it.  
Recommendation:  
- `src/public/manage-card-m3.css`, `src/public/admin-card-m3.css`: `.poll-admin-card .m3-yesno .m3-radio-item{ min-height:0; }`, so a Yes / No row is its text plus equal padding (about 38px on a computer, 39px on a phone);  
  it outranks the phone sheets' 48px minimum, so every device gets it.  
  Every Yes / No setting changes alike (Users can see who voted for what keeps its own TWEAK350 rows, Choices display order, Voters may add choices, Show the line graph, Select colors);  
  the other radio rows (Who can vote, How to vote, When) are unchanged.  
- Test: `tests/phone-sheets.test.ts` ("Yes / No rows without a minimum height (TWEAK352)").  
- Artifacts: FR-206, V235, T359.  
2026-12-07 18:23

### ACCEPTED RECOMMENDATION

Applied as recommended in both card sheets.  
Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run;  
`npx tsc --noEmit` passes.  

2026-12-07 18:23


## TWEAK353 Help Icons Further From The Options  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Several users hjas repoprted clicking the (?) by mistake when trying to click an option.  

So to eleviate this,  
move every (?) icon the width of 1 icon to the right.   

### RECOMMENDATION

Requirement: move every (?) help icon one icon width to the right, so users stop opening the help when they mean to click an option [tests postponed].  
Recommendation:  
- `src/public/manage-card-m3.css`, `src/public/admin-card-m3.css`: `.poll-admin-card .wizard-info{ margin-inline-start:24px; }` (the icon is 24px wide), so every help icon after an option, a setting's name or a field label is 24px further right;  
  the icons after a question and after the time zone, which already had 4px, get 28px.  
- On a phone the icon's touch area reaches 20px around it, so 4px of the new gap is still outside it;  
  a tap on the option's text no longer lands on the icon.  
- Test: `tests/phone-sheets.test.ts` ("Help icons one icon width further right (TWEAK353)").  
- Artifacts: FR-207, V236, T360.  
2026-12-07 19:02

### ACCEPTED RECOMMENDATION

Applied as recommended in both card sheets.  
Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run;  
`npx tsc --noEmit` passes.  

2026-12-07 19:02


## TWEAK354 Any Info Icons Left?  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Are there any (i) remaining in the site that should be changed to (?) ?

### RECOMMENDATION

Answer: no (i) icon remains anywhere on the site.  
Searched `src/public` (every page's HTML, script and style sheet, the vendor scripts aside) for:  
- the Material info glyph's path, the ⓘ character (and its `&#9432;` / `D8` escapes) and a drawn letter "i";  
- buttons or symbols named or labelled info / about / "What does this mean?";  
- the SVG `<symbol>` sprites (edit pencil, ballot, invited, share, copy, link, trash, eye, people): none is an info icon.  
The only help buttons are the wizard's `.wizard-info` ones, which since TWEAK334 draw the filled (?) and are announced "Help: …" on `/manage` and `/admin`;  
the `info-headline` / `info-text` names in `showInfo` are the help dialog's own parts, not icons.  
Recommendation: no change.  
2026-12-07 19:04

### ACCEPTED RECOMMENDATION

No change: there is no (i) icon left to replace.  
No code, test or artifact changed.  

2026-12-07 19:04


## TWEAK355 No Choice Colors For Regular Users  
[ ] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

This TWEAK will remove a settings from the  
Poll Card edit mode  
for regular user type

On Step 4 - View
"Select colors..." option is not available:  

![alt text](image-256.png)
 

### RECOMMENDATION

Requirement: a regular user (`/manage`) no longer has "Select colors for the poll choices" in Step 4 View [tests postponed].  
Recommendation (as TWEAK322 did for Keywords):  
- `src/public/manageCard.js`: Step 4 builds only "Show the line graph";  
  the colors Yes / No setting, the color buttons and the palette popover are removed, with `colorDot` and `paintColorButton`, which only the picker used.  
- A poll's stored colors are kept: `wizard.manualColors` still starts on when the poll has colors, so saving sends them unchanged, and the summary still says how many colors were set (an admin may have set them);  
  a new poll's choices are colored automatically.  
- `/admin` (`adminCard.js`) is unchanged.  
- Test: `tests/client-admin-creator.test.ts` ("Step 4's colors for a regular user (TWEAK355)");  
  the color tests in `tests/client-admin-wizard.test.ts` open `/admin` and are unaffected.  
- Artifacts: FR-208, V237, T361.  
2026-12-07 19:32

### ACCEPTED RECOMMENDATION

Applied as recommended in `src/public/manageCard.js`.  
Tests postponed (Run Tests not ticked), not run, so the tweak is unverified by a run;  
`node --check` and `npx tsc --noEmit` pass.  

2026-12-07 19:32


## TWEAK356 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK357 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK358 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK359 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK360 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK361 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  
