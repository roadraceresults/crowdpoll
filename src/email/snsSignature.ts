import { createVerify } from "node:crypto";

/** An Amazon SNS HTTP(S) message, as posted to a subscribed endpoint. */
export interface SnsMessage {
  Type?: unknown;
  MessageId?: unknown;
  TopicArn?: unknown;
  Subject?: unknown;
  Message?: unknown;
  Timestamp?: unknown;
  Token?: unknown;
  SubscribeURL?: unknown;
  SignatureVersion?: unknown;
  Signature?: unknown;
  SigningCertURL?: unknown;
}

export type CertificateFetcher = (url: string) => Promise<string>;
export type SnsVerifier = (message: SnsMessage) => Promise<boolean>;

const SNS_HOST = /^sns\.[a-z0-9-]+\.amazonaws\.com$/;

/** Whether the URL is one Amazon SNS itself serves: https, on `sns.<region>.amazonaws.com`, default port, no credentials. */
export function isSnsUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return url.protocol === "https:" && SNS_HOST.test(url.hostname) && url.port === "" && url.username === "" && url.password === "";
}

// The fields each message type is signed over, in the order Amazon SNS documents; Subject only when present.
const SIGNED_FIELDS: Record<string, (keyof SnsMessage)[]> = {
  Notification: ["Message", "MessageId", "Subject", "Timestamp", "TopicArn", "Type"],
  SubscriptionConfirmation: ["Message", "MessageId", "SubscribeURL", "Timestamp", "Token", "TopicArn", "Type"],
  UnsubscribeConfirmation: ["Message", "MessageId", "SubscribeURL", "Timestamp", "Token", "TopicArn", "Type"]
};

const ALGORITHMS: Record<string, string> = { "1": "RSA-SHA1", "2": "RSA-SHA256" };

/** The string the message was signed over, or null when a field it needs is missing. */
export function stringToSign(message: SnsMessage): string | null {
  const fields = typeof message.Type === "string" ? SIGNED_FIELDS[message.Type] : undefined;
  if (!fields) return null;
  let out = "";
  for (const field of fields) {
    const value = message[field];
    if (value === undefined && field === "Subject") continue;
    if (typeof value !== "string") return null;
    out += `${field}\n${value}\n`;
  }
  return out;
}

const certificates = new Map<string, Promise<string>>();

/** Forgets every cached signing certificate. */
export function forgetCertificates(): void {
  certificates.clear();
}

export const fetchCertificate: CertificateFetcher = async (url) => {
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(5_000) });
  if (!response.ok) throw new Error(`certificate answered ${response.status}`);
  return response.text();
};

/**
 * Whether the message was signed by Amazon SNS. The signing certificate is taken only from an SNS URL and kept in
 * memory; a certificate that could not be fetched is asked for again next time.
 */
export async function verifySnsMessage(message: SnsMessage, fetchCert: CertificateFetcher = fetchCertificate): Promise<boolean> {
  const algorithm = typeof message.SignatureVersion === "string" ? ALGORITHMS[message.SignatureVersion] : undefined;
  const signed = stringToSign(message);
  if (!algorithm || signed === null || typeof message.Signature !== "string" || !isSnsUrl(message.SigningCertURL)) return false;
  const url = message.SigningCertURL;
  if (!new URL(url).pathname.endsWith(".pem")) return false;
  let certificate = certificates.get(url);
  if (!certificate) {
    certificate = fetchCert(url);
    certificates.set(url, certificate);
  }
  try {
    return createVerify(algorithm).update(signed, "utf8").verify(await certificate, message.Signature, "base64");
  } catch {
    certificates.delete(url);
    return false;
  }
}
