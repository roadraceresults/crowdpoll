# Feature Specification: Streamlined Poll Creation

**Feature Branch**: `poll-management`

**Created**: 2026-12-11

**Status**: Draft

**Input**: User description: "requirements/20261210-220626-streamline-poll-creation/requirements.md": first-time testers
could not easily find where a poll is created away from a phone, pressed Save instead of Next in the set-up wizard and
were sent back out of it, did not read the summary paragraph, and could take a poll live with settings they had never
seen. Create Poll gets one place on every page and opens the wizard directly; the wizard becomes a checklist of six steps
with a status and a value on every row, one forward button, and Go Live only when every step has been seen; invitees are
entered inside the wizard; and the creator sees what became of each invitation. The decisions are those of the
requirements report (RS1–RS6, IN1, AM1–AM3, UA1–UA8, NC1), all resolved.

## Clarifications

### Session 2026-12-11

- Q: On a new poll's first set-up, may the creator open a later row before the rows above it? → A: No. Strict order: a
  row cannot be opened until every row above it has been reached; going back to any row already reached is always
  allowed.
- Q: Is "Seen" shown against each invitee, or only as a count? → A: Per invitee: each invitee's row can read "Seen", the
  count above the list includes it, and the privacy page says a poll's creator can see who opened an invitation.
- Q: How does the checklist treat an unfinished poll created before this feature? → A: Like a new poll: every step is
  unseen. A row whose values are usable reads Default, the others read Needs input, and the creator passes each step once
  before Go Live.
- Q: What does Fix do to a failed invitation? → A: It replaces the address in place: the invitee keeps its row and its
  place against the poll's invitee limit, the status returns to Waiting or Sent, the old address can no longer use the
  invitation, and the email to the new address counts against the daily email limit.
- Q: May an address be emailed again after its owner complained about an invitation (marked it as spam)? → A: No
  invitation email at all: no creator can send that address an invitation again, and adding it shows the reason. Sign-in
  emails are unaffected.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Find Create Poll and start at once (Priority: P1)

A member who may create polls is on the home page, on a phone, a tablet or a desktop. The CreatePoll brandmark is on the
Tab Bar, in the same place at every width. They tap it and are looking at the first question of a new poll: who can
vote. They did not pass through a list of their polls, and they did not have to press a second "create" control.

On a page without a Tab Bar they open the menu and choose CreatePoll, with the same result. On the page that lists the
polls they created, the brandmark stands where the yellow "Create new poll" button used to be.

**Why this priority**: creating a poll is the platform's second priority after voting, and a creator who cannot find the
start never reaches the rest of this feature. It is also the smallest slice and can ship alone.

**Independent Test**: at a phone width, a mid width and a desktop width, open the home page, tap the brandmark on the
Tab Bar, and confirm the wizard's first step is showing; repeat from a page without a Tab Bar through the menu, and from
the manage page.

**Acceptance Scenarios**:

1. **Given** a member who may create polls on the home page at any viewport width, **When** they look at the Tab Bar,
   **Then** the CreatePoll brandmark is on it, and the header shows no Create Poll link.
2. **Given** the same member, **When** they tap the brandmark on the Tab Bar, **Then** the manage page opens with the
   wizard already open at Step 1 of a new poll.
3. **Given** a page that has no Tab Bar, **When** the member opens the menu and chooses CreatePoll, **Then** the wizard
   opens at Step 1 of a new poll, and that page's header shows no Create Poll link.
4. **Given** the manage page, **When** the member looks where "Create new poll" used to be, **Then** they see the
   CreatePoll glyph and wordmark with no yellow pill behind it, and pressing it opens the wizard at Step 1 of a new poll.
5. **Given** a visitor who is not signed in, **When** they choose CreatePoll, **Then** they are asked to sign in, and
   after signing in they land on the wizard at Step 1 of a new poll.
6. **Given** a member without permission to create polls, **When** they look at the brandmark, **Then** it is greyed and
   says that permission is needed, and choosing it starts nothing.
7. **Given** a member who opened the wizard through the brandmark and changes nothing, **When** they cancel, **Then** no
   new poll appears in the list of polls they created.

---

### User Story 2 - Set up a new poll with one button forward (Priority: P2)

A first-time creator has the wizard open on a new poll. Instead of a paragraph and a row of circles they see a checklist
of six rows: Who, Title, Choices, View, How, When. Each row shows its name, the value it currently holds, and a light
coloured tag with its status. Title and Choices say "Needs input"; the other four say "Default" and show the usual
choice already filled in. The first row is open, showing its options.

At the bottom is one prominent button that names where it leads: "Next Step: Title". They answer, or keep the option marked
as usual, and press it. The row closes, its tag turns to "Done", it shows the value they chose, and the next row opens.
Their work is saved each time. On the sixth row it reads "Finish set-up", and after that the prominent button becomes "Go Live". They never needed Save, and
they could not have gone live without seeing every step.

If they must stop, a quiet "Finish later" takes them out; their progress is kept.

**Why this priority**: this is where the testers went wrong. It replaces the Save detour and the unread paragraph, and
it closes the gap that let a poll go live with unseen settings.

**Independent Test**: start a new poll and reach Go Live using only the prominent button, checking after each press that
the row just left reads Done with its value, that the draft is kept if the page is reloaded, and that Go Live was not
offered before the sixth step had been shown.

**Acceptance Scenarios**:

1. **Given** the wizard open on a new poll, **When** it first appears, **Then** it shows six rows in the order Who,
   Title, Choices, View, How, When, each with its name, its current value and a status tag; there is no summary
   paragraph and no row of circles.
2. **Given** a new poll, **When** the checklist first appears, **Then** Title and Choices read "Needs input", and Who,
   View, How and When read "Default" with their pre-set values, and none of them reads "Done".
3. **Given** an open step, **When** the creator looks at the bottom of the wizard, **Then** there is exactly one
   prominent button, it names the step it leads to, and Prev is beside it in a lesser style.
4. **Given** an open step whose values are valid, **When** the creator presses Next, **Then** the draft is saved, the
   wizard stays open, the row reads "Done" with its value, and the next row opens and is scrolled into view.
5. **Given** an open step whose values are not valid (no title, too few choices, a repeated choice, a Start after the
   End), **When** the creator presses Next, **Then** the row reads "Problem" and says what to fix, and Go Live stays
   unavailable until it is fixed.
6. **Given** a new poll on its first set-up, **When** any row is not yet Done, **Then** Go Live is not offered anywhere
   in the wizard.
7. **Given** the sixth step left with "Finish set-up" and all six rows Done, **When** the creator looks at the bottom of the wizard, **Then** the prominent button
   reads "Go Live", and pressing it takes the poll live as it does today.
8. **Given** a Done row, **When** the creator taps it, **Then** it opens for changing, and after Next it is Done again
   with the new value.
9. **Given** an unfinished set-up, **When** the creator chooses "Finish later", **Then** the wizard closes, the draft and
   each row's status are kept, and the poll is listed as not yet set up.
10. **Given** the checklist in either colour scheme, **When** the status tags are shown, **Then** Done is on a pale
    green, Default on a pale grey, Needs input on a pale yellow and Problem on a pale red, each with its word readable,
    and the row itself is not coloured.
11. **Given** a new poll on its first set-up with Title open, **When** the creator taps the How row, **Then** it does not
    open, and it is shown as not yet available.

---

### User Story 3 - Read a poll's settings as a list, and pick up where you left off (Priority: P3)

A creator opens one of their polls without editing it. Where sentences used to describe the configuration there is now
the same list of six rows, each with its value, for a poll in any state. Tapping a row they are allowed to change opens
the wizard at that step.

If the poll's set-up was never finished, one button, "Continue set-up", reopens the wizard at the first row that is not
Done. If every row is Done it offers Go Live.

When they edit a poll that has already gone live, every row is Done, they may open rows in any order, and nothing is
saved until they press "Save changes"; Cancel discards as it does today.

**Why this priority**: it makes the list the single way a configuration is read, and gives "Finish later" a way back. It
depends on the checklist of User Story 2.

**Independent Test**: open the read view of an unfinished poll, a live poll and an ended poll and confirm the list in
place of the sentences; use Continue set-up on the unfinished one; edit the live one, move between rows, and confirm
voters see no change until Save changes.

**Acceptance Scenarios**:

1. **Given** the read view of a poll in any state, **When** it is shown, **Then** its configuration appears as the list
   of six rows with their values, and no summary paragraph is shown.
2. **Given** a row the creator may change, **When** they tap it on the read view, **Then** the wizard opens at that
   step.
3. **Given** a poll whose set-up is unfinished, **When** its read view is shown, **Then** one "Continue set-up" button is
   offered, and pressing it opens the wizard at the first row that is not Done, whether that row is Needs input, Default
   or Problem.
4. **Given** a never-published poll whose six rows are all Done, **When** its read view is shown, **Then** Go Live is
   offered in place of Continue set-up.
5. **Given** a poll that has gone live, **When** the creator edits it, **Then** all six rows read Done, any row may be
   opened in any order, Next and Prev do not save, and the footer offers Cancel and Save changes.
6. **Given** an edit of a live poll in progress, **When** the creator moves between rows without saving, **Then** voters
   continue to see the poll as it was before the edit.

---

### User Story 4 - Understand each step without help (Priority: P4)

A first-time creator reads a step and knows what is being asked. Each step's heading is the question it answers. The
option most polls use is the one already selected; it carries no label (TWEAK60). Fields they may leave empty say "Optional". Settings that
are rarely changed are folded under "More options", and the value of a folded setting is still shown on the step's row.
The (?) buttons still open a fuller explanation for anyone who wants one.

**Why this priority**: it reduces hesitation on every step, but the flow of User Story 2 works without it.

**Independent Test**: read all six steps and confirm each heading is a question, each pre-set option is
selected and carries no label, each optional field is marked, and each folded setting's value appears on its row.

**Acceptance Scenarios**:

1. **Given** any step, **When** it is open, **Then** its heading is phrased as the question the step answers.
2. **Given** a setting with a pre-set option, **When** its options are shown, **Then** that option is the one selected, and
   no option carries the label "Most polls use this".
3. **Given** a field that may be left empty, **When** it is shown, **Then** it is marked "Optional".
4. **Given** a setting folded under "More options", **When** the step's row is closed, **Then** the row still shows
   that setting's value.
5. **Given** a setting that has a (?) button today, **When** the step is shown, **Then** the (?) button is still there
   and opens its explanation.

---

### User Story 5 - Invite people while setting up the poll (Priority: P5)

A creator chooses "Only people you invite" in the first step. A box for email addresses appears right there, under the
option, with a line saying the invitations are emailed when voting starts. They paste twelve addresses. When every step
is Done the prominent button reads "Go Live and invite 12". Had they invited nobody, Go Live would first ask whether
they really mean to go live with no one invited.

**Why this priority**: today inviting is a separate task outside the wizard, easy to miss. It needs the wizard of User
Story 2 and matters only for invitation-only polls.

**Independent Test**: set up an invitation-only poll, add addresses in Step 1, confirm the count on the Go Live button,
go live, and confirm the invitations are sent when voting starts; repeat with no addresses and confirm the question.

**Acceptance Scenarios**:

1. **Given** Step 1 with "Only people you invite" chosen, **When** the option is shown, **Then** a place to enter email
   addresses is under it, with the list of those already invited and a line saying when the emails go out.
2. **Given** addresses entered in Step 1 of a poll that is not yet live, **When** they are added, **Then** they are kept
   with the poll as waiting invitations and no email is sent yet.
3. **Given** an invitation-only poll with 12 people invited and every step Done, **When** the creator looks at the
   prominent button, **Then** it reads "Go Live and invite 12".
4. **Given** an invitation-only poll with nobody invited and every step Done, **When** the creator presses Go Live,
   **Then** they are asked to confirm going live with no one invited, and declining returns them to Step 1.
5. **Given** a poll that is not invitation-only, **When** Step 1 is shown, **Then** no place to enter addresses appears,
   and Go Live names no number.
6. **Given** addresses entered beyond the poll's limit of invitees, **When** they are added, **Then** the creator is told
   how many were not added and why, as today.

---

### User Story 6 - See what became of each invitation (Priority: P6)

A creator opens an invitation-only poll that is live. Above the list of invitees are counts by status: how many are
waiting, sent, delivered, seen, have opened the poll, have voted, and how many could not be delivered. Addresses that
failed come first, each with its reason and with Fix and Resend. If some invitations are still waiting, a line says when
they will go out. The same counts appear on the poll's row in the list of their polls, so they need not open it.

**Why this priority**: it answers "did my invitations arrive?", which today's "Not sent yet" leaves open. It is the
largest slice, needs delivery results from the mail service, and adds open tracking that must be disclosed.

**Independent Test**: invite a good address, a mistyped address and an address that will not open the email; go live;
confirm each reaches the right status, that the failed one is first with its reason, and that the counts above the list
and on the poll's row agree with the list.

**Acceptance Scenarios**:

1. **Given** an invitation-only poll with invitees, **When** its Invitees list is shown, **Then** counts by status appear
   above the list and add up to the number of invitees.
2. **Given** invitations that are waiting, **When** the list is shown, **Then** a line says when they will be sent (when
   voting starts, with the date for a scheduled poll).
3. **Given** an invitation the mail service reports as delivered, **When** the list is next shown, **Then** that invitee
   reads "Delivered".
4. **Given** an invitation that bounced, or drew a complaint, or was refused when sending, **When** the list is shown,
   **Then** that invitee is among the first rows, reads "Couldn't deliver" with the reason, and offers Fix and Resend.
5. **Given** an invitee whose email was opened, **When** the list is shown, **Then** that invitee reads "Seen".
6. **Given** an invitee who followed the link, **When** the list is shown, **Then** that invitee reads "Opened", and
   once they vote, "Voted"; these two never depend on the mail service.
7. **Given** the list of polls the creator made, **When** it shows an invitation-only poll, **Then** the poll's row shows
   its invitation counts.
8. **Given** the privacy page, **When** a visitor reads what the site collects, **Then** it says that invitation emails
   record whether they were delivered and opened, and that the poll's creator can see this for each person invited.
9. **Given** a creator who uses Fix on a failed address and corrects it, **When** they confirm, **Then** the same row
   shows the corrected address, the number of invitees is unchanged, the invitation is sent to the corrected address,
   and the row leaves the failed group.
10. **Given** a corrected address that is already invited to the poll, **When** the creator confirms Fix, **Then** it is
    refused with the reason and the failed row is unchanged.
11. **Given** an invitee who marked the invitation as spam, **When** the creator views the list, **Then** the row reads
    "Couldn't deliver" with that reason, Resend is unavailable, and Fix is still offered.
12. **Given** an address whose owner complained about any earlier invitation, **When** any creator adds it to a poll,
    **Then** it is not added and the creator is told why.

---

### Edge Cases

- A draft cannot be saved on Next (the connection is lost): the creator stays on the step, is told the step was not
  saved, and can press Next again; nothing they typed is lost.
- The creator reloads or closes the page mid-set-up: the steps already passed with Next are kept, and Continue set-up
  resumes at the first row that is not Done.
- An unfinished poll from before this feature already has a title and choices: its rows read Default, not Done, its
  read view offers Continue set-up, and it cannot go live until each step has been passed once.
- A later change makes an earlier Done row invalid (a Start is moved after the End): that row turns to Problem, and Go
  Live is withdrawn until it is fixed.
- The creator changes Step 1 from "Only people you invite" to another option after entering addresses: the invitees are
  kept with the poll and are sent nothing while it is not invitation-only; choosing "Only people you invite" again
  shows them.
- The Tab Bar at a width between a phone and a desktop: the brandmark and every tab remain reachable without the bar
  overflowing the page.
- A page without a Tab Bar where the menu is the only entry: Create Poll is two taps away, and that is accepted.
- A member loses the Create Poll permission while the wizard is open: the next save is refused with the reason, as
  today.
- An existing poll opened for editing has a row that would be a Problem under the new rules: it shows Problem, and Save
  changes is refused until it is fixed, as today's validation does.
- An invitee's email is delivered but never opened, or opened by a mail provider that loads images on its own: "Seen"
  may be missing or early; the list says the Seen count is a minimum, and "Opened" and "Voted" remain exact.
- A delivery result arrives for an invitee who has since been removed: it is ignored, except a complaint, which still
  stops further invitations to that address.
- A creator pastes a list that includes an address whose owner complained about an earlier invitation: the other
  addresses are added, and the creator is told that one was not, and why, without being told which poll the complaint
  was about.
- An address that only bounced (no complaint) may be invited again by any creator.
- A delivery result arrives after the invitee has already opened the poll or voted: the invitee keeps the further
  status.
- More addresses are waiting than may be emailed in one day: the line that says when invitations go out also says that
  the rest follow the next day.
- Go Live is pressed and the poll is held for screening or scheduled for later: the invitations stay waiting, and the
  line says they go out when voting starts.

## Requirements *(mandatory)*

### Functional Requirements

**Starting a poll**

- **FR-001**: On the home page, at every viewport width, the CreatePoll brandmark MUST be shown on the Tab Bar, and in
  the Tab Bar's overflow menu wherever that menu is shown.
- **FR-002**: The site header MUST NOT show a Create Poll link on any page.
- **FR-003**: The main menu MUST keep its CreatePoll item on every page.
- **FR-004**: On the page listing the polls a member created, the "Create new poll" button MUST be replaced by the
  CreatePoll glyph and wordmark, in the same position, with no filled pill behind it, announced to assistive technology
  as "Create new poll", with a touch target of at least 44 px.
- **FR-005**: Choosing any CreatePoll brandmark or menu item MUST open the wizard at Step 1 of a new poll, without a
  further press.
- **FR-006**: A new poll that its creator leaves without changing anything MUST NOT remain in the list of polls they
  created.
- **FR-007**: A visitor who is not signed in and chooses CreatePoll MUST be sent to sign in, and after signing in MUST
  arrive at the wizard at Step 1 of a new poll.
- **FR-008**: A member without permission to create polls MUST see the brandmark greyed with the reason, and choosing it
  MUST start nothing; who may create polls does not change.
- **FR-009**: The feature MUST NOT add a pop-up, banner or email that urges users to create a poll; encouragement is by
  the placements above and the existing empty-state action only.

**The checklist**

- **FR-010**: The wizard MUST present the configuration as a checklist of six rows in this order: Who, Title, Choices,
  View, How, When.
- **FR-011**: Each row MUST show the step's name, the current value of its settings and one status tag.
- **FR-012**: The checklist MUST replace both the summary paragraph and the row of step circles; neither is shown
  anywhere.
- **FR-013**: Exactly one row is open at a time; the open row expands in place to show its settings and MUST be scrolled
  into view when it opens.
- **FR-014**: The same list of six rows with their values MUST replace the summary paragraph on a poll's read view, for
  a poll in any state; a row the creator may change MUST open the wizard at that step.
- **FR-015**: The list in the wizard and the list on the read view MUST show the same values for the same poll.

**Step status**

- **FR-016**: A row MUST have exactly one of four statuses: Needs input (nothing usable yet), Default (pre-set to the
  usual choice and not yet seen by the creator), Done (seen and valid), Problem (seen and not valid).
- **FR-017**: The settings MUST keep their current defaults; on a new poll Title and Choices start as Needs input, and
  Who, View, How and When start as Default.
- **FR-018**: A row MUST become Done only when the creator has had it open and left it with valid values; a default
  alone MUST NOT make a row Done.
- **FR-019**: A row left with values that are not valid MUST become Problem and state what to fix; a Done row MUST
  become Problem if a later change makes it invalid.
- **FR-020**: Each row's status MUST be kept with the unfinished poll, so that leaving and returning shows the same
  statuses.
- **FR-058**: A never-published poll that has no record of which steps were seen (one created before this feature) MUST
  be treated as having no step seen: a row whose values are usable reads Default, including a Title or Choices already
  filled in, the others read Needs input, and FR-027 and FR-028 apply to it.
- **FR-021**: The status tag MUST be the status word on a pale tint in a darker shade of the same hue: Done on pale
  green, Default on pale grey, Needs input on pale yellow, Problem on pale red; only the tag is coloured, not the row.
- **FR-022**: Each tag's text and ground MUST meet a contrast of at least 4.5:1 in both the light and the dark scheme,
  using the site's own palette, and each pair MUST be recorded in the project's colour-contrast tables.
- **FR-023**: A status MUST never be conveyed by colour alone: the word is always shown.

**Moving through the steps**

- **FR-024**: Prev and Next MUST be at the bottom of the wizard; no navigation button is at the top.
- **FR-025**: Next MUST be the only prominent button and MUST name the step it leads to (for example "Next Step: Title").
  On the sixth step of a first set-up it MUST read "Finish set-up" and close the step; when no step is open and a row
  is a Problem it MUST read "Go to: " followed by that row's name and open that row.
- **FR-026**: For a poll that has never gone live, each Next MUST save the draft and keep the wizard open; if saving
  fails, the creator MUST stay on the step and be told.
- **FR-027**: For a poll that has never gone live, the first set-up MUST visit the steps in strict order: a row cannot
  be opened until every row above it has been reached, and a row not yet reachable MUST look and behave as unavailable;
  any row already reached (Done or Problem) may be reopened at any time.
- **FR-028**: Go Live MUST NOT be offered for a never-published poll until all six rows are Done; when they are, Go Live
  MUST take Next's place as the one prominent button, once the sixth step has been left with
  "Finish set-up".
- **FR-029**: Save MUST be replaced, for a never-published poll, by an "OK" on the open step that keeps the draft and the
  statuses and closes the step (TWEAK154; it was a "Finish later" button).
- **FR-030**: Cancel MUST behave as it does today, including asking before unsaved changes are discarded.
- **FR-031**: A poll that has gone live MUST open for editing with all six rows Done; its rows may be opened in any
  order; Next and Prev MUST NOT save; and the open step MUST offer Cancel and OK, so that voters see no
  part of an edit before OK, Close or the X (TWEAK154).
- **FR-032**: The wizard MUST behave identically for an administrator and for any other creator.

**Returning to an unfinished poll**

- **FR-033**: The read view of a never-published poll with a row that is not Done MUST offer one "Continue set-up"
  button, which opens the wizard at the first row that is not Done; the sentence naming the next step is removed.
- **FR-034**: The read view of a never-published poll whose six rows are all Done MUST offer Go Live.

**Wording**

- **FR-035**: Every step's heading MUST be phrased as the question the step answers.
- **FR-036**: Withdrawn (TWEAK60). The pre-set option of each setting is the one selected; no option carries the label
  "Most polls use this".
- **FR-037**: Every field that may be left empty MUST be marked "Optional".
- **FR-038**: Rarely changed settings MUST be folded under "More options"; the value of a folded setting MUST still
  appear on its step's row.
- **FR-039**: Every (?) help button present today MUST remain and open its explanation.
- **FR-040**: No setting is added or removed by this feature, other than where invitees are entered (FR-041).

**Inviting**

- **FR-041**: When "Only people you invite" is chosen in Step 1, a place to enter email addresses and the list of those
  already invited MUST appear under that option.
- **FR-042**: Step 1 MUST state that invitations are emailed when voting starts, not at Go Live.
- **FR-043**: Addresses entered before the poll is live MUST be kept as waiting invitations; no invitation is emailed
  before voting starts.
- **FR-044**: For an invitation-only poll with invitees, the Go Live button MUST name their number (for example
  "Go Live and invite 12").
- **FR-045**: Go Live on an invitation-only poll with nobody invited MUST ask the creator to confirm first.
- **FR-046**: The existing limits on invitees per poll, invitation emails per day and resends MUST continue to apply and
  be reported to the creator as today.

**Invitation status**

- **FR-047**: Each invitee MUST show one status, the furthest reached of: Waiting, Sent, Delivered, Seen, Opened, Voted;
  or Couldn't deliver, with its reason, when sending was refused, the email bounced, or the recipient complained.
- **FR-048**: The system MUST record the delivery result the mail service reports for each invitation (delivered,
  bounced, complaint) and whether the invitation email was opened.
- **FR-049**: "Opened" (the invitee followed the invitation link) and "Voted" MUST come only from the site's own
  records.
- **FR-050**: Counts by status MUST be shown above the Invitees list and MUST add up to the number of invitees; the Seen
  count MUST be described as a minimum.
- **FR-051**: Invitees whose status is Couldn't deliver MUST be listed first, each with Fix (correct the address) and
  Resend.
- **FR-059**: Fix MUST replace the failed invitee's address in place: the invitee keeps its row and its place against
  the poll's invitee limit; its status returns to Waiting, or to Sent once the invitation has gone to the new address;
  the old address can no longer use the invitation; the email to the new address counts against the daily email limit;
  and a corrected address that is not valid, or is already invited to the poll, MUST be refused with the reason.
- **FR-060**: Once a recipient complains about an invitation, the system MUST send that address no further invitation
  email, from any poll or any creator: Resend is unavailable for it, with the reason shown; adding it to any poll MUST
  be refused with the reason; an invitation to it that is still Waiting in any poll MUST NOT be sent and MUST read
  Couldn't deliver with the reason. Fix to a different address remains available. Sign-in emails to that address are
  unaffected.
- **FR-052**: While any invitation is Waiting, a line MUST say when the waiting invitations will be sent.
- **FR-053**: The list of polls a creator made MUST show, on each invitation-only poll's row, its invitation counts.
- **FR-054**: The privacy page MUST state that invitation emails record delivery and whether they were opened, and that
  the poll's creator can see, for each person they invited, whether the invitation was opened; no other email is
  tracked, and nobody but the poll's creator and administrators sees it. It MUST also state that an address whose owner
  reports an invitation as spam is kept so that no further invitation is sent to it.
- **FR-055**: A delivery result MUST be accepted only when it genuinely comes from the mail service, MUST be ignored for
  an invitee who no longer exists, and MUST never lower an invitee's status.
- **FR-056**: Invitation statuses MUST be testable in development, where the mail service is absent.
- **FR-057**: Logs of delivery results MUST NOT carry a full email address.

### Key Entities

- **Unfinished poll (draft)**: a poll that has never gone live. It holds the settings so far and, for each of the six
  steps, whether the creator has seen it.
- **Step**: one of Who, Title, Choices, View, How, When. It groups related settings and has a name, a question, a
  current value and a status.
- **Step status**: Needs input, Default, Done or Problem; derived from whether the step was seen and whether its values
  are valid. Default means "usable values, not yet seen", whether those values are the pre-set ones or were entered
  before this feature.
- **Settings list**: the six rows shown in the wizard and on the read view; the one description of a poll's
  configuration.
- **Invitation**: one invited email address of an invitation-only poll, with when it was added, sent, opened as an
  email, followed and voted, and the delivery result.
- **Delivery result**: what the mail service reported for one invitation: delivered, bounced or complaint, with a
  reason and a time.
- **Address that declined invitations**: an email address whose owner complained about an invitation; it is kept so
  that no invitation is sent to it again, and holds nothing else about the person.
- **Invitation status**: the one word shown for an invitation, derived from its record: Waiting, Sent, Delivered, Seen,
  Opened, Voted or Couldn't deliver.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From the home page and from the manage page, at every viewport width, the wizard's first step is reached
  in one tap; from any other page in two.
- **SC-002**: No new poll can go live with a step its creator was never shown: in every tested path, Go Live is absent
  until all six steps are Done.
- **SC-003**: In a repeat tester session, a first-time creator takes a poll from the brandmark to live without help and
  without leaving the wizard.
- **SC-004**: A creator who presses only the prominent button reaches Go Live in at most seven presses after the first
  step opens, typing only a title and the choices.
- **SC-005**: Work is never lost between steps: after any Next, reloading the page shows the same values and statuses.
- **SC-006**: A creator can state a poll's audience, choice rule and voting period within 10 seconds of opening its read
  view.
- **SC-007**: Every status tag reads at a contrast of at least 4.5:1 in both colour schemes.
- **SC-008**: An invitation-only poll never goes live with nobody invited unless its creator confirmed it.
- **SC-009**: Within 5 minutes of a mistyped address bouncing, its creator can see it listed first as Couldn't deliver,
  with a way to correct it.
- **SC-010**: The counts above the Invitees list always equal the number of invitees, and equal the counts on the poll's
  row.
- **SC-011**: Voters see no change to a live poll while its creator is moving between steps of an edit.

## Assumptions

- "Admin/Manage Poll page" means both the administrator's page and the creator's page; they behave the same and change
  together.
- A "new poll" in this specification is one that has never gone live; a poll that went live and later ended is an
  existing poll.
- Whether a step has been seen is remembered with the poll, so it follows the creator to another device; if the plan
  keeps it in the browser instead, the Cookie Use list of the privacy page gains a row.
- How an untouched new poll is kept out of the list (created at the first Next, or removed on Cancel) is for the plan;
  FR-006 states the outcome.
- How a draft is saved without closing the wizard is for the plan; FR-026 states the outcome.
- The six steps keep their settings, their validation rules and their defaults; the stored values of settings are
  unchanged.
- Going live, screening, scheduling, ending and hiding a poll work as today; invitations are still emailed only once
  voting has started.
- The words shown for invitation statuses change; whether the names used between the page and the server change with
  them is for the plan.
- "Seen" depends on the recipient's mail program loading an image, so it can be missing or early; it is offered as an
  indication, not a fact.
- Open tracking applies to invitation emails only; sign-in emails are not tracked.
- The rule that a page makes no third-party request is about pages; it does not cover what a recipient's mail program
  loads from an email.
- Delivery results need the production mail service to report them; setting that up is part of this feature's
  deployment work, and development uses a stand-in.
- The poll card voters see, the invitation email's wording, and who may create polls are out of scope.
- The two images in the requirements folder that the requirements do not link (`image.png`, `image-10.png`) add no
  requirement.
- The requirements report's diagrams show its recommended options; where the accepted decisions differ (invitation
  status, status colours), `requirements.md` is the record this specification follows.
