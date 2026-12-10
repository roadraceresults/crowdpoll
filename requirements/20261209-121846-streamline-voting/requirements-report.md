# High Level Requirements

Requirements: `requirements/20261209-121846-streamline-voting/requirements.md`  
External Files: none  
Generated: 2026-12-09 12:21 PM  

During the testing of the Crowdpoll application,  
one of the testers noted the following observations:  

```
It's looking better and better!

Some notes I had:

Still seems like there's a lot of clicks to vote on something. Especially if you're just picking one of the top choices. You have to click to see the more choices, And then you click the one you want. And then you click cast your vote. And then you click back to go back to the main page.

I think if they click on one, you should at least select it by default. I feel like the workflow you want is people just voting on lots of stuff, giving their opinion on lots of stuff. And right now, the UI really isn't optimized for that.

You also have a lot of duplicate text, like voting instructions. Having that duplicated on every single survey is just a lot.
```  

Here are some of the relevant Design principles:  
```
Make Voting easy.  
Get the user to vote on as many Polls as possible.  
Make voting even fun.  
New: Reduce unnecessary clicks and streamline the voting process.  

Give instructions on how to vote.  
New: Make voting easy to eliminate the need for instructions when possible.  
New: Guide "non-technical" users who need instructions, while offering a clean UI/UX for experienced users.  
New: Balance "giving instructions" vs "getting out of the way"

UI  
Consistent use of Brand fonts and Colors  
Easy to see controls - icons, buttons, links 
New: uncluttered and clean UI, minimizing redundant elements
``` 

Clearly, it needs to be made easier to Vote.  
And there needs to be a way to get Users to cast their votes on many polls,  
after they have arrived at the site to vote on just one poll they have been made aware of.   


Research: 
- How other polling applications streamline the voting process.
- Best practices for reducing clicks and improving user engagement.
- Methods for guiding non-technical users without cluttering the UI.
- Techniques for encouraging users to vote on multiple polls.
- Ways to minimize duplicate instructions while still providing necessary guidance.
- Strategies for creating an uncluttered and clean UI that enhances the voting experience.
- Approaches for making the voting process more intuitive and reducing cognitive load on users.
- Methods for providing feedback to users after they cast their vote to encourage further engagement.

Based on that research, the developers may choose to implement one or more of the Recommendations.  
And the developers may choose to make some changes to the recommendations and have those implemented.

## Additional Requirements and Research Requests

**Instructions To The Developer**  
Enter any additional requirements or research requests under the ## Additional Requirements and Research Requests heading above.  
When you Type or Say: "Next" in the CC CLI terminal, the additional requirements and research requests will be applied to the report.  
  
You may leave these instructions here. They will be ignored when "Next" is executed.  

## 1. Overview and Scope

A tester reports that voting takes too many clicks, that a clicked choice is not always selected, and that the Voting Instructions are repeated on every card.  
The requirements set two goals:  

- **make one vote cheaper**: fewer steps, no detour to another view, no instructions needed for the common case;  
- **make the next vote likely**: a visitor who arrived for one poll is led on to others.  

The requirements do not prescribe a design.  
They ask for research (eight topics), and the developers then choose which recommendations to build.  
So in this report the **Research Results (section 7) are the menu of features**: accepting a recommendation there writes it into `requirements.md` as a requirement.  
Sections 2 to 6 show today's flow and the flow the recommended options would give, so the choices can be judged against a picture.  

**What the code does today** (`src/public/pollCard.js`, `tabs.js`, `voteClient.js`):  

- A grid card has two faces: the **front** (result bars) and the **voting face** (the ballot), joined by a flip.  
- A click on a front bar calls `openBallot(choiceId)`.  
  It pre-selects that choice **only when every choice is in view**;  
  when the card ends in a More choices / Show all row (`resultsHideChoices()`), the ballot opens with nothing selected.  
- The ballot opens **maximized** (another view, with its own Back) when the poll has more than 10 choices, or on a phone when any choice is hidden (`ballotOpensMaximized()`).  
- The voter then presses **Cast this vote** (`castSelection()` → `VoteClient.submit` → `POST /api/polls/:pid/vote`).  
  The response carries the live counts, the card flips back to the results, and a ballot that was opened from the grid returns to the grid (`castReturnsToGrid`).  
  A card that was maximized first, or a poll's own page (`/poll/<pid>`), still needs Back.  
- Every card carries a **Voting Instructions** box on both faces (`votingInstructionSentences`): how to vote, the voting dates, and who may vote, with Read more opening a floating panel.  
- A guest who clicks a bar is sent to `/login` (`requireSignIn()`).  
- The vote client keeps one page-wide floor (`nextAllowedAt`): a vote inside it is refused with "Please wait a moment before voting again.".  
- Nothing after a vote points to another poll.  

**In scope** (as recommended; UA5 and the research results decide)  

- The voting cards of the home page's tabs, in the grid and maximized, on phones and wider screens.  
- The vote gesture, what follows a vote, the Voting Instructions' placement, and a way on to the next poll.  
- Client code, its tests, `README.md` and `devScripts/VOTING-INSTRUCTIONS.md`.  

**Out of scope** (as recommended)  

- The vote route, the vote queue, the per-visitor floors and the database: `postman/openapi.json` does not change.  
- Login, `/manage`, `/admin`, the Search tab's cards (which do not vote) and closed polls.  
- Analytics: no third-party request leaves a page (project invariant).  

## 2. Voting Today — Steps for One Vote

```mermaid
flowchart TB
    S(["Voter sees a poll card in the grid"]) --> Q1{"Every choice in view?"}
    Q1 -- "yes, up to 10 choices" --> T1["Tap a bar<br/>card flips to the ballot, that choice selected"]
    Q1 -- "no: More choices row" --> T2["Tap a bar or More choices<br/>ballot opens, NOTHING selected"]
    T2 --> Q2{"Phone, or more than 10 choices?"}
    Q2 -- yes --> M["Maximized view replaces the grid"]
    Q2 -- no --> F["Ballot on the card"]
    M --> T3["Tap the choice"]
    F --> T3
    T1 --> C["Tap Cast this vote"]
    T3 --> C
    C --> R["Results shown, You voted"]
    R --> Q3{"Opened from the grid?"}
    Q3 -- yes --> G(["Back on the grid"])
    Q3 -- "no: maximized first, or /poll/pid" --> B["Tap Back"] --> G
    G --> E(["Nothing points to another poll"])
```

Taps for one vote today: **2** at best (bar, Cast), **3** when choices are hidden (bar, choice, Cast), **4** with Back; and the view changes under the voter in the second and third cases.  

## 3. Voting as Recommended — Steps for One Vote

```mermaid
flowchart TB
    S(["Voter sees a poll card in the grid"]) --> Q1{"Single choice, vote may be changed?"}
    Q1 -- yes --> T1["Tap a visible bar"]
    T1 --> V["Vote cast at once, in place<br/>bars move to the new counts, bar marked as yours"]
    V --> SN["Snackbar: You voted for X · Undo · Next poll"]
    SN -- Undo --> U["Previous state restored"]
    SN -- "Next poll" --> N(["Next poll not yet voted in, scrolled into view"])
    Q1 -- "no: multiple choice or final vote" --> T2["Tap a bar: selected in place<br/>Cast button appears on the card"]
    T2 --> C["Tap Cast this vote"] --> V
    S --> H["More choices expands the list in place"] --> Q1
```

Taps for one vote as recommended: **1** for a single-choice poll whose vote may be changed, **2** otherwise, with no change of view and no Back.  

## 4. Card States

```mermaid
stateDiagram-v2
    [*] --> Results
    Results --> Casting: tap a bar (single choice, changeable)
    Results --> Selecting: tap a bar (multiple choice or final vote)
    Selecting --> Casting: Cast this vote
    Selecting --> Results: Cancel (confirmLeave when a selection is pending)
    Casting --> Voted: 200, counts applied
    Casting --> Results: refused, message shown, bars rolled back
    Voted --> Casting: Undo (within the snackbar's life)
    Voted --> Casting: tap another bar (change the vote)
    Voted --> [*]: Next poll
```

## 5. Components

```mermaid
flowchart LR
    subgraph Page["Home page (index.html)"]
        Tabs["tabs.js<br/>grids, maximize / restore, onVoted"]
        Card["pollCard.js<br/>bars, openBallot, castSelection,<br/>Voting Instructions, confirmLeave"]
        Vote["voteClient.js<br/>submit, canVote, page-wide floor"]
        Snack["sharePoll.js snackbar<br/>CHANGED: actions Undo, Next poll"]
        Hint["NEW: first-vote hint<br/>shown once, remembered"]
        Next["NEW: next-poll finder<br/>first poll of the tab not yet voted in"]
    end
    API["POST /api/polls/:pid/vote<br/>(unchanged)"]
    Store[("browser storage<br/>one new key, see UA4")]
    Card -- "tap a bar" --> Vote --> API
    API -- "counts, myChoiceIds, nextRefreshMs" --> Vote --> Card
    Card -- "voted" --> Snack
    Snack -- "Undo" --> Vote
    Snack -- "Next poll" --> Next --> Tabs
    Card --> Hint --> Store
    Tabs --> Card
```

## 6. Sequence — One-Tap Vote, Undo and Next Poll

```mermaid
sequenceDiagram
    actor V as Voter
    participant C as pollCard.js
    participant VC as voteClient.js
    participant S as Server
    participant T as tabs.js
    V->>C: tap bar X
    C->>C: mark X as chosen at once (optimistic)
    C->>VC: submit(pid, [X])
    alt inside the vote floor
        VC-->>VC: wait until nextAllowedAt (UA2)
    end
    VC->>S: POST /api/polls/pid/vote
    S-->>VC: 200 counts, myChoiceIds, nextRefreshMs
    VC-->>C: outcome
    C->>T: onVoted(pid, outcome)
    C->>V: bars animate, snackbar "You voted for X" (Undo, Next poll)
    opt Undo
        V->>C: Undo
        C->>VC: submit(pid, previous choice ids)
        VC->>S: POST vote (an ordinary vote or removal)
        S-->>C: 200, previous state shown
    end
    opt Next poll
        V->>C: Next poll
        C->>T: first poll of this tab not yet voted in
        T->>V: that card scrolled under the header
    end
    Note over C,S: a refusal rolls the bars back and shows the reason on the card
```

## 7. Research Results

The requirements ask for eight pieces of research.  
Each result below is a finding: its recommendation becomes a requirement when accepted.  
Facts the research could not confirm are named as such.  

### 7.1 How other polling applications streamline the voting process

**RS1. How do other polling applications streamline voting, and what should a tap on a choice do here?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:52 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation A, one tap on a bar casts the vote, in place, on a single-choice poll whose vote may be changed; a snackbar offers Undo;  
the requirements now state it under "Decisions From The Requirements Report".  

> The requirements ask how other polling applications streamline voting; the tester asks that a clicked choice at least be selected.  
> Sources: [X polls](https://help.x.com/en/using-x/x-polls), [WhatsApp polls](https://faq.whatsapp.com/796470361614974/?cms_platform=web), [Discord Polls FAQ](https://support.discord.com/hc/en-us/articles/22163184112407-Polls-FAQ), [Telegram poll API](https://core.telegram.org/constructor/poll), [Slido](https://help.webex.com/en-us/article/vtj0mf/Answer-a-poll-in-Slido), [Poll Everywhere](https://support.polleverywhere.com/hc/en-us/articles/9708482324507-Change-answer), [Instagram Stories polls](https://about.instagram.com/blog/announcements/introducing-polls-in-instagram-stories).  
> The consumer products confirmed here vote with **one tap**, inline where the poll is shown, and show the results at once (X, Instagram, WhatsApp).  
> Where a vote may change, it is changed afterwards by tapping again (WhatsApp, Discord's Remove Vote, Slido's Edit response), never by a confirmation step before it.  
> Telegram makes revoting a per-poll setting, as CrowdPoll's Dynamic-Vote and Final-Vote polls do.  
> Not confirmed: whether an X vote can be changed, and the behaviour of Reddit, YouTube, Mentimeter, StrawPoll, Polymarket and Kalshi.  
> Today CrowdPoll needs 2 to 4 taps, and a bar selects its choice only when no choice is hidden (section 2).  

  - **Recommendation A** _(recommended)_: **one tap on a bar casts the vote, in place, on a single-choice poll whose vote may be changed; a snackbar offers Undo.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: it is what the confirmed products do, it takes the common case from 2–4 taps to 1, and Undo covers a mis-tap.  
    - <u>Pros</u>: the grid never changes view, so the voter is already where the next poll is.  
    - <u>Cons</u>: a tap while scrolling can cast a vote, which Undo and a later tap can correct but the vote history records.  
    - <u>Cons</u>: multiple-choice and Final-Vote polls need their own rule (UA1).  


  - **Recommendation B**: **a tap on a bar always selects it in place, on the card's front, and a Cast button appears there; no flip, no maximized view.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: one rule for every kind of poll, 2 taps, no accidental vote.  
    - <u>Cons</u>: it keeps the confirmation step that no confirmed product uses for a changeable vote.  


  - **Recommendation C**: **keep the ballot and Cast as they are; a tapped bar is always pre-selected, also when choices are hidden.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the smallest change, and exactly what the tester asked for "at least".  
    - <u>Cons</u>: still 2–3 taps and a change of view on phones; it does not serve "voting on lots of stuff".  


  - **Developer Resolution D**:  

    [ ] ➡️ **Not Accepted**

### 7.2 Best practices for reducing clicks and improving user engagement

**RS2. Which practices reduce clicks and improve engagement?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:52 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation, adopt four design rules for this feature;  
the requirements now state it under "Decisions From The Requirements Report".  

> The requirements ask for best practices for reducing clicks and improving engagement.  
> Sources: NN/g on the [3-click rule](https://www.nngroup.com/articles/3-click-rule/), [interaction cost](https://www.nngroup.com/articles/interaction-cost-definition/), [confirmation dialogs](https://www.nngroup.com/articles/confirmation-dialog/) and [response times](https://www.nngroup.com/articles/response-times-3-important-limits/); [Hick's law](https://lawsofux.com/hicks-law/).  
> A click count is the wrong measure: NN/g finds no data behind the 3-click rule and measures **interaction cost**, the physical and mental effort, instead.  
> A change of view, a search for the Cast button and a trip Back cost more than the taps themselves.  
> Confirmation belongs to serious, irreversible actions only ("Do not use confirmation dialogs for routine actions"; "do try your best to offer undo").  
> Feedback within 0.1 s feels instantaneous, which supports showing the vote on the card before the server answers, and rolling it back with a visible message if it is refused (optimistic update; practitioner guidance, not primary research).  
> Not confirmed: any Baymard finding on undo versus confirmation.  

  - **Recommendation**: **adopt four design rules for this feature.**  

    [X] ➡️ **Accepted**

    - A vote never moves the voter to another view and never needs Back.  
    - A reversible vote is not confirmed beforehand; it offers Undo afterwards.  
      An irreversible one (Final-Vote) keeps its explicit Cast.  
    - The card shows the tap within 0.1 s and rolls back with the reason if the vote is refused.  
    - Success is measured as steps and view changes per vote (UA3), not as a click count alone.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

### 7.3 Methods for guiding non-technical users without cluttering the UI

**RS3. How can non-technical users be guided without cluttering the UI?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:52 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation A, one contextual hint, "Tap a choice to vote" ("Click" with a mouse), on the first votable card of the page, until the visitor's first vote; the full instructions on request (RS5);  
the requirements now state it under "Decisions From The Requirements Report".  

> The requirements ask how to guide non-technical users without clutter.  
> Sources: NN/g on [progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/), [mobile tutorials](https://www.nngroup.com/articles/mobile-tutorials/), [instructional overlays](https://www.nngroup.com/articles/mobile-instructional-overlay/) and [tooltips](https://www.nngroup.com/articles/tooltip-guidelines/).  
> Contextual help beats upfront tutorials: in a 70-user NN/g study, users who read a tutorial rated the tasks as harder.  
> A tip works when it is one tip, about one interaction, shown at the moment the user reaches it, and looks different from the real UI.  
> Tooltips open on hover, so they are normally unavailable on touchscreens; anything needed to finish a task must be on screen.  
> Progressive disclosure shows the few important things first and the rest on request.  

  - **Recommendation A** _(recommended)_: **one contextual hint, "Tap a choice to vote" ("Click" with a mouse), on the first votable card of the page, until the visitor's first vote; the full instructions on request (RS5).**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: the newcomer is told once, where it matters; the experienced voter never sees it again.  
    - <u>Cons</u>: "shown once" must be remembered somewhere (UA4).  


  - **Recommendation B**: **no hint; rely on the bars looking pressable and on the instructions on request.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: nothing to remember, the cleanest page.  
    - <u>Cons</u>: a result bar does not look like a button, so a first-time visitor may not discover that it votes.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

### 7.4 Techniques for encouraging users to vote on multiple polls

**RS4. How can a visitor be encouraged to vote on more polls?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:52 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation B, a voting deck: one poll at a time, advancing by itself after each vote, with a Skip button;  
the requirements now state it under "Decisions From The Requirements Report".  

> The requirements ask how to get a visitor who came for one poll to vote on many.  
> Sources: Baymard on [load more versus infinite scroll](https://baymard.com/blog/external-load-more-vs-pagination-vs-infinite-scrolling); swipe studies ([JMIR 2026](https://formative.jmir.org/2026/1/e98984/PDF), [Built In](https://builtin.com/articles/tinder-swipe-design)); [Laws of UX](https://lawsofux.com/) (goal-gradient, Zeigarnik); cautions from [The Decision Lab on streaks](https://thedecisionlab.com/insights/consumer-insights/streak-creep-the-perils-of-too-much-gamification) and the [FTC dark-patterns report](https://www.ftc.gov/news-events/news/press-releases/2022/09/ftc-report-shows-rise-sophisticated-dark-patterns-designed-trick-trap-consumers).  
> Swiping and tapping are about equally fast for two-way questions, and swiping is awkward with a mouse and with more than two choices.  
> Visible progress ("3 of 8") draws people to finish.  
> X and Instagram reveal results only on voting, which makes the result the reward for the vote.  
> Streaks create pressure, and a broken streak can make a user quit.  
> Not confirmed: no controlled study was found showing that auto-advance, a Next poll button or post-vote suggestions raise votes per visit; the options below rest on product practice.  
> Today nothing after a vote points to another poll, and a guest's `/poll/<pid>` page shows that poll maximized over Trending.  

  - **Recommendation A** _(recommended)_: **after a vote, offer "Next poll": it brings the next poll of the current tab that the visitor has not voted in under the header; from a maximized poll or a poll's own page it opens that next poll the same way.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the path onward appears exactly when the visitor has just finished, and it is their choice to follow it.  
    - <u>Pros</u>: with one-tap voting (RS1 A) the loop is tap, Next poll, tap.  
    - <u>Cons</u>: "next" needs a rule when the tab has no poll left to vote in (recommended: the button is not shown).  


  - **Recommendation B**: **a voting deck: one poll at a time, advancing by itself after each vote, with a Skip button.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: the most direct "vote on lots of stuff" experience.  
    - <u>Cons</u>: a new view to build and keep beside the grid; advancing by itself hides the result the voter just earned unless it waits.  


  - **Recommendation C**: **a progress line only, e.g. "You voted in 3 of 10 polls here", at the top of the tab.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: small, and it uses the goal-gradient effect without pressure.  
    - <u>Cons</u>: it tells but does not lead; it can be added to A later.  


  - **Developer Resolution D**:  

    [ ] ➡️ **Not Accepted**

### 7.5 Ways to minimize duplicate instructions while still providing necessary guidance

**RS5. How can duplicate instructions be reduced while keeping the guidance that is needed?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:52 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation A, a grid card no longer shows the Voting Instructions box; a (?) button on the card opens the existing floating panel with the full text; a sentence that changes what the visitor can do stays on the card;  
the requirements now state it under "Decisions From The Requirements Report".  

> The tester finds the Voting Instructions repeated on every poll "just a lot".  
> Sources: NN/g on [tooltips](https://www.nngroup.com/articles/tooltip-guidelines/), [instructional overlays](https://www.nngroup.com/articles/mobile-instructional-overlay/) and [confirmation dialogs](https://www.nngroup.com/articles/confirmation-dialog/) (over-warning makes people stop reading).  
> Guidance a control needs belongs on the control itself; many tips at once make a product look daunting; text repeated everywhere stops being read (the last point is an inference from NN/g's warning guidance).  
> Not confirmed: no primary source prescribes "hide the instructions after the first vote" or "one page hint instead of per-card text"; both follow from the principles above.  
> Today each card's two faces carry a Voting Instructions box of up to three sentences (how, dates, who), with Read more opening a floating panel that already exists.  

  - **Recommendation A** _(recommended)_: **a grid card no longer shows the Voting Instructions box; a (?) button on the card opens the existing floating panel with the full text; a sentence that changes what the visitor can do stays on the card.**  

    [X] ➡️ **Accepted**

    - The sentences that stay on the card: "Log in to vote.", a blocked voter's reason, a Final-Vote poll's "After voting you may not change your vote.", and the owner's unpublished line.  
    - The maximized view keeps its Voting Instructions panel, where there is room for it.  
    - <u>Pros</u>: the duplicate text goes, nothing is lost, and the freed height shows more choices.  
    - <u>Cons</u>: `client-voting-instruction*.test.ts` and `devScripts/VOTING-INSTRUCTIONS.md` change with it.  


  - **Recommendation B**: **the box stays until the visitor's first vote, then collapses to the (?) button on every card.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: a newcomer reads the whole text at least once.  
    - <u>Cons</u>: the newcomer is the one who sees the wall of repeated text, and the cards change height after the first vote.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

### 7.6 Strategies for an uncluttered and clean UI

**RS6. What keeps the voting UI uncluttered and clean?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:52 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation, three layout rules for the voting card;  
the requirements now state it under "Decisions From The Requirements Report".  

> The requirements ask for strategies for an uncluttered UI that enhances voting.  
> Sources: [WCAG 2.5.8 Target Size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), [M3 cards](https://m3.material.io/components/cards/guidelines), [M3 structure and touch targets](https://m3.material.io/foundations/designing/structure), [M3 dialogs](https://m3.material.io/components/dialogs/guidelines).  
> WCAG 2.2 AA asks for targets of at least 24×24 CSS px (44×44 at AAA); Material 3 asks for 48×48 with about 8 between them.  
> An M3 card may be one large target or hold controls with their own targets; the primary action stays the most prominent, and selection must not rest on colour alone.  
> Low-priority information belongs in a snackbar, not a dialog.  
> Not confirmed: M3's exact wording on "one primary action per card" and on whitespace.  
> Today a grid bar can shrink to 25 px (`RESULTS_MIN_BAR_HEIGHT`), which matters more once a bar casts a vote.  

  - **Recommendation**: **three layout rules for the voting card.**  

    [X] ➡️ **Accepted**

    - The choice bars are the card's one primary action; Share, Follow, Live Results and the new (?) stay icon buttons.  
    - A bar that casts or selects on a touch device is at least 44 CSS px high; when fewer bars then fit, the rest go under More choices.  
    - The voter's own choice is marked by a check mark as well as by colour.  
    - Cost: on phones some cards show fewer bars than today.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

### 7.7 Approaches for making voting more intuitive and reducing cognitive load

**RS7. What makes voting more intuitive and lowers the cognitive load?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:52 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation, four rules that make a bar mean one thing;  
the requirements now state it under "Decisions From The Requirements Report".  

> The requirements ask how to make voting intuitive and reduce cognitive load.  
> Sources: NN/g on [recognition over recall](https://media.nngroup.com/media/articles/attachments/Heuristic_6_compressed.pdf), [checkboxes versus radio buttons](https://www.nngroup.com/articles/checkboxes-vs-radio-buttons/), [default selections](https://www.nngroup.com/articles/radio-buttons-default-selection/) and [visibility of system status](https://www.nngroup.com/articles/visibility-system-status/); [Hick's law](https://lawsofux.com/hicks-law/).  
> Options should be visible, not remembered across views; round marks read as "one", square as "several", without instructions.  
> Fewer visible options are decided faster, which supports "the top choices, then More".  
> NN/g recommends a default selection in radio lists generally; in an opinion poll a pre-selected choice would bias the result (this caution is ours, not sourced).  
> Today a bar means different things: it selects its choice when all are in view, and only opens an empty ballot when some are hidden.  

  - **Recommendation**: **four rules that make a bar mean one thing.**  

    [X] ➡️ **Accepted**

    - A visible bar always acts on its own choice, whether or not other choices are hidden.  
    - More choices / Show all expands the list in place where it fits, and never opens a ballot.  
    - No choice is ever pre-selected for a visitor who has not voted.  
    - A multiple-choice poll's bars carry square check boxes; a single-choice poll's bars carry none before the vote and a check mark on the chosen one after it.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

### 7.8 Methods for feedback after a vote that encourage further engagement

**RS8. Which feedback after a vote encourages further engagement?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:52 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation A, the bars move to the new counts (still under reduced motion), the chosen bar takes a check mark, and a snackbar says `You voted for "X"` with Undo and, where RS4 A is accepted, Next poll;  
"Next poll" is left out of the snackbar, because RS4 was resolved with the voting deck (Recommendation B), not Recommendation A;  
the requirements now state it under "Decisions From The Requirements Report".  

> The requirements ask how to give feedback after a vote so that the visitor carries on.  
> Sources: NN/g on [microinteractions](https://www.nngroup.com/articles/microinteractions/); [Material snackbars](https://material.io/components/snackbars) and [Android snackbar actions](https://developer.android.com/training/snackbar/action.html); the [peak-end rule](https://lawsofux.com/peak-end-rule/); [Instagram Stories polls](https://about.instagram.com/blog/announcements/introducing-polls-in-instagram-stories); [Discord Polls FAQ](https://support.discord.com/hc/en-us/articles/22163184112407-Polls-FAQ).  
> The confirmed patterns are a mark on the chosen option (Discord's check mark) and results appearing at once (X, Instagram).  
> Material offers Undo in a snackbar when a choice may need reversing, and a snackbar dismisses itself.  
> An experience is judged by its peak and its end, so the result reveal should be the satisfying end of each vote.  
> Not confirmed: no primary source shows that confetti, share prompts or "you versus the crowd" comparisons increase further voting.  
> Today a cast flips the card back and writes "You voted" in the card's foot; nothing moves.  

  - **Recommendation A** _(recommended)_: **the bars move to the new counts (still under reduced motion), the chosen bar takes a check mark, and a snackbar says `You voted for "X"` with Undo and, where RS4 A is accepted, Next poll.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: it uses what is confirmed, and it reuses the page's snackbar (`SharePoll.snackbar`).  
    - <u>Cons</u>: the snackbar needs action buttons and a life long enough to press them (recommended: 6 seconds).  


  - **Recommendation B**: **A, plus a celebration (for example confetti) on each vote.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: "make voting even fun".  
    - <u>Cons</u>: no evidence that it increases voting, it tires on the tenth vote, and it adds motion to switch off for reduced-motion visitors.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

## 8. Assumptions

- The tester's "click back to go back to the main page" describes a card that was maximized before voting, or an earlier build: in this branch a ballot opened from the grid already returns to the grid after Cast (`castReturnsToGrid`).  
- "Voting instructions" in the tester's note means the card's Voting Instructions box, not the Read Me notes a poll's owner writes.  
- The stored enumerations stay verbatim: `Single-Choice Poll`, `Multiple-Choice Poll`, `Dynamic-Vote Poll`, `Final-Vote Poll`.  
- A vote keeps going through `POST /api/polls/:pid/vote` and the vote queue; counters, the line-graph tally and the floors work as now.  
- Leaving a pending selection still asks through `confirmLeave()`; a one-tap vote leaves no pending selection, so it never asks.  
- The research recommendations are independent: any subset may be accepted, and a Developer Resolution may combine or change them, as the requirements allow.  

## 9. Breaking Changes

These follow from the recommended options, and apply only as far as those are accepted.  

- **A tap on a bar casts a vote** (RS1 A) where it used to open the ballot: a visitor used to the old flow votes sooner than expected, once; Undo covers it.  
- **The Voting Instructions box leaves the grid card** (RS5 A): `tests/client-voting-instruction.test.ts`, `tests/client-voting-instruction-float.test.ts`, `tests/voting-instructions-script.test.ts` and `devScripts/VOTING-INSTRUCTIONS.md` change, as do the `README.md` passages that describe the box and the ballot.  
- **More choices no longer opens the ballot** (RS7): tests that expect the maximized ballot from the grid change.  
- **A new browser storage key** (UA4 A) needs a Cookie Use row in `privacy.html` (`tests/cookie-use-list.test.ts`).  
- No API, database or configuration change: `postman/openapi.json` stays as it is.  

## 10. Technical Debt

- `pollCard.js` is 3,567 lines and one closure per card holds the faces, the ballot, the instructions, the floats and the maximized view; the vote gesture touches most of it.  
- The Voting Instructions are generated from a matrix of poll state × viewer × face × place (`votingHowLine`), with wording that names the buttons; every change of flow rewrites sentences in several branches.  
- Where the ballot opens (`ballotOpensMaximized`, `castReturnsToGrid`, `resultsHideChoices`) is decided by flags set in one handler and read in another.  
- The vote floor is one page-wide variable (`nextAllowedAt` in `voteClient.js`) that refuses a second vote instead of waiting, which rapid voting across polls will meet (UA2).  
- The grid's minimum bar height (25 px) was chosen for reading results, not for pressing.  

## 11. Findings

### Inconsistencies

None found.  

### Ambiguities

**AM1. Which text counts as "duplicate"?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:52 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation A, all three instruction sentences go behind the (?) on a grid card; the foot lines stay;  
the requirements now state it under "Decisions From The Requirements Report".  

> The tester names "voting instructions" as an example of duplicate text ("like").  
> A card's Voting Instructions hold three kinds of sentence: how to vote, the voting dates, and who may vote.  
> The first is the same on every card of the same kind; the other two differ from poll to poll.  
> The card's foot also repeats lines such as "You voted" and why the poll is listed.  

  - **Recommendation A** _(recommended)_: **all three instruction sentences go behind the (?) on a grid card; the foot lines stay.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: the whole box goes, so every grid card gains the same height; the dates and "who may vote" are one tap away and remain in the maximized view.  
    - <u>Cons</u>: a poll's closing date is no longer visible at a glance on the grid.  


  - **Recommendation B**: **only the "how to vote" sentence goes; the dates and who-may-vote sentences stay on the card.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: nothing poll-specific is hidden.  
    - <u>Cons</u>: most of the box remains, on every card.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

### Unspecified Aspects

**UA1. How do multiple-choice and Final-Vote polls vote?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:52 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation, both keep "select, then Cast", but in place: a tap selects the bar on the card's front and the Cast button appears on the card;  
the requirements now state it under "Decisions From The Requirements Report".  

> One tap cannot cast a multiple-choice vote, since the voter may want several choices.  
> A Final-Vote poll's vote cannot be changed or undone, so Undo cannot protect a mis-tap there.  
> The requirements do not say how these polls behave in a faster flow.  

  - **Recommendation**: **both keep "select, then Cast", but in place: a tap selects the bar on the card's front and the Cast button appears on the card.**  

    [X] ➡️ **Accepted**

    - The ballot opens in the maximized view only when the choices do not fit the card.  
    - After Cast the voter is where they were, with the same feedback as a one-tap vote, without Undo on a Final-Vote poll.  
    - A Final-Vote card keeps "After voting you may not change your vote." in view (RS5 A).  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**UA2. What happens when votes come faster than the vote floor allows?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:52 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation, the tap is accepted at once on the card and sent when the floor has passed; the server's floors do not change;  
the requirements now state it under "Decisions From The Requirements Report".  

> After each vote the server hands back a wait (`nextRefreshMs`), and `voteClient.js` refuses any vote on any poll inside it: "Please wait a moment before voting again.".  
> A visitor voting on poll after poll with one tap each will meet that message.  
> The requirements do not mention it.  

  - **Recommendation**: **the tap is accepted at once on the card and sent when the floor has passed; the server's floors do not change.**  

    [X] ➡️ **Accepted**

    - The card shows the choice as chosen straight away, and the request waits in the page for the remaining time.  
    - A later tap on the same poll before it is sent replaces it; a refusal rolls the card back and says why.  
    - "Votes are never stretched under load" and the per-visitor floors stay as `ARCHITECTURE.md` describes.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**UA3. What are the success metrics?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:52 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation, measure by steps per vote, checked by tests;  
its last-but-one measure is worded for the voting deck, since RS4 was resolved with Recommendation B;  
the requirements now state it under "Decisions From The Requirements Report".  

> The requirements say voting "needs to be made easier" and list no measure of success.  
> The site sends no analytics, so nothing is measured from real visitors.  

  - **Recommendation**: **measure by steps per vote, checked by tests.**  

    [X] ➡️ **Accepted**

    - A single-choice poll whose vote may be changed: 1 tap from the grid, no change of view.  
    - Any other votable poll whose choices fit the card: 2 taps, no change of view.  
    - No vote from the grid needs Back.  
    - After a vote, the next poll not yet voted in is 1 tap away.  
    - A grid card shows no instruction text unless it changes what the visitor can do.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**UA4. Where is "this visitor has already voted once" remembered?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:57 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation B, derive it from the account: no hint once the account has voted in any poll;  
the first-vote hint paragraph (RS3) now says the same, and no longer mentions a dismissal that is remembered;  
the requirements now state it under "Decisions From The Requirements Report".  

> The first-vote hint (RS3 A) and RS5 B need to know that the visitor has seen the hint or cast a vote.  
> The project rule is that a new cookie or browser storage key needs a Cookie Use row in `privacy.html`.  

  - **Recommendation A** _(recommended)_: **one `localStorage` key, set at the first vote or when the hint is dismissed, with its Cookie Use row.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: no server change; it also works for a guest who dismisses the hint.  
    - <u>Cons</u>: the hint returns once on each new browser.  


  - **Recommendation B**: **derive it from the account: no hint once the account has voted in any poll.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: nothing stored in the browser, and it follows the account across devices.  
    - <u>Cons</u>: the page must learn it from the server (a new field on an existing response), and a dismissal without a vote is not remembered.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

**UA5. Which pages, devices and cards does the feature cover?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:52 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation, every voting card of the home page's tabs, grid and maximized, at every width; nothing else;  
the requirements now state it under "Decisions From The Requirements Report".  

> The tester does not say which device or tab was used, and the requirements name none.  
> Voting cards appear on every home tab, in the grid and maximized, on phones and wider screens; the Search tab's cards do not vote.  

  - **Recommendation**: **every voting card of the home page's tabs, grid and maximized, at every width; nothing else.**  

    [X] ➡️ **Accepted**

    - The Search tab, closed polls, `/manage` and `/admin` are unchanged.  
    - The maximized view follows the same vote rules as the grid card, and keeps its instructions panel.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**UA6. What exactly does Undo do?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:52 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation, Undo sends the state before the tap (the earlier choice, or no vote) as an ordinary vote, while the snackbar is shown;  
the requirements now state it under "Decisions From The Requirements Report".  

> RS1 A and RS8 A offer Undo after a one-tap vote, and the requirements do not define it.  
> A first vote can only be undone by removing it, which a Dynamic-Vote poll allows; a changed vote is undone by voting the earlier choice again.  

  - **Recommendation**: **Undo sends the state before the tap (the earlier choice, or no vote) as an ordinary vote, while the snackbar is shown.**  

    [X] ➡️ **Accepted**

    - It uses the same route, floors and queue as any vote, so the vote history and the line graph record both the vote and its undo.  
    - Once the snackbar has gone, the vote is changed as any vote is: by tapping another bar, or by removing it where the card offers that.  
    - Undo is offered only on polls whose vote may be changed.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

### Needs Clarifications

**NC1. Is the guest's path part of this feature?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-09 12:52 PM  
**Notes**: Recommendation accepted in file 2026-12-09: Recommendation A, login stays out of scope; this feature only changes what a logged-in voter does, and "Log in to vote." stays on a guest's card;  
the requirements now state it under "Decisions From The Requirements Report".  

> "After they have arrived at the site to vote on just one poll" often describes a guest who followed a shared link to `/poll/<pid>`.  
> A guest cannot vote: a tap on a bar sends them to `/login`, and the choice they tapped is not carried through the login.  
> For such a visitor the login is the largest cost of the first vote, larger than anything on the card.  
> The requirements speak of clicks on the card only.  

  - **Recommendation A** _(recommended)_: **login stays out of scope; this feature only changes what a logged-in voter does, and "Log in to vote." stays on a guest's card.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: the feature stays a client-side change to the card, with no effect on the sign-in paths and their allowlist and terms rules.  
    - <u>Cons</u>: the newcomer's first vote stays expensive; it deserves its own feature.  


  - **Recommendation B**: **in scope: the poll and the tapped choice are remembered through login, and after login the visitor is back on that poll with the choice selected, not yet cast.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: it removes the newcomer's worst detour.  
    - <u>Cons</u>: it touches every sign-in method (link, code, social providers) and needs storage that survives the round trip, with its Cookie Use row.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

## 12. Requirements Report Complete Report  
  
- **Requirements Report Document:** requirements/20261209-121846-streamline-voting/requirements-report.md  
- **Requirements Document:** requirements/20261209-121846-streamline-voting/requirements.md  
- **Software Architecture Diagrams:** 5  
- **Inconsistencies:** 0  
- **Ambiguities:** 1  
- **Unspecified Aspects:** 6  
- **Needs Clarifications:** 1  
- **Research Results:** 8  
- **Breaking Changes:** 3  
- **Technical Debt items:** 5  
  
The requirements are ready for /speckit-specify.
To generate specs from the requirements document, use the `/speckit-specify` skill followed by the path (relative to the project root) to the requirements file.
At the prompt, Type:  
🟩 👉 /speckit-specify requirements/20261209-121846-streamline-voting/requirements.md  
