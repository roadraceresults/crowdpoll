# High Level Requirements

Requirements: `requirements/20261129-003702-voting-face-instructions/requirements.md`  
External Files: none linked (`image.png` and an identical `image-1.png`, a phone screenshot of a Home card with its "Cast Your Vote" button, sit in the folder but the document does not link them)  
Generated: 2026-11-29 12:42 AM  

1. "Cast Your Vote" button will be removed from the Poll Card. This will allow the height of a poll card on the Home Page to be reduced.  
  
2. On the Home Page Poll Card,  
clicking on a bar,  
goes straight to the "Voting Face",   
which is either the Home Page Voting Face or the Maximized Voting Face - based on the current rules.   
A new rule will be added: 
if the number of displayed bars is greater than 10 
then the view will be the Maximized Voting Face.  

if a vote has not been cast yet, and the choice for the bar that was clicked is not visible then the Voting face will be scrolled to make the clicked choice visible,    
and the bar clicked will then be selected.  
   
else if one or more votes have already been cast, the Poll Card will be displayed with its default position which is at the top.  

4.  
On the voting face,  
the font color of the text on a selected choice bar(s) will all be white.  
Regardless of which level of contrast is being used,  we asked users on phones and computers,  
and they found the white text is more visible when tested on a bar that is currently using black.   

5. A new text field will be added to the Poll Card.  
The value of the instructions will dynamically be created.  
The initial value is: "Voting Instruction: " in bold.  
Strings will be appended to the instructions based on the rules described below.

Rule 1:  
If the poll has start-at date/time that is in thr future,  
Append: 
`Voting opens on <date>. `  
If the poll a start-at date/time that is in the future,  
Append:
If the poll has a start_at date/time that is in the past,  
and the poll is has a closed date/time,  
Append:
`Voting opened on <date>, and closes on <date>. `  

Otherwise, append:  
`Voting has closed.`    

And a newline will be appended after the strings of Rule 1. have been appended.

Rule 2: 
If the poll is "By Invitation only",  
append:  
`You have been invited to vote in this poll. `     

else if the poll is, "anyone with the link", and "Private"
append:  
`This poll is open with anyone to the link. `  
else append:  
`This poll is open for anybody to vote. ` 

And a newline will be appended after the strings of Rule 2. have been appended.

Rule 3:  
On phone, if the user has not voted in the Poll, or the Poll allows the user to change their vote(s),  
append:   
`Select one of the <n> choices. Then press "Cast these votes". `
On non-phone, append:  
`Select one of the <n> choices. Then click "Cast these votes". `

On all, if the user has voted, and the Poll does not allow the user to change their vote(s),  
append:   
`There are <n> choices. You have already voted. This poll doesn't allow a vote to be changed. `  

And a newline will be appended after the strings of Rule 3. have been appended.
   

Rule 4:  
On all, if the user has voted, OR the poll does allows a user to change their vote(s),  
On phone, if the user has not voted in the Poll, or the Poll allows the user to change their vote(s),  
append:   
`Select one or more of the <n> choices. Then press "Cast these votes". `
On non-phone, append:  
`Select one or more of the <n> choices. Then click "Cast these votes". `  

. 
The generated instruction paragraph, will be rendered on the Voting face, above the choices,  
like the poll-notes on the front of the Maximized Poll Card.  

It will also be rendered on the Front face (with an exception described below), above the choices,  
like the poll-notes on the front of the Maximized Poll Card.  
The rule for how much of the instructions text will be displayed will follow the same logic as the poll-notes on the front of the Poll Card.  
When "read more" is clicked, the full instructions will be displayed on the same location, whether it is the Home Page, or the Maximized view.  
At the bottom of the instructions will be a "read less" link, which when clicked will collapse the instructions back to their original view.  
If the voter has voted, the instructions will not be displayed on the Front face.

6. when a choice is added by a user for polls that allow it,  
and it doesn't pass the test to determine if it is "allowed",  
the error message will be changed from:  
"This choice uses language that isn't allowed."  
to: 
"The added choice uses language that is not permitted."

7. For a poll that allows the user to add their own choice,   
Change the placeholder text from:  
"Enter your own choice, then press ↵.'  
to: 
"You may enter your own choice, then press ↵."  

8. the "enter your choice" field will be have its corners rounded the same as the choice bars.  

8. Reduce the height of the bars on the voting face,  
by 4 pixels. The font size will remain the same.  

9. when one or more choices have been changed by the user while viewing the Voting face,  
the "Cast Your Vote" button will be be enabled`, transitioning from the new default state of being disabled.  

10, When the user has not voted on a Poll yet, and one or more choices are selected:  
If the following are clicked:   
- "flip back" icon
- "back" arrow at the top of the page
- the browser's back button  
- minimize icon  
Then a "Discard choices?" dialog that will have the text:  
`You have selected choice(s). Do you want to "Cast this vote(s)?`  

There will be a "Discard vote" button and a "Cast this/these votes" button.  

This dialog will have the look of the "Discard changes" dialog, used when a changed Poll in the Poll Admin interface is being dicarded.`   


## Additional Requirements and Research Requests

**Instructions To The Developer**  
Enter any additional requirements or research requests under the ## Additional Requirements and Research Requests heading above.  
When you Type or Say: "Next" in the CC CLI terminal, the additional requirements and research requests will be applied to the report.  
  
You may leave these instructions here. They will be ignored when "Next" is executed.  

## 1. Overview and Scope

The feature makes the poll's bars the way into voting, and tells the voter how the poll works before they vote.  
Almost all of it is in the client (`src/public/pollCard.js`, `tabs.js` and the `*-m3.css` layers);  
the one server change is the wording of the add-choice refusal (R6), returned by `POST /api/polls/:pid/choices` (`src/routes/pollsApi.ts:258`).  
The card already receives every field the instructions need (`startAt`, `endAt`, `pollVisibility`, `pollSharingMode`, `choiceMode`, `voteMutability`, `myChoiceIds`, from `src/polls/versions.ts`), so no payload changes.  

The requirements are numbered 1, 2, 4, 5, 6, 7, 8, 8, 9, 10 (there is no 3, and 8 is used twice).  
This report calls them **R1–R10** in that order, with the two 8s as **R8a** (rounded corners) and **R8b** (shorter bars).  

- **R1 — No "Cast Your Vote" button**: the front face's `.vote-btn` goes, so a compact card is shorter.  
- **R2 — A bar opens the voting face**: today a bar opens the maximized view on its *results* (`pollCard.js:1736`);  
  it will open the *voting face* instead, compact or maximized by today's rule (`ballotOpensMaximized()`) plus a new one: more than 10 bars → maximized.  
  Before a vote, the clicked choice is scrolled into view and selected; after a vote, the ballot opens at its top.  
- **R4 — White text on selected rows**: today a selected row's text is black or white, whichever contrasts more with its fill (`--bar-ink-on-fill`).  
- **R5 — Voting Instructions**: a paragraph composed in the browser from four rules (when voting opens/closes, who may vote, how many to select and which button to press), shown above the choices on the voting face, and on the front face until the viewer votes, clamped like the notes, with read more / read less.  
- **R6 — Refusal wording**: "This choice uses language that isn't allowed." → "The added choice uses language that is not permitted."  
- **R7 — Placeholder**: "Enter your own choice, then press ↵." → "You may enter your own choice, then press ↵."  
- **R8a — Rounded add-your-own field**: the same corner radius as the choice bars.  
- **R8b — Shorter ballot rows**: 4 px less, same font size.  
- **R9 — Cast starts disabled**: enabled only once the selection has changed.  
- **R10 — "Discard choices?" dialog**: leaving the voting face with unsaved choices asks first, in the look of the admin's "Discard changes?" dialog.  

Out of scope (assumed): the admin pages, emails, the line graph, Who Voted, and the vote route.  

## 2. The Poll Card Today

What the requirements change, as built (`src/public/pollCard.js`: template at line 2036, front bar clicks at 1736, `.vote-btn` at 1832, `ballotOpensMaximized()` at 1076).

```mermaid
flowchart TB
  subgraph Front["Front face (results)"]
    Notes["poll notes (clamped)<br/>read more → maximized notes"]
    Bars["result bars"]
    More["More choices · p% row"]
    VoteBtn["Cast Your Vote (.vote-btn)"]
    Live["Live Results"]
  end
  subgraph Back["Voting face (ballot)"]
    TopRow["top row: Cast + back<br/>(maximized, long ballots)"]
    Help["You may select more than one choice."]
    Rows["vote rows (52 px on phone)"]
    AddOwn["add-your-own row"]
    Submit["Cast this vote / Cast these votes<br/>enabled once anything is selected"]
    BackBtn["flip back (.back-btn)"]
    Rules["foot: Multiple-choice poll · You may change your vote"]
  end
  Bars -- "compact card" --> MaxResults["maximized view, results face"]
  Bars -- "maximized card" --> VoteBtn
  More --> MaxResults
  Notes --> MaxNotes["maximized view, notes open"]
  VoteBtn -- "ballot fits" --> Back
  VoteBtn -- "ballotOpensMaximized()" --> MaxBallot["maximized view, voting face"]
  BackBtn -- "no question asked" --> Front
```

## 3. Opening the Voting Face After the Change

R2's flow for a click on a result bar, with the open questions marked (AM1, AM5, UA1–UA3).

```mermaid
flowchart TB
  Click["click / tap on a result bar"] --> Guest{"signed in?"}
  Guest -- "no" --> Login["sent to log in (UA1)"]
  Guest -- "yes" --> Offered{"voting offered?<br/>(open, not editing, not blocked)"}
  Offered -- "no" --> Today["today's behaviour or message (UA2)"]
  Offered -- "yes" --> Which{"more than 10 bars (AM1)<br/>or ballotOpensMaximized()?"}
  Which -- "yes" --> MaxFace["maximized voting face"]
  Which -- "no" --> CompactFace["compact voting face"]
  MaxFace --> Voted{"viewer has voted?"}
  CompactFace --> Voted
  Voted -- "no" --> Select["scroll the clicked choice into view<br/>and select it; Cast enabled (R9)"]
  Voted -- "yes" --> Top["ballot at its top, recorded vote selected (AM5)"]
```

## 4. Composing the Voting Instructions

R5's paragraph, as this report reads its rules (IN3, IN6, AM2, AM3; the date format is UA6).
Each rule adds one line.

```mermaid
flowchart TB
  Start["<b>Voting Instruction:</b>"] --> R1{"Rule 1: dates (IN6)"}
  R1 -- "WAITING TO OPEN" --> L1a["Voting opens on &lt;start&gt;."]
  R1 -- "OPEN, has end" --> L1b["Voting opened on &lt;start&gt;, and closes on &lt;end&gt;."]
  R1 -- "OPEN, no end" --> L1c["(no wording given)"]
  R1 -- "CLOSED" --> L1d["Voting has closed."]
  L1a & L1b & L1c & L1d --> R2{"Rule 2: who may vote"}
  R2 -- "Private, Invitation Only" --> L2a["You have been invited to vote in this poll."]
  R2 -- "Private, Anyone With The Link" --> L2b["This poll is open to anyone with the link."]
  R2 -- "Public" --> L2c["This poll is open for anybody to vote."]
  L2a & L2b & L2c --> R34{"Rules 3–4: choice mode (AM2)"}
  R34 -- "may vote, single" --> L3a["Select one of the n choices.<br/>Then press/click &quot;Cast this vote&quot;."]
  R34 -- "may vote, multiple" --> L3b["Select one or more of the n choices.<br/>Then press/click &quot;Cast these votes&quot;."]
  R34 -- "voted, Final-Vote" --> L3c["There are n choices. You have already voted.<br/>This poll doesn't allow a vote to be changed."]
```

Where it shows (R5, UA4, UA5):

| Face | Shown | Clamp |
|---|---|---|
| Voting face (compact and maximized) | always, above the choices | as the notes on the front |
| Front face | until the viewer has voted, above the choices | as the notes on the front; read more expands in place, read less collapses |

## 5. Leaving the Voting Face With Unsaved Choices

R10's dialog as a state machine (IN5, UA8, UA9, AM7).

```mermaid
stateDiagram-v2
  [*] --> Results
  Results --> Ballot: bar clicked (R2)
  Ballot --> Ballot: selection changed (Cast enabled, R9)
  Ballot --> Results: leave, selection unchanged
  Ballot --> Ask: leave with unsaved choices<br/>(flip back, page back arrow,<br/>browser back, minimize)
  Ask --> Results: Discard vote
  Ask --> Submitting: Cast this vote / Cast these votes
  Ask --> Ballot: Escape (UA8)
  Submitting --> Results: recorded, then the leave goes on
  Submitting --> Ballot: refused, error shown (UA8)
```

## 6. Assumptions

- **"Home Page" means the Home tab's grid**, in both the wide and the phone layout; whether the other tabs change too is NC1.  
- **"Displayed bars" in R2** counts the add-your-own row as one bar, as `fitting()` and `ballotOpensMaximized()` already do.  
- **"Choices" are the poll's choices** in Rules 3–4 (`<n>` = `poll.choices.length`), not the rows shown.  
- **The "back arrow at the top of the page"** in R10 is the maximized view's back arrow (`#maximizedBack .maximized-back`, through `window.SiteBack`), and the "flip back icon" is both `.back-btn` and `.top-back-btn`.  
- **R4's "level of contrast"** means the colour scheme (Light or Dark); the site has no separate contrast setting.  
- **The rounded corners of R8a** use the voting rows' radius, on both faces where the row appears.  
- **R6 is a server string**: the message is written once in `src/routes/pollsApi.ts:258`, reaches the card through the response, and is pinned by `tests/add-choice.test.ts` and `postman/openapi.json`.  
- **Everything else stays as built**: Live Results, Follow, Share, maximize, the line graph, the vote route and the refresh paths.  

## 7. Findings

### 7.1 Inconsistencies

**IN1. R9 enables "Cast Your Vote", the button R1 removes**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: **Recommendation**, R9 is about the ballot's Cast button, both copies;  
the decision is noted beneath Requirement 9 in the requirements document.  

> R1 removes "Cast Your Vote" from the poll card.  
> R9 then says that "Cast Your Vote" is enabled once the choices change, "transitioning from the new default state of being disabled".  
> The button on the voting face is the ballot's Cast button, labelled "Cast this vote" or "Cast these votes" (`.submit-vote-btn`, with its copy `.top-submit-btn` in the top row).  
> Today it is enabled as soon as anything is selected (`updateSubmitState`, `pollCard.js:1178`).  

  - **Recommendation**: **R9 is about the ballot's Cast button ("Cast this vote" / "Cast these votes"), both copies.**  

    [X] ➡️ **Accepted**

    - It opens disabled, and is enabled once the selection differs from the one the voting face opened with;  
      going back to that selection disables it again.  
    - "Remove vote" (a Dynamic-Vote voter clearing every choice) counts as a change, as today.  
    - When R2 selects the clicked choice on opening, that selection is already a change, so Cast opens enabled.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


**IN2. White text on every selected row breaks the site's text-on-fill contrast rule**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: Recommendation A, white text on every selected row, on a fill darkened until white reaches 4.5:1;  
the decision is noted beneath Requirement 4 in the requirements document.  

> R4 asks for white text on every selected row, "regardless of which level of contrast is being used", because white tested better on rows that use black today.  
> `COLOR-CONTRAST.md` makes text on a bar's fill black or white, whichever contrasts more, never below 4.58:1, and says this is also the rule for a selected vote row;  
> `tests/color-contrast.test.ts` checks it against `pollCard.js`.  
> The rows that use black today are the pale fills (yellows, light oranges and greens, and most fills in Dark), where white falls well below 4.5:1, to around 1.5:1 on the palest.  
> So the requirement, as written, contradicts a rule the project treats as required.  

  - **Recommendation A** _(recommended)_: **white text on every selected row, on a fill darkened until white reaches 4.5:1.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: every selected row reads in white, as users preferred, and the 4.5:1 rule still holds;  
      the selected row stands out more from the unselected ones;  
      `COLOR-CONTRAST.md` gains one rule ("a selected vote row's fill is darkened for white text") instead of an exception.  
    - <u>Cons</u>: a pale choice's selected row is a deeper shade than its bar on the front, so the two colours no longer match exactly.  


  - **Recommendation B**: **white text on every selected row, on the bar's own fill, and an exception in `COLOR-CONTRAST.md`.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: exactly as written, and the selected row keeps its bar's colour.  
    - <u>Cons</u>: white on the palest fills fails WCAG AA (4.5:1) by a wide margin;  
      the contrast table and its test must carve out the selected row.  


  - **Recommendation C**: **keep today's rule (black or white, whichever contrasts more).**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: no colour change and nothing to re-test.  
    - <u>Cons</u>: drops R4, which users asked for.  


  - **Developer Resolution D**:  

    [ ] ➡️ **Not Accepted**


**IN3. Rule 3 names "Cast these votes" for a single-choice ballot**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: **Recommendation**, the button named by the label it shows;  
the decision is noted beneath Rule 4 in the requirements document.  

> Rule 3 (one choice: "Select one of the <n> choices") ends `Then press "Cast these votes".`  
> On a single-choice poll the button reads "Cast this vote";  
> "Cast these votes" appears only when two or more choices are selected (`pollCard.js:1185`).  
> R10 shows the same pair of labels ("Cast this/these votes").  

  - **Recommendation**: **name the button by the label it shows: "Cast this vote" on a single-choice poll, "Cast these votes" on a multiple-choice one.**  

    [X] ➡️ **Accepted**

    - A multiple-choice ballot with one choice selected shows "Cast this vote", but the instruction is written before anything is selected, so "Cast these votes" is the fitting name there.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


**IN4. The instructions' "read more" expands in place, unlike the notes it copies**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: Recommendation A, the instructions expand in place with read less; the notes are unchanged;  
the decision is noted beneath Requirement 5 in the requirements document.  

> R5 says the instructions show "like the poll-notes on the front", following "the same logic as the poll-notes" for how much is shown.  
> It then says "read more" shows the full instructions in the same place, with a "read less" link to collapse them.  
> The notes' "read more" does neither: it opens the maximized view with the notes open (`requestMaximizedNotes`, `pollCard.js:1724`), and there is no "read less".  

  - **Recommendation A** _(recommended)_: **the instructions expand in place with read less, as R5 says; the notes are unchanged.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: exactly as written; the instructions are a few lines, so expanding them in place costs little height.  
    - <u>Cons</u>: two "read more" links on one card behave differently.  


  - **Recommendation B**: **both expand in place with read less.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: one behaviour for both.  
    - <u>Cons</u>: changes the notes, which the requirements do not ask for; long notes would push the bars far down a grid card.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**


**IN5. R10 asks only a voter who has not voted, though R9 treats any change as unsaved**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: Recommendation A, ask whenever Cast is enabled;  
the decision is noted beneath Requirement 10 in the requirements document.  

> R10 shows "Discard choices?" "When the user has not voted on a Poll yet, and one or more choices are selected".  
> On a Dynamic-Vote poll a voter who has voted can change their choices, and R9 enables Cast for that change;  
> leaving then drops the change without a word.  
> Conversely, a voter who has not voted but whose selection R2 made for them by clicking a bar would be asked, though they chose nothing on the voting face.  

  - **Recommendation A** _(recommended)_: **ask whenever Cast is enabled, that is, whenever the selection differs from the recorded vote (none, before a first vote).**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: one rule for R9 and R10; a changed vote is protected as well as a first one.  
    - <u>Cons</u>: a voter who opened the ballot by a bar and leaves at once is asked, since that bar's choice is selected.  


  - **Recommendation B**: **as written: only before a first vote, with one or more choices selected.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: fewer dialogs.  
    - <u>Cons</u>: an unsaved change to an existing vote is lost silently.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**


**IN6. Rule 1 says "Voting has closed" for polls that are open**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: **Recommendation**, Rule 1 by the poll's state;  
the decision is noted beneath Rule 1 in the requirements document.  

> Rule 1 covers a start in the future, and a start in the past with a closing date;  
> "Otherwise" appends "Voting has closed."  
> A poll's start and end are both optional (`startAt`, `endAt` may be null, `src/polls/service.ts:151`), so an open poll with no closing date, or one that opened on creation, falls into "Otherwise".  
> Rule 1 also holds a second "start-at in the future" clause with nothing to append, and a poll waiting to open may also have a closing date.  

  - **Recommendation**: **Rule 1 by the poll's state.**  

    [X] ➡️ **Accepted**

    - WAITING TO OPEN: `Voting opens on <start>.`, or `Voting opens on <start>, and closes on <end>.` when it has an end.  
    - OPEN with an end: `Voting opened on <start>, and closes on <end>.`;  
      with no start (opened on creation): `Voting closes on <end>.`  
    - OPEN with no end: `Voting is open.`  
    - CLOSED: `Voting has closed.`  
    - The empty duplicate clause is dropped.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


### 7.2 Ambiguities

**AM1. Which bars does "more than 10 displayed bars" count?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: Recommendation A, the voting face's bars: every choice, plus the add-your-own row when it shows;  
the decision is noted beneath Requirement 2 in the requirements document.  

> R2 adds a rule: "if the number of displayed bars is greater than 10 then the view will be the Maximized Voting Face".  
> It could count the bars the front face shows (a compact card shows at most a handful, then "More choices"), which would rarely reach 11;  
> or the bars the voting face would show, that is, every choice (plus the add-your-own row).  

  - **Recommendation A** _(recommended)_: **the voting face's bars: every choice, plus the add-your-own row when it shows.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: a ballot of 11 or more rows opens where it has room, whatever the card's height;  
      it joins today's rule as an "or" in `ballotOpensMaximized()`.  
    - <u>Cons</u>: a poll of 11 short choices that would have fitted a tall card opens maximized.  


  - **Recommendation B**: **the bars shown on the front face.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the literal reading of "displayed".  
    - <u>Cons</u>: a compact front never shows more than about six bars, so the rule would almost never apply.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**


**AM2. Rules 3 and 4 mix the choice mode with whether the viewer may vote**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: **Recommendation**, one rule chosen by choice mode and by whether the viewer may still vote;  
the decision is noted beneath Rule 4 in the requirements document.  

> Rule 3's text ("Select one of") fits a single-choice poll and Rule 4's ("Select one or more of") a multiple-choice one, but neither names the choice mode.  
> Rule 4 opens "if the user has voted, OR the poll does allow a user to change their vote(s)", then repeats Rule 3's phone condition, and ends with a stray period.  
> Read literally, both rules would append to every ballot.  

  - **Recommendation**: **one rule chosen by choice mode and by whether the viewer may still vote.**  

    [X] ➡️ **Accepted**

    - May vote (not voted yet, or a Dynamic-Vote poll), single-choice: `Select one of the <n> choices. Then press|click "Cast this vote".`  
    - May vote, multiple-choice: `Select one or more of the <n> choices. Then press|click "Cast these votes".`  
    - Has voted on a Final-Vote poll, either mode: `There are <n> choices. You have already voted. This poll doesn't allow a vote to be changed.`  
    - Rule 4 is folded into this one.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


**AM3. What decides "phone" (press) and "non-phone" (click)?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: Recommendation A, the pointer decides: "press" on a touch-only device, "click" otherwise;  
the decision is noted beneath Rule 4 in the requirements document.  

> Rules 3–4 say "press" on a phone and "click" elsewhere.  
> The card has two tests that could mean "phone": the phone layout (`isPhoneLayout()`, a viewport 640 px wide or less) and a touch-only pointer (`(pointer: coarse)` with no fine pointer), which the add-your-own placeholder already uses for ↵ versus Enter.  
> A tablet is wide but touch-only; a narrow desktop window is in the phone layout but has a mouse.  

  - **Recommendation A** _(recommended)_: **the pointer: "press" on a touch-only device, "click" otherwise.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: the verb matches what the hand does; the same test the placeholder uses.  
    - <u>Cons</u>: none known.  


  - **Recommendation B**: **the phone layout (640 px or less).**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: matches the word "phone".  
    - <u>Cons</u>: tablets are told to click, and a narrow desktop window to press.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**


**AM4. Does the new placeholder keep "Enter" for a keyboard?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: Recommendation A, both forms kept: ↵ on touch, Enter with a keyboard;  
the decision is noted beneath Requirement 7 in the requirements document.  

> R7 changes the placeholder to "You may enter your own choice, then press ↵."  
> Today the ↵ shows only on a touch-only device; with a keyboard it reads "Enter your own choice, then press Enter." (`addOwnPlaceholder`, `pollCard.js:874`).  

  - **Recommendation A** _(recommended)_: **keep both forms: "…then press ↵." on touch, "…then press Enter." with a keyboard.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: only the wording changes; a keyboard's key is named as printed on it.  
    - <u>Cons</u>: none known.  


  - **Recommendation B**: **"…then press ↵." everywhere.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: one string.  
    - <u>Cons</u>: a desktop voter may not recognise ↵ as Enter.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**


**AM5. After a vote, does the clicked bar change the selection?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: **Recommendation**, after a vote the click only opens the voting face;  
the decision is noted beneath Requirement 2 in the requirements document.  

> R2: before a vote, the clicked choice is scrolled into view and selected;  
> "else if one or more votes have already been cast", the card shows "its default position, which is at the top".  
> It does not say whether the clicked bar is then selected (on a Dynamic-Vote poll it could replace the recorded vote) or ignored.  

  - **Recommendation**: **after a vote, the click only opens the voting face: the recorded vote stays selected, the ballot opens at its top, and Cast stays disabled until the voter changes something.**  

    [X] ➡️ **Accepted**

    - A stray click never alters a vote already cast.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


**AM6. Rule 2's wording for the three kinds of poll**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: **Recommendation**, fixed wording, and the creator's own line;  
the decision is noted beneath Rule 2 in the requirements document.  

> Rule 2's middle case reads "This poll is open with anyone to the link.", probably "open to anyone with the link".  
> Its condition "anyone with the link, and Private" matches the site's `Private Poll` with `Anyone With The Link`;  
> "By Invitation only" matches `Invitation Only`, which is always private.  
> For an Invitation Only poll the creator, or an Administrator, sees "You have been invited", which is not true for them.  

  - **Recommendation**: **fix the wording, and give the creator their own line.**  

    [X] ➡️ **Accepted**

    - Invitation Only: `You have been invited to vote in this poll.`;  
      to its creator: `Only the people you invite may vote in this poll.`  
    - Private, Anyone With The Link: `This poll is open to anyone with the link.`  
    - Public: `This poll is open for anybody to vote.`  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


**AM7. The dialog's text and button labels**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29, with the developer's edit to it, its garbled text line clarified by the developer in the CC CLI: **Recommendation** as the developer edited it, with the text clarified by the developer in the CC CLI;  
the decision is noted beneath Requirement 10 in the requirements document.  

> R10's text is `You have selected choice(s). Do you want to "Cast this vote(s)?`, with an unclosed quote, and its button "Cast this/these votes".  
> The headline is "Discard choices?" but the left button says "Discard vote".  
> The admin dialog it copies has a headline, one line of text and two buttons ("Keep editing", "Discard").  

  - **Recommendation**: **singular or plural by the number of choices selected.**  

    [X] ➡️ **Accepted**

    - Old requirement: Headline: `Discard choices?` (one choice: `Discard choice?`).  
    - New Requirement: Headline: `Discard votes?` (one choice: `Discard vote?`).  

    - Text: `Your new vote has not been cast yet." have selected a choice. Do you want to cast this vote?`, or `You have selected choices. Do you want to cast these votes?`  
    - Buttons: `Discard vote` / `Discard votes`, and the ballot's own label, `Cast this vote` / `Cast these votes`, as the dialog's primary button.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


**AM8. How are the ballot rows made 4 px shorter?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted by "Next" 2026-11-29, as confirmed by the developer in the CC CLI (the box was not ticked): Developer Resolution C, phones only: the voting face's bars 4 px shorter;  
the decision is noted beneath the second Requirement 8 in the requirements document.  

> R8b reduces "the height of the bars on the voting face" by 4 px.  
> On a phone the rows are a fixed 52 px (`PHONE_VOTE_ROW_HEIGHT`).  
> Elsewhere a ballot row is as tall as a result bar for the same number of choices: the height is computed from the room the card has, down to a floor (`measuredBarLayout`, `computeMaxBarsAtFloor`), which also decides how many rows fit and so when a ballot opens maximized.  

  - **Recommendation A** _(recommended)_: **phone rows 48 px; wide ballot rows 4 px shorter than the result bars they are computed from, floor included.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: every ballot row is 4 px shorter, as asked; a few more rows fit before a ballot opens maximized.  
    - <u>Cons</u>: the ballot's capacity no longer equals the front's, so the fit tests change.  


  - **Recommendation B**: **phone rows only (52 → 48 px).**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: one constant; the wide layout keeps faces of equal bar height.  
    - <u>Cons</u>: the wide ballot keeps its row height.  


  - **Developer Resolution C**:  **This only applies to Phones; reduce the height of the Voting face bars by4 px.  ** 
  
    [X] ➡️ **Accepted**

On a phone the voting face bars are this size:  
![alt text](image-3.png)
While the  front face are this size (shorter):  
![alt text](image-4.png)

There isn't a case where the Voting face has bars that are not bigger than the bars on the front.  
They always appear the same size. 
Reduce that size by 4px.  


### 7.3 Unspecified Aspects

**UA1. A guest clicking a bar**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: **Recommendation**, a guest's bar click sends them to log in;  
the decision is noted beneath Requirement 2 in the requirements document.  

> Voting needs a signed-in account; today "Cast Your Vote" sends a guest to log in (`requireSignIn`), while a bar on a compact card opens the maximized results for a guest too.  
> With the button gone, R2 does not say what a guest's click does.  

  - **Recommendation**: **a guest's click on a bar does what "Cast Your Vote" did: it sends them to log in.**  

    [X] ➡️ **Accepted**

    - The maximize icon and the title still open the maximized results for a guest.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


**UA2. A bar click where no vote can be cast**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: **Recommendation**, where no vote can be cast a bar keeps today's behaviour;  
the decision is noted beneath Requirement 2 in the requirements document.  

> Today "Cast Your Vote" is hidden on a closed poll, one waiting to open or being edited, for a viewer who may not vote, and on the Search tab;  
> a bar there opens the maximized results on a phone and does nothing on a wide screen (`pollCard.js:1758`).  
> While a poll is being edited, a click on the button shows "This poll is momentarily unavailable…" instead.  
> R2 does not cover these cases, nor the "More choices" row.  

  - **Recommendation**: **where no vote can be cast, a bar keeps today's behaviour, and every message the button gave stays where it is.**  

    [X] ➡️ **Accepted**

    - The closed, editing, state and blocked messages already sit in the action row in place of the button, so they show as today.  
    - "More choices" still opens the maximized view on the voted choices.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


**UA3. What else did "Cast Your Vote" do, and what does it now?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: **Recommendation**, the bars take over the button's roles;  
the decision is noted beneath Requirement 1 in the requirements document.  

> Besides opening the ballot, `.vote-btn` is disabled for the refresh hold after a vote (`holdVoteButton`), sized by the front sizers that `CLAUDE.md` asks to keep ("Submit vote(s)", "Remove vote"), and clicked on the maximized front by a bar (`voteBtn.click()`).  
> Keyboard and screen-reader users reach the ballot through it; a result row is not a button today.  
> The requirements do not say what takes over these roles.  

  - **Recommendation**: **the bars take over the button's roles.**  

    [X] ➡️ **Accepted**

    - The opening logic becomes one function the bars call, with the same checks (sign-in, editing, blocked).  
    - During the refresh hold after a vote, a bar click does nothing.  
    - Where a vote can be cast, each result row is a button named "Vote: <choice>", reachable by Tab and opened by Enter or Space.  
    - The front sizers and their `CLAUDE.md` decision go;  
      Live Results takes the action row alone.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


**UA4. The instructions beside the notes, and their clamp**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: **Recommendation**, the instructions under the notes, in their own clamped box;  
the decision is noted beneath Requirement 5 in the requirements document.  

> R5 puts the instructions "above the choices, like the poll-notes", and the notes are there already.  
> It does not say which comes first when a poll has both, or how many lines the instructions show before "read more".  
> The notes' preview is cut to a set number of lines by the stylesheet, and also by the server (`notesPreviewHtml`, `hasMoreNotes`).  

  - **Recommendation**: **the instructions sit under the notes, in a box of their own with the same line clamp and their own read more / read less.**  

    [X] ➡️ **Accepted**

    - "Read more" shows only when the composed text overflows the clamp, measured as `decideNotesMore` measures the notes;  
      the instructions are composed in the browser, so there is no server preview.  
    - On the voting face, which has no notes, the instructions sit under the title.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


**UA5. The instructions as the poll changes, and the ballot's other hints**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: Recommendation A, recompose on every render; remove "You may select more than one choice."; keep the foot line;  
the decision is noted beneath Requirement 5 in the requirements document.  

> The instructions depend on things that change while a card is shown: the poll opens or closes, a choice is added (`<n>`), the viewer votes.  
> The voting face already says some of the same: "You may select more than one choice." (`.multi-help`) above the rows, and "Multiple-choice poll · You may change your vote" (`.poll-ballot-rules`) in its foot.  

  - **Recommendation A** _(recommended)_: **recompose the instructions on every render; remove "You may select more than one choice."; keep the foot line.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: the instructions never go stale; the help line repeats Rule 3–4's "Select one or more";  
      the foot line still says the vote can be changed, which the instructions do not.  
    - <u>Cons</u>: the top row's help line under it (VOTING-CENTER-UI R13) goes as well.  


  - **Recommendation B**: **recompose on every render, and keep both hints.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: nothing removed.  
    - <u>Cons</u>: a multiple-choice ballot says "select more than one" twice.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**


**UA6. How is `<date>` written?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: Recommendation A, date and time, short, in the viewer's locale and time zone;  
the decision is noted beneath Rule 1 in the requirements document.  

> Rule 1 writes "Voting opens on <date>" and "closes on <date>".  
> The card's closed message writes a date only, in the viewer's locale (`toLocaleDateString`);  
> a poll's start and end are moments, often the same day as now.  

  - **Recommendation A** _(recommended)_: **date and time, short, in the viewer's locale and time zone, e.g. "Dec 3, 2026, 5:00 PM".**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: a voter knows the hour a poll opens or closes.  
    - <u>Cons</u>: a longer line.  


  - **Recommendation B**: **the date only, as the closed message writes it.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: short, and matches the closed message.  
    - <u>Cons</u>: "closes on Dec 3" is unclear on Dec 3.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**


**UA7. Scrolling the clicked choice into view**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: **Recommendation**, scroll only when the row is out of sight;  
the decision is noted beneath Requirement 2 in the requirements document.  

> R2 scrolls the voting face "to make the clicked choice visible".  
> A compact ballot scrolls inside its card (`.bar-scroll-wrap`), while a maximized ballot is as long as the page, under the fixed header and Tab Bar;  
> today the ballot always opens at the card's top (`scrollToCardTop`).  

  - **Recommendation**: **only when the row is out of sight: the compact ballot scrolls its own area, the maximized page scrolls the window, so the row ends clear of the fixed header; otherwise the ballot opens at its top as today.**  

    [X] ➡️ **Accepted**

    - The selected row also takes the focus, so a keyboard user lands on it.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


**UA8. What the dialog's buttons do, and how it is dismissed**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: **Recommendation**, the two buttons finish the action; Escape stays;  
the decision is noted beneath Requirement 10 in the requirements document.  

> R10 gives the dialog two buttons and no way to stay on the ballot.  
> It does not say whether "Cast" submits and then completes the action that opened the dialog (flip back, minimize, leave), what happens when the vote is refused, or what Escape and a click outside do.  
> The admin dialog closes with "Keep editing" on Escape.  

  - **Recommendation**: **the two buttons finish the action; Escape stays.**  

    [X] ➡️ **Accepted**

    - "Discard" clears the choices and completes the action.  
    - "Cast" submits, and on success completes the action;  
      if the vote is refused, the dialog closes, the voting face stays, and the refusal shows as today.  
    - Escape closes the dialog and leaves the voter on the ballot, as "Keep editing" does; a click outside does nothing.  
    - The dialog is built once and shared with the admin page (`askToDiscard`, `adminCard.js:85`), with `discard-dialog-m3.css`.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


**UA9. Which ways off the voting face ask first?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: Recommendation A, the dialog for the four listed ways and Escape; the browser's prompt when leaving the page;  
the decision is noted beneath Requirement 10 in the requirements document.  

> R10 lists the flip-back icon, the page's back arrow, the browser's back button and the minimize icon.  
> The browser's back button can be caught only on the maximized view, which pushes a history step;  
> a compact card on the Home tab has none (tabs change by `replaceState`), so "back" leaves the page, and a page can only ask through the browser's own "Leave site?" prompt.  
> Other ways off are not listed: Escape (closes the maximized view), a Tab Bar tab, the header links, and a live update that turns the card over (the poll goes into editing or closes).  

  - **Recommendation A** _(recommended)_: **the dialog for the four listed and for Escape on the maximized view; the browser's own prompt when leaving the page; nothing for a forced flip.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: every way a voter can choose to leave is covered;  
      a forced flip already keeps the selection (`pendingSelection`) and restores it, so nothing is lost there.  
    - <u>Cons</u>: the browser's prompt has its own fixed wording; changing tabs drops a compact card's choices without asking.  


  - **Recommendation B**: **the four listed only, with browser back only where a history step exists.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: as written, no browser prompt.  
    - <u>Cons</u>: Escape and back on the Home tab drop choices without asking.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**


### 7.4 Needs Clarification

**NC1. Do R1 and R2 apply to every poll card, or only on the Home tab?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-11-29 1:48 AM  
**Notes**: Recommendation accepted in file 2026-11-29: Recommendation A, every poll card, compact and maximized, on every tab and on `/poll/<pid>`;  
the decision is noted beneath Requirement 1 in the requirements document.  

> R1 removes "Cast Your Vote" "from the Poll Card", and R2 describes "the Home Page Poll Card".  
> The same card is used on Your Polls, Shared With You, Your Votes, Trending, Following, Search and the `/poll/<pid>` page, and maximized on all of them.  
> If only the Home tab changes, the other tabs keep the button and today's bar behaviour.  

  - **Recommendation A** _(recommended)_: **every poll card, compact and maximized, on every tab and on `/poll/<pid>`.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: one way to vote everywhere; every card gets shorter; one code path.  
    - <u>Cons</u>: a larger change to test.  


  - **Recommendation B**: **the Home tab only; other tabs keep "Cast Your Vote".**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: as literally written; smaller change.  
    - <u>Cons</u>: the same card behaves two ways depending on the tab, and the instructions' "click a bar" flow is not everywhere.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**


## 8. Breaking Changes

- **"Cast Your Vote" goes** (R1): `README.md` (Voting Center, "A bar opens the poll, then votes"), the `CLAUDE.md` decision on the front button's sizers, and the client suites that click `.vote-btn` (`client-home`, `client-maximized`, `client-phone-card`, `client-phone-view`, `client-remove-vote`, `client-tabs-026`, `client-wide-card`, `poll-card-assets`, `phone-sheets`) change.  
- **A bar opens the voting face, not the maximized results** (R2): a behaviour users know, documented in `README.md`.  
- **The add-choice refusal's wording changes** (R6): an API response text, pinned by `tests/add-choice.test.ts` and `postman/openapi.json`;  
  a client matching on the text breaks (the card shows it as received).  
- **White text on selected rows** (R4): changes a rule in `COLOR-CONTRAST.md` and its test, whichever way IN2 is resolved.  
- **Cast starts disabled** (R9): a voter used to pressing Cast at once to re-submit an unchanged vote can no longer.  
- **The placeholder wording changes** (R7): `tests/client-add-choice.test.ts` pins it.  

## 9. Technical Debt

- **`.vote-btn` is the hub of the voting flow**: guest sign-in, the editing and blocked checks, the refresh hold and the maximized bar click all go through it (`pollCard.js:1832`, 1758, 1913).  
  Removing it is a chance to make "open the ballot" one function.  
- **The discard dialog lives inside `adminCard.js`** (`askToDiscard`) with no way to reuse it; R10 needs it on the Home page.  
- **Two clamped-text boxes, two "read more" behaviours**: the notes open the maximized view, the instructions expand in place (IN4).  
  A shared clamp helper would keep their measuring in step.  
- **Three overlapping ballot hints**: the instructions, `.multi-help` (twice) and `.poll-ballot-rules` (UA5).  
- **The requirements' numbering** skips 3 and repeats 8; this report's R-numbers are the only stable references.  

## 10. Requirements Report Complete Report  
  
- **Requirements Report Document:** requirements/20261129-003702-voting-face-instructions/requirements-report.md  
- **Requirements Document:** requirements/new-20261128-212050/requirements.md → requirements/20261129-003702-voting-face-instructions/requirements.md  
- **Software Architecture Diagrams:** 4  
- **Inconsistencies:** 6  
- **Ambiguities:** 8  
- **Unspecified Aspects:** 9  
- **Needs Clarifications:** 1  
- **Research Results:** 0  
- **Breaking Changes:** 6  
- **Technical Debt items:** 5  
  
The requirements are ready for /speckit-specify.  
To generate specs from the requirements document, use the `/speckit-specify` skill followed by the path (relative to the project root) to the requirements file.  
At the prompt, Type:  
🟩 👉 /speckit-specify requirements/20261129-003702-voting-face-instructions/requirements.md  
