# Quickstart: Memorable Log In Codes

## 1. Automated checks

```
npx tsc --noEmit
npx vitest run tests/login-code-words.test.ts tests/login-codes.test.ts tests/login-code.test.ts tests/email-layout.test.ts tests/config.test.ts
npx vitest run tests/client-code-entry.test.ts tests/client-login-code.test.ts tests/client-create-account-code.test.ts tests/client-confirm-signin.test.ts
npm test
```

All pass. The first group covers the lists, the 22,791 codes, both limits, parallel tries and both kinds of email.

## 2. Run it

Start the app with the usual development launch and a mailbox you can read. The development templates allow 10 emails in 5
minutes.

## 3. The normal path (Stories 1, 2 and 4)

1. Press **Send one-time Login Code**. The status and help text are C4 and C2 (`contracts/ui.md`).
2. At 360px and 640px wide, in light and dark: the status wraps cleanly, and the boxes and **Send again** are fully visible.
3. The email shows the code as a word, and the small link line last (`contracts/email.md` E2).
4. Type the code in lower case: you are logged in, in the same tab.
5. Request another and open its link in a different browser: the Confirm sign-in page shows the line of C8 and still logs in.

## 4. The limits (Story 3)

1. Enter three wrong codes: the ordinary message each time. Enter a fourth: the "can no longer be used" message, closed boxes,
   focus on **Send again**.
2. Send again and go on until ten wrong tries are made for the address: the "Too many wrong codes for this address" message.
   One client may check only 10 codes per window, so the tenth try is the last this client can make in it.
3. Send again: no boxes, the same message at once, and an email with only the link (E4). The link logs in.
4. Start the app with `ENV_LOGIN_TRY_LIMIT=11`: it stops, naming the setting.

To clear the limit while testing: `delete from verification where identifier like 'code-tries:%'` on the development database.

## 5. On phones (SC-002, SC-003)

With at least five people on their own phones: ask each to log in, time from opening the email to being logged in, and note
whether they typed the code from memory, copied it or tapped the link. At least four type it from memory; the median is 20
seconds or less.

**Result (2026-12-21, reported by the developer)**: all manual steps of this quickstart passed. Every phone user entered the
code from memory. The number of people and their times were not recorded here.
