# High Level Requirements

Requirements: `requirements/20261206-110940-login-verification-code/requirements.md`  
External Files: `image.png`, `image-1.png`, `image-2.png`  
Generated: 2026-12-06 11:09 AM  

This feature will implement a 6 digit verification code system for user authentication.  

Currently, when email address is used to Log in,  
the user is sent a one-time email with a login link.  

This is how the Log in email appears now
![alt text](image-1.png)

The Create account email is similar. 
![alt text](image-2.png)

The email will now contain a 6 digit verification code that the user can copy and enter in the Login form to authenticate.  

The email will still have a login link  
but no "Log in" button  
and no "Create account" button.  

The advantage of using a code is that a new browser window does not need to be opened.  

Another advantage on phones is that the Gmail browser is not opened as it is when the user clicks the login link.  

This is often confusing to users when the site opens in what they think is their browser, but is actually the mail client browser, unless the tap and ho0ld and then select "open in browser", but most users don't do this.  

The email will present the six digit code at the top of the email, just under the "Log in to Crowdpoll" heading.  
Under the six digit code will be a "Copy Code" button.  

Then there will be changes on the Login form.   
![alt text](image.png)  

The "Email a login link" button will be renamed to "Send Log in email".  

The text "we will send you a Log in link"   
will be changed to:  
"we will send you a Log in email"  

The text "and we will send you a link to create your account"  
will be changed to:  
"and we will send you an email to create your account"  

After the "Send Log in email" button is clicked,  
6 boxes will appear under the line that is at the bottom of the Email address field,  
where the user can enter the 6 digit verification code received in the email.  
There will be help text under the 6 boxes that says,  
"Paste or type the 6 digit verification code from the email here."


Another small requirement related to this,  
The "Log in to CrowdPoll" heading will change to:  
"Log in to CrowdPoll.vote"   

The "Create your CrowdPoll account" heading will change to:  
"Create your CrowdPoll.vote account"

## Additional Requirements and Research Requests

**Instructions To The Developer**  
Enter any additional requirements or research requests under the ## Additional Requirements and Research Requests heading above.  
When you Type or Say: "Next" in the CC CLI terminal, the additional requirements and research requests will be applied to the report.  
  
You may leave these instructions here. They will be ignored when "Next" is executed.  

## 1. Overview and Scope

Today an email login works only through a link.  
The login card sends `POST /api/auth/request-login-link`;  
an address with an account gets the **login email** (`loginLinkMessage`, a "Log in" button to `/api/auth/verify?token=…&bind=…`), and an address with no account gets the **create-account email** (`createAccountMessage`, a "Create account" button to `/create-account?token=…`).  
On a phone the link opens inside the mail app's built-in browser, which is not where the person asked to log in, and the `signin_binding` cookie is missing there, so the person lands on the Confirm sign-in card.  

This feature adds a **6-digit verification code** to both emails, entered on the login card in the same tab that asked for it, so no new window opens.  

**In scope**

- Both emails sent from the login card: a 6-digit code at the top, under the heading, with the link kept as a plain link and the buttons removed.  
- The headings "Log in to CrowdPoll.vote" and "Create your CrowdPoll.vote account".  
- The login card: the button renamed "Send Log in email", two wording changes, and six code boxes with help text under the Email address field after sending.  
- A new server endpoint that checks a code and completes the login (or account creation) exactly as the link does today.  

**Out of scope (assumed)**

- Provider logins (Google, Apple, Microsoft, Amazon) are unchanged.  
- The email-change verification email, the invitation email's sign-in button, the account-deleted and email-changed notices are unchanged.  
- Passwords: there are still none.  

## 2. Component Diagram

```mermaid
flowchart LR
  subgraph Browser["Browser — the tab that asked"]
    LC["loginCard.js<br/>Email address field<br/>Send Log in email<br/>6 code boxes (new)"]
  end
  subgraph Server["web (Express 5)"]
    RL["POST /api/auth/request-login-link"]
    VC["POST /api/auth/verify-code (new)"]
    VL["GET /api/auth/verify (link, unchanged)"]
    CA["/create-account?token (link, unchanged)"]
    ISS["issueLoginLink / issueCreateAccountToken<br/>+ code issued with them (new)"]
    MINT["mintLoginToken → completeSignIn"]
    T["templates.ts<br/>loginLinkMessage / createAccountMessage<br/>code block, no button (changed)"]
  end
  DB[("PostgreSQL<br/>verification rows:<br/>magic-link token, create-account token,<br/>code hash + attempts (new)")]
  MAIL["Amazon SES<br/>→ inbox"]
  LC -- "email, stay, PID/tab" --> RL
  RL --> ISS --> DB
  ISS --> T --> MAIL
  LC -- "code + signin_binding cookie" --> VC
  VC --> DB
  VC --> MINT --> DB
  MINT -- "session_token cookie" --> LC
  MAIL -. "link still works" .-> VL
  MAIL -. "link still works" .-> CA
```

## 3. Sequence — log in with a code (address with an account)

```mermaid
sequenceDiagram
  autonumber
  actor P as Person
  participant C as Login card (same tab)
  participant S as Server
  participant D as PostgreSQL
  participant M as Mail inbox
  P->>C: types email, presses "Send Log in email"
  C->>S: POST /api/auth/request-login-link {email, staySignedIn, pid, tab}
  S->>D: supersede old link + code; store link token hash and code hash
  S-->>C: 200 "Check your inbox" + Set-Cookie signin_binding
  S->>M: "Log in to CrowdPoll.vote" — code 123456 + plain link
  C->>C: shows 6 boxes and help text under the Email address line
  P->>M: reads or copies the code
  P->>C: pastes or types 6 digits
  C->>S: POST /api/auth/verify-code {code, staySignedIn, pid, tab} + signin_binding
  S->>D: find the code by binding; check hash, expiry, attempts
  alt code right
    S->>D: use up code and link; mint token; create session
    S-->>C: 200 {redirect} + session_token
    C->>P: home page (or the shared poll), signed in
  else code wrong / expired / too many tries
    S->>D: count the attempt
    S-->>C: 400 {code: wrong-code | expired | too-many-attempts}
    C->>P: message under the boxes
  end
```

## 4. Sequence — an address with no account

```mermaid
sequenceDiagram
  autonumber
  actor P as Person
  participant C as Login card
  participant S as Server
  participant M as Mail inbox
  P->>C: types a new address, "Send Log in email"
  C->>S: POST /api/auth/request-login-link
  S->>S: issueCreateAccountToken + code (same response as for an account)
  S->>M: "Create your CrowdPoll.vote account" — code + plain link
  P->>C: enters the code
  C->>S: POST /api/auth/verify-code
  Note over S,C: Terms must be accepted before an account is created (see NC1)
  S-->>C: needs-terms → the card asks for agreement
  P->>C: ticks the Terms box, "Create Account"
  C->>S: POST /api/auth/verify-code {code, acceptedTerms, termsVersion}
  S-->>C: 200 {redirect} + session_token
```

## 5. Login Card States

```mermaid
stateDiagram-v2
  [*] --> Empty: page opens
  Empty --> Ready: an address is typed
  Ready --> Sending: Send Log in email
  Sending --> Ready: refused (not launched, rate limit, mail failure)
  Sending --> AwaitingCode: 200 Check your inbox
  AwaitingCode --> Checking: 6th digit entered
  Checking --> SignedIn: code right
  Checking --> AwaitingCode: wrong code (boxes cleared)
  Checking --> Ready: expired / too many tries (send again)
  AwaitingCode --> Ready: address edited
  SignedIn --> [*]
```

## 6. Email Layout, Before and After

| Part | Today (`image-1.png`, `image-2.png`) | After |
|---|---|---|
| Heading | Log in to CrowdPoll / Create your CrowdPoll account | Log in to CrowdPoll.vote / Create your CrowdPoll.vote account |
| Under the heading | a lead paragraph | the 6-digit code, large, spaced, selectable (see AM1 for "Copy Code") |
| Lead paragraph | "Use the button below to log in. The link works once, for 15 minutes." | new wording naming the code and the link (UA5) |
| Button | "Log in" / "Create account" | none |
| Link | "Or copy this link: …" in small text | a plain link (AM3) |
| Closing and footer | unchanged | unchanged, wording checked (UA5) |

## 7. Assumptions

- The code is issued **together with** the link from the same request: one email, one code, one link, both for the same login, and using either uses up both.  
- The code is entered only on the login card (and the Create Account page, see UA7), in the tab that asked for it.  
- The existing email rate limit (`ENV_EMAIL_RATE_LIMIT_*`) still governs sending; code checks get their own limit (UA9).  
- Codes are stored hashed, never logged, and never put in a URL.  
- The `signin_binding` cookie (`Path=/api/auth`, 15 min) is reused; no new cookie or storage key is added, so `privacy.html` needs a wording update only.  
- Identifiers keep their names (`request-login-link`, `sendLoginLink`, `loginLinkMessage`, `RATE_LIMITED.requestLoginLink`); only the UI wording changes.  

## 8. Breaking Changes

- **Emails**: the login and create-account emails lose their buttons; `tests/email-layout.test.ts`, `tests/mailer.test.ts` and `tests/fixtures/email-messages-before-heading-line-2.json` must change. Emails already sent keep working, since their links are unchanged.  
- **Login card**: the button label, the status line after sending, and the hint text change; client tests that look for "Email a login link" must change.  
- **API**: a new route (`POST /api/auth/verify-code`) must join the terms gate's pre-acceptance list (`src/legal/termsGate.ts`) and `postman/openapi.json`.  
- **Privacy Policy**: the `signin_binding` row ("makes sure a login link is used in the browser that asked") now also covers the code.  

## 9. Technical Debt

- `supersedeLoginLinks` deletes magic-link rows with a `LIKE` on their JSON value; a code row must not match that pattern by accident, or must be removed by it on purpose (the `createAccountLinks.ts` comment shows the trap).  
- `mintedTokens` is an in-process map used to pull a token out of BetterAuth's `sendMagicLink`; the code path will lean on it too (via `mintLoginToken`). It works because the call is synchronous within one instance, but it is easy to break.  
- `layout()` in `templates.ts` supports one `action` button; the code block is a new layout part, and the policy links are shown only when there is an `action`, so removing the button would also drop the Privacy/Terms links unless that condition changes.  
- "login link" wording appears in many places (README, privacy page, confirm-signin card, Create Account page); this feature should leave them consistent (UA6).  

## 10. Findings

### Inconsistencies

**IN1. The mockup's wording is not on this branch**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-06 11:28 AM  
**Notes**: Recommendation accepted in file 2026-12-06: Recommendation A, bring `origin/voting2` into `login-code` before `/speckit-specify`;  
the requirements now say the feature builds on `voting2` (Decisions, Baseline).  

> The login card in `image.png` reads "we will send you a Log in link", "Email a log in link" and "New to CrowdPoll.vote? Use one of the provider buttons above…";  
> those strings come from TWEAK215 on `origin/voting2` (commit `a970217`), not from this branch `login-code` (at `53f127f`), whose card says "or we email you a one-time login link", "Email a login link" and "New to CrowdPoll? Enter your email and we'll send you a link to create your account.".  
> The email screenshots also show `voting2`'s white header (`email-brand.png`, TWEAK191), not this branch's green band.  
> `login-code` is an ancestor of `origin/voting2` (one commit behind), so the texts the requirements ask to change do not exist here yet.  

  - **Recommendation A** _(recommended)_: **bring `origin/voting2` into `login-code` (a fast-forward) before `/speckit-specify`, and state in the requirements that this feature builds on `voting2`.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: the strings, the email header and TWEAK221's field error under the Email address line (which the code boxes must sit beside) are all there to change.  
    - <u>Cons</u>: one git step before specifying; the branch carries the voting work until it reaches `main`.  


  - **Recommendation B**: **keep this branch as it is and rewrite the requirements against its current strings.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: no merge now.  
    - <u>Cons</u>: the mockup no longer matches, and merging `voting2` later conflicts in `loginCard.js` and `templates.ts`.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**


### Ambiguities

**AM1. What can a "Copy Code" button in an email do?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-06 11:28 AM  
**Notes**: Recommendation accepted in file 2026-12-06: Recommendation A, no "Copy Code" button, the code large and selectable;  
the requirements now say so (Decisions, No "Copy Code" button).  

> A button that copies to the clipboard needs JavaScript, and email clients do not run JavaScript in a message.  
> Sources: [Adobe Experience League — copy discount code in HTML](https://experienceleaguecommunities.adobe.com/t5/adobe-campaign-classic-questions/copy-discount-code-within-html-copy-to-clipboard-functionality/m-p/720749), [Klaviyo community — click-to-copy button](https://community.klaviyo.com/questions/2450) (forum consensus, not vendor documentation).  
> The only thing a button in an email can do is open a link, which opens a browser window, the very thing this feature avoids.  
> Some mail apps offer their own copy action on a detected code, and iOS 17 / macOS Sonoma Safari can fill a code received in Apple Mail ([Apple Developer Forums](https://developer.apple.com/forums/thread/738690)), but neither is under the site's control.  

  - **Recommendation A** _(recommended)_: **no "Copy Code" button; show the code large, digit-spaced and selectable on a line of its own, with "Copy this code into the CrowdPoll.vote log in page." under it.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: works in every mail client; a long-press or double-click selects just the code; nothing pretends to be a button.  
    - <u>Cons</u>: one more tap than a working copy button would be.  


  - **Recommendation B**: **a "Copy Code" button that opens a small crowdpoll.vote page which copies the code and says "Copied — go back to your log in page".**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: a real button with the label asked for.  
    - <u>Cons</u>: it opens the in-app browser this feature is meant to avoid, puts the code in a URL, and the clipboard write may be refused without a user gesture on that page.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**



**AM2. Which headings and names change to "CrowdPoll.vote"?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-06 11:28 AM  
**Notes**: Recommendation accepted in file 2026-12-06: Recommendation, the two email headings and subjects say CrowdPoll.vote;  
the requirements now list them (Decisions, Headings and subjects).  

> The requirements change "Log in to CrowdPoll" and "Create your CrowdPoll account";  
> both are email headings (the login card's own title is "Log in").  
> The same emails also say "CrowdPoll" in their subject ("Your CrowdPoll login link", "Finish creating your CrowdPoll account"), preheader and body, and the subject still says "link".  

  - **Recommendation**: **change the two email headings as written, and the two subjects to "Your CrowdPoll.vote log in code" and "Finish creating your CrowdPoll.vote account"; other "CrowdPoll" mentions in the bodies stay as they are.**  

    [X] ➡️ **Accepted**

    - The subject is what the person searches their inbox for, so it should name the code and match the heading.  
    - Other emails (invitation, email change) are out of scope.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**



**AM3. What does "the email will still have a login link" look like?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-06 11:28 AM  
**Notes**: Recommendation accepted in file 2026-12-06: Recommendation, one real link after the code;  
the requirements now give its wording (Decisions, The remaining link).  

> Today the link appears twice: as the button, and as "Or copy this link: …" in small grey text, a bare URL that mail apps make clickable on their own.  
> With the button gone, the link is the only fallback for someone reading the email on another device.  

  - **Recommendation**: **keep one real link, after the code, as "Or log in with this link: <url>" (create-account email: "Or create your account with this link: <url>"), in normal-size text, with the URL as a clickable link; drop "copy".**  

    [X] ➡️ **Accepted**

    - It stays usable from a desktop mail client, and the plain-text part carries the same line.  
    - The Privacy/Terms links in the footer, today shown only when there is a button, stay shown.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**



**AM4. Where exactly do the six boxes go, and what happens to the rest of the form?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-06 11:28 AM  
**Notes**: Recommendation accepted in file 2026-12-06: Recommendation, the boxes under the Email address line, the hint hidden, "Send again";  
the requirements now say so (Decisions, Placement).  

> "Under the line that is at the bottom of the Email address field" is where the "New to CrowdPoll.vote?" hint and (on `voting2`) the not-launched field error sit today.  
> The requirements do not say whether the hint stays, whether the address can still be edited, or what the "Send Log in email" button becomes once the boxes show.  

  - **Recommendation**: **the boxes and their help text go directly under the Email address line, above the hint; the hint is hidden while the boxes show; the address stays editable, and editing it hides the boxes; the button becomes "Send again" (still under the email rate limit).**  

    [X] ➡️ **Accepted**

    - The person's eye stays at the field they just filled; a changed address needs a new email, so its old code must not be entered against it.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


### Unspecified Aspects

**UA1. How is the code submitted?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-06 11:28 AM  
**Notes**: Recommendation accepted in file 2026-12-06: Recommendation, checked on the sixth digit with no extra button;  
the requirements now say so (Decisions, Submitting).  

> The requirements name no button for the code.  

  - **Recommendation**: **the code is checked as soon as the sixth digit is in (typed or pasted), with no extra button; while it is checked the boxes are inactive and an hourglass shows; a wrong code clears the boxes and puts the focus back in the first.**  

    [X] ➡️ **Accepted**

    - It is the common pattern for six-box codes and keeps the card to one action.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**



**UA2. Lifetime, attempts and reuse of a code**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-06 11:28 AM  
**Notes**: Recommendation accepted in file 2026-12-06: Recommendation, 15 minutes, 5 tries, superseded by a new request, sharing the link's fate;  
the requirements now say so (Decisions, Lifetime and tries).  

> A 6-digit code has a million values, so it is safe only with few tries.  
> BetterAuth's own email-OTP plugin defaults to 6 digits, 5-minute expiry and 3 attempts ([better-auth.com — Email OTP](https://better-auth.com/docs/plugins/email-otp)).  
> The requirements say nothing about lifetime, wrong tries, a second request, or what happens to the link when the code is used.  

  - **Recommendation**: **a code lasts as long as its link (15 minutes); 5 wrong tries use it up; a new request supersedes the earlier code and link; using the code uses up the link and the other way round; codes are random (crypto), stored hashed, never logged.**  

    [X] ➡️ **Accepted**

    - One lifetime for the whole email avoids "the link works but the code doesn't"; 5 tries against a million values gives a 1-in-200,000 guess chance per email.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**



**UA3. Which browser may use the code, and what does it carry?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-06 11:28 AM  
**Notes**: Recommendation accepted in file 2026-12-06: Recommendation, accepted only with the request's `signin_binding` cookie;  
the requirements now say so (Decisions, Same browser).  

> The link logs in at once only in the browser holding its `signin_binding` cookie.  
> The requirements do not say whether a code may be entered on any browser, nor whether "Stay logged in" and a shared poll (`PID`, `tab`) apply to a code login.  

  - **Recommendation**: **a code is accepted only with the `signin_binding` cookie of the request that sent it (the same browser), and the login it completes uses the Stay logged in choice and shared poll of that request, landing where the link would.**  

    [X] ➡️ **Accepted**

    - Nobody can guess codes for a login someone else asked for, and the code needs no new cookie; on another device the link still works.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**



**UA4. Messages on the login card**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-06 11:28 AM  
**Notes**: Recommendation accepted in file 2026-12-06: Developer Resolution B, the recommendation with "That code is not correct." in place of "That code is not right.";  
the requirements now give the messages (Decisions, Card messages).  

> The status after sending today says "Check your inbox — click the link we sent you to log in.", which no longer fits.  
> There is no wording for a wrong, expired or used-up code.  

  - **Recommendation**: **after sending: "Check your inbox for your 6 digit code."; a wrong code: "That code is not right. Check the email and try again."; expired or used up: "That code has expired. Send a new Log in email."; each shown under the boxes in the card's error style.**  

    [ ] ➡️ **Not Accepted**

    - The tries left are not shown, so a guesser learns nothing.  


  - **Developer Resolution B**:  

    [X] ➡️ **Accepted**

    Accept the recommendation except the wording "That code is not right" will be "That code is not correct."


**UA5. The rest of the email wording**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-06 11:28 AM  
**Notes**: Recommendation accepted in file 2026-12-06: Recommendation, the preheader, the line under the code and the closing reworded;  
the requirements now give them (Decisions, Email wording).  

> The lead paragraph ("Use the button below to log in…"), the closing ("nobody can log in without this link"), the preheader and the plain-text part all speak of a button or a link only.  

  - **Recommendation**: **login email: preheader "Your CrowdPoll.vote log in code is inside; it works once, for 15 minutes."; under the code: "Enter this code on the log in page. It works once, for 15 minutes."; closing: "If you didn't ask to log in, you can ignore this email; nobody can log in without this code or link." The create-account email follows the same pattern; the plain-text part puts the code on the line after the heading.**  

    [X] ➡️ **Accepted**

    - The preheader deliberately leaves the code out (see NC2).  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**



**UA6. Other "login link" wording across the site**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-06 11:28 AM  
**Notes**: Recommendation accepted in file 2026-12-06: Recommendation, only wording about what the email holds changes;  
the requirements now list it (Decisions, Other "login link" wording).  

> "login link" also appears in the email-only subtitle ("We email you a one-time login link."), the invalid-link notice, the Confirm sign-in card, the Create Account page subtitle, the Privacy Policy cookie rows, `app.js`'s cookie banner text and the README.  

  - **Recommendation**: **change only what speaks of what the email holds: the email-only subtitle becomes "We will send you a Log in email.", the Create Account subtitle "…and email your first Log in code.", the Privacy row and banner "while a log in email's code or link is waiting"; notices about an opened link (invalid link, Confirm sign-in) stay, since they are about the link; README follows.**  

    [X] ➡️ **Accepted**

    - The site stays consistent without rewording messages that are still true.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**



**UA7. The Create Account page**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-06 11:28 AM  
**Notes**: Recommendation accepted in file 2026-12-06: Recommendation, the Create Account page shows the same boxes;  
the requirements now say so (Decisions, Create Account page).  

> `/create-account` (without a token) sends the same login email after its Terms box, so that email will carry a code too, but the page has no boxes to enter it.  

  - **Recommendation**: **the Create Account page shows the same six boxes and help text after its "Create Account" button succeeds, built from one shared component used by both cards.**  

    [X] ➡️ **Accepted**

    - Every email that offers a code can be finished where it was asked for.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**



**UA8. How the six boxes behave**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-06 11:28 AM  
**Notes**: Recommendation accepted in file 2026-12-06: Recommendation, one real input drawn as six boxes;  
the requirements now describe it (Decisions, Code field).  

> Six separate boxes need rules for paste, non-digits, Backspace, screen readers and phone keyboards.  
> Current guidance for code fields is `inputmode="numeric"` and `autocomplete="one-time-code"` ([web.dev — SMS OTP form](https://web.dev/articles/sms-otp-form)); Safari's Mail-code autofill uses the same attribute ([Apple Developer Forums](https://developer.apple.com/forums/thread/810439)).  

  - **Recommendation**: **one real input (`inputmode="numeric"`, `autocomplete="one-time-code"`, `maxlength=6`, labelled by the help text) drawn as six boxes; digits only; a paste of the code (spaces or dashes ignored) fills all six; Backspace removes the last digit; the focus moves into it when it appears.**  

    [X] ➡️ **Accepted**

    - It looks like six boxes but behaves as one field, so paste, autofill and screen readers work without per-box focus juggling.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**



**UA9. The server side of a code**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-06 11:28 AM  
**Notes**: Recommendation accepted in file 2026-12-06: Recommendation, `POST /api/auth/verify-code` reusing `mintLoginToken` + `completeSignIn`;  
the requirements now describe it (Decisions, Server).  

> The requirements describe the UI only.  
> The code needs an endpoint, a store, a limit on checks, and the project's rules for new routes (terms gate, OpenAPI, allowlist, masked logs).  

  - **Recommendation**: **a new `POST /api/auth/verify-code`, native modes only, on the terms gate's pre-acceptance list and in `postman/openapi.json`; the code is a new `verification` row keyed by the hashed binding, written in the same request as the link; a right code calls `mintLoginToken` + `completeSignIn` (or the create-account path) so the session is made exactly as by the link; checks `isAllowed`; a per-client limit on checks (e.g. 10 per window) besides the per-code tries; logs mask the address and never hold the code. BetterAuth's email-OTP plugin is not used, since it would issue a second, unrelated secret beside the link.**  

    [X] ➡️ **Accepted**

    - One code and one link per email, sharing a lifetime and a fate, with session creation left on its one existing path.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


### Needs Clarifications

**NC1. Agreeing to the Terms when a code creates an account**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-06 11:28 AM  
**Notes**: Recommendation accepted in file 2026-12-06: Developer Resolution C, Recommendation A with "correct code" in place of "right code";  
the requirements now say so (Decisions, New accounts).  

> An unknown address gets the create-account email, whose link opens a card with a Terms box that must be ticked before the account exists (`createAccountFromLink` refuses without `acceptedTerms` and `termsVersion`).  
> The login card has no Terms box, only "By logging in you agree to the Terms of Service and Privacy Policy".  
> The login card must not reveal whether an address has an account before the code is entered.  

  - **Recommendation A** _(recommended)_: **after a right code for an address with no account, the login card turns into the Create Account step (the address masked, the Terms box, a "Create Account" button) in the same tab; ticking and pressing it creates the account and logs in.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the same explicit agreement as today's link; nothing about the account is shown until the code proves the inbox.  
    - <u>Cons</u>: one more step for newcomers.  


  - **Recommendation B**: **the card's "By logging in you agree…" line counts as agreement, and a right code creates the account at once.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: one step, as for provider logins' first visit.  
    - <u>Cons</u>: a change to how agreement is recorded (`recordAgreement`), needing a legal check; differs from the create-account link.  


  - **Developer Resolution C**:  

    [X] ➡️ **Accepted**

    Recommendation A, except the wording "right code" will be "correct code".


**NC2. Should the code appear in the subject or preview?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-06 11:28 AM  
**Notes**: Recommendation accepted in file 2026-12-06: Recommendation A, the code only in the body;  
the requirements now say so (Decisions, Not in the subject).  

> Many services put the code in the subject ("123456 is your code") so it can be read from the notification without opening the email.  
> That also shows it on a locked phone's screen and in the inbox list.  

  - **Recommendation A** _(recommended)_: **no: the code appears only in the body.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: the code is not visible on a lock screen or to someone glancing at the inbox.  
    - <u>Cons</u>: one more tap to open the email.  


  - **Recommendation B**: **yes: the subject starts with the code, e.g. "123456 — your CrowdPoll.vote log in code".**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the quickest path on a phone.  
    - <u>Cons</u>: the code is exposed wherever notifications show; still bound to the asking browser (UA3), so the risk is limited.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**


## 11. Requirements Report Complete Report  
  
- **Requirements Report Document:** requirements/20261206-110940-login-verification-code/requirements-report.md  
- **Requirements Document:** requirements/20261206-110940-login-verification-code/requirements.md  
- **Software Architecture Diagrams:** 4  
- **Inconsistencies:** 1  
- **Ambiguities:** 4  
- **Unspecified Aspects:** 9  
- **Needs Clarifications:** 2  
- **Research Results:** 0  
- **Breaking Changes:** 4  
- **Technical Debt items:** 4  
  
The requirements are ready for /speckit-specify.  
To generate specs from the requirements document, use the `/speckit-specify` skill followed by the path (relative to the project root) to the requirements file.  
At the prompt, Type:  
🟩 👉 /speckit-specify requirements/20261206-110940-login-verification-code/requirements.md  

