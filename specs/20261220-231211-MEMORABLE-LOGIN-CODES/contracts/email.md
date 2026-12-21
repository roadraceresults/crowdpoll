# Email Contract: Memorable Log In Codes

`<code>` is in capitals. Subjects, headings, preview texts, closings and footers not named here are unchanged.

## E1. The code block (both emails)

Under the heading: the code, 32px, bold, `letter-spacing:2px` (was 6px), `user-select:all`; then "Enter this code into the
CrowdPoll.vote Log In page you have open."

## E2. Log in email with a code

| Part | Text |
|---|---|
| Heading | This is your one-time Log in Code. |
| Paragraph | It works once, for 15 minutes. |
| Closing | unchanged |
| Last line, muted, 13px | Can't enter the code? `<a href=url>`Log in with a link instead`</a>` |

## E3. Create-account email with a code

| Part | Text |
|---|---|
| Paragraph | unchanged ("Someone asked to log in … It works once, for 15 minutes.") |
| Closing | unchanged |
| Last line, muted, 13px | Can't enter the code? `<a href=url>`Create your account with a link instead`</a>` |

In E2 and E3 no web address is visible in the HTML part. The plain-text part ends its body with the same line, a colon, and
the address on the next line, before the footer.

## E4. Log in email without a code (address at its limit)

| Part | Text |
|---|---|
| Subject | Your CrowdPoll.vote log in link |
| Preview | Your CrowdPoll.vote log in link is inside; it works once, for 15 minutes. |
| Heading | Log in to CrowdPoll.vote |
| Paragraph | Too many wrong codes were entered for this address, so this email has no code. Use this link instead. It works once, for 15 minutes. |
| Link line, normal size | Log in with this link: `<url>` (shown and clickable) |
| Closing | If you did not ask to log in, you can ignore this email; nobody can log in without this link. |

## E5. Create-account email without a code

| Part | Text |
|---|---|
| Subject, heading | unchanged |
| Preview | Your CrowdPoll.vote link to create your account is inside; it works once, for 15 minutes. |
| Paragraph | as E4 |
| Link line, normal size | Create your account with this link: `<url>` |
| Closing | Someone asked to log in to CrowdPoll with this address, but there is no account for it yet. / If it was not you, you can ignore this email; no account is created unless you finish. |

No code block, code line or fallback line in E4 and E5.
