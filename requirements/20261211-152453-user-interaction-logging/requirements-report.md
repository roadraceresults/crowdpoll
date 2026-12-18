# High Level Requirements

Requirements: `requirements/20261211-152453-user-interaction-logging/requirements.md`  
External Files: none  
Generated: 2026-12-11 3:26 PM  

# Initial High-Level Requirements

While beta testing CrowdPoll,  
we are usually not able to actually watch a user interact with the site for the first time.  

We rely on their feedbac which is very valuable,  
however, it would be even more valuable to know how they actually interacted with the site,     
especially for the main priorities of the site:  
1. Easy and frequent Voting
2. Simple and intuitive Poll Creation

The requirements of this feature is to implement a verbose logging system that captures detailed user interactions with the site, including but not limited to:  
- Page visits and navigation paths  
- Clicks on voting buttons  
- Poll creation steps and inputs  
- Time spent on each page or section  
- Errors encountered during interactions

Privacy isn't a concern since this will only be used for selected testers. 
They will be told that they are being tracked.  
They only become a selected tester if they agree.  
These are family members.  
We don't want to have an actual opt-in dialog since then they wouldn't be actually experiencing the site as an eventual "real" user would.  

The logging system will be turned on using an environment variable that defaults to false:  
ENV_VERBOSE_TEST_LOGGING

To be even more sure that it doesn't get into production after beta testing,  
one of the Admins:  
ENV_ADMINS   
will need to go to the Site Settings page and manually turn on the logging system,  
even if  
ENV_VERBOSE_TEST_LOGGING is set to true.   

Clearly, the setting on Site Settings is only shown to one of users specified in ENV_ADMINS.  

The verbose logging will not be written to the console.  

## RESEARCH ITEM ##
Where should the logging be stored?  
Pros and cons of options.  

--------------------------

## RESEARCH ITEM ##
What should be logged to clearly understand user interactions and behavior on the site?  
Is there accepted best practice for logging user interactions on web applications during testing?  

--------------------------------

## RESEARCH ITEM ##
Is there a knopwn way to even visulaize user interactions on web applications during testing?  

-----------------------------------

## Additional Requirements and Research Requests

**Instructions To The Developer**  
Enter any additional requirements or research requests under the ## Additional Requirements and Research Requests heading above.  
When you Type or Say: "Next" in the CC CLI terminal, the additional requirements and research requests will be applied to the report.  
  
You may leave these instructions here. They will be ignored when "Next" is executed.  

✅ Applied 2026-12-11 3:52 PM: 1 requirement added to requirements.md (findings IN1, AM6, AM7, UA5, UA6); 1 research request (RS4).  
✅ Applied 2026-12-11 5:47 PM: 1 research request, the question about RS1 and files in production (RS5).  
✅ Applied 2026-12-14 11:43 AM: 1 requirement added to requirements.md, with a request to reword findings; RS1, RS2 and RS5 reworded for JSONL files and rrweb playback; RS4 reopened and reworded; no new findings.  

## 1. Overview and Scope

The feature records what selected beta testers do on the site, so the developers can see a first visit they could not watch.  
It serves the site's two priorities: easy and frequent voting, and simple poll creation.  

**In scope, as the requirements state it**

- Recording page visits and navigation paths, clicks on voting buttons, poll creation steps and inputs, time spent on each page or section, and errors.  
- A setting `ENV_VERBOSE_TEST_LOGGING`, default `false`.  
- A second switch on the Site Settings page, shown only to an account listed in `ENV_ADMINS`, which must also be on.  
- No opt-in dialog: testers agree beforehand, outside the site.  
- Nothing of the recording is written to the console.  

**Not yet decided by the requirements** (each is a finding in section 10)

- Who counts as a selected tester, and how the site knows (NC1).  
- Where the recording is stored (RS1), what exactly is recorded (RS2), and how it is looked at afterwards (RS3).  
- What the public privacy statement says while this exists (NC2).  

**What the codebase has today**

- No recording of interactions: there is no analytics code, no events table, and no browser script that reports clicks.  
- "Site Settings" (`/settings`, `settings.html`, `settingsCard.js`) is a per-account page with one control, the Color Scheme;  
  there is no site-wide setting stored anywhere, every site-wide value is an `ENV_*` variable.  
- Administrators are recognized by `isAdminEmail` (`src/polls/service.ts`) from `ENV_ADMINS`.  
- Server logs are `console.log` lines, which DigitalOcean shows live and does not keep.  
- `privacy.html` section 7 says: "We do not record which pages you look at."  
- A page makes no third-party request (project invariant), which rules out hosted analytics services.  

## 2. Where the Recording Flows

Redrawn 2026-12-16 for rrweb, JSONL files and playback on a development machine.  
The recorder runs in the tester's browser, because clicks and time spent are visible only there.  
The store shown is the recommended one, private objects in Spaces (RS1 A, still open); the rest follows accepted findings, apart from the markers (AM7 A, still open).  
There is no database, no administrator's switch and no viewer on the site.  

```mermaid
flowchart LR
    subgraph Build["npm run build"]
        FLAG{"ENV_VERBOSE_TEST_LOGGING<br/>true?"}
    end
    subgraph Browser["Tester's browser"]
        UI["Pages, tabs, poll cards,<br/>create-poll form"]
        REC["Recorder + rrweb<br/>(own files)"]
        UI -- "page snapshot and changes,<br/>pointer, clicks, input, errors" --> REC
    end
    subgraph Server["web instance (any of the fleet)"]
        ME["GET /api/me"]
        ING["Recording route<br/>(mounted only when the variable is true)"]
        GATE{"caller listed in<br/>ENV_TEST_LOGGING_EMAILS?"}
        ING --> GATE
    end
    subgraph Dev["Development machine"]
        SCRIPT["Dev script"]
        LOCAL[(".recordings/ folder")]
        PLAY["Local page with<br/>rrweb-player"]
        SCRIPT -- "saves" --> LOCAL
        LOCAL -- "one visit, parts joined" --> PLAY
    end
    SPACES[("Spaces, private<br/>recordings/.../*.jsonl")]

    FLAG -- "yes: adds files and script tag" --> REC
    FLAG -- "no: nothing is added" --> NONE["pages without<br/>recording code"]
    ME -- "recording field,<br/>testers only" --> REC
    REC -- "batches, every few seconds<br/>and on page hide" --> ING
    GATE -- "yes: one JSONL object per batch" --> SPACES
    GATE -- "no" --> DROP["nothing stored"]
    SPACES -- "lists and downloads,<br/>with the Spaces keys" --> SCRIPT
```

A server built and run locally with the variable on writes the same JSONL files straight into `.recordings/` (RS4 A, still open).  

## 3. When Recording Happens

Redrawn 2026-12-16: the administrator's switch is withdrawn (IN1).  
Two things decide whether a visitor is recorded: the build, and the list of testers.  
The names of the states are this report's, not the requirements'.  

```mermaid
stateDiagram-v2
    [*] --> BuiltOut
    BuiltOut: Built out (default)
    BuiltOut: variable false or unset
    BuiltOut: no recording code in the pages, route answers 404

    Mismatch: Mismatch
    Mismatch: server variable true over a build made with false
    Mismatch: one log line at start-up, nothing recorded

    state "Built in, variable true for build and server" as BuiltIn {
        [*] --> NotRecording
        NotRecording: Not recording
        NotRecording: logged out, or not a listed tester
        Recording: Recording
        Recording: logged in as a listed tester
        NotRecording --> Recording: a listed tester logs in
        Recording --> NotRecording: the tester logs out
    }

    BuiltOut --> BuiltIn: build and deploy with true
    BuiltIn --> BuiltOut: build and deploy with false
    BuiltOut --> Mismatch: restart with true, no new build
    Mismatch --> BuiltIn: build and deploy with true
    Mismatch --> BuiltOut: restart with false
```

## 4. Sequence — One Recorded Visit, Then Its Playback

Redrawn 2026-12-16 with the same changes as sections 2 and 3.  

```mermaid
sequenceDiagram
    actor T as Tester (logged in)
    participant P as Page + recorder
    participant S as web instance
    participant F as Spaces (private)
    actor D as Developer
    participant L as Dev script + rrweb-player

    T->>P: opens a page
    P->>S: GET /api/me
    S-->>P: me, with the recording field
    Note over P: rrweb starts with a full snapshot, no visible sign
    T->>P: taps a choice, changes tab, types a poll title
    P->>P: queue rrweb events in memory
    loop every few seconds
        P->>S: batch of events
        S->>S: check the caller is a listed tester
        S->>F: write one JSONL object, with account and server time
    end
    T->>P: hides or leaves the page
    P->>S: sendBeacon (last batch)
    S->>F: write the last object
    Note over P,S: a failed send is dropped, the tester never sees it

    D->>L: choose a tester's visit
    L->>F: list and download its objects
    F-->>L: JSONL parts
    L->>L: join the parts in order into .recordings/
    L-->>D: replay in a local page
```

## 5. Data — The Recording Files

Redrawn 2026-12-16: these are files and the lines in them, not database tables; no table or migration is added (RS5, still open).  
The shape follows RS1 A, RS2 and AM7 A, all still open; it is a sketch for `/speckit-plan`, not a format definition.  

```mermaid
erDiagram
    TESTER ||--o{ VISIT : "makes"
    VISIT ||--|{ JSONL_OBJECT : "is stored as"
    JSONL_OBJECT ||--|{ LINE : "holds, one event per line"
    TESTER {
        string email "listed in ENV_TEST_LOGGING_EMAILS"
        string account "first part of the file name"
    }
    VISIT {
        string visit "one per page load, second part of the name"
    }
    JSONL_OBJECT {
        string name "recordings/account/visit/sequence.jsonl"
        int sequence "order of the batches in the visit"
        date written "removed after 90 days"
    }
    LINE {
        json context "first line of a visit only"
        json event "an rrweb event, with its time"
        json marker "an rrweb custom event, e.g. vote accepted"
    }
```

A line is one of the three kinds shown: the visit's opening context, an rrweb event, or a named marker.  

## 6. Research Results

The requirements ask for three pieces of research.  
Each result below is a finding: its recommendation becomes a requirement when accepted.  
Facts the research could not confirm are named as such.  

### 6.1 Where on the server are the recordings stored?

**RS1. Where on the server are the rrweb recordings (JSONL) stored?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-17 4:45 AM  
**Notes**: Recommendation accepted in file 2026-12-17: Recommendation A, private objects in Spaces, `recordings/<account>/<visit>/<sequence>.jsonl`, one object per batch received;  
the requirements now say so under "Decisions From The Requirements Report".  

> The requirements now say the recordings are stored on the server in JSONL format, then downloaded to a development machine for playback with rrweb.  
> Reworded 2026-12-14 at the developer's request: the earlier question compared PostgreSQL, Spaces and an analytics product, and those options are withdrawn.  
> Sources: the codebase; [rrweb guide](https://github.com/rrweb-io/rrweb/blob/main/guide.md); [DigitalOcean — App Platform storage](https://docs.digitalocean.com/products/app-platform/how-to/store-data/) (cited from memory, not opened during this research).  
> An rrweb recording is a sequence of JSON events, so one event per line is JSONL with nothing to convert.  
> "The server" can be two places in this deployment.  
> **Spaces** is the file store the deployment already has; an object there cannot be appended to, so each batch the server receives becomes its own small JSONL object.  
> **The instance's own disk** can be appended to, but it is lost on every deploy and restart, and each instance of the autoscaled fleet has its own.  
> Not confirmed: whether the existing bucket's objects are all publicly readable through the CDN; recordings must not be.  

  - **Recommendation A** _(recommended)_: **private objects in Spaces, `recordings/<account>/<visit>/<sequence>.jsonl`, one object per batch received; the dev script downloads a visit's objects and joins them, in order, into one JSONL file.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: the recordings survive deploys and restarts, and every instance writes to the same place.  
    - <u>Pros</u>: the site needs no route for downloading: the dev script reads Spaces with the developers' keys.  
    - <u>Cons</u>: a visit is many small objects until it is downloaded and joined.  
    - <u>Cons</u>: the objects must be private; whether that is a private ACL in the existing bucket or a bucket of their own is settled in `/speckit-plan`.  
    - A build with the feature on but no `ENV_SPACES_*` settings in production stops at start-up with a `ConfigError`, instead of writing to the instance's disk.  


  - **Recommendation B**: **the instance's own disk: one `<visit>.jsonl` file per visit, appended to as batches arrive, and an administrator-only route from which the dev script downloads.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: it is literally a file on the server, and appending is the simplest possible write.  
    - <u>Cons</u>: every deploy and restart deletes whatever was not downloaded yet, and deploys are frequent during a beta.  
    - <u>Cons</u>: with more than one instance, a visit's lines are split between disks, and a download reaches only the instance that answers.  
    - <u>Cons</u>: it adds a download route to the production code, which the build-time design otherwise avoids.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

### 6.2 What should be logged, and is there an accepted best practice?

**RS2. What does the rrweb recording hold, and what is added to it?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-17 4:45 AM  
**Notes**: Recommendation accepted in file 2026-12-17: Recommendation, one opening line of context per visit, then rrweb's events unfiltered, plus the markers of AM7;  
the requirements now say so under "Decisions From The Requirements Report".  

> The requirements ask what should be logged, and whether there is an accepted best practice; they now also say rrweb is used and the result is a JSONL file played back locally.  
> Reworded 2026-12-14 at the developer's request: the earlier recommendation was a list of some thirty named events stored as rows.  
> Sources: [rrweb guide](https://github.com/rrweb-io/rrweb/blob/main/guide.md), [Segment — tracking plan best practices](https://www.twilio.com/docs/segment/protocols/tracking-plan/best-practices), [Springer 2017 — deriving logged events from a task model](https://dx.doi.org/10.1007/978-3-319-67687-6_9), [Springer 2019 — comparison of interaction logging tools](https://link.springer.com/chapter/10.1007/978-3-030-23560-4_17).  
> rrweb records by itself: a full snapshot of the page, then every change to it, pointer movement and clicks, scrolling, resizing and input (subject to the masking of UA6), each with its time.  
> Page visits, clicks on voting buttons, poll creation steps and inputs, and time spent are therefore all in the recording without being named.  
> What a replay does not show: a request that failed silently, a script error, which account and which build it was.  
> The practice the sources agree on still applies to what is added: a small, fixed set of named events chosen from the tasks studied (vote, create a poll), named consistently, with values in properties.  
> A recording shows what happened, not why, so it complements the testers' feedback.  

  - **Recommendation**: **each visit's JSONL holds one opening line of context, then rrweb's events unfiltered, one per line; the only additions are the named markers that AM7 decides, written as rrweb custom events in the same lines.**  

    [X] ➡️ **Accepted**

    - **Opening line**: account, visit id, start time, page address (without any token), user agent, viewport size, touch or pointer, color scheme and build version.  
    - **A visit is one page load**: rrweb starts with a fresh snapshot on each page, so each page load is its own visit and file; the dev script orders a tester's visits by time, so a path across pages plays in sequence.  
    - Nothing is derived, counted or stored separately on the server: time on task, rage clicks and dead clicks are judged by watching.  
    - No recording option is switched off to save space until real visits have been measured.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

### 6.3 Is there a known way to visualize user interactions?

**RS3. How can the recorded interactions be visualized?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 4:55 PM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation B, session replay with rrweb, committed under `src/public/`;  
the requirements now say so under "Decisions From The Requirements Report";  
the option's administrator-only playback page is not carried over, because UA5, accepted in the same pass, makes playback a development tool.  

> The requirements ask whether there is a known way to visualize user interactions during testing.  
> Sources: [rrweb guide](https://github.com/rrweb-io/rrweb/blob/main/guide.md), [rrweb-player](https://www.npmjs.com/package/rrweb-player), [PostHog — open source session replay tools compared](https://posthog.com/blog/best-open-source-session-replay-tools), [OpenReplay — open source session replay tools](https://blog.openreplay.com/open-source-session-replay-tools/), [Sentry — session replay privacy](https://docs.sentry.io/platforms/javascript/session-replay/privacy/).  
> Yes; there are four established forms.  
> **Session replay** records every change to the page and plays it back like a video; the open-source library is rrweb (MIT), which Sentry, PostHog and Highlight build on, with `rrweb-player` for playback and input masking on by default.  
> **Session timeline**: one visit's events on a time axis, with the time spent between them.  
> **Funnel**: how many visits reached each step of a task, and where they stopped.  
> **Path diagram** (Sankey): which page or tab followed which; and **heatmap**: where on a page the clicks landed.  
> The comparisons found are vendor-written; OpenReplay is the complete self-hosted product, and PostHog's own guide discourages self-hosting it.  
> Not confirmed: how large an rrweb recording of a CrowdPoll visit is; it depends on how much the page changes, and the live-updating cards change often.  

  - **Recommendation A** _(recommended)_: **an administrator-only "Tester Sessions" page: a list of visits, a timeline for each, and a funnel for voting and for poll creation; plus a download of the events as CSV.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: it answers the questions asked (paths, clicks, steps, time, errors) from the events of RS2, with no new library.  
    - <u>Pros</u>: the data is small and fits the PostgreSQL table of RS1 A.  
    - <u>Cons</u>: it is a reading of events, not a picture of the screen: what the tester saw must be inferred.  


  - **Recommendation B**: **session replay with rrweb, committed under `src/public/`, played back on an administrator-only page; the named events of RS2 are kept beside it.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: it is the nearest thing to watching the tester, which is what the requirements miss.  
    - <u>Cons</u>: two new client libraries (recorder and player) go through the build and its obfuscation step, and need exact-version pinning.  
    - <u>Cons</u>: recordings are far larger than events, of unconfirmed size, and would call for object storage (RS1 B) beside the table.  
    - <u>Cons</u>: it captures everything on screen, including other people's polls and the tester's email address on the Profile page.  


  - **Recommendation C**: **no viewer: the developers query the table with SQL.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the least to build.  
    - <u>Cons</u>: production database access for every look, and a row list is hard to read as a visit.  


  - **Developer Resolution D**:  

    [ ] ➡️ **Not Accepted**

### 6.4 Where would the data be stored locally, in the absence of Spaces?

**RS4. Where are the JSONL recordings kept on a development machine, where there is no Spaces?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-17 4:45 AM  
**Notes**: Recommendation accepted in file 2026-12-17: Recommendation A, one git-ignored `.recordings/` folder with the server's own names, for downloaded and locally recorded visits alike;  
the requirements now say so under "Decisions From The Requirements Report", in place of the note that it was reopened.  

> The additional requirements ask for a proposal: the feature need not exist in local development, but something may be needed locally to test the system itself, and Spaces is absent there.  
> Reopened and reworded 2026-12-14 at the developer's request: Recommendation A had been accepted on 2026-12-11 with `.json` chunk files, before the requirements said JSONL and download for local playback.  
> Sources: the codebase; [rrweb guide](https://github.com/rrweb-io/rrweb/blob/main/guide.md).  
> Development has PostgreSQL only: with the `ENV_SPACES_*` settings unset, TRENDING is served from the instance and avatars fall back to the default picture.  
> Development serves `src/public/` as it is, and only the production build transforms the client files; a build-time feature is therefore absent locally unless the build is run.  
> The development machine now needs a place for recordings in any case: it is where the visits downloaded from the server are put for playback.  

  - **Recommendation A** _(recommended)_: **one git-ignored folder, `.recordings/`, with the server's own names under it (`<account>/<visit>/<sequence>.jsonl`): the dev script downloads production visits into it, a locally built server with the feature on writes into it directly, and the player reads only from it.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: one layout and one reader, wherever the recording was made; recording and playback can be tried end to end on one machine.  
    - <u>Pros</u>: no new service and no migration; deleting the folder removes everything.  
    - <u>Pros</u>: the server's "recording store" has two small implementations, chosen by whether the `ENV_SPACES_*` settings are present, as the rest of the code already does.  
    - <u>Cons</u>: the folder implementation runs only when a developer builds locally with the variable on; it is refused when `NODE_ENV` is production (unless RS1 B is chosen).  


  - **Recommendation B**: **a PostgreSQL table holding the lines, used locally only.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: PostgreSQL is always there in development.  
    - <u>Cons</u>: a migration and a table that production never uses, and the player would still need files written out of it.  


  - **Recommendation C**: **a local S3-compatible server (MinIO) in place of Spaces.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the production code path is exercised unchanged.  
    - <u>Cons</u>: a second local service, against "development needs PostgreSQL only".  


  - **Developer Resolution D**:  

    [ ] ➡️ **Not Accepted**

### 6.5 Is any database involved?

**RS5. Is any database involved in storing or finding the rrweb recordings?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-17 4:45 AM  
**Notes**: Recommendation accepted in file 2026-12-17: Recommendation, no database, with recordings found, kept and deleted by name;  
the requirements now say so under "Decisions From The Requirements Report".  

> The developer asked why RS1 recommended PostgreSQL once rrweb was chosen, and whether files downloaded to the development machine are not the better way.  
> Reworded 2026-12-14 at the developer's request, now that the requirements say JSONL files downloaded for local playback; where the files are on the server is RS1's question.  
> Sources: the codebase; [rrweb guide](https://github.com/rrweb-io/rrweb/blob/main/guide.md).  
> PostgreSQL was recommended when the data was small named events that a viewer on the site would query.  
> With rrweb, a player on the development machine (UA5) and no viewer on the site, nothing is ever queried on the server.  
> The file's name can carry everything needed to find a recording: the account, the visit and the order of its parts.  

  - **Recommendation**: **no database: no table, index row or migration; the dev script finds recordings by listing names, and retention and deletion work on names.**  

    [X] ➡️ **Accepted**

    - Listing a tester's visits is listing the names under that account.  
    - The 90 days of UA4 and the deletion with an account remove files by name and age.  
    - The opening line of each visit (RS2) holds the context a table row would have held.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**


## 7. Assumptions

- "Verbose logging" is a new facility of its own; the existing `console.log` server lines are unchanged.  
- The tester sees no sign of the recording: no banner, indicator or dialog, as the requirements ask.  
- Recording never changes what the tester experiences: a failed or slow send is dropped silently, and nothing waits for it.  
- `ENV_VERBOSE_TEST_LOGGING` is a boolean validated by `loadConfig` like every other setting, joins `.claude/rules/environment.md`, the launch templates and `infra/`, and is read once at start-up, so changing it takes a redeploy.  
- Who is an administrator stays decided by `isAdminEmail`; a delegated permission does not show the switch.  
- The login email field, the verification code and any token are never recorded, whatever else is (project invariant: logs never carry a full email address, link or token).  
- The recorder keeps its queue in page memory only, so no cookie or browser storage key is added.  
- No success metric is stated; the feature succeeds when a developer can reconstruct a tester's first visit, step by step, without having watched it.  

## 8. Breaking Changes

These follow from the requirements and the recommended options, and apply only as far as those are accepted.  

- **`privacy.html` section 7 becomes untrue for testers** ("We do not record which pages you look at"), as does "No analytics" in the summary, unless reworded (NC2).  
- **Site Settings gains its first site-wide control**: the page is per-account today, so `GET /api/me` (or a new route) must tell an administrator's page the switch's state, and `postman/openapi.json` follows.  
- **A first site-wide stored setting**: a new table and migration (UA1), where every site-wide value has been an `ENV_*` variable until now.  
- **A new `/api/*` route** for the events must be placed deliberately with respect to the terms gate.  
- **A new top-level client file** (the recorder) goes through the build; `m3-assets.test.ts` and the page script lists change.  
- **A new `ENV_*` setting**: the environment table, the `.example` launch templates and Terraform change.  

## 9. Technical Debt

- Client behaviour is spread over 43 top-level scripts with no shared event bus: each place that should report an event (card, tabs, deck, create-poll form, `VoteClient`) must call the recorder itself, or the recorder must listen at the document and infer meaning from the DOM.  
- Interactive elements carry no stable names for reporting; visible labels and ids vary, and the build must not make a script depend on its own internal names.  
- "Site Settings" names a per-account page; a site-wide administrator switch there blurs the two meanings, and the Admin area is a separate page.  
- There is no site-wide settings store or cache key; the switch is the first, and every instance must agree on it within seconds.  
- `pollCard.js` already holds faces, ballot, floats and the maximized view in one closure; reporting from inside it adds to that.  

## 10. Findings

### Inconsistencies

**IN1. An administrator's switch on Site Settings, or environment variables only?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 4:55 PM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation, the additional requirement replaces the earlier one, with no switch and no change to Site Settings;  
the requirements now mark the administrator's paragraphs as withdrawn and state the decision under "Decisions From The Requirements Report".  

> The initial requirements say an administrator "will need to go to the Site Settings page and manually turn on the logging system, even if `ENV_VERBOSE_TEST_LOGGING` is set to true".  
> The additional requirements say the feature is to be "a build-time feature, controlled entirely by environment variables".  
> Both cannot hold.  
> The switch was there to be sure the recording does not reach production after the beta; a build that leaves the recording code out altogether gives that assurance more strongly.  

  - **Recommendation**: **the additional requirement replaces the earlier one: there is no switch and no change to Site Settings; the feature is on only in a build made with `ENV_VERBOSE_TEST_LOGGING=true`.**  

    [X] ➡️ **Accepted**

    - The requirements' paragraphs about the administrator and Site Settings are marked as withdrawn.  
    - UA1 and UA2 then have nothing left to decide; write "withdrawn by IN1" under their Developer Resolution and accept that.  
    - Sections 2 to 5 of this report showed the switch and a PostgreSQL store when this was accepted; they were redrawn on 2026-12-16 without them.  
    - The Breaking Changes about Site Settings and a first site-wide stored setting no longer apply.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

### Ambiguities

**AM1. Is the "logging system" in the browser, on the server, or both?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 4:55 PM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation, a recorder script in the browser sends batches to a new endpoint, and the server only checks, stamps and stores;  
the requirements now say so under "Decisions From The Requirements Report";  
"the gates" are now the variable and the tester list, since IN1 withdrew the switch.  

> The requirements call it a "verbose logging system", which usually means server log lines.  
> Clicks, time spent and navigation inside a page happen in the browser and never reach the server today.  

  - **Recommendation**: **a recorder script in the browser captures the interactions and sends them in batches to a new endpoint; the server only checks the gates, adds its own time and the account, and stores them.**  

    [X] ➡️ **Accepted**

    - The server records no request log of its own for this feature: the browser's events already say which calls were made and how they ended.  
    - Batches are sent every few seconds and when the page is hidden or left (`sendBeacon`), capped in size and rate; a failed send is dropped.  
    - The recorder is told to start by a field on `GET /api/me`, present only for a tester while recording is on, so no other visitor's page sends anything.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**AM2. Does "Poll creation steps and inputs" include the text the tester types?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 4:55 PM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation A, the text of the poll's own fields is recorded;  
the requirements now say so under "Decisions From The Requirements Report";  
with rrweb (RS3 B) the text is seen as typed, and invitation email addresses are left out by masking (UA6).  

> "Inputs" may mean which fields were used, or the words typed into them.  
> The words show hesitation and rewording, which is what watching would show; they are also the tester's own writing.  

  - **Recommendation A** _(recommended)_: **record the text of the poll's own fields (title, choices, notes, options chosen), as it stands each time the tester leaves a field; never keystroke by keystroke.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: it shows what was tried and changed, and the requirements say privacy is not a concern for these testers.  
    - <u>Pros</u>: most of this text becomes a poll anyway.  
    - <u>Cons</u>: abandoned drafts and invitation email addresses typed into a poll's fields would be kept; invitation addresses are therefore recorded as a count only.  


  - **Recommendation B**: **record only which field changed and how long its text is.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: nothing personal is stored.  
    - <u>Cons</u>: it cannot show what confused the tester in a field, only that they returned to it.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

**AM3. What is a "page or section" for time spent?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 4:55 PM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation, a section is the page, the home tab, a poll card and its face, and the create-poll form, with time counted only while visible and 60 seconds without interaction shown as idle;  
the requirements now say so under "Decisions From The Requirements Report".  

> Much of the site happens without a page load: home tabs, a card's faces, the maximized card, the voting deck.  
> "Time spent" also depends on whether a hidden browser tab or an idle tester counts.  

  - **Recommendation**: **a section is, from widest to narrowest: the page (path), the home tab, an open or maximized poll card and its face, and the create-poll form; time counts only while the page is visible, and a gap of 60 seconds with no interaction is shown as idle.**  

    [X] ➡️ **Accepted**

    - Durations are computed when viewing, from the enter, leave, hidden and shown events of RS2; none is stored.  
    - Idle time is displayed, not removed: a long pause before the first vote is itself a finding.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**AM4. Which "errors encountered" are recorded?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 4:55 PM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation, all three kinds of error, as separate events;  
the requirements now list `message_shown`, `request_failed` and `script_error` under "Decisions From The Requirements Report".  

> An error may be a message the site shows the tester, a request the server refuses, or a script failure the tester never sees.  

  - **Recommendation**: **all three, as separate events.**  

    [X] ➡️ **Accepted**

    - `message_shown`: any error, refusal or validation text put in front of the tester, with its wording and where it appeared.  
    - `request_failed`: an API call that ended in 4xx, 5xx, a timeout or no network, with its method, route and status; never its body.  
    - `script_error`: an uncaught exception or rejected promise, with its message and position.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**AM5. Which console is meant by "will not be written to the console"?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 4:55 PM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation, neither console ever carries a recorded event;  
the requirements now say so under "Decisions From The Requirements Report";  
the line written "when the switch changes" is not carried over, since IN1 withdrew the switch.  

> There are two: the browser's developer console, and the server's standard output, which DigitalOcean shows live.  

  - **Recommendation**: **neither console ever carries a recorded event; the server still writes one ordinary line when the switch changes and one at start-up stating whether the facility is available.**  

    [X] ➡️ **Accepted**

    - Those two lines follow the existing start-up lines (`[server] …`) and name the administrator with a masked address.  
    - A failure to store events is logged as a count, never with their content.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**AM6. What does "build-time, controlled entirely by environment variables" cover?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 4:55 PM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation, one variable `ENV_VERBOSE_TEST_LOGGING`, read by the build and by the server at start-up;  
the requirements now say so under "Decisions From The Requirements Report".  

> The client files are transformed by `npm run build`; the server reads its settings when it starts.  
> "Build-time" may mean only that the browser code is left out, or that the server's side (the route that receives recordings) is absent too.  
> "Variables" is plural, and only `ENV_VERBOSE_TEST_LOGGING` is named.  

  - **Recommendation**: **one variable, `ENV_VERBOSE_TEST_LOGGING`, read in two places: by the build, which only when it is `true` copies the recorder and rrweb into the output and adds their script tag to the pages; and by the server at start-up, which only then mounts the route that receives recordings.**  

    [X] ➡️ **Accepted**

    - With the variable `false` or unset, the built pages contain no recording code and no reference to it, and the route answers `404`; a test checks the built output for both.  
    - The recorder is its own file or files; no existing client script contains recording logic or calls into it, so leaving it out cannot break them.  
    - The variable must be available to the build step as well as to the running app on DigitalOcean, and the two must agree: a server started with `true` over a build made with `false` logs one line saying so and records nothing.  
    - Development serves `src/public/` unbuilt, so the feature is absent there, as required.  
    - Any further variable (the list of testers, NC1 C) is read by the server only.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**AM7. Does rrweb replace the named events, or sit beside them?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-17 4:45 AM  
**Notes**: Recommendation accepted in file 2026-12-17: Recommendation A, rrweb is the recording, with a short list of named markers added as rrweb custom events from the recorder file only;  
the requirements now say so under "Decisions From The Requirements Report".  

> The additional requirements say "We intend to use rrweb to get the best idea of exactly what the user did".  
> The initial list (page visits, clicks on voting buttons, creation steps, time spent, errors) reads as named events, as RS2 proposes.  
> An rrweb recording shows all of it on screen, but it cannot be counted or searched: "how many taps before the first vote" means watching every visit.  
> Source: [rrweb guide](https://github.com/rrweb-io/rrweb/blob/main/guide.md), which provides `record.addCustomEvent` to put named events into the same recording.  

  - **Recommendation A** _(recommended)_: **rrweb is the recording, and it captures everything automatically; a short list of named events (page viewed, vote accepted or refused, poll creation started, submitted or abandoned, error shown, request failed, script error) is added to the same stream as rrweb custom events, from the recorder file only.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: one stream, one store, one player; the named events become markers on the replay's timeline to jump to.  
    - <u>Pros</u>: the recorder observes the page from outside (navigation, `fetch` results, the error and snackbar elements), so no existing script changes, which keeps the build-time removal clean (AM6).  
    - <u>Cons</u>: the markers are inferred from the DOM and network, so a redesign of a card can silently stop one; the replay itself is unaffected.  
    - This narrows RS2 to that short list, and settles AM3 by reading time from the replay.  


  - **Recommendation B**: **rrweb only; no named events.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the least code, and nothing to keep in step with the UI.  
    - <u>Cons</u>: errors the tester never saw (failed requests, script errors) are invisible in a replay, and finding a moment means watching from the start.  


  - **Recommendation C**: **rrweb, and the full event list of RS2 stored separately in PostgreSQL.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: counts and funnels by SQL.  
    - <u>Cons</u>: two systems and a migration, which is the extra code the additional requirements want to avoid.  


  - **Developer Resolution D**:  

    [ ] ➡️ **Not Accepted**

### Unspecified Aspects

**UA1. Where does the administrator's switch live, and what does it look like?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 4:55 PM  
**Notes**: Recommendation accepted in file 2026-12-11: Developer Resolution B, no longer relevant;  
the requirements now record it beside IN1, which withdrew the switch.  

> Site Settings is a per-account page today, and nothing site-wide is stored: there is no table, cache key or route for it.  
> The fleet has several instances, so a switch held in one instance's memory would record on some requests and not others.  
> The requirements do not say what the page shows when `ENV_VERBOSE_TEST_LOGGING` is `false`.  

  - **Recommendation**: **a new `site_settings` table holds the switch; Site Settings shows an administrator a "Tester Recording" group with an On/Off control, who turned it on and when; with the variable `false` the group is absent for everyone and the routes answer `404`.**  

    [ ] ➡️ **Not Accepted**

    - The switch starts off, including after the variable is first set to `true`.  
    - Every instance reads it from the database and may cache it for a few seconds, so turning it off stops recording fleet-wide within that time.  
    - A non-administrator's Site Settings page is unchanged and its payload does not mention the switch.  
    - The same group links to the viewer (RS3) and to the tester list (NC1).  


  - **Developer Resolution B**:  

    [X] ➡️ **Accepted**

    No longer relevanmt

**UA2. Does the switch stay on until someone turns it off?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 4:55 PM  
**Notes**: Recommendation accepted in file 2026-12-11: Developer Resolution C, no longer relevant;  
the requirements now record it beside IN1, which withdrew the switch.  

> The requirements add the switch "to be even more sure that it doesn't get into production after beta testing".  
> A stored switch that is left on survives every redeploy, which is the outcome the requirement wants to prevent.  

  - **Recommendation A** _(recommended)_: **the switch turns itself off 14 days after it was last turned on; an administrator may turn it on again.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: a forgotten switch cannot outlive the beta, which is the stated aim.  
    - <u>Pros</u>: the page shows the date it will stop, so nothing is a surprise.  
    - <u>Cons</u>: a longer beta needs a renewal every two weeks.  


  - **Recommendation B**: **it stays on until an administrator turns it off or the variable is set to `false`.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: simplest, and exactly what the requirements literally say.  
    - <u>Cons</u>: it relies on someone remembering, twice (the switch and the variable).  


  - **Developer Resolution C**:  

    [X] ➡️ **Accepted**

    no longer relevant

**UA3. Is anything recorded before the tester logs in?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 4:55 PM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation A, recording starts once the visitor is logged in as a tester;  
the requirements now say so under "Decisions From The Requirements Report".  

> A first visit starts on the public pages and the login or Create Account page, where the site does not yet know who the visitor is.  
> Recording there means recording every anonymous visitor, none of whom agreed.  

  - **Recommendation A** _(recommended)_: **recording starts once the visitor is logged in as a tester; nothing is recorded before.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: only people who agreed are ever recorded, and the endpoint can refuse every other caller.  
    - <u>Pros</u>: voting and poll creation, the two priorities, both happen after login.  
    - <u>Cons</u>: the tester's experience of the landing page and of logging in for the first time is not seen.  


  - **Recommendation B**: **while the switch is on, every visitor's pre-login pages are recorded anonymously, and a visit is attached to the tester if they then log in; visits that never do are deleted after a day.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the whole first visit is seen, login included.  
    - <u>Cons</u>: people who did not agree are recorded, if briefly, and an unauthenticated write endpoint is open to anyone.  
    - <u>Cons</u>: tying the pre-login pages to the later login needs a browser storage key, and so a Cookie Use row in `privacy.html`.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

**UA4. How long are the recordings kept, and who can delete them?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 4:55 PM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation, kept 90 days, deleted with the account, and deletable per tester or entirely;  
the requirements now say so under "Decisions From The Requirements Report";  
deletion "from the viewer" became deletion with the dev script, because UA5 leaves the site with no viewer.  

> The requirements say nothing about retention, or about what happens when a tester deletes their account or stops being a tester.  

  - **Recommendation**: **events are kept 90 days and then removed by the retention sweep; deleting an account deletes its events at once; an administrator can delete one tester's events, or all of them, from the viewer.**  

    [X] ➡️ **Accepted**

    - Removing someone from the tester list stops recording them and keeps what was recorded until it ages out or is deleted.  
    - Setting the variable to `false` hides the viewer and stops recording; it does not delete, and the sweep continues to age the rows out.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**UA5. How are the rrweb recordings watched, with no administrator page?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 4:55 PM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation, playback is a development tool, a dev script with `rrweb-player`, not part of the site;  
the requirements now say so under "Decisions From The Requirements Report".  

> The additional requirements remove the administrator's side to keep the feature small, and choose rrweb.  
> A recording is useless until it is played, and RS3 B plays it on an administrator-only page of the site, which is the kind of extra production code being avoided.  

  - **Recommendation**: **playback is a development tool, not part of the site: a dev script lists the recorded visits in the store, downloads one, and opens a local page that plays it with `rrweb-player`.**  

    [X] ➡️ **Accepted**

    - The deployed site gains no page, no route for reading recordings and no player; only the developers, with the Spaces keys, can watch.  
    - The script reads the local folder of RS4 in the same way, so the whole loop can be tried on one machine.  
    - The script is named in `.gitignore` (`!devScripts/<file>`), and `rrweb` and `rrweb-player` are exact-version `devDependencies`.  
    - Recordings are stored outside the public CDN path, so no address serves them to a browser.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

**UA6. What does the rrweb recording leave out?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 4:55 PM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation, email inputs, the login code field and displayed email addresses are masked, everything else is recorded as shown;  
the requirements now say so under "Decisions From The Requirements Report".  

> rrweb records everything on the page: other people's polls, the tester's email address on the Profile page, and whatever is typed, including an email address or a login code.  
> By default rrweb masks only password inputs; it offers `maskAllInputs`, per-type `maskInputOptions`, and the classes `rr-block`, `rr-mask` and `rr-ignore` ([rrweb guide](https://github.com/rrweb-io/rrweb/blob/main/guide.md)).  
> The project's invariant is that logs never carry a full email address, link or token.  

  - **Recommendation**: **inputs of type email, the login code field and any element showing a full email address are masked; everything else, the poll fields' text included, is recorded as shown (subject to AM2).**  

    [X] ➡️ **Accepted**

    - The masking is configured in the recorder (selectors and input types), so the pages' own markup carries no recording classes when the feature is built out.  
    - Page addresses are recorded without their query string and fragment where those carry a token (login links, invitation links).  
    - Pointer movement is recorded, since it is what shows hesitation; this reverses RS2's last line if both are accepted.  


  - **Developer Resolution B**:  

    [ ] ➡️ **Not Accepted**

### Needs Clarifications

**NC1. How does the site know who is a "selected tester"?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 4:55 PM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation C, a new `ENV_TEST_LOGGING_EMAILS` variable lists the testers;  
the requirements now say so under "Decisions From The Requirements Report".  

> The requirements say the recording "will only be used for selected testers", who agreed beforehand, and that there is no opt-in dialog.  
> Nothing says how an account is marked as a tester, so as written the switch would record everyone who uses the site while it is on.  
> During the beta other invited people may use the site too, and they have not agreed.  

  - **Recommendation A** _(recommended)_: **an administrator keeps a list of tester email addresses beside the switch on Site Settings; only accounts on that list are recorded.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: only the people who agreed are recorded, which is what makes "privacy isn't a concern" true.  
    - <u>Pros</u>: an address can be listed before its account exists, so the tester's first login is already covered.  
    - <u>Cons</u>: one more thing to store and maintain.  


  - **Recommendation B**: **everyone who is logged in is recorded while the switch is on.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: nothing to maintain.  
    - <u>Cons</u>: it is right only while every account on the site belongs to a tester who agreed; one other invited person makes it wrong.  


  - **Recommendation C**: **a new `ENV_TEST_LOGGING_EMAILS` variable lists the testers.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: no stored list, and it disappears with the configuration.  
    - <u>Cons</u>: adding a family member takes a redeploy, and addresses sit in the secrets file.  


  - **Developer Resolution D**:  

    [ ] ➡️ **Not Accepted**

**NC2. What does the public Privacy page say while this exists?**  
<span style="font-size:large" ><b>
✅ Resolved</b></span>  
✅ Requirements File Updated: 2026-12-11 4:55 PM  
**Notes**: Recommendation accepted in file 2026-12-11: Recommendation B, the Privacy page is left as it is;  
the requirements now say so under "Decisions From The Requirements Report".  

> `privacy.html` states to every visitor: "We do not record which pages you look at", "No analytics", and that server logs are not stored.  
> The requirements say privacy is not a concern because the testers agree privately.  
> The published statement would nonetheless be untrue for those accounts, and it is the document the Terms point to.  

  - **Recommendation A** _(recommended)_: **add one short paragraph to the Privacy page: during beta testing, a few testers who agreed in advance have their use of the site recorded on our own servers, for a limited time, to improve it; nobody else is recorded.**  

    [ ] ➡️ **Not Accepted**

    - <u>Pros</u>: the statement stays true for everyone, and it is no opt-in dialog, so the tester's experience is untouched.  
    - <u>Pros</u>: the retention table gains its row (UA4).  
    - <u>Cons</u>: a public mention of recording, which is removed again with the feature.  
    - Whether the wording change requires a new `TERMS_VERSION`, and so re-acceptance by every account, is to be settled in `/speckit-plan`; the recommendation is to avoid it.  


  - **Recommendation B**: **leave the Privacy page as it is; the testers' private agreement stands in for it.**  

    [X] ➡️ **Accepted**

    - <u>Pros</u>: no public change for a temporary, family-only facility.  
    - <u>Cons</u>: the site publishes a statement that is false for some of its accounts.  


  - **Developer Resolution C**:  

    [ ] ➡️ **Not Accepted**

## 11. Requirements Report Complete Report  
  
- **Requirements Report Document:** requirements/20261211-152453-user-interaction-logging/requirements-report.md  
- **Requirements Document:** requirements/20261211-152453-user-interaction-logging/requirements.md  
- **Software Architecture Diagrams:** 4  
- **Inconsistencies:** 1  
- **Ambiguities:** 7  
- **Unspecified Aspects:** 6  
- **Needs Clarifications:** 2  
- **Research Results:** 5  
- **Breaking Changes:** 6  
- **Technical Debt items:** 5  
  
The requirements are ready for /speckit-specify.
To generate specs from the requirements document, use the `/speckit-specify` skill followed by the path (relative to the project root) to the requirements file.
At the prompt, Type:  
🟩 👉 /speckit-specify requirements/20261211-152453-user-interaction-logging/requirements.md  

