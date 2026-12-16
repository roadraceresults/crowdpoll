# High Level Requirements

Requirements: `requirements/20261210-220626-streamline-poll-creation/requirements.md`  
External Files: `image-1.png`, `image-2.png`, `image-3.png`, `image-4.png`, `image-5.png`, `image-6.png`, `image-7.png`, `image-8.png`, `image-9.png`, `image-11.png` (linked); `image.png`, `image-10.png` (in the folder, not linked, see UA7)  
Generated: 2026-12-10 10:08 PM  

The requirements for this feature are based on watching testers who were using CrowdPoll for the first time.  
In particular, watching them create and manage polls.

The main take-aways from these observations are:

MAIN REQUIREMENT ONE  
STARTING the process of "Creating a Poll" needs to be the 2nd priority of the platform,  
next to the process of Voting.

Every user, no matter how unfamiliar they are with using app or website, should be able to easily locate and start the process of creating a poll. Even encouraged to Create a Poll. 

A subsequent feature created the CreatePoll brandmark that appears similar to the CrowdPoll logo. 

For validation is was developed for the phone devices.  
It was positioned on the Tab Bar. This location was chosen because the previous location of the CreatePoll link was in the header, however, when in the header it looks just like the CrowdPoll logo and is easily overlooked. 
It was also added to the kebab menu that is on the Tab Bar.  
Currently, at the risk of overkill, it is also on the main Hamburger menu.   
It will remain there for now. 

This screenshot shows the CreatePoll brandmark in its accessible location on the Tab Bar and menu:
![CreatePoll accessibility](image-1.png)

This will suffice, for now, to satisfy the priority of starting the "Create a Poll" process... on a phone device.  

So the requirement is to do the same for non-phone devices and all viewport sizes.  
"The same" means the placement of the CreatePoll brandmark.  
And finally, the Create Poll button on the Admin/Manage Poll page, will be replaced with the CreatePoll brandmark. 

MAIN REQUIREMENT TWO   
The actual process of Creating a Poll, is not, in its current incarnation intuitive enough.  
It doesn't speed the user through the process efficiently and can be confusing for first-time users.  

Currently, after clicking Create A Poll, this is the first page that the user encounters:  
![First page when Creating a Poll](image-2.png)  

The idea is that the Admin/Manage Poll page in Edit-mode should guide the creator through the 6 steps of configuration.  

The 6 steps are: 
Step 1- Who
Step 2- Title
Step 3- Choices
Step 4- View
Step 5- How
Step 6- When

A Poll that has been completely "Set Up" will culminate with the user clicking/tapping "Go Live".  

It was an important part of the Admin/Manage Poll to provide "Summary Text" that describes the Poll Configuration in natural language sentences.  

The research showed that a "Summary Paragraph" was one of the best ways to communicate a configuration to a user.  
It turns out that users don't tend to read through it. A list of settings is more effective since it reads more like a checklist and is easier to scan quickly.   
Therefore, the Admin/Manage Poll page should present the Poll Configuration as a list of settings rather than a summary paragraph.

The purpose of the list of configuration settings during the setup, is to capture the state while working through the steps.  

## As a research item ##
Make proposals of the best way to provide the list of configuration settings to the user during the setup process.  
It will replace the summary paragraph that was previously used to describe the Poll Configuration.  

----------------------

Navigating through the 6 Steps is done using a Wizard-like interface.  
Some setting have defaults, so the user isn't forced to go through all the steps.  

Requirement: the Wizard should indicate which steps have been completed, which steps have defaults, and which steps still require user input.  

## Research item ##
Should the user be required to at least visit all the step pages?  
Maybe there shouldn't actually be defaults, so a Poll; can be completely configured unless a setting has been explicitly set by the user.  

------------------------------------

Here is a screenshot of the 6 Step pages with their defaults:  

Step 1:  
![alt text](image-3.png)  

Step 2:  
![alt text](image-4.png)  

Step 3:  
![alt text](image-5.png)  

Step 4:  
![alt text](image-6.png)  

Step 5:  
![alt text](image-7.png)  

Step 6:  
![alt text](image-8.png)  


Part of the testing revealed that users didn't immediately grasp the Wizard interface and how to navigate through the 6 steps.  
Perhaps something as simple as  the "Next" and "Prev" buttons being at the top.  
But the "Save" button at the bottom, so the testers clicked "Save" before moving on to the next step.  

Then, after clicking "Save",  
the user is presented with a "Next Step" to "Go Live",  
as shown in this screenshot:  
![alt text](image-9.png)  

In the case above, the Next Step is Step 1: Title and Notes,  
which is a clickable link to go directly to that step.  

So, the creator eventually naviates through all the steps,  
but only by tediously clicking "Save" after some of the steps,  
and then returning by following the "Next Step to Go Live" help link.  

What's more, since some of the Steps have defaults,  
coupled with the fact that the creator isn't required to actually visit all the steps,  
and that they don't thoughly read the "Summary Paragraph",  
the poll may "Go Live" with settings they didn't intend or understand.  

## Research Item ##
Can the actual settings on each of the 6 steps be made even more easily understood?  
Can the creator be assisted even more in choosing settings?

-------------------------

Currently, each step is kept minimal.  
Almost every setting has a (?) icon that launches a help dialog specifically describing that setting. 

MAIN REQUIREMENT THREE
Sending Invitations for an "Invitation only Poll"  

For Polls that are configured as "Invitation only" on Step 1 - Who,  
currently, the creator can enter email addresses of the intended participants,  
before "Go Live".  
The Invited addresses show as "Not sent yet"  since the Poll has not Gone Live.  

![Not Sent Emails](image-11.png)  

## Research Item ##
What are some of the best ways to handle Inviting users,  
in a way that is intuitive for the poll creator?  
How can the poll creator be kept abreast of the status of the invitations?    

## Additional Requirements and Research Requests

**Instructions To The Developer**  
Enter any additional requirements or research requests under the ## Additional Requirements and Research Requests heading above.  
When you Type or Say: "Next" in the CC CLI terminal, the additional requirements and research requests will be applied to the report.  

You may leave these instructions here. They will be ignored when "Next" is executed.  

✅ Applied 2026-12-11 11:12 AM: 1 requirement added to requirements.md (finding UA8); no research request.  

## 1. Overview and Scope

Testers who created polls for the first time showed three things.  

- **Starting a poll is hard to find** away from a phone: the CreatePoll brandmark sits in the header, where it reads as a second logo.  
- **The set-up wizard does not carry the creator forward**: they pressed Save instead of Next, were sent back to the read view, and returned step by step through the "Next step to Go Live" link.  
  Steps with defaults show a tick before they have been seen, the summary paragraph goes unread, so a poll can go live with settings nobody chose.  
- **Inviting people to an invitation-only poll** happens outside the wizard, and "Not sent yet" does not say when the emails will go.  

The requirements fix two things outright: the brandmark's placement at every viewport size, and a list of settings in place of the summary paragraph.  
For the rest they ask for research (four items, six results in section 9), and **accepting a research recommendation writes it into `requirements.md` as a requirement**.  
Sections 2 to 8 show today's flow beside the flow the recommended options give.  

**What the code does today**  

- The brandmark is built in `src/public/app.js` (`CREATE_POLL_GLYPH`, `CREATE_POLL_WORDMARK`, `CREATE_POLL_NAV`).  
  It is shown to everyone; `canCreatePolls(me)` decides whether it works (an administrator, or a member with the `Create Poll` and `View Polls` permissions).  
- Up to 480 px on the home page the header link is hidden and the Tab Bar item shown (`phone-m3.css`); wider, and on every other page, the header link is shown and the Tab Bar item hidden (`header-tab-bar-m3.css`).  
  The Tab Bar's kebab menu (`tabBarScroll.js`) and the hamburger menu carry it too.  
- Every brandmark is a link to `/manage` (`/admin` for an administrator); it creates nothing.  
  There the yellow **Create new poll** button (`#createPollBtn`) posts `POST /api/admin/polls`, which inserts a draft poll (`INITIALIZED`, default settings, choices "Choice 1" and "Choice 2") and opens its card in the wizard.  
- The wizard is in two twin files, `manageCard.js` and `adminCard.js`: six steps (`WIZARD_STEPS`), a row of circles, Prev and Next at the top, Cancel, Save and Go Live at the bottom.  
  - `stepComplete` ticks Who, View and How unconditionally, and When unless the schedule is invalid; only Title and Choices wait for input.  
  - Next and Prev save nothing; Save posts `/save`, answers "Saved: you can finish later." and closes the wizard.  
  - Go Live is enabled on every step once the title is set, there are at least `ENV_MIN_CHOICES` choices with no duplicate, and the schedule is valid.  
- The summary paragraph is `buildSummary`, client-side, used in the wizard and on the read view of every poll; a phrase becomes a link to its step once that step was answered.  
- The read view of an unfinished poll shows 'Next step to "Go Live"' with the first failing step (`nextPublishStep`).  
- Invitees are managed on the read view only (`inviteesPanel`), through `GET` and `POST /api/admin/polls/:pid/invitees`.  
  Their status is derived (`statusOf`): Not sent yet, Not delivered, Invited, Accepted, Voted.  
  Emails are sent only while the poll is `OPEN`, by `invitationSweep` every 30 s; only a send refused at once is recorded as a failure.  

**In scope** (as recommended; the findings decide)  

- The brandmark's placement on every page and width, and what a tap on it does.  
- The wizard of `/manage` and `/admin`: its navigation, step status, the settings list, wording, and invitee entry.  
- The Invitees panel's status display.  
- Client code, style sheets, their tests and `README.md`.  

**Out of scope** (as recommended)  

- The poll states, the publish and screening path, the vote path and the database schema.  
- Who may create polls (NC1 recommends no change).  
- Email delivery tracking through Amazon SES (RS6 recommends against it for this feature).  
- The poll card voters see, and the invitation email's content.  

## 2. Starting a Poll — Where Create Poll Lives

Today the entry point depends on the page and the width, and every entry takes two presses.  

```mermaid
flowchart TB
    U(["Member wants to create a poll"]) --> P{"Which page and width?"}
    P -- "home, up to 480 px" --> TB["Tab Bar: CreatePoll brandmark<br/>also in the Tab Bar kebab menu"]
    P -- "home, wider than 480 px" --> HD["Header link: glyph + CreatePoll wordmark<br/>reads like the CrowdPoll logo, overlooked"]
    P -- "any other page" --> HD
    P -- "any page" --> HM["Hamburger menu: CreatePoll"]
    TB --> M["Manage page: the list of your polls"]
    HD --> M
    HM --> M
    M --> B["Press the yellow Create new poll button"]
    B --> W(["Draft poll inserted, wizard opens at Step 1"])
```

As recommended (AM1 A, UA1 A, UA2 A, UA3), one mark, in one place per kind of page, opens the wizard directly.  

```mermaid
flowchart TB
    U(["Member wants to create a poll"]) --> P{"Does the page have a Tab Bar?"}
    P -- "yes: the home page, every width" --> TB["Tab Bar: CreatePoll brandmark<br/>and its kebab menu where that is shown"]
    P -- "no: every other page" --> HM["Hamburger menu: CreatePoll<br/>no header link"]
    P -- "the manage page" --> MB["CreatePoll brandmark<br/>in place of the yellow button"]
    TB --> W(["Wizard opens on a new poll, Step 1"])
    HM --> W
    MB --> W
```

## 3. Set-up Today — The Save Detour

```mermaid
flowchart TB
    S(["Wizard opens at Step 1, Who"]) --> L["Circles: 1, 2, 3 numbered<br/>View, How, When already ticked"]
    L --> Q{"Which button?"}
    Q -- "Next, at the top" --> N["Next step shown, nothing saved"]
    Q -- "Save, at the bottom: what testers pressed" --> SV["Draft saved, wizard closes<br/>read view: Poll setup incomplete"]
    SV --> NS["Line: Next step to Go Live<br/>Step 2, Title and Notes"]
    NS -- "tap the link" --> R["Wizard reopens at that step"]
    R --> Q
    N --> G{"Title set, 2 or more choices,<br/>schedule valid?"}
    G -- no --> Q
    G -- yes --> GL["Go Live enabled, on every step"]
    GL --> D(["Poll goes live<br/>View, How and When may never have been seen"])
```

## 4. Set-up as Recommended — One Button Forward

With RS1 A, RS2 A and RS3 A the checklist is the stepper and the summary at once, and the primary button always moves forward.  

```mermaid
flowchart TB
    S(["Wizard opens on a new poll"]) --> C["Checklist of six rows<br/>each: status, step name, current value"]
    C --> O["The first row that is not Done is open"]
    O --> E["Creator answers,<br/>or keeps the option marked as usual"]
    E --> NX["One primary button at the bottom<br/>Next, naming the next step<br/>the draft is saved on each Next"]
    NX --> Q{"A row still not Done?"}
    Q -- yes --> O
    Q -- "no: all six Done" --> GL["The primary button becomes Go Live"]
    GL --> D(["Poll goes live<br/>with settings the creator has seen"])
    E -. "Finish later, a quiet link" .-> FL["Read view: Continue set-up"]
    FL -.-> O
    C -. "tap a Done row to change it" .-> O
```

## 5. Step Status

The requirement: the wizard shows which steps are completed, which have defaults, and which still need input.  
Today a step is either ticked or numbered, and a default counts as ticked.  
As recommended (RS2 A) a row has one of four statuses, besides being the open one.  

```mermaid
stateDiagram-v2
    [*] --> NeedsInput: Title, Choices
    [*] --> Default: Who, View, How, When
    NeedsInput --> Open: row opened
    Default --> Open: row opened
    Open --> Done: Next, values valid
    Open --> Problem: Next, values invalid
    Problem --> Open: row opened
    Done --> Open: row tapped to change it
    Done --> Problem: a later change makes it invalid
```

| Status | Meaning | Shown as (as recommended) |
|---|---|---|
| Needs input | nothing usable yet: no title, fewer than the minimum choices | the row's number, the words "Needs input" |
| Default | pre-set to the usual choice, not yet seen by the creator | the row's number, the value, the word "Default" |
| Done | seen, and valid | a tick, the value |
| Problem | seen, and not valid (a repeated choice, a Start after the End) | an error mark, what to fix |

## 6. Poll and Invitation States

The poll's states do not change; they decide when invitations are emailed.  

```mermaid
stateDiagram-v2
    [*] --> INITIALIZED: Create, a draft row is inserted
    INITIALIZED --> EDITING: wizard open, edit session
    EDITING --> INITIALIZED: Save, Finish later or Cancel
    EDITING --> AWAITING_APPROVAL: Go Live
    AWAITING_APPROVAL --> REJECTED: the screening sweep refuses it
    AWAITING_APPROVAL --> WAITING_TO_OPEN: a start date in the future
    AWAITING_APPROVAL --> OPEN: no start date, or it has passed
    WAITING_TO_OPEN --> OPEN: the start time, or Start voting
    OPEN --> CLOSED: the end time, or End voting
    CLOSED --> ARCHIVED: Hide poll
    note right of OPEN
        Invitations are emailed only while OPEN,
        by a sweep every 30 s
    end note
```

An invitation's status is derived from its row in `poll_invitations`; RS6 A changes only the words shown.  

```mermaid
stateDiagram-v2
    [*] --> Waiting: address added, shown today as Not sent yet
    Waiting --> Sent: poll is OPEN and the sweep sends, today Invited
    Waiting --> CouldNotSend: the send is refused, today Not delivered
    CouldNotSend --> Sent: address corrected, or Resend
    Sent --> Opened: the invitee follows the link, today Accepted
    Opened --> Voted: the invitee votes
    Sent --> Voted: the invitee votes
```

## 7. Components

```mermaid
flowchart LR
    subgraph Every["Every page"]
        App["app.js<br/>brandmark glyph and wordmark,<br/>header link, hamburger item<br/>CHANGED: header link removed"]
        TabBar["tabBarScroll.js, header-tab-bar-m3.css,<br/>phone-m3.css<br/>CHANGED: Tab Bar brandmark at every width"]
    end
    subgraph Manage["Manage pages: /manage and /admin, twin files"]
        List["manageList.js, adminList.js<br/>CHANGED: brandmark replaces Create new poll,<br/>opens the wizard on arrival"]
        Card["manageCard.js, adminCard.js<br/>CHANGED: checklist replaces buildSummary and the circles,<br/>footer navigation, step status,<br/>invitees in Step 1, status counts"]
    end
    API1["POST /api/admin/polls<br/>unchanged"]
    API2["POST save, publish, edit-session<br/>unchanged"]
    API3["GET, POST invitees<br/>unchanged, unless RS6 B"]
    Sweep["invitationSweep, sender.ts<br/>unchanged, unless RS6 B"]
    App -- "link" --> List
    TabBar -- "link" --> List
    List -- "create the draft" --> API1
    Card -- "save on Next, Go Live" --> API2
    Card -- "add, remove, resend" --> API3
    API3 -- "rows to send" --> Sweep
```

## 8. Sequence — From the Brandmark to Invitations Sent

```mermaid
sequenceDiagram
    actor C as Creator
    participant L as manageList.js
    participant W as manageCard.js wizard
    participant A as pollsApi.ts
    participant S as invitationSweep
    C->>L: tap the CreatePoll brandmark
    L->>A: POST /api/admin/polls
    A-->>L: 201 pid, INITIALIZED, default settings
    L->>W: openWizard()
    W->>A: POST edit-session, EDITING
    C->>W: Step 1: Only people you invite, type the addresses
    W->>A: POST invitees, add
    A-->>W: rows, status Waiting
    loop each row not Done
        C->>W: answer or keep the default, tap Next
        W->>A: save the draft
        W-->>C: row marked Done, shows its value
    end
    C->>W: tap Go Live and invite 12
    W->>A: POST publish
    A-->>W: AWAITING APPROVAL, then OPEN
    S->>A: every 30 s: invitations of OPEN polls
    S-->>C: rows become Sent, later Opened and Voted
```

## 9. Research Results

The requirements ask for four pieces of research.  
Two of them hold two separate decisions, so there are six results.  
Each result is a finding: its recommendation becomes a requirement when accepted.  
Facts the research could not confirm are named as such.  

### 9.1 The best way to provide the list of configuration settings during set-up

**RS1. How should the list of configuration settings be shown during set-up?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 10:49 AM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation A, one checklist replaces both the paragraph and the row of circles: six rows, each showing the step's status, name and current value, and the open step expands in place;  
the requirements now state it under "Decisions From The Requirements Report".  

> The requirements ask for proposals for a list of settings that replaces the summary paragraph and captures the state while the creator works through the steps.  
> Sources: [NN/g — How Users Read on the Web](https://www.nngroup.com/articles/how-users-read-on-the-web/), [NN/g — F-Shaped Pattern of Reading](https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/), [GOV.UK — Summary list](https://design-system.service.gov.uk/components/summary-list/), [GOV.UK — Check answers](https://design-system.service.gov.uk/patterns/check-answers/), [PatternFly — Wizard design guidelines](https://www.patternfly.org/components/wizard/design-guidelines), [Baymard — Checkout UX](https://baymard.com/blog/checkout-flow-ux-optimization), [Carbon — Progress indicator](https://carbondesignsystem.com/components/progress-indicator/usage/), [Material 1 — Steppers](https://m1.material.io/components/steppers.html).  
> Readers scan: in NN/g's study 79% scanned and 16% read word by word, and the same text as a bulleted list scored 47% better, which matches what the testers did with the paragraph.  
> GOV.UK's summary list is rows of a setting and its value, each with a Change action.  
> Baymard advises that completed steps collapse into readable summaries with an Edit link.  
> Carbon and Material 1 recommend a vertical list of steps on narrow screens.  
> Not confirmed: that Material specifies showing the chosen value under a collapsed step's label; the idea rests on Baymard's collapsed-step summaries instead.  
> Today `buildSummary` (`manageCard.js`, `adminCard.js`) writes the sentences, and a phrase becomes a link to its step once that step was answered.  

  - **Recommendation A** _(recommended)_: **one checklist replaces both the paragraph and the row of circles: six rows, each showing the step's status, name and current value, and the open step expands in place.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: one element does the work of two, so the open step starts higher on a phone than it does today.  
    - <u>Pros</u>: each row is the setting, its value and the way to change it, which is the Summary list pattern, and its status sits beside the value (RS2).  
    - <u>Pros</u>: a vertical list is what Carbon and Material 1 recommend for narrow screens.  
    - <u>Cons</u>: it is the largest change to the card: the circles, the paragraph and the step layout are rebuilt, in both twin files, with their tests.  
    - <u>Cons</u>: with a late step open, the rows above push it down the card, so the card must scroll the open step into view.  


  - **Recommendation B**: **a settings list, rows of name and value with Change, takes the paragraph's place above the circles; the wizard is otherwise as it is.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the smallest change: the parts of `buildSummary` map onto rows one to one.  
    - <u>Cons</u>: six or more rows above the circles push the step further down than the paragraph does.  
    - <u>Cons</u>: status is shown twice, in the circles and in the list.  


  - **Recommendation C**: **no running list; a seventh step, "Check and Go Live", lists every setting with Change links.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: it is GOV.UK's Check answers pattern, and PatternFly says to always end with a review step.  
    - <u>Cons</u>: it does not capture the state while working through the steps, which the requirements ask for.  
    - <u>Cons</u>: it adds a step, and relies on a list read at the end.  


  - **Developer Resolution D**:  

    [ ] ➡️ **Not Accepted**

### 9.2 Should every step be visited, and should there be defaults?

**RS2. Must the creator visit every step, and should settings have defaults?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 11:12 AM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation A, keep the defaults; a new poll's first set-up visits every step once, in order, and Go Live appears when all six are Done; the statuses are Needs input, Default, Done and Problem;  
the requirements now state it under "Decisions From The Requirements Report".  

> The requirements ask whether every step page must at least be visited, and whether there should be defaults at all.  
> The request's second sentence is read as: maybe a poll cannot be completely configured unless each setting has been explicitly set.  
> Sources: [NN/g — The Power of Defaults](https://www.nngroup.com/articles/the-power-of-defaults/), [NN/g — Wizards](https://www.nngroup.com/articles/wizards/), [PatternFly — Wizard design guidelines](https://www.patternfly.org/components/wizard/design-guidelines), [Material 1 — Steppers](https://m1.material.io/components/steppers.html), [MUI — Stepper](https://mui.com/material-ui/react-stepper/), [GOV.UK — Complete multiple tasks](https://design-system.service.gov.uk/patterns/complete-multiple-tasks/), [GOV.UK — Task list](https://design-system.service.gov.uk/components/task-list/), [USWDS — Step indicator](https://designsystem.digital.gov/components/step-indicator/).  
> NN/g: defaults act as "just-in-time instructions", signal the expected answer and reduce errors, so the most common value should be pre-selected.  
> NN/g and Material 1 describe a wizard as a sequence: a linear stepper completes one step before the next, and PatternFly disables later steps so the flow stays sequential.  
> MUI: a step that was passed without being done must not show as done.  
> GOV.UK advises starting with two statuses and adding more only when research shows a need; the testers' sessions are that research here.  
> Today `stepComplete` returns true for Who, View and How at once, so they show a tick before they have been seen, and Go Live is offered on every step once the title, choices and schedule are valid.  
> The conclusion drawn across the sources is this report's inference: keep the defaults, tell "default, not yet seen" from "done", and make sure every step is seen once.  

  - **Recommendation A** _(recommended)_: **keep the defaults; a new poll's first set-up visits every step once, in order, and Go Live appears when all six are Done; the statuses are Needs input, Default, Done and Problem.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: a poll cannot go live with a setting its creator has not seen, which is the failure the testers showed.  
    - <u>Pros</u>: a step with a default costs one tap of Next, and the default is marked as the usual choice (RS4).  
    - <u>Pros</u>: it satisfies the requirement that the wizard shows completed steps, steps with defaults and steps needing input (section 5).  
    - <u>Cons</u>: a returning creator taps Next through four steps they would have skipped.  
    - <u>Cons</u>: four statuses is more than GOV.UK's starting point of two.  


  - **Recommendation B**: **keep the defaults and the free order; unvisited steps show Default; Go Live first shows a "Check your settings" list that flags every default not yet seen.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the fastest for a creator who knows the settings, and it is the review pattern of GOV.UK and PatternFly.  
    - <u>Cons</u>: it relies on the creator reading a list at the end, which the testers did not do with the paragraph.  


  - **Recommendation C**: **no defaults: every setting starts unset and must be chosen before Go Live.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: every setting is a deliberate choice.  
    - <u>Cons</u>: it goes against NN/g's findings on defaults: a first-time creator faces about ten forced decisions with no hint of the usual answer.  
    - <u>Cons</u>: the stored poll and `createDefaultPoll` would need an "unset" value for every setting, which is a schema change.  


  - **Developer Resolution D**:  

    [ ] ➡️ **Not Accepted**

### 9.3 Can the settings be made easier to understand, and the creator assisted more?

**RS3. Where do the wizard's buttons belong, and what should Save do?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 10:49 AM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation A, Prev and Next move to the bottom; Next is the only primary button and names its destination ("Next: Title"); each Next saves the draft; Save becomes a quiet "Finish later"; Go Live takes Next's place when every step is Done;  
the requirements now state it under "Decisions From The Requirements Report".  

> The requirements ask whether the creator can be assisted more.  
> The testers pressed Save, at the bottom, instead of Next, at the top, and reached the later steps only through the "Next step to Go Live" link.  
> Sources: [PatternFly — Wizard design guidelines](https://www.patternfly.org/components/wizard/design-guidelines), [NN/g — Wizards](https://www.nngroup.com/articles/wizards/), [LukeW — Primary & Secondary Actions in Web Forms](https://www.lukew.com/ff/entry.asp?571), [NN/g — OK-Cancel or Cancel-OK?](https://www.nngroup.com/articles/ok-cancel-or-cancel-ok/), [GOV.UK — Question pages](https://design-system.service.gov.uk/patterns/question-pages/), [W3C WAI — Multi-page Forms](https://www.w3.org/WAI/tutorials/forms/multi-page/).  
> PatternFly puts Back, Next and Cancel in the wizard's footer, with one primary action, renamed to a specific verb on the last step.  
> NN/g: "Next" and "Previous" have weak information scent, so name the destination; and let users leave midway with their state saved.  
> LukeW's eye-tracking study (23 participants): button placement alone caused mistaken clicks, and secondary actions should be less prominent than the primary one.  
> GOV.UK: one Continue button, below the question.  
> Today Save and Go Live are both yellow pills at the bottom, Next is a green pill at the top, Next saves nothing, and Save closes the wizard (`saveWizard`).  

  - **Recommendation A** _(recommended)_: **Prev and Next move to the bottom; Next is the only primary button and names its destination ("Next: Title"); each Next saves the draft; Save becomes a quiet "Finish later"; Go Live takes Next's place when every step is Done.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: the place the testers reached for now holds the button that moves them forward, and nothing is lost if they leave.  
    - <u>Pros</u>: one primary action per step, as PatternFly, GOV.UK and LukeW's study advise.  
    - <u>Cons</u>: saving on each Next needs a save that keeps the wizard open; today Save ends the edit session, so the plan must settle how.  
    - <u>Cons</u>: a poll that is already live must not have half an edit published on Next (AM3).  


  - **Recommendation B**: **only move Prev and Next to the bottom, beside Cancel, Save and Go Live; Save behaves as now.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: a small change.  
    - <u>Cons</u>: five buttons in the footer of a 440 px card, three of them of the same weight, and Save still closes the wizard.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

**RS4. Can the settings on each step be made easier to understand?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 10:49 AM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation A, a plain-language pass: every step titled as the question it answers; the usual option labelled "Most polls use this"; optional fields marked Optional; rarely changed settings behind "More options"; the (?) dialogs stay;  
the requirements now state it under "Decisions From The Requirements Report".  

> The requirements ask whether the settings on the six steps can be made more easily understood.  
> Sources: [NN/g — Tooltip Guidelines](https://www.nngroup.com/articles/tooltip-guidelines/), [NN/g — 4 Principles to Reduce Cognitive Load in Forms](https://www.nngroup.com/articles/4-principles-reduce-cognitive-load/), [NN/g — Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/), [GOV.UK — Question pages](https://design-system.service.gov.uk/patterns/question-pages/), [NN/g — The Power of Defaults](https://www.nngroup.com/articles/the-power-of-defaults/), [Smashing Magazine — One Thing Per Page](https://www.smashingmagazine.com/2017/05/better-form-design-one-thing-per-page/).  
> NN/g: "Users shouldn't need to find a tooltip in order to complete their task"; keep help text visible and plain, mark optional fields, and show only what is relevant at each step.  
> Progressive disclosure: what is needed often comes first, rare options go behind a clearly labelled trigger.  
> Each option already carries a one-line description, and most a (?) dialog, which agrees with the sources.  
> What the screenshots show against them: the step name "View" does not say what is decided; Step 1 opens further settings inside the chosen option; Step 3 puts two rarely changed settings under the choices box; and no option says which one is usual.  
> Not confirmed: presets or templates (a "Quick poll") and a live preview of the poll card; no authoritative source was found for either, so the preview is offered only as option B.  

  - **Recommendation A** _(recommended)_: **a plain-language pass: every step titled as the question it answers; the usual option labelled "Most polls use this"; optional fields marked Optional; rarely changed settings behind "More options"; the (?) dialogs stay.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: it follows the sources and needs no new mechanism; the label on the default is NN/g's just-in-time instruction.  
    - <u>Cons</u>: changed wording reaches the tests that pin text (`client-admin-info`, `client-admin-wizard`) and `README.md`.  
    - <u>Cons</u>: "More options" hides settings, so a hidden setting must still show its value in the settings list (RS1).  


  - **Recommendation B**: **A, plus a live preview of the poll card as voters will see it, updated as the settings change.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: it shows the consequence of a setting (the order of choices, the line graph) instead of describing it.  
    - <u>Cons</u>: no source supports it; a 440 px card has no room beside the wizard, so the preview would be another view; and `pollCard.js` would be mounted inside the manage card.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

### 9.4 Inviting people, and keeping the creator informed of the invitations' status

**RS5. How should invitees be entered for an invitation-only poll before Go Live?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 10:49 AM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation A, addresses are entered in Step 1, under "Only people you invite"; the step says when the emails go out; Go Live names the number ("Go Live and invite 12"); Go Live with nobody invited asks first;  
the requirements now state it under "Decisions From The Requirements Report".  

> The requirements ask for the best ways to handle inviting, intuitive for the creator.  
> Sources: [Google Calendar — Invite people to your event](https://support.google.com/calendar/answer/37161?hl=en), [Partiful — How do I confirm my invites were delivered](https://help.partiful.com/hc/en-us/articles/39229368742555-How-do-I-confirm-my-invites-were-delivered), [Slack — Manage pending invitations](https://slack.com/intl/en-gb/help/articles/360060363633-Manage-pending-workspace-invitations), [Doodle — Automatic reminders](https://help.doodle.com/en/articles/9457379-how-do-automatic-reminders-for-group-poll-work).  
> Google Calendar is "draft, then send on publish": guests are added while editing and the invitations go out on Save, which is the model CrowdPoll already follows.  
> Today the Invitees panel is on the read view only (`inviteesPanel`): the creator must Save or Go Live, leave the wizard and find it.  
> Step 1 says an email will go to "the email addresses you enter" but offers no place to enter them.  
> Invitations are emailed only while the poll is `OPEN` (`sendPendingInvitations`): after Go Live and screening, and for a scheduled poll at its start time, not at Go Live.  
> Limits today: 100 voters per private poll and 200 invitation emails per creator per day by default; one resend, after 24 hours.  

  - **Recommendation A** _(recommended)_: **addresses are entered in Step 1, under "Only people you invite"; the step says when the emails go out; Go Live names the number ("Go Live and invite 12"); Go Live with nobody invited asks first.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: "who?" is answered where the question is raised, as in the calendar model.  
    - <u>Pros</u>: the button says that pressing it sends email, and to how many people.  
    - <u>Cons</u>: Step 1 becomes the longest step when this option is chosen: the message, the voters setting and the addresses.  
    - <u>Cons</u>: the invitee routes must accept additions while the edit session is open, to be confirmed in the plan.  


  - **Recommendation B**: **a seventh step, "Invite", shown only for an invitation-only poll, after When.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: Step 1 stays short, and the invite list is the last thing seen before Go Live.  
    - <u>Cons</u>: the number of steps changes with a choice made in Step 1, and so do the checklist and every text that says "6 steps".  


  - **Recommendation C**: **keep the Invitees panel on the read view; after Go Live, open it with the prompt "Now invite people".**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: no change to the wizard.  
    - <u>Cons</u>: inviting stays a separate task after the wizard, so a poll can go live with nobody invited.  


  - **Developer Resolution D**:  

    [ ] ➡️ **Not Accepted**

**RS6. How is the creator kept informed of the invitations' status?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 10:49 AM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation C, B, plus open tracking, shown as "Seen";  
the requirements now state it under "Decisions From The Requirements Report".  

> The requirements ask how the creator can be kept abreast of the status of the invitations.  
> Sources: [SurveyMonkey — Tracking Email Invitations](https://help.surveymonkey.com/en/surveymonkey/send/tracking-email-invitations/), [Partiful — How do I confirm my invites were delivered](https://help.partiful.com/hc/en-us/articles/39229368742555-How-do-I-confirm-my-invites-were-delivered), [Evite — Undelivered Status](https://support.evite.com/support/solutions/articles/72000576211-undelivered-status), [Evite — Guest Viewed Status](https://support.evite.com/support/solutions/articles/72000576182-guest-viewed-status), [AWS — SES event publishing](https://docs.aws.amazon.com/ses/latest/dg/monitor-using-event-publishing.html), [AWS — SES sending metrics FAQs](https://docs.aws.amazon.com/ses/latest/dg/faqs-metrics.html).  
> SurveyMonkey shows counts by status above a per-recipient list with filters.  
> Partiful uses three statuses and explains the reason for an error in the list.  
> Evite sorts undelivered guests to the top and offers the fix: edit the address and resend, or share the link.  
> Amazon SES can report Delivery, Bounce and Complaint through a configuration set's event destination; "Delivery" means accepted by the recipient's mail server, not the inbox.  
> SES open tracking is a 1x1 pixel whose counts "can be skewed" by privacy-protecting mail providers.  
> Today the status is derived (`statusOf`): Not sent yet, Not delivered, Invited, Accepted, Voted; only a send refused at once becomes Not delivered, and nothing is heard from SES afterwards.  
> The card shows Invitation Count and Accepted Count; the list of polls shows nothing about invitations.  
> Not confirmed: the status wording of Eventbrite and Doodle (search snippets only).  

  - **Recommendation A** _(recommended)_: **first-party status only, made visible: counts by status above the list (Waiting, Sent, Couldn't send, Opened, Voted); failed addresses first, with Fix and Resend; a line saying when waiting invitations go out; and the counts on the poll's row in the list.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: every status is something CrowdPoll knows exactly, with no new infrastructure and no tracking.  
    - <u>Pros</u>: "Waiting: sent when voting starts" answers the question that a bare "Not sent yet" raises.  
    - <u>Cons</u>: an address that bounces minutes later still shows as Sent.  
    - <u>Cons</u>: the words shown change (Invited to Sent, Accepted to Opened); the plan decides whether the API's strings change with them.  


  - **Recommendation B**: **A, plus delivery results from Amazon SES (Delivered, Bounced, Complaint) through event publishing.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: "Couldn't deliver" becomes true for bounces, the usual result of a mistyped address.  
    - <u>Cons</u>: new infrastructure (a configuration set, an SNS topic, a public webhook route, Terraform), a new column, a change to `postman/openapi.json`, and nothing to test against in development.  


  - **Recommendation C**: **B, plus open tracking, shown as "Seen".**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: it is Evite's model.  
    - <u>Cons</u>: a tracking pixel in every invitation, counts that are unreliable, a change to `privacy.html`; and "Opened" (the invitee followed the link) is already known exactly.  


  - **Developer Resolution D**:  

    [ ] ➡️ **Not Accepted**

## 10. Assumptions

- "A subsequent feature created the CreatePoll brandmark" refers to work already done: tweaks 57 to 76 of `specs/20261206-110940-LOGIN-VERIFICATION-CODE/tweaks.md`.  
- A "phone device" is a viewport up to 480 px wide, the width at which `phone-m3.css` moves Create Poll into the Tab Bar today.  
- "Admin/Manage Poll page" means both `/admin` and `/manage`, which are twin files and change together.  
- The six steps keep their order and their settings; no setting is added or removed, apart from where invitees are entered (RS5).  
- The stored enumerations stay verbatim, and the poll states and the publish path do not change.  
- The summary paragraph appears only on the manage pages (`buildSummary`); the voters' poll card and the emails do not use it.  
- The (?) help dialogs stay, as the requirements describe them.  
- The research recommendations are independent unless one names another: RS1 A, RS2 A and RS3 A are drawn together in section 4, but each can be accepted alone.  
- The two diagrams of section 2 and those of sections 4 and 5 show the recommended options; where another option is accepted, `requirements.md` is the accurate record.  

## 11. Breaking Changes

These follow from the recommended options, and apply only as far as those are accepted.  

- **The header's Create Poll link goes** (AM1 A, UA1 A): `client-create-poll-item`, `phone-sheets`, `single-column-sheets` and the sheets `header-tab-bar-m3.css` and `phone-m3.css` change; a visitor used to the header link finds it on the Tab Bar or in the menu.  
- **A tap on the brandmark starts a poll** (UA2 A) where it used to open the list of polls.  
- **The Create new poll button is replaced** (UA3): tests that find it by its text change (`client-admin-rows`, `client-card-dialog`, `client-home`, `client-admin-creator`); its id stays.  
- **The summary paragraph and the row of circles go** (RS1 A): `client-admin-wizard`, `client-admin-info`, `phone-sheets` and `README.md` change.  
- **Go Live is no longer offered before every step was seen** (RS2 A), and **Save no longer closes the wizard as the main action** (RS3 A): `client-admin-wizard`, `client-admin-creator` and `client-admin-discard` change.  
- **Invitee status words change** (RS6 A): `client-admin-invitees` changes.  
- No database change and no new setting; `postman/openapi.json` changes only if the plan needs a new save call (RS3 A) or RS6 B is accepted.  
- A colour or ground change for the brandmark must keep the Required pairs of `devScripts/COLOR-CONTRAST.md` (`tests/color-contrast.test.ts`).  

## 12. Technical Debt

- `manageCard.js` and `adminCard.js` (and `manageList.js`, `adminList.js`) are near-identical twins: every change of this feature is made twice, and most client tests load only the admin twin.  
- `stepComplete` answers "is this step valid?" and is shown as "is this step done?"; a default counts as done.  
- `buildSummary` assembles sentences from phrase helpers (`whenPhrases`, `howPhrase`), with its own rule for when a phrase is a link (`answered`), separate from the step status.  
- The Create button inserts a poll row when it is pressed; an abandoned wizard leaves an `INITIALIZED` draft, and UA2 A makes that one tap easier.  
- Where Create Poll shows is decided by three style sheets and one 480 px breakpoint, while the phone sheets otherwise switch at 640 px.  
- Invitation delivery is known only from the send call's own failure (`send_failed_at`); a bounce is never recorded.  
- Save both stores the draft and ends the edit session, so "save and stay" has no call of its own.  

## 13. Findings

### Inconsistencies

**IN1. Which step is "Title and Notes"?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 10:49 AM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation, it is Step 2; Step 1 is Who;  
the requirements now state it under "Decisions From The Requirements Report".  

> The requirements say that in the screenshot the Next Step is "Step 1: Title and Notes".  
> Their own list of the six steps makes Title step 2, and the screenshot (`image-9.png`) reads "Step 2, Title and Notes".  

  - **Recommendation**: **it is Step 2; Step 1 is Who.**  

    [X] ➡️ **Accepted**

    - The order of the six steps is the one listed: Who, Title, Choices, View, How, When.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

### Ambiguities

**AM1. What does "the same placement" mean on viewports wider than a phone?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 10:49 AM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation A, on the home page, at every width, the brandmark is on the Tab Bar (and in its kebab menu where that is shown) and the header link is removed; the hamburger menu keeps its item;  
the requirements now state it under "Decisions From The Requirements Report".  

> On a phone (up to 480 px) the home page shows the brandmark on the Tab Bar and hides the header link.  
> Wider than that the Tab Bar is still there, but its brandmark is hidden and the header link is shown, in the place the requirements call easily overlooked.  
> "The same" can mean the Tab Bar at every width with the header link gone, or the Tab Bar as well as the header.  

  - **Recommendation A** _(recommended)_: **on the home page, at every width, the brandmark is on the Tab Bar (and in its kebab menu where that is shown) and the header link is removed; the hamburger menu keeps its item.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: one place at every width, and the overlooked placement goes.  
    - <u>Cons</u>: the Tab Bar must fit five items between 480 and 640 px, where today's rule ends; to be checked in the plan.  


  - **Recommendation B**: **the Tab Bar brandmark is added at every width, and the header link stays as well.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: nothing is removed.  
    - <u>Cons</u>: two marks that look like the logo, one of them beside the logo itself.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

**AM2. Where does the settings list replace the summary paragraph?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 10:49 AM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation A, everywhere the paragraph is shown: in the wizard and on the read view, for a poll in any state, from one builder;  
the requirements now state it under "Decisions From The Requirements Report".  

> The paragraph is shown in the wizard and on the read view of every poll (`image-9.png`, `image-11.png`), where its phrases link to the steps.  
> The requirements name "the Admin/Manage Poll page", and also speak of the list "during the setup".  

  - **Recommendation A** _(recommended)_: **everywhere the paragraph is shown: in the wizard and on the read view, for a poll in any state, from one builder.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: one presentation, learned once, and no second renderer of sentences to maintain.  
    - <u>Cons</u>: the read view of a live poll changes too, for creators used to it.  


  - **Recommendation B**: **in the wizard only; the read view keeps its sentences.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: a smaller change.  
    - <u>Cons</u>: two descriptions of the same configuration to maintain, and the unread paragraph remains.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

**AM3. Which polls and pages get the guided flow?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 10:49 AM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation, both pages get the same wizard; the guided first pass (steps in order, saved on Next, Go Live at the end) applies to a poll that has never gone live; an existing poll opens with every step Done, in any order, and keeps Cancel and Save changes;  
the requirements now state it under "Decisions From The Requirements Report".  

> "The Admin/Manage Poll page in Edit-mode" covers two twin pages, `/admin` and `/manage`.  
> Edit mode is used for a new poll, and for changing an existing poll that may be live (its footer reads "Save changes").  

  - **Recommendation**: **both pages get the same wizard; the guided first pass (steps in order, saved on Next, Go Live at the end) applies to a poll that has never gone live; an existing poll opens with every step Done, in any order, and keeps Cancel and Save changes.**  

    [X] ➡️ **Accepted**

    - Saving on each Next would publish a half-made edit of a live poll.  
    - The twin files change together, so `/admin` and `/manage` cannot drift apart.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

### Unspecified Aspects

**UA1. Where is Create Poll on pages that have no Tab Bar?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 10:49 AM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation A, the header link is removed there too; the hamburger menu carries Create Poll, and the manage page has its own brandmark;  
the requirements now state it under "Decisions From The Requirements Report".  

> Only the home page has a Tab Bar.  
> On the poll page, the manage pages, the profile and the legal pages, the header link is today the only visible entry besides the hamburger menu.  

  - **Recommendation A** _(recommended)_: **the header link is removed there too; the hamburger menu carries Create Poll, and the manage page has its own brandmark.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: the header never shows two logo-like marks, on any page.  
    - <u>Cons</u>: on those pages creating a poll takes two taps: the menu, then the item.  


  - **Recommendation B**: **pages without a Tab Bar keep the header link.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: one tap.  
    - <u>Cons</u>: it keeps the overlooked placement that the requirements reject.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

**UA2. What does a tap on the brandmark do?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 10:49 AM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation A, every brandmark starts a new poll: it opens the manage page with the wizard already open at Step 1;  
the requirements now state it under "Decisions From The Requirements Report".  

> Today every brandmark is a link to the manage page, which shows the list of the creator's polls.  
> The creator must then press Create new poll, which inserts a draft poll and opens the wizard.  
> Requirement One wants starting a poll to be easy; two presses of things named Create Poll are not.  

  - **Recommendation A** _(recommended)_: **every brandmark starts a new poll: it opens the manage page with the wizard already open at Step 1.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: one tap from anywhere to the first question.  
    - <u>Cons</u>: a tap out of curiosity leaves a draft poll, unless the draft is created at the first Next or an untouched draft is deleted on Cancel; the plan chooses.  
    - <u>Cons</u>: a creator who wanted the list of their polls uses "Polls You Created" instead.  


  - **Recommendation B**: **as today: elsewhere it opens the manage page, and the brandmark there starts the wizard.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: no stray drafts.  
    - <u>Cons</u>: two taps, and the second target looks the same as the first.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

**UA3. What does the brandmark look like in place of the Create new poll button?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 10:49 AM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation, the same glyph and wordmark as the Tab Bar item, in the button's place, as a button whose accessible name is "Create new poll", with no yellow pill behind it;  
the requirements now state it under "Decisions From The Requirements Report".  

> The button is a yellow pill beside the back arrow.  
> The brandmark is a plus glyph and a green and red wordmark, drawn for the Tab Bar's ground.  

  - **Recommendation**: **the same glyph and wordmark as the Tab Bar item, in the button's place, as a button whose accessible name is "Create new poll", with no yellow pill behind it.**  

    [X] ➡️ **Accepted**

    - The wordmark's green and red must keep the Required pairs of `devScripts/COLOR-CONTRAST.md` on the manage page's ground, in both schemes.  
    - It keeps the id `createPollBtn`, so behaviour and tests have one target, and a touch target of at least 44 px.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**UA4. How is a user "encouraged" to create a poll?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 10:49 AM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation, by placement and empty states only: the brandmark placements of this feature, and the Create Poll action already offered on an empty Your Polls tab; no pop-up, banner or email;  
the requirements now state it under "Decisions From The Requirements Report".  

> The requirements say users should be "even encouraged" to create a poll, and name no means.  

  - **Recommendation**: **by placement and empty states only: the brandmark placements of this feature, and the Create Poll action already offered on an empty Your Polls tab; no pop-up, banner or email.**  

    [X] ➡️ **Accepted**

    - A prompt that interrupts voting would work against the platform's first priority.  
    - Further encouragement can be a feature of its own, once these placements have been tested.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**UA5. What becomes of the read view's "Next step to Go Live" line?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 10:49 AM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation, it stays, as one button, "Continue set-up", that reopens the wizard at the first step that is not Done; when every step is Done it offers Go Live, as now;  
the requirements now state it under "Decisions From The Requirements Report".  

> The read view of an unfinished poll names the first step that blocks Go Live (`nextPublishStep`) and links to it.  
> The requirements describe it as part of the tedious path, and do not say whether it stays.  

  - **Recommendation**: **it stays, as one button, "Continue set-up", that reopens the wizard at the first step that is not Done; when every step is Done it offers Go Live, as now.**  

    [X] ➡️ **Accepted**

    - A creator who used Finish later needs a way back, and one button says so more plainly than a sentence with a link.  
    - With the statuses of RS2, the first step not Done may be a Default step, not only an invalid one.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**UA6. How is success measured?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 10:49 AM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation, three checks: the wizard's first step is reached in one tap from the home and manage pages and two from any other page, at every width; a new poll cannot go live with a step that was never shown; and in a repeat tester session a first-time creator goes live without help;  
the requirements now state it under "Decisions From The Requirements Report".  

> The requirements list no success metrics; the observations they rest on were informal.  

  - **Recommendation**: **three checks: the wizard's first step is reached in one tap from the home and manage pages and two from any other page, at every width; a new poll cannot go live with a step that was never shown; and in a repeat tester session a first-time creator goes live without help.**  

    [X] ➡️ **Accepted**

    - The first two are automated tests; the third is an observation, recorded with the feature.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**UA7. Are `image.png` and `image-10.png` part of the requirements?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 10:49 AM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation, they are background only, and add no requirement;  
the requirements now state it under "Decisions From The Requirements Report".  

> Both files are in the requirements folder, and the document links to neither.  
> `image.png` shows the read view of a poll whose voting has ended; `image-10.png` is a crop of the Invitees list that `image-11.png` shows in full.  

  - **Recommendation**: **they are background only, and add no requirement.**  

    [X] ➡️ **Accepted**

    - They stay in the folder.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**UA8. Which status takes which light colour, and where do the colours come from?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 11:33 AM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation A, GOV.UK's tag shape in CrowdPoll's own colours, one tag per row: Done on a pale green, Default on a pale grey, Needs input on a pale yellow, Problem on a pale red; each pair a new token with a Light and a Dark value and a Required row at 4.5:1;  
the requirements now state it under "Decisions From The Requirements Report".  

> The additional requirement of 2026-12-11 asks for the light colours of GOV.UK's task list for the steps (`image-12.png`): a status word on a pale tint, in a darker shade of the same hue.  
> It is read as colouring the status tag of each checklist row, as in the image, not the whole row.  
> It does not say which of the four statuses of RS2 (Needs input, Default, Done, Problem) takes which colour.  
> Source: [GOV.UK — Complete multiple tasks](https://design-system.service.gov.uk/patterns/complete-multiple-tasks/).  
> GOV.UK itself shows a completed task as plain text with no tag, so that attention goes to what still needs action, and keeps red for errors.  
> GOV.UK's colours are not CrowdPoll's: here every colour is a token of `m3-tokens.css`, with a Dark value, and each text and ground pair needs a Required row in `devScripts/COLOR-CONTRAST.md` (4.5:1, both schemes), checked by `tests/color-contrast.test.ts`.  
> The word in the tag carries the status; the colour only supports it, so the status is never told by colour alone.  
> Section 5's "Shown as" column was written before this requirement; the accepted option here replaces it.  

  - **Recommendation A** _(recommended)_: **GOV.UK's tag shape in CrowdPoll's own colours, one tag per row: Done on a pale green, Default on a pale grey, Needs input on a pale yellow, Problem on a pale red; each pair a new token with a Light and a Dark value and a Required row at 4.5:1.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: the light tags the developer asked for, in the site's palette, legible in both schemes and covered by the contrast test.  
    - <u>Pros</u>: six rows turning green one by one show progress at a glance.  
    - <u>Cons</u>: every row carries a tag, so the rows needing action stand out by hue only, where GOV.UK lets them stand alone.  
    - <u>Cons</u>: four new colour pairs to choose and keep in the contrast tables.  


  - **Recommendation B**: **as GOV.UK does it: a Done row has a tick and plain text, no tag; only Default, Needs input and Problem carry tinted tags, in CrowdPoll's own colours.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the eye goes to the rows that still need something, which is GOV.UK's researched practice.  
    - <u>Cons</u>: the finished rows lose the light colour the developer liked, and three pairs are still needed.  


  - **Recommendation C**: **GOV.UK's own tag colours, as in the image.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: no colours to design.  
    - <u>Cons</u>: they are outside the brand palette and the M3 token layers, have no Dark values, and their hues carry no meaning here (purple, magenta, teal).  


  - **Developer Resolution D**:  

    [ ] ➡️ **Not Accepted**

### Needs Clarifications

**NC1. Who may start creating a poll?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 10:49 AM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation A, the rule is unchanged: a guest is sent to sign in and lands on the new-poll wizard afterwards; a member without the permission sees the brandmark greyed, with the reason;  
the requirements now state it under "Decisions From The Requirements Report".  

> The requirements say every user should be able to locate and start creating a poll.  
> Today a guest's link goes to `/login`, and a member without the `Create Poll` permission sees the item greyed, with "Needs permission to create polls" (`canCreatePolls`).  

  - **Recommendation A** _(recommended)_: **the rule is unchanged: a guest is sent to sign in and lands on the new-poll wizard afterwards; a member without the permission sees the brandmark greyed, with the reason.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: no change to who may publish, so the permission model and moderation stay as they are.  
    - <u>Cons</u>: a member without the permission is shown a prominent mark they cannot use.  


  - **Recommendation B**: **a member without the permission does not see the brandmark at all.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: no dead control.  
    - <u>Cons</u>: they cannot learn that polls can be created, or why they cannot.  


  - **Recommendation C**: **every signed-in member may create polls; the permission is dropped.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: it is "every user", literally.  
    - <u>Cons</u>: a policy change with a moderation cost, beyond the user interface this feature is about.  


  - **Developer Resolution D**:  

    [ ] ➡️ **Not Accepted**

## 14. Requirements Report Complete Report  
  
- **Requirements Report Document:** requirements/20261210-220626-streamline-poll-creation/requirements-report.md  
- **Requirements Document:** requirements/20261210-220626-streamline-poll-creation/requirements.md  
- **Software Architecture Diagrams:** 9  
- **Inconsistencies:** 1  
- **Ambiguities:** 3  
- **Unspecified Aspects:** 8  
- **Needs Clarifications:** 1  
- **Research Results:** 6  
- **Breaking Changes:** 8  
- **Technical Debt items:** 7  
  
The requirements are ready for /speckit-specify.  
To generate specs from the requirements document, use the `/speckit-specify` skill followed by the path (relative to the project root) to the requirements file.  
At the prompt, Type:  
🟩 👉 /speckit-specify requirements/20261210-220626-streamline-poll-creation/requirements.md  
