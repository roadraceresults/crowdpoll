# High Level Requirements

Requirements: `requirements/20261207-140613-poll-card-modal/requirements.md`  
External Files: `image.png`  
Generated: 2026-12-07 2:10 PM  

I have been working hard and tediously to try to get the Poll Card in Poll Management/Poll Adminstration section  
to fit in the viewport on a typical phone device,  
however, it is proving difficult with the site header,  
and the main Tab Bar menu always taking up space at the top.  

The header and menu must remain.  

So, the decision is to make the Admin/Management Poll Card,  
modal displayed over the main content.  

This feature applies to phone devices, and all user types. 

The top border will be aligned with the bottom border of the site header.  
This ensures that the header is always visible, and clickable.  

The dialog will first appear when a row in the zebra-striped poll list is clicked/tapped.  

The width of the dialog will be determined as it is now.

The height of the dialog will be determined dynamically according to these rules:  
- the top of the dialog will be aligned with the bottom border of the site header  
- when the non-edit card is first rendered after clicking a row of the zebra-striped poll list, its height will be just enough to fit its content without exceeding the viewport height  
- if the height dialog needs to exceed the viewport height, it will be scrollable within the viewport, i.e. the bottom border of the dialog will align with the bottom of the viewport  
- if the user clicks/taps a link to enter into edit-mode, and the numbered Step edit panel requires more height than the current dialog offers, the dialog will grow, up to the limit of the viewport height, and will become scrollable if necessary  
- each time a new numbered Step edit panel is rendered, the dialog will increase its height according to the rules above  
- the height will never decrease after the dialog has started rendering

The ways that the modal dialog can be closed are:  
- click/tap "Save"
- click/tap "Cancel"
- click/tap outside the modal dialog
- press the "Escape" key (if using a keyboard)
- click/tap the "Go Live" button 
- click/tap "Delete This Poll" or trash can icon, followed by "delete this poll" in the confirmation dialog   


The requirements below, apply to all devices and all user types:  

The numbered Step tab items will all be rendered in their clickable color,  
as "Choices (3)" is in the following screen shot.  
![alt text](image.png)  

When the settings on a step have been configured sufficiently (either in the current edit session, or previously),  
the Step number circle will have a check mark in it.  
This is currently done only after the Step has been visited in the current edit session.  

The row with the buttons: "Save", "Cancel", "Go Live" will always be rendered at the bottom of the modal dialog,  
and no nlonger at the top of the dialog. 

## Additional Requirements and Research Requests

**Instructions To The Developer**  
Enter any additional requirements or research requests under the ## Additional Requirements and Research Requests heading above.  
When you Type or Say: "Next" in the CC CLI terminal, the additional requirements and research requests will be applied to the report.  
  
You may leave these instructions here. They will be ignored when "Next" is executed.  

## 1. Overview and Scope

On a phone, the poll card on `/manage` and `/admin` opens today **inline**, in a panel under its row of the zebra-striped list.  
Above it are the fixed site header, the fixed main Tab Bar and the sticky management head (back arrow, Create New Poll, view tabs), so little height is left for the card.  
This feature lifts the card out of the list on phones and shows it as a **modal dialog** whose top meets the bottom of the site header.  
The dialog covers the Tab Bar, the management head and the list while it is open.  
The header stays visible and usable.  

Three further changes apply at **every width**, inline card and modal alike:  

- every numbered Step tab (Who, Title, Choices, View, How, When) is drawn in its clickable colour;  
- a Step circle shows ✓ once that step's settings are sufficient, whether they were set in this edit session or saved earlier;  
- the Cancel / Save / Go Live row appears only at the bottom of the card, never at the top.  

**In scope**  

- Phones (`max-width: 640px`, the breakpoint `isPhoneLayout()` and the phone sheets use), both `/manage` (`manageCard.js`, `manageList.js`) and `/admin` (`adminCard.js`, `adminList.js`), for every user type.  
- The read-only face and the edit (wizard) face of the card, in the same dialog.  
- The dialog's position, height rules, scrolling and the six ways it closes.  
- Step tab colours and check marks, and the button row's position, at every width.  

**Out of scope**  

- Wider screens keep the inline card under its row.  
- The home page's voting cards and their phone maximized view (`tabs.js`).  
- Server routes, the API and the database: this is a client-only feature, and `postman/openapi.json` does not change.  

**Code base.**  
The screenshot (`image.png`: Cancel / Save / Go Live, `<< Prev`) shows the code in `C:\crowdPoll\voting2`: VOTING-FACE-INSTRUCTIONS tweaks 251–309 and later uncommitted work.  
This worktree's branch, `poll-card-modal` (HEAD `8f771ea`), predates it: here the wizard button reads "Publish", there is no `<< Prev`, and later steps are disabled until visited.  
See NC1.  

## 2. Page Layers on a Phone — Before and After

```mermaid
flowchart TB
    subgraph Before["Before — card inline in the list"]
        direction TB
        H1["#site-header · position:fixed · z-index 41"]
        T1[".tab-bar-wrap (main Tab Bar) · fixed · z-index 40<br/>top: --fixed-chrome-height-header"]
        A1[".admin-head (back · Create New Poll · view tabs)<br/>sticky · top: --fixed-chrome-height"]
        L1["zebra-striped poll list"]
        R1["row (aria-expanded=true)"]
        C1[".admin-result-panel → .poll-admin-card<br/>(inline, full layout width)"]
        H1 --> T1 --> A1 --> L1 --> R1 --> C1
    end
    subgraph After["After — card in a modal dialog"]
        direction TB
        H2["#site-header · fixed · stays visible and usable"]
        M2["poll-card dialog<br/>top = --fixed-chrome-height-header<br/>height grows to fit, never shrinks, capped at viewport bottom"]
        S2["scrim over Tab Bar, .admin-head and list<br/>(tap = close)"]
        H2 --> M2
        M2 -.covers.-> S2
    end
    Before ~~~ After
```

## 3. Component Diagram

```mermaid
flowchart LR
    subgraph Page["/manage and /admin pages"]
        HTML["manage.html / admin.html"]
        List["manageList.js / adminList.js<br/>rows · toggleResult · openResult · guardNavigation · actDelete"]
        Card["manageCard.js / adminCard.js<br/>renderReadOnly · renderWizard · buildCircles · buildFooter"]
        Modal["NEW: phone card dialog<br/>(position, height rules, scrim, focus, close paths)"]
    end
    subgraph Shared["shared client scripts"]
        FC["fixedChrome.js<br/>--fixed-chrome-height-header"]
        PTB["pageTabBar.js (main Tab Bar)"]
        DD["discardDialog.js<br/>(Discard changes?)"]
        SB["snackbar (snackbar-m3.css)"]
    end
    subgraph CSS["stylesheets"]
        PM["phone-manage-m3.css / phone-admin-m3.css"]
        MC["manage-card-m3.css / admin-card-m3.css<br/>.wizard-step · .is-visited · .is-current"]
    end
    HTML --> List --> Card
    List -->|"phone: open in"| Modal
    Modal --> Card
    Modal --> FC
    Modal -.covers.-> PTB
    Card --> DD
    List --> SB
    Modal --> PM
    Card --> MC
```

## 4. Dialog Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> ReadOnly: tap a list row (phone)
    ReadOnly --> Editing: tap a summary link / "Next step to Go Live" / read-only Go Live
    Editing --> Editing: Next / Prev / tap a Step tab (height may grow, never shrinks)
    ReadOnly --> Closed: tap outside · Escape
    ReadOnly --> Closed: read-only "Go Live"
    ReadOnly --> DeleteConfirm: "Delete This Poll" / trash icon
    DeleteConfirm --> Closed: "Delete This Poll" (confirmed)
    DeleteConfirm --> ReadOnly: Cancel
    Editing --> Closed: Save · Go Live (on success)
    Editing --> Closed: Cancel (Discard dialog when dirty)
    Editing --> Closed: tap outside · Escape (see UA1)
    Closed --> [*]
```

## 5. Sequence — Open, Edit and Grow

```mermaid
sequenceDiagram
    actor U as User (phone)
    participant L as manageList.js
    participant D as Card dialog
    participant C as manageCard.js
    participant FC as fixedChrome.js
    U->>L: tap row
    L->>C: AdminCard.create(pid) (cached per pid)
    L->>D: open(card)
    D->>FC: read --fixed-chrome-height-header
    D->>D: top = header bottom<br/>height = min(content, viewport bottom − top)
    D-->>U: read-only face, scrollable if capped
    U->>C: tap summary link (enter edit mode)
    C->>C: requestEdit(step) → POST /edit-session
    C->>D: content changed
    D->>D: height = max(current, min(content, cap))
    U->>C: Next (new Step panel)
    C->>D: content changed
    D->>D: grow again (never shrink)
    U->>C: Save
    C->>L: refresh({focusPid, message})
    L->>D: close()
    D-->>U: list, message shown (see UA2)
```

## 6. Height Rule

```mermaid
flowchart TD
    A["Content of the card changed<br/>(first render, edit mode entered, Step panel rendered)"] --> B["cap = viewport bottom − header bottom"]
    B --> C["need = card content height"]
    C --> D{"need > current height?"}
    D -- no --> E["keep current height<br/>(never decreases)"]
    D -- yes --> F["height = min(need, cap)"]
    F --> G{"need > cap?"}
    G -- yes --> H["dialog bottom = viewport bottom<br/>content scrolls inside the dialog"]
    G -- no --> I["no scrolling"]
```

## 7. Step Tab Rendering — Before and After

```mermaid
flowchart LR
    subgraph Now["Today"]
        n1{"current?"} -- yes --> n2["ring · bold label · number"]
        n1 -- no --> n3{"visited this session?"}
        n3 -- yes --> n4["filled · ✓ · clickable"]
        n3 -- no --> n5["grey 38% · number<br/>(disabled in this branch,<br/>clickable in voting2)"]
    end
    subgraph New["Required"]
        r1{"current?"} -- yes --> r2["current style · see AM1 / UA7"]
        r1 -- no --> r3{"settings sufficient?<br/>(see AM2)"}
        r3 -- yes --> r4["clickable colour · ✓"]
        r3 -- no --> r5["clickable colour · number"]
    end
    Now ~~~ New
```

## 8. Card Layout — Button Row Position

```mermaid
flowchart TB
    subgraph Today["Edit face today (phone)"]
        t1["status banner"] --> t2["summary"] --> t3["Cancel / Save / Go Live (top, TWEAK44)"] --> t4["Step tabs"] --> t5["Step panel"] --> t6["review note"] --> t7["Cancel / Save / Go Live (bottom)"] --> t8["invitees panel (new invitation-only poll)"]
    end
    subgraph Req["Required (every width)"]
        q1["status banner"] --> q2["summary"] --> q4["Step tabs"] --> q5["Step panel"] --> q6["review note"] --> q8["invitees panel"] --> q7["Cancel / Save / Go Live — last (see AM3, UA8)"]
    end
    Today ~~~ Req
```

## 9. Assumptions

- "Phone" means the existing `max-width: 640px` breakpoint (`phone-manage-m3.css`, `isPhoneLayout()`).  
- "Poll Management/Poll Administration" means `/manage` and `/admin`, which share the card and list code in two copies.  
- "Width as it is now" means the card keeps its current phone width: the full layout width (480 or 640 CSS px, `viewportWidth.js`), with its 20px corner radius.  
- The dialog reads the header's bottom from `--fixed-chrome-height-header` (`fixedChrome.js`), which already follows the header's height as `headerFit.js` changes it.  
- One card is open at a time, as today.  
- While a card is being edited, the other rows, the view tabs, Search and Create New Poll stay disabled, as today; the scrim covers them anyway.  
- Links in the header keep `guardNavigation`: with unsaved edits, the Discard dialog asks first.  
- The Discard and Delete confirmation dialogs (`z-index:100`) open above the card dialog.  
- No server, API, database or `openapi.json` change.  
- No new cookie or browser storage key.  

## 10. Breaking Changes

- **Phone list rows no longer expand inline.**  
  A row opens a dialog instead of the `.admin-result-panel` under it.  
  `aria-expanded` on the row and the toggle-on-second-tap behaviour change on phones; `tests/client-admin-rows.test.ts` (U2/U5) asserts the inline behaviour.  
- **Save, Go Live and Cancel close the card on phones.**  
  Today the card stays open and returns to its read-only face with a status message (`loadList` `focusPid`).  
- **The top button row is removed.**  
  `buildTopFooter()` (TWEAK44, phone only in this branch; every width in voting2) goes away.  
  `tests/client-admin-wizard.test.ts` (around lines 281–300) pins the two footers and their order.  
- **Step tab colours and check marks change at every width.**  
  The `is-visited` / `is-unvisited` classes and the ✓ rule change.  
  `tests/client-admin-wizard.test.ts` (178–180, 218, 344, 363, 1396) and `tests/color-contrast.test.ts:588` pin them; `tests/phone-sheets.test.ts:407-408` pins circle sizes.  
  A new colour pairing must be added to `devScripts/COLOR-CONTRAST.md` and pass in both schemes.  
- **In this branch, later Step tabs stop being disabled** (in voting2 they already are clickable).  

## 11. Technical Debt

- **Two copies of the card and list.**  
  `manageCard.js` / `adminCard.js` (about 3,550 lines each) and `manageList.js` / `adminList.js` differ only in a few places, so every change in this feature is made twice, along with the two phone and two card stylesheets.  
- **No client tests for the `/manage` copies**: only `adminCard.js` / `adminList.js` are exercised.  
- **Hand-built modals in several places**: `DiscardDialog.ask`, `Tabs.modal`, `askToDeleteChoices`, `showInfo`.  
  The card dialog would be another; a shared modal helper (scrim, focus trap, Escape, focus return) would remove the repetition.  
- **`isPhoneLayout()` is read only at render time**, so a layout that crosses 640px while a card is open is not re-laid out (see UA5).  
- **Step progress (`wizard.visited`) lives only in memory**; a reload forgets it.  
  The new ✓ rule (AM2) should not depend on it.  
- **Branch divergence**: the code in the screenshot is in `voting2`, partly uncommitted (see NC1).  

## 12. Findings

### Inconsistencies

**IN1. "The header and menu must remain", but the dialog covers the main Tab Bar**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-07 3:56 PM  
**Notes**: Recommendation accepted by "Accept all" 2026-12-07: Recommendation, "remain" means the header and Tab Bar stay on the page;  
the open dialog covers the Tab Bar and only the header stays visible and usable;  
added to the requirements' Decisions From The Requirements Report.  

> The requirements say the header and the main Tab Bar menu must remain.  
> They also put the dialog's top at the bottom of the site header.  
> The Tab Bar is fixed directly under the header (`.tab-bar-wrap`, `top: --fixed-chrome-height-header`), so the open dialog covers it.  

  - **Recommendation**: **"remain" means the header and Tab Bar stay on the page; the open dialog covers the Tab Bar, and only the header stays visible and usable.**  

    [X] ➡️ **Accepted**

    - This is what gives the card its height, which is the purpose of the feature.  
    - The Tab Bar comes back as soon as the dialog closes.  
    - The requirements will say so beside "The header and menu must remain."  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


### Ambiguities

**AM1. What is the Step tabs' "clickable colour", and how is the current step told apart?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-07 5:44 PM  
**Notes**: Recommendation accepted in file 2026-12-07: Recommendation A, a control-colour ring and regular-weight label on every non-current step, the current step keeps its 3px ring and bold label, a sufficient step is filled with ✓;  
added to the requirements' Decisions From The Requirements Report.  

> In the screenshot, "Choices (3)" is the **current** step: a 3px control-colour ring, a bold control-colour label and its number.  
> "Who" is a visited step (filled circle, ✓); the others are grey (38%).  
> If every Step tab looks like "Choices", nothing shows which step is current except the panel title "Step 3 · Choices".  

  - **Recommendation A** _(recommended)_: **every non-current step gets a control-colour ring and a control-colour label in regular weight; the current step keeps its 3px ring and bold label; a sufficient step (AM2) is a filled control-colour circle with ✓.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: every step reads as clickable, and the current one still stands out; the grey "disabled" look goes away.  
    - <u>Cons</u>: a thinner ring and regular label are a new style to add to `COLOR-CONTRAST.md` and the tests.  


  - **Recommendation B**: **every step, current or not, is drawn exactly like "Choices" in the screenshot; the current step is shown only by `aria-current` and the panel title.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: one style, exactly as the screenshot's "Choices".  
    - <u>Cons</u>: sighted users can no longer see which step they are on from the tabs.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**



**AM2. When is a step "configured sufficiently" for its ✓?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-07 5:44 PM  
**Notes**: Recommendation accepted in file 2026-12-07: Recommendation B, a step shows ✓ whenever its settings are valid, visited or not;  
Who, View and How therefore show ✓ from the start;  
added to the requirements' Decisions From The Requirements Report.  

> There is no per-step validity function today; the ✓ follows `wizard.visited`, which a reload forgets.  
> The pieces exist: `titleIsSet` (Title), `choicesProblem` and `duplicateMessage` (Choices), `scheduleProblem` (When).  
> Who, View and How always hold valid defaults, so a validity-only rule ticks them on a brand-new poll before the user has seen them.  
> "Either in the current edit session, or previously" suggests a step counts once someone has set it, either now or in a saved draft.  

  - **Recommendation A** _(recommended)_: **a step shows ✓ when its settings are valid and it has either been visited in this edit session or been saved before (any poll that has been saved at least once).**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: an existing poll or saved draft opens with ✓ on every valid step, while a brand-new poll does not claim Who, View and How are done before the user has looked; the ✓ goes away live when a step becomes invalid (e.g. too few choices).  
    - <u>Cons</u>: it needs a "saved before" fact on the card (a draft has an id, so it is available) as well as a validity check per step.  


  - **Recommendation B**: **a step shows ✓ whenever its settings are valid, visited or not.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: the simplest rule; no memory of visits needed at all.  
    - <u>Cons</u>: a new poll opens with ✓ on Who, View and How, which reads as "done" for steps the user never saw.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**



**AM3. Is the button row pinned to the bottom of the dialog's visible area, or simply the last thing in the card?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-07 5:44 PM  
**Notes**: Recommendation accepted in file 2026-12-07: Recommendation A, the row is pinned to the bottom of the phone dialog's visible area and is the last element of the inline card on wider screens;  
added to the requirements' Decisions From The Requirements Report.  

> "Rendered at the bottom of the modal dialog" can mean always visible at the bottom edge while the content scrolls, or after all the content, reached by scrolling.  
> It applies at every width, where there is no dialog.  
> With the top row removed, a long Step panel (Choices, invitees) can push the buttons off screen when the row is merely last.  

  - **Recommendation A** _(recommended)_: **in the phone dialog the row is pinned (sticky) to the bottom of the dialog's visible area; on wider screens it is the last element of the inline card.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: Save and Cancel are always one tap away on a phone, which is what the removed top row gave; it is the usual pattern for a scrolling dialog.  
    - <u>Cons</u>: the pinned row takes about 64px of the scrolling area.  


  - **Recommendation B**: **the row is the last element of the card at every width, reached by scrolling.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: one rule, the simplest CSS.  
    - <u>Cons</u>: on a long Step panel the user must scroll to the end to Save or Cancel.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**



**AM4. Which "Go Live" button closes the dialog?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-07 3:56 PM  
**Notes**: Recommendation accepted by "Accept all" 2026-12-07: Recommendation, both Go Live buttons close the dialog once going live succeeds;  
on failure the dialog stays open with the error;  
added to the requirements' Decisions From The Requirements Report.  

> There are two: the edit face's button row, and the read-only face's "Last step: Click "Go Live"" button (`buildPublishStep`, which opens editing at Step 6 and then goes live).  
> Neither asks for confirmation.  

  - **Recommendation**: **both close the dialog once going live succeeds; on failure the dialog stays open and shows the error on the card.**  

    [X] ➡️ **Accepted**

    - The two buttons do the same thing, so they should end the same way.  
    - Keeping the dialog open on failure keeps the user's edits and the message together.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**



**AM5. Is a tap on the site header a "tap outside the dialog"?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-07 3:56 PM  
**Notes**: Recommendation accepted by "Accept all" 2026-12-07: Recommendation, "outside" means the scrim below the header only;  
a tap on the header does what it always does;  
added to the requirements' Decisions From The Requirements Report.  

> The header stays visible and clickable, and it is outside the dialog.  
> If a tap there also closed the dialog, a tap on the account menu or the logo would first close the card and then do its own thing.  

  - **Recommendation**: **"outside" means the scrim below the header only; a tap on the header does what it always does, and the dialog stays open unless that action leaves the page.**  

    [X] ➡️ **Accepted**

    - A link that leaves the page still goes through `guardNavigation`, so unsaved edits ask "Discard changes?" first.  
    - The header's own menus open above the dialog.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


### Unspecified Aspects

**UA1. What a tap outside, or Escape, does while the card is being edited**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-07 5:44 PM  
**Notes**: Recommendation accepted in file 2026-12-07: Recommendation A, in edit mode a tap outside and Escape act exactly as Cancel, with "Discard changes?" when there are edits;  
added to the requirements' Decisions From The Requirements Report.  

> Tapping outside and Escape close the dialog, but in edit mode an edit session is held on the server and the user may have unsaved edits.  
> Today Cancel asks "Discard changes?" when there are edits, then releases the session.  
> A stray tap on the scrim is easy on a phone.  

  - **Recommendation A** _(recommended)_: **in edit mode, a tap outside and Escape act exactly as Cancel: "Discard changes?" when there are edits ("Keep editing" leaves the dialog open), then the edit session is released and the dialog closes.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: the six closing ways in the requirements all work in every mode; nothing is lost without asking.  
    - <u>Cons</u>: a stray tap with no edits closes the editor, and the user has to start editing again.  


  - **Recommendation B**: **in edit mode, a tap outside does nothing; Escape acts as Cancel (with "Discard changes?" when there are edits).**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: a stray tap never interrupts editing.  
    - <u>Cons</u>: it narrows the requirement "tap outside the modal dialog" to the read-only face.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**



**UA2. Where messages go once Save, Go Live or Delete closes the dialog, and what happens when they fail**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-07 3:56 PM  
**Notes**: Recommendation accepted by "Accept all" 2026-12-07: Recommendation, on success the dialog closes, the list refreshes, the row is scrolled into view and the message shows in a snackbar;  
on failure the dialog stays open with the error;  
added to the requirements' Decisions From The Requirements Report.  

> Today the card stays open after Save or Go Live and shows a status message on its read-only face ("Saved", the new state).  
> With the dialog closed, that message has nowhere to appear.  
> The requirements also do not say what happens when the save, Go Live or delete request fails, or when the Delete confirmation is cancelled.  

  - **Recommendation**: **on success the dialog closes, the list refreshes, the poll's row is scrolled into view, and the message appears in a snackbar; on failure the dialog stays open with the error on the card, as today; cancelling the Delete confirmation leaves the dialog open.**  

    [X] ➡️ **Accepted**

    - The site already has a snackbar (`snackbar-m3.css`).  
    - The user sees the result over the list they are returned to, and nothing typed is lost when a request fails.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**



**UA3. The phone's Back button while the dialog is open**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-07 3:56 PM  
**Notes**: Recommendation accepted by "Accept all" 2026-12-07: Recommendation, opening the dialog pushes one history entry and Back closes it as a tap outside does;  
added to the requirements' Decisions From The Requirements Report.  

> Opening a card pushes no history entry today, so Back leaves `/manage` or `/admin` altogether (guarded only by `beforeunload` while there are edits).  
> On a phone a full-height dialog looks like a page of its own, and Back is the usual way to dismiss it.  
> The home page's maximized view already pushes a history entry and closes on `popstate` (`tabs.js`).  

  - **Recommendation**: **opening the dialog pushes one history entry; Back closes the dialog exactly as a tap outside does (UA1), and closing it any other way removes that entry.**  

    [X] ➡️ **Accepted**

    - It follows the maximized view's precedent.  
    - The CLAUDE.md rule "tab changes use `replaceState`, never `pushState`" is about tabs and is not affected.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**



**UA4. The other ways a card opens on a phone**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-07 3:56 PM  
**Notes**: Recommendation accepted by "Accept all" 2026-12-07: Recommendation, Create New Poll and the ?PID= deep link open the dialog on a phone;  
a one-poll list no longer opens its card automatically on a phone;  
added to the requirements' Decisions From The Requirements Report.  

> The requirements name only a row tap.  
> A card also opens from Create New Poll (a new poll, straight into Step 1), from the `?PID=<pid>` deep link (with `&edit=1` straight into editing), and automatically when a fresh list holds exactly one poll (`manageList.js:728`).  

  - **Recommendation**: **Create New Poll and the `?PID=` deep link open the card in the dialog on a phone; a list with exactly one poll no longer opens it automatically on a phone.**  

    [X] ➡️ **Accepted**

    - The first two are deliberate requests to see a card, so they get the same view as a row tap.  
    - Auto-opening a dialog over a one-poll list, e.g. after a search, would hide the list the user just asked for.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**



**UA5. The height rules when the viewport changes while the dialog is open**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-07 3:56 PM  
**Notes**: Recommendation accepted by "Accept all" 2026-12-07: Recommendation, the cap is 100dvh less the header, the keyboard does not resize the dialog, a shrinking cap shrinks the height to it, and crossing 640px moves the card between dialog and inline panel;  
added to the requirements' Decisions From The Requirements Report.  

> "Viewport height" changes while a card is open: the phone's browser toolbar slides in and out, the on-screen keyboard opens over a text field, and the phone may be rotated.  
> A rotation can also cross the 640px breakpoint, which `isPhoneLayout()` reads only at render time.  
> "The height will never decrease" cannot hold if the cap itself becomes smaller.  

  - **Recommendation**: **the cap is the dynamic viewport (`100dvh`) less the header; the on-screen keyboard does not resize the dialog (the focused field scrolls into view inside it); when the cap shrinks (rotation, header height), the height shrinks to the new cap only; when the layout crosses 640px, the open card moves between the dialog and the inline panel, keeping its state.**  

    [X] ➡️ **Accepted**

    - "Never decreases" then holds for content changes, which is what the requirement is about: the dialog does not jump as steps change.  
    - Ignoring the keyboard avoids the dialog jumping each time a field is focused.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**



**UA6. Dialog semantics: scrim, background scrolling, focus and the list row**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-07 3:56 PM  
**Notes**: Recommendation accepted by "Accept all" 2026-12-07: Recommendation, a hand-built role="dialog" aria-modal element above a scrim starting at the header's bottom, no background scroll, focus in and back to the row;  
added to the requirements' Decisions From The Requirements Report.  

> The requirements do not say whether the page behind is dimmed or scrollable, where keyboard focus goes, or what the tapped row shows.  
> The native `<dialog>` with `showModal()` would make the header inert, which contradicts "the header is always visible, and clickable".  
> The site's other modals are hand-built (`.modal-backdrop`, `DiscardDialog.ask`).  

  - **Recommendation**: **a hand-built `role="dialog"` `aria-modal="true"` element labelled by the poll title, above a scrim that starts at the header's bottom; the page behind does not scroll; focus moves into the dialog on open, Tab cycles within the dialog and the header, and focus returns to the row on close; the row keeps its "open" highlight while its card is shown.**  

    [X] ➡️ **Accepted**

    - It keeps the header usable, matches the site's existing dialogs, and keeps the user's place in the list.  
    - The scrim's colour reuses `tabs-modal-m3.css`'s token, so no new colour pair is needed.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**



**UA7. What the current step's circle shows once its settings are sufficient**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-07 3:56 PM  
**Notes**: Recommendation accepted by "Accept all" 2026-12-07: Recommendation, the current step keeps its number inside its ring, and its check mark appears once the user moves on;  
added to the requirements' Decisions From The Requirements Report.  

> Today the current step always shows its number inside a ring, never ✓.  
> The new rule ticks sufficient steps, but does not say whether that includes the one being edited.  

  - **Recommendation**: **the current step keeps its number inside its ring; its ✓ appears when the user moves to another step.**  

    [X] ➡️ **Accepted**

    - The ring and number keep "you are here" clear, as today.  
    - A ✓ flickering on and off while the user types (e.g. a title cleared and retyped) would distract.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**



**UA8. The invitees panel and the review note relative to the bottom button row**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-07 3:56 PM  
**Notes**: Recommendation accepted by "Accept all" 2026-12-07: Recommendation, the invitees panel moves above the button row, the review note stays directly above it, and the row is always last;  
added to the requirements' Decisions From The Requirements Report.  

> While a new invitation-only poll is being set up, the invitees panel is drawn **after** the bottom button row.  
> The note "Saving sends your poll to be reviewed again." sits just above it.  
> "The row will always be rendered at the bottom" does not say where these go.  

  - **Recommendation**: **the invitees panel moves above the button row; the review note stays directly above the row; the row is always the last thing in the card.**  

    [X] ➡️ **Accepted**

    - The note explains what Save will do, so it belongs beside it.  
    - With the row last, AM3's pinned row never hides content below it.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


### Needs Clarifications

**NC1. Which code base is this feature built on?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-07 5:44 PM  
**Notes**: Recommendation accepted in file 2026-12-07: Recommendation A, build on voting2 once its tweaks are committed and pushed, re-creating poll-card-modal from origin/voting2;  
added to the requirements' Decisions From The Requirements Report.  

> This branch, `poll-card-modal` (HEAD `8f771ea`), says "Publish", has no `<< Prev`, and disables Step tabs until visited.  
> The screenshot and the words "Go Live" match `voting2`: tweaks 251–300 are on `origin/voting2` (`471bc80`), and tweaks 301–309 (`2ae8a6f`) and later work (e.g. TWEAK331, Go Live without visiting every step) exist only in the local `C:\crowdPoll\voting2` worktree, partly uncommitted.  
> In `voting2` the top button row is drawn at every width, and Step tabs are already never disabled.  

  - **Recommendation A** _(recommended)_: **build on `voting2` once its VOTING-FACE-INSTRUCTIONS tweaks are committed and pushed; `poll-card-modal` is re-created from that `origin/voting2`.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: the requirements, the screenshot and the code agree ("Go Live", `<< Prev`, clickable steps); no merge of two rewrites of the same 3,500-line files later.  
    - <u>Cons</u>: this feature waits until the `voting2` tweaks are committed and pushed.  


  - **Recommendation B**: **build on this branch as it is, reading "Go Live" as today's "Publish", and merge with `voting2` later.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: work can start now.  
    - <u>Cons</u>: both branches rewrite `buildCircles`, the footers and `renderWizard` in all four card and list files, so the merge would be large and error-prone.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**



## 13. Requirements Report Complete Report  
  
- **Requirements Report Document:** requirements/20261207-140613-poll-card-modal/requirements-report.md  
- **Requirements Document:** requirements/new-20261207-133220/requirements.md → requirements/20261207-140613-poll-card-modal/requirements.md  
- **Software Architecture Diagrams:** 7  
- **Inconsistencies:** 1  
- **Ambiguities:** 5  
- **Unspecified Aspects:** 8  
- **Needs Clarifications:** 1  
- **Research Results:** 0  
- **Breaking Changes:** 5  
- **Technical Debt items:** 6  
  
The requirements are ready for /speckit-specify.  
To generate specs from the requirements document, use the `/speckit-specify` skill followed by the path (relative to the project root) to the requirements file.  
At the prompt, Type:  
🟩 👉 /speckit-specify requirements/20261207-140613-poll-card-modal/requirements.md  
