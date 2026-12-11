# Feature Specification: Voting Deck Stack

**Feature Branch**: `voting-deck`

**Created**: 2026-12-10

**Status**: Draft

**Input**: User description: "requirements/20261210-165536-voting-deck-stack/requirements.md": a further step in making
voting easy, after Streamlined Voting. The voting deck, which today shows one poll under Skip and Full view buttons,
becomes a stack of up to four cards: the top card is voted on, the cards under it show their titles, a vote sends the
top card away with an animation, and a click on an under-card passes the top card over. Two minor changes ride along: a
"Click to vote" tooltip on a choice bar, and the removal of the Voting Instructions icon from a card's header. The
decisions are those of the requirements report (IN1–IN2, AM1–AM4, UA1–UA8), all resolved, and of the Additional
Requirements (Advance time 3 s, Animation duration 2 s, both adjustable).

## Clarifications

### Session 2026-12-10

- Q: What happens to the top card when the voter voted on its poll in the full view and returns to the deck? → A: On
  return it starts its Advance time and then spins away, as if the vote had been cast on the top card.
- Q: Where is the page scrolled when a new card comes to the top? → A: The page scrolls so the top of the stack (the
  under-card strips and the new card's title) is in view; it does not scroll when that is already in view.
- Q: Which animation does a voted card use when the voter presses an under-card's strip during the Advance time? → A:
  The spin (Spin duration): spin always means "voted", flip always means "passed over".

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Vote through a stack of polls (Priority: P1)

A voter who has just voted on a poll presses "Keep Voting". Instead of one card under two buttons, they see a stack of
up to four poll cards. The top card is a normal poll card with every choice listed; the cards under it peek out above
and to the right, each showing the first line of its title, so the voter can see what is coming. The voter taps a
choice. The card confirms the vote with its usual message; after the Advance time the card spins away and shrinks to
nothing, and the card that was under it is now on top, ready for the next vote. When another poll is waiting it joins
the bottom of the stack. When the last poll has been voted on, the voter is back on the tab they started from, with no
"no more polls" message to dismiss.

**Why this priority**: This is the feature. The deck exists to lead a voter from one poll to the next; the stack shows
that more polls are waiting and makes each vote visibly "deal" the next card. Without it nothing else here has a
purpose.

**Independent Test**: On a tab with at least five polls the voter may vote in, vote on one, press Keep Voting, and vote
on each top card in turn without touching anything else. The stack, the leaving animation, the arrival of the fifth
poll and the return to the tab can all be observed.

**Acceptance Scenarios**:

1. **Given** a tab with six polls the voter may still vote in, **When** the voter votes on the first and presses Keep
   Voting, **Then** a stack of four cards is shown: the next poll in the tab's order on top, and three under-cards each
   showing the first line of its title.
2. **Given** the stack is shown, **When** the voter casts a vote on the top card and does nothing else, **Then** the
   vote's message is shown for the Advance time (3 s), after which the top card spins clockwise and shrinks until it
   has disappeared at the end of the Spin duration (2 s).
3. **Given** the top card has left after a vote, **When** the animation ends, **Then** the first under-card is the top
   card, shown as a full poll card the voter can vote on, and a waiting fifth poll has joined the bottom of the stack.
4. **Given** only one poll is left in the deck, **When** the voter votes on it and the card has left, **Then** the
   deck closes and the voter sees the tab the deck was opened from, scrolled where it was, with the votes cast in the
   deck shown on its cards and no end-of-deck message.
5. **Given** the top card of the stack, **When** it is shown, **Then** every choice of the poll is listed, with no
   "Show all choices" control.
6. **Given** a vote has just been cast on the top card, **When** the voter presses Undo, or taps their choice again to
   remove the vote, **Then** the card does not leave; it stays until the voter votes again or passes it over.
7. **Given** a vote has just been cast on the top card, **When** the voter keeps moving the pointer over the card or
   presses keys on it, **Then** the Advance time starts over with each such action, and the card leaves once the voter
   has been still for the Advance time.

---

### User Story 2 - Pass over a poll by choosing another (Priority: P2)

The voter does not want to vote on the top card. They click the strip of one of the cards under it. The top card
flips away to the left and shrinks to nothing, and the card they clicked is now on top. Cards that were between the two
are not thrown away: they stay in the stack under the new top card.

**Why this priority**: The Skip button is gone, so this is the only way to move on without voting. A voter stuck on a
poll they have no opinion about would otherwise have to leave the deck.

**Independent Test**: Open the deck with four cards, click the third card's strip, and check which card is on
top, which cards remain, and that the passed-over poll does not come back.

**Acceptance Scenarios**:

1. **Given** a stack of four cards A (top), B, C, D, **When** the voter clicks B's strip, **Then** A flips to
   the left and shrinks until it has disappeared at the end of the Flip duration (1 s), and B is the top card.
2. **Given** a stack A (top), B, C, D, **When** the voter clicks C's strip, **Then** A is discarded, C is the
   top card, and B and D remain under it in that order; no card other than A is discarded.
3. **Given** a card has been discarded without a vote, **When** the voter carries on through the deck, **Then** that
   poll does not return while the deck is open.
4. **Given** a vote was just cast on the top card and its Advance time is running, **When** the voter clicks an
   under-card's strip, **Then** the voted card leaves at once with the spin (not the flip), the vote stands, and
   the clicked card is the top card.
5. **Given** the top card holds choices the voter has selected but not cast, **When** the voter clicks an under-card's
   strip, **Then** the voter is asked to confirm discarding their choices before the card leaves, and the card
   stays if they decline.
6. **Given** the last card of the deck, which has no card under it, **When** the voter does not want to vote on it,
   **Then** Back or Escape closes the deck and returns to the tab.

---

### User Story 3 - A deck sized to the page, with the poll's own controls (Priority: P3)

On a phone the stack fits the screen: the cards are a little narrower than the grid's cards, so the under-cards'
edges have room at the right. On a wide screen the deck's cards are exactly as wide as the cards of the grid the voter
just left. The top card carries the controls the voter knows from the grid: Show Poll Details opens the poll's full
view and brings the voter back to the same card afterwards, and Share and Follow work as on any card.

**Why this priority**: The deck works without this, but a deck whose cards change size from the grid's, or that hides
the way to look closer at a poll, feels like a different product.

**Independent Test**: Open the deck at a phone width, at a two-column width and at a three-column width, and compare
the top card's width with a grid card's; then use Show Poll Details from the top card and return.

**Acceptance Scenarios**:

1. **Given** a page width at which the poll grid has one column, **When** the deck is open, **Then** each deck card is
   50 px narrower than a grid card at that width.
2. **Given** a page width at which the poll grid has two or more columns, **When** the deck is open, **Then** each deck
   card is exactly as wide as a grid card at that width.
3. **Given** the stack, **When** it is shown, **Then** each under-card is shifted right by 16 px from the card above it and up by
   its strip's height (the header's top padding plus one title line less 4 px), the top card is the leftmost and lowest, and the stack as a whole is centred
   under the tab bar.
4. **Given** a top card taller than 400 px, **When** the stack is shown, **Then** each under-card is 400 px tall;
   **and given** a top card shorter than 400 px, **Then** each under-card is as tall as the top card.
5. **Given** the top card, **When** the voter presses Show Poll Details, **Then** the poll's full view opens, and
   leaving it shows the deck again with the same poll on top; when the voter voted on it in the full view, the card
   then leaves after the Advance time as after any vote.
6. **Given** the top card, **When** it is shown, **Then** it has the Share and Follow buttons a grid card has for that
   poll and viewer.
7. **Given** an under-card whose title is longer than one line, **When** it is shown, **Then** its first line ends in
   an ellipsis.

---

### User Story 4 - Use the deck without a mouse, and without motion (Priority: P4)

A voter using the keyboard or a screen reader can pass over a poll as a mouse user can: each under-card's strip
is a button they can reach and that says where it leads. A voter who has asked their device to reduce motion sees the
cards fade away instead of spinning or flipping.

**Why this priority**: The deck replaces a plain, focusable Skip button with a pointer gesture and adds two large
animations; without this story the feature takes something away from these voters.

**Independent Test**: With the keyboard only, open the deck, tab to an under-card's strip, activate it, and check where
focus lands. With reduced motion requested, vote and pass over a card and watch how each leaves.

**Acceptance Scenarios**:

1. **Given** the stack, **When** the voter tabs past the top card's controls, **Then** focus reaches each under-card's
   strip in stack order, and each is announced as a button named "Skip to: " followed by that poll's title.
2. **Given** focus on an under-card's strip, **When** the voter activates it, **Then** the result is the same as a
   click on it.
3. **Given** a top card has left, by a vote or by being passed over, **When** the next card is on top, **Then** focus
   is on that new top card.
4. **Given** the voter has asked for reduced motion, **When** a top card leaves, **Then** it fades out in 200 ms with
   no spin, flip or shrink, and the Advance time is unchanged.
5. **Given** a touch device, **When** the voter taps anywhere on an under-card's strip, **Then** the tap counts
   as a press of that strip, across the strip's full width.

---

### User Story 5 - A tooltip that says what a click on a bar does (Priority: P5)

A voter rests the mouse on a choice bar. Today the card shows its "Show Poll Details" hint, which is about a different
control. Now that hint steps aside and a tooltip by the cursor says what clicking the bar will do: vote, remove the
vote, or select the choice.

**Why this priority**: A small clarity gain on every card, independent of the deck.

**Independent Test**: On a grid card, a deck card and a maximized card, rest the pointer on a bar in each of the four
situations below and read the tooltip.

**Acceptance Scenarios**:

1. **Given** a poll where a click on a bar casts the vote, **When** the pointer rests on a bar that is not the voter's
   choice, **Then** the tooltip reads "Click to vote".
2. **Given** such a poll on which the voter has voted, **When** the pointer rests on the voter's own choice, **Then**
   the tooltip reads "Click to remove your vote".
3. **Given** a poll whose choices are selected and then cast, **When** the pointer rests on a choice of its ballot, or
   on a result bar that opens the ballot, **Then** the tooltip reads "Click to select".
4. **Given** a viewer who may not vote in the poll (not logged in, not permitted, or the poll is not open), **When**
   the pointer rests on a bar, **Then** the tooltip is the choice's label and percentage, as today.
5. **Given** a card that shows the "Show Poll Details" hint while the pointer is over it, **When** the pointer is over
   a bar that takes a vote, **Then** the hint is hidden, and it returns when the pointer leaves the bar.

---

### User Story 6 - A card header without the Voting Instructions icon (Priority: P6)

The icon of a ballot box with a question mark is gone from the header of every poll card, on both of its faces. The
header's remaining buttons take up the freed space. Nothing else about instructions changes: the first-vote hint still
appears, the maximized view still shows the full instructions, and an owner's unpublished poll still explains itself.

**Why this priority**: A clean-up the testers asked for; it has no dependency on the deck and the least effect on what
a voter can do.

**Independent Test**: Look at a grid card's two faces and the deck's top card for the icon; open a maximized view for
the instructions; view an unpublished poll as its owner.

**Acceptance Scenarios**:

1. **Given** any poll card in the grid or the deck, **When** either face is shown, **Then** its header has no Voting
   Instructions icon, and no gap where it was.
2. **Given** a poll's maximized view, **When** it is shown, **Then** the full voting instructions are there as today.
3. **Given** an unpublished poll viewed by its owner, **When** its card is shown, **Then** the explanation that the
   poll is unpublished still appears by itself, as today.
4. **Given** an account that has never voted, **When** a votable card is shown, **Then** the first-vote hint appears as
   today.

---

### Edge Cases

- **Fewer than four polls**: the stack holds as many cards as there are polls; the last poll is a single card with
  nothing under it.
- **A very tall top card** (a poll with many choices): the under-cards' strips are at the top of the stack and scroll
  out of view with it; they are reached by scrolling up. When that card leaves, the page scrolls back so the top of
  the stack is in view.
- **A top card shorter than its under-cards would be**: cannot happen, since an under-card is never taller than the top
  card.
- **The vote is refused or fails**: the card says why, as today; the Advance time does not start and the card stays.
- **The vote waits in the page's queue**: the Advance time starts when the vote's answer arrives, not when the bar is
  tapped.
- **The voter changes the vote during the Advance time**: the Advance time starts over from the new vote's answer.
- **A panel of the top card is open** (notes, add-your-own-choice, share) when the Advance time would end: the card
  waits until the panel is closed, then the Advance time starts over.
- **Undo once the card is leaving**: not possible; the vote's message is dismissed when the card starts to leave. The
  vote can still be changed on the tab's card afterwards.
- **A click during a leaving animation**: a card that is spinning, flipping or fading takes no input; clicks on the
  under-cards are ignored until the new top card is in place.
- **The full view is opened during the Advance time**: the advance is cancelled; on return the same poll is on top
  and stays until the voter votes again or passes it over.
- **The voter votes in the full view**: on return to the deck the poll's card starts its Advance time and then spins
  away, as if the vote had been cast on the top card.
- **A waiting poll stops qualifying while the deck is open** (it closes, is deleted, or the voter votes on it
  elsewhere): it leaves the stack, or never joins it; the top card, if affected, shows its new state as any card does
  and can be passed over.
- **The page is resized or rotated across a column boundary**: the deck's cards take the width the rules give for the
  new column count.
- **Leaving the deck** by Back, Escape or a tab change: as today, including the confirmation when uncast choices would
  be lost.
- **The first-vote hint** in the deck: it is placed on the top card only.

## Requirements *(mandatory)*

### Functional Requirements

**The stack**

- **FR-001**: The voting deck MUST show the polls it holds as a stack of at most four cards: one top card and up to
  three under-cards. The former Skip and Full view buttons MUST NOT be shown.
- **FR-002**: The top card MUST be an ordinary, votable poll card that lists every choice of its poll, with no
  "Show all choices" control.
- **FR-003**: Each under-card MUST show only its poll's header colour and the first line of its title, ending in an
  ellipsis when the title is longer, and no header buttons.
- **FR-004**: The polls the deck holds, their order and the places "Keep Voting" is offered MUST stay as they are
  today: the polls of the tab shown that are open, published, votable by the viewer and not yet voted in by them, in
  the tab's order starting after the poll just voted in and wrapping round.
- **FR-005**: When the top card leaves, the card directly under it MUST become the top card, and the next waiting poll,
  when there is one, MUST join the bottom of the stack. When the top of the stack (the under-cards' strips and the new
  top card's title) is not in view at that moment, the page MUST scroll to bring it into view; otherwise the page MUST
  NOT scroll.

**Size and position**

- **FR-006**: At a page width where the poll grid has one column, a deck card MUST be 50 px narrower than a grid card
  at that width; where the grid has two or more columns, a deck card MUST be exactly as wide as a grid card.
- **FR-007**: The top card MUST be as tall as its content needs. Each under-card MUST have a height of
  min(400 px, height of the top card).
- **FR-008**: Each under-card MUST be shifted right by 16 px from the card above it in the stack, and up by the height
  of its strip: the card header's top padding plus one title line less 4 px, so that the first line of the title is
  visible except for its bottom 4 px; the stack as a whole MUST be centred under the tab bar.

**After a vote**

- **FR-009**: After a vote is cast on the top card, the vote's message MUST be shown for the Advance time, and the
  card MUST then leave with an animation in which it spins clockwise and shrinks until it has disappeared at the end of
  the Spin duration.
- **FR-010**: Only a cast vote MUST send the card away. After a vote is removed, or after Undo, the card MUST stay
  until the voter votes again or passes it over; the removal's message is still shown for the Advance time.
- **FR-011**: Pointer or key activity on the top card MUST restart the Advance time; a pointer or focus that only rests
  MUST NOT. An open panel of the card MUST hold the advance until it closes. A changed vote MUST restart the Advance
  time from the new vote's answer. Undo MUST cancel the advance.
- **FR-012**: A refused or failed vote MUST NOT start the Advance time.

**Passing over a card**

- **FR-013**: When the top card holds no vote of the voter, a press on an under-card's strip MUST discard the top card with an animation in which it flips to
  the left and shrinks until it has disappeared at the end of the Flip duration, and MUST bring the pressed card to the
  top (FR-015 gives the animation of a card that holds a vote). No other card may be discarded; the cards that were between the two MUST stay in the stack, in their order,
  under the new top card.
- **FR-014**: A poll discarded without a vote MUST NOT return while the deck is open.
- **FR-015**: A press on an under-card's strip during the Advance time MUST move on at once; the vote already cast
  stands. The voted card MUST leave with the spin of FR-009, not the flip: a card that holds the voter's vote always
  spins away, and only a card without it flips away.
- **FR-016**: When the top card holds selected but uncast choices, the voter MUST be asked to confirm before it is
  discarded, as on every other way off a card's voting face.
- **FR-017**: A card that is leaving MUST take no input, and presses on under-cards MUST be ignored until the new top
  card is in place. The vote's message, with its Undo, MUST be dismissed when the card starts leaving, so a vote cannot
  be undone on a card that is on its way out.

**Timing**

- **FR-018**: The Advance time (initially 3 s), the Spin duration (initially 2 s) and the Flip duration (initially
  1 s) MUST each be defined once, in one place, so that changing a value there changes both the waiting and the
  animation it governs.

**The top card's controls and the end of the deck**

- **FR-019**: The top card MUST show the Show Poll Details button; it opens the poll's full view and cancels any
  running advance, and leaving that view MUST show the deck again with the same poll on top. When the voter's vote on
  that poll was cast in the full view, the Advance time MUST start on return and the card MUST then leave as after a
  vote cast on the top card; otherwise the card stays.
- **FR-020**: The top card MUST show the Share and Follow buttons that a grid card shows for that poll and viewer.
- **FR-021**: When the last poll of the deck has been voted on or discarded, the deck MUST close and return the voter
  to the tab it was opened from, as its existing exit does. The "No more polls to vote on here." message and its Back
  button MUST NOT be shown.
- **FR-022**: Back, Escape and a tab change MUST leave the deck as they do today; they are the way past the last card.

**Access and motion**

- **FR-023**: Each under-card's strip MUST be a button reachable by keyboard after the top card's controls, in
  stack order, with the accessible name "Skip to: " followed by the poll's title; its press target MUST be the whole
  strip.
- **FR-024**: When a card leaves, focus MUST move to the new top card.
- **FR-025**: For a viewer who has asked for reduced motion, a leaving card MUST fade out in 200 ms with no spin, flip
  or shrink; the Advance time is unchanged.

**The bar tooltip (all cards)**

- **FR-026**: On every card whose bars take a vote (grid, deck and maximized), the tooltip shown by the cursor over a
  bar MUST read: "Click to vote" on a bar a click votes for; "Click to remove your vote" on the voter's own choice of a
  poll whose vote is cast by one tap; "Click to select" on a choice of a ballot, and on a result bar whose click opens
  the ballot with that choice ticked. Wherever the viewer may not vote it
  MUST stay the choice's label and percentage.
- **FR-027**: While the pointer is over a bar that takes a vote, the card's "Show Poll Details" hint MUST be hidden.
- **FR-028**: The tooltip MUST NOT change the name a screen reader announces for the bar.

**The Voting Instructions icon (all cards)**

- **FR-029**: The Voting Instructions icon (the ballot box with a question mark) MUST be removed from the header of a
  poll card, on both faces of the card.
- **FR-030**: Everything else about instructions MUST stay: the instructions panel and its opening by itself on an
  owner's unpublished poll, the poll-notes panel, the standing sentences on a card, the first-vote hint, and the full
  instructions in the maximized view.

**Unchanged**

- **FR-031**: The feature MUST NOT change how a vote is sent, queued or answered, any server behaviour, or what is
  stored in the browser; the deck MUST still show no streak, countdown or count of polls left.

### Key Entities

- **Voting deck**: the session of voting on one tab's remaining polls, one after another; it has an ordered list of
  polls, of which up to four are on screen as the stack.
- **Top card**: the one full poll card of the stack, on which the voter votes.
- **Under-card**: a waiting poll of which only a strip shows: the top of its card, with the first line of its title.
  Pressing the strip makes it the top card.
- **Pass over**: to send the top card away without voting on it, by pressing a strip. The requirements call this
  "discard"; the strip's accessible name says "Skip to:", by decision of the requirements report (UA5).
- **Advance time, Spin duration, Flip duration**: the three adjustable timings: how long a vote's message is shown
  before the card leaves, how long a voted card takes to leave, and how long a passed-over card takes to leave.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A voter can vote on four polls in a row in the deck with four taps and no other action, from Keep Voting
  to being back on the tab.
- **SC-002**: With the initial timings, an untouched deck moves from a cast vote to the next votable card in 5 s
  (3 s + 2 s); a press on an under-card brings the next votable card in 1 s when the top card holds no vote, and in
  2 s when it does.
- **SC-003**: Changing any one of the three timings takes one edit in one place, after which both the wait and the
  animation follow the new value.
- **SC-004**: At every page width from 320 px up, the deck's cards match the width rule exactly (grid card width, or
  50 px less in one column), and the whole stack fits the page with no horizontal scrolling.
- **SC-005**: Every action available in the deck by mouse (vote, undo, pass over, open the full view, leave) can be
  completed with the keyboard alone.
- **SC-006**: With reduced motion requested, no card in the deck rotates, flips or changes size at any time.
- **SC-007**: No poll is lost by passing over: after pressing the third card's strip in a four-card stack, three
  cards remain, and only the former top card is gone.
- **SC-008**: On every card where a click on a bar votes, resting the pointer on a bar shows exactly one message about
  that click, and none about another control.
- **SC-009**: No poll card anywhere on the site shows the Voting Instructions icon, and every instruction text that was
  reachable without the icon is still reachable the same way.

## Assumptions

- "The current panel that shows what was voted or removed" is the vote's message with its Undo action; in the deck it
  is shown for the Advance time instead of its usual duration elsewhere.
- Wherever the initial requirements say 4 seconds, the Advance time is meant; its initial value is 3 s, as the
  Additional Requirements correct it.
- "Animation duration" in the Additional Requirements is the Spin duration; the flip keeps its 1 s as a third timing.
- The 50 px rule applies at every width where the grid has one column, not only at the two phone ranges the
  requirements name as examples.
- Only the top card is a live poll card; under-cards are strips and cost no extra requests.
- A new card joins the bottom of the stack without an animation of its own.
- The Share dialog counts as "an open panel of the card" for holding the advance. The Follow message is not a panel and
  does not hold it.
- A poll with a ballot (choices selected, then cast) keeps its ballot face on the top card; its Advance time starts at
  its vote's answer, as for a one-tap vote.
- An under-card's strip is the header's top padding plus one title line less 4 px tall, which is under the 48 px the site uses for touch targets; it
  is accepted because the strip spans the card's full width (requirements report, UA5).
- The tooltip is the site's own tooltip, not the browser's: it is shown on hover and on keyboard focus. Its verb is
  "Click"; for these three texts it is not shown on a touch long-press, so a touch-only device shows none.
- A replacement way to reach the voting instructions from a card is out of scope; the requirements defer it.
- The earlier feature's deck rules that this one replaces (the Skip and Full view buttons, the end message, the
  3-second advance with no animation, the reduced deck-card header, the (?) button) are superseded; the rest of
  Streamlined Voting stands.
