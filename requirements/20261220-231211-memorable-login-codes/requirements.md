Start a new spec for these requirements called `20261220-231211-MEMORABLE-LOGIN-CODES`  
!! THIS FILE IS GENERATED USING THE SKILL `/speckit-requirements`. DO NOT EDIT OR DELETE THIS FILE !!  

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

## Additional Requirements (2026-12-20 11:27 PM)

Before selecting a recommendation for AM1.
I agree, ist 2-9. 
However, are there special characters that can be used that are still quite easy to remember and enter.  
For example,  !$#&*()-=,./;'  

I am open to recommendation on whether special characters should be included in the login code.  
And if so, which one are easy to enter?

## Decisions From The Requirements Report (2026-12-20 11:27 PM)

- **The link in the emails (RS1)**: the link stays only as a fallback, in muted 13px text, the last line of the email's body;  
  login email: "Can't enter the code? Log in with a link instead", with "Log in with a link instead" linked and the web address not shown;  
  create-account email: "Can't enter the code? Create your account with a link instead";  
  the plain-text part has the same line followed by the address, last before the footer.  
- **Not in the subject (RS2)**: the code appears only in the email's body, never in the subject or preview line;  
  the subjects stay as they are.  
- **What the pages say (RS3)**: after sending, the status reads "We emailed you a 4-character code, like BOOK or 7CAT. Come back to this page and type it here.";  
  the help text under the boxes reads "Type the code from the email here. Capitals don't matter.";  
  the Confirm sign-in page gains a line above its button: "Still have the log in page open? You can go back to it and type the code from the email instead.";  
  the code field keeps `autocomplete="one-time-code"`.  
- **Four characters (IN1)**: a code is four characters: either a four-letter word, or a three-letter word or acronym with one digit before or after it.  
- **Choosing a code (AM2)**: every possible code is equally likely, rather than every list;  
  an entry that is in both three-letter lists counts once.  
- **`ENV_LOGIN_TRY_LIMIT` (AM3)**: the number of wrong tries that use up one emailed code, counted on the server, in place of the constant 5;  
  default 4, a whole number from 1 to 10, and anything else stops the app at start-up;  
  a new email brings a new code with its own tries;  
  it applies to the create-account email's code too.  
- **The last wrong try (UA1)**: the message is "That code is not correct, and it can no longer be used. Send a new Log in email.";  
  the boxes are cleared and made inactive, and the focus moves to "Send again";  
  the email's link still works until its 15 minutes are over;  
  earlier wrong tries keep today's message and do not show how many are left.  
- **Where the lists live (UA2)**: in the server module `src/auth/loginCodeWords.ts`, in lower case, never served to the browser;  
  the source files named above are now in `requirements/20261220-231211-memorable-login-codes/` and stay there as the record;  
  a test checks that every entry is 3 or 4 plain letters, with no duplicates within a list and no blocked word;  
  the choice uses `crypto.randomInt`;  
  changing a list is a code change and a release.  
- **The code in the emails (UA3)**: capitals, 32px, with about 2px between the letters;  
  the line under it reads "Remember this code and type it into the CrowdPoll.vote page you have open.";  
  "It works once, for 15 minutes." stays, the code can still be selected and copied, and either case is accepted;  
  both emails change alike, in the HTML and plain-text parts.  
- **Limit per address (NC1)**: the tries per code limit guessing but do not eliminate it, so an address is also limited to 10 wrong tries in any 24 hours, across all emails and browsers;  
  when it is reached, codes stop working for that address but the emailed link still logs in;  
  the page says "Too many wrong codes for this address. Use the link in the email, or try again tomorrow.";  
  the count is kept in the existing `verification` table under a hash of the address.  
- **Words left out (NC2)**: these 57 entries are removed from the lists; company names such as `BMW` and `KFC` stay;  
  Four letters: `anus arse butt cock crap damn dead dick died dies dike fuck gimp hell hoes jerk kill lewd lube nude orgy pimp piss poof puke rape scum sexy shag shit slag suck tits`;  
  Three letters: `ass bum die fat gay god hoe poo pox sex sob tit`;  
  Acronyms: `DDT FAT GYN HIV IUD KGB KKK LSD NRA STD STI THC WTF`.  
- **The digits (AM1)**: the digit is one of 2 to 9, in place of the 0 to 9 written above, so `0` and `1` are never used;  
  every letter is allowed, including `O`, `I` and `L`.  
- **No special characters (RS4)**: a code holds only letters and the digits 2 to 9;  
  with the 57 words left out, that makes 22,791 possible codes.  
