# Overview: `specs/20261218-212321-USER-TRACKING`

## Document History

| Record | Value |
|---|---|
| Feature directory | `specs/20261218-212321-USER-TRACKING` |
| Tweak file created | 2026-12-18 21:23 |
| Last updated | 2026-12-20 16:25 |

Legend: `[ ]` open · `[X]` Resolved · `[-]` Resolved (manually)  
(or accepted as-is) by the developer.
Tick `Ready for Implementation` when a tweak is written and may be implemented; leave it empty (the default) while you are still writing it.
Tick `Run Tests` to have this tweak's automated tests written and run; leave it empty (the default) to postpone the run.

"Next" always returns the first `[ ]` item below whose `Ready for Implementation` box is ticked.
"Add" adds an empty tweak, numbered after the highest TWEAK in this file, at the end; "Add 3" adds three (at most 5).

The developer is expected to create the individual tweak requirements in this file, and then run the `/speckit-tweak` command to have the AI implement them, one at a time.  
Each tweak requirement initially carries an empty checkbox; tick it when the item is resolved or consciously accepted.  


# Tweaks

## TWEAK01 AWS Provider Missing From Local Cache  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

It looks like the lock file didn't come over from the user-tracking feature branch.  
What do I need to do?  


```
(base) PS C:\crowdPoll\main> ./devScripts/terraform.ps1 validate
╷
│ Error: registry.terraform.io/hashicorp/aws: there is no package for registry.terraform.io/hashicorp/aws 6.75.0 cached in .terraform/providers
```

### RECOMMENDATION

The lock file did come over:  
`infra/.terraform.lock.hcl` on `main` pins `hashicorp/aws` `6.75.0` with its checksums (merged from `336dbfe`).  
What is missing is the provider itself in this checkout's git-ignored cache, `infra/.terraform/providers`: it holds `digitalocean` and `random` only.  
`devScripts/terraform.ps1` runs its one-time `init` only when the DigitalOcean Linux provider is missing, so it never installed AWS here.  

- What to do now: run `./devScripts/terraform.ps1 init -input=false -lockfile=readonly` once, then `validate` again.  
  It installs the AWS Linux provider from the committed lock file and leaves the lock file unchanged.  
- `devScripts/terraform.ps1` (git-ignored, local only): check all three locked providers (`digitalocean`, `aws`, `random`) for a `linux_amd64` folder, and run the one-time `init -lockfile=readonly` when any is missing, so a provider added to the lock file installs itself on the next command.  
- Tests: none; the script is git-ignored and has no test, and the change is only seen when Docker runs it.  
  A PowerShell parse check stands in.  
- This checkout holds a state file (`infra/terraform.tfstate`), so per TWEAK06 of USER-INTERACTION-LOGGING run Terraform from here only if it is the real state.  

2026-12-18 21:25

### ACCEPTED RECOMMENDATION

- `devScripts/terraform.ps1` (git-ignored, so not committed): the first-run check now looks for `linux_amd64` under `digitalocean/digitalocean`, `hashicorp/aws` and `hashicorp/random`, and runs `init -input=false -lockfile=readonly` when any is missing;  
  a `TWEAK01` comment names this folder.  
- Your next `./devScripts/terraform.ps1 validate` therefore installs the AWS provider first;  
  running `./devScripts/terraform.ps1 init -input=false -lockfile=readonly` yourself does the same.  
- `infra/.terraform.lock.hcl` is unchanged.  
- Tests: none written, since the script is git-ignored and untested;  
  the PowerShell parser reports 0 errors.  
  Not run under Docker, so unverified by a run.  
- Artifacts: none (this session has no spec, plan or tasks).  

2026-12-18 21:25

## TWEAK02 Review The Terraform Plan  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Just want to make sure this looks good:  
```
(base) PS C:\crowdPoll\main> ./devScripts/terraform.ps1 plan
random_password.fcaptcha_secret: Refreshing state... [id=none]
random_password.fcaptcha_verify_secret: Refreshing state... [id=none]
digitalocean_spaces_bucket.crowdpoll: Refreshing state... [id=crowdpoll-cdn]
digitalocean_database_cluster.pg: Refreshing state... [id=f2fed469-c62a-403c-b591-f977e5e2f487]
digitalocean_database_cluster.valkey: Refreshing state... [id=0b8d8225-eb8d-4000-9b4e-10912d7587db]
digitalocean_cdn.crowdpoll: Refreshing state... [id=70849696-1f89-4c99-81ad-4ca98d8c21b0]
digitalocean_spaces_bucket_cors_configuration.crowdpoll: Refreshing state... [id=crowdpoll-cdn]
data.aws_caller_identity.current[0]: Reading...
data.aws_caller_identity.current[0]: Read complete after 0s [id=442426892613]
digitalocean_app.crowdpoll: Refreshing state... [id=21bdc06e-9134-4be0-8920-8fca4110bf4d]
digitalocean_database_firewall.valkey: Refreshing state... [id=0b8d8225-eb8d-4000-9b4e-10912d7587db-20261105170815250800000002]
digitalocean_database_firewall.pg: Refreshing state... [id=f2fed469-c62a-403c-b591-f977e5e2f487-20261105170815100100000001]

Terraform used the selected providers to generate the following execution plan. Resource actions are indicated with the
following symbols:
  + create
  ~ update in-place

Terraform will perform the following actions:

  # aws_sesv2_configuration_set.invitations[0] will be created
  + resource "aws_sesv2_configuration_set" "invitations" {
      + arn                    = (known after apply)
      + configuration_set_name = "crowdpoll-invitations"
      + id                     = (known after apply)
      + region                 = "ca-central-1"
      + tags_all               = (known after apply)

      + reputation_options (known after apply)

      + sending_options (known after apply)
    }

  # aws_sesv2_configuration_set_event_destination.invitations[0] will be created
  + resource "aws_sesv2_configuration_set_event_destination" "invitations" {
      + configuration_set_name = "crowdpoll-invitations"
      + event_destination_name = "crowdpoll-email-events"
      + id                     = (known after apply)
      + region                 = "ca-central-1"

      + event_destination {
          + enabled              = true
          + matching_event_types = [
              + "BOUNCE",
              + "COMPLAINT",
              + "DELIVERY",
              + "OPEN",
            ]

          + sns_destination {
              + topic_arn = (known after apply)
            }
        }
    }

  # aws_sns_topic.email_events[0] will be created
  + resource "aws_sns_topic" "email_events" {
      + arn                         = (known after apply)
      + beginning_archive_time      = (known after apply)
      + content_based_deduplication = false
      + fifo_throughput_scope       = (known after apply)
      + fifo_topic                  = false
      + id                          = (known after apply)
      + maximum_message_size        = (known after apply)
      + name                        = "crowdpoll-email-events"
      + name_prefix                 = (known after apply)
      + owner                       = (known after apply)
      + policy                      = (known after apply)
      + region                      = "ca-central-1"
      + signature_version           = (known after apply)
      + tags_all                    = (known after apply)
      + tracing_config              = (known after apply)
    }

  # aws_sns_topic_policy.email_events[0] will be created
  + resource "aws_sns_topic_policy" "email_events" {
      + arn    = (known after apply)
      + id     = (known after apply)
      + owner  = (known after apply)
      + policy = (known after apply)
      + region = "ca-central-1"
    }

  # aws_sns_topic_subscription.email_events[0] will be created
  + resource "aws_sns_topic_subscription" "email_events" {
      + arn                             = (known after apply)
      + confirmation_timeout_in_minutes = 1
      + confirmation_was_authenticated  = (known after apply)
      + endpoint                        = "https://crowdpoll.vote/api/email-events"
      + endpoint_auto_confirms          = false
      + filter_policy_scope             = (known after apply)
      + id                              = (known after apply)
      + owner_id                        = (known after apply)
      + pending_confirmation            = (known after apply)
      + protocol                        = "https"
      + raw_message_delivery            = false
      + region                          = "ca-central-1"
      + topic_arn                       = (known after apply)
    }

  # digitalocean_app.crowdpoll will be updated in-place
  ~ resource "digitalocean_app" "crowdpoll" {
        id                   = "21bdc06e-9134-4be0-8920-8fca4110bf4d"
        # (9 unchanged attributes hidden)

      ~ spec {
            name                            = "crowdpoll"
            # (6 unchanged attributes hidden)

          ~ service {
                name               = "web"
                # (9 unchanged attributes hidden)

              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }

                # (78 unchanged blocks hidden)
            }
          ~ service {
                name               = "fcaptcha"
                # (9 unchanged attributes hidden)

              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }

                # (7 unchanged blocks hidden)
            }

            # (5 unchanged blocks hidden)
        }
    }

Plan: 5 to add, 1 to change, 0 to destroy.

───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

Note: You didn't use the -out option to save this plan, so Terraform can't guarantee to take exactly these actions if
you run "terraform apply" now.
(base) PS C:\crowdPoll\main>
```

### RECOMMENDATION

The plan matches what `infra/` gained since this checkout's state was written (2026-12-08): `0 to destroy`, and no database, bucket or CDN changes.  

- The 5 AWS resources are `infra/email-events.tf` (STREAMLINE-POLL-CREATION delivery reports).  
  They are created because `aws_admin_access_key_id` is set in `infra/secrets.auto.tfvars`.  
- `web`: 15 env blocks out and 19 in is a net gain of 4, the 4 new settings:  
  - `ENV_VERBOSE_TEST_LOGGING` = `false` (no recorder in the build);  
  - `ENV_TEST_LOGGING_EMAILS` (empty: not in your secrets file);  
  - `ENV_SES_CONFIGURATION_SET` and `ENV_EMAIL_EVENTS_TOPIC_ARN`.  
  The other blocks shown are the list shifting position, not new values.  
- `ENV_DEVICE_EVENTS_ENABLED` goes from `false` to `true` (LOGIN-VERIFICATION-CODE, `ca1ba38`): device fingerprints start being recorded.  
  `device_events_key` is set (64 characters), so the app will start.  
- `fcaptcha`: 3 env blocks out and 3 in, with no config change to that service.  
  They are probably its three `SECRET` envs being compared again, which changes nothing.  
  If they still show in a plan run after the apply, they are provider noise.  

Before you apply:  

- The apply changes the app spec, so App Platform starts a new deployment built from the current `main` (`d8b2e33`).  
  That is effectively a release.  
  The full test suite has not run since `1509f92`, so run `npm install` and `npm test` first.  
- Use `./devScripts/terraform.ps1 plan -out=tfplan` and then `./devScripts/terraform.ps1 apply tfplan`, so the apply does exactly what you reviewed.  
- Afterwards:  
  - run `npm run deploy` if the new deployment did not already ship the `/api/email-events` route with the topic set;  
  - then confirm the SNS subscription once with `./devScripts/terraform.ps1 apply '-replace=aws_sns_topic_subscription.email_events[0]'` (README, Delivery reports);  
  - check that a second `plan` reports `No changes.`;  
  - back up `infra/terraform.tfstate` in encrypted form.  

No code change is needed.  

2026-12-18 21:30

### ACCEPTED RECOMMENDATION

- Review only: no code, test or infra file was changed.  
  Nothing a test can check.  
- The plan is consistent with `infra/` on `main`.  
  The points to act on are the release that the apply triggers, running the tests first, applying a saved plan, and the subscription replace after the deploy.  
- I applied nothing: `terraform apply` stays yours to run.  
- `infra/tfplan` holds the secrets in plain text and is not git-ignored:  
  delete it after the apply and never commit it.  

2026-12-18 21:30

## TWEAK03 Plan Repeats Until Applied  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Running it a 2nd time, 3rd time etc always gives :
 5 to add, 1 to change, 0 to destroy.

```
(base) PS C:\crowdPoll\main> ./devScripts/terraform.ps1 plan -out=tfplan
random_password.fcaptcha_verify_secret: Refreshing state... [id=none]
random_password.fcaptcha_secret: Refreshing state... [id=none]
digitalocean_spaces_bucket.crowdpoll: Refreshing state... [id=crowdpoll-cdn]
digitalocean_database_cluster.valkey: Refreshing state... [id=0b8d8225-eb8d-4000-9b4e-10912d7587db]
digitalocean_database_cluster.pg: Refreshing state... [id=f2fed469-c62a-403c-b591-f977e5e2f487]
digitalocean_cdn.crowdpoll: Refreshing state... [id=70849696-1f89-4c99-81ad-4ca98d8c21b0]
digitalocean_spaces_bucket_cors_configuration.crowdpoll: Refreshing state... [id=crowdpoll-cdn]
data.aws_caller_identity.current[0]: Reading...
data.aws_caller_identity.current[0]: Read complete after 0s [id=442426892613]
digitalocean_app.crowdpoll: Refreshing state... [id=21bdc06e-9134-4be0-8920-8fca4110bf4d]
digitalocean_database_firewall.valkey: Refreshing state... [id=0b8d8225-eb8d-4000-9b4e-10912d7587db-20261105170815250800000002]
digitalocean_database_firewall.pg: Refreshing state... [id=f2fed469-c62a-403c-b591-f977e5e2f487-20261105170815100100000001]

Terraform used the selected providers to generate the following execution plan. Resource actions are indicated with the following symbols:
  + create
  ~ update in-place

Terraform will perform the following actions:

  # aws_sesv2_configuration_set.invitations[0] will be created
  + resource "aws_sesv2_configuration_set" "invitations" {
      + arn                    = (known after apply)
      + configuration_set_name = "crowdpoll-invitations"
      + id                     = (known after apply)
      + region                 = "ca-central-1"
      + tags_all               = (known after apply)

      + reputation_options (known after apply)

      + sending_options (known after apply)
    }

  # aws_sesv2_configuration_set_event_destination.invitations[0] will be created
  + resource "aws_sesv2_configuration_set_event_destination" "invitations" {
      + configuration_set_name = "crowdpoll-invitations"
      + event_destination_name = "crowdpoll-email-events"
      + id                     = (known after apply)
      + region                 = "ca-central-1"

      + event_destination {
          + enabled              = true
          + matching_event_types = [
              + "BOUNCE",
              + "COMPLAINT",
              + "DELIVERY",
              + "OPEN",
            ]

          + sns_destination {
              + topic_arn = (known after apply)
            }
        }
    }

  # aws_sns_topic.email_events[0] will be created
  + resource "aws_sns_topic" "email_events" {
      + arn                         = (known after apply)
      + beginning_archive_time      = (known after apply)
      + content_based_deduplication = false
      + fifo_throughput_scope       = (known after apply)
      + fifo_topic                  = false
      + id                          = (known after apply)
      + maximum_message_size        = (known after apply)
      + name                        = "crowdpoll-email-events"
      + name_prefix                 = (known after apply)
      + owner                       = (known after apply)
      + policy                      = (known after apply)
      + region                      = "ca-central-1"
      + signature_version           = (known after apply)
      + tags_all                    = (known after apply)
      + tracing_config              = (known after apply)
    }

  # aws_sns_topic_policy.email_events[0] will be created
  + resource "aws_sns_topic_policy" "email_events" {
      + arn    = (known after apply)
      + id     = (known after apply)
      + owner  = (known after apply)
      + policy = (known after apply)
      + region = "ca-central-1"
    }

  # aws_sns_topic_subscription.email_events[0] will be created
  + resource "aws_sns_topic_subscription" "email_events" {
      + arn                             = (known after apply)
      + confirmation_timeout_in_minutes = 1
      + confirmation_was_authenticated  = (known after apply)
      + endpoint                        = "https://crowdpoll.vote/api/email-events"
      + endpoint_auto_confirms          = false
      + filter_policy_scope             = (known after apply)
      + id                              = (known after apply)
      + owner_id                        = (known after apply)
      + pending_confirmation            = (known after apply)
      + protocol                        = "https"
      + raw_message_delivery            = false
      + region                          = "ca-central-1"
      + topic_arn                       = (known after apply)
    }

  # digitalocean_app.crowdpoll will be updated in-place
  ~ resource "digitalocean_app" "crowdpoll" {
        id                   = "21bdc06e-9134-4be0-8920-8fca4110bf4d"
        # (9 unchanged attributes hidden)

      ~ spec {
            name                            = "crowdpoll"
            # (6 unchanged attributes hidden)

          ~ service {
                name               = "web"
                # (9 unchanged attributes hidden)

              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }

                # (78 unchanged blocks hidden)
            }
          ~ service {
                name               = "fcaptcha"
                # (9 unchanged attributes hidden)

              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              - env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }
              + env {
                  # At least one attribute in this block is (or was) sensitive,
                  # so its contents will not be displayed.
                }

                # (7 unchanged blocks hidden)
            }

            # (5 unchanged blocks hidden)
        }
    }

Plan: 5 to add, 1 to change, 0 to destroy.

────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

Saved the plan to: tfplan

To perform exactly these actions, run the following command to apply:
    terraform apply "tfplan"
(base) PS C:\crowdPoll\main>
```

### RECOMMENDATION

This is expected.  
`plan` only compares and never changes anything, and `plan -out=tfplan` only saves the comparison to a file.  
So every plan shows the same 5 to add and 1 to change until `apply` is run.  

- To make the changes:  
  - run `./devScripts/terraform.ps1 apply tfplan` (after `npm install` and `npm test`, since the apply releases the current `main`);  
  - then do the follow-ups from TWEAK02: `npm run deploy` if needed, then the subscription `-replace`.  
- After the apply, a new `plan` should say `No changes.`  
  If only the `fcaptcha` and `web` env blocks still show then, they are provider noise from the `SECRET` values (TWEAK02).  
- `infra/tfplan` (2026-12-19 20:50) is untracked and holds the secrets in plain text: delete it after the apply and do not commit it.  
  A saved plan becomes stale once anything changes, and Terraform then refuses it, so make a new one if you wait.  
- No code change, and nothing a test can check.  

2026-12-19 20:57

### ACCEPTED RECOMMENDATION

- Explanation only: no code, test or infra file changed.  
- I applied nothing: `terraform apply` stays yours to run.  

2026-12-19 20:57

## TWEAK04 Terraform IAM User Lacks SES And SNS Rights  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

From branch=user-tracking : 
```
Nothing is added on this page itself: the answer is inside the policy `sesSendEmail`, which the screenshot does not show.  
Open it with the `+` beside its name and look at `Resource`.  
If `Resource` is `"*"`, nothing needs to be added.  
If `Resource` lists ARNs, add `arn:aws:ses:ca-central-1:<account id>:configuration-set/crowdpoll-invitations` to the list, and keep what is there.

```json
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "SendAsCrowdPollOnly",
            "Effect": "Allow",
            "Action": [
                "ses:SendEmail",
                "ses:SendRawEmail"
            ],
            "Resource": [
                "arn:aws:ses:ca-central-1:xxxxxxxxxxxxxx:identity/mail.crowdpoll.vote",
                "arn:aws:ses:ca-central-1:xxxxxxxxxxxxxx:configuration-set/crowdpoll-invitations"
            ],
            "Condition": {
                "StringLike": {
                    "ses:FromAddress": [
                        "no-reply@mail.crowdpoll.vote",
                        "*<no-reply@mail.crowdpoll.vote>"
                    ]
                }
            }
        }
    ]
}
```

The terraform apply gives me these errors:  
```

(base) PS C:\crowdPoll\main> ./devScripts/terraform.ps1 apply tfplan
aws_sesv2_configuration_set.invitations[0]: Creating...
aws_sns_topic.email_events[0]: Creating...
╷
│ Error: creating AWS SESv2 (Simple Email V2) Configuration Set (crowdpoll-invitations): operation error SESv2: CreateConfigurationSet, https response error StatusCode: 403, RequestID: cae420d4-fd0d-4eba-ba65-812de583812a, api error AccessDeniedException: User: arn:aws:iam::442426892613:user/Terraform is not authorized to perform: ses:CreateConfigurationSet on resource: arn:aws:ses:ca-central-1:442426892613:configuration-set/crowdpoll-invitations because no identity-based policy allows the ses:CreateConfigurationSet action
│
│   with aws_sesv2_configuration_set.invitations[0],
│   on email-events.tf line 44, in resource "aws_sesv2_configuration_set" "invitations":
│   44: resource "aws_sesv2_configuration_set" "invitations" {
│
╵
╷
│ Error: creating SNS Topic (crowdpoll-email-events): operation error SNS: CreateTopic, https response error StatusCode: 403, RequestID: c4b92372-ef64-59ab-8475-40d3d63c4db2, AuthorizationError: User: arn:aws:iam::442426892613:user/Terraform is not authorized to perform: SNS:CreateTopic on resource: arn:aws:sns:ca-central-1:442426892613:crowdpoll-email-events because no identity-based policy allows the SNS:CreateTopic action
│
│   with aws_sns_topic.email_events[0],
│   on email-events.tf line 49, in resource "aws_sns_topic" "email_events":
│   49: resource "aws_sns_topic" "email_events" {
│
╵
```

### RECOMMENDATION

Your edit to `sesSendEmail` is right, but it is for the app's sending user.  
The apply failed for a different user: `user/Terraform`, the key in `aws_admin_access_key_id`, which has no right to create the configuration set or the topic.  
Nothing was created, and `digitalocean_app` was not changed, because it waits for the topic's ARN.  
So no release happened.  

- In IAM, attach a policy to the user `Terraform` that allows managing exactly `configuration-set/crowdpoll-invitations` and the topic `crowdpoll-email-events`.  
  The full JSON is now in `README.md`, under Delivery reports:  
  - SES: `CreateConfigurationSet`, `GetConfigurationSet`, `DeleteConfigurationSet`, and create, get, update and delete `ConfigurationSetEventDestination`, plus the tag actions;  
  - SNS: `CreateTopic`, `DeleteTopic`, `Get`/`SetTopicAttributes`, `Subscribe`, `Unsubscribe`, `ListSubscriptionsByTopic`, `Get`/`SetSubscriptionAttributes`, plus the tag actions, on the topic and `crowdpoll-email-events:*`.  
- Then make a new plan, because the failed apply used up `tfplan`:  
  `./devScripts/terraform.ps1 plan -out=tfplan`, then `./devScripts/terraform.ps1 apply tfplan`.  
- `README.md`: add that policy after the Delivery reports paragraph, with `<account-id>` as a placeholder.  
  Also say that a sending key whose policy lists resources needs the configuration set's ARN.  
- Tests: none, since this is a documentation-only change.  

2026-12-19 21:24

### ACCEPTED RECOMMENDATION

- `README.md` (Delivery reports): added the IAM policy for the Terraform user, and the note on the sending key's configuration-set ARN.  
- No code or infra file changed.  
  No test, since nothing in the change is observable by one.  
- Your next steps:  
  - attach the policy to `user/Terraform`;  
  - run a new `plan -out=tfplan`, then `apply tfplan`;  
  - after the deploy, do the subscription `-replace`;  
  - delete `infra/tfplan`.  
- I applied nothing.  

2026-12-19 21:24

## TWEAK05 IAM Policy Name  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

Regrading the previous TWEAK,
does it matter what I set "Policy Name"?  
Or is that just so I can identify it there?

![alt text](image.png)

### RECOMMENDATION

The name is only a label for you in IAM.  
Nothing in `infra/` or the app refers to it, so any name the console accepts works, for example `crowdpollTerraformEmailEvents`.  

- Creating the policy does not give it to anyone.  
  Afterwards open IAM, then Users, then `Terraform`, then Add permissions, then Attach policies directly, and attach it.  
  Until then the apply fails with the same 403.  
- The blue note (`some actions, resources, or conditions that do not provide permissions`) is a warning, not an error.  
  IAM shows it when an action in a statement cannot be limited to that statement's resource type.  
  The rights the apply needs (`CreateConfigurationSet`, `CreateTopic`, `Subscribe` and the rest) are granted.  
- `Pinpoint Email` appears beside `SES v2` because IAM lists the SES v2 actions under both service names.  
  That is expected.  
- No code change, and nothing a test can check.  

2026-12-20 03:20

### ACCEPTED RECOMMENDATION

- Answer only: no file changed besides this record.  
- Next for you:  
  - name and create the policy, then attach it to `user/Terraform`;  
  - run `./devScripts/terraform.ps1 plan -out=tfplan`, then `./devScripts/terraform.ps1 apply tfplan`.  

2026-12-20 03:20

## TWEAK06 Configuration Set Update Refused  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I'm trying to figuyre out what changed since yesterday when `terraform apply` worked great.  
Any help you can give would be appreciated.  

```
(base) PS C:\crowdPoll\main> ./devScripts/terraform.ps1 apply tfplan3
aws_sesv2_configuration_set.invitations[0]: Modifying... [id=crowdpoll-invitations]
╷
│ Error: updating AWS SESv2 (Simple Email V2) Configuration Set (crowdpoll-invitations): operation error SESv2: PutConfigurationSetDeliveryOptions, https response error StatusCode: 403, RequestID: 9d60a053-4b89-4f0a-a20e-ea5c2bf10104, api error AccessDeniedException: User: arn:aws:iam::xxxxx:user/Terraform is not authorized to perform: ses:PutConfigurationSetDeliveryOptions on resource: arn:aws:ses:ca-central-1:xxxx:configuration-set/crowdpoll-invitations because no identity-based policy allows the ses:PutConfigurationSetDeliveryOptions action
│
│   with aws_sesv2_configuration_set.invitations[0],
│   on email-events.tf line 44, in resource "aws_sesv2_configuration_set" "invitations":
│   44: resource "aws_sesv2_configuration_set" "invitations" {
│
```

### RECOMMENDATION

Nothing you changed caused this.  
Your only change to `infra/` since yesterday is `ENV_VERBOSE_TEST_LOGGING` = `true` in `infra/app.tf`.  
Yesterday's apply created the configuration set, and AWS then reported back an empty `delivery_options` block (`max_delivery_seconds` = `0`, `tls_policy` = `""`).  
That block is in `infra/terraform.tfstate.backup`.  
`email-events.tf` sets no delivery options, so today's plan wanted to clear the block.  
Clearing it calls `ses:PutConfigurationSetDeliveryOptions`, which the Terraform user's policy does not grant.  
This is a known read-back quirk of the AWS provider, and it would recur after every refresh.  
The apply stopped there, and `digitalocean_app` depends on the configuration set, so the app (and your `ENV_VERBOSE_TEST_LOGGING` change) was not updated.  

- `infra/email-events.tf`: add `lifecycle { ignore_changes = [delivery_options] }` to `aws_sesv2_configuration_set.invitations`, with a `TWEAK06` comment.  
  We set no delivery options, so ignoring them loses nothing.  
- `README.md`, the Terraform user's policy: add `ses:PutConfigurationSetDeliveryOptions`, `ReputationOptions`, `SendingOptions`, `SuppressionOptions`, `TrackingOptions` and `VdmOptions`.  
  The provider calls these whenever it updates the set.  
  Add the same actions to the policy in IAM.  
- `tests/infra-config.test.ts`: a test that the `lifecycle` block is there and that the README policy names `ses:PutConfigurationSetDeliveryOptions` (written, not run).  
- Then: `./devScripts/terraform.ps1 plan -out=tfplan4`.  
  The configuration set should no longer show, then `apply tfplan4`, and delete `infra/tfplan3` and `tfplan4`.  

2026-12-20 12:31

### ACCEPTED RECOMMENDATION

- `infra/email-events.tf`: `lifecycle { ignore_changes = [delivery_options] }` on the configuration set, with a `TWEAK06` comment.  
- `README.md`: the six `ses:PutConfigurationSet*Options` actions added to the Terraform user's policy.  
- `tests/infra-config.test.ts`: added `ignores the empty delivery options AWS reads back, and the README policy may set them`.  
  Tests postponed (Run Tests not ticked), so the test was not run and the tweak is unverified by a run.  
  `npx tsc --noEmit` passed.  
  `terraform validate` was not run, because it needs Docker.  
- Artifacts: none.  
- Next for you:  
  - add the six actions to the policy in IAM (optional once `ignore_changes` is in, but it covers future updates);  
  - make a new plan, then apply it.  

2026-12-20 12:31

## TWEAK07 Terraform Validate Passes  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
FYI:
```
(base) PS C:\crowdPoll\main> ./devScripts/terraform.ps1 validate
Success! The configuration is valid.

(base) PS C:\crowdPoll\main>
```

### RECOMMENDATION

Noted: `terraform validate` passes with TWEAK06's `lifecycle` block, which covers the check TWEAK06 could not run.  
Nothing to change.  

- Next:  
  - `./devScripts/terraform.ps1 plan -out=tfplan4` (the configuration set should no longer appear);  
  - then `./devScripts/terraform.ps1 apply tfplan4`;  
  - then delete `infra/tfplan3` and `infra/tfplan4`.  

2026-12-20 12:38

### ACCEPTED RECOMMENDATION

- Information only: no file changed besides this record.  
- TWEAK06's change to `infra/email-events.tf` is now confirmed valid by `terraform validate`.  

2026-12-20 12:38

## TWEAK08 Setting ENV_TEST_LOGGING_EMAILS In Production  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

I'm not understanding how to set `ENV_TEST_LOGGING_EMAILS` 

I have it in the environment when I run terraform  
and whe I do `npm run deploy`  

`ENV_TEST_LOGGING_EMAILS        user1@crowdpoll.vote` 

and I tried setting it in terraform.tfstate:  
```json
                      {
                        "key": "ENV_TEST_LOGGING_EMAILS",
                        "scope": "RUN_TIME",
                        "type": "SECRET",
                        "value": ""
                      }
```
but I think that gets overwritten. 

The startup on Digital Ocean shows:   
```
Dec 20 18:54:10  [test-recording] Recording available for 0 tester(s); store: spaces
Dec 20 18:54:10  [search] postgres is serving home search
```

The enviroment on DO shows:  
![alt text](image-1.png)

We don't really need to encrupt that do we?  
Then we could see the value.  

This shows no recordings: 
```
(base) PS C:\crowdPoll\main> npm run recordings -- list

> crowdpoll.vote@0.2.0 recordings
> tsx devScripts/recordings.ts list

[recordings] Source: Spaces bucket "crowdpoll-cdn"
No recordings.
```

Can you see what I am doing wrong.  

On localhost, the logging is working great. 

### RECOMMENDATION

Terraform gives the app `ENV_TEST_LOGGING_EMAILS` from the variable `test_logging_emails` (`infra/app.tf`).  
That variable is read from `infra/secrets.auto.tfvars`, which had no `test_logging_emails` line, so it defaulted to `""`.  
That is why the start-up line says `0 tester(s)`, and why `recordings list` is empty.  

- An `ENV_*` variable in your shell does not reach Terraform:  
  it reads only `TF_VAR_<name>` variables, and `devScripts/terraform.ps1` passes only `DIGITALOCEAN_TOKEN` into its container.  
- `npm run deploy` starts a release of the spec DigitalOcean already holds, so your shell's environment never reaches DigitalOcean either.  
- Editing `terraform.tfstate` does not change DigitalOcean.  
  The next refresh overwrites the edit, and a hand edit can break the state.  
  The file still parses, so no harm was done.  
- Fix: add `test_logging_emails = "user1@crowdpoll.vote"` to `infra/secrets.auto.tfvars` (commas between several addresses), then plan and apply.  
  The apply updates the env and releases.  
  The start-up line should then say `Recording available for 1 tester(s)`.  
- Encryption: keep it `SECRET`.  
  The value is the testers' email addresses, which is personal data;  
  the project keeps full addresses out of logs and consoles (CLAUDE.md), and `variables.tf` marks the variable `sensitive`.  
  You can see the value in `infra/secrets.auto.tfvars`, and the start-up line's tester count confirms it reached the app.  
- No code change, so no test.  

2026-12-20 15:18

### ACCEPTED RECOMMENDATION

- `infra/secrets.auto.tfvars` (git-ignored, not committed): added `test_logging_emails = "user1@crowdpoll.vote"` with the example file's comment, after `device_events_key`.  
- No code, test or documentation change:  
  `README.md` (Beta-tester recording) and `secrets.auto.tfvars.example` already name the setting.  
- Next for you:  
  - run `./devScripts/terraform.ps1 plan -out=tfplan7` (expect `web` env changes), then `./devScripts/terraform.ps1 apply tfplan7`;  
  - check for the `1 tester(s)` start-up line;  
  - sign in as `user1@crowdpoll.vote` and browse, then run `npm run recordings -- list`;  
  - delete `infra/tfplan3`, `tfplan5`, `tfplan6` and `tfplan7`.  

2026-12-20 15:18

## TWEAK09 Mermaid Semicolons In Sequence Diagrams  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  

The mermaid diagram on line 269 of ARCHITECTURE.md 
has a parse error:  
![alt text](image-2.png)

### RECOMMENDATION

In a mermaid `sequenceDiagram`, a bare `;` ends the statement.  
So the vote path's line 17, `B-->>V: counts from the answer, the vote's message (Undo); a refusal restores the earlier choice`, splits into a message plus a fragment with no arrow, which is the parse error.  
Seven more sequence-diagram messages in `ARCHITECTURE.md` hold a bare `;` and would fail the same way: lines 63, 65, 290, 1509, 1861, 1922 and 1928.  
Semicolons in flowchart and ER labels are inside quotes and are fine.  

- `ARCHITECTURE.md`: write each such `;` as mermaid's entity `#59;`, which renders as `;`, so the wording is unchanged.  
- `tests/architecture-diagrams.test.ts` (new): fails when a sequence diagram in `ARCHITECTURE.md` holds a bare `;` (written, not run).  

2026-12-20 16:23

### ACCEPTED RECOMMENDATION

- `ARCHITECTURE.md`: `;` → `#59;` in 8 sequence-diagram messages (lines 63, 65, 286, 290, 1509, 1861, 1922, 1928).  
- `tests/architecture-diagrams.test.ts`: new test `writes a semicolon in a sequence diagram as #59;, since a bare one ends the statement`.  
  Tests postponed (Run Tests not ticked), so the test was not run and the tweak is unverified by a run.  
  `npx tsc --noEmit` passed.  
  The diagrams were not rendered here: check the vote path in your preview.  
- Artifacts: none.  

2026-12-20 16:23

## TWEAK10 Mermaid Fence Not Closed  
[x] Ready for Implementation  
[X] Resolved  
[ ] Run Tests  
Also line 1501:

![alt text](image-3.png)

### RECOMMENDATION

The colours diagram's closing fence at `ARCHITECTURE.md` line 1516 reads ``` Only the wizard`, with the next paragraph's first words after it.  
A fence with text after it does not close the block.  
So the following paragraph became part of the diagram, and mermaid's line 15 is that prose.  
It is the only fence like this in `ARCHITECTURE.md`, `README.md`, `CLAUDE.md` and `CLAUDE_COMPLETE.md`.  

- `ARCHITECTURE.md`: put the closing fence on its own line, then a blank line, then `Only the wizard`.  
  The prose is unchanged.  
- `tests/architecture-diagrams.test.ts`: add a test that no line of `ARCHITECTURE.md` is a fence followed by text (written, not run).  

2026-12-20 16:25

### ACCEPTED RECOMMENDATION

- `ARCHITECTURE.md` line 1516: the fence is closed on its own line, and `Only the wizard` starts the next paragraph.  
- `tests/architecture-diagrams.test.ts`: added `closes every code block with a fence on its own line`.  
  Tests postponed (Run Tests not ticked), so the test was not run and the tweak is unverified by a run.  
  `npx tsc --noEmit` passed.  
- Artifacts: none.  

2026-12-20 16:25

## TWEAK11 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK12 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK13 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK14 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK15 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK16 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

## TWEAK17 <short title here>  
[ ] Ready for Implementation  
[ ] Resolved  
[ ] Run Tests  
tweak requirements...  

