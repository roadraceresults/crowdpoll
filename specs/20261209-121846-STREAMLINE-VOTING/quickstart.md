# Quickstart: Streamlined Voting

How to check the feature once it is built. Contract items are in [contracts/ui.md](contracts/ui.md) and
[contracts/api.md](contracts/api.md); state and rules in [data-model.md](data-model.md).

## Automated

```
npx tsc --noEmit
npx vitest run tests/client-tap-vote.test.ts tests/client-vote-queue.test.ts tests/client-vote-snackbar.test.ts
npx vitest run tests/client-first-vote-hint.test.ts tests/client-voting-deck.test.ts tests/ever-voted.test.ts
npx vitest run tests/client-voting-instruction.test.ts tests/client-voting-instruction-float.test.ts tests/voting-instructions-script.test.ts
npm test
npm run voting-instructions   # regenerates devScripts/VOTING-INSTRUCTIONS.md; commit the result
```

Expected: every suite passes; `tests/cookie-use-list.test.ts` passes without a change to `privacy.html`.

## By hand

Start the site as usual (`devScripts/launch-dev.ps1`). Use two accounts: one that has voted before, one new. Have at
least these polls open on one tab: a single-choice Dynamic-Vote poll with 4 choices, one with 15 choices, a
multiple-choice poll, a single-choice Final-Vote poll.

1. **One tap (C1, C3, C5, C11–C15).** At 1280 × 800, as the account that has voted:
   - Click a bar of the 4-choice poll: the bar is ticked at once, the bars move, `You voted for "…"` appears with Undo,
     and the page did not move.
   - Press Undo: the vote is gone and the message says so.
   - Click a bar, then another: the vote changes. Click your own bar: `Your vote was removed.` with Undo.
   - On the 15-choice poll, click a visible bar while others are hidden: that bar is voted.
2. **Select and cast (C2, C8, C12).**
   - Click a bar of the multiple-choice poll: the card turns to its ballot with that square box ticked; tick another;
     Cast. Both are marked on the front and the message names both.
   - On the Final-Vote poll the card shows "After voting you may not change your vote."; click a bar, Cast: the message
     has no Undo.
   - Start a selection and press Back: "Discard…?" asks.
3. **Fast voting (C16–C18).** Click bars on four different tap polls within two seconds: all four are ticked at once,
   the counts follow one by one about two seconds apart, and no "wait" message appears. Reload during it: the browser
   asks before leaving.
4. **Refusal (C6).** Close a poll in another window, then click its bar in the first: the tick goes and the card says
   why.
5. **Phone (C9).** In a 390 × 844 touch emulation: every votable bar is at least 44 px high; scrolling the list with a
   finger on a bar casts nothing; a tap does.
6. **Instructions (C19–C22).** No card of the grid shows the instruction paragraph. (?) opens the full text; Escape
   closes it. Log out: votable cards say "Log in to vote.". The maximized view still shows its instructions panel.
7. **Hint (C23, API).** As the new account: exactly one card shows "Click a choice to vote" (or "Tap…" on the phone
   emulation). Close it and reload: it is back. Vote: it is gone, and stays gone after a reload and in another browser.
   `GET /api/me` shows `"everVoted": true`.
8. **Deck (C24–C35).**
   - Vote on a card: the message offers Keep voting. Press it: one poll is shown with Skip and Full view, without
     Share, Follow or the line graph.
   - Vote: after 3 seconds the next poll arrives. Vote again and keep moving the mouse over the card: it waits, and
     moves on 3 seconds after you stop. Vote and press Undo: it stays.
   - Press Skip twice, open Full view and go Back: the deck is on the same poll.
   - Go through to the end: "No more polls to vote on here." and Back returns to the grid, whose cards show your votes.
   - Maximize a poll from the grid: Keep voting is among its actions. Follow a shared poll link while logged in:
     the poll opens maximized, and Keep voting is there too.
   - With "reduce motion" on in the system settings: the next poll appears without sliding; the bars still move.
9. **Keyboard.** Tab to a bar, press Enter: it votes as a click does; the message's Undo is reachable by Tab.
