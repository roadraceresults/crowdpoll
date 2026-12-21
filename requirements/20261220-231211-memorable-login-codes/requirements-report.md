# High Level Requirements

Requirements: `requirements/20261220-231211-memorable-login-codes/requirements.md`  
External Files: `four_letter_common_english_words.txt`, `three_letter_common_english_words.txt`, `three_letter_well_known_acronyms.txt` (all in `requirements/20261220-231211-memorable-login-codes/`)  
Generated: 2026-12-20 11:13 PM  

# Initial High-Level Requirements

It is a goal to have users not click the link in a login email,  
because on the phone that usually launches into the mail client's browser rather than the browser the user typically uses.  

In a previous spec we added the Login Code feature so that users could enter the code from the email rather than clicking the link.  

This new requirement is to make the code easy to instantly remember and type into the login page that is open in their browser.  

The base of the code will be selected from one of three list:   
1.  
`requirements\new-20261220-220543\four_letter_common_english_words.txt`  

2.  
`requirements\new-20261220-220543\three_letter_common_english_words.txt`  

3. 
`requirements\new-20261220-220543\three_letter_well_known_acronyms.txt`  

The login code is 4 letters, so when a word is selected from one of the three letter word list,  
a number 0-9 will randomly be added as a prefix or suffix to the three letter word.    

The Login form will only allow  
ENV_LOGIN_TRY_LIMIT  
attempts for entering the login code. 
The default value for ENV_LOGIN_TRY_LIMIT will be 4.  
Since the Login code and link is only good for 15 minutes,  
this eliminates the possibility of brute force attacks within the 15-minute window.  

Research item: is there even more we can do to encourage the user to enter the Login code rather than clicking th eLogin link in the email?

## Additional Requirements and Research Requests

**Instructions To The Developer**  
Enter any additional requirements or research requests under the ## Additional Requirements and Research Requests heading above.  
When you Type or Say: "Next" in the CC CLI terminal, the additional requirements and research requests will be applied to the report.  
  
You may leave these instructions here. They will be ignored when "Next" is executed.  

✅ Applied 2026-12-20 11:27 PM: 1 research request, whether special characters should be used in the code (RS4); the agreement to the digits 2 to 9 is noted, and AM1 stays open for your decision.  

## 1. Overview and Scope

The login email already carries a four-character code beside its link.  
This feature makes that code easy to remember, by building it from a familiar word or acronym, so that users type it into the page they already have open instead of tapping the link.  

**In scope, as the requirements state it**

- A code is a four-letter word, or a three-letter word or acronym with one digit before or after it.  
- The words come from three supplied lists: 1,976 four-letter words, 575 three-letter words and 814 acronyms.  
- A new setting, `ENV_LOGIN_TRY_LIMIT`, default 4, limits the attempts.  
- Research into other ways to lead users to the code rather than the link.  

**What the codebase has today**

- A code is 4 random characters from 31 (`a–z` and `2–9` without `0`, `o`, `1`, `l` and `i`), made by `generateLoginCode` in `src/auth/loginCodes.ts`.  
- A code works once, for 15 minutes, only in the browser that asked for it, and 5 wrong tries use it up (a constant, not a setting).  
- One client may check 10 codes per email rate-limit window, and in production may ask for 5 emails in it.  
- Both the login email and the create-account email carry a code, and neither has a button.  
- The page's code field (`src/public/codeEntry.js`) removes the characters `0`, `O`, `1`, `L` and `I` as they are typed.  

**Out of scope**

- The social login providers, the login session, and the invitation emails.  

## 2. Components Affected

```mermaid
flowchart LR
    subgraph Browser["User's browser"]
        CARD["Log in card and<br/>Create Account page"]
        ENTRY["codeEntry.js<br/>four boxes"]
        CARD --> ENTRY
    end
    subgraph Server["Web instance"]
        CFG["config.ts<br/>ENV_LOGIN_TRY_LIMIT"]
        WORDS["Word lists<br/>(new)"]
        GEN["generateLoginCode"]
        API["request-login-link<br/>verify-code"]
        TPL["Email templates"]
        WORDS --> GEN
        GEN --> API
        CFG --> API
        API --> TPL
    end
    DB[("PostgreSQL<br/>verification table")]
    MAIL["User's mail app"]

    CARD -- "email address" --> API
    ENTRY -- "typed code" --> API
    API -- "keyed hash of the code, tries" --> DB
    TPL -- "email with the code" --> MAIL
    MAIL -. "the user remembers the word" .-> ENTRY
```

## 3. How a Code Is Made

The diagram shows the requirement as written.  
The weight given to each list (AM2), the digits (AM1) and the blocked words (NC2) are open findings.  

```mermaid
flowchart TD
    START(["Login email requested"]) --> LIST{"Which list?"}
    LIST -- "four-letter words" --> W4["Pick a word<br/>BOOK"]
    LIST -- "three-letter words" --> W3["Pick a word<br/>CAT"]
    LIST -- "acronyms" --> A3["Pick an acronym<br/>NBA"]
    W3 --> DIGIT["Pick a random digit"]
    A3 --> DIGIT
    DIGIT --> SIDE{"Before or after?"}
    SIDE -- "before" --> PRE["7CAT"]
    SIDE -- "after" --> SUF["NBA4"]
    W4 --> STORE["Store only a keyed hash<br/>of the code, tries = 0"]
    PRE --> STORE
    SUF --> STORE
    STORE --> SEND(["Send the email"])
```

## 4. Sequence — Logging In With a Word

```mermaid
sequenceDiagram
    actor U as User
    participant P as Log in page
    participant S as Server
    participant M as Mail app
    U->>P: Enters the email address
    P->>S: POST /api/auth/request-login-link
    S->>S: Make the code BOOK, store its hash
    S->>M: Email with the code
    S-->>P: Sent, with the signin_binding cookie
    P-->>U: Shows four empty boxes
    U->>M: Reads BOOK
    U->>P: Returns to the page and types book
    P->>S: POST /api/auth/verify-code
    alt The code is right
        S-->>P: Logged in, session cookie
    else Wrong, tries are left
        S->>S: Count one more wrong try
        S-->>P: That code is not correct
    else Wrong, limit reached
        S->>S: Use the code up
        S-->>P: A new email is needed
    end
```

## 5. States of a Code

```mermaid
stateDiagram-v2
    [*] --> Waiting: email sent
    Waiting --> Waiting: wrong try, below ENV_LOGIN_TRY_LIMIT
    Waiting --> Used: right code, or link used
    Waiting --> UsedUp: wrong tries reach ENV_LOGIN_TRY_LIMIT
    Waiting --> Expired: 15 minutes pass
    Waiting --> Replaced: a new email is requested
    Used --> [*]
    UsedUp --> [*]
    Expired --> [*]
    Replaced --> [*]
```

## 6. Research Results

### 6.1 Is there more we can do to encourage the code rather than the link?

Three separate changes came out of this question, each with its own decision:  
the link in the email (RS1), the subject line (RS2), and the pages on the site (RS3).  

**RS1. What should the email do with the login link, so that people use the code?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-20 11:27 PM  
**Notes**: Recommendation accepted in file 2026-12-20: Recommendation A, keep the link as a fallback, but small, last, and worded as a fallback;  
the requirements now say so under "Decisions From The Requirements Report".  

> Today the email has no button, but its link is a full blue web address in the same text size as the body, directly after the code paragraph: "Or log in with this link: https://…" (`layout()` in `src/email/templates.ts`).  
> A long blue address is the most tappable thing in the message, so it still competes with the code.  
> Sources: [Corbado, magic link or email code](https://www.corbado.com/blog/magic-link-vs-email-otp), which calls sending both "a reasonable middle ground" when the code is prominent at the top (a vendor's advice);  
> [Google Developer forums, Gmail's in-app browser on Android](https://discuss.google.dev/t/gmail-android-in-app-browser-breaks-email-otp-authentication-flows/328146), where a link tapped in Gmail "opens in Gmail's in-app browser", which confirms the problem this feature is about.  
> No measured comparison of link placements was found.  

  - **Recommendation A** _(recommended)_: **keep the link as a fallback, but small, last, and worded as a fallback.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: the code is the only prominent thing in the email.  
    - <u>Pros</u>: someone who lost the page, or reads the email on another device, can still log in.  
    - In the HTML part, a muted 13px line below the closing paragraph: "Can't enter the code? <u>Log in with a link instead</u>", with the words linked and the web address not shown.  
    - In the plain-text part, the same line followed by the address, last before the footer.  
    - The create-account email follows the same pattern: "Can't enter the code? Create your account with a link instead".  
    - <u>Cons</u>: a few people will still tap it.  


  - **Recommendation B**: **remove the link from both emails.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: nobody can land in the mail app's browser.  
    - <u>Cons</u>: a code works only in the browser that asked for it, so anyone who closed that page, cleared cookies or changed device must start again.  
    - <u>Cons</u>: it is a larger change: the link and its token also carry the code's lifetime, and the confirm page would be unused.  


  - **Recommendation C**: **leave the link as it is.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: no work.  
    - <u>Cons</u>: it does nothing for the goal of this feature.  


  - **Developer Resolution D**:  

    [ ] ➡️ **Not Accepted**

**RS2. Should the code be in the email's subject line?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-20 11:27 PM  
**Notes**: Recommendation accepted in file 2026-12-20: Recommendation B, keep the code out of the subject, as decided before;  
the requirements now say so under "Decisions From The Requirements Report".  

> The strongest way to stop people tapping the link is that they never need to open the email.  
> A subject such as "BOOK is your CrowdPoll.vote log in code" shows the code in the phone's notification, where a word can be read, remembered and typed.  
> Source: [Corbado](https://www.corbado.com/blog/magic-link-vs-email-otp): "Put the code in the subject line or the first line of the email", weighed "against the code being visible on a locked screen".  
> This reverses a decision of `20261206-110940-LOGIN-VERIFICATION-CODE` (its finding NC2: the code is never in the subject or preview).  
> What has changed is the code: a random `K7M9` gained little from a glance, a word gains a lot.  

  - **Recommendation A** _(recommended)_: **put the code first in the subject of both emails.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: it is the only option that lets the user log in without opening the email at all.  
    - <u>Pros</u>: the code works only in the browser that asked for it, so someone who merely sees the notification cannot use it elsewhere.  
    - <u>Cons</u>: someone who can see the locked phone, and who asked for the code themselves on their own device, could log in as its owner.  
    - <u>Cons</u>: the subject changes with each email, so the messages no longer group into one thread.  
    - The subjects: "BOOK is your CrowdPoll.vote log in code" and "BOOK is your code to create your CrowdPoll.vote account".  
    - The preview line stays without the code, and the server log still never holds it (the mailer does not log subjects).  


  - **Recommendation B**: **keep the code out of the subject, as decided before.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: a locked phone never shows a code.  
    - <u>Cons</u>: every user must open the email, where the link is.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

**RS3. What can the log in page, and the page the link opens, do to encourage the code?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-20 11:27 PM  
**Notes**: Recommendation accepted in file 2026-12-20: Recommendation, tell the user what to look for on the log in page, and point back to it from the Confirm sign-in page;  
the requirements now say so under "Decisions From The Requirements Report".  

> The user decides what to do in the mail app from what the log in page last told them, and that is only "Check your inbox for your code."  
> A link opened in another browser already lands on the Confirm sign-in page (`confirm-signin.html`), because the `signin_binding` cookie is missing there; that page never mentions the code.  
> Automatic filling was also looked at: the field already has `autocomplete="one-time-code"`.  
> [Safari has filled codes from Apple's Mail since iOS 17](https://www.cultofmac.com/819421/ios-17-autofill-verification-codes-safari-mail-app/) (coverage written before its release), but whether it recognizes a code made of letters could not be confirmed;  
> [one vendor article](https://mojoauth.com/blog/ios-one-time-code-autofill-message-format.md) says a related iOS 26 feature reads digits only.  
> So autofill should not be counted on, and typing must be easy.  

  - **Recommendation**: **tell the user what to look for on the log in page, and point back to it from the Confirm sign-in page.**  

    [X] ➡️ **Accepted**

    - After sending, the status reads: "We emailed you a 4-character code, like BOOK or 7CAT. Come back to this page and type it here."  
    - The help text under the boxes reads: "Type the code from the email here. Capitals don't matter."  
    - The Confirm sign-in page gains one line above its button: "Still have the log in page open? You can go back to it and type the code from the email instead."  
    - The field keeps `autocomplete="one-time-code"`, so a browser that can fill the code still does.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

### 6.2 Should the code include special characters?

**RS4. Should special characters such as `!` or `$` be used in the login code?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-20 11:29 PM  
**Notes**: Recommendation accepted in file 2026-12-20: Recommendation A, no special characters: letters and the digits 2 to 9 only;  
the requirements now say so under "Decisions From The Requirements Report".  

> The question is whether characters from `!$#&*()-=,./;'` could be used as well as the digits 2 to 9, and still be easy to remember and type.  
> A digit already makes a phone user leave the letters keyboard once, and a symbol on the same page of keys costs no more than that.  
> [A NIST study of typing passwords on phones](https://www.nist.gov/publications/i-cant-type-pw0rd-entry-mobile-devices) is about this cost: a search summary of it says that switching keyboards took significantly more time and introduced errors.  
> Only the summary was read, not the paper.  
> On the usual iPhone and Android layouts, `!`, `$`, `&` and `?` are on the same page as the digits;  
> `#`, `*` and `=` need a second page on an iPhone.  
> This is from general knowledge of those keyboards, since no official page listing the keys was found.  
> The others are poor choices for different reasons: `,` `.` `;` and `'` are small and easily missed, iPhones may turn `'` into a curly quote, and the server ignores `-` in a typed code.  
> The gain is small: the four good symbols raise the number of codes from 22,791 to 33,215.  
> The limit of 10 wrong tries per address per day (NC1) already brings guessing one chosen account down to about 1 in 2,300 a day;  
> the symbols would make it about 1 in 3,300.  

  - **Recommendation A** _(recommended)_: **no special characters: letters and the digits 2 to 9 only.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: `7CAT` is easier to say, remember and type than `&CAT`, which is the purpose of this feature.  
    - <u>Pros</u>: everyone knows the name of a digit, but not of every symbol.  
    - <u>Cons</u>: about a third fewer codes than with four symbols.  


  - **Recommendation B**: **allow `!`, `$`, `&` and `?` in the place of the digit, and no others.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: about 1.5 times as many codes, with no extra keyboard page.  
    - <u>Cons</u>: a code such as `CAT!` or `CAT?` can look like a word with punctuation, so users may leave the symbol out and lose a try.  
    - <u>Cons</u>: the page's code field and the server's check must accept symbols too.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

## 7. Assumptions

- The create-account email uses the same kind of code, since both emails share one generator.  
- Codes are shown in capitals and accepted in either case, as today.  
- The 15-minute life, the one-browser rule and the rule that a new email replaces the old code do not change.  
- The code is still stored only as a keyed hash and never written to a log.  
- The four boxes stay, and the code is still checked as soon as the fourth character is typed.  
- The word lists are English only, like the site.  
- Codes already emailed when the release goes out keep working, provided the check accepts any four letters or digits.  

## 8. Breaking Changes

- **The characters of a code**: `O`, `I` and `L` become valid, so `CODE_ALPHABET`, the server's code pattern and the filter in `codeEntry.js` must all change.  
  With the present filter a user could not type `BOOK` at all.  
- **Fewer tries**: 5 wrong tries become 4.  
- **A page left open across the release** keeps the old filter until it is reloaded, and cannot enter some of the new codes.  
- **An earlier decision is reversed** if RS2 A is accepted: `20261206-110940-LOGIN-VERIFICATION-CODE` keeps the code out of the subject line.  
- **Tests and documents that describe the random code** change: `tests/login-codes.test.ts`, `tests/login-code.test.ts`, the client code-entry tests, `README.md`, `ARCHITECTURE.md` and the settings table in `.claude/rules/environment.md`.  

## 9. Technical Debt

- The rules for a code's characters are written twice, in `src/auth/loginCodes.ts` and in `src/public/codeEntry.js`, and must be kept in step by hand.  
- `VERIFY_CODE_CHECKS_PER_WINDOW` (10) is a constant beside the new `ENV_LOGIN_TRY_LIMIT` setting.  
- Email requests are limited per client only, so nothing limits how many login emails one address can be sent.  

## 10. Findings

### Inconsistencies

**IN1. Is the code four letters, or four characters?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-20 11:27 PM  
**Notes**: Recommendation accepted in file 2026-12-20: Recommendation, say "four characters";  
the requirements now say so under "Decisions From The Requirements Report".  

> The requirements say "The login code is 4 letters", then add a digit to every three-letter word, which makes three letters and a digit.  

  - **Recommendation**: **say "four characters": either a four-letter word, or a three-letter word or acronym with one digit before or after it.**  

    [X] ➡️ **Accepted**

    - The length stays 4, so the four boxes on the page do not change.  
    - This is a wording correction only.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

### Ambiguities

**AM1. May the digit be 0 or 1, which look like O, I and L?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-20 11:29 PM  
**Notes**: Recommendation accepted in file 2026-12-20: Recommendation A, use only the digits 2 to 9, and allow every letter;  
the requirements now say so under "Decisions From The Requirements Report".  

> The requirements allow 0 to 9.  
> The present code leaves out `0`, `O`, `1`, `L` and `I` because they are easily confused, but words need the letters O, L and I: only 837 of the 1,976 four-letter words have none of them.  
> With 0 and 1 allowed, `0CAT` can be read as "OCAT" and `ALL1` as "ALLI", and each misreading costs one of four tries.  

  - **Recommendation A** _(recommended)_: **use only the digits 2 to 9, and allow every letter.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: every character has one reading: a round one is always the letter O, a straight one always I or L.  
    - <u>Cons</u>: there are fewer codes: 23,208 rather than 28,516.  


  - **Recommendation B**: **use 0 to 9 as written.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: about a fifth more codes.  
    - <u>Cons</u>: one code in five made from a three-letter entry holds a digit that can be misread.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

**AM2. How is a list chosen: is each list equally likely, or each code?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-20 11:27 PM  
**Notes**: Recommendation accepted in file 2026-12-20: Recommendation A, make every possible code equally likely;  
the requirements now say so under "Decisions From The Requirements Report".  

> The requirements say the base is "selected from one of three lists" but not with what weight, and it matters for both ease and safety.  
> The four-letter list has 1,976 entries and gives one code each;  
> the three-letter lists have 1,327 different entries between them (62 are in both), and each gives 16 codes with the digits 2 to 9.  

  - **Recommendation A** _(recommended)_: **make every possible code equally likely.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: it is the safest use of the lists: 4 guesses at one code succeed 1 time in 5,802.  
    - <u>Cons</u>: only about 1 code in 12 is a plain four-letter word; the rest are like `7CAT` or `NBA4`.  
    - An entry in both three-letter lists counts once.  


  - **Recommendation B**: **choose each list one time in three, then an entry from it.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: a third of the codes are plain words, the easiest kind.  
    - <u>Cons</u>: an attacker guesses only four-letter words, and 4 guesses succeed 1 time in 1,482, about four times as often.  


  - **Recommendation C**: **use four-letter words only.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: every code is a plain word, the easiest of all.  
    - <u>Cons</u>: there are only 1,976 codes, so 4 guesses succeed 1 time in 494.  


  - **Developer Resolution D**:  

    [ ] ➡️ **Not Accepted**

**AM3. What does `ENV_LOGIN_TRY_LIMIT` count?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-20 11:27 PM  
**Notes**: Recommendation accepted in file 2026-12-20: Recommendation, it is the number of wrong tries that use up one emailed code, counted on the server;  
the requirements now say so under "Decisions From The Requirements Report".  

> "The Login form will only allow `ENV_LOGIN_TRY_LIMIT` attempts" could mean per emailed code, per open page, or per address.  
> The server already counts wrong tries per code (`MAX_CODE_TRIES = 5` in `src/auth/loginCodes.ts`), where reloading the page does not reset them.  

  - **Recommendation**: **it is the number of wrong tries that use up one emailed code, counted on the server.**  

    [X] ➡️ **Accepted**

    - It replaces the constant 5, with a default of 4.  
    - A new email brings a new code with its own tries.  
    - The setting is a whole number from 1 to 10; anything else stops the app at start-up, as other invalid settings do.  
    - The same limit applies to the code in the create-account email.  
    - A limit across several emails is a separate question (NC1).  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

### Unspecified Aspects

**UA1. What does the user see when the last try is wrong?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-20 11:27 PM  
**Notes**: Recommendation accepted in file 2026-12-20: Recommendation, on the last wrong try, say that the code is used up and offer a new email;  
the requirements now say so under "Decisions From The Requirements Report".  

> The requirements do not say.  
> Today the last wrong try shows the ordinary "That code is not correct. Check the email and try again.", although trying again can no longer work;  
> only the next attempt says the code has expired.  

  - **Recommendation**: **on the last wrong try, say that the code is used up and offer a new email.**  

    [X] ➡️ **Accepted**

    - The message: "That code is not correct, and it can no longer be used. Send a new Log in email."  
    - The boxes are cleared and made inactive, and the focus moves to "Send again".  
    - The email's link still works until its 15 minutes are over, as today, because a link cannot be guessed.  
    - Earlier wrong tries keep today's message and do not show how many are left.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**UA2. Where do the word lists live in the application?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-20 11:27 PM  
**Notes**: Recommendation accepted in file 2026-12-20: Recommendation, put them in a server module, `src/auth/loginCodeWords.ts`, and never serve them to the browser;  
the requirements now say so under "Decisions From The Requirements Report".  

> The three lists are in the requirements folder, which is not part of what is deployed, and the build copies only TypeScript output and `src/public`.  
> The folder was also renamed when these requirements were given their name, so the paths written in the requirements no longer exist;  
> the lists are now in `requirements/20261220-231211-memorable-login-codes/`.  

  - **Recommendation**: **put them in a server module, `src/auth/loginCodeWords.ts`, and never serve them to the browser.**  

    [X] ➡️ **Accepted**

    - One module holds the lists in lower case; the copies in the requirements folder stay as the record of the source.  
    - A test checks that every entry is 3 or 4 plain letters, that there are no duplicates, and that no blocked word is present (NC2).  
    - Changing the lists is a code change and a release, not a setting.  
    - The choice uses `crypto.randomInt`, as today.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**UA3. How are the code and its instructions written in the email?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-20 11:27 PM  
**Notes**: Recommendation accepted in file 2026-12-20: Recommendation, show the code as a word, and ask the user to remember and type it;  
the requirements now say so under "Decisions From The Requirements Report".  

> The email shows the code at 32px with 6px between the letters, over "Copy this code into the CrowdPoll.vote log in page."  
> The wide spacing suits random characters but makes a word harder to see as a word, and "Copy" suggests selecting text, which is awkward on a phone.  

  - **Recommendation**: **show the code as a word, and ask the user to remember and type it.**  

    [X] ➡️ **Accepted**

    - Capitals, 32px, with the spacing reduced to about 2px.  
    - The line under it: "Remember this code and type it into the CrowdPoll.vote page you have open."  
    - "It works once, for 15 minutes." stays, and the code can still be selected and copied.  
    - Upper or lower case is accepted, as today.  
    - Both emails change in the same way, in the HTML and plain-text parts.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

### Needs Clarifications

**NC1. Is a limit of 4 tries per code enough against guessing?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-20 11:27 PM  
**Notes**: Recommendation accepted in file 2026-12-20: Recommendation A, also limit wrong tries per email address: 10 in any 24 hours, across all emails and browsers;  
the requirements now say so under "Decisions From The Requirements Report".  

> The requirements say the limit "eliminates the possibility of brute force attacks within the 15-minute window".  
> It limits them, but does not eliminate them, because an attacker can ask for a login email for someone else's address in their own browser, guess, and then ask for another.  
> Word codes make each guess worth about 40 times more: there are about 23,000 codes instead of 923,521.  
> Production allows one client 5 emails and 10 code checks in 15 minutes, which is up to 960 guesses a day.  
> With every code equally likely, that gives about a 4% chance per day of getting into one chosen account (it is 0.1% today), and more from several network addresses.  
> The human check before each email slows this down, and the owner would see many emails, but nothing limits the guesses made against one address.  
> For comparison, [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b/authenticators) asks for codes of at least six digits "or equivalent", and says that "Generating a new authentication secret SHALL NOT reset the failed authentication count".  
> It also does not accept email for this purpose at all, so it is a guide here and not a standard the site meets.  

  - **Recommendation A** _(recommended)_: **also limit wrong tries per email address: 10 in any 24 hours, across all emails and browsers.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: the chance for one chosen account falls to about 0.04% a day (1 in 2,300), however many network addresses are used.  
    - <u>Cons</u>: someone could deliberately use up another person's tries;  
    - so when the limit is reached only codes stop working for that address: the emailed link still logs in, and the page says "Too many wrong codes for this address. Use the link in the email, or try again tomorrow."  
    - The count is kept in the existing `verification` table under a hash of the address, so no migration is expected.  


  - **Recommendation B**: **make the code longer: a word and two digits, such as `BOOK47`.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: 64 times as many codes for each four-letter word, still easy to remember.  
    - <u>Cons</u>: it is no longer four characters, so the boxes, texts and tests change, and there is still no limit per address.  


  - **Recommendation C**: **accept the risk, with only the limit of 4 tries per code.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the least work; an account holds poll votes and drafts, not payments.  
    - <u>Cons</u>: accounts of administrators and poll creators would be guessable with patience.  


  - **Developer Resolution D**:  

    [ ] ➡️ **Not Accepted**

**NC2. Should rude or upsetting words be taken out of the lists?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-20 11:27 PM  
**Notes**: Recommendation accepted in file 2026-12-20: Recommendation A, remove the 57 words listed here;  
the requirements now say so under "Decisions From The Requirements Report".  

> The lists include words that should not arrive in an email from CrowdPoll: `fuck`, `shit`, `rape`, `tits`, `kill`, `dead`, `gay`, `KKK`, `HIV`, `WTF` and others.  
> With RS2 A the word would also show on a locked phone.  

  - **Recommendation A** _(recommended)_: **remove the 57 words listed here.**  

    [X] ➡️ **Accepted**

    - Four letters: `anus arse butt cock crap damn dead dick died dies dike fuck gimp hell hoes jerk kill lewd lube nude orgy pimp piss poof puke rape scum sexy shag shit slag suck tits`.  
    - Three letters: `ass bum die fat gay god hoe poo pox sex sob tit`.  
    - Acronyms: `DDT FAT GYN HIV IUD KGB KKK LSD NRA STD STI THC WTF`.  
    - This leaves 22,791 codes with the digits 2 to 9, so it costs almost nothing in safety.  
    - Company names such as `BMW` and `KFC` stay, since they are only used as letters.  


  - **Recommendation B**: **keep the lists exactly as supplied.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: no judgement about words is needed.  
    - <u>Cons</u>: sooner or later a user receives one of these words from CrowdPoll.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

## 11. Requirements Report Complete Report  
  
- **Requirements Report Document:** requirements/20261220-231211-memorable-login-codes/requirements-report.md  
- **Requirements Document:** requirements/20261220-231211-memorable-login-codes/requirements.md  
- **Software Architecture Diagrams:** 4  
- **Inconsistencies:** 1  
- **Ambiguities:** 3  
- **Unspecified Aspects:** 3  
- **Needs Clarifications:** 2  
- **Research Results:** 4  
- **Breaking Changes:** 5 (the one about the subject line no longer applies, since RS2 B was accepted)  
- **Technical Debt items:** 3  
  
The requirements are ready for /speckit-specify.
To generate specs from the requirements document, use the `/speckit-specify` skill followed by the path (relative to the project root) to the requirements file.
At the prompt, Type:  
🟩 👉 /speckit-specify requirements/20261220-231211-memorable-login-codes/requirements.md  
