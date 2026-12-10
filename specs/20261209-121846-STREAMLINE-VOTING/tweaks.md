# Overview: `specs/20261209-121846-STREAMLINE-VOTING`

## Document History

| Record | Value |
|---|---|
| Feature directory | `specs/20261209-121846-STREAMLINE-VOTING` |
| Tweak file created | 2026-12-09 16:01 |
| Last updated | 2026-12-09 21:19 |

Legend: `[ ]` open · `[X]` Resolved · `[-]` Resolved (manually)  
(or accepted as-is) by the developer.
Tick `Ready for Implementation` when a tweak is written and may be implemented; leave it empty (the default) while you are still writing it.
Tick `Run Tests` to have this tweak's automated tests written and run; leave it empty (the default) to postpone the run.

"Next" always returns the first `[ ]` item below whose `Ready for Implementation` box is ticked.
"New" adds an empty tweak, numbered after the highest TWEAK in this file, at the end; "New 3" adds three (at most 5).

The developer is expected to create the individual tweak requirements in this file, and then run the `/speckit-tweak` command to have the AI implement them, one at a time.  
Each tweak requirement initially carries an empty checkbox; tick it when the item is resolved or consciously accepted.  


# Tweaks

## TWEAK01 Remove A Test Voter's Votes  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Is there a way I can easily remove votes with a database query to 
repeatedly test a user who hasn't voted yet,  
for Polls that don't allow revoting?



### RECOMMENDATION

Yes, in two ways.  
A vote lives in more places than the `votes` row, so a bare `delete from votes` leaves the card saying you voted.  
The places: `votes`, `vote_history` (with the line-graph tally built from it), the `voted` relation in `user_polls`, the poll's counters, and the cache keys `lastvote:<pid>:<email>` and `voted:<sessionId>`.  
In development the cache is in the server's memory, so it is emptied by restarting the server.  

- **Option A** _(recommended)_: a dev script, `npm run forget-votes -- <email> [<pid>]` (`devScripts/forget-votes.ts`).  
  It deletes that address's `votes` and `vote_history` rows (for one poll, or for every poll), rebuilds the line-graph tally of each poll touched (`rebuildLineGraphTally`), removes the `voted` relation, recomputes the counters (`reconcile`), deletes the `lastvote:` keys and calls `forgetTabs`.  
  With every vote of the address removed, `everVoted` is false again, so the first-vote hint can be tested repeatedly too.  
  It needs a `!devScripts/forget-votes.ts` line in `.gitignore`, a script entry in `package.json`, a line under Running in `README.md`, and a test `tests/forget-votes-script.test.ts` (written, not run: tests postponed).  
  With the in-memory development cache, restart the server afterwards (the script cannot reach the running server's memory); the script says so when it finishes.  
  - Pros: one command; keeps the tally and counters right, as the project's invariants ask; works for Final-Vote polls.  
  - Cons: a new script to maintain.  

- **Option B**: no code; the SQL is written into `devScripts/MIGRATIONS-HOWTO.md`'s neighbour or the README, to paste into psql, followed by `npm run reconcile` and a server restart.  

  ```sql
  begin;
  delete from vote_history where email = 'you@example.com';
  delete from votes where email = 'you@example.com';
  delete from user_polls where email = 'you@example.com' and relation = 'voted';
  commit;
  ```

  - Pros: nothing to build.  
  - Cons: the line-graph tally (`line_graph_tally`, `line_graph_selection`) keeps the deleted votes until rebuilt, so a poll with a graph shows them; three steps to remember; the `user_polls` column names are not yet checked against the schema.  

2026-12-09 16:05

### ACCEPTED RECOMMENDATION

Option B, accepted by the developer: no code, a query to run.  

- `devScripts/forget-votes.sql` (new): write the address on its marked line and run the whole file.  
  In one transaction it deletes that address's rows in `vote_history` and `votes`, its `voted` rows in `user_polls`, and recounts `vote_count` and `choice_counts` of the polls it had voted in.  
  It works for polls whose vote is final, and afterwards `everVoted` is false again, so the first-vote hint shows again.  
- Two changes from the option as first written:  
  - the counters are recounted by the file itself, not by `npm run reconcile`;  
    in development `reconcile` only visits polls that still have votes, so a poll left with none would keep its old count.  
  - the `user_polls` columns (`email`, `poll_id`, `relation`) were checked against `src/db/schema.ts`.  
- Restart the development server afterwards: its in-memory cache still holds the votes and the counts.  
- Not covered: a poll's vote-history graph (`line_graph_tally`) still shows the removed votes.  
- `.gitignore`: `!devScripts/forget-votes.sql` added.  
- `README.md`: one line under Running.  
- Test written: `tests/forget-votes-sql.test.ts` (runs the file against the test database and checks the rows, the counters and `everVoted`).  
  tests postponed (Run Tests not ticked); it was not run, so the query is unverified by a run.  
  `npx tsc --noEmit` is clean.  
- Artifacts: none needed; no requirement, contract or task changed.  

2026-12-09 16:07

## TWEAK02 Final Vote Refused After Votes Removed  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I removed the votes of `devadmin02@crowdpoll.vote` using `devScripts/forget-votes.sql`.  

Then I tried casting a vote for a poll that doesn't allow a vote to be changed:  
"Time Person of the Year 2026"  
After clickign "Cast this vote" nothing changes on the Poll Card.  

The console shows 409 Conflict error:  
```text
voteClient.js:24 
 POST https://full-dui-incidents-informed.trycloudflare.com/api/polls/ac1ab8c7-4e13-49d9-a5c4-e75ac0cdd46f/vote 409 (Conflict)
post	@	voteClient.js:24
submit	@	voteClient.js:50
await in submit		
drain	@	voteClient.js:74
(anonymous)	@	voteClient.js:92
enqueue	@	voteClient.js:87
sendVote	@	pollCard.js:3191
castSelection	@	pollCard.js:3391
(anonymous)	@	pollCard.js:3425
clickInMaximizedCard	@	tabs.js:436
(anonymous)	@	tabs.js:1873
```

### RECOMMENDATION

Two causes, both fixed here.  

- **Why the server answers 409**: `devScripts/forget-votes.sql` clears the database only.  
  Your development server runs with a local Valkey (`ENV_VALKEY_URL` is set in `devScripts/launch-dev.ps1`), and Valkey still holds `voted:<sessionId>`, the list of polls the session has voted in.  
  The server reads that list before the database, so it answers `FINAL_VOTE_CAST`.  
  The file's own instruction, to restart the server, was wrong for this setup: a restart does not empty Valkey.  
  Change the file's step 3 to clear the `voted:*`, `lastvote:*` and `tabs:*` keys with one `docker exec` command and then run `npm run reconcile` for the counters; keep the restart for a server with no Valkey.  
- **Why nothing changes on the card**: the reason is written under the ballot's list of choices (`.poll-vote-error`), which on a long ballot is below the screen, behind the phone layout's vote bar.  
  In `src/public/pollCard.js`, bring the message into view when a cast is refused (`scrollIntoView({ block: 'center' })`) and give it `role="alert"` so a screen reader says it.  
- Tests to write, not run (tests postponed): one case in `tests/client-tap-vote.test.ts` for a refused cast on the ballot; `tests/poll-card-assets.test.ts` follows the template's new attribute.  

2026-12-09 16:21

### ACCEPTED RECOMMENDATION

- `devScripts/forget-votes.sql`: step 3 now says how to make the cache forget the votes.  
  With a local Valkey: one `docker exec valkey sh -c "…"` command that deletes the `voted:*`, `lastvote:*` and `tabs:*` keys, then `npm run reconcile`.  
  With no Valkey: restart the server, as before.  
  The command's scans were tried from PowerShell and Bash against the running container (2, 9 and 3 keys found); the deletion itself was not run, and neither was `npm run reconcile`.  
- `src/public/pollCard.js`:  
  - `revealVoteError()` scrolls the ballot's refusal message to the middle of the screen; `castSelection` calls it after a refused cast.  
  - the message element carries `role="alert"`.  
- `README.md`: the line under Running no longer says to restart the server.  
- Tests written:  
  - `tests/client-tap-vote.test.ts`: `says why on the ballot when a cast is refused, brings the reason into view, and keeps the selection`.  
  - `tests/poll-card-assets.test.ts`: expects `class="poll-vote-error" role="alert"`.  
  tests postponed (Run Tests not ticked); neither was run, so the change is unverified by a run.  
  `npx tsc --noEmit` is clean.  
- Not seen in a browser: that the message was below the screen is read from the layout, not observed.  
- Artifacts: none needed; the contract already says a refusal is explained on the card.  

2026-12-09 16:21

## TWEAK03 First-Vote Hint Not Shown  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

From quickstart.md  
```
7. **Hint (C23, API).** As the new account: exactly one card shows "Click a choice to vote" (or "Tap…" on the phone
   emulation). Close it and reload: it is back. Vote: it is gone, and stays gone after a reload and in another browser.
```

No card shows "Click to vote"  

/api/me  
returns:  
```json
{
"userName": "user3",
"emailAddress": "user3@crowdpoll.vote",
"profileAvatar": "/avatar-default.svg",
"status": "active",
"isAdmin": false,
"permissions": [
"View Polls",
"Vote on Polls",
"Create Poll"
],
"termsAccepted": true,
"termsFirstAcceptance": false,
"termsUpdated": false,
"privacyUpdated": false,
"colorScheme": "light",
"everVoted": false
}
```

### CLARIFICATIONS

I could not reproduce this, so I need one reading from your browser before changing anything.  

- What I checked:  
  - the running server on port 8080 serves the new `tabs.js` and `pollCard.js`;  
  - `everVoted: false` is the value the page waits for, and your `/api/me` answer has it;  
  - a new test opens the Trending tab as a signed-in account that has never voted, and the hint is on the first card (run once, passed);  
    the same holds on Shared With You in the existing tests.  
  These tests have no real layout, so a hint that is in the page but not visible would pass them.  

- **Q1**: as `user3`, on the page where the hint is missing, paste this into the browser console and give me the line it prints:  

  ```js
  JSON.stringify({ hints: [...document.querySelectorAll('.first-vote-hint')].map((h) => { const r = h.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), Math.round(r.top), getComputedStyle(h).display]; }), everVoted: Session.getSession()?.everVoted, tab: document.querySelector('.tab[aria-selected="true"]')?.dataset.tab, votable: document.querySelectorAll('.card-grid:not([hidden]) .result-row.is-votable').length, cards: document.querySelectorAll('.card-grid:not([hidden]) > .card-viewport').length, width: innerWidth })
  ```

- **Q2**: had you closed the hint's X, or voted, earlier on that same page load?  
  Either hides it until the page is reloaded.  

2026-12-09 17:42

Log in as user4@crowdpoll.vote:  
![alt text](image.png)   

Email received to confirm that the user does not have an account:  
![alt text](image-1.png)  

![alt text](image-2.png)  

![alt text](image-3.png)

http://localhost:8080/api/me
```json
{
"userName": "user4",
"emailAddress": "user4@crowdpoll.vote",
"profileAvatar": "/avatar-default.svg",
"status": "active",
"isAdmin": false,
"permissions": [
"View Polls",
"Vote on Polls",
"Create Poll"
],
"termsAccepted": true,
"termsFirstAcceptance": false,
"termsUpdated": false,
"privacyUpdated": false,
"colorScheme": "light",
"everVoted": false
}
```  

```text
  JSON.stringify({ hints: [...document.querySelectorAll('.first-vote-hint')].map((h) => { const r = h.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), Math.round(r.top), getComputedStyle(h).display]; }), everVoted: Session.getSession()?.everVoted, tab: document.querySelector('.tab[aria-selected="true"]')?.dataset.tab, votable: document.querySelectorAll('.card-grid:not([hidden]) .result-row.is-votable').length, cards: document.querySelectorAll('.card-grid:not([hidden]) > .card-viewport').length, width: innerWidth })
'{"hints":[[316,40,229,"flex"]],"everVoted":false,"tab":"home","votable":52,"cards":10,"width":1100}'
```

- **Q2**: had you closed the hint's X, or voted, earlier on that same page load?  
  Either hides it until the page is reloaded.  

No  
After a refresh:   
![alt text](image-4.png)

### RECOMMENDATION

The hint is being shown.  
In `image-3.png` and `image-4.png`, as `user4`, the first card (`Favorite Dishes at Christmas Dinner`) carries `Click a choice to vote` with its X, above the bars, and no other card does.  
The console line agrees: one hint, 316 by 40 px, 229 px from the top, `display: flex`.  
That is what quickstart step 7 and contract C23 describe: exactly one card, the first one whose bars vote.  
Its wording is `Click a choice to vote`, not `Click to vote`.  
Why `user3` saw none is not known; nothing in these readings shows a fault, and it may simply have been overlooked, because the hint is the same yellow as the card's header.  

- **Option A** _(recommended)_: change nothing and close the tweak (`Accept as-is`).  
  - Pros: the behaviour matches the spec; no risk.  
  - Cons: the hint stays easy to miss; if `user3` really had no hint, the cause stays unknown.  

- **Option B**: make the hint stand out from the header: give it the filled-button colours (`--crowdpoll-filled-button`, `--crowdpoll-on-filled-button`, the green of `Show all 34 choices`) in `src/public/pollCard-m3.css`, with the pair checked against `devScripts/COLOR-CONTRAST.md`.  
  - Pros: clearly a different element from the yellow header.  
  - Cons: a colour change I cannot check visually; it must keep the contrast tables in both schemes.  

- If `user3` still shows no hint after a reload, run the same console line as `user3` and I will work from that reading.  

2026-12-09 18:05

### ACCEPTED RECOMMENDATION

Option B, chosen by the developer.  

- `src/public/pollCard-m3.css`: the hint's background and text are now `--crowdpoll-filled-button` and `--crowdpoll-on-filled-button` (white on the green of `Show all 34 choices`), where they were the header's yellow with black text.  
  Its X inherits the text colour, so it is white too.  
- Contrast: that pair is already a Required pair of `devScripts/COLOR-CONTRAST.md` in both schemes (6.45:1), so the tables are unchanged.  
- Tests written:  
  - `tests/client-first-vote-hint.test.ts`: `is drawn in the filled-button colours, apart from the card's header`.  
  - `tests/client-first-vote-hint.test.ts`: `is on the first card of the Trending tab for a signed-in account that has never voted`, added while investigating and run once then (passed).  
  tests postponed (Run Tests not ticked); the colour test was not run.  
- Not seen in a browser.  
- Why `user3` saw no hint remains unknown; `user4` shows it correctly.  
- Artifacts: none needed; no contract names the hint's colours.  

2026-12-09 18:10


## TWEAK04 Hint White On Black  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
Let's try White text on Black background for the hint.

### RECOMMENDATION

Draw the hint white on black in both colour schemes.  
No existing token pair is white on black in both schemes (the snackbar's pair turns pale green in Dark), and the card's layer sheet takes its colours from tokens.  

- `src/public/m3-tokens.css`: add `--first-vote-hint-background:#000000` and `--on-first-vote-hint:#FFFFFF`, defined once, so Dark inherits them.  
- `src/public/pollCard-m3.css`: `.card-face .first-vote-hint` reads those two; its X inherits the text colour.  
- `devScripts/COLOR-CONTRAST.md`: one Required pair row for the new pair (21:1), which `tests/color-contrast.test.ts` then checks.  
- Test to update, not run (tests postponed): the colour case in `tests/client-first-vote-hint.test.ts`.  

2026-12-09 18:16

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/m3-tokens.css`: `--first-vote-hint-background:#000000` and `--on-first-vote-hint:#FFFFFF`, the same in both schemes.  
- `src/public/pollCard-m3.css`: the hint uses them, in place of TWEAK03's green.  
- `devScripts/COLOR-CONTRAST.md`: a Required pair row for `--on-first-vote-hint` on `--first-vote-hint-background`.  
- Tests written:  
  - `tests/client-first-vote-hint.test.ts`: `is drawn white on black, apart from the card's header` (replaces TWEAK03's colour case).  
  tests postponed (Run Tests not ticked); neither it nor `tests/color-contrast.test.ts` was run, so the new table row is unverified by a run.  
- Not seen in a browser; on the Dark scheme's grey card the black strip has not been looked at.  
- Artifacts: none needed.  

2026-12-09 18:16


## TWEAK05 Hint Double Border  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Starting to stand out.  
Same white on black  
let's try adding a double border like used for the "Show all 34 Choices" button. 

### RECOMMENDATION

Give the hint the inner ring that `Show all 34 choices` has, keeping white on black.  
That button's double border is an outline drawn inside its edge: `outline:2px solid` in its text colour with `outline-offset:-5px`.  

- `src/public/pollCard-m3.css`: add the same two declarations to `.card-face .first-vote-hint`, in `--on-first-vote-hint` (white).  
- Test to update, not run (tests postponed): the colour case in `tests/client-first-vote-hint.test.ts` also expects the ring.  

2026-12-09 18:19

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/pollCard-m3.css`: `.card-face .first-vote-hint` gains `outline:2px solid var(--on-first-vote-hint)` and `outline-offset:-5px`.  
  The ring follows the hint's small corner radius, where the button's is a pill.  
- Tests written: `tests/client-first-vote-hint.test.ts`, `is drawn white on black, apart from the card's header`, now also expects the ring.  
  tests postponed (Run Tests not ticked); not run.  
- Not seen in a browser: the ring passes 3 px inside the edge, behind the X's 48 px press area, and how it sits around the X has not been looked at.  
- Artifacts: none needed.  

2026-12-09 18:19


## TWEAK06 Vote Message Under The Voted Bar  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The notice needs to be rendered right under the bar the was clicked,  
when the Poll Card is rendered, whether it is on the Poll Grid,  
or the Details view:    

Currently, it too far away from the card to be noticed:  
![alt text](image-5.png)

### RECOMMENDATION

Today the vote's message (`You voted for "Amber Glenn"`, `Undo`, `Keep voting`) is the site's snackbar at the bottom of the window, as the spec asked.  
Moving it onto the card changes that requirement: `spec.md` (the vote's message uses the snackbar) and contracts C11 and C24 in `contracts/ui.md` would be rewritten to match.  
In both options the text, the `Undo` and `Keep voting` actions and the 6 seconds stay as they are, on the grid, in the Details view and in the voting deck, and the bottom snackbar is no longer used for votes.  

- **Option A** _(recommended)_: a floating strip directly under the voted bar, drawn over the bars below it.  
  - No bar moves; the strip covers the next bar or two for 6 seconds, or until it is closed or another bar is pressed.  
  - Which bar: the one pressed; after a ballot with several choices, the lowest of the voter's choices shown on the card; if none of them is shown (hidden behind `Show all`), under the last bar shown.  
  - After a removed vote (`Your vote was removed.`), under the bar that was pressed.  
  - Pros: the card keeps its height and its bars keep their places, so a second press lands where the voter expects.  
  - Cons: it hides the bars under it for 6 seconds; on the last bar it overlaps the card's foot.  

- **Option B**: a row inserted in the list under the voted bar, pushing the bars below it down.  
  - Pros: nothing is covered.  
  - Cons: the bars jump when it appears and again when it goes; a grid card has a fixed height, so its last bar drops out of the card meanwhile.  

- Tests to rewrite, not run (tests postponed): the vote-message cases in `tests/client-vote-snackbar.test.ts`, `tests/client-tap-vote.test.ts` and `tests/client-voting-deck.test.ts`, and the mounted-card helper's `snackbar()` reader.  

2026-12-09 18:33

### ACCEPTED RECOMMENDATION

Option A, chosen by the developer: the vote's message floats directly under the voted bar.  
This changes a requirement: the spec placed the message at the bottom of the window.  

- `src/public/sharePoll.js`:  
  - `SharePoll.snackbar` takes `options.anchor`, a function returning the element to sit under;  
    the bar then gets `m3-snackbar--anchored` and inline `left`, `top` and `width`, 4 px under the anchor at its width;  
    it is placed again at once and 250 ms later, so it follows a card that is still moving back to its grid.  
  - `SharePoll.dismiss(root)` hides a message whose anchor is inside `root`.  
  - Without an anchor the snackbar is as before (`Link copied` and the like stay at the bottom of the window).  
- `src/public/snackbar-m3.css`: `.m3-snackbar--anchored` is positioned in the page, so it scrolls with its card, and passes under the fixed header.  
- `src/public/pollCard.js`:  
  - `voteAnchor` picks the bar: the lowest bar shown of the choices voted for; after a removal, of the choices removed; else the last bar shown.  
  - the vote's message and the message after `Undo` are anchored there, on the grid, in the Details view and in the voting deck.  
  - a card taken off the page (the deck moving on) dismisses its message.  
- Text, `Undo`, `Keep voting` and the 6 seconds are unchanged.  
- Tests written in `tests/client-vote-snackbar.test.ts`:  
  - `sits just under the anchor at its width, and goes back to the bottom of the window for the next plain message`;  
  - `is an ordinary snackbar when the anchor is not on the page`;  
  - `is hidden when the element holding its anchor goes away, and only then`;  
  - `sits right under the bar that was voted for, and under the same bar when that vote is removed`;  
  - `sits under the lowest of the voter's choices after a ballot with several`;  
  - `goes with its card when the card is taken off the page`.  
  tests postponed (Run Tests not ticked); none was run, so the change is unverified by a run.  
  `npx tsc --noEmit` is clean, but it does not cover the test files.  
- Artifacts:  
  - `spec.md`: the assumption about the vote's message now says where it is shown.  
  - `contracts/ui.md`: C11 (the anchor and `dismiss`), C12 (which bar), C24 (wording).  
  - `README.md`: the *After a vote* line.  
- The requirements document (`requirements/20261209-121846-streamline-voting/requirements.md`) may need the same change; it was not edited.  
- Not seen in a browser: the strip's look at a card's width, its overlap of the card's foot under the last bar, and the Dark scheme.  

2026-12-09 18:39


## TWEAK07 Keep Voting Pill Too Tall  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Is this expected?  
Shown by the red rectangle:  
![alt text](image-6.png) 

### RECOMMENDATION

No, it is not expected; it is a layout fault of this feature.  
The red rectangle is the `Keep voting` button of the Details view.  
Outside the phone layout its row (`.maximized-actions`) is normally hidden; the feature's CSS shows it for this button, but the Details view is a wrapping row of columns, so the row became a narrow column beside the card and the button stretched to the view's full height.  

- `src/public/voting-deck-m3.css`: give that row the view's full width (`flex:0 0 100%`) and centre its content vertically (`align-items:center`), so `Keep voting` is an ordinary button at the right, on a row of its own above the card.  
- Test to write, not run (tests postponed): one case in `tests/client-voting-deck.test.ts` reading the rule.  

2026-12-09 18:39

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/voting-deck-m3.css`: outside the phone layout, the row holding `Keep voting` is `flex:0 0 100%` with `align-items:center`; the `margin-bottom` is gone, the view's own row gap separating it from the card.  
- Tests written: `tests/client-voting-deck.test.ts`, `has a row of its own above the card, where the button keeps its own height`.  
  tests postponed (Run Tests not ticked); not run.  
- Not seen in a browser: this is the same untested layout as before, so please look at it once.  
- Artifacts: none needed; C24 names the button, not its place.  

2026-12-09 18:39


## TWEAK08 Deck Shows Its End Message Too Early  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Is this expected?  
There are more polls when I click Skip.  
![alt text](image-7.png)  

### RECOMMENDATION

No, it is not expected; it is a fault in the deck's style sheet.  
`No more polls to vote on here.` and `Back` are the deck's end block, which the script hides (`hidden`) while a card is shown.  
The rule that hides it, `.voting-deck > [hidden]`, has the same weight as `.voting-deck .deck-end{ display:flex }`, which comes later in the sheet and so wins: the end block is always drawn.  
The same fault would leave `Skip` and `Full view` on screen once the deck really has ended.  

- `src/public/voting-deck-m3.css`: name the three parts in the hiding rule, `.voting-deck > :is(.deck-card, .deck-actions, .deck-end)[hidden]`, which outranks their layout rules.  
- Test to write, not run (tests postponed): one case in `tests/client-voting-deck.test.ts` reading the rule; the existing deck tests check the `hidden` attribute, which a page without layout cannot tell from being drawn.  

2026-12-09 18:48

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/voting-deck-m3.css`: the hiding rule is now `.voting-deck > :is(.deck-card, .deck-actions, .deck-end)[hidden]{ display:none; }`.  
  While a card is shown the end block is not drawn; at the end, the card's place and the `Skip` and `Full view` row are not drawn.  
- Tests written: `tests/client-voting-deck.test.ts`, `stay hidden: the rule that hides them outranks the rules that lay them out`.  
  tests postponed (Run Tests not ticked); not run.  
- Not seen in a browser.  
- Artifacts: none needed; the contract already says the end block shows only when no poll is left.  

2026-12-09 18:48


## TWEAK09 Add Your Own Choice Button Too Wide  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Something that existed before this feature,  
but still needs to be fixed.  

At 1100px and 750px viewports,  
a "Add your own choice" button is too wide.  
![alt text](image-8.png)  

But on phone device:  
the buttons are good:  
![alt text](image-9.png)  

### RECOMMENDATION

In `image-8.png` the two buttons of a grid card's foot do not fit side by side: `Add your own choice` runs under `Show all 16 choices`, which hides its end.  
The foot is two columns, the first allowed to shrink to nothing; the button in it does not shrink, so it spills out of its column.  
In the phone layout the same two buttons fit because their labels are set in the narrower poll-label face (`--crowdpoll-branding-poll-labels-font`); outside it they use the wider labels face.  

- `src/public/pollCard-m3.css`, outside the phone layout, for the grid foot's two buttons:  
  - the poll-label face, as on the phone, so both labels fit a card's width;  
  - `max-width:100%`, so a button can never run under its neighbour, whatever the labels' length.  
- The Details view's buttons are not changed.  
- Test to write, not run (tests postponed): one case in `tests/client-card-foot.test.ts` reading the rule.  

2026-12-09 19:01

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/pollCard-m3.css`: `.card-flip:not(.maximized-card-flip) .card-face .card-foot :is(.add-own-btn, .more-row)` gains `font-family:var(--crowdpoll-branding-poll-labels-font)` and `max-width:100%`, in the block for layouts wider than the phone's.  
- Tests written: `tests/client-card-foot.test.ts`, `take the narrower poll-label face and stay inside their columns, so Add your own choice does not run under Show all`.  
  tests postponed (Run Tests not ticked); not run.  
- Not seen in a browser: that both labels now fit at 1100 px and 750 px is reckoned from the phone layout's widths, not measured;  
  should a pair still not fit, `Add your own choice` is cut at its column's edge and no longer overlapped.  
- Artifacts: none needed; this fault predates the feature.  

2026-12-09 19:01


## TWEAK10 List The Card Foot's Messages  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Enumerate the messages that are rendered in the poll card's foot.  
I will shorten the long messages so that the buttons fit side by side within the poll card's foot.  

The buttons still overlap a bit at certain viewport widths.  
![alt text](image-10.png)

### RECOMMENDATION

Everything a grid card's foot can show, by column, with where each text is written.  
No code is changed by this tweak.  

**Left column** (as wide as its widest line, which is the button as a rule):  

| # | Text | When | Where |
|---|---|---|---|
| L1 | `Add your own choice` (button) | the poll lets voters add choices | `src/public/pollCard.js`, the add-own button |
| L2 | `0 votes`, `1 vote`, `25 votes` | always, on a single-choice poll | `pollCard.js`, `setText` |
| L3 | `0 voters`, `1 voter`, `25 voters` | always, on a multiple-choice poll | `pollCard.js`, `setText` |
| L4 | `Your poll` (after the count; a link with a pencil when you may edit it) | you created the poll, or the tab is Your Polls | `pollCard.js`, `setText` |
| L5 | `3 not yet voted` | an invitation-only poll with invited people who have not voted | `pollCard.js`, `setText` |

**Right column** (as wide as its widest line, so a long line here squeezes the left column):  

| # | Text | When | Where |
|---|---|---|---|
| R1 | `Show all 16 choices` (button) | the card leaves choices out | `pollCard.js`, `showAllRow` |
| R2 | `You voted` | a personal tab lists the poll because you voted | `pollCard.js`, `setText` |
| R3 | `You have been invited` | listed because you were invited | `pollCard.js`, `setText` |
| R4 | `You were sent the Link to this poll` | listed because you opened its link | `pollCard.js`, `setText` |
| R5 | `Following this poll` | listed because you follow it | `pollCard.js`, `setText` |
| R6 | `Your vote is queued. It will be cast ASAP.` | a vote was accepted but not yet counted; takes the place of `You voted` | `src/public/voteClient.js`, `QUEUED_NOTICE` |
| R7 | a refusal's reason (list below) | a vote made by pressing a bar was refused; takes the place of `You voted` | see below |

R2 to R5 are shown wherever the server tells the page why the poll is listed for you (`relations`, read in `src/public/deltaClient.js`), except on Your Polls, which shows none of them.  
Which tabs send those reasons was not checked tab by tab.  
Several of R2 to R5 can show together, one a line.  

**Refusal reasons (R7)**:  

- From the page, `src/public/voteClient.js`:  
  - `Your vote could not be recorded. Please try again.`  
  - `Your vote could not be sent. Check your connection and try again.`  
- From the server, `src/votes/votePath.ts`:  
  - `You have already cast your final vote on this poll.`  
  - `This poll has reached its maximum number of votes.`  
  - `You are not invited to this poll.`  
  - `You have been removed from this poll and cannot vote.`  
  - `That choice is no longer available — please select another Choice.`  
  - `This poll does not allow new choices to be added.`  
  - `Too many votes from your address. Please try again later.`  
  - `Not found`  
- From the server, `src/polls/service.ts`:  
  - `This poll has not started yet.`  
  - `This poll is not open for voting.`  
  - `You have already voted on this poll and cannot change your vote.`  
  - `Select at least one choice.`  
  - `This poll only allows selecting one choice.`  
  - a further reason built from the poll's access rules (the same text the Voting Instructions give for a viewer who may not vote).  

**Not in the grid foot**:  

- `Show all 16 choices · 40%` and `Show fewer choices` are the Details view's labels of R1.  
- The line for an unpublished poll is no longer written in the foot; the Voting Instructions say it.  

**About `image-10.png`**: the right column is as wide as R4, `You were sent the Link to this poll`, the longest line that shows at rest, and what is left for `Add your own choice` is then too narrow.  
Shortening R4 is the change that frees the most room; R3 and R5 are next.  
The refusal reasons are longer still, but they show for a moment only.  

2026-12-09 19:13

### ACCEPTED RECOMMENDATION

The list above is the answer; nothing was changed in the code, the tests or the artifacts.  
No test is written: there is no behaviour to observe.  
The refusal reasons were collected by searching for `VoteError` and may miss a reason raised another way.  

2026-12-09 19:13


## TWEAK11 What Can Show Under The Vote Count  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

What items could be rendered under the <n> Votes text,  
as marked by the red rectangle in the image below:  
![alt text](image-12.png)

### RECOMMENDATION

The red rectangle is the rest of the foot's left column, under the count line.  
The column holds, from the top: the `Add your own choice` button, the count line, and one more line.  
No code is changed by this tweak.  

- **`<n> not yet voted`** (for example `3 not yet voted`) is the only line of its own that the card can write there.  
  It is written when the poll's `totalNotYetVoted` is above zero.  
  On the home page's tabs that number is always zero today: `src/public/deltaClient.js` sets `totalNotYetVoted: 0` on every card it builds, so the line does not appear there.  
  Only a card given the server's full results (`src/polls/service.ts`, where the number is the invited people who have not voted) could show it.  
- **`Your poll`** (with its pencil, a link when you may edit the poll) belongs to the count line itself, at its right end.  
  When the column is too narrow for both, it wraps onto a second line, which is then inside the red rectangle.  
- Nothing else is written there.  
  The line for an unpublished poll once stood above the count; it is now always empty, the Voting Instructions saying it instead.  

The right column's lines (`You voted`, `You were sent the Link to this poll` and the rest of TWEAK10's R2 to R7) never move to the left column.  

2026-12-09 19:27

### ACCEPTED RECOMMENDATION

The answer above is the whole of this tweak; nothing was changed in the code, the tests or the artifacts.  
No test is written: there is no behaviour to observe.  
That `not yet voted` cannot appear on the home page is read from the code, not tried in a browser.  

2026-12-09 19:27


## TWEAK12 Right-Justify Show All In The Foot  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

If both buttons need to be rendered,  
it seems like the issue is that the columns for the buttons,  
and the columns for the text under them  
are required to be the same columns.  

The simple solution is to right justify the `Show all <n> choices` button.

### RECOMMENDATION

Your reading is right: each button is the first item of its text column, so a wide line of text in the right column moves `Show all` leftwards and narrows the room for `Add your own choice`.  

- `src/public/pollCard-m3.css`, outside the phone layout, for a grid card's foot that has both buttons:  
  - the buttons leave their columns and stand on a line of their own at the foot's top: `Add your own choice` at the foot's left edge, `Show all <n> choices` at its right edge;  
  - the two columns of text start under that line, as they do now, and keep their own widths.  
- A foot with one button only is unchanged: the other column's first line still sits beside that button.  
- The phone layout and the Details view are unchanged.  
- Test to write, not run (tests postponed): one case in `tests/client-card-foot.test.ts` reading the rules.  

2026-12-09 19:38

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/pollCard-m3.css`, in the block for layouts wider than the phone's: with `.has-add-own.has-show-all`, the foot is the positioning box and keeps the buttons' height plus 4 px free at its top;  
  both buttons are placed there, `Add your own choice` at `left:0` and `Show all` at `right:0`.  
- Tests written: `tests/client-card-foot.test.ts`, `puts the buttons on a line of their own, Add your own choice at the left and Show all at the right, apart from the text's columns`.  
  tests postponed (Run Tests not ticked); not run.  
- Not seen in a browser.  
  The two buttons can still meet if their labels together are wider than the foot; with TWEAK09's narrower face that should not happen at a card's width, but it was not measured.  
- Artifacts: none needed.  

2026-12-09 19:38


## TWEAK13 Shorter Foot Texts  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Change the footer text:  
`You were sent the Link to this poll`
to:  
`You opened the Link to this poll`   
and don't render the Share icon before it.  

Change the footer text:
`Your vote is queued. It will be cast ASAP.`  
to:  
`Your vote will be cast ASAP.`  

### RECOMMENDATION

Both texts are changed as written.  

- `src/public/pollCard.js`: the reason reads `You opened the Link to this poll`, with no Share icon before it.  
  Without its icon the line starts with the foot's ordinary bullet, as any line without an icon does.  
  `Link` stays underlined and still opens Share.  
- `src/public/index.html`: the `foot-share` symbol, which nothing else uses, is removed.  
- `src/public/voteClient.js`: the notice reads `Your vote will be cast ASAP.`.  
- `README.md`: the sentence that quotes the reason.  
- Tests to update, not run (tests postponed): the cases of `tests/client-card-foot.test.ts` that quote either text or expect the icon.  

2026-12-09 19:48

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/pollCard.js`: `linked` is `You opened the Link to this poll`, without `icon` and `iconIsBullet`.  
- `src/public/index.html`: `<symbol id="foot-share">` and its comment removed.  
- `src/public/voteClient.js`: `QUEUED_NOTICE` is `Your vote will be cast ASAP.`.  
- `README.md`: the quoted reason.  
- Tests updated in `tests/client-card-foot.test.ts`: seven expectations in six cases (the reasons' wording and icons, the sprite's symbols, the Share button, the underlined `Link`, the queued notice), one case renamed.  
  tests postponed (Run Tests not ticked); not run.  
- Not seen in a browser.  
- Artifacts: none needed; no contract of this feature quotes either text.  

2026-12-09 19:48


## TWEAK14 Deck Buttons Above The Card  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

When cycling through Poll Cards,  
the "Skip" and "Full View" buttons 
are are rendered out of view at the botton:  
![alt text](image-13.png)  

The new requirements is to render them above the card  
as shown in the rough mockup:  
![alt text](image-14.png)  

### RECOMMENDATION

Put `Skip` and `Full view` above the deck's card, centred, as in `image-14.png`.  

- `src/public/index.html`: in the deck's template, the buttons' row moves before the card's place.  
  Moving it in the page, not only on screen, keeps the keyboard's order the same as what is seen: `Skip`, `Full view`, then the card.  
- `src/public/voting-deck-m3.css`: no rule changes (the deck is a centred column with a 16 px gap); only its opening comment.  
- The end block (`No more polls to vote on here.`, `Back`) stays where it is.  
- `contracts/ui.md`: the line that places the buttons under the card.  
- Test to write, not run (tests postponed): one case in `tests/client-voting-deck.test.ts` reading the template's order.  

2026-12-09 20:26

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/index.html`: `.deck-actions` now precedes `.deck-card` in `#votingDeckTemplate`.  
- `src/public/voting-deck-m3.css`: the opening comment.  
- Tests written: `tests/client-voting-deck.test.ts`, `come before the card, in the page and so in the tab order, where a long card cannot push them out of view`.  
  tests postponed (Run Tests not ticked); not run.  
- Artifacts: `contracts/ui.md`, the deck's element line.  
- Not seen in a browser.  
  The slide-in of each new card and the 3-second advance are untouched.  

2026-12-09 20:26


## TWEAK15 New Voting Instructions Button Icon  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Update the icon  
? on the Poll Card, that shows the Voting Instructions  
to:  
![alt text](image-16.png)  

with color  
--crowdpoll-green-100-percent

The height will be greater than the other icons.  
Make the ballot box part the height of the other icons.  
Align the bottom of the icon with the bottom of the other icons.

### RECOMMENDATION

Replace the face of the card's Voting Instructions button with the icon of `image-16.png`: a ballot box with a ballot going in, and a question in a tilted speech bubble above its right.  
The image is 64 by 43 pixels, too small to use as it is, so the icon is redrawn as an SVG in the same proportions.  

- `src/public/pollCard.js`: a new `VOTING_HELP_ICON` (`svg.voting-help-icon`, `viewBox="0 0 64 43"`) on both faces' buttons.  
  The question mark shown elsewhere (the instructions box, the notes' prefix, the panels) is not changed.  
- `src/public/pollCard-m3.css` and `src/public/phone-card-m3.css`:  
  - colour `--crowdpoll-green-100-percent`; the question in the bubble is drawn in the head's colour, so it reads as cut out;  
  - the ballot box (the lower 28.4 of the 43 units) is as tall as the other head icons, 22 px, and 28 px in the phone layout, so the whole icon is about 33 by 50 px (42 by 63 px on the phone);  
  - its bottom is on the other icons' bottom line, the question rising above it;  
  - the button, and the room the subtitle keeps clear of it, are wider by what the icon is wider (about 28 px; 35 px on the phone).  
- Contrast: `--crowdpoll-green-100-percent` is the value of `--crowdpoll-color-control`, whose pair with `--card-head-background` is already Required at 3:1 in both schemes; no table row is added.  
- Tests to update, not run (tests postponed): the two cases of `tests/client-voting-instruction-float.test.ts` that describe the button's face and its sizing rules.  

2026-12-09 21:10

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/pollCard.js`: `VOTING_HELP_ICON`, used by both `button.instruction-help-btn` of the card's template.  
- `src/public/pollCard-m3.css`:  
  - `--help-box-height` (22 px) and, from it, `--help-icon-height`, `--help-icon-width` and `--help-icon-extra` on `.card-face`;  
  - the button's width and colour, and the icon's size and its lift onto the other icons' bottom line;  
  - the four subtitle `padding-right` rules add `--help-icon-extra`.  
- `src/public/phone-card-m3.css`: `--help-box-height:28px`, the button's width, and its four subtitle `padding-right` rules.  
- Tests updated in `tests/client-voting-instruction-float.test.ts`: the button's face is `svg.voting-help-icon`; the sizing rules.  
  tests postponed (Run Tests not ticked); not run.  
- Seen: the icon alone, drawn large by a headless browser, green on the head's yellow; it matches the image's shapes.  
- Not seen: the icon on a card.  
  Three things to look at there: the question rises about 11 px above the other icons (14 px on the phone) and may meet the end of a title's second line; the subtitle has that much less width; and the one-column layout (`single-column-m3.css`), whose head icons are 24 px apart, was not adjusted.  
- Artifacts: none needed; the contract names the button, not its drawing.  

2026-12-09 21:10


## TWEAK16 Bubble Tail And Icon At The Row's End  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I edited the mockup slightly:  
![alt text](image-17.png)  

Ensure that the arrow out of the speech bubble is pointing more to the left as shown in the mockup.  

Then make the icon the right-most one on the 2nd row of icons.

### RECOMMENDATION

Two changes to the Voting Instructions button of TWEAK15.  

- The bubble, `src/public/pollCard.js` (`VOTING_HELP_ICON`):  
  - its tail leaves the bubble's lower left corner and points down and to the left, towards the ballot box, as in `image-17.png`;  
  - enlarging the mockup also shows the bubble tilted up to the right, where TWEAK15 drew it tilted down to the right; the tilt is corrected with it.  
- Its place, `src/public/pollCard-m3.css`:  
  - the button is the outermost (right-most) of the subtitle's row;  
  - Edit, Share and Follow keep their order and stand further in by the button's width.  
  The subtitle keeps the same room clear, the row's icons being as wide together as before.  
- The phone layout follows from the same rules.  
- Test to update, not run (tests postponed): the sizing case of `tests/client-voting-instruction-float.test.ts` also expects the two placing rules and the bubble's path.  

2026-12-09 21:19

### ACCEPTED RECOMMENDATION

Applied as recommended.  

- `src/public/pollCard.js`: the bubble is `rotate(-14 46 17)` and its path has the tail at the lower left corner.  
- `src/public/pollCard-m3.css`:  
  - `.card-face .poll-title-row .instruction-help-btn{ right:var(--head-icon-right); }`;  
  - on a card that shows the button, `.bookmark-btn`, `.share-btn` and `.edit-poll-link` are moved in with `translate`, by `--head-icon-step` plus `--help-icon-extra`.  
- Tests updated: `tests/client-voting-instruction-float.test.ts`, the sizing case.  
  tests postponed (Run Tests not ticked); not run.  
- Seen: the icon alone, drawn large by a headless browser; the tilt and the tail's direction match the mockup, the tail a little larger than the mockup's.  
- Not seen: the row on a card, in either layout.  
  `translate` moves the three icons without changing their own `right` rules; a tooltip or focus ring follows the icon.  
- Artifacts: none needed.  

2026-12-09 21:19


## TWEAK17 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK18 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  
