# Quickstart: Beta-Tester Interaction Recording

Validation steps that prove the feature end to end. Contracts: [api.md](contracts/api.md),
[recorder.md](contracts/recorder.md); layout and lines: [data-model.md](data-model.md).

## Prerequisites

- `npm ci` (installs `@rrweb/record` and `rrweb-player`).
- Local PostgreSQL, as for `npm run dev`.
- Your own account's address for testing.

## 1. Tests

```powershell
npx tsc --noEmit
npm test
```

Expected: all suites pass. These include `build-assets`, `config`, `account-deletion`, `test-recording-*`,
`client-test-recorder` and `recordings-tool`.

## 2. A build with the feature off carries nothing

```powershell
$env:ENV_VERBOSE_TEST_LOGGING = "false"; npm run build
Select-String -Path dist/public/*.html, dist/public/*.js -Pattern "testRecorder|rrweb" -List
```

Expected: no match, and `npm start` answers `404` to `POST /api/test-recordings`.

## 3. Record yourself on a locally built server

```powershell
$env:ENV_VERBOSE_TEST_LOGGING = "true"; $env:ENV_TEST_LOGGING_EMAILS = "<your address>"
npm run build; npm start
```

Set the two settings in this terminal, as above, rather than as Windows System variables: a System variable reaches
only programs started after it was saved (VS Code must be closed completely, every window, and started again), and
while `ENV_VERBOSE_TEST_LOGGING` is `true` machine-wide every `npm run build` on the machine includes the recorder.

Expected start-up line: `[test-recording] Recording available for 1 tester(s); store: folder .recordings`.

Use the built server: `npm run dev` (which `devScripts/launch-dev.ps1` ends with) serves the unbuilt `src/public`, so
it logs `[test-recording] ENV_VERBOSE_TEST_LOGGING is true but this build has no recorder; recording is off` and records
nothing. To keep the development settings, set them as `launch-dev.ps1` does (or copy its `$env:` lines into the
shell) and run `npm run build; npm start` instead: `.\devScripts\launch-dev.ps1 -Built` does both with them. A copy
made before the template had `-Built` needs that switch added (`param([switch]$Built)` and the template's closing
`if ($Built)` block). Leave the `ENV_SPACES_*` settings empty, so recordings go to
`.recordings/`. Only step 6 needs DigitalOcean.

Then:
1. Log in.
2. Vote once.
3. Click "Create new poll" and leave the page without submitting.
4. Switch to another tab for a minute, then come back.

Expected: `.recordings/<your account id>/<visit>/000000.jsonl` exists. Its first line is the context line, with your
account id and a 16-character `emailDigest`. The parts contain `vote_accepted`, `poll_creation_started`,
`poll_creation_abandoned`, `recording_paused` and `recording_resumed`. Your address and your login code appear nowhere
in the files.

## 4. Non-testers and guests are not recorded

Log out, or log in as another account, and browse. Expected: no new folder under `.recordings/`, and the browser's
network panel shows no request for `rrwebRecord.js` and no `test-recordings` request.

## 5. List and play

```powershell
npm run recordings -- list
npm run recordings -- play 1
```

Expected: the list shows your address (matched by digest) with one sitting. `play` prints a `http://127.0.0.1:<port>/`
address. The replay shows your vote and your visit to the create form. The named moments are listed beside the player
and seek to their place.

## 6. Production recordings (after a beta deploy)

Terraform sets the Spaces settings for the web service on DigitalOcean, but not in your terminal, and
`npm run recordings` reads only the terminal's variables. Set them in the one terminal you run the tool from, from the
same sources Terraform uses (`infra/spaces.tf`, and the git-ignored `infra/secrets.auto.tfvars` for the key):

```powershell
$env:ENV_SPACES_BUCKET = "crowdpoll-cdn"                     # local.bucket_name in infra/spaces.tf
$env:ENV_SPACES_REGION = "tor1"                              # region in infra/spaces.tf
$env:ENV_SPACES_KEY    = "<spaces_access_id from infra/secrets.auto.tfvars>"
$env:ENV_SPACES_SECRET = "<spaces_secret_key from infra/secrets.auto.tfvars>"
$env:ENV_TEST_LOGGING_EMAILS = "<the testers' addresses>"    # optional: shows addresses instead of account ids
npm run recordings -- list
```

The key is the production one: close that terminal when you are done, and do not start the server from it (a local
`ENV_PUBLIC_ORIGIN` with `ENV_SPACES_*` set stops the app anyway). Expected: the testers' sittings,
downloaded into `.recordings/` when played. The `recordings/` prefix is not reachable through the CDN address (expect
`403`).

## 7. Deleting

`npm run recordings -- delete --tester <address>` (it asks for confirmation). Expected: that tester's objects are gone,
and other testers' remain. Deleting your test account from Settings removes its folder at once, also on a server
started with `ENV_VERBOSE_TEST_LOGGING=false` while `.recordings/` holds recordings.

## 8. Production safety

Start with `NODE_ENV=production`, `ENV_VERBOSE_TEST_LOGGING=true` and no `ENV_SPACES_*`. Expected: it stops with
`[config] …` (a `ConfigError`).

Switching on for a beta release (the developer's step, reviewed, not automatic):
1. Set `ENV_VERBOSE_TEST_LOGGING = "true"` in `infra/app.tf`.
2. Set `test_logging_emails` in `infra/secrets.auto.tfvars`.
3. Apply with Terraform, then run `npm run deploy`.

Switch it back to `"false"` for the final release.

## Notes

Walk-through of 2026-12-18 (implementation run), on the development machine:

- **Step 1**: `npx tsc --noEmit` clean; `npm test` — see the completion report of `/speckit-implement`.
- **Step 2 — held**: `npm run build` with `ENV_VERBOSE_TEST_LOGGING=false` left no file under `dist/public` matching
  `testRecorder|rrweb`; the same build with `true` logged `[build] test recording: included`, wrote `testRecorder.js`
  and `rrwebRecord.js`, and made `<script src="/testRecorder.js"></script>` the first child of `<head>`. `dist/` was
  rebuilt with the switch off afterwards. The `404` on `POST /api/test-recordings` with the switch off is covered by
  `test-recording-route.test.ts` (no server was started against the local database).
- **Step 8 — held**: `NODE_ENV=production`, `ENV_VERBOSE_TEST_LOGGING=true` and no `ENV_SPACES_*` stopped at start-up with
  `[config] ENV_VERBOSE_TEST_LOGGING is true in production, so the ENV_SPACES_* settings must be set: …` (exit 1).
- **Steps 5 and 7 — held on a fixture, not on a real recording**: `npm run recordings -- list` named the tester by
  digest (one sitting, one page load); `play 1` served the replay page at a printed `127.0.0.1` address with
  `rrweb-player.js` beside it; `delete --tester` removed the tester's part only after `DELETE` was typed and removed
  nothing on another answer.
- **Steps 3, 4 and the browser parts of 5 — not done here; the developer's**: they need a person logged in through the
  emailed link in a real browser. Until then the success criteria stand as follows:
  - **SC-001** (from `list` to the replay playing in under 5 minutes): the commands run in seconds on the fixture; the
    timing with a real sitting is unchecked.
  - **SC-002** (the replay shows every vote, poll-creation step and error message): the named moments are covered by
    `client-test-recorder.test.ts` (C4/C5 with a stub rrweb); seeing them in a real replay is unchecked.
  - **SC-005** (no visible difference, no prompt): the recorder changes no page script, adds no global, storage key or
    console output (`client-test-recorder.test.ts` C1/C2); looking at the recorded pages is unchecked.
- Step 6 needs a beta deploy and is the developer's.

Walk-through by the developer, reported 2026-12-20 (TWEAK07 in `tweaks.md`): **all manual steps passed**, in a real
browser on a locally built server (`.\devScripts\launch-dev.ps1 -Built`, TWEAK03). That checks what the walk-through of
2026-12-18 left open: steps 3 and 4, the browser parts of step 5, and with them **SC-001**, **SC-002** and **SC-005**.
