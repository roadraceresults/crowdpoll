# Overview: `specs/20261211-152453-USER-INTERACTION-LOGGING`

## Document History

| Record | Value |
|---|---|
| Feature directory | `specs/20261211-152453-USER-INTERACTION-LOGGING` |
| Tweak file created | 2026-12-18 12:50 |
| Last updated | 2026-12-18 15:38 |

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

## TWEAK02 System Variables Not Seen In VS Code  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I set as System Variables for testing:  
ENV_VERBOSE_TEST_LOGGING  
ENV_TEST_LOGGING_EMAILS  

![alt text](image.png)  

I opened a new VS Code window to ensure the System Variables were picked up correctly.  
Then I opened folder C:\crowdPoll\user-tracking  
Then did  
dir env:  

```
EFC_114.....
ENV_FCAPTCHA_VERIFY_SECRET     xxxxxxxxxxxxxxxxxx
GIT_ASKP....
```

The variables:  
ENV_VERBOSE_TEST_LOGGING  
ENV_TEST_LOGGING_EMAILS  
are not there.  

What am I doing wrong?

### RECOMMENDATION

The two System variables are set correctly (the screenshot shows `ENV_TEST_LOGGING_EMAILS` = `user1@crowdpoll.vote` and `ENV_VERBOSE_TEST_LOGGING` = `true`).  
Nothing is wrong with them;  
VS Code has not picked them up yet.

- Windows hands a new environment variable only to programs **started** after it was saved.  
- A new VS Code window is not a new program: it belongs to the VS Code process that was already running, and every terminal it opens inherits that process's old environment.  
  VS Code's terminal host can also survive a window reload and revive old terminals with the old environment.  
- So: close **every** VS Code window (check the taskbar and the system tray; `Get-Process Code` should then show nothing), start VS Code again, open a **new** terminal, and run `dir env:ENV_*TEST*`.  
  If they are still missing, sign out of Windows and back in.  

Mind what a machine-wide `ENV_VERBOSE_TEST_LOGGING=true` does:  
every `npm run build` on this machine (`devScripts/build-assets.ts` reads `process.env`) then includes the recorder, until you remove the variable.  
It does not reach production, which is built on DigitalOcean with `ENV_VERBOSE_TEST_LOGGING = "false"` from `infra/app.tf`, and `npm test` passes its own settings to every build and every `loadConfig`.  
Setting both in the one terminal you test from, as `quickstart.md` step 3 does (`$env:ENV_VERBOSE_TEST_LOGGING = "true"`), avoids the restart and the side effect.

Change: add that advice to step 3 of `quickstart.md`;  
no code change and no test (nothing a test can observe).  
2026-12-18 14:04

### ACCEPTED RECOMMENDATION

- Answer: restart VS Code completely (every window), or set the variables in the terminal with `$env:` instead of as System variables.  
- `quickstart.md` step 3: added that the two settings are best set in the terminal, that System variables reach only programs started afterwards, and that a machine-wide switch puts the recorder into every local build.  
- No code changed;  
  no test written, since only documentation changed;  
  tests postponed (Run Tests not ticked), none to run.  

2026-12-18 14:04

## TWEAK03 Dev Launcher Serves No Recorder  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

dir env:  
shows:  
ENV_TEST_LOGGING_EMAILS        user1@crowdpoll.vote
ENV_VERBOSE_TEST_LOGGING       true  

```
(base) PS C:\crowdPoll\user-tracking> npm run build

> crowdpoll.vote@0.2.0 build
> tsc && tsx devScripts/build-assets.ts

[build] test recording: included
[build] client files: transformed
[build] compressed size: 475302 → 414978 bytes (-12.7%)
[build] 99 fingerprinted asset(s) written to dist/public/assets
(base) PS C:\crowdPoll\user-tracking> 
```  

```
(base) PS C:\crowdPoll\user-tracking> .\devScripts/launch-dev.ps1
PostgreSQL is answering on port 5432.
Starting server on http://localhost:8080 (both mode)...

> crowdpoll.vote@0.2.0 dev
> tsx watch src/server.ts

[config] ENV_ALLOWED_EMAILS was not found, using default value: none (allowlist off: everyone may log in).
[config] ENV_DATABASE_CA_CERT was not found, using default value: none (system certificate roots).
[config] ENV_DEFAULT_LINK_PREVIEW_MESSAGE was not found, using default value: You have been invited to vote in this poll..
[config] ENV_DEVICE_EVENTS_ENABLED was not found, using default value: false (no device evidence is collected).
[config] ENV_EMAIL_EVENTS_TOPIC_ARN was not found, using default value: none (no delivery reports are accepted).
[config] ENV_FCAPTCHA_ENABLED was not found, using default value: off (no human check before login).
[config] ENV_LIVE_RESULTS was not found, using default value: 0 (Live Results is off).
[config] ENV_OAUTH_APPLE_* was not found, using default value: none (Apple login off).
[config] ENV_OAUTH_MICROSOFT_* was not found, using default value: none (Microsoft login off).
[config] ENV_OPENSEARCH_URL was not found, using default value: none (PostgreSQL full-text search).
[config] ENV_PROTOTYPES was not found, using default value: none (no prototypes served).
[config] ENV_SES_CONFIGURATION_SET was not found, using default value: none (invitation emails are not reported on).
[config] ENV_SPACES_* was not found, using default value: none (TRENDING objects and assets served from the instance).
[server] Starting in both login mode
[auth] Login method: both; providers: Google, Amazon
[auth] Sign-up allowlist off
[db] ENV_DATABASE_CA_CERT is not set: verifying the database certificate against the system roots
[server] Database schema is up to date
[cache] Valkey ready
[cache] Using Valkey
[mailer] SES transport ready (us-east-1)
[test-recording] ENV_VERBOSE_TEST_LOGGING is true but this build has no recorder; recording is off
[search] postgres is serving home search
```  

The startup log shows:  
```
[test-recording] ENV_VERBOSE_TEST_LOGGING is true but this build has no recorder; recording is off
```

Is this expected?

### RECOMMENDATION

Yes, it is expected.  
Your build did include the recorder (`[build] test recording: included`), but `devScripts/launch-dev.ps1` then ran `npm run dev`, which serves the unbuilt `src/public` and never `dist/public`;  
that server has no recorder, so it says so and records nothing.

The committed template `devScripts.example/launch-dev.ps1` already has a `-Built` switch that runs `npm run build` and then `npm start` (the built server, `dist/public`).  
Your git-ignored copy is older and lacks it.

- **Option A** _(recommended)_: give your copy the template's `-Built` switch, by two targeted edits that leave every `$env:` line and secret alone: `param([switch]$Built)` at the top, and the template's closing `if ($Built) { npm run build; npm start } else { npm run dev }` in place of the last `npm run dev`.  
  Then run `.\devScripts\launch-dev.ps1 -Built`.  
  Also name `launch-dev.ps1 -Built` in step 3 of `quickstart.md`.  
  - Pros: one command with all your development settings;  
    your SES key and secret stay as they are.  
  - Cons: edits a git-ignored local file of yours (not committed, so nothing to test).  
- **Option B**: change nothing in your copy;  
  regenerate it from the template yourself with `./devScripts.example/setup-dev.ps1 -Force`.  
  - Pros: your copy matches the template exactly.  
  - Cons: it mints a new `ENV_BETTER_AUTH_SECRET` (ending your development sessions) and drops the SES key and other values you filled in, which you must enter again.  

I recommend A.  
2026-12-18 14:17

### ACCEPTED RECOMMENDATION

Option A, accepted by the developer.

- `devScripts/launch-dev.ps1` (git-ignored, not committed): added `param([switch]$Built)` at the top and replaced the closing `npm run dev` with the template's `if ($Built) { npm run build; npm start } else { npm run dev }` block.  
  Every `$env:` line and secret is unchanged;  
  the file parses with no errors and exposes `-Built`.  
- `quickstart.md` step 3: names `.\devScripts\launch-dev.ps1 -Built` as the way to start the built server with the development settings.  
- No committed code changed;  
  no test written, since a git-ignored launcher and documentation are nothing a test can observe;  
  tests postponed (Run Tests not ticked), none to run.  

To record: `.\devScripts\launch-dev.ps1 -Built`;  
the start-up line should then read `[test-recording] Recording available for 1 tester(s); store: folder .recordings`.  
2026-12-18 14:21


## TWEAK04 Spaces Settings For The Recordings Tool  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

For Step 6 in quickstart.md  
can these be set in Terraform?  
`ENV_SPACES_BUCKET`, `ENV_SPACES_REGION`, `ENV_SPACES_KEY` and `ENV_SPACES_SECRET`

### RECOMMENDATION

They already are set by Terraform, for the web service on DigitalOcean:  
`ENV_SPACES_BUCKET` = `crowdpoll-cdn` (`local.bucket_name`, `infra/spaces.tf`), `ENV_SPACES_REGION` = `tor1`, and `ENV_SPACES_KEY` / `ENV_SPACES_SECRET` from `spaces_access_id` / `spaces_secret_key` in the git-ignored `infra/secrets.auto.tfvars` (`infra/app.tf`).  
Step 6 is different: `npm run recordings` runs in your own terminal, and Terraform cannot set a local shell's environment;  
the tool reads only `process.env`.

- **Option A** _(recommended)_: no code change;  
  step 6 of `quickstart.md` says where each value comes from and gives the four `$env:` lines to paste into the one terminal (`crowdpoll-cdn`, `tor1`, and the two values from `infra/secrets.auto.tfvars`), then `npm run recordings -- list`.  
  - Pros: nothing new to maintain;  
    the production key enters your shell only when you choose, for that terminal only.  
  - Cons: four values to paste each time.  
- **Option B**: `npm run recordings -- --production list` reads the bucket from `infra/spaces.tf`, the region `tor1`, and `spaces_access_id` / `spaces_secret_key` from `infra/secrets.auto.tfvars` itself, when `ENV_SPACES_*` are not set;  
  with tests for the parsing in `tests/recordings-tool.test.ts`, the flag in `README.md` and step 6.  
  - Pros: one command, no pasting.  
  - Cons: a script that reads the production secrets file and parses HCL by pattern, which breaks if that file's layout changes;  
    more code for an occasional step.  

I recommend A.  
2026-12-18 15:06

### ACCEPTED RECOMMENDATION

Option A, accepted by the developer.

- `quickstart.md` step 6: says that Terraform sets the Spaces settings only for the web service, and gives the `$env:` lines for the tool's terminal: `ENV_SPACES_BUCKET` = `crowdpoll-cdn`, `ENV_SPACES_REGION` = `tor1`, and `ENV_SPACES_KEY` / `ENV_SPACES_SECRET` from `spaces_access_id` / `spaces_secret_key` in `infra/secrets.auto.tfvars` (placeholders, never the values);  
  with the advice to close that terminal afterwards and not to start the server from it.  
- No code changed;  
  no test written, since only documentation changed;  
  tests postponed (Run Tests not ticked), none to run.  

2026-12-18 15:07

## TWEAK05 AWS Provider Checksum In The Linux Container  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Something stopped working with terraform.ps1.    
Any ideas?  

```
(base) PS C:\crowdPoll\user-tracking> .\devScripts\terraform.ps1 plan
Installing the Linux provider into infra/.terraform (first run)...
Initializing the backend...

Initializing provider plugins...
- Reusing version 6.75.0 of hashicorp/aws from the dependency lock file
- Reusing version 2.106.0 of digitalocean/digitalocean from the dependency lock file
- Reusing version 3.9.1 of hashicorp/random from the dependency lock file
- Installing hashicorp/aws v6.75.0...
- Installed hashicorp/aws v6.75.0 (signed by HashiCorp)
- Installing digitalocean/digitalocean v2.106.0...
- Installed digitalocean/digitalocean v2.106.0 (signed by a HashiCorp partner, key ID F82037E524B9C0E8)
- Installing hashicorp/random v3.9.1...
- Installed hashicorp/random v3.9.1 (signed by HashiCorp)
Partner and community providers are signed by their developers.
If you'd like to know more about provider signing, you can read about it here:
https://developer.hashicorp.com/terraform/cli/plugins/signing

╷
│ Warning: Provider lock file not updated
│
│ Changes to the provider selections were detected, but not saved in the .terraform.lock.hcl file. To record these
│ selections, run "terraform init" without the "-lockfile=readonly" flag.
╵
Terraform has been successfully initialized!

You may now begin working with Terraform. Try running "terraform plan" to see
any changes that are required for your infrastructure. All Terraform commands
should now work.

If you ever set or change modules or backend configuration for Terraform,
rerun this command to reinitialize your working directory. If you forget, other
commands will detect it and remind you to do so if necessary.
╷
│ Error: Required plugins are not installed
│
│ The installed provider plugins are not consistent with the packages selected in the dependency lock file:
│   - registry.terraform.io/hashicorp/aws: the cached package for registry.terraform.io/hashicorp/aws 6.75.0 (in .terraform/providers) does not match any of the checksums recorded in the dependency lock file
│
│ Terraform uses external plugins to integrate with a variety of different infrastructure services. To download the
│ plugins required for this configuration, run:
│   terraform init
```

### RECOMMENDATION

The cause is the lock file, not your machine.  
`hashicorp/aws` came with the merge from `main` (`infra/email-events.tf`), and its entry in `infra/.terraform.lock.hcl` carried a single `h1:` checksum, made when it was first installed on Windows;  
`digitalocean/digitalocean` and `hashicorp/random` carry five, one per platform.  
`devScripts/terraform.ps1` runs Terraform in a Linux container with `init -lockfile=readonly`, so the Linux copy of the AWS provider can match no recorded checksum, and the read-only lock file cannot learn one.

Change: record the provider checksums for `linux_amd64`, `linux_arm64`, `windows_amd64`, `darwin_amd64` and `darwin_arm64` with `./devScripts/terraform.ps1 providers lock`.  
That only downloads and hashes the providers;  
it reads no state and changes no infrastructure.  
Then check with `terraform validate` in the container.  
No test (nothing in the test suite reads the lock file).  
2026-12-18 15:38

### ACCEPTED RECOMMENDATION

- `infra/.terraform.lock.hcl`: `./devScripts/terraform.ps1 providers lock -platform=linux_amd64 -platform=linux_arm64 -platform=windows_amd64 -platform=darwin_amd64 -platform=darwin_arm64` added 7 `h1:` checksums: six for `hashicorp/aws` 6.75.0 (now one per platform, like the others) and one for `digitalocean/digitalocean` `linux_arm64`;  
  versions unchanged, nothing removed.  
- Verified: `./devScripts/terraform.ps1 validate` → `Success! The configuration is valid.`, so the cached Linux AWS provider now passes the lock-file check;  
  `plan` itself was not run here (it needs your `DIGITALOCEAN_TOKEN`).  
- Not committed: the lock file is a committed file, so it goes in your next commit.  
- No test written, since nothing in the test suite reads the lock file;  
  tests postponed (Run Tests not ticked), none to run.  

2026-12-18 15:38


## TWEAK06 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK07 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  
