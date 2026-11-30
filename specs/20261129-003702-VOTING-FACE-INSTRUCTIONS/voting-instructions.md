# How the Voting Instructions are built

The **Voting Instructions** paragraph tells a viewer when voting opens or closes, who may vote, and how to vote.
It is never stored. The card writes it again every time it renders, from the poll it holds and from who is looking.
All of it lives in `src/public/pollCard.js`. The rules are summarised in [data-model.md](data-model.md#voting-instruction),
and the markup contract is in [contracts/ui.md](contracts/ui.md) V8 to V11.

## 1. The markup

Both faces of the card use the same block, `VOTING_INSTRUCTION_MARKUP`, written into the card template:

```html
<div class="voting-instruction" hidden>
  <div class="voting-instruction-frame">
    <div class="voting-instruction-text">
      <span class="voting-instruction-cut" aria-hidden="true"></span>
      <svg class="voting-instruction-icon" …>…the avatar menu's FAQ question mark…</svg>
      <strong>Voting Instructions:</strong>&#32;
      <!-- added by the script, one per non-empty sentence (up to three): -->
      <span class="voting-instruction-line">…how to vote…</span>
      <span class="voting-instruction-line">…the dates…</span>
      <span class="voting-instruction-line">…who may vote…</span>
    </div>
  </div>
  <button type="button" class="voting-instruction-more" hidden>read more...</button>
</div>
```

- On the front face the block follows `.poll-notes`; on the voting face it follows the title (`.poll-title-wrap`).
- The three spans are inline. The stylesheet puts a space between them (`.voting-instruction-line + .voting-instruction-line::before`),
  so the label and the sentences read as one paragraph.
- An empty sentence gets no span, so no stray space appears. The "who" sentence always has text.
- Each sentence is written with `textContent`, never `innerHTML` (`writeInstruction()`).
  A span is rewritten only when its text has changed, and spans left over from a longer paragraph are removed.

## 2. The steps

| Step | Function | What it does |
|---|---|---|
| 1 | `instructionViewer()` | Works out who is looking: `{ signedIn, mayVote, touchOnly }`. |
| 2 | `votingInstructionLines(poll, viewer, face)` | Returns the non-empty sentences of `[votingHowLine(poll, viewer, face), votingDatesLine(poll), votingWhoLine(poll)]`. `face` is `'front'` or `'voting'`. |
| 3 | `syncVotingInstruction()` | Called from `render()`. It decides which faces show the block, builds each face's sentences, and passes them to `writeInstruction()`. |
| 4 | `writeInstruction(block, lines, shown)` | Shows or hides the block, writes one span per sentence, and removes any spare span. |
| 5 | `decideInstructionMore(block)` | Decides whether **read more...** shows (see section 6). |

`votingInstructionLines` is also exported as `window.PollCard.votingInstructionLines`, so the tests can call it directly.
No rule depends on the clock, only on the poll's state.

### The viewer (`instructionViewer()`)

| Field | Value |
|---|---|
| `signedIn` | `true` when the page gives no `isSignedIn`, otherwise `opts.isSignedIn()` |
| `mayVote` | `signedIn` and no `viewerBlockedReason()`, which is the server's `canVote: false` / `voteBlockedReason` |
| `touchOnly` | `isTouchOnly()`: the media queries `(pointer: coarse)` match and `(any-pointer: fine)` does not |

## 3. The dates (`votingDatesLine`), second in the paragraph

The first matching row wins.

| # | Poll | Exact text |
|---|---|---|
| 1 | `pollState` is `CLOSED` | `Voting has closed.`, and it is the whole paragraph: `votingInstructionSentences()` returns it alone |
| 2 | `WAITING TO OPEN`, with an `endAt` | `Voting opens on <start>, and closes on <end>.` |
| 3 | `WAITING TO OPEN`, no `endAt` | `Voting opens on <start>.` |
| 4 | any other state (`OPEN`, `EDITING`), no `endAt` | *(no sentence)* |
| 5 | any other state, a `startAt` and an `endAt` | `Voting opened on <start>, and closes on <end>.` |
| 6 | any other state, no `startAt`, an `endAt` | `Voting closes on <end>.` |

`<start>` and `<end>` are formatted by `votingDate()` with
`new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })`, which uses the viewer's locale and
time zone (for example `Dec 3, 2026, 5:00 PM` in US English).

An `EDITING` poll reads as open: while a poll is edited, voters are shown its published state, and the card's own
editing message says voting is paused.

## 4. Who may vote (`votingWhoLine`), last in the paragraph

| # | Poll | Exact text |
|---|---|---|
| 1 | `pollVisibility` is not `Private Poll` (a public poll) | `Anybody may vote in this poll.` |
| 2 | `Private Poll`, `Invitation Only`, `ownPoll` is `true` (the creator) | `Only the people you invite may vote in this poll.` |
| 3 | `Private Poll`, `Invitation Only`, anyone else | `You have been invited to vote in this poll.` |
| 4 | `Private Poll`, any other sharing mode (`Anyone With The Link`) | `Anyone with the link may vote in this poll.` |

## 5. How to vote (`votingHowLine`), first in the paragraph

While the card is maximized (`place` `'panel'`, or `'maximized'` for the card's own box), both faces read alike, after the
closed, guest, blocked and final-vote rows below:
`Select one [or more] of the <n> choices. Then <verb> "Cast this vote".` before a vote, and
`You have voted for "A" and "B". Select one [or more] of the <n> choices to change your vote. Then <verb> "Cast this vote".`
after one, with `Or "Remove this vote" if you are removing your vote.` on a Dynamic-Vote poll;
a multiple-choice poll ("or more") adds `This is a multiple-choice poll.` and its change sentence.
The rows below are the grid's.

`<n>` is the number of the poll's choices (`poll.choices.length`).
`<verb>` is `press` when `touchOnly` is true, otherwise `click`.
The first matching row wins.

| # | Poll and viewer | Front face | Voting face |
|---|---|---|---|
| 1 | `pollState` is not `OPEN` (closed, waiting to open, or being edited) | *(no sentence)* | *(no sentence)* |
| 2 | not signed in | `Log in to vote.` | `Log in to vote.` |
| 3 | signed in but not allowed to vote | *(no sentence)* | *(no sentence)* |
| 4 | a `Final-Vote Poll` the viewer has already voted in (`myChoiceIds` not empty) | `You have already voted for <voted>. This poll does not allow a vote to be changed.` | `You have already voted for <voted>. This poll does not allow a vote to be changed. There are <n> choices.` (maximized: without the count) |
| 4a | any other poll the viewer has already voted in | `You have voted for <voted>. Select a choice below to change your vote.` | *(rows 5 and 6)* |
| 4b | a grid card (not maximized) whose front leaves choices out under a **More choices** row, not yet voted | `<Verb> one of the bars below. Then select one [or more] of the <n> choices. Followed by "Cast this vote". [This is a multiple-choice poll.] <change>` | *(rows 5 and 6)* |
| 5 | a `Single-Choice Poll` | `Select one of the <n> choices below. Then <verb> "Cast this vote".` | `Select one of the <n> choices below. Then <verb> "Cast this vote".` |
| 6 | any other poll (a `Multiple-Choice Poll`) | `Select one of the <n> choices below. Then <verb> "Cast this vote". <rule>` | `Select one or more of the <n> choices below. Then <verb> "Cast these votes". <rule>` |

`<rule>` is `This is a multiple-choice poll. After voting you may not change your vote.` on a `Final-Vote Poll`, and
`This is a multiple-choice poll. You may change your vote any number of times until voting closes.` otherwise.
In row 4b, `<Verb>` is `Click` or `Press`, "or more" and the multiple-choice sentence are for a `Multiple-Choice Poll`,
and `<change>` is `After voting you may not change your vote.` on a `Final-Vote Poll`, else
`You may change your vote any number of times until voting closes.`, on a single-choice poll too.

`<voted>` names the recorded choices in the poll's order, each label in double quotes and drawn in italics by an
`em.voting-instruction-choice` (`votedForParts()`): `"A"`, `"A" and "B"` or `"A", "B" and "C"`.
A recorded choice no longer in the poll is skipped; with none left, ` for <voted>` is left out.
`votingInstructionLines()` returns the plain text; the card writes the sentences from `votingInstructionSentences()`,
whose label parts become the `em` elements.

- The front face names "Cast this vote" because a click on a row there opens the ballot with that one choice selected.
- In rows 1 and 3 the card's own closed, waiting, editing or blocked message says why the viewer can't vote.
- Row 4a is on the front only: after a vote, a click on a bar there opens the ballot with the recorded vote selected.

## 6. Where it shows, and read more

| Face | Shown when |
|---|---|
| Voting face | always, except on a placeholder card (`notPublished`) |
| Front face | always, before and after a vote, except on a placeholder card |

- The text is clamped to two lines on every card, like the notes.
- On a maximized card outside the phone layout the card shows no box: the paragraph moves to the first panel of the
  right column (`.maximized-instruction`), in full, "Voting Instructions:" on its own line and each sentence on the
  next, the how sentence without "below" (`votingHowLine(…, 'panel')`); the panel follows the face shown, and its
  line spacing is `--crowdpoll-notes-maximized-line-height`.
- Its line spacing, like the notes', is `--crowdpoll-notes-poll-grid-line-height` on the poll grid and
  `--crowdpoll-notes-maximized-line-height` on the maximized card (`m3-tokens.css`), each a multiple of the font size.
- `decideInstructionMore()` measures the text with the `.is-clipped` class removed.
  When it overflows by at least half a line (`clampHidesText`: `scrollHeight - clientHeight` more than half the
  line height, since with tight spacing the glyphs and the icon reach a few pixels past the last line), it sets
  `.is-clipped`, and the button shows as **read more...**. The notes are measured the same way.
- The button is 20px tall on a wide card; on a phone it is 4px shorter than a line.
  `.is-clipped` cuts the last line to half its width, and the button sits in the other half.
- A click on the button stops the click going any further (the card neither turns over nor maximizes).
  It toggles `.is-expanded` on the block, which lifts the clamp, and changes the label to **read less**.
  A second click collapses the block, and the label goes back to **read more...**.
- A `ResizeObserver` on the text measures it again whenever its size changes.
- The box looks like the notes' box: the notes' background, corners and text colour.
  The button looks like the notes' **read more...**: bold, a pill in the notes' background, and white on
  `--crowdpoll-green-100-percent` when the pointer is over it.

## 7. The tests that check each sentence

All in `tests/client-voting-instruction.test.ts`. The test names below are exact.

| Section | Test (`describe` › `it`) | What it checks |
|---|---|---|
| §2 | the order: how, dates, who › `puts how to vote first, then the dates, then who may vote` | the three sentences in order |
| §2 | the order: how, dates, who › `leaves out empty sentences` | only the "who" sentence when the others are empty |
| §3 row 3 | the dates › `waiting, no end` | `Voting opens on <start>.` |
| §3 row 2 | the dates › `waiting, an end` | `Voting opens on <start>, and closes on <end>.` |
| §3 row 5 | the dates › `open, a start and an end` | `Voting opened on <start>, and closes on <end>.` |
| §3 row 6 | the dates › `open, no start, an end` | `Voting closes on <end>.` |
| §3 row 4 | the dates › `open, no end` | no dates sentence |
| §3 row 1 | the dates › `closed: says only that voting has closed, to every viewer on both faces` | `Voting has closed.` alone, for an onlooker, a voter and a guest, voted or not, and the creator |
| §3 (editing) | the dates › `reads an edited poll as open` | an `EDITING` poll gets row 5 |
| §4 row 3 | who may vote › `invited` | `You have been invited to vote in this poll.` |
| §4 row 2 | who may vote › `the creator of an invitation-only poll` | `Only the people you invite may vote in this poll.` |
| §4 row 4 | who may vote › `anyone with the link` | `Anyone with the link may vote in this poll.` |
| §4 row 1 | who may vote › `public` | `Anybody may vote in this poll.` |
| §5 row 1 | how to vote › `not open, with click` / `with press` | no "how" sentence on either face, for `CLOSED`, `WAITING TO OPEN` and `EDITING` |
| §5 row 2 | how to vote › `a guest, with click` / `with press` | `Log in to vote.` |
| §5 row 3 | how to vote › `a viewer who may not vote, with click` / `with press` | no "how" sentence |
| §5 row 4 | how to vote › `a final vote already cast, with click` / `with press` | both faces' wording |
| §5 row 4a | how to vote › `a changeable vote already cast, with click` / `with press` | `You have voted for "Choice 1". Select a choice below to change your vote.` on the front; the voting face unchanged |
| §5 <voted> | how to vote › `names every voted choice in the poll's order, with click` / `with press` | two and three labels joined; a choice no longer in the poll left out |
| §1 | … › `puts each voted choice's quoted label in italics` | `em.voting-instruction-choice` per label, and its italic rule |
| §5 row 5 | how to vote › `single choice, with click` / `with press` | both faces' wording, `click` and `press` |
| §5 row 6 | how to vote › `multiple choice, with click` / `with press` | both faces' wording, with the changeable-vote rule |
| §5 row 6 | how to vote › `multiple choice, final vote, with click` / `with press` | both faces' wording, with the final-vote rule |
| §1 | the Voting Instruction on the card › `sits under the notes on the front and under the title on the voting face` | placement on both faces |
| §6 | … › `shows on both faces before and after a vote` | both faces shown; the front's voted sentence |
| §6 | … › `is not shown on a placeholder card` | hidden on both faces of a `notPublished` card |
| §1 | … › `is the question mark, a bold label and its sentences in one paragraph, built as text` | the icon, `Voting Instructions:`, the space, and each face's sentences for an open public single-choice poll |
| §1 | … › `drops a sentence that is no longer needed, leaving no empty span` | a poll that closes keeps only its one sentence, `Voting has closed.` |
| §6 | … › `offers read more only when the text overflows, and turns it to read less without turning the card` | `read more...` / `read less`, `.is-clipped`, `.is-expanded`; no flip, no maximize |
| §3 | … › `follows the poll's state` | the voting face reads `Voting has closed.` after the poll closes |
| §6 | … › `sits in the notes' box, flows as one paragraph, and lights read more and read less as the notes do` | the stylesheet: box, inline sentences, bold button and its hover |

The date tests build `<start>` and `<end>` with the same `Intl.DateTimeFormat` options as the card, so they pass in any
locale and time zone.
