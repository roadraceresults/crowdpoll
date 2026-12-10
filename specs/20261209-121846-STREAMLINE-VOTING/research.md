# Research: Streamlined Voting

Feature: `specs/20261209-121846-STREAMLINE-VOTING/spec.md`. Every decision below was read from the code on branch
`easy-voting` (HEAD `11274d8`). Line numbers are from `src/public/pollCard.js` unless another file is named; they are
where the code was on that commit. The web research behind the product decisions (RS1–RS8) is in
`requirements/20261209-121846-streamline-voting/requirements-report.md` and is not repeated here.

## R1. The vote gesture is decided by one function

- **Decision**: a function in `pollCard.js`, `voteGesture(poll)`, returns `'tap'` for a `Single-Choice Poll` that is a
  `Dynamic-Vote Poll`, and `'select'` for every other poll. The front list's click and key handlers (2901–2929) ask it
  and call either the new `castTap(choiceId)` (R2) or the existing `openBallot(choiceId)` (R4).
- **Rationale**: the rule is stated once, and both stored enumerations are compared verbatim, as the code does today
  (1217, 1240). There are only two vote rules in the code (`Dynamic-Vote Poll`, `Final-Vote Poll`), so "may be
  changed" and "may be removed" are the same polls.
- **Alternatives**: a per-poll setting to turn one-tap voting off (not asked for; spec Assumptions).

## R2. A one-tap vote: mark at once, send through the queue, settle on the answer

- **Decision**: `castTap(choiceId)`:
  1. runs the checks `openBallot` runs today (`requireSignIn`, editing, blocked reason; 3028–3036);
  2. remembers the voter's choices before the tap (`recordedChoiceIds()`);
  3. sets the card's own choices to the new ones and re-renders the front, so the bar is marked in the same task as the
     click (FR-011);
  4. hands the vote to `VoteClient.enqueue` (R7);
  5. on success calls `opts.onVoted(pid, outcome)`, as `castSelection` does (3174), which applies the counts and the
     voter's choices to every tab's copy (`applyVote`, `tabs.js` 1350–1369), then shows the message (R6);
  6. on refusal puts the earlier choices back, re-renders, and writes the reason in the front's notice line
     (`showVoteNotice`, 3241).
  The new choices are `[choiceId]`, or `[]` when `choiceId` is the voter's one recorded choice (spec FR-003a).
- **Rationale**: the counts are the server's (`choiceCounts` in the vote response), so they move when the answer
  arrives (FR-012); only the mark is drawn ahead of it. Nothing about the vote route changes: an empty list on a
  Dynamic-Vote poll where the voter holds a vote is already a removal (`src/polls/service.ts` 489–492).
- **Alternatives**: moving the counts optimistically too (a guess the server would then correct, visibly); a separate
  "Remove my vote" control (rejected in clarification).

## R3. The front marks the voter's own choices

- **Decision**: `renderPollResults` (726, rows built at 857–885) gives each row of the voter's choices the class
  `is-mine` and a check-mark element (`.result-mark`, an inline SVG in `currentColor`). On a votable multiple-choice
  poll every row carries a square box (`.result-box`), ticked on the voter's choices. A single-choice poll's rows carry
  nothing before the vote.
- **Rationale**: the front has no per-row mark today; "You voted" is only a line of the foot (1886–1891). The mark is a
  shape, so it does not rest on colour (FR-012, FR-024). `aria-label` of a votable row becomes
  `Vote: <label>` / `Your vote: <label>. Press to remove.` (set in `syncVotableBars`, 2303–2319).
- **Alternatives**: a border or tint only (colour alone, and the bar colours are frozen by `COLOR-CONTRAST.md`).

## R4. "Select, then Cast" keeps the card's ballot face

- **Decision**: on a `'select'` poll a tap on a bar calls `openBallot(choiceId)`, which flips the same card to its
  ballot with that choice ticked, as it does today when every choice is in view. Two things change:
  - the tapped bar's choice is always selected: the line `resultsHideChoices() ? null : barChoiceId` (3027) goes
    (FR-004);
  - the hold after a vote (`ballotHeldUntil`, 3037 and 3237) goes, because the queue of R7 takes its place (FR-018).
  The ballot still opens in the maximized view only when its rows do not fit the card (`ballotOpensMaximized`, 1594),
  and Cast still returns to the grid from there (`castReturnsToGrid`, 3125 and 3200).
- **Rationale**: the spec asks that the bar be selected "on the card" with a Cast button "on the card", in the same
  view (FR-006, FR-002). The flip is the same card in the same place. The requirement text of UA1 says "on the card's
  front"; drawing selection, Cast and Cancel a second time on the front would duplicate the ballot face, its discard
  question (`confirmLeave`, 3107) and its phone Submit bar (`#voteBar`), against Principles II and III. This is the one
  place where the plan reads the requirement by its intent, not its letter.
- **Alternatives**: a selection mode on the front (duplicate of the ballot); removing the ballot face altogether (a
  rewrite of a third of `pollCard.js`, out of scope).

## R5. The ballot's marks: square for several, round for one

- **Decision**: `renderVotingOptions` (1377–1476) draws `span.vote-radio` for every poll. It gains the class
  `vote-radio--box` on a multiple-choice poll, styled square; a single-choice (Final-Vote) ballot keeps the round mark.
- **Rationale**: FR-024 and the NN/g convention (round for one, square for several). There is no real `<input>`, so the
  shape is CSS only.

## R6. The vote's message: the snackbar gains actions

- **Decision**: `SharePoll.snackbar(message, options)` (`sharePoll.js` 12–24) accepts
  `options.actions` (`[{ label, onPress }]`) and `options.duration`. With actions the bar holds a text span and one
  text button per action, lasts 6000 ms, and takes pointer events; without options it behaves exactly as today
  (3000 ms). A new message replaces the one shown, with its timer and its actions. `role="status"` stays, so the text is
  announced; the buttons are ordinary buttons after it. A vote's message always passes `duration: 6000`, so it lasts
  6 seconds on a Final-Vote poll too, where it has no action.
  - After a vote: `You voted for "X"` (every choice of a multiple-choice vote, joined as `votedForParts` joins them,
    1263), with **Undo** on a Dynamic-Vote poll and **Keep voting** where R12 offers it.
  - After a removal: `Your vote was removed.`, with **Undo**.
  - After Undo: `Your vote was restored.` or `Your vote was removed.`, with no action.
- **Rationale**: one snackbar element exists per page and every caller already goes through this function. The card's
  own `showVoteNotice` keeps the queued notice (`VoteClient.QUEUED_NOTICE`) and refusals.
- **Alternatives**: a second snackbar component (two bars to stack and to style); the hourglass variant of `app.js`
  (784), which is a timed notice without actions.

## R7. Votes wait in the page instead of being refused

- **Decision**: `voteClient.js` gains `enqueue(pid, choiceIds)`, returning the same promise shape as `submit`, and
  `pending()` (the number waiting or in flight).
  - The queue is first-in first-out across polls; a second entry for a poll still waiting replaces the first, whose
    promise resolves as `{ ok: false, replaced: true }` (FR-019).
  - One vote is in flight at a time. Before each send the queue waits until `nextAllowedAt` (set from the response's
    `nextRefreshMs`, as today), then calls the existing `submit`, which keeps its one retry after a 429 or 503.
  - `castTap`, `castSelection` (3157) and Undo all use `enqueue`; the refusal "Please wait a moment before voting
    again." (3165) goes.
  - `hasUnsavedChoices()` (the card handle) and `syncLeavePrompt` (3352) also count the card's waiting vote, so
    `beforeunload` asks (FR-021).
- **Rationale**: the server's vote floor is a token bucket of one token per `ENV_MIN_VOTE_REFRESH_INTERVAL`
  (2000 ms; `src/config.ts` 375–386, `src/load/floors.ts` 36–56), and votes are the one floor the fleet never stretches.
  Waiting in the page respects it exactly (FR-020) and the voter never sees the wait. The deck's 3 seconds between polls
  is longer than the floor, so a deck voter never queues.
- **Alternatives**: raising the vote burst on the server (a load decision outside this feature, and FR-020 forbids
  it); sending at once and retrying on 429 (every fast vote would cost two requests).

## R8. Undo

- **Decision**: the message's Undo calls `VoteClient.enqueue(pid, before)`, where `before` is what R2 remembered, marks
  the card at once and settles as R2 does. It is offered only on Dynamic-Vote polls. In the deck it also cancels the
  advance (R13).
- **Rationale**: an ordinary vote or removal through the same route, so `vote_history` and the line-graph tally record
  both (FR-016) with no server change. Voting the same choices again is accepted on a Dynamic poll (no no-op check in
  `castVote`).

## R9. A scroll is not a tap

- **Decision**: no new guard. The gesture stays on the `click` event of `.result-row`.
- **Rationale**: browsers do not fire `click` for a touch that scrolled the page; FR-010 is met by the event already in
  use. The existing 4 px guard (2551–2559) is for the instruction float's own drag, not for rows.
- **Alternatives**: casting on `pointerup` or `touchend` (would need its own scroll guard, and would fire before the
  browser's own tap decision).

## R10. Pressable bars are at least 44 px on touch devices

- **Decision**: `tokenBarLayout` and `phoneBarLayout` (410) return a bar height of at least 44 for the front of a card
  whose bars are votable, when `isTouchOnly()` (1067) is true. `PHONE_GRID_VOTE_ROW_HEIGHT` (30) becomes 44;
  `PHONE_VOTE_ROW_HEIGHT` (40, the maximized ballot) becomes 44.
- **Rationale**: FR-023. On a phone the number of bars is a count (`COMPACT_LIMITS`, 6), not a fit, so cards there grow
  a little; above phones `barsThatFit` (415) shows fewer bars and the rest stay behind "Show all n choices".
  That button keeps what it does today: it opens the maximized view on its results face (`requestMaximize`), never a
  ballot; a grid card does not grow in place. In the maximized view of a tap poll the Vote tab is hidden, because the
  bars vote there.
- **Alternatives**: transparent tap borders around thin bars (removed by TWEAK198 for good reason: rows overlapped).

## R11. Voting Instructions: standing sentences and the (?) button

- **Decision**:
  - A new `standingInstructionSentences(poll, viewer)` returns only the sentences FR-027 keeps: `Log in to vote.`; the
    viewer's `blockedReason`; `After voting you may not change your vote.` on a Final-Vote poll the viewer may still
    vote in; and the owner's unpublished line (`unpublishedSentence`, 1179).
  - On a card that is not maximized, `syncVotingInstruction` (2430) writes those into the two `.voting-instruction`
    boxes (front and ballot) and hides a box with none. Read more is not needed for one or two sentences and is not
    drawn there.
  - A new button `.instruction-help-btn` ((?) icon, `aria-label="Voting Instructions"`) sits in the card's head beside
    the existing actions. It opens the existing floating panel (`openInstructionFloat`, 2664), which keeps showing the
    full `votingInstructionSentences`.
  - The maximized view's panel (`.maximized-instruction`) is unchanged (FR-029).
  - `votingHowLine` (1209) is reworded for the two gestures: "Tap a Choice to vote. Tap it again to remove your vote."
    for `'tap'` polls, and the select-then-Cast wording for the others. The `'hidden'` place (1239) goes, since a bar
    now always acts on its own choice.
- **Rationale**: the float, its close button and its outside-press handling exist (TWEAK86); only its trigger changes.
  `devScripts/generateVotingInstructions.ts` prints whatever `votingInstructionRuns` returns, so
  `devScripts/VOTING-INSTRUCTIONS.md` is regenerated, not hand-edited.
- **Alternatives**: one page-level help button (the dates and who-may-vote sentences differ per poll).

## R12. The first-vote hint and `everVoted`

- **Decision**:
  - **Server**: `GET /api/me` (`src/routes/api.ts` 881–922) adds `everVoted: boolean`, true when the account has any
    row in `votes`. A removed vote leaves its row with empty `choice_ids`, so the answer stays true. The lookup is one
    `EXISTS` by email; `votes` has the primary key `(poll_id, email)` and no index that starts with `email`, so a
    migration adds `votes_email` on `("email")`. The `Profile` schema of `postman/openapi.json` gains the field.
  - **Client**: `Session` (`app.js` 184–195) exposes the field with the snapshot. `tabs.js` asks the shown grid for the
    first card whose `mayVote()` is true and calls a new handle method `setHint(true)` on it, when the session says
    `everVoted === false` and the hint was not closed on this page. `applyVote` sets a page flag at the first
    successful vote, which removes the hint for the rest of the page's life; the next page load reads `true` from the
    server (the batch writer lands the row within about a second).
  - The hint is `.first-vote-hint` inside the card, above the bars: "Tap a choice to vote" or "Click a choice to vote"
    by `isTouchOnly()`, with a close button. A guest has no session, so no hint (FR-034).
- **Rationale**: the developer chose the account over browser storage (UA4 B), so `privacy.html` and
  `tests/cookie-use-list.test.ts` are untouched. `/api/me` is the one request every page load already makes.
- **Alternatives**: the cache set `voted:<sessionId>` (only loaded after a first vote attempt, and it forgets removed
  votes); `user_polls` rows with relation `voted` (deleted on removal).

## R13. The voting deck

- **Decision**: a new client script `src/public/votingDeck.js` (`window.VotingDeck`) and a stylesheet
  `voting-deck-m3.css`, with a `<template id="votingDeck">` in `index.html`.
  - **Opening**: `VotingDeck.open({ controller, afterPid })`. The list is built once from `controller.state.order`,
    starting after `afterPid` and wrapping round, keeping the polls whose detail (`DeltaClient.toPollDetail`) is open,
    published, votable by the viewer and has no `myChoiceIds`. `VotingDeck.wouldHold(controller, afterPid)` answers
    whether that list is non-empty, for the Keep voting buttons (FR-036).
  - **Where Keep voting appears**: as a snackbar action after a vote cast outside the deck, and as a button among the
    maximized view's actions (`.maximized-actions`, `tabs.js` 475). The deck always takes the controller of
    the tab the maximized view sits over, so a linked poll needs no special case. `applyPollPage` (`tabs.js` 1590)
    maximizes a poll over Trending for a guest only, and a guest cannot vote, so no Keep voting is offered there; how
    a logged-in visitor's linked poll (`?PID=`) is mounted was not read and is to be confirmed in implementation.
  - **The view**: the deck element takes the grid's place under the tab bar (the grid and the maximized view are
    hidden while it is open). It mounts one card at a time with `PollCard.mount`, with a new option `deck: true`: the
    card lists every choice, draws no Share, Follow or Live Results button, and has no maximized panels. The card keeps
    its Read Me notes button and the (?) of R11. Under the card the deck draws **Skip** and **Full view**.
  - **Voting** is the card's own (R1–R8); the deck passes `onVoted`, which calls the controller's `applyVote` and then
    starts the advance.
  - **Two card options carry the wiring**: `voteMessageActions(pid)` returns the extra actions of the vote's message
    (`tabs.js` returns Keep voting from it), and `onVoteUndone(pid)` tells the deck that Undo was pressed.
  - **The first-vote hint** (R12) goes on the deck's card while the deck is open, and on the maximized card while a
    votable poll is maximized.
  - **Advance**: 3000 ms after the outcome. `pointermove`, `pointerdown`, `touchstart` and `keydown` on the deck card
    restart it; an open float (`.voting-instruction-float`, the notes float, the add-your-own float) holds it until it
    closes; Undo and Full view cancel it. While a result is shown Skip reads **Next**.
  - **Full view** calls the origin grid's `maximize(pid)`; the deck hides, and shows the same poll again when that
    view is restored.
  - **History**: opening pushes one history step (`history.state.votingDeck`), exactly as the maximized view pushes
    `maximizedPid` (`tabs.js` 203–206); Back, Escape and the end screen's button go through `window.SiteBack`, and
    `popstate` closes the deck. A select-poll's uncast selection asks `confirmLeave()` first.
  - **End**: "No more polls to vote on here." with a Back button.
  - **Motion**: the incoming card slides in only under `prefers-reduced-motion: no-preference`.
- **Rationale**: the card already knows how to draw and vote one poll; the deck is only a sequencer around it, so it
  stays a small script with one purpose. Reusing the maximized view itself was rejected in clarification (its panels
  compete with the choices).
- **Alternatives**: `cardDialog.js` (a modal over the page, built for `/manage`; the deck is a view, and the header and
  tab bar stay usable); a new home tab (it would need a `TAB_NAMES` entry and an address, for a transient view).

## R14. Bars move for reduced-motion visitors too

- **Decision**: the width transition of `.result-fill` stays on under `prefers-reduced-motion: reduce`; if a sheet
  switches it off there, that rule is narrowed to leave the fill's width alone.
- **Rationale**: FR-012 (accepted in RS8 A): the movement is the feedback, and a width change is not the kind of motion
  the preference guards against. To be confirmed in the sheet during implementation; today's value was not read.

## R15. What does not change

- The vote route, the queue and its batch writer, the floors, counters and the line-graph tally.
- Login: `requireSignIn` (2726) still sends a guest to `/login`.
- `confirmLeave`, `DiscardDialog`, `window.SiteBack` and the phone Submit bar `#voteBar`.
- The Search tab (`showVote: false`), closed polls, `/manage` and `/admin`.
- `privacy.html`: no cookie and no storage key is added.

## R16. Tests and documents that follow

- **Changed**: `client-voting-instruction.test.ts`, `client-voting-instruction-float.test.ts`,
  `voting-instructions-script.test.ts`, `client-remove-vote.test.ts`, `client-card-foot.test.ts`,
  `client-phone-card.test.ts`, `client-maximized.test.ts`, `client-discard-choices.test.ts`, `profile.test.ts`,
  `m3-assets.test.ts` (`LAYER_ORDER` gains `voting-deck-m3.css`), `tests/helpers/browser.ts` (default scripts gain
  `votingDeck.js`).
- **New**: `client-tap-vote.test.ts`, `client-vote-queue.test.ts`, `client-vote-snackbar.test.ts`,
  `client-first-vote-hint.test.ts`, `client-voting-deck.test.ts`, `ever-voted.test.ts`.
- **Documents**: `README.md` (voting, the instructions, the deck), `ARCHITECTURE.md` (the vote path's page queue,
  `everVoted`), `devScripts/VOTING-INSTRUCTIONS.md` (regenerated), `postman/openapi.json` (`Profile.everVoted`),
  `CLAUDE_COMPLETE.md` as the earlier features did.
- The build transforms a new top-level client file by itself; `votingDeck.js` must not depend on its own internal names
  at run time.
