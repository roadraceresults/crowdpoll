# Feature Specification: Memorable Log In Codes

**Feature Branch**: `easy-login-codes`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "requirements/20261220-231211-memorable-login-codes/requirements.md": make the four-character
code in the log in email easy to remember at a glance and type into the page that is already open, by building it from a
common word or a well-known acronym, so that people stop tapping the link (which on a phone usually opens the mail app's
own browser). A setting limits the wrong tries. The requirements report
(`requirements/20261220-231211-memorable-login-codes/requirements-report.md`) resolved 13 findings; their decisions are
written into the requirements and carried here.

**Baseline**: this feature changes the codes, emails and pages built by `specs/20261206-110940-LOGIN-VERIFICATION-CODE`.
Whatever this specification does not mention stays as that feature left it.

## Clarifications

### Session 2026-12-20

- Q: What happens when someone asks for a Log in email while their address is at its limit of 10 wrong tries? → A: The email has no code and shows its link prominently; the page shows no code boxes and says at once "Too many wrong codes for this address. Use the link in the email, or try again tomorrow."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Log in with a code that is a word (Priority: P1)

A person asks for a Log in email on their phone, switches to the mail app and sees `BOOK` or `7CAT`. They remember it
without copying anything, go back to the page they had open, type it, and are logged in there.

**Why this priority**: it is the reason for the feature. A random code such as `K7M9` has to be copied or checked twice;
a word is remembered in one look.

**Independent Test**: request a Log in email for an existing account, read the code, type it on the open page in lower
case, and confirm the login completes in the same tab.

**Acceptance Scenarios**:

1. **Given** a Log in email is requested, **When** the email arrives, **Then** its code is either a four-letter word from
   the supplied list, or a three-letter word or acronym from the supplied lists with one digit from 2 to 9 directly before
   or after it.
2. **Given** a code that holds the letters `O`, `I` or `L`, such as `BOOK` or `LION`, **When** the person types it,
   **Then** every letter is accepted and shown in the boxes.
3. **Given** a waiting code, **When** the person types it in upper, lower or mixed case, **Then** they are logged in as
   soon as the fourth character is in.
4. **Given** an address with no account, **When** the create-account email arrives, **Then** its code is made in the same
   way and opens the Create Account step as today.

---

### User Story 2 - Emails that lead to the code (Priority: P1)

The email presents the code as a word to remember, and the link becomes a quiet fallback at the end, so the natural next
step is to go back to the open page.

**Why this priority**: an easy code does not help if the most noticeable thing to tap is still the link.

**Independent Test**: request both emails and inspect the code's appearance, the wording, the order and the link, in the
formatted and plain-text parts.

**Acceptance Scenarios**:

1. **Given** either email, **Then** the code is shown in large capitals with its letters close enough together to read as
   a word, and the line under it reads "Enter this code into the CrowdPoll.vote Log In page you have open."
2. **Given** the log in email, **Then** the last line of its body, in small muted text, reads "Can't enter the code? Log in
   with a link instead", where "Log in with a link instead" is the link and no web address is shown.
3. **Given** the create-account email, **Then** the last line of its body reads "Can't enter the code? Create your account
   with a link instead", presented the same way.
4. **Given** the plain-text part of either email, **Then** the same line is last before the footer, followed by the link's
   web address.
5. **Given** either email, **Then** the code appears in neither the subject nor the preview text, and the subject is
   unchanged.
6. **Given** either email, **When** its link is opened, **Then** it works exactly as it does today.

---

### User Story 3 - Guessing is held back (Priority: P1)

Word codes are easier to guess than random ones, so wrong tries are limited in two ways: for each emailed code, and for
each address across all its emails. The owner of the address can always still log in with the emailed link.

**Why this priority**: without it, easier codes would make accounts easier to break into, so it must be released with
Story 1.

**Independent Test**: use up one code with wrong tries and confirm that the right code no longer works; then make ten wrong
tries for one address over several emails and browsers, and confirm that codes are refused for it while the emailed link
logs in.

**Acceptance Scenarios**:

1. **Given** the default setting and a waiting code, **When** a wrong code is entered for the first, second or third time,
   **Then** the page shows "That code is not correct. Check the email and try again.", clears the boxes and does not say
   how many tries are left.
2. **Given** three wrong tries, **When** a fourth is entered, **Then** the page shows "That code is not correct, and it can
   no longer be used. Send a new Log in email.", the boxes are cleared and made inactive, and the focus moves to
   **Send again**.
3. **Given** a code used up by wrong tries, **When** the right code is entered, **Then** it is refused; **and when** the
   same email's link is opened within its 15 minutes, **Then** it still works.
4. **Given** a used-up code, **When** **Send again** succeeds, **Then** the boxes are active again and the new email's code
   has the full number of tries.
5. **Given** ten wrong tries for one address within 24 hours, from any number of emails, browsers and networks, **When**
   any further code is entered for that address, even the right one, **Then** it is refused with "Too many wrong codes for
   this address. Use the link in the email, or try again tomorrow."
6. **Given** an address in that state, **When** a Log in email is requested for it, **Then** the email has no code and shows
   its link prominently, and the page shows the same message at once, with no code boxes.
7. **Given** an address in that state, **When** its owner opens the link in the newest email, **Then** they are logged in.
8. **Given** the operator sets the tries per code to another allowed value, **When** the site starts, **Then** that number
   of wrong tries uses up a code.

---

### User Story 4 - Pages that point to the code (Priority: P2)

The page tells the person what to look for before they leave for the mail app. Someone who tapped the link anyway, and
landed in another browser, is reminded that they can go back and type the code.

**Why this priority**: it strengthens Stories 1 and 2, which already work without it.

**Independent Test**: send a Log in email and read the page's messages; then open the email's link in a different browser
and read the Confirm sign-in page.

**Acceptance Scenarios**:

1. **Given** a Log in email was sent, **Then** the status reads "Check your email Inbox for a 4-character code. Come back to
   this page and enter it here."
2. **Given** the code boxes are showing, **Then** their help text reads "Enter the code from the email here. Capitals don't
   matter."
3. **Given** the Create Account page after its email is sent, **Then** it shows the same status and help text.
4. **Given** the link is opened in a browser other than the one that asked, **Then** the Confirm sign-in page shows, above
   its button, "Still have the log in page open? You can go back to it and type the code from the email instead.", and its
   button still logs in there.

---

### Edge Cases

- **Entry in two lists**: a three-letter entry that is both a word and an acronym (such as `CAT`) counts once, so its codes
  are no more likely than any others.
- **`0` or `1` typed**: no code holds them, so they are ignored as they are typed, as are symbols; spaces and dashes in a
  pasted code are still dropped.
- **Last try for the code and for the address at once**: the address message is shown, because a new email would not help.
- **Someone else uses up an address's tries**: the owner cannot use codes until the 24 hours have passed, but the emailed
  link works throughout, requesting emails is not blocked, and a new email and the page both say to use the link.
- **Address with no account**: both limits and all messages are the same, so they do not reveal whether an account exists.
- **Same mailbox written differently**: addresses the site already treats as one share one count.
- **No code waiting in this browser**: a code entered there is refused as expired, as today, and counts against no address.
- **Reload after a code is used up**: no code is waiting, so the page opens as if nothing had been sent; the limits are not
  reset. The same happens when the address is at its limit.
- **Codes already emailed at release**: they keep working until their 15 minutes are over.
- **Page left open across the release**: it may not accept every letter until it is reloaded; the emailed link still works.
- **Invalid setting**: a number of tries that is not a whole number from 1 to 10 stops the site at start-up, naming the
  setting.
- **Provider-only mode**: nothing in this feature appears.

## Requirements *(mandatory)*

### Functional Requirements

**The code**

- **FR-001**: Every code in a log in or create-account email MUST be four characters: a four-letter word, or a
  three-letter word or acronym with one digit directly before or after it.
- **FR-002**: The words and acronyms MUST come from the three lists supplied in
  `requirements/20261220-231211-memorable-login-codes/` (1,976 four-letter words, 575 three-letter words, 814 three-letter
  acronyms), less the entries in FR-003.
- **FR-003**: These 57 entries MUST never be used:
  - four letters: `anus arse butt cock crap damn dead dick died dies dike fuck gimp hell hoes jerk kill lewd lube nude orgy
    pimp piss poof puke rape scum sexy shag shit slag suck tits`;
  - three letters: `ass bum die fat gay god hoe poo pox sex sob tit`;
  - acronyms: `DDT FAT GYN HIV IUD KGB KKK LSD NRA STD STI THC WTF`.
- **FR-004**: The digit MUST be one of 2 to 9. A code MUST hold no other digit and no special character; every letter is
  allowed.
- **FR-005**: Each code MUST be chosen unpredictably, with every possible code (22,791 of them) equally likely.
- **FR-006**: The word lists MUST NOT be sent to the browser.
- **FR-007**: A code MUST still last 15 minutes, work once, work only in the browser that asked for it, be replaced by a
  newer request, be stored only in a form from which it cannot be directly read, and never be written to a log.

**Limits on wrong tries**

- **FR-008**: A code MUST be used up by a set number of wrong tries, counted by the server so that reloading the page does
  not reset it. The setting `ENV_LOGIN_TRY_LIMIT` gives the number: 4 by default, a whole number from 1 to 10; any other
  value MUST stop the site at start-up. It replaces the fixed limit of 5. One
  exception: the wrong try that brings an address to its limit (FR-010) is counted for the address only, so if an older try
  passes 24 hours while that code is still valid, the code can get one try more.
- **FR-009**: The same limit MUST apply to codes from log in emails and create-account emails.
- **FR-010**: An address MUST be limited to 10 wrong tries in any 24 hours, counted across all its emails and every
  browser. While the limit is reached, every code for that address MUST be refused, the right one included.
- **FR-011**: Neither limit may stop the emailed link from working, or a new email from being requested within the existing
  limits.
- **FR-011a**: An email requested for an address at its limit MUST carry no code; see FR-020a and FR-022a.
- **FR-012**: A successful login MUST NOT reset the address's count.
- **FR-013**: The limits MUST behave identically for addresses with and without an account.
- **FR-014**: The existing limits on code checks and email requests per client MUST stay as they are.
- **FR-015**: The server MUST log that an address reached its limit, with the address masked and without the code.

**The emails**

FR-016 to FR-019 apply to emails that carry a code; FR-020a describes the others.

- **FR-016**: Both emails MUST show the code directly under the heading, in capitals at its present size, with the space
  between letters reduced to about 2px so that it reads as a word, and still selectable for copying.
- **FR-017**: The line under the code MUST read "Enter this code into the CrowdPoll.vote Log In page you have open.",
  in place of "Copy this code into the CrowdPoll.vote log in page."
- **FR-018**: The log in email's next paragraph MUST read "It works once, for 15 minutes." The create-account email MUST
  keep its explanation that someone asked to log in with an address that has no account, and the same sentence about 15
  minutes.
- **FR-019**: The link MUST be the last line of the body, after the closing paragraph, in small muted text, worded as in
  User Story 2, with no web address visible in the formatted part. The plain-text part MUST carry the same line followed by
  the address, last before the footer.
- **FR-020**: The log in email with a code MUST have the heading "This is your one-time Log in Code." The other headings, and the
  subjects, preview texts and footers, MUST stay as they are, except in an email without a code (FR-020a), and the code MUST NOT appear in a subject or preview text.
- **FR-020a**: An email sent while its address is at its limit MUST have no code and no line about one. Under the heading it
  MUST read "Too many wrong codes were entered for this address, so this email has no code. Use this link instead. It works
  once, for 15 minutes.", followed by the link at normal text size with its web address shown. The fallback line of FR-019
  is left out, and the subject, preview text and closing MUST NOT mention a code: the log in email's subject is "Your
  CrowdPoll.vote log in link", and the create-account email's subject stays as it is.

**The pages**

- **FR-021**: The code field MUST accept every letter and the digits 2 to 9, in either case, and show capitals; it MUST
  keep offering one-time-code autofill.
- **FR-022**: After an email with a code is sent, the Log in card and the Create Account page MUST show the status and help text of
  User Story 4.
- **FR-022a**: When the email was sent for an address at its limit, the page MUST instead show the message of FR-024 at
  once, with no code boxes, and keep **Send again** available.
- **FR-023**: A wrong code with tries left MUST be answered as today. The wrong code that uses up the last try MUST be
  answered with the message, inactive boxes and focus described in User Story 3, scenario 2.
- **FR-024**: A code refused because of the address limit MUST show "Too many wrong codes for this address. Use the link in
  the email, or try again tomorrow.", with the boxes cleared and inactive.
- **FR-025**: The number of tries left MUST NOT be shown.
- **FR-026**: The Confirm sign-in page MUST show the line of User Story 4, scenario 4, above its button.
- **FR-026a**: The Log in card's button MUST read "Send one-time Login Code", and the card MUST say that a one-time Login
  Code is sent and that an account is created for someone new. Where login providers are offered, both texts MUST name the
  ones that are on, for example "Google or Amazon", without a change to the page when one is added.

**Documentation**

- **FR-027**: The project's description of the codes, limits, emails and settings MUST be updated to match.
- **FR-028**: The Privacy Policy's retention table MUST list the count of wrong log in codes, kept for 24 hours with a
  scrambled form of the email address. The policy's date MUST stay as it is, so that no account has to accept the Terms
  again.

### Key Entities

- **Word lists**: the three supplied lists less the blocked entries; fixed in each release and changed only by a new one.
- **Log in code**: four characters belonging to one email and one browser, with its number of wrong tries and its expiry.
- **Address try count**: the wrong tries made against one address in the last 24 hours, kept without the readable address.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In a sample of 10,000 generated codes, every one is a listed word or a listed three-letter entry with one
  digit from 2 to 9, and none is built from a blocked entry.
- **SC-002**: In a try-out with at least five people on their own phones, at least four log in by typing the code from
  memory, without copying it and without tapping the link.
- **SC-003**: The same people go from opening the email to being logged in within 20 seconds, at the median.
- **SC-004**: Every possible code can be typed on the page and accepted.
- **SC-005**: Someone trying to break into one chosen account by guessing codes has at most a 1 in 2,000 chance per day,
  however many browsers or networks they use.
- **SC-006**: The owner of an address whose tries were all used up by someone else can still log in with the emailed link
  every time.
- **SC-007**: No code appears in any email subject, preview text or server log.

## Assumptions

- The site and its word lists are in English only.
- Company names among the acronyms, such as `BMW` and `KFC`, stay, since they are used only as letters.
- The limit of 10 wrong tries per address is fixed, not a setting, because the requirements ask for only one setting.
- "In any 24 hours" is a rolling period, so "try again tomorrow" is a rounded promise, not midnight.
- Automatic filling of a code by the phone is welcome but not relied on, since it could not be confirmed for codes made of
  letters.
- How often people use the code rather than the link in production is not measured by this feature; the try-out in SC-002
  stands in for it.

**Out of scope**

- Putting the code in the subject line, removing the link, special characters and longer codes (each considered and
  declined in the requirements report).
- Social provider logins, invitation emails and email-change emails.
