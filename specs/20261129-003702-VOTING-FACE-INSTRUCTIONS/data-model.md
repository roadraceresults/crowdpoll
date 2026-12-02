# Data Model: Voting Face and Voting Instructions

Nothing is stored. No table, column, payload field, cookie or browser storage key is added. The model below is the
card's client state and the rules that derive it ([research.md](research.md) R5, R6, R11).

## Inputs (already in the card's poll detail)

| Field | Values used |
|---|---|
| `pollState` | `WAITING TO OPEN`, `OPEN`, `CLOSED`, `EDITING`; the others (`INITIALIZED`, `AWAITING APPROVAL`, `REJECTED`, `ARCHIVED`) are not votable |
| `startAt`, `endAt` | ISO date-times, each may be `null` |
| `pollVisibility` | `Public Poll`, `Private Poll` |
| `pollSharingMode` | `Anyone With The Link`, `Invitation Only` (`null` on a public poll) |
| `choiceMode` | `Single-Choice Poll`, `Multiple-Choice Poll` |
| `voteMutability` | `Dynamic-Vote Poll`, `Final-Vote Poll` |
| `choices` | the poll's choices; `<n>` = their number |
| `myChoiceIds` | the viewer's recorded vote; empty when not voted |
| `ownPoll` | the viewer created the poll |
| `canVote`, `voteBlockedReason` | the server's verdict for this viewer |

Viewer inputs: `signedIn` (`opts.isSignedIn()`), `mayVote` (signed in, no `viewerBlockedReason()`), `blockedReason` (that reason, when signed in), `touchOnly`
(`(pointer: coarse)` and no `(any-pointer: fine)`).

## Voting Instruction

A paragraph: the FAQ question-mark icon, `**Voting Instructions:**`, then up to three sentences flowing on from it (no
forced line breaks), in the order **how to vote, dates, who may vote**. An empty sentence is left out; the "who"
sentence is never empty. Never stored; recomposed on every render, separately for each face, because the "how"
sentence differs between the front face and the voting face.

### Dates (by `pollState`)

| Condition | Line |
|---|---|
| `WAITING TO OPEN`, no `endAt` | `Voting opens on <start>.` |
| `WAITING TO OPEN`, `endAt` | `Voting opens on <start>, and closes on <end>.` |
| `OPEN` or `EDITING`, `startAt` and `endAt` | `Voting opened on <start>, and closes on <end>.` |
| `OPEN` or `EDITING`, no `startAt`, `endAt` | `Voting closes on <end>.` |
| `OPEN` or `EDITING`, no `endAt` | *(none)* |
| `CLOSED` | `Voting has closed.` (the only sentence: a closed poll gets no how or who sentence) |

`<start>` / `<end>`: `Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })`.
An `EDITING` poll shows its published (stashed) state, which is open; the card's editing message says voting is
paused.

### Who may vote

| Condition | Line |
|---|---|
| `Private Poll` + `Invitation Only`, viewer is not the creator | `This is a Private Poll: you have been invited. Only people who have been invited may vote in or view this poll.` |
| `Private Poll` + `Invitation Only`, `ownPoll` | `This is a Private Poll: only people you invite may vote in or view this poll.` |
| `Private Poll` + `Anyone With The Link` | `This is a Private Poll: only those who have been sent the link may vote in or view this poll.` |
| `Public Poll` | `This is a Public Poll: anybody may vote in or view this poll.` |

### How to vote (first matching row)

`<verb>` = `tap` when `touchOnly`, else `click`.

| # | Condition | Front face | Voting face |
|---|---|---|---|
| 0 | `signedIn`, not `mayVote`, a `blockedReason`, state is not `CLOSED` | the reason | the reason |
| 1 | state is not `OPEN` (closed, waiting, editing) | *(none)* | *(none)* |
| 2 | not `signedIn` | `Log in to vote.` | `Log in to vote.` |
| 3 | not `mayVote` | *(none)* | *(none)* |
| 4 | `Final-Vote Poll` and `myChoiceIds` not empty | `You voted: <voted>. This poll does not allow a vote to be changed.` | `You voted: <voted>. This poll does not allow a vote to be changed.` |
| 4a | `myChoiceIds` not empty (a changeable vote) | `You voted: <voted>. To change your vote, <verb> a bar below. Then change your selection[s] followed by "Cast this vote". You may change your vote any number of times until voting closes.` On a `Single-Choice Poll` whose front shows every bar (no **More choices** row): `You voted: <voted>. To change this, select a choice below, followed by "Cast this vote". You may change your vote any number of times until voting closes.`: the bar is the new selection (TWEAK79, TWEAK84). | *(rows 5 and 6)* |
| 5 | `Single-Choice Poll` | `Select one of the <n> choices below. Then <verb> "Cast this vote".` | `Select one of the <n> choices below. Then <verb> "Cast this vote".` |
| 6 | `Multiple-Choice Poll` | `Select one of the <n> choices below. Then <verb> "Cast this vote". <rule>` | `Select one or more of the <n> choices below. Then <verb> "Cast these votes". <rule>` |

`<rule>` is `You may select more than one choice. After voting you may not change your vote.` on a `Final-Vote Poll`, and
`You may select more than one choice. You may change your vote any number of times until voting closes.` otherwise.
The front face names "Cast this vote" because a click there opens the ballot with that one choice selected.
`<voted>` names the recorded choices in the poll's order, each label in double quotes and in italics (`em.voting-instruction-choice`):
`"A"`, `"A" and "B"` or `"A", "B" and "C"`. A recorded choice no longer in the poll is skipped; with none left, ` for <voted>` is left out.

### Where it shows

| Face | Shown when |
|---|---|
| Voting face | always (not on a `notPublished` placeholder) |
| Front face | always, before and after a vote (not on a `notPublished` placeholder) |

Box state: `collapsed` (clamped; "read more..." shown beside a half-width last line only when the text overflows) ↔
`expanded` ("read less" at the end).
Kept across re-renders of the same card.
In the phone layout a grid card's box keeps its 1.5 lines (TWEAK91) and never expands: "read more..." opens the floating
panel instead (TWEAK86). Floating panel state: `closed` ↔ `open` (one per page; `top`, its distance from the card's
top, kept between 0 and the card's height less its own, and kept across flips); its text is the grid instruction of
the face shown. Not stored.

## Ballot selection

| Name | Meaning |
|---|---|
| **baseline** | `myChoiceIds` as a set (empty before a first vote) |
| **selection** | the ids of the rows marked selected on the voting face |
| **selectionChanged** | selection ≠ baseline |
| **pendingSelection** | the selection kept across a flip the site forced (existing) |
| **ballotHeldUntil** | time until which a bar click does nothing, after a vote (replaces the button's hold) |

### Opening (`openBallot(choiceId)`)

```text
guest                     → /login
editing                   → show the message, stay
blocked                   → stay (the Voting Instructions say why)
held                      → nothing
ballotRows > 10 or today's rule → maximized voting face, else compact voting face
results leave choices out → (More choices, or a collapsed Show all) choiceId dropped
choiceId                  → selection = single: {choiceId}; multiple: (pendingSelection ?? baseline) ∪ {choiceId}
                            scroll the row into view if hidden; focus it (voted or not)
no choiceId               → selection = pendingSelection ?? baseline; ballot at the card's top
```

`ballotRows` = number of choices + 1 when the add-your-own row shows.

### Cast and leaving

```text
Cast (every copy) enabled  ⇔ selectionChanged and no viewerBlockedReason
leave (back, top back, minimize, page back arrow, Escape, browser back on maximized)
   selectionChanged = false → leave
   selectionChanged = true  → dialog
        Discard → selection = baseline, pendingSelection = null, leave
        Cast    → submit; recorded → leave; refused → stay, error shown
        Escape  → stay
forced flip (editing, closing, layout) → no dialog, pendingSelection kept
page unload while any card has selectionChanged → browser's own prompt
```

## Selected row colours

| Property | Value |
|---|---|
| `selectedFill` (Light, Dark) | the scheme's bar fill, HSL lightness lowered in 0.01 steps until `#FFFFFF` on it ≥ 4.5:1 |
| text, radio border, dot, check | `--crowdpoll-on-selected-choice` = `#FFFFFF` (both schemes) |
