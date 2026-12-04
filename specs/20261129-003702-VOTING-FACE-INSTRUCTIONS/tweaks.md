# Overview: `specs/20261129-003702-VOTING-FACE-INSTRUCTIONS`

## Document History

| Record | Value |
|---|---|
| Feature directory | `specs/20261129-003702-VOTING-FACE-INSTRUCTIONS` |
| Tweak file created | 2026-11-29 18:48 |
| Last updated | 2026-12-04 16:09 |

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

## TWEAK241 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  


![alt text](image-150.png)  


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

## TWEAK251 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK252 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK253 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK254 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK255 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  
