# Feature Specification: Log In With a Verification Code

**Feature Branch**: `login-code`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "requirements/20261206-110940-login-verification-code/requirements.md": put a 6-digit
verification code in the log in and create-account emails, entered on the Log in card in the tab that asked for it, so
logging in no longer opens a new browser window (on a phone, the mail app's own browser). The emails keep a plain link
but lose their buttons, and their headings name CrowdPoll.vote. The requirements report
(`requirements/20261206-110940-login-verification-code/requirements-report.md`) resolved 16 findings; their decisions
are written into the requirements and carried here.

**Baseline**: this feature builds on `origin/voting2` (commit `a970217`), whose Log in card and email header are the
ones in the mockups (`image.png`, `image-1.png`, `image-2.png`). `origin/voting2` is brought into `login-code` before
planning.

## Clarifications

### Session 2026-12-06

- Q: After the card reloads (a phone browser reloading a background tab), how does the person get back to the code boxes? → A: When the page loads, the card asks the server about this browser's short-lived log in cookie; if a code is still waiting, the boxes reopen with the address filled in, without a new storage key and without cancelling the code.
- Q: When is a correct code for an address with no account used up? → A: Not when the card moves to the Create Account step; only when **Create Account** creates the account, within the email's 15 minutes. A reload returns to the code boxes and the same code works again.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Log in with the code from the email (Priority: P1)

A person with an account enters their email address on the Log in card and presses **Send Log in email**. Four code
boxes appear under the Email address line, with the help text "Type or Paste the verification code from the email
here." The email, headed "Log in to CrowdPoll.vote", shows the code large at the top. The person copies or reads
the code, pastes or types it into the boxes, and as soon as the fourth character is in they are logged in, in the same tab,
without any new window opening.

**Why this priority**: it is the reason for the feature: on a phone today the link opens inside the mail app's own
browser, which confuses people about where they are logged in.

**Independent Test**: request a Log in email for an existing account, read the code from the email, enter it on the
card, and confirm the page lands signed in on the home page (or the shared poll) in the same tab.

**Acceptance Scenarios**:

1. **Given** the Log in card with an address typed, **When** the person presses **Send Log in email**, **Then** the
   status reads "Check your inbox for your code." under the Email address line, four code boxes and their help text appear
   below it with **Send again** beside them (TWEAK05), the "New to CrowdPoll.vote?" hint is hidden, and the focus moves
   into the boxes.
2. **Given** the code boxes are showing, **When** the person pastes the four-character code (with or without spaces or
   dashes, in either case), **Then** all four boxes fill and the code is checked at once, with no further button.
3. **Given** a correct code, **When** it is checked, **Then** the person is logged in with the Stay logged in choice
   they made before sending, and lands where the emailed link would have taken them (the home page, or the shared poll
   they came from).
4. **Given** a wrong code, **When** it is checked, **Then** the card shows "That code is not correct. Check the email
   and try again." under the boxes, the boxes are cleared, and the focus returns to the first box.
5. **Given** the code boxes are showing, **When** the person edits the email address, **Then** the boxes and their
   messages are hidden and the button returns to **Send Log in email**.
6. **Given** a code is still waiting for this browser, **When** the Log in card is reloaded or reopened in it, **Then**
   the address is filled in, the code boxes, help text and **Send again** button show as after sending, and the code
   from the email still works.

---

### User Story 2 - The new emails (Priority: P1)

Both emails the Log in card can send show the code first. The log in email is headed "Log in to CrowdPoll.vote"; the
email to an address with no account is headed "Create your CrowdPoll.vote account". Under the heading is the four-character
code, in upper case, large, spaced and selectable on its own line, with "Copy this code into the CrowdPoll.vote log in page." under it.
There is no **Log in** or **Create account** button; one plain, clickable link follows the code for anyone reading the
email on another device.

**Why this priority**: without the code in the email, Story 1 cannot happen.

**Independent Test**: request each email and inspect its subject, heading, code, link, wording and plain-text part.

**Acceptance Scenarios**:

1. **Given** an address with an account, **When** a Log in email is sent, **Then** its subject is "Your CrowdPoll.vote
   log in code", its heading "Log in to CrowdPoll.vote", the code sits directly under the heading followed by "Copy this
   code into the CrowdPoll.vote log in page." and "Enter this code on the log in page. It works once, for 15 minutes.",
   then "Or log in with this link: <link>", then the closing "If you didn't ask to log in, you can ignore this email;
   nobody can log in without this code or link."
2. **Given** an address with no account, **When** the email is sent, **Then** its subject is "Finish creating your
   CrowdPoll.vote account", its heading "Create your CrowdPoll.vote account", and it follows the same pattern, with
   "Or create your account with this link: <link>".
3. **Given** either email, **Then** it has no button, the code never appears in the subject or the preview text, the
   footer still shows the Privacy Policy and Terms of Service links, and the plain-text part puts the code on the line
   after the heading.
4. **Given** either email, **When** its link is opened, **Then** it behaves exactly as the emailed link does today.

---

### User Story 3 - Create an account with the code (Priority: P2)

A newcomer enters an address with no account on the Log in card and presses **Send Log in email**. The card responds
exactly as for an existing account, so it reveals nothing about the address. The newcomer enters the code from the
"Create your CrowdPoll.vote account" email; after a correct code the card turns into the Create Account step in the same
tab: the address (masked), the Terms of Service box and a **Create Account** button. Ticking the box and pressing the
button creates the account and logs the newcomer in.

**Why this priority**: newcomers come through the same card; without this they would have to fall back on the link.

**Independent Test**: request a code for a new address, enter it, accept the Terms, and confirm the account exists and
the newcomer is signed in.

**Acceptance Scenarios**:

1. **Given** an address with no account, **When** **Send Log in email** is pressed, **Then** the card's response is the
   same as for an address with an account.
2. **Given** a correct code for an address with no account, **When** it is checked, **Then** the card shows the Create
   Account step with the masked address, the Terms box (unticked) and a **Create Account** button that stays unavailable
   until the box is ticked.
3. **Given** the Create Account step, **When** the box is ticked and **Create Account** pressed, **Then** the account is
   created with the current Terms recorded as accepted, and the newcomer is logged in and lands where the link would
   have taken them.
4. **Given** a correct code for an address with no account, **When** no agreement is given, **Then** no account is
   created.

---

### User Story 4 - The Create Account page uses the code too (Priority: P3)

On the Create Account page (`/create-account`), after **Create Account** succeeds the page shows the same four code
boxes and help text, so the person can finish from the email's code in the same tab.

**Why this priority**: the page is a secondary way in, but its email carries a code too and must be usable there.

**Independent Test**: create an account from the page, enter the emailed code there, and confirm the login.

**Acceptance Scenarios**:

1. **Given** the Create Account page, **When** **Create Account** succeeds, **Then** the same code boxes and help text
   appear, behaving exactly as on the Log in card.
2. **Given** a correct code, **When** it is checked, **Then** the person is logged in.
3. **Given** a code is still waiting for this browser, **When** the Create Account page is reloaded, **Then** the
   address, the code boxes, help text and **Send again** show again without the human check, and the code still works.
4. **Given** a restored code that belongs to an address with no account (sent from the Log in card), **When** it is
   checked on the Create Account page, **Then** the page shows the same Create Account step as the Log in card.

---

### User Story 5 - Consistent wording (Priority: P3)

The Log in card and other pages speak of a "Log in email" rather than a "link" where they describe what is sent.

**Why this priority**: wording only, but it must match what the email now holds.

**Independent Test**: open each page listed below and compare its text.

**Acceptance Scenarios**:

1. **Given** the Log in card, **Then** its button reads **Send Log in email**, its subtitle says "we will send you a Log
   in email" (in place of "we will send you a Log in link"), its new-account hint says "and we will send you an email to
   create your account" (in place of "and we will send you a link to create your account"), and the email-only subtitle
   reads "We will send you a Log in email."
2. **Given** the Create Account page, **Then** its subtitle ends "…and email your first Log in code."
3. **Given** the Privacy Policy's cookie list and the cookie banner, **Then** the short-lived log in cookie is described
   as kept "while a log in email's code or link is waiting".
4. **Given** the invalid-link notice and the Confirm sign-in card, **Then** their wording is unchanged.

---

### Edge Cases

- **Expired or used-up code**: a code older than 15 minutes, already used, or used up by too many tries shows "That
  code has expired. Send a new Log in email." under the boxes.
- **Too many wrong tries**: the fifth wrong try uses the code up; the number of tries left is never shown.
- **A second request**: sending again supersedes the earlier email's code and link; only the newest works.
- **Code and link race**: using the code uses up the link from the same email, and the other way round.
- **Another browser or device**: a code entered in a browser other than the one that asked is refused with "That code
  has expired. Send a new Log in email." (no code is waiting in that browser), and no try is counted against it; the
  link from the same email still works there, as today. When that browser has its own code waiting (it sent its own
  email), the code is refused as not correct and counts as a try against that browser's own code.
- **Two tabs in one browser**: the browser's newest send wins; a code sent earlier from another tab of the same browser
  is refused, and that tab must send again.
- **Many checks from one client**: checks beyond a per-client limit within the email rate-limit window are refused
  with the existing "Too many requests. You can try again at <time>." message.
- **Not launched (allowlist)**: an address that is not allowed is refused when sending, as today, and a code is never
  accepted for it.
- **Input noise**: characters a code never holds (`0`, `O`, `1`, `L`, `I`, symbols) are ignored; lower case reads as upper
  case; spaces and dashes in a paste are dropped; Backspace removes the last character.
- **Phone keyboard and autofill**: the field offers the letter keyboard, in capitals, and accepts a code offered by the phone's or
  browser's one-time-code autofill.
- **Checking in progress**: while a code is checked the boxes cannot be changed and an hourglass shows; a second check is
  not started.
- **Provider-only mode**: when only provider logins are configured, nothing in this feature appears.
- **The tab reloads while the person reads the email**: the card reopens with the address and the code boxes, and the
  code still works (FR-025a); after the code expires the card opens empty, as usual.
- **The newcomer leaves the Create Account step**: reloading returns to the code boxes and the same code reopens the
  step; after 15 minutes, or after a newer request, **Create Account** is refused with "That code has expired. Send a new
  Log in email." and no account is created.
- **Emails already sent before release**: their links keep working; they carry no code.

## Requirements *(mandatory)*

### Functional Requirements

**Emails**

- **FR-001**: Every Log in email and every create-account email sent from the Log in card or the Create Account page
  MUST carry a four-character verification code (a–z and 2–9 without `0`, `o`, `1`, `l` and `i`, 31 characters) and one link, both belonging to the same request.
- **FR-002**: The code MUST appear directly under the heading, in upper case, large, letter-spaced and selectable on a line of its own,
  followed by "Copy this code into the CrowdPoll.vote log in page.". There MUST be no "Copy Code" button (email clients
  do not run the script a copy button needs, and a button could only open a browser window).
- **FR-003**: The emails MUST have no **Log in** or **Create account** button. One clickable link MUST follow the code,
  in normal-size text: "Or log in with this link: <link>" (log in email) or "Or create your account with this link:
  <link>" (create-account email).
- **FR-004**: The log in email's heading MUST be "Log in to CrowdPoll.vote" and its subject "Your CrowdPoll.vote log in
  code"; the create-account email's heading MUST be "Create your CrowdPoll.vote account" and its subject "Finish
  creating your CrowdPoll.vote account". Other "CrowdPoll" mentions in the bodies stay as they are.
- **FR-005**: The log in email's preview text MUST read "Your CrowdPoll.vote log in code is inside; it works once, for 15
  minutes."; the line under the code "Enter this code on the log in page. It works once, for 15 minutes."; the closing
  "If you didn't ask to log in, you can ignore this email; nobody can log in without this code or link.". The
  create-account email MUST follow the same pattern for its own purpose.
- **FR-006**: The code MUST NOT appear in the subject or the preview text.
- **FR-007**: The plain-text part of each email MUST put the code on the line after the heading and carry the same link
  line.
- **FR-008**: The emails' footer MUST keep its Privacy Policy and Terms of Service links.

**The code**

- **FR-009**: A code MUST be random and unpredictable, stored only in a form from which it cannot be read back, and never
  written to a log.
- **FR-010**: A code MUST last as long as its email's link (15 minutes) and work once.
- **FR-011**: Five wrong tries against a code MUST use it up.
- **FR-012**: A new request for the same address MUST supersede the earlier code and link.
- **FR-013**: Using the code MUST use up the link from the same email, and using the link MUST use up the code.
- **FR-014**: A code MUST be accepted only in the browser that made the request (the one holding that request's
  short-lived log in cookie).
- **FR-015**: A correct code MUST complete the login exactly as the email's link does: the same single-active-session
  rule, account activation, invitation adoption, allowlist check, the Stay logged in choice and shared poll of the
  request, and the same landing place.
- **FR-016**: Code checks MUST be limited per client, in addition to the per-code tries, and refused with the existing
  "Too many requests" response when over the limit.
- **FR-017**: Server logs about codes MUST mask the address and MUST NOT contain the code.

**The Log in card**

- **FR-018**: The Log in card's email button MUST read **Send Log in email**; the subtitle, hint and email-only subtitle
  MUST read as in User Story 5. The button MUST sit directly under the Email address line, above the new-account hint,
  full width with round ends like the provider buttons (TWEAK05).
- **FR-019**: After a successful send, the card MUST show four code boxes and the help text "Type or Paste the
  verification code from the email here." directly under the Email address line, above the new-account hint, and MUST
  hide that hint while the boxes show.
- **FR-020**: After a successful send the status MUST read "Check your inbox for your code." under the Email address
  line and the button MUST read **Send again**, round-ended and beside the boxes, still subject to the email rate limit
  (TWEAK05).
- **FR-021**: The four boxes MUST behave as one field: the code's characters only, shown in upper case, typed in either
  case; a pasted code (spaces or dashes ignored) fills all four; Backspace removes the last character; the focus moves
  into it when it appears; it offers the letter keyboard in capitals and
  one-time-code autofill; it is labelled by its help text for screen readers.
- **FR-022**: The code MUST be checked as soon as the fourth character is in, with no extra button; while it is checked the
  field MUST be inactive and an hourglass shown.
- **FR-023**: A wrong code MUST show "That code is not correct. Check the email and try again." under the boxes, clear
  them, and return the focus to the first box. An expired or used-up code MUST show "That code has expired. Send a new
  Log in email.". The number of tries left MUST NOT be shown.
- **FR-024**: Editing the email address while the boxes show MUST hide the boxes and their messages and restore the
  **Send Log in email** button.
- **FR-025**: The card's response to sending MUST NOT reveal whether the address has an account.
- **FR-025a**: When the Log in card (or the Create Account page) opens in a browser for which a code is still waiting,
  it MUST restore the waiting state: the address filled in, the code boxes, help text and **Send again** shown, and the
  code still valid. It MUST learn this from the existing short-lived log in cookie, adding no browser storage key, and
  MUST tell no other browser anything. The restored state MUST NOT ask for the human check again; sending again from it
  asks for the check as any send does.

**New accounts**

- **FR-026**: After a correct code for an address with no account, the card MUST turn into the Create Account step in the
  same tab: the masked address, the Terms of Service box and a **Create Account** button, unavailable until the box is
  ticked.
- **FR-027**: No account MUST be created from a code without the current Terms being accepted; on acceptance the account
  is created, the agreement recorded, and the newcomer logged in as in FR-015.
- **FR-027a**: A correct code for an address with no account MUST NOT be used up by showing the Create Account step;
  it (and the email's link) MUST be used up only when **Create Account** creates the account, and MUST still expire with
  the email after 15 minutes. **Create Account** MUST send the code again with the agreement, so the account is created
  only against a still-valid code. Correct checks MUST NOT count as wrong tries.

**Create Account page**

- **FR-028**: The Create Account page MUST show the same code boxes and help text after its **Create Account** button
  succeeds, with the same behaviour as on the Log in card (FR-019 to FR-024), from one shared component. A restored
  code for an address with no account opens the same Create Account step there as on the card (FR-026).

**Wording elsewhere**

- **FR-029**: The Create Account page subtitle, the Privacy Policy's cookie row and the cookie banner MUST be reworded as
  in User Story 5; the invalid-link notice and the Confirm sign-in card MUST stay as they are; the README MUST describe
  the code.

**Project rules**

- **FR-030**: The new way to check a code MUST be available before the Terms are accepted (like the other log in
  steps), MUST be offered only when email log in is configured, and MUST be described in the published API description.
- **FR-031**: No new cookie or browser storage key is added; the existing short-lived log in cookie's Privacy Policy
  row is updated instead.

### Key Entities

- **Log in request**: one press of **Send Log in email** (or the Create Account page's button) for one address. Holds
  the address, the Stay logged in choice, the shared poll, the browser it came from, and when it expires. Produces one
  email with one link and one code; a newer request for the same address replaces it.
- **Verification code**: four characters (a–z and 2–9 without `0`, `o`, `1`, `l` and `i`) belonging to one log in request; has a count of wrong tries (at most 5) and is used
  up together with the request's link, when a login completes or an account is created (not when the Create Account
  step is shown).
- **Create Account step**: the state of the Log in card after a correct code for an address with no account, waiting
  for agreement to the Terms.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A person on a phone can log in from the email without leaving the browser tab they started in, in 100% of
  tested phone mail apps (Gmail, Apple Mail, Outlook) where the code can be copied or read.
- **SC-002**: A person can go from pressing **Send Log in email** to being logged in in under 60 seconds once the email
  has arrived.
- **SC-003**: A guessed code succeeds no more than once in 184,000 attempts per email (5 tries against 31⁴ = 923,521
  values; TWEAK02).
- **SC-004**: 0 codes appear in server logs, email subjects or email preview text.
- **SC-005**: Every emailed link sent before or after the release keeps working as before.
- **SC-006**: The Log in card's response to sending is identical for addresses with and without an account.

## Assumptions

- `origin/voting2` is the baseline; its Log in card wording ("we will send you a Log in link", "Email a Log in link",
  the "New to CrowdPoll.vote?" hint) and its email header are what this feature changes.
- Provider logins (Google, Apple, Microsoft, Amazon), the email-change verification email, the invitation email's sign-in
  button and the account-deleted and email-changed notices are out of scope and unchanged.
- The existing email rate limit governs sending (including **Send again**); the per-client limit on code checks reuses
  the same window with its own count (about 10 checks per window).
- Names in code and routes keep the word "link" (e.g. the request-login-link route); only the wording people see
  changes.
- Some mail apps offer their own copy action on a code, and Safari on iOS 17 / macOS Sonoma can fill a code from Apple
  Mail; neither is relied on.
- There are still no passwords.
