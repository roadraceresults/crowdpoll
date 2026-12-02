# Feature Specification: Voting Face and Voting Instructions

**Feature Branch**: `voting2`

**Created**: 2026-11-29

**Status**: Draft

**Input**: User description: "requirements/20261129-003702-voting-face-instructions/requirements.md": make a poll's
bars the way into voting (the "Cast Your Vote" button goes, so phone cards are shorter, and wide cards show more bars), tell the voter how the poll works in
a composed "Voting Instruction" paragraph, show selected choices in white text, start the Cast button disabled until the
selection changes, ask before unsaved choices are discarded, shorten the phone ballot's rows, and reword the add-your-own
choice field and its refusal message. The requirements report
(`requirements/20261129-003702-voting-face-instructions/requirements-report.md`) resolved 24 findings; their decisions
are written into the requirements and carried here.

## Clarifications

### Session 2026-11-29

- Q: What does "Discard" restore for a voter who has already voted (Dynamic-Vote poll, changed selection)? → A: The selection returns to what the voting face opened with: the recorded vote, or nothing before a first vote.
- Q: What does the instruction's third line say when the viewer cannot vote now (guest; viewer not allowed to vote; poll closed, waiting to open or being edited)? → A: Guest: "There are <n> choices. Log in to vote."; not allowed, or poll closed / waiting / being edited: "There are <n> choices."

## User Scenarios & Testing *(mandatory)*

Terms used throughout:

- **Poll card**: the card that shows one poll, compact in a tab's grid or maximized. It has a **front face** (the
  results, one bar per choice) and a **voting face** (the ballot, one selectable row per choice).
- **Cast button**: the voting face's submit button, labelled "Cast this vote" or "Cast these votes" (and "Remove this vote",
  or "Remove these votes" for a recorded vote of two or more choices, when a voter on a poll that lets votes change
  clears every choice). A long maximized ballot shows a second copy at
  the top; both behave as one.
- **Votable**: the poll is open, not being edited, and the signed-in viewer may vote in it.
- **Final-Vote poll**: a poll whose vote cannot be changed once cast; a **Dynamic-Vote poll** allows changes.

### User Story 1 - A bar opens the voting face (Priority: P1)

A signed-in voter sees a poll card and clicks or taps the bar of the choice they want. The card turns straight to its
voting face with that choice already selected, so they only have to press Cast. The "Cast Your Vote" button is gone
from every card, which makes phone cards shorter and gives wide cards' bars more room.

**Why this priority**: it is the feature's core change: it removes a step from voting and the button that took the
space. Every other story builds on the voting face this one opens.

**Independent Test**: on the Home tab, click a bar of an open poll the viewer has not voted in; the voting face opens
with that choice selected and Cast enabled; no card on any tab shows "Cast Your Vote".

**Acceptance Scenarios**:

1. **Given** an open poll the viewer has not voted in, with a ballot of 10 rows or fewer that fits the card, **When**
   they click a bar, **Then** the compact card turns to its voting face, that choice is selected, and Cast is enabled.
2. **Given** an open poll whose ballot has more than 10 rows (choices plus the add-your-own row, when shown), or does
   not fit the card by today's rule, **When** the viewer clicks a bar, **Then** the poll opens maximized on its voting
   face with that choice selected.
3. **Given** the clicked choice's row is out of sight on the voting face, **When** it opens, **Then** the ballot is
   scrolled so the row is visible, clear of the page's fixed header, and the row has the keyboard focus.
4. **Given** the viewer has already voted in the poll, **When** they click any bar, **Then** the voting face opens at
   its top with their recorded vote selected, the click changes nothing, and Cast is disabled.
5. **Given** a guest (not signed in), **When** they click a bar, **Then** they are sent to log in, as the removed
   button did; the maximize control and the title still open the maximized results for a guest.
6. **Given** a poll that cannot be voted in (closed, waiting to open, being edited, a viewer who may not vote, or the
   Search tab), **When** the viewer clicks a bar, **Then** the card behaves as a bar does today for such a poll, and the
   closed, editing or state message shows where it does today; a viewer who may not vote reads why in the Voting
   Instructions (FR-033).
7. **Given** a keyboard user on a votable poll, **When** they Tab through a card, **Then** each result bar is reachable,
   announced as "Vote: <choice>", and opens the voting face with Enter or Space.
8. **Given** the viewer has just cast a vote, **When** they click a bar before the card's short post-vote pause ends,
   **Then** nothing happens.

---

### User Story 2 - The voter is told how to vote (Priority: P1)

Above the choices, the card shows a "**Voting Instructions:**" paragraph composed for this poll and this viewer: when
voting opens or closes, who may vote, how many choices to select and which button to press. Without a "Cast Your Vote"
button, this paragraph is what tells a new voter that the bars are the way in.

**Why this priority**: with the button gone (Story 1), a voter needs to be told what to do; it also answers the
questions voters ask most (when, who, how many).

**Independent Test**: open polls of each kind (waiting, open with and without an end, closed; public, link-shared,
invitation-only; single and multiple choice; voted and not) and compare each card's paragraph with the rules below.

**Acceptance Scenarios**:

1. **Given** any poll card's voting face, **When** it is shown, **Then** a paragraph beginning with a question-mark icon and
   "**Voting Instructions:**" (in bold) appears above the choices, followed on the same line by one sentence from each
   of the three rules (FR-010 – FR-012), flowing as one paragraph.
2. **Given** the viewer has not voted in the poll, **When** its front face is shown, **Then** the same paragraph appears
   above the bars, below the poll's notes when it has notes.
3. **Given** the viewer has voted in the poll, **When** its front face is shown, **Then** the paragraph does not appear
   there (it still appears on the voting face).
4. **Given** the paragraph is longer than the space it is given, **When** it is shown, **Then** it is cut to the same
   number of lines as the poll's notes with a "read more" link; "read more" shows the whole paragraph in place, ending
   with a "read less" link that cuts it back.
5. **Given** the poll opens or closes, a choice is added, or the viewer votes while the card is shown, **When** the card
   next updates, **Then** the paragraph reflects the new state.
6. **Given** a multiple-choice poll, **When** its voting face is shown, **Then** the separate help line "You may select
   more than one choice." no longer appears, nor (FR-034) the line under the ballot.

---

### User Story 3 - Cast only when something changed, and no choices lost by accident (Priority: P2)

On the voting face, Cast starts disabled and becomes enabled only once the selection differs from what the face opened
with. If the voter tries to leave with a selection they have not cast, a dialog asks whether to cast it or discard it.

**Why this priority**: it protects a vote the voter meant to cast; it matters once Story 1 makes selecting a choice a
single click.

**Independent Test**: open a voting face, change the selection, then flip back; the dialog appears; each of its
buttons does what FR-020 says.

**Acceptance Scenarios**:

1. **Given** the voting face opens with the viewer's recorded vote (or no selection), **When** nothing has changed,
   **Then** Cast is disabled; **When** the selection changes, **Then** Cast is enabled; **When** it returns to what it
   was, **Then** Cast is disabled again.
2. **Given** the voting face was opened by a bar click that selected a choice, **When** it opens, **Then** Cast is
   already enabled (that selection is a change).
3. **Given** Cast is enabled, **When** the voter uses the flip-back control, the maximized view's back arrow, the
   minimize control, Escape on the maximized view, or the browser's back button on the maximized view, **Then** a
   dialog headed "Discard vote?" (one choice) or "Discard votes?" (several) appears with the text "Your new vote has
   not been cast yet. Do you want to cast this vote?" (or "Your new votes have not been cast yet. Do you want to cast
   these votes?"); when the change removes the recorded vote, it is headed "Discard change?" with the text "Your vote
   has not been removed yet. Do you want to remove it?".
4. **Given** the dialog, **When** the voter chooses "Discard vote" / "Discard votes" (or "Keep my vote" for a
   removal), **Then** the selection returns to
   what the voting face opened with (their recorded vote, or nothing before a first vote), the recorded vote is
   unchanged, and the action they started (flip back, minimize, go back) completes.
5. **Given** the dialog, **When** the voter chooses "Cast this vote" / "Cast these votes", **Then** the vote is
   submitted and, once recorded, the action completes; **if** the vote is refused, the dialog closes, the voter stays
   on the voting face and the refusal is shown as it is today.
6. **Given** the dialog, **When** the voter presses Escape, **Then** it closes and they stay on the voting face with
   their selection; a click outside the dialog does nothing.
7. **Given** Cast is enabled on a compact card, **When** the voter leaves the page (browser back, closing the tab,
   following a link off the page), **Then** the browser's own "leave this page?" prompt appears.
8. **Given** the site turns the card back by itself (the poll goes into editing or closes), **When** that happens,
   **Then** no dialog appears and the selection is kept, as today.

---

### User Story 4 - Easier-to-read selected choices (Priority: P2)

On the voting face, a selected choice's text and mark are white, on every choice colour and in both colour schemes,
because users found white easier to read than the black some colours use today.

**Why this priority**: a direct readability request from user testing; independent of the other stories.

**Independent Test**: select each choice of a poll that uses pale colours, in Light and Dark; each selected row shows
white text that meets the 4.5:1 contrast minimum.

**Acceptance Scenarios**:

1. **Given** any choice colour and either colour scheme, **When** a row is selected, **Then** its text and selection
   mark are white.
2. **Given** a pale choice colour on which white would fall below 4.5:1, **When** the row is selected, **Then** its
   fill is a deeper shade of the same colour, deep enough for white to reach 4.5:1.

---

### User Story 5 - Wording and size touches (Priority: P3)

The add-your-own choice field and its refusal speak more politely, the field's corners match the bars, and the phone
ballot's rows are slightly shorter.

**Why this priority**: small polish, each change independent.

**Independent Test**: inspect the add-your-own field on touch and keyboard devices, submit a refused choice, and
measure the phone ballot's rows.

**Acceptance Scenarios**:

1. **Given** a poll that lets voters add choices, **When** the field is empty, **Then** its placeholder reads "You may
   enter your own choice, then press ↵." on a touch-only device and "You may enter your own choice, then press Enter."
   otherwise.
2. **Given** a voter adds a choice that uses language the site does not permit, **When** it is refused, **Then** the
   message reads "The added choice uses language that is not permitted."
3. **Given** the add-your-own field on either face, **When** it is shown, **Then** its corners are rounded like the
   choice bars'.
4. **Given** the phone layout, **When** the voting face is shown, **Then** each row is 4 px shorter than today
   (48 px instead of 52 px), with the same text size; the wide layout's rows are unchanged.

---

### Edge Cases

- A poll with no end date that is open: the instruction has no dates sentence.
- A poll waiting to open that also has an end date: "Voting opens on <start>, and closes on <end>."
- The creator viewing their own invitation-only poll is not told "You have been invited"; they read "Only the people
  you invite may vote in this poll."
- A voter on a Final-Vote poll who has voted opens the voting face: the instruction says they have already voted and
  the vote cannot be changed.
- A guest reads "Log in to vote."; a logged-in viewer who may not vote reads why as the first sentence (FR-033);
  anyone on a closed, waiting or being-edited poll gets no "how" sentence, beside the card's own message.
- A multiple-choice ballot with one choice selected shows "Cast this vote"; the voting face's instruction, written
  before anything is selected, still names "Cast these votes", while the front face's names "Cast this vote" (a click
  there opens the ballot with that one choice).
- The bar click lands while the poll is switching into editing: the card shows the editing message and does not turn.
- The add-your-own row is in a bar's place on the front face: clicking it focuses its field and never opens the voting
  face.
- "More choices" (a compact card's last row) still opens the maximized view on the voted choices; it is not a choice.
- The dialog's Cast is refused because the poll just closed: the dialog closes and the closed message shows.
- A tablet (wide layout, touch-only) is told to "tap"; a narrow desktop window with a mouse is told to "click".

## Requirements *(mandatory)*

### Functional Requirements

**Opening the voting face (Story 1)**

- **FR-001**: The "Cast Your Vote" button MUST be removed from every poll card, compact and maximized, on every tab
  (Home, Your Polls, Shared With You, Your Votes, Trending, Following, Search) and on a poll's own page; the card's
  action row keeps Live Results alone.
- **FR-002**: On a votable poll, a click or tap on a result bar MUST open the voting face, performing the checks the
  removed button performed (sign-in, editing, blocked viewer).
- **FR-003**: The voting face MUST open maximized when today's rule says so, or when the ballot has more than 10 rows
  (the poll's choices plus the add-your-own row when it shows); otherwise it MUST open on the compact card. When a
  bar click opened the voting face maximized, a successful Cast, or turning back (once any unsaved choice is
  settled), MUST return to the poll grid, as Minimize does; a card the viewer maximized first stays maximized.
- **FR-004**: When the card shows every choice (no "More choices" row, and on a maximized card no collapsed "Show
  all" row), a bar click MUST select that bar's choice on the voting face, whether or not the viewer has voted: alone
  on a single-choice poll, added to the selection on a multiple-choice poll. When its row is out of sight it MUST be
  scrolled into view clear of the fixed header, and the row MUST take the keyboard focus. A choice other than the
  recorded vote is a changed vote (Cast enabled); the recorded choice shows the existing vote (Cast disabled).
- **FR-005**: When the card leaves choices out (a "More choices" row, or a collapsed "Show all" row), a bar click MUST
  open the voting face at its top and MUST NOT change the selection (the recorded vote, or none), voted or not.
- **FR-006**: A guest's bar click MUST send them to log in.
- **FR-007**: Where no vote can be cast, a bar MUST keep its current behaviour, and the closed, editing and state
  messages MUST show as they do today; the reason a viewer may not vote is in the Voting Instructions (FR-033).
- **FR-008**: On a votable poll, each result bar MUST be keyboard-reachable, announced as "Vote: <choice>", and
  activated by Enter or Space.
- **FR-009**: During the short pause after a vote is cast (during which the removed button was disabled), a bar click
  MUST do nothing.

**Voting Instruction (Story 2)**

- **FR-010**: The paragraph MUST sit in a box with the notes' background, text colour and rounded corners, and begin
  with the avatar menu's FAQ question-mark icon and "Voting Instructions:" in bold, followed on the same line by the
  sentences of FR-010 – FR-012 as one flowing paragraph (no forced line breaks), in the order how to vote (FR-012),
  dates (FR-010), who may vote (FR-011); an empty sentence is left out. The dates sentence:
  - waiting to open: "Voting opens on <start>." or, with an end, "Voting opens on <start>, and closes on <end>.";
  - open with an end: "Voting opened on <start>, and closes on <end>." or, with no start, "Voting closes on <end>.";
  - open with no end: none;
  - closed: "Voting has closed.", and nothing else: a closed poll's paragraph has no other sentence.
  
  Dates MUST be written as a short date and time in the viewer's locale and time zone (e.g. "Dec 3, 2026, 5:00 PM").
- **FR-011**: A sentence MUST say who may vote:
  - invitation-only: "This is a Private Poll: you have been invited. Only people who have been invited may vote in or
    view this poll.", and to the poll's creator "This is a Private Poll: only people you invite may vote in or view
    this poll.";
  - private, shared by link: "This is a Private Poll: only those who have been sent the link may vote in or view this
    poll.";
  - public: "This is a Public Poll: anybody may vote in or view this poll." (TWEAK89, TWEAK93: "may")

  Wherever a Voting Instruction is shown (the card's box, the maximized panel, the phone's floating panel), "Cast this
  vote", "Cast these votes", "Private Poll", the "vote" of "may vote in" and the word "view" MUST be bold; a voted
  choice's label is never searched (TWEAK92). So MUST, in any case, "click a bar" / "tap a bar", "click one of the
  other choices" / "tap one of the other choices", "select a choice", "select one of the <n> choices", "select one
  or more of the <n> choices", "Remove this vote", "Remove these votes", "You voted" (TWEAK99) and "Public Poll" (TWEAK105).
- **FR-012**: A sentence MUST say how to vote, where <n> is the poll's number of choices and the verb is "tap" on a
  touch-only device and "click" otherwise:
  - may vote (not voted yet, or a Dynamic-Vote poll), single choice: on the front face "Select one of the <n>
    choices below. Then press|click "Cast this vote".", on the voting face "Select one of the <n> choices below. Then
    press|click "Cast this vote".";
  - may vote, multiple choice: on the front face "Select one of the <n> choices below. Then press|click "Cast this
    vote".", on the voting face "Select one or more of the <n> choices below. Then press|click "Cast these votes".";
    either followed by "You may select more than one choice." and, on a Final-Vote poll, "After voting you may not change
    your vote.", otherwise "You may change your vote any number of times until voting closes.";
  - has voted on a Final-Vote poll: "You voted: <voted>. This poll does not allow a vote to be changed." (TWEAK105)
    (no count of the choices, on either face, anywhere);
  - a guest (not signed in) on a poll open for voting: "Log in to vote.";
  - a logged-in viewer who is not allowed to vote, on a poll that has not closed: the reason (FR-033);
  - a poll that is closed, waiting to open or being edited: none (the card's own closed, waiting or editing message
    says why).
  
  "May vote" in the first two cases means signed in, allowed to vote, and the poll is open for voting.
- **FR-013**: The paragraph MUST appear above the choices on every voting face (under the title), and above the bars
  on the front face (below the notes, when there are notes), before and after the viewer votes. After a vote, the
  front face's "how" sentence is "You voted: <voted>. To change your vote, <verb> a bar below.
  Then change your selection[s] followed by "Cast this vote". You may change your vote any number of times until voting closes."
  (on a single-choice poll whose front shows every bar, "You voted: <voted>. To change this, select a choice below,
  followed by "Cast this vote". You may change your vote …", as the bar tapped is the new selection) or, on a
  Final-Vote poll, "You voted: <voted>. This poll does not allow a vote to be changed." (TWEAK105), where <voted>
  names the recorded choices in the poll's order, each label in double quotes and italics ("A", "A" and "B", "A", "B"
  and "C").
- **FR-014**: The paragraph MUST be cut to the notes' number of lines with "read more..." when it overflows, its last
  line cut to half its width with "read more..." beside it, as the notes do; "read more..." MUST expand it in place and
  show "read less" at its end, which cuts it back. Both links MUST look like the notes' "read more..." (bold, a pill in the
  notes' background, white on green 100 % on hover); the notes' link is bold too. The notes' own "read more" is unchanged.
- **FR-015**: The paragraph MUST be recomposed whenever the card updates, so it always reflects the poll's current
  state and the viewer's vote.
- **FR-016**: The help line "You may select more than one choice." MUST be removed from the voting face; the line under
  the ballot was kept at first, and is removed by FR-034.

**Cast and leaving the voting face (Story 3)**

- **FR-017**: Each copy of the Cast button MUST be disabled when the voting face opens and whenever the selection
  equals the one it opened with, and enabled whenever it differs; a selection made by the opening bar click counts as
  a difference, and so does clearing a recorded Dynamic-Vote poll's choices ("Remove vote").
- **FR-018**: While Cast is enabled, the flip-back controls, the maximized view's back arrow, the minimize control,
  Escape on the maximized view, and the browser's back button on the maximized view MUST open the discard dialog
  instead of leaving at once.
- **FR-019**: The dialog MUST be headed "Discard vote?" (one choice selected) or "Discard votes?", say "Your new vote
  has not been cast yet. Do you want to cast this vote?" (or the plural "Your new votes have not been cast yet. Do you
  want to cast these votes?"), and offer "Discard vote" / "Discard votes" and the Cast button's own label as its
  primary action; when the change removes the recorded vote (nothing selected), it MUST instead be headed "Discard
  change?", say "Your vote has not been removed yet. Do you want to remove it?", and offer "Keep my vote" and "Remove
  vote" as its primary action; it MUST look like the poll admin page's "Discard changes?" dialog.
- **FR-020**: "Discard" (or "Keep my vote" when the change removes the vote) MUST return the selection to the one the voting face opened with (the recorded vote, or none
  before a first vote), leave the recorded vote unchanged, and complete the action that opened the dialog; Cast MUST submit and,
  once the vote is recorded, complete that action; a refused vote MUST close the dialog, keep the voting face and
  selection, and show the refusal; Escape MUST close the dialog and keep the voter on the voting face; a click outside
  it MUST do nothing.
- **FR-021**: While Cast is enabled, leaving the page MUST trigger the browser's own leave-page prompt.
- **FR-022**: A flip the site makes by itself (the poll enters editing or closes) MUST NOT open the dialog and MUST keep
  the selection, as today.

**Selected rows (Story 4)**

- **FR-023**: A selected row's text and selection mark MUST be white in both colour schemes, on a fill that is the
  choice's bar colour darkened as needed for white to reach at least 4.5:1; the project's colour-contrast rules MUST
  record this rule.

**Touches (Story 5)**

- **FR-024**: The add-your-own placeholder MUST read "You may enter your own choice, then press ↵." on a touch-only
  device and "You may enter your own choice, then press Enter." otherwise.
- **FR-025**: The refusal for a choice using language the site does not permit MUST read "The added choice uses
  language that is not permitted."
- **FR-026**: The add-your-own field MUST have the same corner rounding as the choice bars, on both faces.
- **FR-027**: In the phone layout, each voting-face row MUST be 48 px tall (4 px less than today) with unchanged text
  size; the wide layout's rows MUST be unchanged.
- **FR-028**: On a maximized card wider than the phone layout (> 640 px), the Voting Instruction MUST show in a panel
  first in the right column, in full (no clamp, no read more): "(?) Voting Instructions:" on a line of its own, then
  each sentence on its own line, without the word "below"; it MUST follow the face shown, and the card MUST then show
  no Voting Instruction box of its own. The phone layout and the grid keep the box in the card.
- **FR-029**: On a maximized card outside the phone layout, a right-column panel with 25% or less of the card's height
  beside it (it starts in the card's bottom quarter, or below the card) MUST move below the card, across both columns, and every panel after it MUST follow, in order; the
  arrangement MUST follow the card's and the panels' heights as they change, and minimizing MUST put every panel back.
- **FR-033**: A logged-in viewer who may not vote MUST read why as the Voting Instructions' first sentence, on both
  faces and in the maximized panel, on any poll that has not closed: "You do not have permission to vote.", "You have
  been removed from this poll and cannot vote in it." or "You are not invited to this poll."; the card's separate
  blocked message is gone. Such a viewer MUST get no who sentence: the reason takes its place.
- **FR-032**: On a grid card (not maximized) whose front leaves choices out under a "More choices" row, before a vote, the
  front's how sentence MUST read "<Verb> a bar below. Then select one [or more] of the <n> choices. Followed
  by "Cast this vote"." then, on a multiple-choice poll, "You may select more than one choice.", then the change sentence
  (for a single-choice poll too).
- **FR-036**: On every device, a card's foot MUST be one run of text, wrapping only when it must: the vote count,
  "You voted" or the vote notice, and why the poll is listed, in that order, each shown part after the first preceded
  by a bullet (•), each keeping its colour, face, weight and style; a hidden or empty part takes no room and no
  bullet (TWEAK87).
- **FR-035**: In the phone layout (≤ 640px), a grid card's Voting Instruction box MUST show its 1.5 lines, as on other
  devices, with "read more..." beside the half line when there is more (TWEAK91); "read more..." MUST open the whole instruction in a panel floating over the card, as
  wide as the viewport, its bottom on the bottom of the card's box (TWEAK98), and again on the new face's box whenever the card turns
  (TWEAK103), with an X (`--crowdpoll-color-control`, cross in
  `--crowdpoll-color-on-control`) that closes it. The viewer MUST be able to drag it up and down, never above the card's
  top or below its bottom; it MUST scroll with its card, stay open when the card turns to its voting face (its text
  then the voting face's grid instruction) and follow every change of the vote. Maximizing the card, the card leaving
  the page, the card returning from its voting face to its front (TWEAK104) or another card's panel opening MUST close
  it; one panel is open at a time (TWEAK86). The card's own box stays
  shown under the open panel (TWEAK98); the panel's text has the same margin left and right, and the X
  the same margin right as above, the lines below the X running out to the right margin (TWEAK88). In the maximized view
  on a phone, "read more..." opens the box in full with no "read less": the same X, placed and wrapped around as on the
  panel, closes it back to its 1.5 lines (TWEAK101).
- **FR-037** (TWEAK115): The floating Voting Instructions panel and the maximized box's X of FR-035 MUST apply on every
  device, not only in the phone layout: above it, a grid card's "read more..." opens the panel as wide as the card, and a
  maximized card's "read more..." opens the box in full, closed with the X; "read less" is no longer shown.
- **FR-038** (TWEAK116): On every card and device, a poll that takes the viewer's own choices MUST show an "Add your own
  choice" button, styled as More choices, at the left of the bars' foot row (beside More choices when it shows), on both
  faces; it MUST open a floating panel like the Voting Instructions panel, its bottom on the bottom of the last bar,
  holding "This poll allows you to add your own choice.", an underlined "New Poll Choice" field ("enter your choice
  here") and Cancel and Save. The add-your-own field row MUST no longer be shown.
- **FR-039** (TWEAK131, TWEAK139): In the phone layout, a maximized card MUST show the Poll Tab Menu in the card's
  header, under the title (TWEAK139; it was above the card, sticky under the site header), and the card's Share and
  Follow on the back arrow's row, in the control colour on no background: Poll Results, Vote, Voting Trend, Who Voted, Articles (the notes), each an icon with its label
  beside it, coloured by its own tokens (text and icon, enabled, active, disabled; indicator; background). Poll Results
  and Vote MUST be the card's faces, turned with the flip (leaving Vote settles unsaved choices first); the other tabs
  MUST show in the card's body, under its header, in place of the bars (TWEAK139, TWEAK140). The view MUST open on Vote from a bar, on Articles from the notes line, and on
  Poll Results otherwise; Vote MUST be disabled while the viewer may not vote; the active tab MUST follow the face.
- **FR-034**: The voting face MUST show nothing under its Cast row: no vote count, no ballot rules ("Multiple-choice
  poll · You may change your vote") and no "Votes are anonymous." note; the space between its last bar and the Cast row
  MUST be half what it was (8px, 6px in the phone layout). The front's foot is unchanged.
- **FR-031**: On a maximized card outside the phone layout, the front MUST list every choice, as the voting face does,
  with no "Show all", "Show fewer choices" or "More choices" row; the phone's maximized view keeps its rows.
- **FR-030**: In the maximized view (the panel, or the card's own box on a phone) both faces MUST give one how sentence:
  before a vote "Select one [or more] of the <n> choices. Then <verb> "Cast this vote"."; after a vote "You voted:
  … To change your vote, <verb> one of the other choices, followed by "Cast this vote"." ("one or more of the <n>
  choices" on a multiple-choice poll) followed, where a
  vote may change, by "Or <verb> "Remove this vote" if you are removing your selection."; a multiple-choice poll adds its two
  sentences. The grid keeps its wording.

### Key Entities

- **Voting Instruction**: a paragraph composed for one poll and one viewer, never stored; it depends on the poll's
  state and start and end dates, its visibility and sharing mode, its choice mode and whether votes can change, its
  number of choices, whether the viewer created it or has voted in it, and the viewer's input device.
- **Pending selection**: the choices the viewer has selected on the voting face and not yet cast, compared with the
  selection the face opened with to decide whether Cast is enabled and whether leaving asks first.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A voter who has not voted can cast a vote in two actions (click a bar, press Cast), down from three
  today.
- **SC-002**: In the phone layout, a compact poll card on the Home tab is shorter than today by at least the height of
  the removed button's row, for a poll with the same choices, when the viewer has voted (no instruction shown). In the
  wide layout the card keeps its minimum height and the freed row goes to the bars.
- **SC-003**: For every combination of poll state, sharing mode, choice mode, vote mutability and voted/not voted, the
  paragraph's lines match FR-010 – FR-012 exactly (100 % of combinations checked).
- **SC-004**: No selected row anywhere has text below 4.5:1 contrast with its fill, in either colour scheme.
- **SC-005**: A voter who changed their selection and then leaves the voting face by any of the five listed ways never
  loses that selection without first seeing the discard dialog.
- **SC-006**: Every result bar on a votable poll can be reached and activated with the keyboard alone.

## Assumptions

- "Today's rule" for opening maximized is the current one, unchanged except for the added 10-row rule.
- A poll's "number of choices" counts its choices, not the add-your-own row; the 10-row rule counts the add-your-own row
  as one row, as the current layout rules do.
- "Touch-only device" means the device has a coarse pointer and no fine pointer, the same test the add-your-own field
  uses today; it is independent of the phone layout.
- The phone layout is the existing one (a viewport 640 px wide or less).
- The site has no separate contrast-level setting; "level of contrast" in the requirements means the colour scheme.
- The refusal message comes from the server, so its wording changes there and in the API's documented example; no
  other request or response changes. Every other change is in the pages.
- The admin page's "Discard changes?" dialog is reused rather than copied; its look and its own behaviour do not
  change.
- Out of scope: the admin pages' content, emails, the line graph, Who Voted, the poll notes' own behaviour, and the
  vote route.
