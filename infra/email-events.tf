# Delivery reports for invitation emails: Amazon SES publishes what happens to each invitation (delivered, bounced,
# reported as spam, opened) to an SNS topic, which posts it to the app's /api/email-events.
#
# Optional. Everything here is created only when aws_admin_access_key_id and aws_admin_secret_access_key are set in
# infra/secrets.auto.tfvars; with them empty the app runs without ENV_SES_CONFIGURATION_SET and
# ENV_EMAIL_EVENTS_TOPIC_ARN, sends invitations untagged, and answers 404 on the route.
#
# The key is one Terraform uses to manage these four resources. It is not the app's sending key
# (ses_access_key_id), which stays able to send and nothing else.
#
# Click tracking is never enabled: it rewrites the links of an email, and the invitation link carries a token.
#
# First apply: SNS asks the app to confirm the subscription as soon as it exists, which is before the app has been
# deployed with the topic's address. After `npm run deploy`, ask again once:
#   terraform -chdir=infra apply -replace="aws_sns_topic_subscription.email_events[0]"

locals {
  email_events_enabled = nonsensitive(var.aws_admin_access_key_id != "" && var.aws_admin_secret_access_key != "")
  email_events_count   = local.email_events_enabled ? 1 : 0

  # Read only at run time, as ENV_EMAIL_TRANSPORT is: the two settings are refused without it.
  email_events_settings = local.email_events_enabled ? {
    ENV_SES_CONFIGURATION_SET  = aws_sesv2_configuration_set.invitations[0].configuration_set_name
    ENV_EMAIL_EVENTS_TOPIC_ARN = aws_sns_topic.email_events[0].arn
  } : {}
}

provider "aws" {
  region     = local.web_settings.ENV_SES_REGION
  access_key = local.email_events_enabled ? var.aws_admin_access_key_id : "unused"
  secret_key = local.email_events_enabled ? var.aws_admin_secret_access_key : "unused"

  # Without the key nothing is created, so nothing is asked of AWS.
  skip_credentials_validation = !local.email_events_enabled
  skip_requesting_account_id  = !local.email_events_enabled
  skip_metadata_api_check     = true
  skip_region_validation      = true
}

data "aws_caller_identity" "current" {
  count = local.email_events_count
}

resource "aws_sesv2_configuration_set" "invitations" {
  count                  = local.email_events_count
  configuration_set_name = "crowdpoll-invitations"

  # TWEAK06: See specs\20261218-212321-USER-TRACKING for details.
  lifecycle {
    ignore_changes = [delivery_options]
  }
}

resource "aws_sns_topic" "email_events" {
  count = local.email_events_count
  name  = "crowdpoll-email-events"
}

# Only Amazon SES, and only for this account's configuration set, may publish to the topic.
resource "aws_sns_topic_policy" "email_events" {
  count = local.email_events_count
  arn   = aws_sns_topic.email_events[0].arn
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid       = "SesPublishesInvitationEvents"
      Effect    = "Allow"
      Principal = { Service = "ses.amazonaws.com" }
      Action    = "SNS:Publish"
      Resource  = aws_sns_topic.email_events[0].arn
      Condition = {
        StringEquals = { "AWS:SourceAccount" = data.aws_caller_identity.current[0].account_id }
        StringLike   = { "AWS:SourceArn" = aws_sesv2_configuration_set.invitations[0].arn }
      }
    }]
  })
}

resource "aws_sns_topic_subscription" "email_events" {
  count     = local.email_events_count
  topic_arn = aws_sns_topic.email_events[0].arn
  protocol  = "https"
  endpoint  = "${local.web_settings.ENV_PUBLIC_ORIGIN}/api/email-events"
}

resource "aws_sesv2_configuration_set_event_destination" "invitations" {
  count                  = local.email_events_count
  configuration_set_name = aws_sesv2_configuration_set.invitations[0].configuration_set_name
  event_destination_name = "crowdpoll-email-events"

  event_destination {
    enabled              = true
    matching_event_types = ["DELIVERY", "BOUNCE", "COMPLAINT", "OPEN"]

    sns_destination {
      topic_arn = aws_sns_topic.email_events[0].arn
    }
  }

  depends_on = [aws_sns_topic_policy.email_events]
}
