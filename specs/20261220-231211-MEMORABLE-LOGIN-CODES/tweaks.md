# Overview: `specs/20261220-231211-MEMORABLE-LOGIN-CODES`

## Document History

| Record | Value |
|---|---|
| Feature directory | `specs/20261220-231211-MEMORABLE-LOGIN-CODES` |
| Tweak file created | 2026-12-21 09:19 |
| Last updated | 2026-12-21 11:52 |

Legend: `[ ]` open · `[X]` Resolved · `[-]` Resolved (manually)  
(or accepted as-is) by the developer.
Tick `Ready for Implementation` when a tweak is written and may be implemented; leave it empty (the default) while you are still writing it.
Tick `Run Tests` to have this tweak's automated tests written and run; leave it empty (the default) to postpone the run.

"Next" always returns the first `[ ]` item below whose `Ready for Implementation` box is ticked.
"Add" adds an empty tweak, numbered after the highest TWEAK in this file, at the end; "Add 3" adds three (at most 5).

The developer is expected to create the individual tweak requirements in this file, and then run the `/speckit-tweak` command to have the AI implement them, one at a time.  
Each tweak requirement initially carries an empty checkbox; tick it when the item is resolved or consciously accepted.  


# Tweaks

## TWEAK01 Log In Card Names Providers And Login Code  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Refer to this image:  
![alt text](image.png)

1. Change the text:  
Log in with a provider in one step,
OR enter your email address and we will send you a Log in email.

to:  
Log in with Google or Amazon in one step,
OR enter your email address and we will send you a one-time Login Code.  

When I add providers I will update the list.  
Unless that can  automatically be created based on which are available at the time.  

2. Change the text:  
To Create an Account, use one of the provider buttons above.
OR enter your email address and we will send you an email to create your account.

TO: 
Log in with Google or Amazon above,
OR request a one-time Login Code. An account will be created for you.

---------


Also, change the button text from:  
Send log in email
to:
Send one-time Login Code

### RECOMMENDATION

Build the provider names automatically from the list the page already gets from the server (`oauthProviders`).  
They then follow the settings, and no text needs editing when a provider is added.  

- `src/public/loginCard.js`:  
  - the button reads `Send one-time Login Code`;  
  - the subtitle and the newcomers' hint take the new texts, with the names joined as `Google`, `Google or Amazon` or `Google, Apple or Amazon`;  
  - the email-only card (no providers) takes matching texts: `We will send you a one-time Login Code.` and `Request a one-time Login Code. An account will be created for you.`  
- Tests to write, not run: `tests/client-login-card.test.ts` (new texts, two and four providers) and `tests/client-login-code.test.ts` (button text).  
- Artifacts: `spec.md` (FR-026a), `contracts/ui.md` (C9), `tasks.md` (T033), `quickstart.md`, `README.md`, `ARCHITECTURE.md`.  

2026-12-21 10:10

### ACCEPTED RECOMMENDATION

Implemented as recommended.  

- **Code**: `src/public/loginCard.js`.  
- **Tests**: tests postponed (`Run Tests` not ticked);  
  the new texts and button are asserted in `tests/client-login-card.test.ts` and `tests/client-login-code.test.ts`, with two new cases for two and four providers, not run.  
  The type-check passes, but the tweak is unverified by a test run.  
- **Artifacts**: `spec.md` (FR-026a added), `contracts/ui.md` (C9 added), `tasks.md` (T033 added), `quickstart.md`, `README.md`, `ARCHITECTURE.md`.  

2026-12-21 10:10

## TWEAK02 Code Entry And Email Wording  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

On the Login page, after entering an email address,  

![alt text](image-1.png)  

Change the text  
We emailed you a 4-character code, like BOOK or 7CAT. Come back to this page and type it here.  
To:
Check your email Inbox for a 4-character code. Come back to this page and enter it here.  

Change:  
Type the code from the email here. Capitals don't matter.  
To:  
Enter the code from the email here. Capitals don't matter.  

And in the email:  
![alt text](image-2.png)  

Change the text:  
Log in to CrowdPoll.vote  
To:  
This is your one-time Log in Code.

Change the text:  
Remember this code and type it into the CrowdPoll.vote page you have open.  
To:
Enter this code into the CrowdPoll.vote Log In page you have open.  

### RECOMMENDATION

Replace the four texts exactly as written.  

- `src/public/loginCard.js` and `src/public/createAccountCard.js`: the status after sending, so both pages keep the same text.  
- `src/public/codeEntry.js`: the help text under the boxes, shared by both pages.  
- `src/email/templates.ts`:  
  - the line under the code, shared by the log in and create-account emails;  
  - the heading of the log in email.  
    The email sent without a code (address at its limit) keeps `Log in to CrowdPoll.vote`, because it has no code to introduce.  
- Tests to update, not run: `tests/client-code-entry.test.ts`, `tests/client-create-account-code.test.ts`, `tests/client-login-code.test.ts`, `tests/client-login-card.test.ts`, `tests/email-layout.test.ts`.  
- Artifacts: `spec.md` (User Stories 2 and 4, FR-017, FR-020), `contracts/ui.md` (C2, C4), `contracts/email.md` (E1, E2), `tasks.md` (T034).  

2026-12-21 11:24

### ACCEPTED RECOMMENDATION

Implemented as recommended.  

- **Code**: `src/public/loginCard.js`, `src/public/createAccountCard.js`, `src/public/codeEntry.js`, `src/email/templates.ts`.  
- **Tests**: tests postponed (`Run Tests` not ticked);  
  the new texts are asserted in the five test files named above, not run.  
  The tweak is unverified by a test run.  
- **Artifacts**: `spec.md` (User Stories 2 and 4, FR-017, FR-020), `contracts/ui.md` (C2, C4), `contracts/email.md` (E1, E2), `tasks.md` (T034 added).  

2026-12-21 11:24

## TWEAK03 Record Quickstart And Phone Try-Out Results  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

All manual steps in quickstart have passed.

All phone users entered it from memory.

### RECOMMENDATION

This reports a result, so no code changes.  

- `quickstart.md` §5: record that all manual steps passed and that every phone user entered the code from memory.  
- `tasks.md`: tick T032, the last open task.  
- No test: a documentation-only change has nothing a test can observe.  

2026-12-21 11:52

### ACCEPTED RECOMMENDATION

Implemented as recommended.  

- **Code**: none.  
- **Tests**: none needed, documentation only.  
- **Artifacts**: `quickstart.md` (§5 result), `tasks.md` (T032 ticked).  
  The number of people and their times were not given, so the result says they were not recorded.  

2026-12-21 11:52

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
