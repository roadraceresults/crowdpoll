# Overview: `specs/20261211-152453-USER-INTERACTION-LOGGING`

## Document History

| Record | Value |
|---|---|
| Feature directory | `specs/20261211-152453-USER-INTERACTION-LOGGING` |
| Tweak file created | 2026-12-18 12:50 |
| Last updated | 2026-12-18 12:51 |

Legend: `[ ]` open · `[X]` Resolved · `[-]` Resolved (manually)  
(or accepted as-is) by the developer.
Tick `Ready for Implementation` when a tweak is written and may be implemented; leave it empty (the default) while you are still writing it.
Tick `Run Tests` to have this tweak's automated tests written and run; leave it empty (the default) to postpone the run.

"Next" always returns the first `[ ]` item below whose `Ready for Implementation` box is ticked.
"Add" adds an empty tweak, numbered after the highest TWEAK in this file, at the end; "Add 3" adds three (at most 5).

The developer is expected to create the individual tweak requirements in this file, and then run the `/speckit-tweak` command to have the AI implement them, one at a time.  
Each tweak requirement initially carries an empty checkbox; tick it when the item is resolved or consciously accepted.  


# Tweaks

## TWEAK01 Testing Without DigitalOcean  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I want to confirm, this can only be tested on Digital Ocean. Correct?

### RECOMMENDATION

No, not only on DigitalOcean.  
Everything but quickstart step 6 can be tested on this machine:

- With no `ENV_SPACES_*` set (as in `devScripts/launch-dev.ps1`), recordings go to the git-ignored `.recordings/` folder instead of Spaces.  
- Steps 2–5, 7 and 8 of `quickstart.md` run locally: build with the switch on, log in as a tester, vote, start a poll, then `npm run recordings -- list` and `play 1`.  
- Only step 6 needs DigitalOcean: recordings in the production bucket, and checking that the CDN refuses `recordings/`.

The catch: the server records only when it serves a **built** site whose manifest lists `/testRecorder.js`.  
`devScripts/launch-dev.ps1` ends with `npm run dev`, which serves the unbuilt `src/public`; that server logs the mismatch line and records nothing.  
Locally, use `npm run build` then `npm start` with the same settings.

Change: add that note to step 3 of `quickstart.md`; no code change and no test (nothing a test can observe).  
2026-12-18 12:51

### ACCEPTED RECOMMENDATION

- Answer: testable locally except quickstart step 6 (production Spaces and the CDN check).  
- `quickstart.md` step 3: added that `npm run dev` (and so `launch-dev.ps1`) does not record, and how to start a built server with the development settings.  
- No code changed;  
  no test written, since only documentation changed;  
  tests postponed (Run Tests not ticked), none to run.  

2026-12-18 12:51

## TWEAK02 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  
