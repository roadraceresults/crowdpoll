# Data Model: Streamlined Voting

No table and no column is added. One index is added, one field joins an existing response, and the rest is page state
that lives only while the page is open.

## Server

| Item | Kind | Definition |
|---|---|---|
| `votes_email` | index (new migration) | on `votes ("email")`; serves the `EXISTS` below. `votes` keeps its primary key `(poll_id, email)`. |
| `everVoted` | derived boolean on `GET /api/me` | `EXISTS (SELECT 1 FROM votes WHERE email = <the account's vote email>)`. True also after a vote was removed (the row stays, with empty `choice_ids`). Never stored. Absent for a guest (the body is `null`). |

The email value is the one `castVote` records votes under (`src/votes/votePath.ts`).

## Page state (browser, never stored)

| State | Owner | Shape | Life |
|---|---|---|---|
| Vote queue | `voteClient.js` | ordered entries `{ pid, choiceIds, resolve }`, at most one per `pid`; `nextAllowedAt` (existing) | until sent or the page closes |
| Choices before a tap | the card (`pollCard.js`) | `string[]` of choice ids | until the vote settles; then held by the snackbar's Undo for 6 s |
| First-vote hint | `tabs.js` | `everVoted` from the session snapshot; `hintClosed: boolean`; `votedThisPage: boolean` | the page |
| Voting deck | `votingDeck.js` | `{ controller, pids: string[], position: number, advanceTimer, resumeAfterFullView: boolean }` | while the deck is open |
| History step | `history.state` | `votingDeck: true`, beside the existing `maximizedPid` | the history entry |

## Rules

- **Vote gesture**: `'tap'` when `choiceMode === 'Single-Choice Poll'` and `voteMutability === 'Dynamic-Vote Poll'`;
  otherwise `'select'`.
- **A tap's new choices**: `[choiceId]`, or `[]` when `choiceId` is the voter's only recorded choice.
- **Queue**: first in, first out; an entry for a `pid` already waiting replaces it; one request in flight; a send waits
  for `nextAllowedAt`.
- **Deck list**: the controller's `order`, rotated to start after the opening poll, filtered to polls that are `OPEN`,
  published, votable by the viewer, and without `myChoiceIds`. Built once at opening; a skipped or voted poll is passed
  by advancing `position`, never re-inserted.

## State transitions of a card

```text
Results --tap ('tap' poll)--> Marked (waiting or in flight) --200--> Voted (message, Undo 6 s)
                                         |--refused--> Results (earlier choices, reason shown)
Results --tap ('select' poll)--> Ballot (choice ticked) --Cast--> Marked --> Voted
                                         |--leave--> confirmLeave --> Results
Voted --tap own bar ('tap' poll)--> Marked (removal) --> Results
Voted --Undo--> Marked (earlier choices) --> Results or Voted
```
