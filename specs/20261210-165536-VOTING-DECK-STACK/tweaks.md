# Overview: `specs/20261210-165536-VOTING-DECK-STACK`

## Document History

| Record | Value |
|---|---|
| Feature directory | `specs/20261210-165536-VOTING-DECK-STACK` |
| Tweak file created | 2026-12-11 11:12 |
| Last updated | 2026-12-11 17:54 |

Legend: `[ ]` open · `[X]` Resolved · `[-]` Resolved (manually)  
(or accepted as-is) by the developer.
Tick `Ready for Implementation` when a tweak is written and may be implemented; leave it empty (the default) while you are still writing it.
Tick `Run Tests` to have this tweak's automated tests written and run; leave it empty (the default) to postpone the run.

"Next" always returns the first `[ ]` item below whose `Ready for Implementation` box is ticked.
"Add" adds an empty tweak, numbered after the highest TWEAK in this file, at the end; "Add 3" adds three (at most 5).

The developer is expected to create the individual tweak requirements in this file, and then run the `/speckit-tweak` command to have the AI implement them, one at a time.  
Each tweak requirement initially carries an empty checkbox; tick it when the item is resolved or consciously accepted.  


# Tweaks

## TWEAK01 Deck Strip Titles and Empty Panel  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  


![alt text](image.png)

### RECOMMENDATION

- **The titles.**  
  A `button` centres its content in its own height, so each strip's title sits in the middle of the 400 px button, behind the card in front.  
  In `src/public/voting-deck-m3.css`, make `.voting-deck .deck-under` a column flex box whose content starts at the top (`display:flex; flex-direction:column; justify-content:flex-start; align-items:stretch;`).  
  The strip then shows the title less its last 4 px, as the stack's `--deck-shift` already allows.  
- **The empty panel.**  
  It is not expected.  
  It is the tab's empty-state card (`.tab-empty-card`), hidden but drawn: in `src/public/empty-tab-line-m3.css` the rule `.tab-empty-card:not(.is-plain)` sets `display:flex` after the `[hidden]` rule, with the same specificity, so it wins.  
  Move `.tab-empty-card[hidden]{ display:none; }` after that rule.  
  By the stylesheet the same panel also shows under a tab's full grid, at the end of the list; this fixes both.  
- **Tests** (written, not run):  
  two stylesheet tests in `tests/client-voting-deck.test.ts`.  
- **Artifacts**: `contracts/ui.md` C5 gains the title's position.  

2026-12-11 11:33  

### ACCEPTED RECOMMENDATION

- `src/public/voting-deck-m3.css`: `.voting-deck .deck-under` is a column flex box that starts at the top, so each waiting poll's title shows in its strip.  
- `src/public/empty-tab-line-m3.css`: `.tab-empty-card[hidden]{ display:none; }` now follows the card's rule, so a hidden empty-state card is no longer drawn as an empty panel.  
- `tests/client-voting-deck.test.ts`: added  
  `keeps a waiting poll's title at the top of its strip, not centred in the button's height` and  
  `keeps the tab's hidden empty-state card out of sight under the deck`.  
- Tests postponed (`Run Tests` not ticked); the two new tests were not run, so the tweak is unverified by a run.  
  Both causes were found by reading the code, not seen in a browser.  
- Artifacts: `contracts/ui.md` (C5).  

2026-12-11 11:33  

## TWEAK02 New Top Card Grows In While the Old One Leaves  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Looking great.  

When clicking a back-card without voting,  
the animation the makes the top card disappear is good.  

However, when the back-card comes to the top  
it feels very jarring.  

I think the main problem is that the back-card is immediately rendered on top as an empty card (just the title) of the default height  
And then when the removal animation is complete the new top-card is rendered properly.  

Is it possible to animate the appearance of the new top-card starting when the removal animation starts,  
and ending when the removal animation completes,  
and the animation for the new top-card is to grow from the empty card to the complete top-card?

### RECOMMENDATION

Yes, it is possible.  
What you saw as an empty card was the nearest strip, uncovered while the top card went; the real card was only mounted when the animation ended.  

- **`src/public/votingDeck.js`**:  
  when the top card starts to leave, mount the poll that takes the top in a new `.deck-incoming` holder under it, and render the strips for the stack to come;  
  the leaving card is taken out of the flow at the place it had;  
  when the leaving time ends, the leaving holder is removed and the incoming holder, its card still mounted, becomes `.deck-card`.  
- **`src/public/voting-deck-m3.css`**:  
  the incoming card moves from its strip's place to the top and grows from the strip's height to its own, in the leaving time (`--deck-leave-ms`);  
  each strip steps from the place it had, and a strip not shown before fades in;  
  under reduced motion nothing moves or grows.  
- The same is done after a vote (the spin), since the jump at the end is the same there.  
- **Tests** (written, not run): five in `tests/client-voting-deck.test.ts`.  
- **Artifacts**: `contracts/ui.md` (C3, C15, new C46), `data-model.md`, `research.md` (R1), `tasks.md` (T044), `CLAUDE.md`, `CLAUDE_COMPLETE.md`, `ARCHITECTURE.md`.  
- This changes the plan's decision of one mounted card: there are two for the length of a leaving animation.  

2026-12-11 11:50  

### ACCEPTED RECOMMENDATION

- `src/public/votingDeck.js`:  
  `bringIncoming` mounts the next poll in `.deck-stack > .deck-incoming` at the start of `leave`, sets where it and each strip move from, and renders the strips for the stack to come;  
  `finishLeave` keeps that card as the top card;  
  `hide` and `close` unmount it;  
  `show` is split into `mountCard` and `adopt`.  
- `src/public/voting-deck-m3.css`:  
  `.deck-stack.is-leaving > .deck-card` is out of the flow;  
  `.deck-incoming` and the keyframes `deck-step`, `deck-grow` and `deck-arrive`, all inside `prefers-reduced-motion: no-preference`.  
- `tests/client-voting-deck.test.ts`: added  
  `mounts the poll taking the top when the top card starts to leave, and keeps that card as the new top`,  
  `starts the last waiting poll from where its strip stood when the stack loses a place`,  
  `drops the poll that is coming when the deck steps aside for the full view`,  
  `mounts no poll under the last card of the queue` and  
  `grows the poll taking the top and steps the strips in the time the top card takes to leave, in the stylesheet`.  
- Tests postponed (`Run Tests` not ticked); nothing was run except `npx tsc --noEmit`, which is clean.  
  The tweak is unverified by a run, and the motion has not been seen in a browser.  
- Artifacts: `contracts/ui.md` (C3, C15, C46 added), `data-model.md`, `research.md` (R1), `tasks.md` (T044 added), `CLAUDE.md`, `CLAUDE_COMPLETE.md`, `ARCHITECTURE.md`.  

2026-12-11 11:50  

## TWEAK03 What the Avatar Removals Table Is For  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

What is the database table "avagar_removes" use for?

### RECOMMENDATION

This is a question, so nothing is to be changed; the answer follows.  
The table is `avatar_removals` (migration `src/db/migrations/017-profile-picture.ts`).  

- **What it is**: a queue of profile-picture objects in the Spaces bucket (`avatars/...` keys) that no account uses any more and that are waiting to be deleted.  
  Each row is one object key and the time it was queued.  
- **Who adds a row**: `queueAvatarRemoval` in `src/auth/profilePicture.ts`, in the same transaction as the change that stops using the picture:  
  - a profile picture is replaced by a new one (the old key is queued);  
  - a newly uploaded object turns out not to be needed (its key is queued);  
  - an account is deleted (`src/legal/deleteAccount.ts`).  
- **Who removes a row**: the sweep `removeAvatarObjects` in `src/polls/sweeps.ts`, every 5 minutes, up to 100 keys at a time.  
  It deletes the object from the bucket and then the row; if the delete fails, the row stays and is tried again.  
- **Why a table**: the database change and the bucket delete cannot be one transaction.  
  Queuing the key with the database change means a picture is never deleted while still in use, and never left behind if the server stops in between.  
- An empty table is the normal state; rows that stay mean the bucket deletes are failing (the log says `Could not remove N avatar object(s)`).  

2026-12-11 12:03  

### ACCEPTED RECOMMENDATION

- Answered; no code, test or artifact was changed, and there is nothing for a test to observe.  

2026-12-11 12:03  

## TWEAK04 Where the Animation Durations Are Defined  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
Where are the consts that define the duration of the animations?

### RECOMMENDATION

This is a question, so nothing is to be changed; the answer follows.  
They are at the top of `src/public/votingDeck.js`, lines 11 to 14, in milliseconds:  

- `ADVANCE_MS = 2000`: the wait after a vote before the card leaves.  
- `SPIN_MS = 1500`: the spin of a card that holds a vote.  
- `FLIP_MS = 500`: the flip of a card passed over.  
- `REDUCED_FADE_MS = 200`: the fade used instead of both under reduced motion.  

Change a value there and nowhere else.  
The script writes them onto the deck's element as `--deck-spin-ms`, `--deck-flip-ms` and `--deck-fade-ms`, and the time of the card now leaving as `--deck-leave-ms`;  
`src/public/voting-deck-m3.css` takes every animation duration from those and states no time of its own.  
The new top card's growth and the strips' steps use `--deck-leave-ms`, so they follow the spin or the flip.  
The tests in `tests/client-voting-deck.test.ts` state the times as numbers (2999, 1000, 2000, 199), so a changed value needs the same change there.  

2026-12-11 12:06  

### ACCEPTED RECOMMENDATION

- Answered; no code, test or artifact was changed, and there is nothing for a test to observe.  

2026-12-11 12:06  

## TWEAK05 Blank Page After Keep Voting From a Scrolled Grid  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Bug repro: 

1. From Home page grid, scroll down to a poll 
2. vote on the poll  
3. click "Keep voting"  

The page then is blank as shown in this screenshot:  
![alt text](image-1.png)

### RECOMMENDATION

- **Cause** (reproduced in headless Chrome at 380 px against the running dev server, with the vote request stubbed):  
  the deck opens in the grid's place, at the top of the tab, but the page keeps the scroll position it had in the grid.  
  When the deck's top card is short the browser pulls the page back by itself;  
  when it is tall (`Time Person of the Year 2026` lists every choice and is about 1800 px high) the page stays scrolled, and the viewport shows the area under the deck.  
  In the reproduction the page stayed at 1899 px and the deck ended 137 px from the top of the viewport.  
- **Change**: in `src/public/votingDeck.js`, `open()` calls `revealStack(true)` after the first card is shown:  
  when the stack's top is not in view, the window scrolls so the stack is just under the fixed header, at once and never smoothly.  
  Leaving the deck still returns the tab to where it was scrolled.  
- **Tests** (written, not run): one in `tests/client-voting-deck.test.ts`.  
- **Artifacts**: `contracts/ui.md` C37 gains the opening.  

2026-12-11 14:58  

### ACCEPTED RECOMMENDATION

- `src/public/votingDeck.js`: `revealStack` takes `atOnce`, and `open()` calls `revealStack(true)`.  
- `tests/client-voting-deck.test.ts`: added  
  `opens with the top of the stack under the header, at once, wherever the tab was scrolled to`.  
- Tests postponed (`Run Tests` not ticked); the new test was not run, and `npx tsc --noEmit` is clean.  
- Checked in headless Chrome with the same steps: after `Keep voting` the page is at 10 px and the stack starts 122 px down, under the header.  
  The sign-in and the vote's answer were faked in that check, so it is not a full run of the real flow.  
- Artifacts: `contracts/ui.md` (C37).  

2026-12-11 14:58  

## TWEAK06 What SCROLL_GAP_PX Does  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

What does SCROLL_GAP_PX  do?

### RECOMMENDATION

This is a question, so nothing is to be changed; the answer follows.  
`SCROLL_GAP_PX` (8, in `src/public/votingDeck.js`) is the space left between the fixed header and the top of the stack when the deck scrolls itself into view.  

- It is used in one place, `revealStack`:  
  the window scrolls to the stack's top, less the fixed header's height, less `SCROLL_GAP_PX`.  
- Without it the back-most strip would touch the header's lower edge; with it there are 8 px of page between them.  
- `revealStack` runs when the deck opens and each time a new card takes the top, and only when the stack's top is hidden under the header or below the viewport.  
- A larger value leaves more room above the stack; `0` puts the stack right against the header.  
  The tests `scrolls the top of the stack under the header…`, `scrolls at once…` and `opens with the top of the stack under the header…` in `tests/client-voting-deck.test.ts` state it as `- 8`, so a changed value needs the same change there.  

2026-12-11 14:59  

### ACCEPTED RECOMMENDATION

- Answered; no code, test or artifact was changed, and there is nothing for a test to observe.  

2026-12-11 14:59  

## TWEAK07 Stack Lays Out Any Number of Cards  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
I bumped  
STACK_SIZE  
to 5  

And now 1 card is below 4 others.  

Can this be aleviated by reducing the vertical offset of each card?  

Can the vertical offset be calculated dynamically based on the number of cards in the stack?

See screenshot.
![alt text](image-2.png)

### RECOMMENDATION

- **Cause**: the stylesheet placed the strips with three rules, `nth-of-type(1)` to `(3)`.  
  A fourth strip had no place of its own, so it fell where the page put it: under the top card.  
  The vertical offset was not the problem.  
- **Change**:  
  - `src/public/votingDeck.js` gives each strip its place as `--deck-slot` (1 the nearest), and the stack its sideways step as `--deck-step`;  
  - `src/public/voting-deck-m3.css` places every strip from those two, with one rule, so any `STACK_SIZE` lays out.  
- **Sideways step, calculated from the number of strips**: `min(16, 48 / strips)` px.  
  Up to three strips it is 16 px, as before; four strips get 12 px each.  
  This is needed on a phone, where the top card leaves about 50 px beside it and four steps of 16 px would not fit.  
- **Vertical offset, kept as it is**: it can be calculated the same way, but it is what shows the title.  
  One strip is the head's 13 px and the title's line less 4 px; squeezing four strips into the height of three would cut each title through the middle.  
  Four strips therefore make the stack one strip taller (about 31 px on a phone).  
- **Tests** (written, not run): one new and one changed in `tests/client-voting-deck.test.ts`.  
  Tests in that file that count three strips are written for `STACK_SIZE = 4` and will fail while it is 5.  
- **Artifacts**: `contracts/ui.md` (C3, C10), `data-model.md`.  

2026-12-11 15:10  

### ACCEPTED RECOMMENDATION

- `src/public/votingDeck.js`: `renderStack` sets `--deck-slot` on each strip and `--deck-step` on the stack (`underStep`, `UNDER_ROOM_PX`);  
  the moves of the leaving animation use the step before and after.  
- `src/public/voting-deck-m3.css`: one rule places every strip from `--deck-slot` and `--deck-step`;  
  the three `nth-of-type` rules are gone;  
  the cards' `z-index` values are raised to stay above up to 19 strips.  
- `tests/client-voting-deck.test.ts`:  
  added `gives each strip its slot, and a step that keeps the strips within three full steps`;  
  changed `lays the stack out from the card width, the 16 px step and one shift, in the stylesheet` to the new rules.  
- Tests postponed (`Run Tests` not ticked); nothing was run except `npx tsc --noEmit`, which is clean.  
- Checked in headless Chrome with `STACK_SIZE = 5`: four strips, each 12 px to the right and one strip above the one in front, none under the top card.  
- Your own edits, `STACK_SIZE = 5` and `SINGLE_COLUMN_INSET_PX = 52`, are left as you made them.  
- Artifacts: `contracts/ui.md` (C3, C10), `data-model.md`.  

2026-12-11 15:10  

## TWEAK08 Keep the Gap Under the Tab Bar After a Vote  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

After a vote, the top card touched the tab bar bottom border:  
![alt text](image-3.png)  

But manually scrolling shows that there is actually a gap there:  
![alt text](image-4.png)  

On the phone we are scrounging every pixel. :-)

### RECOMMENDATION

- **Cause**: when a new card takes the top and the stack's top is hidden under the header, the deck scrolls the stack to `SCROLL_GAP_PX` (8 px) under the header.  
  The page's own space between the tab bar and the stack is larger (18 px in a 380 px wide browser), so the stack ended closer to the tab bar than it stands with the page at its top.  
- **Change**: in `src/public/votingDeck.js`, `revealStack` sends the page to its top when the stack is in view there, so the page's own space shows;  
  only where the stack stands further down the page (something tall above it) is it put `SCROLL_GAP_PX` under the header, as before.  
- I read the tweak as: the card should not touch the tab bar, and the page's own gap is the one wanted.  
  If you meant the opposite, that the gap wastes pixels on a phone, that is the page's top margin and a different change; say so in a new tweak.  
- **Tests** (written, not run): three changed in `tests/client-voting-deck.test.ts`.  
- **Artifacts**: `contracts/ui.md` C37.  

2026-12-11 15:16  

### ACCEPTED RECOMMENDATION

- `src/public/votingDeck.js`: `revealStack` scrolls to `0` when the stack, with the page at its top, is under the header and inside the viewport; otherwise to the stack's place less the header and `SCROLL_GAP_PX`.  
- `tests/client-voting-deck.test.ts`: changed  
  `scrolls the top of the stack under the header when a new card arrives out of view, and not otherwise` (now covers both cases),  
  `opens with the top of the stack under the header, at once, wherever the tab was scrolled to` and  
  `scrolls at once, without animation, where reduced motion is asked for`.  
- Tests postponed (`Run Tests` not ticked); nothing was run except `npx tsc --noEmit`, which is clean.  
  Not checked on a phone.  
- Artifacts: `contracts/ui.md` (C37).  

2026-12-11 15:16  

## TWEAK09 When a Card Flips to the Ballot Face  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

What are the rules for when a card flips to the ballot face to cast a vote?

### RECOMMENDATION

This is a question, so nothing is to be changed; the answer follows.  
The rule is one function, `voteGesture(poll)` in `src/public/pollCard.js`.  

- **No flip: the click on a bar is the vote.**  
  Only when the poll is both a `Single-Choice Poll` and a `Dynamic-Vote Poll` (the vote may be changed).  
  A click on another bar moves the vote; a click on your own bar removes it.  
  The bar's tooltip says `Click to vote` or `Click to remove your vote`.  
- **Flip to the ballot face: the click on a bar selects.**  
  Every other poll: a `Multiple-Choice Poll`, or a poll whose vote is final (`Final-Vote Poll`).  
  The clicked choice is already selected on the ballot, and the vote is cast with the ballot's button.  
  The tooltip says `Click to select`.  
- **When the ballot does not fit the card**, the click opens the full view on its ballot instead of flipping the small card (`ballotOpensMaximized`):  
  more than `BALLOT_MAXIMIZED_ABOVE_ROWS` rows;  
  on a phone, when the card does not show every choice;  
  on a wider screen, when the rows do not fit the card's height.  
- **When a bar takes no click at all** (`mayOpenBallot`, `mayVoteNow`):  
  the poll is closed, not open yet or unpublished;  
  its owner is editing it;  
  the viewer may not vote (the reason is shown);  
  a visitor who is not signed in is sent to log in.  
- The deck's top card follows the same rule; it lists every choice, so its ballot flips in place.  

2026-12-11 15:36  

### ACCEPTED RECOMMENDATION

- Answered; no code, test or artifact was changed, and there is nothing for a test to observe.  

2026-12-11 15:36  

## TWEAK10 Why One of Your Polls Has No Pencil  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

In the screenshot below.  

The user is an Admin.  

A - the Poll shows "Your poll" but no pencil icon.  

B - The other poll shows the pencil icon before "Your poll" text.  

![alt text](image-5.png)  

I went to Poll Administration and was able to edit the poll. 

Explain why the pencil icon appears for B but not A.

### RECOMMENDATION

This asks for an explanation, so nothing is changed; the answer follows.  
The text and the pencil come from two different records of who created the poll, and for poll A they disagree.  

- **The text `Your poll`** is shown when the poll is listed for you with the reason `created`.  
  That reason is a row of the `user_polls` table, kept by **email address**.  
- **The pencil** (in the footer and in the header) is shown when `mayEditThisPoll()` in `src/public/pollCard.js` holds:  
  the poll is published, you may create polls, and `ownPoll` is true.  
  `ownPoll` is set by `overlay()` in `src/polls/userPolls.ts` when the poll's `created_by_id` equals your **account id**.  
- **Poll B** (`Favorite Dishes at Christmas Dinner`): its `created_by_id` is your account, and you hold its `created` row, so both show.  
- **Poll A** (`Brainstorm: Polling Website Name`), read from the local development database (read-only):  
  its `created` row carries your email address, so the text shows;  
  its `created_by_id` is an account id that no longer exists in the `user` table, and it is not the id of the account that now has that address, so `ownPoll` is false and no pencil shows.  
  This is what is left when the account that created a poll is deleted and a new account is made with the same address, or when the poll was loaded with another id.  
- **Why Poll Administration could edit it**: you are an admin, and an admin may edit any poll there, whoever created it.  
  The card's pencil is for the creator only; being an admin does not show it.  
- Nothing is wrong with the card's rule; the two records of poll A are out of step.  
  To bring them into step, either set poll A's `created_by_id` to your account's id in the database, or change the rule (for example: a pencil for admins on every card).  
  Either is a tweak of its own.  

2026-12-11 16:26  

### ACCEPTED RECOMMENDATION

- Answered; no code, test, artifact or data was changed.  
  The database was only read.  

2026-12-11 16:26  

## TWEAK11 Commit and Push After the Manual Tests  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The manual tests in quickstart.md have passed. 

commit and push, do not run any tests yet.

### RECOMMENDATION

- Mark `T042` (the browser walkthrough of `quickstart.md`) done in `tasks.md`, on the developer's word that the manual tests passed.  
- Commit everything changed since `c98c3f6` on the branch `voting-deck` and push it.  
- Run no tests.  

2026-12-11 16:31  

### ACCEPTED RECOMMENDATION

- `tasks.md`: `T042` marked `[X]`; all 44 tasks are now done.  
- One commit on `voting-deck`, pushed to `origin`: tweaks 1 to 11 (the deck's script and stylesheet, the empty-tab stylesheet, the tests, the feature's artifacts, the documents, this file and its six screenshots).  
  It includes the developer's own `STACK_SIZE = 5` and `SINGLE_COLUMN_INSET_PX = 52`.  
- No test was run, as asked.  
  The tests added or changed by tweaks 1, 2, 5, 7 and 8 have never been run, and those written for four cards and a 50 px inset are expected to fail with the two values above.  

2026-12-11 16:31  

## TWEAK12 Run the New Deck Tests  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Please run just the new tests:  
```
The tests added or changed by tweaks 1, 2, 5, 7 and 8 have never been run, and those written for four cards and a 50 px inset are expected to fail with the two values above.  
```

### RECOMMENDATION

- Run `tests/client-voting-deck.test.ts`, the one file that holds every test added or changed by tweaks 1, 2, 5, 7 and 8, and no other suite.  
- Where a test fails only because it states a value of the deck that the developer has since changed, have the test read that value from `src/public/votingDeck.js`.  
- Fix whatever else fails.  

2026-12-11 17:54  

### ACCEPTED RECOMMENDATION

- First run: 30 of the 64 tests failed.  
  29 of them stated a value the developer has changed in `votingDeck.js`: `ADVANCE_MS` (3000 to 1500), `SPIN_MS` (2000 to 1000), `FLIP_MS` (1000 to 500), `SCROLL_GAP_PX` (8 to 4), `STACK_SIZE` (4 to 5) and `SINGLE_COLUMN_INSET_PX` (50 to 52).  
- `tests/client-voting-deck.test.ts` now reads those six values, and `REDUCED_FADE_MS`, from the deck's script, so a value retuned there needs no change in the tests.  
  The test of the poll taking the top uses one poll more than the stack shows, whatever the stack's size.  
  The tests assume a stack of four cards or more.  
- The one other failure was a test not brought along by TWEAK02: the test of the stylesheet's durations did not allow `--deck-leave-ms`. It does now.  
- Second run: 64 of 64 pass. `npx tsc --noEmit` is clean. No file under `src/` was changed.  
- Not run: every other test file.  
- Not changed: the documents that still state 3000, 2000 and 1000 ms, an 8 px gap, four cards and 50 px (`contracts/ui.md`, `data-model.md`, `research.md`, `CLAUDE.md`, `README.md`).  

2026-12-11 17:54  

## TWEAK13 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK14 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK15 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK16 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  
