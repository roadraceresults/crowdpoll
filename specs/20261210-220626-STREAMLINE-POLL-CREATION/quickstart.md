# Quickstart: Streamlined Poll Creation

How to check the feature once it is built. Contract numbers are `contracts/ui.md` (C) and `contracts/api.md` (A).

## Prerequisites

- PostgreSQL only, as for all development; the app started from the local launch script.
- Two accounts: an administrator and a member with the `Create Poll` and `View Polls` permissions.

## Automated

```
npx tsc --noEmit
npm test
npx vitest run tests/client-setup-checklist.test.ts
npx vitest run tests/polls-setup-progress.test.ts tests/email-events.test.ts
npm run build && npm run test:built     # the new client files survive the asset transform
```

## By hand

### 1. Starting (C1–C10)

1. Home page at 400, 600 and 1200 px: the brandmark is on the Tab Bar each time; the header has no Create Poll link.
2. Tap it: the manage page opens with a new poll's wizard at "Who can vote?", and the address no longer has `?create=1`.
3. Press Cancel: the list has no new poll.
4. Repeat step 2 and close the tab; after about 20 seconds reload the list: no new poll.
5. On the profile page, open the menu and choose CreatePoll: same result as step 2.
6. On the manage page, the brandmark stands where "Create new poll" was; press it.
7. Signed out, choose CreatePoll in the menu, sign in: you arrive in the wizard.

### 2. Set-up (C11–C26)

1. A new poll shows five rows; Title, Choices and How read "Needs input", When "Default"; row 1 is open and has no tag.
2. Tap the How row: it opens, although the rows above it are not done; tap the Who row to go back.
3. Press "Next Step: Title" without changing anything: row 1 has a green tick and no tag.
4. Press "Next Step: Choices" with no title: the Title row reads Fix and says to give the poll a title.
5. Fix the title, add two choices, and press the primary button through to the last step, then OK: every row has a green tick and no tag, all
   are closed, the card looks as it did before a row was opened, and the last row offers Go Live.
6. Reload the page at any point after a Next: the same values and statuses come back.
7. Start another poll, press "OK" on step 3: the list shows "Poll setup incomplete"; its read view's
   last row, Go Live, says "Complete all the steps above"; pressing it opens the Choices row.
8. Both colour schemes: the four tags are readable, and only the tag is coloured.

### 3. Read view and editing (C27–C30)

1. Open a live poll: "Click a step below to make a change" under "Voting has started", five rows with values,
   no paragraph. Tap a row: the wizard opens there.
2. Move between rows and press Next and Prev; in another browser the poll is unchanged until "OK", "Close" or the X.
3. Open a draft made before this feature that already has a title: its Title row reads Default, not Done.

### 4. Wording (C31–C35)

Read each step: a question as its heading, no "Most polls use this" on any option, "Optional" in the help text of the
optional fields, "More options" where listed, every (?) still present.

### 5. Inviting (C36–C40)

1. Step 1, choose "Only people you invite": an Invitees row appears under the Go Live row, reading "Enter email
   addresses" and "Needs input". Open it and add three addresses: each reads Waiting, and the row reads "3 Waiting"
   with a tick.
2. Finish the Set Up: the Go Live row reads 'Final step: Click "Go Live"', with no count.
3. On another poll invite nobody: Go Live goes live at once, and the Invitees row reads "You may come back later to do this.".
4. On the live poll's card, select the Invitees row: the panel opens in place, and the poll is not put into editing.

### 6. Invitation status (C41–C46, A6–A8)

Development has no mail service, so events are fed in with a script (it writes through the same function the route
uses):

```
npm run email-event -- <pid> <address> delivered
npm run email-event -- <pid> <address> opened
npm run email-event -- <pid> <address> bounced
npm run email-event -- <pid> <address> complaint
```

1. After `delivered` and `opened` the invitee reads Delivered, then Seen; the counts above the list follow.
2. After `bounced` the invitee is first in the list, reads "Couldn't deliver — The email bounced.", and offers Fix.
3. Fix it to a new address: same row, same "N of limit".
4. After `complaint`, Resend is unavailable; adding that address to another poll, as another creator, is refused.
5. The poll's row in the list shows its counts.

### 7. Production set-up (research R19, R22)

1. `terraform apply` in `infra/` creates the configuration set, the SNS topic, its subscription and the event
   destination, and passes `ENV_SES_CONFIGURATION_SET` and `ENV_EMAIL_EVENTS_TOPIC_ARN` to the app.
2. After `npm run deploy`, the subscription confirms itself: in the SNS console its status is "Confirmed".
3. Invite a real address and a mistyped one on a live poll; within a few minutes they read Delivered and Couldn't
   deliver.
4. Expect every account to be asked to accept the Terms again: the privacy page's date changed.
