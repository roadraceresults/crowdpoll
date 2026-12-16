/**
 * The check that a message posted to the delivery-report route was signed by Amazon SNS. The test signs with its own
 * key and serves the matching public key where the signing certificate would be.
 */
import { createSign, generateKeyPairSync } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { forgetCertificates, isSnsUrl, stringToSign, verifySnsMessage, type SnsMessage } from "../src/email/snsSignature.js";

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const PEM = publicKey.export({ type: "spki", format: "pem" }) as string;
const CERT_URL = "https://sns.ca-central-1.amazonaws.com/SimpleNotificationService-0123456789abcdef.pem";

function signed(fields: SnsMessage, version: "1" | "2" = "2"): SnsMessage {
  const message: SnsMessage = { SignatureVersion: version, SigningCertURL: CERT_URL, ...fields };
  const text = stringToSign(message)!;
  return { ...message, Signature: createSign(version === "1" ? "RSA-SHA1" : "RSA-SHA256").update(text, "utf8").sign(privateKey, "base64") };
}

const NOTIFICATION: SnsMessage = {
  Type: "Notification",
  MessageId: "11111111-2222-3333-4444-555555555555",
  TopicArn: "arn:aws:sns:ca-central-1:123456789012:email-events",
  Message: '{"eventType":"Delivery"}',
  Timestamp: "2026-12-11T10:00:00.000Z"
};
const CONFIRMATION: SnsMessage = {
  Type: "SubscriptionConfirmation",
  MessageId: "66666666-7777-8888-9999-000000000000",
  TopicArn: "arn:aws:sns:ca-central-1:123456789012:email-events",
  Message: "You have chosen to subscribe to the topic.",
  Timestamp: "2026-12-11T10:00:00.000Z",
  Token: "token-value",
  SubscribeURL: "https://sns.ca-central-1.amazonaws.com/?Action=ConfirmSubscription&Token=token-value"
};

let fetched: string[] = [];
const serve = async (url: string) => {
  fetched.push(url);
  return PEM;
};

beforeEach(() => {
  fetched = [];
  forgetCertificates();
});

describe("the string a message is signed over", () => {
  it("lists a notification's fields in order, with Subject only when the message has one", () => {
    expect(stringToSign(NOTIFICATION)).toBe(
      'Message\n{"eventType":"Delivery"}\nMessageId\n11111111-2222-3333-4444-555555555555\nTimestamp\n2026-12-11T10:00:00.000Z\nTopicArn\narn:aws:sns:ca-central-1:123456789012:email-events\nType\nNotification\n'
    );
    expect(stringToSign({ ...NOTIFICATION, Subject: "Hello" })).toContain("MessageId\n11111111-2222-3333-4444-555555555555\nSubject\nHello\nTimestamp\n");
  });

  it("lists a subscription confirmation's fields, with its SubscribeURL and Token", () => {
    expect(stringToSign(CONFIRMATION)).toBe(
      "Message\nYou have chosen to subscribe to the topic.\nMessageId\n66666666-7777-8888-9999-000000000000\nSubscribeURL\nhttps://sns.ca-central-1.amazonaws.com/?Action=ConfirmSubscription&Token=token-value\nTimestamp\n2026-12-11T10:00:00.000Z\nToken\ntoken-value\nTopicArn\narn:aws:sns:ca-central-1:123456789012:email-events\nType\nSubscriptionConfirmation\n"
    );
  });

  it("is null for a type it does not know and for a missing field", () => {
    expect(stringToSign({ ...NOTIFICATION, Type: "Other" })).toBeNull();
    const { Timestamp: _timestamp, ...withoutTimestamp } = NOTIFICATION;
    expect(stringToSign(withoutTimestamp)).toBeNull();
    const { Token: _token, ...withoutToken } = CONFIRMATION;
    expect(stringToSign(withoutToken)).toBeNull();
  });
});

describe("verifySnsMessage", () => {
  it("accepts a signed notification and a signed subscription confirmation, in both signature versions", async () => {
    for (const version of ["1", "2"] as const) {
      expect(await verifySnsMessage(signed(NOTIFICATION, version), serve), version).toBe(true);
      expect(await verifySnsMessage(signed({ ...NOTIFICATION, Subject: "Hello" }, version), serve), version).toBe(true);
      expect(await verifySnsMessage(signed(CONFIRMATION, version), serve), version).toBe(true);
    }
  });

  it("refuses a message with a changed field", async () => {
    const message = signed(NOTIFICATION);
    for (const change of [{ Message: '{"eventType":"Bounce"}' }, { TopicArn: "arn:aws:sns:ca-central-1:123456789012:other" }, { Timestamp: "2026-12-12T10:00:00.000Z" }, { MessageId: "x" }, { Subject: "Added" }]) {
      expect(await verifySnsMessage({ ...message, ...change }, serve), JSON.stringify(change)).toBe(false);
    }
  });

  it("refuses a message signed by another key", async () => {
    const other = generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey;
    const forged = { ...signed(NOTIFICATION), Signature: createSign("RSA-SHA256").update(stringToSign(NOTIFICATION)!, "utf8").sign(other, "base64") };
    expect(await verifySnsMessage(forged, serve)).toBe(false);
  });

  it("never fetches a certificate from anywhere but an SNS address over https", async () => {
    const bad = [
      "http://sns.ca-central-1.amazonaws.com/cert.pem",
      "https://sns.ca-central-1.amazonaws.com.attacker.example/cert.pem",
      "https://attacker.example/sns.ca-central-1.amazonaws.com/cert.pem",
      "https://s3.amazonaws.com/bucket/cert.pem",
      "https://sns.ca-central-1.amazonaws.com:8443/cert.pem",
      "https://user@sns.ca-central-1.amazonaws.com/cert.pem",
      "https://sns.ca-central-1.amazonaws.com/cert.txt",
      "not a url"
    ];
    for (const url of bad) {
      expect(await verifySnsMessage(signed({ ...NOTIFICATION, SigningCertURL: url }), serve), url).toBe(false);
    }
    expect(fetched).toEqual([]);
    expect(isSnsUrl("https://sns.us-east-1.amazonaws.com/x.pem")).toBe(true);
    expect(isSnsUrl(undefined)).toBe(false);
  });

  it("refuses a message with a missing field, signature or version", async () => {
    const message = signed(NOTIFICATION);
    for (const field of ["Signature", "SignatureVersion", "SigningCertURL", "Message", "MessageId", "Timestamp", "TopicArn", "Type"] as const) {
      const { [field]: _dropped, ...rest } = message;
      expect(await verifySnsMessage(rest, serve), field).toBe(false);
    }
    expect(await verifySnsMessage({ ...message, SignatureVersion: "3" }, serve)).toBe(false);
    expect(await verifySnsMessage({ ...message, Signature: "not base64 at all" }, serve)).toBe(false);
  });

  it("fetches the certificate once and keeps it", async () => {
    for (let i = 0; i < 3; i += 1) expect(await verifySnsMessage(signed({ ...NOTIFICATION, MessageId: `id-${i}` }), serve)).toBe(true);
    expect(fetched).toEqual([CERT_URL]);
  });

  it("asks again after a certificate that could not be fetched", async () => {
    const failing = async () => {
      throw new Error("unreachable");
    };
    expect(await verifySnsMessage(signed(NOTIFICATION), failing)).toBe(false);
    expect(await verifySnsMessage(signed(NOTIFICATION), serve)).toBe(true);
    expect(fetched).toEqual([CERT_URL]);
  });
});
