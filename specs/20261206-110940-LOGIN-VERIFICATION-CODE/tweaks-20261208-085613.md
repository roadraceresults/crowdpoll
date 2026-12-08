# Overview: `specs/20261206-110940-LOGIN-VERIFICATION-CODE`

## Document History

| Record | Value |
|---|---|
| Feature directory | `specs/20261206-110940-LOGIN-VERIFICATION-CODE` |
| Tweak file created | 2026-12-06 22:41 |
| Last updated | 2026-12-07 09:46 |

Legend: `[ ]` open · `[X]` Resolved · `[-]` Resolved (manually)  
(or accepted as-is) by the developer.
Tick `Ready for Implementation` when a tweak is written and may be implemented; leave it empty (the default) while you are still writing it.
Tick `Run Tests` to have this tweak's automated tests written and run; leave it empty (the default) to postpone the run.

"Next" always returns the first `[ ]` item below whose `Ready for Implementation` box is ticked.
"New" adds an empty tweak, numbered after the highest TWEAK in this file, at the end; "New 3" adds three (at most 5).

The developer is expected to create the individual tweak requirements in this file, and then run the `/speckit-tweak` command to have the AI implement them, one at a time.  
Each tweak requirement initially carries an empty checkbox; tick it when the item is resolved or consciously accepted.  


# Tweaks

## TWEAK01 Rounded OR Divider Lines  
[X] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
For Login page,  
card-shell-m3.css: line 274-279
How do I round the corners of this dividing line:  

```css
.card-shell-body .oauth-divider::before,
.card-shell-body .oauth-divider::after{
  content:"";
  flex:1 1 auto;
  border-top:12px solid var(--md-sys-color-outline-variant);
  border-radius: 15%;
  
}
```

### RECOMMENDATION

A line drawn as a `border-top` cannot be rounded: the element has no height, so the 12px border is its whole box.  
`border-radius` then curves only the top edge, and the ends taper to a point, because the left and right borders are zero.  
Draw each line as a filled bar instead, and round it with the full-corner token:

- `src/public/card-shell-m3.css` §10, the `.oauth-divider::before, ::after` rule: replace `border-top:12px solid var(--md-sys-color-outline-variant); border-radius: 15%;` with `height:12px; background:var(--md-sys-color-outline-variant); border-radius:var(--md-sys-shape-corner-full);`.  
  The bar keeps its 12px thickness and colour, and its ends become half-circles.  
  For softer corners instead of round ends, use `var(--md-sys-shape-corner-small)` (8px) or a smaller literal.
- Tests: `tests/client-login-card.test.ts`, the Log in card's sheet: assert the rule draws the lines with `background` and `border-radius:var(--md-sys-shape-corner-full)`, and has no `border-top` (written, not run: Run Tests not ticked).
- Artifacts: none; the divider is not in this feature's contracts.

2026-12-06 23:30  

### ACCEPTED RECOMMENDATION

- `src/public/card-shell-m3.css` §10: the lines beside OR are now filled bars, `height:12px; background:var(--md-sys-color-outline-variant); border-radius:var(--md-sys-shape-corner-full);`, in place of the 12px `border-top` and `border-radius: 15%`.  
  Their ends are half-circles.
- `tests/client-login-card.test.ts`: added "draws the lines beside OR as filled bars with round ends (TWEAK01)".  
  Tests postponed (Run Tests not ticked); the new test was written, not run, so the tweak is unverified by a run.
- Artifacts: none needed.
- Not changed, for the developer: the uncommitted edit near line 393 of `card-shell-m3.css` leaves a stray `.card-shell-bo` before the TWEAK224 comment.  
  It joins the next selector, so the TWEAK224 rule `.card-shell-body > label.checkbox:has(+ .login-terms-line){ margin-top:-6px; }` no longer matches.

2026-12-06 23:31  



## TWEAK02 Short Alphanumeric Code  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Rather than 6 numeric digits,  
I want to use 3 characters of [a-z|0-9]  
which gives 36^3 = 46,656 possible combinations.  

For security, 46,656 combinations may be sufficient for short-lived verification codes, especially if rate-limiting is applied to prevent brute-force attempts.

### RECOMMENDATION

This changes a security requirement: SC-003 says a guessed code succeeds no more than once in 200,000 attempts, from 5 tries against a million codes.  
The attack it guards against: someone types the victim's address into their own browser, the code goes to the victim, and they guess it in their own browser, getting 5 tries per email.  
With the default limit of 2 emails per address per 15 minutes, that is up to 960 guesses a day:

| Code | Combinations | One email's 5 tries | A day of tries (960) | A month |
|---|---|---|---|---|
| 6 digits (today) | 1,000,000 | 1 in 200,000 | about 0.1 % | about 2.8 % |
| 3 of a–z, 0–9 (as asked) | 46,656 | 1 in 9,331 | about 2 % | about 46 % |
| 4 of 31 unambiguous a–z, 0–9 | 923,521 | 1 in 184,704 | about 0.1 % | about 3 % |

The work is the same whichever length is chosen:

- `src/auth/loginCodes.ts`: `generateLoginCode` draws from the alphabet with `randomInt`, and the code is lower-cased before the HMAC.
- `src/routes/api.ts` (verify-code): upper case is accepted, spaces and dashes are still ignored, and anything else is a wrong code.
- `src/public/codeEntry.js`: `LENGTH` boxes; letters and digits are kept, shown in upper case; `inputmode` becomes `text`, with `autocapitalize="characters"`, `autocorrect="off"` and `spellcheck=false`.  
  The help text, and the code-sent line in `loginCard.js` and `createAccountCard.js`, stop saying "6 digit": "Paste or type the verification code from the email here.", "Check your inbox for your code.".
- `src/public/code-entry-m3.css`: the input's width follows the box count.
- `src/email/templates.ts`: the code is shown in upper case.
- Tests to update (written, not run, since Run Tests is not ticked): `login-codes`, `login-code`, `client-code-entry`, `client-login-code`, `client-create-account-code`, `email-layout` (and its fixture), `mailer`.  
  Each gets an alphabet case: upper-case input matches, and an ambiguous character (`0`, `o`, `1`, `l`, `i`) is refused.
- Artifacts: `spec.md` (FR-019, FR-021, FR-022, SC-003, the acceptance scenarios and the Key Entity), `contracts/ui.md`, `contracts/api.md`, `contracts/email.md`, `data-model.md`, `quickstart.md`, `README.md` and `postman/openapi.json`.  
  This changes what the requirement means, so the requirements document may need the same change.

- **Option A**: 3 characters of a–z, 0–9, as written.  
  - Pros: the shortest code to type.  
  - Cons: about 21 times easier to guess than today; a persistent attacker has close to even odds of taking over an account within a month.  
    SC-003 would have to be lowered to "1 in 9,000", or the per-address email limit and the 5 tries cut a lot.  
    Some letter triples spell words.
- **Option B** _(recommended)_: 4 characters from a–z and 2–9 without `0`, `o`, `1`, `l` and `i` (31 characters).  
  - Pros: two fewer characters to type than today, and as hard to guess (SC-003 stays about the same, at 1 in 184,000).  
    No character can be misread.  
  - Cons: phones show the letter keyboard instead of the number pad.
- **Option C**: keep 6 digits.  
  - Pros: no change; the number pad on phones; one-time-code autofill is most reliable with digits.  
  - Cons: two more characters to type.

Option B is recommended: it gives the shorter code the tweak asks for without weakening the guarantee in SC-003.

2026-12-06 23:56  

### ACCEPTED RECOMMENDATION

Option B, accepted by "Accept B": a code is four characters of a–z and 2–9 without `0`, `o`, `1`, `l` and `i` (31 characters, 923,521 codes), shown in upper case and read in either case.

- `src/auth/loginCodes.ts`: new `CODE_ALPHABET` and `CODE_LENGTH`;  
  `generateLoginCode` draws four characters with `randomInt`;  
  new `normalizeLoginCode` (drops spaces and dashes, lower-cases);  
  `codeMatches` accepts only four alphabet characters.
- `src/routes/api.ts`: verify-code reads the code through `normalizeLoginCode`.
- `src/public/codeEntry.js`: four boxes; the value is upper-cased and keeps only the code's characters;  
  `inputmode="text"`, `autocapitalize="characters"`, `autocorrect="off"`;  
  no `maxlength` (a pasted `K7-M9` is five characters) or `pattern`;  
  help text "Paste or type the verification code from the email here.".
- `src/public/code-entry-m3.css`: the input's width covers four boxes, on phones too.
- `src/public/loginCard.js`, `src/public/createAccountCard.js`: "Check your inbox for your code.".
- `src/email/templates.ts`: the code is shown in upper case in the HTML and the text.
- Tests updated: `tests/login-codes.test.ts` (alphabet and spread, `normalizeLoginCode`, upper case and `o` refused by `codeMatches`), `tests/login-code.test.ts` (space, dash and lower case accepted; a symbol, `O2B3` and five characters are wrong codes), `tests/client-code-entry.test.ts` (attributes, filtering, four boxes), `tests/client-login-code.test.ts`, `tests/client-create-account-code.test.ts`, `tests/email-layout.test.ts` (upper case only), `tests/mailer.test.ts`, and the `tests/helpers/code-pages.ts` code reader.  
  Tests postponed (Run Tests not ticked); they were written, not run, so the tweak is unverified by a run.  
  `npx tsc --noEmit` passes.
- Artifacts: `spec.md` (FR-001, FR-002, FR-019–FR-022, SC-003 now 1 in 184,000, User Story 1 scenarios 1–2, User Story 5, the Create Account page, the edge cases, the Key Entity);  
  `plan.md`;  
  `research.md` (R5's decision);  
  `contracts/api.md` (A3's `code`), `contracts/email.md`, `contracts/ui.md` (C1–C4, C8, C15, C19);  
  `quickstart.md` (Q1, Q3, Q13);  
  `tasks.md` (T035 added);  
  `README.md`, `ARCHITECTURE.md` (Verification codes, the sequence diagram) and `postman/openapi.json`.
- This changes what a requirement means: `requirements/20261206-110940-login-verification-code/requirements.md` asks for a 6-digit code and was not edited.

2026-12-07 00:03  

## TWEAK03 Email Still Shows Six Digits  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The link logged me in,  
but the email had 6 digits.  

![alt text](image-3.png)

### RECOMMENDATION

No code change: the server that sent this email was still running the code from before TWEAK02.  
The "Debug server" launch configuration runs `npx tsx src/server.ts` without `watch`, so it loads the source once, when it starts.  
TWEAK02's edits were saved between 23:59 and 00:02, and the email arrived at 00:03 from a server started before them.  
The source has no other place that makes six digits: `generateLoginCode` is the only generator, and there is no `dist/` build.

- Restart the Debug server (or run `npm run dev`, which is `tsx watch`) and send a new Log in email: it shows four upper-case characters, such as `K7M9`.
- Tests: none to add.  
  `tests/login-code.test.ts` and `tests/helpers/code-pages.ts` read the code from each sent email with `/\n\n([A-HJKMNP-Z2-9]{4})\n\n/`, so a six-digit email fails every code test that sends one.
- Artifacts: none.

2026-12-07 00:06  

### ACCEPTED RECOMMENDATION

Resolved with no code change: the six digits came from a Debug server started before TWEAK02 and never restarted (`tsx` without `watch`).  
Restart it to get four-character codes.  
No tests added (the existing email-path tests already require four characters; not run, since Run Tests is not ticked);  
no artifacts touched.

2026-12-07 00:07  

## TWEAK04 Code Help Text Wording  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


In codeEntry.js, the help text was changed to "Type or Paste the verification code from the email here."

### RECOMMENDATION

The code already reads the new wording (`HELP` in `src/public/codeEntry.js`, changed by the developer); bring the tests and artifacts into line:

- `tests/client-code-entry.test.ts`: the C1 and C2 tests expect "Type or Paste the verification code from the email here." (written, not run: Run Tests not ticked).
- `spec.md`: User Story 1 and FR-019 quote the new help text.
- `contracts/ui.md`: C1 quotes it.
- `tasks.md`: add T036.

2026-12-07 00:13  

### ACCEPTED RECOMMENDATION

- Code: unchanged by this skill; `src/public/codeEntry.js` already holds the developer's wording.
- `tests/client-code-entry.test.ts`: the C1 and C2 tests now expect "Type or Paste the verification code from the email here.".  
  Tests postponed (Run Tests not ticked); not run, so the tweak is unverified by a run.
- Artifacts: `spec.md` (User Story 1, FR-019), `contracts/ui.md` (C1), `tasks.md` (T036 added).

2026-12-07 00:16  

## TWEAK05 Log In Card Send Button Layout  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Log in dialog
All devices
All user types

Refer to the image below  

1. Eliminate the margin/padding marked with the Blue rectangle.  

2. Move the "Send Log in email" button to a position below the input field.  

3. Make the button full width with round ends, just like the Provider buttons.  

4. Change the help text from:  
"New to CrowdPoll.vote?
To create an account, use one of the provider buttons above to create,
OR enter your email address and we will send you an email to create your account."

![alt text](image-8.png)
  
Then, afer the email is sent:  

Make adjustments to the layout and styling as indicated in the image below.  
![alt text](image-9.png)  

1. rounded button for "Send again"  

2. "Check your inbox for your code" rendered below email address input field.
   
3. Help Text: "Type or Paste the verification code from the email here."  
wrapped within horizontal extend of the 4 boxes.  

### RECOMMENDATION
2026-12-07 09:35  
Log in card (`loginCard.js`, `card-shell-m3.css`, `code-entry-m3.css`), both native modes, all devices:

1. **Blue gap**: the stray `.card-shell-bo` before the TWEAK224 comment (`card-shell-m3.css`) turns TWEAK224's
   `margin-top:-6px` into a selector that matches nothing; remove it, and pull the Stay logged in row up by the body's
   14px top margin when it is the body's first child, so it sits directly under "We do not store passwords.".
2. **Button under the field**: the action is placed in a new `.login-send` slot directly after the Email address input
   (after the TWEAK221 field error when it shows), above the new-account hint, instead of the action row at the card's foot.
3. **Full width, round ends**: in that slot the button is full width, 33px high (42px on a phone) with
   `--md-sys-shape-corner-full`, as the provider buttons.
4. **Hint** (both mode): "New to CrowdPoll.vote?" / "To create an account, use one of the provider buttons above to create," /
   "OR enter your email address and we will send you an email to create your account." (as written in the tweak);
   the email-only hint is unchanged.

After a send, the same slot becomes a grid: "Check your inbox for your code." on the first row, right-aligned, under the
field; then the four boxes on the left and **Send again** on the right, a round-ended button of its own width, centred
on the boxes; the help text wraps within the width of the four boxes (in the shared `code-entry-m3.css`, so on the
Create Account page too). Tests updated (`client-login-card`, `client-login-code`, `helpers/code-pages.ts`), not run.

### ACCEPTED RECOMMENDATION
2026-12-07 09:37  
Implemented as recommended (a single recommendation, applied on "x"):
- `src/public/loginCard.js`: a `.login-send` slot after the Email address input holds the action (`addAction(…, {into})`);
  `showEntry` puts the code entry first in it and adds `has-code`, `removeEntry` takes it away; the both-mode hint reads
  as the tweak wrote it.
- `src/public/card-shell-m3.css`: the stray `.card-shell-bo` removed (TWEAK224's rule applies again); the Stay logged
  in row that opens the body moved up 14px; the slot's button full width, 33px (42px on a phone),
  `--md-sys-shape-corner-full`; after a send a grid of status / boxes + **Send again**, the button at its own width,
  centred on the boxes.
- `src/public/code-entry-m3.css`: the help text no wider than the four boxes (both sizes).
- Tests: `tests/client-login-card.test.ts` (hint text, slot between field and hint, no action row, a stylesheet test),
  `tests/client-login-code.test.ts` (entry and status in the slot, `has-code` on and off), `tests/helpers/code-pages.ts`
  (the action found in the slot or the action row). `npx tsc --noEmit` passes.
- Artifacts: `spec.md` (User Story 1, FR-018, FR-020), `contracts/ui.md` (C7, C8, C19), `quickstart.md` (Q1),
  `tasks.md` (T037).

  Tests postponed (Run Tests not ticked); not run, so the tweak is unverified by a run. Restart the Debug server to see it.




## TWEAK06 Provider Hint Wording  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
 ALl user types  
 all devices  

 Change the help text from :  
 "To create an account, use one of the provider buttons above to create."  
 to:  
 "To Create an Account, use one of the provider buttons above."  

### RECOMMENDATION
2026-12-07 09:46  
In `loginCard.js`, the both-mode "New to CrowdPoll.vote?" hint's second line becomes "To Create an Account, use one of
the provider buttons above." (the "OR enter …" line below it unchanged; the email-only hint unchanged). Update
`NEW_HINT_BOTH` in `tests/client-login-card.test.ts` (not run) and C7 of `contracts/ui.md`.

### ACCEPTED RECOMMENDATION
2026-12-07 09:46  
Implemented as recommended (a single recommendation, applied on "x"): `src/public/loginCard.js`,
`tests/client-login-card.test.ts` (`NEW_HINT_BOTH`), `contracts/ui.md` (C7), `tasks.md` (T038).

  Tests postponed (Run Tests not ticked); not run, so the tweak is unverified by a run.

## TWEAK07 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  
 

