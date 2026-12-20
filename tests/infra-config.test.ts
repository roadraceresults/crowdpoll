import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const infraDir = path.resolve("infra");
const read = (file: string) => readFileSync(path.join(infraDir, file), "utf8");
const tfFiles = () => readdirSync(infraDir).filter((file) => file.endsWith(".tf"));

/** The variable blocks of infra/variables.tf: name, whether sensitive, and the default when one is given. */
function variables(): { name: string; sensitive: boolean; defaultValue?: string }[] {
  const text = read("variables.tf");
  const blocks = [...text.matchAll(/^variable "([^"]+)" \{\r?\n([\s\S]*?)^\}/gm)];
  return blocks.map(([, name, body]) => ({
    name,
    sensitive: /^\s*sensitive\s*=\s*true\s*$/m.test(body),
    defaultValue: /^\s*default\s*=\s*(.+?)\s*$/m.exec(body)?.[1]
  }));
}

describe("infra configuration", () => {
  it("lists every secret of infra/variables.tf in the example secrets file with an empty value", () => {
    const example = read("secrets.auto.tfvars.example");
    const secrets = variables().filter((variable) => variable.sensitive);
    expect(secrets.length).toBeGreaterThanOrEqual(6);
    for (const { name } of secrets) {
      expect(example).toMatch(new RegExp(`^${name}\\s*=\\s*""\\s*$`, "m"));
    }
    for (const { name } of variables().filter((variable) => !variable.sensitive)) {
      expect(example).toMatch(new RegExp(`^# ${name}\\s*=`, "m"));
    }
  });

  it("gives device evidence its secret, and turns collection on, read only at run time", () => {
    const app = read("app.tf");
    expect(variables().find((variable) => variable.name === "device_events_key")?.sensitive).toBe(true);
    expect(read("variables.tf")).toContain("length(trimspace(var.device_events_key)) > 0");
    expect(app).toMatch(/key\s*=\s*"ENV_DEVICE_EVENTS_KEY"\s*\r?\n\s*value\s*=\s*var\.device_events_key\s*\r?\n\s*scope\s*=\s*"RUN_TIME"\s*\r?\n\s*type\s*=\s*"SECRET"/);
    expect(app).toMatch(/ENV_DEVICE_EVENTS_ENABLED\s*=\s*"true"/);
    expect(app).toMatch(/web_run_time_settings\s*=\s*\[[^\]]*"ENV_DEVICE_EVENTS_ENABLED"/);
  });

  it("gives no secret a non-empty default", () => {
    for (const { name, sensitive, defaultValue } of variables()) {
      if (sensitive && defaultValue !== undefined) expect(defaultValue, name).toBe('""');
    }
  });

  it("ignores the plugins, the state and the secrets file", () => {
    const lines = readFileSync(".gitignore", "utf8").split(/\r?\n/);
    for (const line of ["infra/.terraform/", "infra/*.tfstate", "infra/*.tfstate.*", "infra/secrets.auto.tfvars"]) {
      expect(lines).toContain(line);
    }
  });

  it("escapes every App Platform binding, so Terraform passes it on as text", () => {
    for (const file of tfFiles()) {
      const text = read(file);
      for (const binding of ['"${db-', '"${valkey-', '"${fcaptcha.']) {
        expect(text.includes(binding), `${file} holds ${binding}`).toBe(false);
      }
    }
  });

  it("derives FCaptcha's allowed hostnames from the app's domains", () => {
    expect(read("app.tf")).toMatch(/key\s*=\s*"ENV_FCAPTCHA_ALLOWED_HOSTNAMES"\s*\r?\n\s*value\s*=\s*join\(",", local\.domains\)/);
  });

  it("builds the bucket and CDN settings from the bucket and CDN resources", () => {
    const app = read("app.tf");
    expect(app).toMatch(/^\s*ENV_SPACES_BUCKET\s*=\s*digitalocean_spaces_bucket\.crowdpoll\.name\s*$/m);
    expect(app).toMatch(/^\s*ENV_SPACES_CDN_URL\s*=\s*"https:\/\/\$\{digitalocean_cdn\.crowdpoll\.endpoint\}"\s*$/m);
    expect(app).not.toContain("cdn.digitaloceanspaces.com");
  });

  it("trusts App Platform's proxy range in FCaptcha, keeping the private-range default", () => {
    const value = /key\s*=\s*"ENV_FCAPTCHA_TRUSTED_PROXIES"\r?\n\s*value\s*=\s*"([^"]+)"/.exec(read("app.tf"))?.[1] ?? "";
    expect(value.split(",")).toEqual(expect.arrayContaining(["100.64.0.0/10", "10.0.0.0/8", "172.16.0.0/12", "127.0.0.0/8"]));
    expect(readFileSync("fcaptcha-server/start.js", "utf8")).toMatch(/ENV_FCAPTCHA_TRUSTED_PROXIES:\s*"TRUSTED_PROXIES"/);
  });

  it("is the only description of the hosting", () => {
    expect(existsSync(".do/app.yaml")).toBe(false);
  });
});

describe("delivery reports for invitation emails", () => {
  const events = () => read("email-events.tf");

  it("is set up only when Terraform's own AWS key is given, and never needs it", () => {
    for (const name of ["aws_admin_access_key_id", "aws_admin_secret_access_key"]) {
      const variable = variables().find((entry) => entry.name === name)!;
      expect(variable.sensitive, name).toBe(true);
      expect(variable.defaultValue, name).toBe('""');
    }
    expect(events()).toMatch(/email_events_enabled\s*=\s*nonsensitive\(var\.aws_admin_access_key_id != "" && var\.aws_admin_secret_access_key != ""\)/);
    const resources = [...events().matchAll(/^(?:resource|data) "([^"]+)" "[^"]+" \{\r?\n\s*count\s*=\s*local\.email_events_count/gm)].map((match) => match[1]);
    expect(resources.sort()).toEqual([
      "aws_caller_identity",
      "aws_sesv2_configuration_set",
      "aws_sesv2_configuration_set_event_destination",
      "aws_sns_topic",
      "aws_sns_topic_policy",
      "aws_sns_topic_subscription"
    ]);
    expect([...events().matchAll(/^(?:resource|data) "/gm)]).toHaveLength(resources.length);
  });

  it("does not widen the app's sending key", () => {
    expect(events()).not.toContain("var.ses_access_key_id");
    expect(events()).not.toContain("var.ses_secret_access_key");
  });

  it("reports delivery, bounces, complaints and opens, and never clicks", () => {
    expect(events()).toMatch(/matching_event_types\s*=\s*\["DELIVERY", "BOUNCE", "COMPLAINT", "OPEN"\]/);
    expect(events().replace(/^\s*#.*$/gm, "")).not.toMatch(/CLICK/i);
  });

  it("subscribes the app's own route over https", () => {
    expect(events()).toMatch(/protocol\s*=\s*"https"/);
    expect(events()).toContain('endpoint  = "${local.web_settings.ENV_PUBLIC_ORIGIN}/api/email-events"');
  });

  it("lets only Amazon SES publish to the topic, for this account's configuration set", () => {
    expect(events()).toContain('Principal = { Service = "ses.amazonaws.com" }');
    expect(events()).toContain('"AWS:SourceAccount" = data.aws_caller_identity.current[0].account_id');
    expect(events()).toContain('"AWS:SourceArn" = aws_sesv2_configuration_set.invitations[0].arn');
  });

  it("passes the two settings to the app together, read only at run time, from the resources themselves", () => {
    expect(events()).toMatch(/ENV_SES_CONFIGURATION_SET\s*=\s*aws_sesv2_configuration_set\.invitations\[0\]\.configuration_set_name/);
    expect(events()).toMatch(/ENV_EMAIL_EVENTS_TOPIC_ARN\s*=\s*aws_sns_topic\.email_events\[0\]\.arn/);
    expect(read("app.tf")).toMatch(/for_each\s*=\s*local\.email_events_settings\s*\r?\n\s*content \{\s*\r?\n\s*key\s*=\s*env\.key\s*\r?\n\s*value\s*=\s*env\.value\s*\r?\n\s*scope\s*=\s*"RUN_TIME"/);
  });

  // TWEAK06: See specs\20261218-212321-USER-TRACKING for details.
  it("ignores the empty delivery options AWS reads back, and the README policy may set them", () => {
    expect(events()).toMatch(/configuration_set_name = "crowdpoll-invitations"\s*\r?\n(?:\s*#.*\r?\n|\s*\r?\n)*\s*lifecycle \{\s*\r?\n\s*ignore_changes = \[delivery_options\]/);
    expect(readFileSync(path.join(infraDir, "..", "README.md"), "utf8")).toContain('"ses:PutConfigurationSetDeliveryOptions"');
  });

  it("pins the AWS provider exactly, as the others are", () => {
    expect(read("versions.tf")).toMatch(/aws = \{\s*\r?\n\s*source\s*=\s*"hashicorp\/aws"\s*\r?\n\s*version\s*=\s*"= \d+\.\d+\.\d+"/);
    expect(readFileSync(path.join(infraDir, ".terraform.lock.hcl"), "utf8")).toContain('provider "registry.terraform.io/hashicorp/aws"');
  });
});
