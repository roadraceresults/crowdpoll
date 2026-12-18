# Feature Specification: Beta-Tester Interaction Recording

**Feature Branch**: `user-tracking`

**Created**: 2026-12-17

**Status**: Draft

**Input**: User description: "requirements/20261211-152453-user-interaction-logging/requirements.md": during beta testing
the developer cannot watch a tester use CrowdPoll for the first time. For a few selected testers (family members who
have agreed), the site records what they actually do, above all while voting and creating polls, so that the visit can
be replayed later on the developer's machine. The feature exists only in a build made with it switched on, never shows
the tester anything, and adds nothing to the site for anyone else. The decisions are those of the requirements report
(IN1, AM1–AM7, UA1–UA6, NC1–NC2, RS1–RS5), all resolved.

## Clarifications

### Session 2026-12-17

- Q: How does the developer tell which tester a recording belongs to, when the replay tool has no access to the
  production database and full email addresses must not be stored in names? → A: Names and the opening line use the
  account id; the opening line also carries a one-way digest of the tester's email, and the tool shows the full address
  by matching that digest against the developer's local copy of `ENV_TEST_LOGGING_EMAILS`.
- Q: What happens to the recording of a page left open for a long time, given that live results keep changing it?
  → A: Recording pauses while the page is hidden and after 30 minutes with no interaction; it resumes on the next
  interaction with a fresh snapshot of the page, and the pause is marked in the recording.
- Q: Does the replay tool play one page load at a time, or a tester's path across pages? → A: It groups a tester's
  visits into sittings (consecutive page loads less than 30 minutes apart) and plays a sitting's visits one after
  another; a single visit can still be chosen.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A selected tester's visit is recorded without their noticing (Priority: P1)

A family member who has agreed to be a tester logs in to a beta build of CrowdPoll and uses it as any visitor would:
browses the home tabs, votes, creates a poll. Nothing on screen tells them they are being recorded and nothing behaves
differently. Behind the scenes, everything they see and do on each page, from the moment they are logged in, is captured
and kept privately on the server, a few seconds at a time.

**Why this priority**: Without the recording there is nothing to watch; every other story depends on it.

**Independent Test**: In a build with the feature on, log in as a listed tester, vote on a poll and start creating one,
then confirm that the server holds that visit's recording, with an opening line of context followed by the captured
events, and that the tester's pages looked and behaved exactly as in a build without the feature.

**Acceptance Scenarios**:

1. **Given** a build with the feature on and an account on the tester list, **When** that tester logs in and votes,
   **Then** the visit is recorded from the moment of login, including the vote and its outcome.
2. **Given** the same build, **When** a visitor who is not logged in, or is logged in with an account not on the tester
   list, uses the site, **Then** nothing about their visit is recorded and their pages send nothing for this feature.
3. **Given** a tester on a page, **When** they leave or hide the page, **Then** what was captured since the last batch is
   still sent.
4. **Given** a tester whose network fails while a batch is being sent, **When** the send fails, **Then** that batch is
   dropped, the tester sees nothing, and the site carries on normally.
5. **Given** a tester types into the login code field or an email field, or a page shows a full email address, **When**
   the recording is replayed, **Then** those values are masked; the poll's own title, choices, notes and options are
   visible as typed.

---

### User Story 2 - The developer replays a tester's visit on their own machine (Priority: P2)

After a tester has used the site, the developer runs a development tool on their own machine. It lists the tester's
sittings (page loads less than 30 minutes apart) by tester and time, downloads the one chosen, and plays it back as a video-like replay of the tester's screen:
where they clicked, what they typed into the poll form, where they hesitated, which errors they saw. The developer can
see the named moments (page viewed, vote accepted or refused, poll creation started, submitted or abandoned, error
shown, request failed, script error, recording paused and resumed) along the replay's timeline.

**Why this priority**: The recordings exist to be watched; this is the value the feature delivers.

**Independent Test**: With at least one recorded visit, run the tool, choose the visit, and confirm the replay shows the
tester's actions in order with the named moments marked, and that a sitting across several page loads plays its visits
one after another.

**Acceptance Scenarios**:

1. **Given** recorded visits on the server, **When** the developer runs the tool, **Then** it lists the visits by tester
   (shown by full email address, matched against the developer's local tester list) and start time and plays the one
   chosen locally.
2. **Given** a tester who loaded three pages within a few minutes, and another an hour later, **When** the developer
   lists that tester's recordings, **Then** the first three form one sitting that plays as one sequence, the fourth is a
   sitting of its own, and any single visit can still be played alone.
3. **Given** a visit recorded in several batches, **When** it is downloaded, **Then** the batches are joined in the order
   they were received into one recording of the visit.
4. **Given** the deployed site, **When** anyone looks for a way to read or play recordings there, **Then** there is none:
   no page, no route that returns recordings, no public address of a recording.
5. **Given** a visit with an error shown to the tester, **When** it is replayed, **Then** the error's wording, where it
   appeared, and any failed request (method, route, status, never its body) are marked at that moment.

---

### User Story 3 - The feature cannot reach a build that was not meant to have it (Priority: P3)

The developer switches the feature on only for beta builds, by one setting read when the site is built and when the
server starts. A build made with the setting off contains no recording code at all and answers any attempt to send a
recording as if the address did not exist. Mismatches are caught: a server started with the setting on over a build
made with it off says so once in its log and records nothing; a production build with the feature on but without the
private storage settings refuses to start.

**Why this priority**: The feature must not leak into production after beta testing; this is the safety the
administrator's switch was originally meant to give.

**Independent Test**: Build once with the setting off and once with it on, and confirm the off build's pages contain no
recording code or reference to it and that its server answers "not found" to a recording; confirm the on build records
a tester.

**Acceptance Scenarios**:

1. **Given** a build made with the setting off or unset, **When** its pages are inspected, **Then** they contain no
   recording code and no reference to it, and the receiving address answers "not found".
2. **Given** a server started with the setting on over a build made with it off, **When** it starts, **Then** it logs
   one line saying so and records nothing.
3. **Given** a production server with the feature on and no private storage settings, **When** it starts, **Then** it
   stops with a configuration error instead of keeping recordings on its own disk.
4. **Given** the site run unbuilt for development, **When** it is used, **Then** the feature is absent.
5. **Given** the developer wants to test the recorder itself, **When** they run a locally built server with the feature
   on, **Then** recordings are written to a git-ignored folder on their machine, which the replay tool reads in the same
   way as downloaded visits.

---

### User Story 4 - Recordings do not outlive their use (Priority: P4)

Recordings are kept for 90 days and then removed automatically. Deleting an account deletes its recordings at once. The
developer can delete one tester's recordings, or all of them, with the development tool. Taking someone off the tester
list stops recording them; switching the feature off stops recording everyone; neither deletes what was already
recorded, which still ages out.

**Why this priority**: Keeps a temporary testing aid from becoming a permanent store of family members' activity.

**Independent Test**: Age a recording past 90 days and confirm the retention sweep removes it; delete a tester's account
and confirm their recordings are gone; delete one tester's recordings with the tool and confirm another tester's remain.

**Acceptance Scenarios**:

1. **Given** a recording older than 90 days, **When** the retention sweep runs, **Then** it is removed.
2. **Given** a tester with recordings, **When** their account is deleted, **Then** their recordings are deleted at once.
3. **Given** two testers with recordings, **When** the developer deletes one tester's recordings with the tool, **Then**
   the other tester's recordings are untouched.
4. **Given** a tester removed from the tester list, **When** they next visit, **Then** they are not recorded and their
   earlier recordings remain until they age out or are deleted.

---

### Edge Cases

- A tester logs in partway through a visit: only what happens after login is recorded.
- A tester logs out: recording stops; a later visit by someone else on the same browser is not recorded unless they are
  also a tester.
- A tester has the site open in several tabs: each page load is its own visit and recording.
- A page address carries a login or invitation token: the address is recorded without the part that carries the token.
- A tester is idle with the page open: a gap of 60 seconds or more with no interaction is kept in the recording and
  shown as idle, not removed.
- A tester leaves the page open and walks away, or hides it: recording pauses while the page is hidden and after 30
  minutes with no interaction, so live result updates on an unattended page are not captured; the next interaction
  resumes recording with a fresh snapshot of the page, and the pause is marked.
- Batches arrive faster or larger than allowed: the excess is refused and the tester sees nothing.
- The private store is unavailable: the batch is dropped, the server logs a count of the failure but never its content,
  and the tester's visit carries on.
- An email address is typed into a poll invitation: it is not recorded.
- An uncaught script error or rejected promise happens on a tester's page: it is recorded with its message and position.
- The tester list or the setting is changed while a tester's page is open: the change applies from their next page load.

## Requirements *(mandatory)*

### Functional Requirements

**Switching the feature on**

- **FR-001**: The feature MUST exist only in a build made with `ENV_VERBOSE_TEST_LOGGING=true`; the same setting, read by
  the server at start-up, MUST enable the address that receives recordings. The setting defaults to off.
- **FR-002**: A build made with the setting off or unset MUST contain no recording code and no reference to it, and its
  receiving address MUST answer "not found"; an automated test MUST check the built output for both.
- **FR-003**: A server started with the setting on over a build made with it off MUST log one line saying so and record
  nothing.
- **FR-004**: There MUST be no administrator's switch and no change to the Site Settings page.
- **FR-005**: The site run unbuilt for development MUST not include the feature.
- **FR-006**: The recording code MUST be separate from the site's existing scripts: no existing script contains recording
  logic or calls into it, and the pages' markup carries nothing added for recording.

**Who is recorded**

- **FR-007**: Only accounts listed in a new setting, `ENV_TEST_LOGGING_EMAILS`, MUST be recorded, and only once they are
  logged in.
- **FR-008**: A page MUST learn that it should record only from the logged-in visitor's own account information, present
  only for a tester, so that no other visitor's page sends anything for this feature.
- **FR-009**: The receiving address MUST accept a batch only when the feature is on and the caller is a logged-in tester.

**What is recorded**

- **FR-010**: Each page load MUST be recorded as its own visit, as a session replay of everything the tester sees and does,
  including pointer movement, captured unfiltered while the tester is present.
- **FR-010a**: Recording MUST pause while the page is hidden and after 30 minutes with no interaction, and MUST resume on
  the next interaction (or when the page is shown again) with a fresh snapshot of the page; each pause and resume MUST
  be marked in the recording.
- **FR-011**: Each visit's recording MUST begin with one line of context: account id, a one-way digest of the
  tester's email, visit id, start time, page address
  without any token, browser, screen size, touch or pointer input, color scheme and build version.
- **FR-012**: The recording MUST mark these named moments in the same stream: page viewed, vote accepted or refused, poll
  creation started, submitted or abandoned, error shown, request failed, script error (these three error kinds are defined
  in FR-013), recording paused, recording resumed.
- **FR-013**: Three kinds of error MUST be recorded separately: an error, refusal or validation message shown to the
  tester (its wording and where it appeared); a request to the site that failed (method, route, status or timeout or no
  network, never its body); and an uncaught script error (message and position).
- **FR-014**: The named moments MUST be detected by observing the page from outside, without changing any existing script.
- **FR-015**: Email inputs, the login code field and any displayed full email address MUST be masked; invitation email
  addresses MUST NOT be recorded; the poll's own title, choices, notes and options MUST be recorded as entered.
- **FR-016**: The server MUST NOT derive, count or summarise anything; durations, idle time, hesitation and repeated
  clicks are judged when watching.
- **FR-017**: Captured events MUST be sent in batches every few seconds and when the page is hidden or left, capped in size
  and rate; a failed send MUST be dropped without any sign to the tester.
- **FR-018**: The server MUST add its own time and the account to each batch it stores, and MUST keep no request log of its
  own for this feature.

**Where recordings are kept**

- **FR-019**: In production, each batch received MUST be stored as its own private object, named by account id, visit and
  sequence, in line-per-event form; recordings MUST NOT be readable through the public content address.
- **FR-020**: The feature MUST NOT add a database table, row or migration; recordings MUST be found, kept and deleted by their names.
- **FR-021**: A locally built server with the feature on and no private storage settings MUST write the same names under a
  git-ignored `.recordings/` folder; this local store MUST be refused in production.
- **FR-022**: A production server with the feature on and no private storage settings MUST refuse to start with a
  configuration error.

**Watching recordings**

- **FR-023**: A development tool, not part of the deployed site, MUST list the recorded visits grouped into sittings (a tester's consecutive visits
  with less than 30 minutes between one ending and the next starting), showing each tester by the full
  email address whose digest matches the opening line in the developer's local `ENV_TEST_LOGGING_EMAILS` (a visit with no
  match is shown by account id), download a chosen visit
  into `.recordings/`, join its batches in order, and play it back locally with the named moments marked; choosing
  a sitting MUST play its visits one after another in time order, and a single visit MUST remain playable on its own.
- **FR-024**: The deployed site MUST gain no page, no route for reading recordings and no player.

**Keeping and removing recordings**

- **FR-025**: Recordings MUST be removed automatically 90 days after they were made.
- **FR-026**: Deleting an account MUST delete its recordings at once.
- **FR-027**: The development tool MUST be able to delete one tester's recordings or all recordings.
- **FR-028**: Removing a tester from the list, or switching the feature off, MUST stop recording without deleting what was
  already recorded.

**Logging and privacy**

- **FR-029**: A recorded event MUST NOT ever appear in the browser's console or the server's log; the server MUST log one line
  at start-up stating whether the feature is available, and a failure to store recordings MUST be logged as a count only.
- **FR-030**: The Privacy page MUST be left unchanged; the testers' private agreement stands in for it.
- **FR-031**: The feature MUST add no cookie, no browser storage key and no request from the page to any third party.

### Key Entities

- **Tester**: an account whose email is on the tester list; identified in recordings by account id and a one-way digest
  of its email, never by the address itself; has many visits.
- **Visit**: one page load by a logged-in tester; identified by account and visit id; begins with its context line.
- **Batch**: the events captured on a visit in a few seconds, stored as one private object, numbered in sequence within
  the visit.
- **Sitting**: a tester's consecutive visits with less than 30 minutes between one ending and the next starting; worked
  out by the replay tool from names and opening lines, never stored.
- **Event**: one captured change or interaction on the page, or one named moment, one per line.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The developer can go from a tester's reported session to watching it replayed in under 5 minutes.
- **SC-002**: A replayed visit shows every vote, every poll-creation step and every error message the tester saw, in the
  order they happened, with no gap longer than one batch interval apart from the tester's own idle time.
- **SC-003**: 100% of builds made with the feature off contain no recording code, checked automatically on every test run.
- **SC-004**: 0 events are recorded for visitors who are not listed testers or not logged in.
- **SC-005**: Testers notice no difference: pages behave identically with and without the feature, and no message,
  prompt or delay is visible to them.
- **SC-006**: No recording is older than 90 days, and an account's recordings are gone as soon as the account is deleted.
- **SC-007**: In every replayed visit, the login code, email inputs and displayed email addresses are unreadable.

## Assumptions

- Testers are a handful of family members who have agreed in private to be recorded and know it; there is no opt-in
  dialog, by design, so they experience the site as a real user would.
- The session replay uses rrweb for recording and `rrweb-player` for playback, as the developer chose; both are committed
  or installed as exact versions, and the page loads nothing from a third party.
- "A few seconds" between batches, and the size and rate caps, are settled in `/speckit-plan` after real visits are
  measured; no recording option is switched off to save space until then.
- Production storage is the site's existing private object storage (Spaces); whether recordings share the existing bucket
  with a private setting or have a bucket of their own is settled in `/speckit-plan`.
- The existing retention sweep and account deletion are extended to cover recordings; no new kind of background job is
  needed.
- Beta builds are deployed by the developer in the usual way; switching the feature off for the final release is a matter
  of building with the setting off.
