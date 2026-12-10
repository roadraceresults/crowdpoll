# Feature Specification: Streamlined Voting

**Feature Branch**: `easy-voting`

**Created**: 2026-12-09

**Status**: Draft

**Input**: User description: "requirements/20261209-121846-streamline-voting/requirements.md": a tester found that a vote
takes too many clicks, that a clicked choice is not always selected, and that the Voting Instructions are repeated on
every poll. Voting becomes one tap where the vote can be changed, with Undo; other polls select and cast in place; the
instructions move behind a button; a first-time voter gets one hint; and a voting deck leads a visitor from one poll to
the next. The decisions are those of the requirements report (RS1–RS8, AM1, UA1–UA6, NC1), all resolved.

## Clarifications

### Session 2026-12-09

- Q: On a single-choice poll whose vote may be changed, how does a voter remove their vote once the Undo message has
  gone? → A: Tapping their own chosen bar again removes the vote, with the same message and Undo (Undo puts the vote
  back).
- Q: How much of a poll does the voting deck show? → A: A lean card: the title, the Read Me notes button, every choice,
  (?), Skip, and a button that opens the poll's full view; no Who Voted, line graph, Share or Follow in the deck.
- Q: How can a voter hold back the deck's automatic advance? → A: The advance waits while the voter is engaged with the
  poll; the 3 seconds start again when they stop (what counts as engaged is defined by the next answer).
- Q: Does a pointer or keyboard focus that is merely resting on the card after a vote hold the deck? → A: No. Only
  activity after the vote counts: moving the pointer over the card, pressing a key, touching the card, or having a panel
  open; each restarts the 3 seconds.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Vote with one tap (Priority: P1)

A logged-in voter looks at a poll card in the grid. The poll takes one choice and lets a vote be changed. The voter taps
the bar of the choice they prefer. The vote is cast at once, where they are: the bars move to the new counts, their bar
takes a check mark, and a short message says `You voted for "X"` with an Undo button. Nothing else on the page moves, and
they are not taken to another view. If they tapped the wrong bar they press Undo, or simply tap the right bar.

**Why this priority**: this is the tester's main complaint and the most common kind of poll. On its own it takes the
common vote from two to four taps and a change of view down to one tap in place.

**Independent Test**: on a single-choice poll whose vote may be changed, tap a bar in the grid and check that the vote is
recorded, the card shows it, and the page did not change view; then press Undo and check that the earlier state is back.

**Acceptance Scenarios**:

1. **Given** a logged-in voter who has not voted in a single-choice poll whose vote may be changed, **When** they tap a
   visible bar on the card, **Then** their vote for that choice is cast, the bars move to the new counts, that bar carries
   a check mark, and the card stays where it was in the same view.
2. **Given** that vote was just cast, **When** the voter looks at the page, **Then** a message reads `You voted for "X"`
   with an Undo button, and it goes away by itself after 6 seconds.
3. **Given** the message is still shown after a first vote, **When** the voter presses Undo, **Then** the vote is removed
   and the card shows the poll as before the tap.
4. **Given** a voter who had voted for A and just tapped B, **When** they press Undo while the message is shown,
   **Then** their vote is for A again.
5. **Given** a voter who has voted for A, **When** they tap the bar of B, **Then** their vote changes to B with the same
   feedback, without any confirmation step.
6. **Given** the card hides some choices under More choices, **When** the voter taps one of the visible bars, **Then**
   the vote is cast for that bar's choice exactly as when every choice is in view.
7. **Given** the vote is refused (for example the poll has just closed or gone into editing), **When** the refusal
   arrives, **Then** the card returns to what it showed before the tap and says why.
8. **Given** a voter who has voted for A in a single-choice poll whose vote may be changed, **When** they tap the bar of
   A again, **Then** their vote is removed, the check mark goes, a message reads `Your vote was removed.` with an Undo
   button, and Undo puts the vote for A back.
9. **Given** a voter who has not voted in a poll, **When** the card is first shown, **Then** no choice is marked or
   pre-selected.

---

### User Story 2 - Select and cast in place (Priority: P2)

Some polls cannot be voted with one tap: a poll that takes several choices, and a poll whose vote is final. On these the
voter taps the bars they want on the card itself; each tapped bar shows as selected, and a Cast button appears on the
card. They press Cast, and they are still where they were, looking at the result. A final-vote card keeps its warning
that the vote cannot be changed in view, and offers no Undo.

**Why this priority**: it gives the remaining polls the same "no detour" behaviour, and it protects the one vote that
cannot be taken back.

**Independent Test**: on a multiple-choice poll and on a final-vote poll whose choices fit the card, vote from the grid
in two taps (three or more when several choices are picked) and check that the view never changed.

**Acceptance Scenarios**:

1. **Given** a multiple-choice poll whose choices fit the card, **When** the voter taps a bar, **Then** that bar shows a
   ticked square check box, the Cast button appears on the card, and no vote has been cast yet.
2. **Given** one or more bars are selected, **When** the voter presses Cast, **Then** the vote is cast, the card shows
   the result with the voter's choices marked, and the voter is in the same view at the same place.
3. **Given** a final-vote poll, **When** its card is shown to a voter who may vote, **Then** "After voting you may not
   change your vote." is visible on the card without opening anything.
4. **Given** a final-vote poll, **When** the voter taps a bar, **Then** the bar is selected and the Cast button appears;
   the vote is cast only on Cast, and the message after it has no Undo.
5. **Given** a poll whose choices do not fit the card even after More choices, **When** the voter starts to vote,
   **Then** the full list opens in the larger (maximized) view, and after Cast the voter is returned to where they
   started.
6. **Given** a selection that has not been cast, **When** the voter leaves the card (Back, Escape, another view),
   **Then** they are asked whether to discard it, as today.

---

### User Story 3 - Instructions when asked for, and one hint for a newcomer (Priority: P3)

A regular voter sees poll cards without the paragraph of Voting Instructions that every card repeats today. A small (?)
button on each card opens the full instructions for that poll when wanted. Only a sentence that changes what the visitor
can do remains on the card. A voter who has never voted sees a single hint, "Tap a choice to vote", on the first poll
they can vote in; after their first vote it never appears again, on any device.

**Why this priority**: it answers the tester's second complaint and frees room on each card, but voting already works
without it.

**Independent Test**: open a tab of polls as an account that has voted before and check that no card shows the
instruction paragraph and that (?) opens it; then as an account that has never voted, check that exactly one hint is
shown, and that it is gone after the first vote.

**Acceptance Scenarios**:

1. **Given** a grid of poll cards, **When** a voter who may vote looks at an open poll whose vote may be changed,
   **Then** the card shows no Voting Instructions text.
2. **Given** any poll card, **When** the visitor presses its (?) button, **Then** a panel over the card shows the full
   Voting Instructions for that poll: how to vote, the voting dates, and who may vote.
3. **Given** a guest, **When** they look at a votable poll's card, **Then** "Log in to vote." is on the card.
4. **Given** a logged-in visitor who may not vote in a poll, **When** they look at its card, **Then** the reason is on
   the card.
5. **Given** a poll's owner looking at their unpublished poll, **When** the card is shown, **Then** the line saying it
   cannot receive votes yet, with its link to finish setting up, is on the card.
6. **Given** a card in the maximized view, **When** it is shown, **Then** its Voting Instructions panel is shown as
   today.
7. **Given** an account that has never voted in any poll, **When** a page of poll cards is shown, **Then** exactly one
   card, the first the visitor can vote in, shows the hint "Tap a choice to vote" on a touch device or "Click a choice to
   vote" with a mouse.
8. **Given** the hint is shown, **When** the visitor casts their first vote, **Then** the hint disappears and is not
   shown again on that account, in any browser.
9. **Given** the hint is shown, **When** the visitor closes it without voting, **Then** it stays closed until the page
   is loaded again.
10. **Given** a guest, **When** a page of poll cards is shown, **Then** no hint is shown.

---

### User Story 4 - Vote on one poll after another in a voting deck (Priority: P4)

A visitor who came for one poll is offered a way to keep going: after their vote, the message carries a "Keep voting"
button, and so does a poll shown maximized. It opens a voting deck that shows, one at a time, the other polls of the tab
they are on that they have not voted in. They vote,
see the result, and the next poll arrives by itself. A Skip button passes a poll without voting. When there is nothing
left, the deck says so and offers the way back.

**Why this priority**: it serves the second goal, many votes per visit, and builds on the first three stories. It is
also the newest part of the site: a view that does not exist today.

**Independent Test**: open the deck with at least three polls not yet voted in, vote on the first, skip the second, vote
on the third, and check that each step led to the next poll without any other action and that the end is announced.

**Acceptance Scenarios**:

1. **Given** a voter has just voted from a card and the tab holds another poll they can vote in and have not, **When**
   the vote's message is shown, **Then** it carries a "Keep voting" button; pressing it opens the deck on the next such
   poll of that tab, in the tab's order.
2. **Given** the tab holds no other poll the visitor can vote in and has not, **When** a vote's message or a maximized
   poll is shown, **Then** no "Keep voting" button is offered.
3. **Given** the deck is open, **When** it shows a poll, **Then** exactly one poll is shown as a lean card: its
   title, its Read Me notes button if it has notes, all of its choices, (?), Skip and a button to its full view, and
   no Who Voted, line graph, Share or Follow.
4. **Given** a single-choice poll whose vote may be changed is shown in the deck, **When** the voter taps a bar,
   **Then** the vote is cast, the result is shown, and after 3 seconds the next poll replaces it without a further tap.
5. **Given** a multiple-choice or final-vote poll is shown in the deck, **When** the voter selects and presses Cast,
   **Then** the result is shown and the deck advances in the same way.
6. **Given** the result of a vote is being shown, **When** the voter presses Undo, **Then** the vote is undone, the deck
   stays on that poll, and it does not advance until the voter votes again or presses Skip.
7. **Given** a poll is shown, **When** the voter presses Skip, **Then** the next poll is shown at once and no vote is
   cast.
8. **Given** the result is being shown, **When** the voter presses the button that replaces Skip ("Next"), **Then** the
   next poll is shown at once.
9. **Given** the last poll of the deck has been voted on or skipped, **When** the deck would advance, **Then** it says
   that there are no more polls to vote on and offers the way back to where the visitor opened it.
10. **Given** the deck is open, **When** the visitor leaves it (Back or Escape), **Then** they return to where they
   opened it, and the polls they voted in show their votes there.
11. **Given** the visitor asks their device for reduced motion, **When** the deck advances, **Then** the next poll
   appears without a sliding or flipping animation.

---

### Edge Cases

- **A voter still reading a result in the deck**: moving the pointer over the card, pressing a key, touching the card or
  opening one of its panels holds the deck; it advances 3 seconds after the last such activity, or at once on Next. A
  pointer or focus left resting on the card after the vote does not hold it.
- **Tap while scrolling a phone**: a touch that moves the page is a scroll, not a vote; only a tap that starts and ends
  on the same bar without scrolling casts or selects.
- **Votes faster than the site allows**: the site asks for a short wait between one visitor's votes. A tap made during
  that wait is shown on the card at once and sent when the wait is over; the voter is not told to wait. A second tap on
  the same poll before the first is sent replaces it. Taps on different polls are sent in the order made.
- **Leaving the page with a vote still waiting to be sent**: the visitor is asked before leaving, as for an uncast
  selection.
- **No connection**: the card returns to its earlier state and says the vote could not be sent.
- **Undo after the message has gone**: Undo is no longer offered; the vote is changed by tapping another bar, or removed
  by tapping the chosen bar again.
- **Reloading within a second of the first vote**: the vote may not be on the account's record yet, so the hint can
  appear once more; it is gone for good from the next page load.
- **Undo during the wait between votes**: it follows the same rule as any vote: shown at once, sent when allowed.
- **A second vote while a message is shown**: the new message replaces the old one; Undo then applies to the latest
  vote only.
- **The poll closes, is edited or is deleted between showing and tapping**: the vote is refused, the card says why and
  shows the poll's current state; in the deck the visitor can move on with Skip.
- **A bar too short to press**: on a touch device a pressable bar is at least 44 px high; choices that no longer fit go
  under More choices.
- **More choices**: a grid card keeps its size; Show all opens the poll's full view with every choice, where the same
  vote rules apply. A vote cast there leaves the voter in the full view, which they opened themselves.
- **A poll with "Add your own choice"**: adding a choice works as today; the added choice then votes like any other bar.
- **Cards that do not vote**: closed polls, polls not yet open and the Search tab's cards are unchanged; their bars cast
  nothing.
- **A voter with one vote in a multiple-choice poll who unticks it**: the Cast button reads as the removal it is, as
  today.
- **The first-vote hint when no card on the page can be voted in**: no hint is shown.
- **Keyboard and screen reader**: a bar is reachable by Tab and acts on Enter or Space exactly as a tap does; the vote,
  its message and the Undo button are announced.

## Requirements *(mandatory)*

### Functional Requirements

**The vote gesture**

- **FR-001**: On a single-choice poll whose vote may be changed, one tap or click on a visible choice bar MUST cast the
  voter's vote for that choice at once, with no further step.
- **FR-001a**: On such a poll the full (maximized) view MUST NOT offer its Vote tab: the bars are the only way to vote.
  Every other votable poll keeps the Vote tab.
- **FR-002**: A vote cast from a card MUST leave the voter in the same view, at the same place, and MUST never require
  Back to return to where they were.
- **FR-003**: A tap on another bar after voting MUST change the vote in the same way, with no confirmation beforehand.
- **FR-003a**: On a single-choice poll whose vote may be changed, a tap on the voter's own chosen bar MUST remove their
  vote, with the message "Your vote was removed." and an Undo button that puts the vote back.
- **FR-004**: A visible bar MUST always act on its own choice, whether or not other choices are hidden.
- **FR-005**: No choice may be pre-selected or marked for a visitor who has not voted in the poll.
- **FR-006**: On a multiple-choice poll and on a final-vote poll, a tap on a bar MUST select it on the card, a Cast
  button MUST appear on the card, and the vote MUST be cast only when Cast is pressed.
- **FR-007**: The full list of choices MUST open in the maximized view only when it cannot fit the card; after Cast from
  there the voter MUST be returned to where they started.
- **FR-008**: More choices (Show all) on a grid card MUST open the poll's full (maximized) view on its results face, with
  every choice listed, and MUST never by itself open a ballot or change the selection. Inside the full view on a phone,
  Show all and Show fewer MUST expand and collapse the list in place.
- **FR-009**: An uncast selection MUST still be protected by the existing "discard?" question on every way of leaving it;
  a one-tap vote leaves no uncast selection and MUST never raise that question.
- **FR-010**: A touch that scrolls the page MUST NOT cast or select.

**Feedback and Undo**

- **FR-011**: The card MUST show the tapped choice as chosen within 0.1 seconds of the tap, before the vote is confirmed.
- **FR-012**: When the vote is confirmed, the bars MUST move to the new counts, including for visitors who ask for
  reduced motion, and the voter's choice or choices MUST carry a check mark, so that the mark does not depend on colour.
- **FR-013**: After a vote the page MUST show a message `You voted for "X"` (naming every choice of a multiple-choice
  vote) for 6 seconds.
- **FR-014**: On a poll whose vote may be changed, that message MUST carry an Undo button; on a final-vote poll it MUST
  NOT.
- **FR-015**: Undo MUST restore the voter's state before the tap: their earlier choice or choices, or no vote.
- **FR-016**: Undo MUST be recorded as an ordinary vote or removal, so that the poll's vote history and its line graph
  show both the vote and its undo.
- **FR-017**: When a vote is refused or cannot be sent, the card MUST return to the state before the tap and MUST say
  why on the card.

**Rapid voting**

- **FR-018**: A tap made while the site's wait between a visitor's votes is running MUST be accepted on the card at once
  and sent when the wait is over, instead of being refused.
- **FR-019**: A later tap on the same poll before the earlier one is sent MUST replace it; votes on different polls MUST
  be sent in the order they were made.
- **FR-020**: The waits and limits the site applies to voting MUST NOT be shortened or bypassed by this feature.
- **FR-021**: A visitor leaving the page while a vote is still waiting to be sent MUST be asked first.

**Layout of the voting card**

- **FR-022**: The choice bars MUST be the card's one primary action; Share, Follow, Live Results and the (?) button MUST
  remain secondary icon buttons.
- **FR-023**: On a touch device, a bar that casts or selects MUST be at least 44 px high; choices that then do not fit
  MUST go under More choices.
- **FR-024**: A multiple-choice poll's bars MUST carry square check boxes; a single-choice poll's bars MUST carry no
  mark before the vote and a check mark on the chosen bar after it.

**Instructions and the hint**

- **FR-025**: A grid card MUST NOT show the Voting Instructions (how to vote, the voting dates, who may vote) as
  standing text.
- **FR-026**: Every poll card MUST carry a (?) button that opens the full Voting Instructions for that poll in a panel
  over the card, which closes by its Close button, Escape or a press outside it.
- **FR-027**: These sentences MUST remain on the card without pressing anything: "Log in to vote." for a guest; the
  reason a logged-in visitor may not vote; "After voting you may not change your vote." on a final-vote poll the
  visitor may still vote in; and the owner's line for an unpublished poll.
- **FR-028**: The lines of the card's foot ("You voted", the reason the poll is listed, the vote count) MUST stay.
- **FR-029**: The maximized view MUST keep its Voting Instructions panel.
- **FR-030**: The wording of the Voting Instructions MUST describe the new gestures (tap to vote; select, then Cast) for
  each kind of poll.
- **FR-031**: An account that has never voted in any poll MUST be shown one hint, "Tap a choice to vote" (touch) or
  "Click a choice to vote" (mouse), on the first card of the tab shown that it can vote in, and on no other card. While
  a poll the account can vote in is shown in the full (maximized) view or in the voting deck, that card MUST carry the
  hint instead, so that at most one hint is on screen.
- **FR-032**: Whether the hint is shown MUST be decided from the account's voting record, not from anything stored in
  the browser; once the account has voted in any poll the hint MUST never be shown to it again.
- **FR-033**: The hint MUST be closable; closing it without voting lasts until the page is loaded again.
- **FR-034**: A guest MUST NOT be shown the hint.

**The voting deck**

- **FR-035**: The site MUST offer a voting deck that shows one poll at a time as a lean card: the poll's title, its
  Read Me notes button where the poll has notes, every one of its choices, its (?) button, a Skip button, and a button
  that opens the poll's full (maximized) view.
- **FR-035a**: The deck's card MUST NOT show Who Voted, the line graph, Share or Follow; these remain in the full view.
- **FR-035b**: Opening the full view from the deck MUST stop the deck from advancing; leaving the full view MUST return
  the visitor to the deck on the same poll.
- **FR-036**: The deck MUST be opened by a "Keep voting" button, offered in two places: in the message shown after each
  vote (beside Undo where Undo is offered), and on a poll shown in the maximized view. The button MUST NOT be offered
  when the deck would be empty.
- **FR-037**: The deck MUST hold the polls of the tab the visitor is on, in that tab's order, starting with the poll
  after the one just voted in (or shown maximized) and continuing round to the polls before it, leaving out polls the
  visitor has already voted in and polls they cannot vote in.
- **FR-038**: Polls in the deck MUST be voted by the same rules as on a card (FR-001 to FR-021).
- **FR-039**: After a vote the deck MUST show the result and the vote's message, and MUST advance to the next poll by
  itself after 3 seconds.
- **FR-039a**: The advance MUST be held back by the voter's activity after the vote: moving the pointer over the card,
  pressing a key while focus is in the card, touching the card, or having its (?) or Read Me notes panel open. Each such
  activity MUST restart the 3 seconds from zero, and an open panel MUST hold the deck until it is closed. A pointer or
  keyboard focus that merely rests where it was when the vote was cast MUST NOT hold the deck.
- **FR-040**: While a result is shown, the Skip button MUST read "Next" and advance at once; Undo MUST cancel the
  advance and keep the deck on that poll.
- **FR-041**: Skip MUST move to the next poll at once without casting a vote; a skipped poll MUST NOT return in the same
  visit to the deck.
- **FR-042**: When no poll is left, the deck MUST say so and offer the way back to where it was opened.
- **FR-043**: Leaving the deck (Back, Escape) MUST return the visitor to where they opened it, through the site's
  common Back behaviour, with the votes cast in the deck shown on the cards there.
- **FR-044**: The deck MUST NOT use streaks, countdowns, or any device that pressures the visitor to continue.

**Scope**

- **FR-045**: The feature MUST apply to every voting card of the home page's tabs, in the grid and in the maximized
  view, at every screen width.
- **FR-046**: The Search tab's cards, closed polls, polls not yet open, Poll Management and Poll Administration MUST be
  unchanged.
- **FR-047**: Login MUST be unchanged: a guest's tap on a bar still leads to the login page.
- **FR-048**: The user documentation (README) and the generated list of Voting Instructions MUST describe the new
  behaviour.

### Key Entities

- **Poll**: has a choice mode (one choice or several) and a vote rule (the vote may be changed and removed, or is
  final); these two decide which vote gesture applies.
- **Vote**: the choices one voter currently holds in one poll; cast, changed, removed or undone, each recorded in the
  poll's vote history.
- **Pending vote**: a tap already shown on the card and not yet sent, at most one per poll, kept only while the page is
  open.
- **First-vote status**: whether an account has ever voted in any poll; known to the site from the account, and decides
  whether the hint is shown.
- **Voting deck**: an ordered list of polls the visitor can vote in and has not voted in, with a current position and
  the set skipped in this visit; it lasts only while it is open.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A vote on a single-choice poll whose vote may be changed takes 1 tap from the grid, with no change of
  view.
- **SC-002**: A vote on any other votable poll whose choices fit the card takes 2 taps for one choice (one more per
  additional choice), with no change of view.
- **SC-003**: No vote started on a bar of a grid card requires Back to return to the grid.
- **SC-004**: The voter sees their choice marked within 0.1 seconds of the tap.
- **SC-005**: A mistaken vote on a changeable poll can be reversed with 1 tap within 6 seconds.
- **SC-006**: In the voting deck, after a vote the next poll appears without any further tap, 3 seconds after the
  result is shown or after the voter's last activity on the card, whichever is later.
- **SC-007**: A voter can vote in 10 single-choice changeable polls in a row, from the grid or the deck, without once
  being told to wait before voting.
- **SC-008**: On a grid of polls shown to an account that has voted before, zero cards show standing instruction text,
  other than the sentences FR-027 keeps.
- **SC-009**: An account that has never voted sees exactly one hint per page, and zero hints after its first vote.
- **SC-010**: The full Voting Instructions of any poll are reachable in 1 tap from its card.
- **SC-011**: Every pressable choice bar on a touch device is at least 44 px high.

## Assumptions

- The two poll settings keep their meanings and stored names: a poll is single-choice or multiple-choice, and its vote
  is changeable (Dynamic-Vote) or final (Final-Vote). No per-poll setting is added to turn one-tap voting on or off.
- The tester's "click back" describes a card maximized before voting; the feature still guarantees that no vote from
  the grid needs Back.
- Votes go through the site's existing vote path; counting, the wait between votes, the vote history and the line graph
  work as today. The only new information the site gives a page is whether the account has ever voted.
- No analytics are collected: the success criteria are checked by tests, not measured from real visitors.
- Nothing new is stored in the browser, so the Privacy Policy's list of cookies and browser storage does not change.
- The vote's message uses the site's existing short-message style (snackbar), extended with an action button; 6 seconds
  is long enough to press it. It is shown on the card, directly under the bar voted for, over the bars below it, and
  not at the bottom of the window (TWEAK06).
- Defaults chosen for the voting deck where the requirements left it open: the result stays 3 seconds before the deck
  advances; multiple-choice and final-vote polls are voted in the deck as on a card; a skipped poll does not come back
  in the same visit; the end of the deck is a plain message with the way back.
- The deck's entry point and its list of polls were decided on 2026-12-09: a "Keep voting" button after a vote and on
  the maximized poll (FR-036), and the polls of the current tab in that tab's order (FR-037). From a poll shown
  maximized, the deck takes the polls of the tab that view sits over. How a logged-in visitor's linked poll is shown is
  confirmed during implementation; a guest's is shown over Trending, where a guest cannot vote and the deck is not
  offered.
- The existing discard question, the common Back behaviour and the floating instruction panel are reused as they are.
- "Select, then Cast" happens on the card's ballot face: a tap on a bar turns the same card over, in place, to its list
  of choices with that choice ticked and the Cast button under it. No second selection mode is drawn on the results
  face.
- The colour contrast rules of the site's colour tables hold for the check mark, the selected state and the new buttons
  in both colour schemes.
