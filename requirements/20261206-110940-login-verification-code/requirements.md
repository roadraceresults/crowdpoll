Start a new spec for these requirements called `20261206-110940-LOGIN-VERIFICATION-CODE`  
!! THIS FILE IS GENERATED USING THE SKILL `/speckit-requirements`. DO NOT EDIT OR DELETE THIS FILE !!  

# Initial High-Level Requirements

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


## Decisions From The Requirements Report (2026-12-06 11:28 AM)

- **Baseline (IN1)**: this feature builds on `origin/voting2` (commit `a970217`), whose login card and email header are the ones in the mockups;  
  `origin/voting2` is brought into `login-code` (a fast-forward) before `/speckit-specify`.  
- **No "Copy Code" button (AM1)**: email clients do not run the script a copy button needs, and a button could only open a browser window.  
  The code is shown large, digit-spaced and selectable on a line of its own, under the heading, with "Copy this code into the CrowdPoll.vote log in page." under it.  
- **Headings and subjects (AM2)**: the email headings become "Log in to CrowdPoll.vote" and "Create your CrowdPoll.vote account";  
  the subjects become "Your CrowdPoll.vote log in code" and "Finish creating your CrowdPoll.vote account";  
  other "CrowdPoll" mentions in the email bodies stay as they are.  
- **The remaining link (AM3)**: one real, clickable link after the code, in normal-size text: "Or log in with this link: <url>" (create-account email: "Or create your account with this link: <url>");  
  the plain-text part carries the same line, and the footer's Privacy Policy and Terms of Service links stay shown.  
- **Placement (AM4)**: the six boxes and their help text go directly under the Email address line, above the "New to CrowdPoll.vote?" hint, which is hidden while the boxes show;  
  the address stays editable, and editing it hides the boxes;  
  the "Send Log in email" button becomes "Send again" (still under the email rate limit).  
- **Submitting (UA1)**: the code is checked as soon as the sixth digit is in (typed or pasted), with no extra button;  
  while it is checked the boxes are inactive and an hourglass shows;  
  a wrong code clears the boxes and puts the focus back in the first.  
- **Lifetime and tries (UA2)**: a code lasts as long as its link (15 minutes);  
  5 wrong tries use it up;  
  a new request supersedes the earlier code and link;  
  using the code uses up the link and the other way round;  
  codes are random (crypto), stored hashed, never logged.  
- **Same browser (UA3)**: a code is accepted only with the `signin_binding` cookie of the request that sent it;  
  the login it completes uses that request's Stay logged in choice and shared poll (`PID`, `tab`), landing where the link would.  
- **Card messages (UA4)**: after sending: "Check your inbox for your 6 digit code.";  
  a wrong code: "That code is not correct. Check the email and try again.";  
  expired or used up: "That code has expired. Send a new Log in email.";  
  each shown under the boxes in the card's error style, and the tries left are never shown.  
- **Email wording (UA5)**: login email preheader "Your CrowdPoll.vote log in code is inside; it works once, for 15 minutes.";  
  under the code: "Enter this code on the log in page. It works once, for 15 minutes.";  
  closing: "If you didn't ask to log in, you can ignore this email; nobody can log in without this code or link.";  
  the create-account email follows the same pattern;  
  the plain-text part puts the code on the line after the heading;  
  the code never appears in the preheader.  
- **Other "login link" wording (UA6)**: the email-only subtitle becomes "We will send you a Log in email.";  
  the Create Account page subtitle ends "…and email your first Log in code.";  
  the Privacy Policy cookie row and the cookie banner say "while a log in email's code or link is waiting";  
  the invalid-link notice and the Confirm sign-in card stay, since they are about an opened link;  
  the README follows.  
- **Create Account page (UA7)**: `/create-account` shows the same six boxes and help text after its "Create Account" button succeeds, built from one shared component used by both cards.  
- **Code field (UA8)**: one real input (`inputmode="numeric"`, `autocomplete="one-time-code"`, `maxlength=6`, labelled by the help text) drawn as six boxes;  
  digits only;  
  a pasted code (spaces or dashes ignored) fills all six;  
  Backspace removes the last digit;  
  the focus moves into it when it appears.  
- **Server (UA9)**: a new `POST /api/auth/verify-code`, native modes only, on the terms gate's pre-acceptance list and in `postman/openapi.json`;  
  the code is a new `verification` row keyed by the hashed binding, written in the same request as the link;  
  a correct code calls `mintLoginToken` + `completeSignIn` (or the create-account path), so the session is made exactly as by the link;  
  it checks `isAllowed`;  
  a per-client limit on checks (e.g. 10 per window) besides the per-code tries;  
  logs mask the address and never hold the code;  
  BetterAuth's email-OTP plugin is not used.  
- **New accounts (NC1)**: after a correct code for an address with no account, the login card turns into the Create Account step (the address masked, the Terms box, a "Create Account" button) in the same tab;  
  ticking the box and pressing the button creates the account and logs in.  
- **Not in the subject (NC2)**: the code appears only in the email body, never in the subject or preview.  
