# Email Contract: Verification Code

`<code>` is the four characters, in upper case (TWEAK02); `<url>` the link built as today.

## E1. Log in email (`loginLinkMessage(url, code, logoOrigin?)`)

| Part | Text |
|---|---|
| Subject | Your CrowdPoll.vote log in code |
| Preheader | Your CrowdPoll.vote log in code is inside; it works once, for 15 minutes. |
| Heading | Log in to CrowdPoll.vote |
| Code block | `<code>`, then "Copy this code into the CrowdPoll.vote log in page." |
| Paragraph | Enter this code on the log in page. It works once, for 15 minutes. |
| Link line | Or log in with this link: `<url>` (an `<a href>`) |
| Closing | If you didn't ask to log in, you can ignore this email; nobody can log in without this code or link. |

## E2. Create-account email (`createAccountMessage(url, code, logoOrigin?)`)

| Part | Text |
|---|---|
| Subject | Finish creating your CrowdPoll.vote account |
| Preheader | Your CrowdPoll.vote code to create your account is inside; it works once, for 15 minutes. |
| Heading | Create your CrowdPoll.vote account |
| Code block | `<code>`, then "Copy this code into the CrowdPoll.vote log in page." |
| Paragraph | Someone asked to log in to CrowdPoll with this address, but there's no account for it yet. If it was you, enter this code on the log in page to create your account. It works once, for 15 minutes. |
| Link line | Or create your account with this link: `<url>` |
| Closing | If it wasn't you, you can ignore this email; no account is created unless you finish. |

## E3. Layout rules

- No button in either email; the footer's Privacy Policy and Terms of Service links stay (shown when the message has a
  button **or** a link line).
- The code block sits directly under the heading: large (32 px), bold, letter-spaced, selectable as one word.
- The code is in neither the subject nor the preheader.
- Plain-text part: `CrowdPoll`, the heading, the code alone on the next line, the copy line, the paragraph, the link
  line, the closing, the footer.
- Other emails (email change, invitation, notices) are unchanged.
