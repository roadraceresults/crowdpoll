Start a new spec for these requirements called `20261211-152453-USER-INTERACTION-LOGGING`  
!! THIS FILE IS GENERATED USING THE SKILL `/speckit-requirements`. DO NOT EDIT OR DELETE THIS FILE !!  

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

> **Withdrawn (IN1, 2026-12-11)**: the administrator's switch and every change to Site Settings, from "To be even more sure" to this line, are replaced by the build-time requirement in "Additional Requirement 1".  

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


## Additional Requirements (2026-12-11 3:52 PM)

### Additional Requirement 1 ###

I now realize that the Admin's version of Site Settings greatly complicates the implementation of the verbose logging system,  
and will result in a lot of extra code for a feature that is meant to be temporary and only used during beta testing.  

It would be much beteter to make this a build-time feature, controlled entirely by environment variables,  
so that when the system is off,  
the client-side code will not include any of the verbose logging logic, reducing complexity and potential for errors.  

This feature does not need to be availabel at all for local development and testing.  

If something needs to be used locally to actually test the system itself,  
please make a proposal for where the data would be stored locally in absence of Spaces?  
We intend to use rrweb to get the best idea of exactly what the user did.  

## Decisions From The Requirements Report (2026-12-11 4:55 PM)

Each decision below was accepted in `requirements-report.md`, where its finding gives the reasons.  

**How the feature is switched on**

- **IN1**: there is no administrator's switch and no change to Site Settings.  
  The feature is on only in a build made with `ENV_VERBOSE_TEST_LOGGING=true`.  
- **UA1, UA2**: no longer relevant (the switch's place, appearance and expiry), following IN1.  
- **AM6**: one variable, `ENV_VERBOSE_TEST_LOGGING`, is read in two places.  
  - The build, only when it is `true`, copies the recorder and rrweb into the output and adds their script tag to the pages.  
  - The server, only when it is `true` at start-up, mounts the route that receives recordings.  
  - With the variable `false` or unset, the built pages contain no recording code and no reference to it, and the route answers `404`; a test checks the built output for both.  
  - The recorder is its own file or files; no existing client script contains recording logic or calls into it.  
  - The variable must be available to the build step and to the running app, and the two must agree: a server started with `true` over a build made with `false` logs one line saying so and records nothing.  
  - Development serves `src/public/` unbuilt, so the feature is absent there.  
  - Any further variable is read by the server only.  
- **NC1**: a new variable, `ENV_TEST_LOGGING_EMAILS`, lists the selected testers; only those accounts are recorded.  
- **UA3**: recording starts once the visitor is logged in as a tester; nothing is recorded before.  

**What is recorded, and how**

- **AM1**: a recorder script in the browser captures the interactions and sends them in batches to a new endpoint.  
  - The server only checks that the feature is on and the caller is a tester, adds its own time and the account, and stores them; it keeps no request log of its own for this feature.  
  - Batches are sent every few seconds and when the page is hidden or left (`sendBeacon`), capped in size and rate; a failed send is dropped.  
  - The recorder is told to start by a field on `GET /api/me`, present only for a tester, so no other visitor's page sends anything.  
- **RS3**: the recording is a session replay made with rrweb, committed under `src/public/`.  
  It is played back as UA5 says, not on a page of the site.  
- **RS2**: each visit's JSONL holds one opening line of context, then rrweb's events unfiltered, one per line; the only additions are the markers of AM7, written as rrweb custom events in the same lines.  
  - **Opening line**: account, visit id, start time, page address (without any token), user agent, viewport size, touch or pointer, color scheme and build version.  
  - **A visit is one page load**: each page load is its own visit and file; a tester's visits are ordered by time, so a path across pages plays in sequence.  
  - Nothing is derived, counted or stored separately on the server: time on task, rage clicks and dead clicks are judged by watching.  
  - No recording option is switched off to save space until real visits have been measured.  
- **AM7**: rrweb is the recording, and it captures everything automatically.  
  - A short list of named markers is added to the same stream as rrweb custom events, from the recorder file only: page viewed, vote accepted or refused, poll creation started, submitted or abandoned, error shown, request failed, script error.  
  - The recorder observes the page from outside (navigation, `fetch` results, the error and snackbar elements), so no existing script changes.  
  - The errors of AM4 are recorded as these markers.  
- **AM2**: the text of the poll's own fields (title, choices, notes, options chosen) is recorded.  
  Invitation email addresses are not.  
- **UA6**: inputs of type email, the login code field and any element showing a full email address are masked; everything else is recorded as shown.  
  - The masking is configured in the recorder (selectors and input types), so the pages' own markup carries no recording classes.  
  - Page addresses are recorded without their query string and fragment where those carry a token (login links, invitation links).  
  - Pointer movement is recorded.  
- **AM3**: a "section" is, from widest to narrowest: the page (path), the home tab, an open or maximized poll card and its face, and the create-poll form.  
  - Time counts only while the page is visible, and a gap of 60 seconds with no interaction is shown as idle, not removed.  
  - Durations are worked out when viewing; none is stored.  
- **AM4**: three kinds of error are recorded, as separate events.  
  - `message_shown`: any error, refusal or validation text put in front of the tester, with its wording and where it appeared.  
  - `request_failed`: an API call that ended in 4xx, 5xx, a timeout or no network, with its method, route and status; never its body.  
  - `script_error`: an uncaught exception or rejected promise, with its message and position.  
- **AM5**: neither the browser's console nor the server's ever carries a recorded event.  
  - The server writes one ordinary line at start-up stating whether the facility is available.  
  - A failure to store recordings is logged as a count, never with their content.  

**Where it is kept, and how it is watched**

- **RS1**: in production, recordings are private objects in Spaces, `recordings/<account>/<visit>/<sequence>.jsonl`, one object per batch received.  
  - The dev script downloads a visit's objects and joins them, in order, into one JSONL file.  
  - The objects are not readable through the CDN address; whether that is a private ACL in the existing bucket or a bucket of their own is settled in `/speckit-plan`.  
  - A build with the feature on but no `ENV_SPACES_*` settings in production stops at start-up with a `ConfigError`, instead of writing to the instance's disk.  
- **RS5**: no database is involved: no table, index row or migration.  
  - The dev script finds recordings by listing names, and retention and deletion work on names.  
  - The opening line of each visit (RS2) holds the context a table row would have held.  
- **RS4**: one git-ignored folder on the development machine, `.recordings/`, with the server's own names under it (`<account>/<visit>/<sequence>.jsonl`).  
  - The dev script downloads production visits into it, a locally built server with the feature on writes into it directly, and the player reads only from it.  
  - The server's "recording store" has two small implementations, chosen by whether the `ENV_SPACES_*` settings are present.  
  - The folder implementation is refused when `NODE_ENV` is production.  
- **UA5**: playback is a development tool, not part of the site.  
  - A dev script lists the recorded visits in the store, downloads one, and opens a local page that plays it with `rrweb-player`.  
  - The deployed site gains no page, no route for reading recordings and no player.  
  - The script reads the local folder of RS4 in the same way.  
  - The script is named in `.gitignore`, and `rrweb` and `rrweb-player` are exact-version `devDependencies`.  
  - Recordings are stored outside the public CDN path, so no address serves them to a browser.  
- **UA4**: recordings are kept 90 days and then removed by the retention sweep.  
  - Deleting an account deletes its recordings at once.  
  - One tester's recordings, or all of them, can be deleted; with no viewer on the site (UA5), this is done with the dev script.  
  - Removing someone from the tester list stops recording them and keeps what was recorded until it ages out or is deleted.  
  - Setting the variable to `false` stops recording; it does not delete, and the sweep continues to age the recordings out.  
- **NC2**: the Privacy page is left as it is; the testers' private agreement stands in for it.  

## Additional Requirements (2026-12-11 5:47 PM)

Question:  
In light of using rrweb, why would the reocmmendation for RS1 be A? i.e. Postgres  
In fact, since rrweb is replayed on the local dev machine,  
even on Production, isn't it best to store the objects in files and transfer them to the local dev machine for replay?

## Additional Requirements (2026-12-14 11:43 AM)

The objects will be stored on the server in JSONL format.  
Then downloaded from the server to local dev machine for playback with rrweb.  

Please update the RS, AM, AN, and UA sections to reflect this storage and playback approach.  
Update the recommendations, and if an item is marked as Resolved but doesn't reflect the storage and use of rrweb, then mark it as unresolved again, 
and reword the question to reflect the storage and playback approach with rrweb.  
