# High Level Requirements

Requirements: `requirements/20261210-165536-voting-deck-stack/requirements.md`  
External Files: `requirements/20261210-165536-voting-deck-stack/image-2.png` (deck mockup), `requirements/20261210-165536-voting-deck-stack/image.png` (Show Poll Details icon), `requirements/20261210-165536-voting-deck-stack/image-1.png` (Voting Instructions icon)  
Generated: 2026-12-10 4:57 PM  

This feature is a further enhancement to make voting easier,  
that was started with spec:  
`requirements\20261209-121846-streamline-voting`  

The main requirement is to refactor the Voting Deck.  
The deck is a way to encourage users to easily vote on polls, one after the other.  

After the user clicks "Keep Voting" on a poll card,  
the current Desk mode that shows a Poll with the buttons "Skip" and "Full View" will be replaced  
with a deck view that mimics the very rough mockup in this image:  
![alt text](image-2.png)  

It will be up to 4 cards stacked, with the top card being the active one for voting.  

After voting, the current panel that shows what was voted or removed will be shown for 4 seconds,   
then the top card will be removed using an animation that last 2 seconds,  
where it spins clockwise and shrinks until it disappears at 2 seconds. 

The card underneath it then becomes the top card.  
If there is now a 4 card available, it will be added to the bottom of the stack.     

Just enough of the cqards under the top card will be shown so that the first line of the title is visible, with just a few pixels of the bottom of the first line covered.  

CLicking the top of one of the cards under the top card,  
will discard the top card by an animation that lasts 1 second,  
that "flips" it to the left, and shrinks until it disappears.  

After the last available poll has been voted on or discarded,   
the user will be navigated back to the tab that was current before the voting deck was opened.  
Currently, there is a message saying that there are no more Polls available with a "Back" button.  
That will no longer be used.  

Rules for the size of the cards in the deck:   
Card width:
1. When the Grid is shown in a single column,  
the Card Deck polls will have a width that is 50px less than the width of the Poll Cards in the grid.
This includes phone view 480px and less, as well as phone 481-640px.  
2. when the Grid has 2 or more columns,  
the Card Deck polls will have a width that is equal to the width of the Poll Cards in the grid.

Card height: 
For all devices, all viewport sizes,  
The top card will be rendered with a full height that allows all bars top be shown.  

The cards under the top card will have a height that is  max( 400px, height of the top card)  
No part of the under-cards need to be rendered except the first line of the title.     
    

Minor requirement: when mouseove on one of the bars, the tooltop of:  
View Detail icon  
![alt text](image.png)   
still shows "Show poll details"   
There should be a tolltip by the cursor on a bar that reads: "<verb> to vote" 


Minor requirement: remove the Voting Instruyctions icon  
![alt text](image-1.png)  
from the header of a poll card.  
If some way to access the voting instructions is still needed, it will be added later.  

## Additional Requirements and Research Requests

**Instructions To The Developer**  
Enter any additional requirements or research requests under the ## Additional Requirements and Research Requests heading above.  
When you Type or Say: "Next" in the CC CLI terminal, the additional requirements and research requests will be applied to the report.  
  
You may leave these instructions here. They will be ignored when "Next" is executed.  

✅ Applied 2026-12-10 5:57 PM: 1 requirement added to requirements.md (Advance time 3 s and Animation duration 2 s, as adjustable constants; finding UA8); no research request.  

## 1. Overview and Scope

The feature has one main part and two minor parts.  

- **The voting deck becomes a stack of cards.**  
  Today the deck shows one poll card at a time under two buttons, `Skip` and `Full view` (`src/public/votingDeck.js`, `#votingDeckTemplate` in `index.html`).  
  It becomes a stack of up to four cards: the top card is an ordinary poll card the viewer votes on;  
  the cards under it show only the first line of their titles.  
  A vote sends the top card away after its message has been shown;  
  a click on an under-card discards the top card without a vote.  
  When the stack is empty the page returns to the tab, with no end message.  
- **A "<verb> to vote" tooltip on a bar** (minor).  
  Today a pointer over a bar still shows the card's "Show Poll Details" hint (`.maximize-hint`), which says nothing about voting.  
- **The Voting Instructions icon leaves the card header** (minor).  
  Today every card has the (?) button (`button.instruction-help-btn`) that opens the instructions float.  

What stays as it is, by assumption (see section 7):  
which polls the deck holds and in what order, the "Keep Voting" entry points, how a vote is sent and answered,  
the deck's one step of browser history, and `confirmLeave()` before an uncast selection is left.  

```mermaid
flowchart LR
    subgraph Entry["Entry (unchanged)"]
        KV1["Keep Voting on the vote message"]
        KV2["Keep Voting in the maximized view"]
    end
    subgraph Deck["Voting deck (refactored)"]
        Stack["Stack of up to 4 cards"]
        Top["Top card: ordinary poll card, all bars"]
        Under["Under-cards: first title line only"]
        Stack --> Top
        Stack --> Under
    end
    subgraph Leave["Ways a top card leaves"]
        Vote["Vote: message 4 s, then spin and shrink 2 s"]
        Discard["Click an under-card: flip left and shrink 1 s"]
    end
    KV1 --> Stack
    KV2 --> Stack
    Top --> Vote
    Under --> Discard
    Vote --> Promote["Next card becomes the top; a 4th joins the bottom"]
    Discard --> Promote
    Promote -->|"cards remain"| Stack
    Promote -->|"stack empty"| Tab["Back to the tab the deck was opened on"]
```

**Out of scope**: the server, the vote queue, the API, the database, the maximized view's own layout, and a replacement way to reach the voting instructions ("it will be added later").  

## 2. The Deck Today and as Required

| Aspect | Today | Required |
|---|---|---|
| Cards on screen | One card | Up to 4, stacked; the top one is active |
| After a vote | The next poll replaces the card after 3 s | The vote message shows for 4 s, then the card spins clockwise and shrinks for 2 s |
| Passing a poll without voting | `Skip` button | A click on the top of an under-card; the top card flips left and shrinks for 1 s |
| Seeing the poll in full | `Full view` button | Not stated (finding UA2) |
| After the last poll | "No more polls to vote on here." and a `Back` button | The page returns to the tab; no message |
| Card width | Up to 417 px, whatever the grid's card width | The grid's card width, or 50 px less when the grid has one column |
| Card height | Every choice listed | Every choice listed (finding IN1) |
| Card header | Title, Read Me button, (?) button | The (?) button is removed |

## 3. Deck States

```mermaid
stateDiagram-v2
    [*] --> Voting: Keep Voting opens the deck
    Voting --> MessageShown: the vote's answer arrives
    MessageShown --> Voting: Undo
    MessageShown --> SpinningAway: 4 s passed
    Voting --> FlippingAway: an under-card is clicked
    MessageShown --> FlippingAway: an under-card is clicked
    SpinningAway --> Promoting: 2 s passed
    FlippingAway --> Promoting: 1 s passed
    Promoting --> Voting: a card remains
    Promoting --> [*]: the stack is empty, back to the tab
    Voting --> [*]: Back, Escape or a tab change
```

`Voting` is the top card at rest: an ordinary card, taking taps (or selections and Cast on a ballot face).  
The `Undo` transition and what holds `MessageShown` are today's behaviour, and the requirements do not restate them (finding UA3).  

## 4. Sequence — Vote, Leave, Promote

```mermaid
sequenceDiagram
    actor Voter
    participant Top as Top card (PollCard)
    participant Deck as VotingDeck
    participant Queue as VoteClient
    participant Server
    Voter->>Top: taps a bar
    Top->>Queue: enqueue the vote
    Queue->>Server: PUT the vote
    Server-->>Queue: the counts
    Queue-->>Top: outcome
    Top->>Voter: "You voted ..." message (4 s)
    Top->>Deck: onVoted
    Deck->>Deck: wait 4 s
    Deck->>Top: spin clockwise and shrink (2 s)
    Deck->>Top: unmount
    Deck->>Deck: the first under-card becomes the top card
    Deck->>Deck: a 4th poll, when there is one, joins the bottom
    alt the stack is empty
        Deck->>Voter: back to the tab, grid where it was
    end
```

## 5. Card Size Rules

```mermaid
flowchart TD
    Start["Deck is laid out"] --> Cols{"How many columns does the grid have at this width?"}
    Cols -->|"1 (phone 480 px and less, phone 481-640 px, and any other one-column width)"| Narrow["Deck card width = grid card width - 50 px"]
    Cols -->|"2 or more"| Wide["Deck card width = grid card width"]
    Narrow --> H["Top card height: as tall as all its bars need"]
    Wide --> H
    H --> U["Under-card height: max(400 px, top card height) (finding IN2)"]
```

The grid is `repeat(auto-fill, minmax(350px, 1fr))` with a 14 px gap (`tabs.css`), and one column at 640 px and less.  
So a grid card is between 350 px and about 530 px wide, and the grid also has one column from 641 px up to about 713 px.  
Rule 1 names the two phone ranges as examples ("this includes"), so the report reads it as covering every one-column width.  

## 6. Components

```mermaid
flowchart LR
    Tabs["tabs.js: openDeck, leaveDeck, finishDeck, history step"] --> VD["votingDeck.js: the list, the stack, timers, animations"]
    VD --> PC["pollCard.js: PollCard.mount with deck: true (top card only)"]
    VD --> Tpl["index.html: #votingDeckTemplate (Skip, Full view and end message removed)"]
    VD --> CSS["voting-deck-m3.css: stack layout, widths, spin and flip keyframes"]
    PC --> Tip["Bar tooltip: '<verb> to vote'"]
    PC --> Help["Header: the (?) button removed"]
    PC --> Msg["Vote message: 4 s in the deck"]
```

| Component | Change |
|---|---|
| `src/public/votingDeck.js` | Holds up to 4 polls on screen; under-cards as title strips; the 4 s wait, the 2 s and 1 s animations; closes itself when the stack is empty. |
| `src/public/index.html` | `#votingDeckTemplate` loses `.deck-actions` and `.deck-end`; gains the stack. |
| `src/public/voting-deck-m3.css` | Stack geometry, the two width rules, the keyframes; M3 tokens only, no literal font sizes. |
| `src/public/pollCard.js`, `pollCard-m3.css` | The bar tooltip; the (?) button removed from both faces; the vote message's duration in the deck. |
| `src/public/tabs.js` | `onLeave` is called by the deck when the stack empties; `deckFullViewOf` stays or goes with finding UA2. |
| `specs/20261209-121846-STREAMLINE-VOTING/contracts/ui.md` | C20 and C26–C34 are superseded by the new feature's contracts. |
| `tests/client-voting-deck.test.ts`, `tests/client-voting-instruction-float.test.ts` | Rewritten for the stack and for the removed button. |

## 7. Assumptions

- "Desk mode" means the voting deck's current view.  
- The deck's list is unchanged: the polls of the tab shown, in its order, starting after the poll voted in, wrapping round;  
  only polls that are open, published, votable by the viewer and not yet voted in by them.  
- "Keep Voting" is offered where it is today: on the vote's message after a vote cast outside the deck, and in the maximized view.  
- A discarded poll does not return while the deck is open, as a skipped one does not today.  
- With fewer than four polls left the stack is simply shorter; the last poll is a single card with nothing under it.  
- Only the top card is a mounted `PollCard`; an under-card is a strip with the card's header colour and its title, so it costs no extra requests.  
- A new fourth card appears at the bottom of the stack without an animation of its own.  
- Returning to the tab uses the deck's existing exit (`leaveDeck` through `window.SiteBack`): the grid is shown where it was scrolled, with the votes cast in the deck on its cards.  
- A poll whose vote is a selection (`voteGesture(poll) === 'select'`) keeps its ballot face on the top card; the 4 s start at its vote's answer, as for a tap.  
- The deck shows no streak, countdown or count of polls left, as today.  
- No new cookie or browser storage key, no third-party request, no server change.  

## 8. Breaking Changes

- **BC1. The `Skip` and `Full view` buttons are removed** (`button.deck-skip`, `button.deck-full-view`; contracts C26, C28, C30, C31).  
  Anyone used to them, and every test that presses them, changes.  
- **BC2. The end message and its `Back` button are removed** (`.deck-end`; contract C32).  
- **BC3. The advance is slower and animated**: 4 s then a 2 s animation, where today the next poll shows after 3 s (contracts C28, C29, C34).  
  `CLAUDE.md` names the "3-second advance" among the decisions that are easy to get wrong, so that line changes too.  
- **BC4. The deck card's width follows the grid**, where today it is at most 417 px.  
- **BC5. The (?) Voting Instructions button is removed from every card** (contract C20).  
  Until a replacement is added, the full instructions are reachable only in the maximized view.  
- **BC6. A bar's native tooltip changes**: today a bar's `title` is its label and percentage (`pollCard.js`, `row.title`); the new tooltip takes its place or joins it (finding UA6).  

## 9. Technical Debt

- **TD1. The deck card's width is a literal** (`max-width:417px` in `voting-deck-m3.css`), not the grid's column width.  
  The grid is hidden while the deck is open, so its cards cannot be measured;  
  the deck needs the same column template as `.card-grid`, or it will drift from the grid whenever the grid's rule changes.  
- **TD2. `votingDeck.js` assumes one card**: `deck.card`, `deck.position`, the `MutationObserver` and the activity listeners are all single-card state.  
  `tabs.js` reads `VotingDeck.card()` in five places; that call must keep meaning "the top card".  
- **TD3. The vote message's duration is one constant** (`VOTE_MESSAGE_MS = 6000` in `pollCard.js`) for every card;  
  the deck needs 4 s, so the duration becomes a card option or the deck dismisses the message itself.  
- **TD4. The instructions float is shared code**: the poll-notes float reuses the `voting-instruction-float` classes and `instructionCloseButton`;  
  removing the (?) button must not remove what the notes float uses.  
- **TD5. `card.mayVote()` and the first-vote hint are placed by `tabs.js` on "the deck's card"**; with a stack the hint belongs on the top card only.  

## 10. Findings

### Inconsistencies

**IN1. The text says the top card shows all bars; the mockup shows a "Show all 26 choices" button.**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-10 5:57 PM  
**Notes**: Recommendation accepted in file 2026-12-10: Recommendation A, the text wins: the top card lists every choice;  
the requirements now say so under "Top card height".  

> The requirements say the top card "will be rendered with a full height that allows all bars to be shown".  
> The mockup's top card shows six bars and a "Show all 26 choices" button, which is the grid card's collapsed list.  
> The mockup also shows a checkbox ballot, Share and Follow buttons and the Show Poll Details icon, none of which today's deck card has (finding UA2).  
> The requirements call the mockup "very rough", so the text is taken as the rule, but a 26-choice card is about 1,400 px tall.  

  - **Recommendation A** _(recommended)_: **the text wins: the top card lists every choice, as today's deck card does.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: one tap votes for any choice, which is the point of the deck;  
      it is today's behaviour, so nothing new to build.  
    - <u>Cons</u>: a poll with many choices makes a tall card, and the under-cards' titles scroll out of view with its top.  


  - **Recommendation B**: **the mockup wins: the top card is the grid's card, with its top choices and a "Show all N choices" button that expands it in place.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: every card in the stack has a similar, short height, so the stack looks like the mockup.  
    - <u>Cons</u>: a choice below the fold costs an extra tap, which the earlier feature removed;  
      it contradicts the card-height rule as written.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

**IN2. An under-card at least 400 px tall shows more than its title when the top card is shorter.**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-10 5:57 PM  
**Notes**: Recommendation accepted in file 2026-12-10: Developer Resolution D, the under-cards have a height of min(400 px, height of the top card);  
the requirements now say so under "Under-card height", in place of max(400 px, …).  

> The requirements give the under-cards a height of max(400 px, height of the top card).  
> They also say "No part of the under-cards need to be rendered except the first line of the title".  
> A two-choice poll makes a top card of about 250 px, so a 400 px under-card would hang 150 px of empty card below it.  
> In the mockup every under-card ends level with the top card, shifted up and to the right.  

  - **Recommendation A** _(recommended)_: **an under-card is exactly as tall as the top card; the 400 px becomes the minimum height of the top card in the deck.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the stack always looks like the mockup, with only title strips and card edges showing;  
      the 400 px still keeps the deck from collapsing on a two-choice poll.  
    - <u>Cons</u>: a short poll's top card has empty space under its bars.  


  - **Recommendation B**: **an under-card is exactly as tall as the top card, with no minimum.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: no empty space anywhere.  
    - <u>Cons</u>: the stack's height jumps between a short poll and a long one, and the 400 px in the requirements is dropped.  


  - **Recommendation C**: **as written: under-cards are max(400 px, top card height), and may show below a short top card.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: it is the rule as written.  
    - <u>Cons</u>: empty card bodies show under a short top card, against "no part of the under-cards need to be rendered".  


  - **Developer Resolution D**:  

    [X] ➡️ **Accepted**

    The requirement should read:  
    "the under-cards have a height of min(400 px, height of the top card)"

### Ambiguities

**AM1. Which card comes to the top when the second or third under-card is clicked?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-10 5:57 PM  
**Notes**: Recommendation accepted in file 2026-12-10: Developer Resolution C, a click on an under-card discards the top card and brings the clicked card to the top, discarding no other card;  
the requirements now say so under "Clicking an under-card", and add that the cards between the two keep their order under the new top card.  

> The requirements say a click on the top of "one of the cards under the top card" discards the top card.  
> With three under-cards, a click on the third could discard only the top card, leaving the second on top,  
> or discard every card above the one clicked, so the poll whose title was clicked is the one shown.  

  - **Recommendation A** _(recommended)_: **the clicked card comes to the top: every card above it is discarded in the one 1 s animation.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the voter gets the poll whose title they chose, which is why the titles are visible.  
    - <u>Cons</u>: the polls passed over are discarded unseen and do not return while the deck is open.  


  - **Recommendation B**: **only the top card is discarded, whichever under-card was clicked.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: it is the sentence as written, and no poll is passed over unseen.  
    - <u>Cons</u>: clicking the third title shows the second poll, which is surprising; reaching the third takes two clicks and two seconds.  


  - **Developer Resolution C**:  

    [X] ➡️ **Accepted**

    - Clicking an under card discards the top card, brings the clicked card to the top and does not discard any other cards.

**AM2. Does the card leave after a vote is removed, as it does after a vote is cast?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-10 5:57 PM  
**Notes**: Recommendation accepted in file 2026-12-10: the Recommendation, only a cast vote sends the card away;  
the requirements now say so under "After a vote is removed", with the Advance time in place of the 4 s.  

> The requirements say the panel "that shows what was voted or removed will be shown for 4 seconds, then the top card will be removed".  
> Read literally, removing a vote (a second tap on the voted bar) also sends the card away.  
> Today a removal does not advance the deck: the poll has no vote, so it stays for the voter to choose again.  

  - **Recommendation**: **only a cast vote sends the card away; after a removal, or after `Undo`, the card stays until the voter votes again or discards it.**  

    [X] ➡️ **Accepted**

    - It is today's behaviour.  
      A voter who removes a vote most likely tapped the wrong bar and wants to choose again;  
      sending the card away would leave the poll unvoted and out of the deck.  
      The removal's message still shows for 4 s.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**AM3. Over a bar, should the "Show Poll Details" hint be hidden, and on which cards does the new tooltip appear?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-10 5:57 PM  
**Notes**: Recommendation accepted in file 2026-12-10: Recommendation A, a pointer over a bar hides the "Show Poll Details" hint and shows the tooltip, on every card whose bars take a vote;  
the requirements now say so under "Tooltip over a bar".  

> The requirement reads: with the mouse over a bar, the View Detail icon's tooltip "still shows 'Show poll details'"; there should be a tooltip by the cursor reading "<verb> to vote".  
> That hint is `.maximize-hint`: it appears whenever the pointer is over a grid card's face, bars included.  
> It is not clear whether the hint should give way to the new tooltip over a bar, or both should show.  
> It is also not said whether this is for the deck's card only or for every card whose bars take a vote.  

  - **Recommendation A** _(recommended)_: **on every card whose bars take a vote, a pointer over a bar hides the "Show Poll Details" hint and shows "<verb> to vote" by the cursor.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: one message at a time, and it says what a click there does;  
      grid, deck and maximized cards behave alike.  
    - <u>Cons</u>: the hint flickers off and on as the pointer crosses the card.  


  - **Recommendation B**: **the hint stays as it is; the "<verb> to vote" tooltip is added beside it, on every card whose bars take a vote.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the smallest change.  
    - <u>Cons</u>: two messages at once, one of them about a different control.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

**AM4. Which icon is removed, and from which cards?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-10 5:57 PM  
**Notes**: Recommendation accepted in file 2026-12-10: Developer Resolution B, the voting-help-icon is the ballot box and the ? together, and it is removed;  
the requirements now say so under "The Voting Instructions icon";  
the resolution does not name the cards, so it is recorded as the header of a poll card, on both faces, as the initial requirement has it.  

> The image beside the requirement shows two icons: a ballot-box icon and the (?) speech bubble.  
> Only the (?) is the Voting Instructions button (`button.instruction-help-btn`, on both faces of every card).  
> "The header of a poll card" could mean grid cards only, or the deck's card as well.  
> The maximized view already hides the button and shows the full instructions in its own panel.  

  - **Recommendation**: **remove only the (?) button, from both faces of every card (grid and deck); the ballot-box icon stays, and the maximized view keeps its instructions panel.**  

    [ ] ➡️ **Not Accepted**

    - The requirement names the Voting Instructions icon, and the ballot-box icon is a different control that happens to be in the screenshot.  
      The header's other buttons move into the freed space.  
      The standing sentences on a card ("Log in to vote.", the blocked reason, the Final-Vote warning) are not the icon and stay.  


  - **Developer Resolution B**:  

    [X] ➡️ **Accepted**

    The voting-help-icon  
    is a ballot box and a ? in a speech bubble.  
    It will be removed.

### Unspecified Aspects

**UA1. The stack's geometry is not given: which way the under-cards are shifted, and by how much.**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-10 5:57 PM  
**Notes**: Recommendation accepted in file 2026-12-10: the Recommendation, each under-card is shifted up by one title line less 4 px and right by 16 px;  
the requirements now say so under "Stack geometry".  

> The requirements say enough of each under-card shows for the first line of its title, less a few pixels.  
> The mockup shifts each under-card up and to the right.  
> Rule 1 makes a one-column deck card 50 px narrower than the grid's, which leaves room for three sideways shifts;  
> rule 2 leaves no such room when the grid has two or more columns.  
> A long title's first line also needs an ending.  

  - **Recommendation**: **each under-card is shifted up by one title line less 4 px, and right by 16 px; the top card is at the left of the stack; a title's first line ends in an ellipsis.**  

    [X] ➡️ **Accepted**

    - Three shifts of 16 px are 48 px, which the 50 px of rule 1 allows for.  
      With two or more columns the shifts extend into the space beside the card, which is free because the grid is hidden.  
      The stack as a whole is centred under the tab bar, as the deck's card is today.  
      The under-cards carry the card's header colour and title style, and no header buttons.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**UA2. With `Skip` and `Full view` gone, how is the last card passed over, and how is a poll's full view reached?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-10 5:57 PM  
**Notes**: Recommendation accepted in file 2026-12-10: Recommendation B, the top card shows Show Poll Details, Share and Follow, and the last card is left by Back or Escape;  
the requirements now say so under "The top card's header and the last card".  

> A click on an under-card replaces `Skip`, but the last card has no card under it.  
> `Full view` has no replacement in the text.  
> The mockup's top card shows the Show Poll Details icon, Share and Follow, which today's deck card hides on purpose (contract C27).  

  - **Recommendation A** _(recommended)_: **the top card shows the Show Poll Details button, which opens the full view and returns to the deck on the same poll as `Full view` does today; the last card is left by Back or Escape; Share and Follow stay hidden.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the full view stays reachable through the control every other card uses;  
      leaving the last card by Back is what closing the deck already is.  
    - <u>Cons</u>: nothing on the last card itself says how to pass it.  


  - **Recommendation B**: **as A, and the top card also shows Share and Follow, as in the mockup.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: the deck's card is the grid's card, with nothing taken away.  
    - <u>Cons</u>: more controls on a card meant only for voting; their panels and messages would have to hold the card in place while open.  


  - **Recommendation C**: **no full view from the deck at all; the top card keeps today's reduced header.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the simplest deck; `deckFullViewOf` and its resume path are deleted.  
    - <u>Cons</u>: a voter who wants the graph or the notes of a poll before voting must leave the deck and find it.  


  - **Developer Resolution D**:  

    [ ] ➡️ **Not Accepted**

**UA3. What holds or cancels the 4 seconds, and what may the voter do during the animations?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-10 5:57 PM  
**Notes**: Recommendation accepted in file 2026-12-10: Developer Resolution C, Recommendation B with the Advance time constant (initially 3 s) in place of the 4 s;  
the requirements now say so under "Holding the advance".  

> Today the 3 s advance restarts on pointer or key activity on the card, waits while a panel of the card is open, and is cancelled by `Undo`.  
> The requirements give only "4 seconds, then a 2 second animation", which is 6 s per vote where today it is 3 s.  
> They do not say whether a second tap during the 4 s changes the vote, or what a click does while a card is spinning or flipping.  

  - **Recommendation A** _(recommended)_: **a fixed 4 s: activity does not restart it; an open panel of the card holds it; `Undo` or a changed vote during the 4 s is honoured (`Undo` cancels, a changed vote restarts the 4 s); a click on an under-card during the 4 s moves on at once; a card that is spinning or flipping takes no input.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the pace is predictable, which matters more now that each vote takes 6 s;  
      a voter in a hurry has the under-card click, and one who made a mistake has the whole 4 s.  
    - <u>Cons</u>: a voter still reading the result when the 4 s end loses the card.  


  - **Recommendation B**: **as today: activity on the card restarts the 4 s, and the rest as in A.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: nobody loses a card they are still looking at.  
    - <u>Cons</u>: a pointer that keeps moving holds the deck indefinitely, on top of an already longer wait.  


  - **Developer Resolution C**:  

    [X] ➡️ **Accepted**

    B except using the constants as referenced in the "Additional requirements" section above.

**UA4. What happens to the spin and the flip for a viewer who asked for reduced motion?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-10 5:57 PM  
**Notes**: Recommendation accepted in file 2026-12-10: the Recommendation, a 200 ms fade under reduced motion;  
the requirements now say so under "Reduced motion", with the Advance time in place of the 4 s.  

> A 2 s spin and a 1 s flip are large movements.  
> Today the deck's only animation runs under `prefers-reduced-motion: no-preference` (contract C34), and the site honours that setting elsewhere.  

  - **Recommendation**: **under `prefers-reduced-motion: reduce` the card fades out in 200 ms with no spin, flip or shrink; the 4 s message time is unchanged.**  

    [X] ➡️ **Accepted**

    - Spinning content is a known trigger for vestibular discomfort, and the setting exists for this.  
      The deck works the same; only the way a card leaves differs.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**UA5. How is an under-card reached by keyboard, by a screen reader and by touch?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-10 6:01 PM  
**Notes**: Recommendation accepted in file 2026-12-10: the Recommendation, each under-card's visible strip is a button named "Skip to: title", with the whole strip as its touch target;  
the requirements now say so under "Reaching an under-card".  

> The only way to pass a poll is a click on a strip one title line tall, about 24 px.  
> `Skip` was a focusable button 48 px tall.  
> Nothing is said about keyboard focus, an accessible name, or where focus goes when the top card leaves.  

  - **Recommendation**: **each under-card's visible strip is a button named "Skip to: title", in tab order after the top card; its touch target is the whole strip, at least 48 px wide; when a card leaves, focus moves to the new top card.**  

    [X] ➡️ **Accepted**

    - A button gives keyboard and screen-reader users the same action as a click.  
      The strip's height stays as the requirements give it (one title line less a few pixels), which is under the 48 px the site uses for touch targets;  
      that is accepted here because the strip is the full card width, and it is noted for the spec.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**UA6. The tooltip's wording is given for one case only.**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-10 5:57 PM  
**Notes**: Recommendation accepted in file 2026-12-10: the Recommendation, the tooltip is the bar's `title`, with its four wordings;  
the requirements now say so under "Tooltip wording".  

> "<verb> to vote" fits a bar that a click votes for.  
> It does not fit the voter's own choice on a tap poll (a click removes the vote), a ballot-face choice (a click selects; Cast votes),  
> or a viewer who may not vote (logged out, banned, poll closed).  
> Today a bar's native tooltip is its label and percentage, which matters when a long label is cut short.  

  - **Recommendation**: **the tooltip is the bar's `title`, so the browser shows it by the cursor: "Click to vote" on a bar a click votes for; "Click to remove your vote" on the voter's own choice of a tap poll; "Click to select" on a ballot-face choice; unchanged (label and percentage) wherever the viewer may not vote.**  

    [X] ➡️ **Accepted**

    - The verb is "Click" because a tooltip needs a pointer that hovers; touch-only devices show none, and their wording stays "Tap" in the first-vote hint.  
      Where a vote is possible the label and percentage leave the tooltip, since both are already printed on the bar.  
      The bar's accessible name is not changed.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**UA7. With the (?) button gone, what becomes of the instructions float it opened?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-10 5:57 PM  
**Notes**: Recommendation accepted in file 2026-12-10: the Recommendation, only the icon is removed and the floats stay;  
the requirements now say so under "The instructions float".  

> The float (`.voting-instruction-float`) is opened by the (?) button, and also by itself on an owner's unpublished poll.  
> The poll-notes float reuses its classes and its close button.  
> The requirements say only that another way to reach the instructions may be added later.  

  - **Recommendation**: **only the button is removed; the float, its self-opening on an unpublished poll and the notes float stay as they are, and the first-vote hint is unchanged.**  

    [X] ➡️ **Accepted**

    - The owner still needs to be told why an unpublished poll cannot be voted in.  
      Keeping the float's code also keeps the later "some way to access the voting instructions" a small change.  
      The full instructions remain in the maximized view.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**UA8. The additional requirement names one Animation duration, but there are two animations, and parts of this report still say 4 s.**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-10 6:01 PM  
**Notes**: Recommendation accepted in file 2026-12-10: the Recommendation, three named constants: Advance time 3 s, Spin duration 2 s, Flip duration 1 s;  
the requirements now say so under "Timing constants".  

> The additional requirement sets two adjustable constants: Advance time 3 s and Animation duration 2 s.  
> The requirements have two animations: the 2 s spin after a vote and the 1 s flip when a card is discarded.  
> It is not said whether the flip keeps its 1 s, or whether it too is adjustable.  
> Sections 1 to 4 of this report and its item BC3 were written for a 4 s wait and are not rewritten.  

  - **Recommendation**: **three named constants at the top of `votingDeck.js`: Advance time 3 s, Spin duration 2 s (the "Animation duration"), Flip duration 1 s; wherever this report says 4 s, read the Advance time.**  

    [X] ➡️ **Accepted**

    - Each timing is then changed in one place, and the CSS animations take their durations from the same values.  
      The flip keeps the 1 s the requirements give it.  
      With a 3 s Advance time the deck's pace is today's plus the spin, so BC3 becomes "the advance is animated", not "slower by 3 s".  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

### Needs Clarifications

None found.

## 11. Requirements Report Complete Report  
  
- **Requirements Report Document:** requirements/20261210-165536-voting-deck-stack/requirements-report.md  
- **Requirements Document:** requirements/new-20261210-121206/requirements.md → requirements/20261210-165536-voting-deck-stack/requirements.md  
- **Software Architecture Diagrams:** 5  
- **Inconsistencies:** 2  
- **Ambiguities:** 4  
- **Unspecified Aspects:** 8  
- **Needs Clarifications:** 0  
- **Research Results:** 0  
- **Breaking Changes:** 6  
- **Technical Debt items:** 5  
  
The requirements are ready for /speckit-specify.
To generate specs from the requirements document, use the `/speckit-specify` skill followed by the path (relative to the project root) to the requirements file.
At the prompt, Type:  
🟩 👉 /speckit-specify requirements/20261210-165536-voting-deck-stack/requirements.md  
