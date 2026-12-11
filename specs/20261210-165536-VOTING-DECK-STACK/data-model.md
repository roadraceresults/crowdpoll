# Data Model: Voting Deck Stack

The feature stores nothing: no table, column, index, cookie or browser storage key. Its only data is the deck's state
in the page, which lives from Keep Voting to the deck's closing.

## Deck state (in `votingDeck.js`, one object while the deck is open)

| Field | Type | Meaning |
|---|---|---|
| `options` | object | What `tabs.js` passed to `open`: `controller`, `grid`, `cardOpts`, `onVoted`, `onChange`, `onFullView`, `onLeave`. Unchanged. |
| `queue` | poll id[] | The polls still to show, in order. `queue[0]` is the top card; `queue[1..3]` are the under-cards. Replaces `pids` and `position`. |
| `el` | element | The deck's root, `#votingDeck`. |
| `card` | PollCard handle or null | The mounted top card. `VotingDeck.card()` returns it. |
| `voted` | boolean | The top card's poll holds the voter's vote. Chooses spin or flip. |
| `advancing` | boolean | A vote's Advance time is running or held. |
| `timer` | timer id or null | The Advance time's timer. |
| `undone` | boolean | The next `onVoted` is the answer to an Undo, so it must not start the advance. |
| `leaving` | boolean | A card is spinning, flipping or fading; the stack is `inert`. |
| `leaveTimer` | timer id or null | Ends the leaving animation. |
| `incoming` | `{ holder, card }` or null | The poll taking the top, mounted under the leaving card until it ends. |
| `watcher` | MutationObserver or null | Sees the top card's panels open and close. |
| `sizer` | ResizeObserver or null | Follows the ruler. |
| `hidden` | boolean | The deck stepped aside for the full view. |
| `votedBeforeFullView` | boolean | Whether the top card's poll held a vote when the full view opened. |

## Rules

- `queue` is built once, by `listAfter(controller, afterPid)`, as today.
- A poll leaves `queue` when its card leaves (vote or discard), or, for `queue[1..]`, when a refresh shows it no longer
  qualifies. It is never added back.
- A press on the under-card of poll *p*: `queue = [p, ...queue.slice(1).filter(not p)]` once the top card has left.
- The deck closes itself, through `options.onLeave`, when `queue` is empty after a card has left.

## State transitions of the top card

```text
resting ──vote answered──▶ advancing ──Advance time, no hold──▶ leaving(spin) ──Spin duration──▶ gone
   ▲                          │  │
   │◀──Undo / vote removed────┘  └──activity: restart; open panel: hold
   │
   ├──under-card pressed (no vote held, confirmLeave ok)──▶ leaving(flip) ──Flip duration──▶ gone
   └──full view opened──▶ hidden ──returned, voted there──▶ advancing
                                 └──returned, not voted──▶ resting

advancing ──under-card pressed──▶ leaving(spin)
gone ──queue not empty──▶ next poll resting      gone ──queue empty──▶ deck closes
```

Under reduced motion `leaving(spin)` and `leaving(flip)` are both a 200 ms fade.

## Constants

| Name | Initial value | Governs |
|---|---|---|
| `ADVANCE_MS` | 3000 | The wait after a vote's answer, and the vote message's duration in the deck |
| `SPIN_MS` | 2000 | A voted card's leaving |
| `FLIP_MS` | 1000 | A passed-over card's leaving |
| `REDUCED_FADE_MS` | 200 | Either leaving, under reduced motion |
| `STACK_SIZE` | 4 | Cards on screen; any larger number lays out the same way |

## CSS custom properties set by the deck

| Property | On | Value |
|---|---|---|
| `--deck-card-width` | `.voting-deck` | The grid's column width, less 50 px when the grid has one column |
| `--deck-under-count` | `.deck-stack` | Number of under-cards shown, 0 to `STACK_SIZE - 1` |
| `--deck-step` | `.deck-stack` | Sideways step between cards: `min(16, 48 / under-cards)` px |
| `--deck-slot` | each `.deck-under` | Its place behind the top card, 1 the nearest |
| `--deck-spin-ms`, `--deck-flip-ms`, `--deck-fade-ms` | `.voting-deck` | The constants above, with `ms` |
| `--deck-leave-ms` | `.voting-deck` | How long the card now leaving takes: one of the three above |
| `--deck-leave-rows`, `--deck-leave-x` | the leaving `.deck-card` | The place it had: strips above it, and the stack's sideways move |
| `--deck-from-x`, `--deck-from-rows` | `.deck-incoming`, `.deck-under` | Where the element starts its move from, in px and in strips |
| `--deck-from-height`, `--deck-to-height` | `.deck-incoming` | The strip's height and the card's own |
