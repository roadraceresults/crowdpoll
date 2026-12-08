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
- A poll waiting to open that also has an end date: "Voting starts <start>, and ends <end>."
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

- **FR-208** (TWEAK355): On `/manage` (a regular user) Step 4 View has only "Show the line graph": there is no "Select colors for the poll choices" and no color picker, so a new poll's choices are colored automatically; colors a poll already has are kept and listed in its summary. `/admin` keeps both.
- **FR-207** (TWEAK353): Every help (?) icon in the wizard on `/manage` and `/admin` sits one icon width (24px) further right of the text it follows, so a click meant for an option does not open its help.
- **FR-206** (TWEAK352): A Yes / No setting's radio rows in the wizard have no minimum height: each is as tall as its text and padding, with the same space below the text as above.
- **FR-205** (TWEAK351): In Step 1, the Link Preview Message and Custom Email Message fields are indented 40px inside their answer's section, as "Users can see who voted for what" is.
- **FR-204** (TWEAK350): Inside a Step 1 section, "Users can see who voted for what" is compact: no space between its name and its radios, and each radio row 32px tall (on every device).
- **FR-203** (TWEAK349): Step 1 Who can vote, on `/manage` and `/admin`, shows each of its three answers as its own section with a black (on-surface) border and medium rounded corners, with no line between sections; "Users can see who voted for what" sits, indented, inside the section of the chosen private answer (Anyone you send the link to, or Only people you invite), after that answer's field, and nowhere for Everyone on CrowdPoll; it remains one saved setting.
- **FR-202** (TWEAK348): The poll wizard on `/manage` and `/admin` says "select", as the Voting Instructions do, never "pick": Step 5 asks "How many choices can each voter select?", its answers read "Voters select a single choice." / "Voters select several choices.", its help "each voter may select …", and the summary "Each voter selects …".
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
  - waiting to open: "Voting starts <start>." or, with an end, "Voting starts <start>, and ends <end>.";
  - open with an end: "Voting started <start>, and ends <end>." or, with no start, "Voting ends <end>.";
  - open with no end: none;
  - closed: "Voting has ended.", and nothing else: a closed poll's paragraph has no other sentence.
  
  Dates MUST be written as a short date and time in the viewer's locale and time zone (e.g. "Dec 3, 2026, 5:00 PM").
- **FR-011**: A sentence MUST say who may vote:
  - invitation-only: "This is a Private Poll: you have been invited. Only people who have been invited may view this poll
    or vote." (TWEAK261), and to the poll's creator "This is a Private Poll: only people you invite may vote in or view
    this poll.";
  - private, shared by link: "This is a Private Poll: only those who have been sent the link may vote in or view this
    poll.";
  - public: "This is a Public Poll: anybody may vote in or view this poll." (TWEAK89, TWEAK93: "may")

  Wherever a Voting Instruction is shown (the card's box, the maximized panel, the phone's floating panel), "Cast this
  vote", "Cast these votes", "Private Poll", the "vote" of "may vote in" or "this poll or vote" (TWEAK261) and the word "view" MUST be bold; a voted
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
    your vote.", otherwise "You may change your vote any number of times until voting ends.";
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
  Then change your selection[s] followed by "Cast this vote". You may change your vote any number of times until voting ends."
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
  been removed from this poll and cannot vote." (TWEAK261) or "You are not invited to this poll."; the card's separate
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
  wide as the viewport, its bottom 4px above the bottom of the card's box (TWEAK98, TWEAK147), and again on the new face's box whenever the card turns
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
- **FR-040** (TWEAK143): In the phone layout, Who Voted MUST be a Material 3 list, not a table: Sort by Voter gives
  each voter a subheader with the vote's date and their choices under it; Sort by Choice gives each choice a subheader
  with its voter count and its voters, each dated, under it. Names and choices MUST wrap between words, never
  mid-word. Above phones the table is unchanged; crossing the phone boundary MUST redraw the report in the other form,
  keeping the sort, without a request.
- **FR-041** (TWEAK151): The Tab Bar MUST show Home, **Your Polls**, **Popular** and Search. Your Polls MUST open a
  dropdown of Polls You Voted In, Polls You Created, Private Polls Shared With You, Polls You Are Following and Live
  Results (while it is on); Popular a dropdown of Trending and Newest. A mouse over a parent MUST NOT open its dropdown
  (TWEAK159); a click or tap on a parent MUST toggle it, a tap outside or Escape MUST close it, and a
  parent MUST never open a page. The parent of the tab shown MUST carry the bar's indicator, and its dropdown MUST mark
  that tab. Tab names in addresses MUST be unchanged; a guest's personal tabs MUST show greyed, leading to Log In. The
  All tabs menu MUST list the same sections, each group's tabs under a title with no icon, in the labels font. The
  admin, profile and settings pages MUST show the same bar. The dropdown MUST fade in while sliding down and only fade
  with reduced motion.
- **FR-042** (TWEAK153): Every results bar MUST take its height from `--crowdpoll-bar-height` and the space between
  bars from `--crowdpoll-bar-spacing` (`m3-tokens.css`, 28px and 4px), on the grid card and the maximized card, at every
  width: the grid card MUST NOT stretch or shrink its bars to its height, and MUST show as many as fit before its More
  choices row. The voting face's rows are unchanged.
- **FR-043** (TWEAK154, TWEAK156): The Tab Bar's dropdowns MUST open in 800ms (four times FR-041's 200ms), the chevron
  turning in the same time, and close in 150ms as before. The header's (hamburger) menu and the All tabs (kebab) menu
  MUST open with the same 800ms slide and fade and close at once. With reduced motion, each MUST only fade.
- **FR-044** (TWEAK157): Each menu's opening and closing times MUST be tokens in `m3-tokens.css`:
  `--crowdpoll-hamburger-menu-open-duration` / `-close-duration` (800ms / 0ms), `--crowdpoll-kebab-menu-*` (800ms / 0ms)
  and `--crowdpoll-tab-bar-menu-*` (800ms / 150ms, the chevron turning in the same times). A closing time above 0 MUST
  fade the menu out over that time before it is hidden; 0 MUST close it at once.
- **FR-045** (TWEAK158): Every menu (the Tab Bar's dropdowns, the hamburger and the All tabs menu) MUST open by swiping
  down: the menu whole and opaque, uncovered from its top edge to its bottom, not faded in; closing over a time above 0
  MUST swipe it back up. With reduced motion each MUST only fade.
- **FR-046** (TWEAK160): The Search tab MUST show no help line ("Enter your search terms in the 'Search CrowdPoll'
  field above.") before a search or after the search box is cleared; it MUST be empty instead.
- **FR-047** (TWEAK161): The All tabs (kebab) menu's top row MUST hold Refresh at its left and a Close icon (X) at its
  right. The header's (hamburger) menu MUST start with a row of icons holding a Close icon at its right, with a line
  below it. Close MUST close its menu and return focus to the button that opened it.
- **FR-048** (TWEAK163): On a grid card, on every device, the row that stands for the choices left out (formerly
  "More choices", with the share they hold on a single-choice poll) MUST read "Show all <n> choices", <n> being the
  number of the poll's choices, with no share; it MUST still open the poll maximized. Elsewhere this spec's
  "More choices" row means this row.
- **FR-049** (TWEAK165): Above phones a grid Poll Card MUST be 400px tall (450px before); its width, phones and the
  maximized card MUST be unchanged.
- **FR-050** (TWEAK166): Superseding FR-019's wording, the card's dialog MUST show the "Polls You Voted In" ballot icon
  left of its headline and the poll's title under it, in the dialog text's green. Its headlines MUST be "Discard your
  vote?" / "Discard your votes?" and, when the change removes the recorded vote(s), "Discard your changed vote?" /
  "Discard your changed votes?" (plural when more than one vote is recorded), whose first action MUST read "Discard
  change" / "Discard changes" instead of "Keep my vote". The poll admin page's "Discard changes?" dialog MUST be unchanged.
- **FR-051** (TWEAK167): The dialog's ballot icon MUST draw its disc in `--crowdpoll-color-control` and its mark in
  `--crowdpoll-color-on-control`, in both colour schemes.
- **FR-126** (TWEAK250): The Poll management head's background MUST span the window's full width.
- **FR-127** (TWEAK251): The Poll management head MUST end at its last row, with no space under it, and MUST carry the main Tab Bar's bottom bevel across the window's full width, on every screen.
- **FR-128** (TWEAK253): Every user-facing message outside the administrators' Poll management page (`/admin`) MUST word a poll's state as: INITIALIZED "Completing setup", EDITING "Setting up", AWAITING APPROVAL "Being approved", REJECTED "Rejected", WAITING TO OPEN "Waiting for voting to start", OPEN "Voting is open", CLOSED "Voting has closed", ARCHIVED "Hidden" (TWEAK268; in a disabled state button's tooltip, after "while", with a small first letter); on `/manage` and, since TWEAK269, on `/admin` the Publish button and its messages MUST read "Go Live". The card's closed messages read "Closed for voting <date>" on both faces, the editing message "This poll is momentarily unavailable for voting. Please try again shortly." (the vote route's refusal too), and FR-116's unpublished sentence "Your Poll can not receive votes. It needs to "Go Live". Click (Tap) here to finish setting up your poll.". `/admin` keeps the state names.
- **FR-129** (TWEAK255): On `/manage` the state buttons MUST read "Open for voting", "Close" and "Hide Poll" (Archive, also in the actions menu and its confirmation dialog: "Hide this poll?", "This poll will be hidden. This cannot be undone.", Cancel / Hide Poll), and the card's Launched field "Go Live date" ("not Live" before it). `/admin` is unchanged.
- **FR-130** (TWEAK256): Step 1's support lines MUST read "Only people you send the link to will be able to view your poll and vote." (Anyone you send the link to) and "… Nobody else will be able to view your poll or vote." (Only people you invite), on both Manage Your Polls pages; FR-086's other texts are unchanged.
- **FR-131** (TWEAK257): Step 5's multiple-choice answer, and its heading in the How to vote info dialog, MUST read "One or more choices" (was "More than one"), on both Manage Your Polls pages.
- **FR-132** (TWEAK258): On `/manage` a disabled state button's tooltip MUST read "This poll may not be <opened for voting | closed for voting | hidden> while <the state in words>.", and Hide Poll's adds " Close it first." (not on a poll already hidden).
- **FR-137** (TWEAK273): On `/manage`, a poll's row MUST say who may vote as "Open to everybody" (public), "Open to those who have been sent the link" (private, shared by link) or "Open to people you invite" (private, invitation only); `/admin` keeps "Public", "Private (shared link)" and "Private (invitation)".
- **FR-138** (TWEAK274): Every page, for every user type, MUST word voting as starting and ending, never opening and closing: the states read INITIALIZED "Completing poll setup", EDITING "Setting up", AWAITING APPROVAL "Being approved", REJECTED "Rejected", WAITING TO OPEN "Waiting for voting to start", OPEN "Voting has started", CLOSED "Voting has ended", ARCHIVED "Hidden", on `/admin` too (its rows and cards) and in the search dialog of both pages, whose state field is labelled "Poll State" (the values searched stay the stored states). The card's when-line reads 'Voting starts after "Go Live"' / "Voting starts <date>" / "Voting starts after your poll is approved" ("as soon as" on `/admin`), "Voting has started" / "Voting started <date>", then " and ends <date>" or " and continues until you end it"; a closed or hidden poll reads only "Voting ended <date>" ("Voting has ended" with no end date); dates carry no "on". The state buttons read "Start voting" and "End voting" on both pages ("Hide Poll" and `/admin`'s "Archive" stay), with the tooltips "Start voting on your poll" / "End voting on your poll" and, disabled, "Voting may not start while <state>." / "Voting may not end while <state>." ("End voting first." after the hide button's). The voting card reads "Voting ended <date>" for a closed poll, and its Voting Instruction the dates sentences of FR-010. This supersedes the state words of FR-128, the button names of FR-129 and the tooltips of FR-132.
- **FR-139** (TWEAK275): On `/manage`, wider than a phone, the head MUST leave the same 10px below the back arrow and Create New Poll as above them, before its bevel.
- **FR-140** (TWEAK276, TWEAK277): On a phone the back arrow MUST be 30 × 30px on every page with an 18px arrow (TWEAK276's half size, 24px, was too small), its touch area still reaching 8px beyond it (46px).
- **FR-141** (TWEAK278): On a phone, on `/admin`, the toolbar MUST be only as tall as its 30px back arrow (the space above it unchanged), and the view tabs MUST sit 6px higher with 6px less below them, each tab keeping its 48px touch target.
- **FR-142** (TWEAK279): On `/manage` and `/admin`, Step 2 MUST be named "Title and Notes"; its notes field MUST be labelled "Voting Notes" (also its ⓘ dialog and the Summary's link), read "Optional notes to guide the voters" below it, show the notes in `--crowdpoll-branding-labels-font` at the Title's size, and take at most 300 characters (`NOTES_MAX`, in the editor and on the server; longer notes already stored stay until edited).
- **FR-143** (TWEAK280): On every device, the Link Preview Message, Custom Email Message and Voting Notes fields of `/manage` and `/admin` MUST start one line tall, shown and while being edited, and grow with their text; on a phone the shown field keeps a 48px touch target.
- **FR-144** (TWEAK281): On a phone, the Link Preview Message's help MUST sit directly under its label on `/admin` as on `/manage`, and on both pages it MUST use the size, letter spacing and line height of the help below a field on `/admin`.
- **FR-145** (TWEAK282, supersedes the phone-only placement of FR-144): On every device, on `/manage` and `/admin`, the Link Preview Message's and Custom Email Message's help MUST sit directly under the field's label, at the size, letter spacing and line height of the help below a field, with the character counter alone at the right below the field.
- **FR-146** (TWEAK283): On a phone, on `/manage` and `/admin`, the Title and Subtitle fields MUST be 36px tall (25% less than 48px) and the keyword chips, their remove button and the keyword input 24px (half of 48px), the remove button keeping a 48px touch target.
- **FR-147** (TWEAK284): On a phone, on `/manage` and `/admin`, the icon buttons in a poll card's head MUST have half their side padding (38px wide around the 28px icon, keeping their touch halo), and the card's Summary, dates and other panels MUST reach the card's sides, without the card's 20px side padding.
- **FR-148** (TWEAK285): On a phone, on `/manage` and `/admin`, a wizard's Step panel MUST reach the card's sides, without the card's 20px side padding.
- **FR-149** (TWEAK286, refines FR-143 on a phone): On a phone, on `/manage` and `/admin`, the Link Preview Message and Custom Email Message fields MUST show one line of text with 8px above and below it, and those two and the Voting Notes MUST be in `--crowdpoll-branding-labels-font`, shown and while being edited.
- **FR-150** (TWEAK287): On every device, on `/manage` and `/admin`, each poll setup step MUST show a "<< Prev" button (Steps 2–6, going back one step, never blocked) and a "Next >>" button (Steps 1–5) beside its heading, the "Step N · name" heading centred between them, or where it would be when Step 1 has no Prev or Step 6 no Next; the Next under the step stays.
- **FR-151** (TWEAK288, refines FR-147): On a phone, `/manage`'s Copy poll link MUST have room above it as on `/admin`; on both pages the card head's icon buttons MUST be 36px wide (4px each side of the 28px icon), the next-step line's "Step N, " MUST be plain text with only the step's name a link, and that link's underline MUST sit 3px below the text, as the Summary's links do.
- **FR-152** (TWEAK289, refines FR-149): On a phone, on `/manage` and `/admin`, the Custom Email Message preview MUST be twice as tall as before, 80px.
- **FR-153** (TWEAK290): On a phone, on `/manage` and `/admin`, the Custom Email Message preview's text MUST sit at the bottom of the field, 2px above its line; the preview is 40px tall, the developer having set FR-152's 80px back to 40px.
- **FR-154** (TWEAK291): On a phone, `/manage`'s wizard MUST be styled as `/admin`'s: the card in `--crowdpoll-branding-title-font` (the labels font only where a rule names it), its fields' text on 24px lines, and the Link Preview and Custom Email Message previews with 8px above and below; the Custom Email Message preview is at least 30px tall (the developer's value, on both pages).
- **FR-155** (TWEAK292, refines FR-151): On a phone, on `/manage` and `/admin`, a poll card MUST have 10px above its head (half the card's 20px), the head's icon buttons MUST be 32px wide and 8px apart, and the head's top row MUST be 8px above the next-step line (half of 16px).
- **FR-156** (TWEAK293, refines FR-138): `/admin`'s search tab MUST read "Poll Query" (`/manage`'s stays "Search"); on every page, for every user type, the INITIALIZED state MUST read "Poll setup incomplete" ("poll setup incomplete" mid-sentence), in the card head and in the search dialog's Poll State list.
- **FR-157** (TWEAK295): On a phone, on `/manage` and `/admin`, every change of the editing wizard's step (Prev, Next or a numbered circle) MUST scroll the page back to where editing opened: the poll's row at the top, just under the page's head.
- **FR-158** (TWEAK296, after TWEAK294): Button labels MUST be in sentence case: "Create new poll", "Awaiting approval", "Collapse search" / "Expand search", "Re-attempt screening", "Hide poll" (the `/manage` state button and its dialog), "Delete this poll" and "Archive this poll" (the dialogs), "I understand", "Create account", "Save user name", "Send verification link", "Delete account" (the dialog), "Email a log in link"; "Go Live", menu items, tabs, tooltips and screen-reader names keep their wording.
- **FR-159** (TWEAK297, after FR-156): On `/admin`, on every device, the search panel's buttons MUST read "Run query", "Reset query fields" and "Collapse query form" / "Expand query form"; `/manage` keeps "Search", "Reset search fields" and "Collapse search" / "Expand search".
- **FR-160** (TWEAK298): On every device, for every user type, the Summary Text MUST say "Voters may add choices." when voters may add choices and nothing when they may not; an *Anyone you send the link to* poll's Who line MUST read "Anyone you send the link to can vote." then its anonymity sentence ("Votes are anonymous." or "Users can see who voted for what."), without "Your poll is a Private Poll."; invitation and public polls keep their wording.
- **FR-161** (TWEAK299): On every device, for every user type, the Choices field at rest MUST show every choice on one line, separated by commas and cut off with an ellipsis, with a line above it like the one under it, and "Enter your choices here" in italics when empty; opening it keeps the one-per-line list, whose bar MUST have Done only (no Cancel); the field's help MUST NOT say "Emoji are welcome.".
- **FR-201** (TWEAK347): On every device, for every user, every help dialog of `/manage` and `/admin` MUST show its help as separate lines, one paragraph per sentence (Who can vote, Users can see who voted for what, Voting Notes, How to vote, When to vote, as the Choices help already does), the wording unchanged.
- **FR-200** (TWEAK345): On every device, a keyword chip's label MUST be centred vertically in the chip.
- **FR-199** (TWEAK342): On every device, for every user, every help dialog of `/manage` and `/admin` (the wizard's help icons) MUST have the `--paper` background, its text unchanged.
- **FR-198** (TWEAK343): On every device, for every user, on Step 3 (Choices) of `/manage` and `/admin`, the display-order and Voters may add choices headings MUST carry no help icon; a help icon MUST follow each radio's label instead (Results order, Natural order, Yes, No), each opening the Choices help; the Voters may add choices radios MUST read "Yes" and "No", with "voters can add a choice until voting ends." and "only you set the choices." as descriptions on the next line, as Results order's.
- **FR-197** (TWEAK341): On every device, for every user, on every wizard step of `/manage` and `/admin`, the selected radio's whole row (label and description) MUST stay shaded as it is while focused after a click, so the shaded row always shows which item is selected.
- **FR-196** (TWEAK339): On every device, for every user, the display-order radios MUST read "Results order" and "Natural order" with no colon, each with its description under it in the labels font (`--crowdpoll-branding-labels-font`) at the size of Step 1's descriptions (e.g. "Only people you send the link to will be able to vote in and view your poll.").
- **FR-195** (TWEAK337): On every device, for every user, the Step 3 (Choices) help dialog MUST follow the TWEAK337 mockup: Results order with its text and two example lists (streaming services, sports); Natural order with its two texts and three example lists (2020–2026, 5 Stars to 1 Star, income ranges); each list in a rounded outlined box, side by side, wrapping; on a private poll, Voters may add choices as three paragraphs: "No: only you set the choices. (the default)", the Yes line, and "This is only available for Private polls.".
- **FR-194** (TWEAK332): On every device, for every user, on `/manage` and `/admin`, the "Delete This Poll" menu item and the trash icon MUST always be offered and enabled; for a poll that cannot be deleted (not Poll setup incomplete, Rejected or Hidden) they MUST open a dialog "This poll can't be deleted" with only OK, saying why and what to do first, e.g. "<title> is Live and can not be deleted. First, you must "End voting" and then "Hide poll".", and delete nothing. Which polls can be deleted is unchanged.
- **FR-193** (TWEAK335): On every device, for every user, on `/manage` and `/admin`, a page that holds a poll's edit session MUST release it as the page goes away (refresh, closed tab, Back, a typed address), so the poll can be edited again at once, including by the reloaded page; the stale-session sweep stays the backstop when the release does not arrive.
- **FR-192** (TWEAK334): On every device, for every user, on `/manage` and `/admin`, every wizard help icon MUST be a "?" in a filled `--crowdpoll-color-control` disc, the "?" in `--crowdpoll-color-on-control`, with the tooltip "Help" and the accessible name "Help: <label>"; its size, place and dialog are unchanged.
- **FR-191** (TWEAK333): On every device, for every user, Step 3 (Choices) MUST name the display-order setting "What order are the Choices displayed on the Poll Card" (the developer's label, TWEAK340; "Choices Display Order" before), with a "Results order: …" radio first and selected by default, then a "Natural order: …" radio (their exact wording is set by the developer, TWEAK338); its help dialog MUST explain Results order (the default, most votes at the top) and Natural order (the order entered, for choices with a logical order), with the days of the week and 5 Stars to 1 Star as examples, one per line; a public poll's dialog is titled "Choices Display Order", a private poll's stays "Choices" as it also explains Voters may add choices. The stored setting is unchanged.
- **FR-190** (TWEAK331): On every device, for every user, on `/manage` and `/admin`, each numbered step circle of the wizard other than the current one MUST open its step, visited or not, in any order; Go Live MUST no longer require every step to have been visited, only a complete poll (title, choices, schedule, no repeated choice), its tooltip and the "Next step to "Go Live"" line naming the first thing missing; leaving Choices with a repeated choice stays blocked.
- **FR-189** (TWEAK330): On `/manage` and `/admin`, the wizard's "<< Prev" and "Next >>" buttons MUST be `--crowdpoll-color-control` with `--crowdpoll-color-on-control` text, hovered or not; a Next blocked by a duplicate choice keeps the disabled look.
- **FR-188** (TWEAK329): On every device, on `/manage` and `/admin`, the wizard MUST show no switches: each on/off setting (Users can see who voted for what, Display Choices in the order above, Voters may add choices, Show the line graph, Select colors for the poll choices) MUST be its name (with its info button where it had one) over two radio buttons, "Yes: …" then "No: …", whose text is the switch's former On and Off lines with "Yes" and "No" in place of "On" and "Off"; the settings, defaults, locks and saves are unchanged, and the help speaks of Yes and No.
- **FR-187** (TWEAK328): On every device, on `/manage` and `/admin`, the wizard MUST have no "Next >>" button below the Step panel; the one beside the step heading (FR from TWEAK287) is the only Next.
- **FR-186** (TWEAK327, refines FR-183): The Keywords chips (on `/admin`) MUST be set at 1.25 times the labels' size, so their Carlito looks the size of the Oswald Keywords label, as the Title and Subtitle (FR-177).
- **FR-185** (TWEAK326): Off a phone, on `/manage` and `/admin`, in the poll card (editing and not), every text button MUST be 70% of its former height (40px buttons 28px; the Open, Close, Hide and Re-attempt screening buttons 22.4px); the Summary's Copy poll link and the Create new poll button keep theirs.
- **FR-184** (TWEAK325, extends TWEAK44 off a phone): On every device, on `/manage` and `/admin`, the wizard MUST show its Cancel, Save and Go Live buttons above the step circles as well as below the Step panel, kept in step with each other.
- **FR-183** (TWEAK324, refines FR-182): On every device, on `/manage` and `/admin`, Step 2's fields MUST be 6px apart; the Voting Notes (shown and being edited) MUST be set at line-height 1.2, half their former space between lines; on `/admin` the Keywords chips MUST start on the Keywords label's line, in the labels font at the label's size.
- **FR-182** (TWEAK323): Off a phone, on `/manage` and `/admin`, Step 2's fields MUST be 12px apart (from 24px), as on a phone; the Keywords help on `/admin` MUST read "Keywords are used by Search." and "Comma separates keywords (keyword1, keyword 2)." on two lines.
- **FR-181** (TWEAK322): On `/manage`, on every device, Step 2 MUST have no Keywords field; only administrators add keywords (on `/admin`). A poll's existing keywords are kept and sent back unchanged, and the Summary's "It can be found by searching for …" line shows them as plain text, not a link.
- **FR-180** (TWEAK321): On every device, on `/manage` and `/admin`, Step 2's Title and Subtitle fields MUST sit on the same line as their labels and reach the Step panel's right border; the Title MUST have no help text (its error still shows there) and the Subtitle's help MUST read "Optional". The emoji shortcut hint is gone.
- **FR-179** (TWEAK320, extends TWEAK284/TWEAK285 off a phone): On every device, on `/manage` and `/admin`, a poll card's panels (the summary, the dates and counts panels) and the Step panel MUST reach the card's left and right sides, without the card's side padding; the card's head keeps its padding.
- **FR-178** (TWEAK319, replaces FR-177's spacing): On every device, on `/manage` and `/admin`, the text typed in the Title and Subtitle fields MUST be set with `letter-spacing:-0.7px`; its size stays as FR-177 says.
- **FR-177** (TWEAK318, Option B; replaces FR-174's spacing and FR-176's size): On every device, on `/manage` and `/admin`, the text typed in the Title and Subtitle fields MUST be set in Carlito at `calc(var(--md-sys-typescale-label-small-size) * 1.25)` (about 14px off a phone, 19px on a phone), so it looks the size of the Oswald labels, with `letter-spacing:0`.
- **FR-176** (TWEAK316, replaces FR-175's size): On every device, on `/manage` and `/admin`, the text typed in the Title and Subtitle fields MUST be the size of their labels, `var(--md-sys-typescale-label-small-size)` (11px off a phone, 15px on a phone); being under 16px on a phone, iOS zooms in when either is focused, by the developer's choice (Option A).
- **FR-175** (TWEAK315, extends FR-174): Off a phone, on `/manage` and `/admin`, the text typed in the Title and Subtitle fields MUST be the same size as on a phone, 18px (the phone's `max(16px, body-medium)`), instead of the fields' 17px.
- **FR-174** (TWEAK314, replaces FR-173's value and extends it): On every device, on `/manage` and `/admin`, the text typed in the Title and Subtitle fields MUST be set with `letter-spacing:-0.7px`; their labels and help lines are unchanged.
- **FR-173** (TWEAK313, replaces FR-171's value): On a phone, on `/manage` and `/admin`, the text typed in the Title and Subtitle fields MUST be set with `letter-spacing:0.0px` (the font's own spacing, overriding the inherited body tracking); their labels and help lines are unchanged.
- **FR-172** (TWEAK311): On `/admin` and `/manage`, the states listed in the search form's Poll State dropdown MUST be set in body-medium, the size below the field's body-large; the closed field keeps body-large. (A phone's native picker may ignore option sizes.)
- **FR-171** (TWEAK310): On a phone, on `/manage` and `/admin`, the text typed in the Title and Subtitle fields MUST be set with `letter-spacing:0.08em`; their labels and help lines are unchanged.
- **FR-170** (TWEAK308): On every device, for every user type, the open Choices list's bar in Step 3 MUST carry no "Choices" heading, only Done, at its right; the step heading names the field.
- **FR-169** (TWEAK307): On `/manage` and `/admin`, a poll row's second line MUST give the poll state first, then who may vote, then the creation line and the number of voters.
- **FR-168** (TWEAK306): On `/manage`, on every device, a poll's row MUST say "Created on <date>", with no "Created by: <user name>", since only the user's own polls are listed; `/admin` rows keep "Created by: <user name, else email> on <date>".
- **FR-167** (TWEAK305, refines FR-166): On `/manage` and `/admin`, a public poll's row MUST say "Everyone on CrowdPoll"; private rows still say "Invitation only" or "Shared link".
- **FR-166** (TWEAK304, refines FR-165): On `/manage` and `/admin`, a private poll's row MUST say "Invitation only" (invitation only) or "Shared link" (shared by link); a public poll's row still says "Anybody may vote in and view this poll".
- **FR-165** (TWEAK303, replaces FR-137's wording): On `/manage` and `/admin`, a poll's row MUST say who may vote as "Anybody may vote in and view this poll" (public), "Only people you invite may vote in or view this poll" (private, invitation only) or "Only people who have been sent the link may vote in or view this poll" (private, shared by link).
- **FR-164** (TWEAK302, extends FR-129 to `/admin`): On every device, an administrator's poll card MUST read "Go Live date" (with "not Live" before the poll goes live) instead of "Launched", its third state button MUST read "Hide poll" (tooltip "Hide your poll") instead of "Archive", and the Created By line MUST carry no "Not your poll" chip; the archive confirmation dialog and the actions menu are unchanged.
- **FR-163** (TWEAK301, refines FR-160): On every device, for every user type, the Summary Text MUST NOT say "Your poll is a Public Poll." or "Your poll is a Private Poll.", nor "Votes are anonymous." ("Users can see who voted for what." stays when voters are shown); its sharing sentences MUST read "Everyone on CrowdPoll can vote in and view your poll.", "Only people you invite by email can vote in or view your poll." and "Anyone you send the link to can vote in and view your poll.", and a poll with no end date MUST read "… and continues until you "End voting"."
- **FR-162** (TWEAK300, refines FR-161): The Choices field's comma-separated preview MUST wrap onto as many lines as it needs, with no ellipsis; the field MUST have no help text under it (an error still shows there) and Step 3 MUST have no Paste choices button or caption; pasting into the open list still drops repeats.
- **FR-136** (TWEAK272): On a phone, on `/manage` and `/admin`, every text button that was 48px tall (Create New Poll, the state buttons, Re-attempt Screening, the wizard's and card's buttons, the Notes editor's Cancel and Done, the invitation buttons and the dialogs' buttons) MUST be 24px tall, its touch area still reaching 8px beyond it; the round icon buttons, chips and fields stay 48px.
- **FR-135** (TWEAK270): On `/manage` and `/admin`, for every user type, a poll's state MUST show without a label: the list row has no "Poll state:" and the card's head no "Poll State Is:", only the state itself (in words on `/manage`, the state name on `/admin`).
- **FR-134** (TWEAK263): In the poll wizard's When step, /manage and /admin alike, a start that is not before the end MUST be reported for the date changed last: after an end was changed, "End must be after start." under the "Poll ends on" field; after a start was changed, "Start must be before end." right after the "Poll starts on" field. Every other schedule error stays under "Poll ends on".
- **FR-133** (TWEAK260): A poll's creator MUST be able to switch its line graph on and off, as an administrator can: the View step shows "Show the line graph" on `/manage` too, and the create, save, publish and colors routes accept `lineGraphEnabled` from anyone who may edit the poll. This reverses the line-graph-toggle decision that only an administrator may change it.
- **FR-125** (TWEAK249): No element between the Poll management head and the window MAY be a scroll box, so the head
  stays fixed as FR-124 requires.
- **FR-124** (TWEAK248): On /admin and /manage, on every screen, the Back arrow and Create New Poll row, and an
  administrator's view tabs with it, MUST stay in place under the site's fixed bars while the poll list scrolls, and a
  row scrolled to the top MUST show below them.
- **FR-123** (TWEAK247): On /admin, on every screen, the view tabs (Newest, Awaiting Approval, Rejected, Search) MUST
  sit closer to Create New Poll, with less space under their labels.
- **FR-122** (TWEAK246): On /admin and /manage, on every screen, Create New Poll MUST look like the editor's other large
  buttons (fully rounded, their height and Label Large type, black on the light tan), with half the former space between
  the Tab Bar and it.
- **FR-121** (TWEAK245): On /admin and /manage, phone and wider alike, Copy poll link MUST sit in the Settings
  Summary's line right after "Anyone you send the link to can vote.", in the summary text's font (family, size and
  weight), only a few pixels taller than it; this replaces FR-118's sizes.
- **FR-120** (TWEAK244): The profile menu's item MUST read "Poll Administration" for an administrator (opening /admin)
  and "Manage Your Polls" for a regular user who may create polls (opening /manage).
- **FR-119** (TWEAK242, TWEAK243): On Manage Your Polls, /manage and /admin alike, a row opened by a click or tap MUST scroll to the top of
  the page, just under the Tab Bar, or as far as the page can scroll, whether or not it was already in view.
  (TWEAK262) Blank room after the list MUST let a row near the list's end reach the top, and a row closed by a click
  or tap MUST stay where it is; the room is no larger than needed, and goes when the list is emptied.
- **FR-118** (TWEAK239): On the regular users' page (/manage), Copy poll link MUST sit in the Settings Summary's line,
  right after "Anyone you send the link to can vote." (before the link preview sentence), on every screen; on a phone
  it MUST be 24px tall, and Create New Poll fully rounded.
- **FR-117** (TWEAK238): On a phone, the regular users' editor (/manage) MUST set its help text (the summary
  sentences, the radios' and switches' descriptions, the fields' help and counters, and the notes) at 75% of its
  former line spacing, on every step.
- **FR-116** (TWEAK237): FR-115's first sentences MUST read "Your Poll has not been Published. Your Poll can not receive
  votes yet.", and its "Click here" (or "Tap here") MUST be underlined.
- **FR-115** (TWEAK236): An Initialized poll's card MUST NOT say "Initialized" in its foot; for its creator, the Voting
  Instructions MUST begin "Your Poll has not been Published and can receive no votes. Click here (Tap here on a touch
  screen) to complete the Poll configuration.", the usual instructions on the next line. On the grid the floating
  panel opens on its own, its top at the header's bottom, until its X closes it (read more... opens it again there);
  a click anywhere on it but its X, and on that line in any box, goes where the card's pencil goes. A maximized card
  has no floating panel; its box's first line is the link.
- **FR-114** (TWEAK234): The first-use Show Poll Details hint MUST hide while any tooltip shows or another title-row
  control is pointed at, so two labels never show at once.
- **FR-113** (TWEAK233): Show Poll Details' tooltip and its first-use hint MUST open in the same place, to the left of
  the button and centred on it, in the same type, with no arrow; this replaces FR-109's below-placement of the hint.
- **FR-112** (TWEAK232): Back to Polls' icon MUST be a left arrow beside a two-by-two grid of rounded squares,
  replacing TWEAK231's plain grid.
- **FR-111** (TWEAK231): Show Poll Details MUST show the Material `query_stats` icon (a chart with a magnifying glass),
  and Back to Polls the `grid_view` icon (four squares), replacing the diagonal arrows.
- **FR-110** (TWEAK230): The Maximize button MUST read "Show Poll Details" (tooltip, first-use hint and spoken name) and,
  once open, "Back to Polls"; the view is called the Poll Details view in help text. Code names keep "maximize".
- **FR-109** (TWEAK229): The first-use "Maximize Poll" hint MUST, like the tooltips (FR-107), open below the Maximize
  button when the fixed header and Tab Bar would cover it above, its arrow pointing up.
- **FR-108** (TWEAK228): For regular users, the Link Preview Message's help MUST be in crowdpoll-branding-labels-font,
  and on a phone its text area MUST start one line tall (three elsewhere), growing with its text.
- **FR-107** (TWEAK227): A tooltip MUST never open under the fixed header and Tab Bar: for a control below them, it
  opens below the control when there is no room above it beneath them (e.g. Maximize on a first-row card).
- **FR-106** (TWEAK226): The Log in card's subtitle lines MUST be the size of its "We do not store passwords." line, and
  all of them at font weight 400 (replacing TWEAK220's 300).
- **FR-105** (TWEAK225): The "Log in on this device?" card (a Log in link opened on another browser or device) MUST show
  the account's address masked (e.g. u•••@crowdpoll.vote), as the invitation and create-account cards do.
- **FR-104** (TWEAK224): The space above and below the Log in card's Stay logged in row MUST be half again what TWEAK215
  left: about 10px above and 6px below on desktop, 13px and 9px on a phone.
- **FR-103** (TWEAK223): The provider log in buttons MUST be 75% of their former height: 33px (was 44px), and 42px on a
  phone (was 56px, its tap area still 50px), staying pill-shaped.
- **FR-102** (TWEAK222): On a phone, the Log in card's Email address field MUST be half as tall as before (32px, not
  64px); the other cards' fields keep 64px.
- **FR-101** (TWEAK221): When the Log in card's emailed link is refused because CrowdPoll is open to invited testers
  only, the message MUST show under the Email address field's line, not under Email a Log in link, until the address is
  edited or sent again.
- **FR-100** (TWEAK220): On every device, the Log in card's subtitle (and the other sign-in cards', Create Account and
  Accept Terms) MUST be set at font weight 300.
- **FR-099** (TWEAK219): With provider buttons, the Log in card's newcomers' hint MUST be three lines: "New to
  CrowdPoll.vote?", "Use one of the provider buttons above to create an account," and "or enter your email address and
  we will send you a link to create your account."
- **FR-098** (TWEAK218): The Log in card's OR MUST be 1.5 times its size (not twice, TWEAK215), in
  crowdpoll-branding-title-font.
- **FR-097** (TWEAK217): On a poll card's foot without an Add your own choice button, Your poll MUST still sit at the
  right end of the first column, the column filling its share of the foot.
- **FR-096** (TWEAK216): Everywhere a page shows "Login" or "Log In" it MUST read "Log in", and "Logout" or "Log Out"
  MUST read "Log out" (menu items, header button, card actions, messages, the login page's tab title, the Privacy
  Policy), except Amazon's own button name "Login with Amazon".
- **FR-095** (TWEAK215): The Log in card MUST be titled "Log in"; with providers and email it MUST read "Log in with a
  provider in one step," / "or enter your email address and we will send you a Log in link."; its divider MUST read
  "OR" at twice its size; the space above and below Stay logged in MUST be half what it was; the newcomers' hint MUST
  read "New to CrowdPoll.vote?" then "Use one of the provider buttons above to create an account, or enter your email
  address and we will send you a link to create your account." (without providers: "Enter your email address and we
  will send you a link to create your account."); the email button MUST read "Email a Log in link".
- **FR-094** (TWEAK214): On both Manage Your Polls pages and every device, the summary's Notes sentence MUST show on
  one line ending in an ellipsis, and its "Notes" label, not the notes, MUST be the underlined link to Step 2.
- **FR-093** (TWEAK213): For regular users (`/manage`), on every device, the Link Preview Message MUST be a plain text
  area, 3 lines tall to start and growing with its text, with its help text above it; administrators keep the rich text
  editor.
- **FR-092** (TWEAK212): On both Manage Your Polls pages and every device, a click or tap anywhere outside an open
  message editor (Custom Email Message, and likewise Link Preview Message and Notes) MUST close it as Done does,
  keeping the text; over the limit it stays open, as with Done.
- **FR-091** (TWEAK211): On both Manage Your Polls pages, the next step to publish (the step and what to do) and the
  summary's sentences (e.g. "Your poll is a Private Poll. …"), but not its notes, MUST be set in
  crowdpoll-branding-labels-font.
- **FR-090** (TWEAK210): On both Manage Your Polls pages, the Link Preview Message's help text MUST read "If you would
  like a message to be displayed in a messaging app when the poll's link is shared, enter it here. This is optional.";
  no field (Notes, Link Preview Message, Custom Email Message, Choices) MUST show a "... edit" link, its box opening it by
  click, Enter or Space; the message editor MUST have no Cancel (Done is the only way out, Escape does nothing), its
  heading in the labels font, half its bar's and toolbar's top and bottom padding, and a text area 3 lines tall to start.
- **FR-089** (TWEAK209): Archiving a poll on either Manage Your Polls page (its Archive button or the menu) MUST be
  confirmed in the same application dialog as deleting ("Archive this poll?", the title, Cancel and Archive This Poll).
- **FR-088** (TWEAK208): Deleting a poll on either Manage Your Polls page MUST be confirmed in the application's own
  dialog ("Delete this poll?", the poll's title, Cancel and Delete This Poll), never the browser's `confirm`.
- **FR-087** (TWEAK207): A poll created by a regular user (not an administrator) MUST start as "Anyone you send the
  link to" (Private Poll, Anyone With The Link); an administrator's new poll keeps its default (Public).
- **FR-086** (TWEAK206): On both Manage Your Polls pages, Step 1 (Who can vote) MUST word its answers' support lines
  and its info dialog as TWEAK206 gives them, e.g. "This is a Public poll. Anyone will be able to view and vote in your
  poll."
- **FR-085** (TWEAK205): On a phone, both Manage Your Polls pages' poll list MUST run from edge to edge of the screen
  (no side margin, border or rounding), and an opened row's card MUST span the row, with no side padding around it.
- **FR-084** (TWEAK204): A new poll MUST start with an empty title (no "New Poll <timestamp>"), the wizard's Title field
  showing the hint "enter your new poll title"; the server MUST keep a poll with no title (or an older default one)
  unpublished, saving its edits, with "Give your poll a title to publish."
- **FR-083** (TWEAK203): On both Manage Your Polls pages the actions MUST read "Duplicate This Poll" and "Delete This
  Poll" (menu items), with the tooltips "Duplicate This Poll: <title>", "Copy Link To This Poll: <title>" and "Delete
  This Poll: <title>"; an INITIALIZED poll's non-edit card MUST say, under the poll's state, the first step whose value is
  missing or invalid (Title; enough choices, none repeated; Start before End, End in the future), its name opening
  editing at that step, or else 'Last step: Click "Go Live":' (TWEAK269, TWEAK271) with a Go Live button like the wizard's that publishes
  the saved answers at once.
- **FR-082** (TWEAK202): A followed poll's card footer MUST read "Following this poll" (was "You are following"),
  after the eye.
- **FR-081** (TWEAK201): On every device, a link or Logout that leaves the page while a ballot holds an uncast change
  MUST ask with the discard dialog, in its every wording, as flipping the card back does, not with the browser's
  "Leave site?" prompt; that prompt stays only for leaving that no click reaches (closing the tab, a reload).
- **FR-080** (TWEAK200): Manage Your Polls MUST have two pages: `/admin` for administrators, unchanged, and `/manage`
  for regular users (Create Poll and View Polls, not an administrator), a copy of it with its own scripts and sheets
  whose non-edit card has no Created By and no Banned Voter Count line; the header and menu links open the user's own
  page, and either page sends the other kind of user to theirs with the same query.
- **FR-079** (TWEAK198): On a phone, on the grid and maximized, a voting row MUST be tapped where it is drawn, as a
  results bar is: no transparent tap borders, the rows standing apart by the bar spacing; FR-055's (TWEAK171) 4px
  borders are gone.
- **FR-078** (TWEAK199): The Privacy Policy's `admin:tab` row MUST say it "remembers the tab you were on in the
  "Manage Your Polls" section".
- **FR-077** (TWEAK197): On every device the profile menu's item that opens Poll Administration MUST read "Manage
  Your Polls"; the page keeps its name.
- **FR-076** (TWEAK196): On a phone the ballot's row height and label size on the grid MUST be settable apart from the
  maximized view's, each starting at the maximized view's value (48px, 1.25 × label-large).
- **FR-075** (TWEAK195): On a phone the email's header, body and footer MUST have no padding at their sides (FR-074's
  16px becomes 0), the mail app's own margin being enough; the message box keeps its own.
- **FR-074** (TWEAK193): On a phone (600px or narrower) every email's card MUST take the whole width, with no page
  margin and square corners, and keep 16px at its sides.
- **FR-073** (TWEAK191): Every email's header MUST show the site header's brand, its logo and CrowdPoll™.vote wordmark
  in their own colours, as one hosted picture (alt "CrowdPoll.vote") on white over a band of the site's green.
- **FR-072** (TWEAK190): The title row's pencil MUST stand level with Share and Follow (its bottom with theirs), and
  the footer's pencil MUST stand in for the bullet before "Your poll".
- **FR-071** (TWEAK189): The reason MUST read "You were sent the Link to this poll", and while it opens Share only
  "Link" MUST be underlined.
- **FR-070** (TWEAK188): In the card's footer "You were sent the link to this poll" MUST, while the poll can be
  shared, be a link (underlined, after its Share icon) that does what the header's Share does.
- **FR-069** (TWEAK187): The icon before "You have been invited" MUST be just an envelope (FR-063 without Share's
  mark).
- **FR-068** (TWEAK186): On every device a maximized card's footer MUST have the grid's two columns: the count (with
  Your poll and not yet voted) on the left, and You voted (or the vote notice) and why the poll is listed on the
  right, one a line, each after its icon or bullet; it is no longer one run of text (TWEAK87).
- **FR-067** (TWEAK185): On the grid, the footer's first column MUST be as wide as its widest line (Add your own
  choice, as a rule), with "Your poll" and its pencil at its right end and the count at its left.
- **FR-066** (TWEAK184): A page MUST be served as its file now stands: a page edited while the server runs (the
  footer's icons, FR-061 to FR-064, live in `index.html`'s sprite) is read again, without a restart.
- **FR-065** (TWEAK183): On the Your Polls tab, which lists no other reason, every card's footer MUST still say "Your
  poll" after the count, as a link with the pencil for an account that may use Poll Administration (FR-061), on the
  grid and maximized.
- **FR-064** (TWEAK182): In the card's footer the Vote tab's ballot MUST stand in for the bullet before "You voted",
  and the card's Share icon for the one before "You were sent the link to this poll"; the pencil before "Your poll"
  (FR-061) MUST show in both colour schemes.
- **FR-063** (TWEAK181): In the card's footer an envelope with Share's mark MUST stand in for the bullet before "You
  have been invited".
- **FR-062** (TWEAK180): In the card's footer the eye before "You are following" MUST stand in for its bullet: no
  bullet before that item, on the grid or maximized.
- **FR-061** (TWEAK179): For an account that may use Poll Administration, the card of a poll it created MUST show,
  on both faces, on the grid and maximized, the Polls You Created pencil just before Share (on the phone's maximized
  view, in the row with Share and Follow), and its footer's "Your poll" MUST follow the same pencil and be an
  underlined link; both open `/admin?PID=<pid>&edit=1`, settling a changed ballot first. The admin page MUST then show
  that poll, even when older than the newest it lists, open it and start editing it (a refusal shows the server's
  reason), and drop `edit` from the address. Any other account sees neither, and "Your poll" stays plain.
- **FR-060** (TWEAK178): The foot's right column MUST say "Your vote is queued. It will be cast ASAP." for a queued
  vote, "You have been invited" and "You were sent the link to this poll" for those reasons, and "You are following"
  after the Follow button's eye; it MUST NOT say "Trending", so a poll listed only as trending shows no reason.
- **FR-059** (TWEAK177): Every Back arrow, on every device (the maximized view's, the FAQ, Contact, Privacy and Terms
  pages' when opened from the site, and the admin page's), MUST have a 1px border in the arrow's colour, inside its
  size.
- **FR-058** (TWEAK175): The Add your own choice button MUST have no inner ring at rest, on every device and in every
  view (the grid and the maximized card); keyboard focus still draws its focus ring. Show all, Show fewer choices and
  Cast keep their rings.
- **FR-057** (TWEAK173): Outside the phone layout, in the maximized view, the Search field (on Search) MUST start 4px
  under the Tab Bar's bottom border (its bevel), the back arrow MUST be centred on the field's line, and the card MUST
  start 12px under that line, on every tab.
- **FR-056** (TWEAK172): In the phone layout's maximized view the back arrow (left), the Search field (centre, on
  Search) and Share and Follow (right) MUST share one line, the 30px line whose top is 8px under the Tab Bar's bevel,
  each icon centred on it, on every tab; the card MUST start 12px under that line. Share and Follow stay sticky under
  the Tab Bar.
- **FR-055** (TWEAK171): In the phone layout a voting row's drawn box MUST have the same round 8px corners at both
  ends as on other devices.
- **FR-054** (TWEAK170): Every Search field, on every device and page (the header's, the Search tab's and the admin
  page's), MUST set its text and placeholder in `--crowdpoll-branding-labels-font`.
- **FR-053** (TWEAK169): In the phone layout the Search tab's field MUST be half the page wide, 30px high, centred,
  with 8px between its top and the bottom of the Tab Bar (its bevel). On the grid the cards follow it as before; a
  maximized card follows it 12px under it (FR-056).
- **FR-052** (TWEAK168): On the grid, on every device, the front face's foot MUST be two columns, each stacked from the
  top. The left one holds Add your own choice, then the vote count with "Your poll" after it, then "N not yet voted" on
  a line of its own. The right one holds Show all <n> choices, then You voted (or the vote notice in its place) and
  the other reasons the poll is listed, one a line, each after a bullet. A column without its button starts level
  with the other's button, its first line centred on it. Both buttons leave the bar list, whose bars take the height
  the foot leaves them. An Initialized poll's foot MUST say "Initialized" and nothing else: no count, no Add your own
  choice and no Show all. The voting face and the maximized card are unchanged; a maximized card's foot stays one run
  of text.
- **FR-034**: The voting face MUST show nothing under its Cast row: no vote count, no ballot rules ("Multiple-choice
  poll · You may change your vote") and no "Votes are anonymous." note; the space between its last bar and the Cast row
  MUST be half what it was (8px, 6px in the phone layout). The front's foot is unchanged.
- **FR-031**: On a maximized card outside the phone layout, the front MUST list every choice, as the voting face does,
  with no "Show all", "Show fewer choices" or "More choices" row; the phone's maximized view keeps its rows, and
  (TWEAK142) opens with every choice, as if "Show all" had been pressed, however it was opened; "Show fewer choices" and
  "Show all" work as before.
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
