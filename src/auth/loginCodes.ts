/**
 * Verification codes (research R2–R7, data-model.md): one four-character code per emailed request, stored in the
 * `verification` table beside the link it came with, keyed by the requesting browser's binding. The code itself is
 * never stored, logged or put in a URL; the row holds a keyed MAC of it.
 */
import { createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import type { Db } from "../db/client.js";

const PREFIX = "login-code:";

/** Wrong tries that use a code up (FR-011). */
export const MAX_CODE_TRIES = 5;

export type LoginCodeKind = "login" | "create";

export interface LoginCodeInput {
  /** `hashToken(signin_binding)`: the browser the code belongs to (FR-014). */
  bindingHash: string;
  code: string;
  email: string;
  kind: LoginCodeKind;
  /** Identifier of the link row from the same email; the code lives only while it does (R4). */
  linkId: string;
  stay: boolean;
  pid: string | null;
  tab: string | null;
  expiresAt: Date;
}

export interface LoginCode {
  bindingHash: string;
  email: string;
  kind: LoginCodeKind;
  mac: string;
  tries: number;
  linkId: string;
  stay: boolean;
  pid: string | null;
  tab: string | null;
}

/* TWEAK02: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. */
/** The characters a code is drawn from: a–z and 2–9 without 0, o, 1, l and i, which read alike (31). */
export const CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
export const CODE_LENGTH = 4;
const CODE_PATTERN = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`);

/** Four random characters of the alphabet (FR-009). */
export function generateLoginCode(): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) code += CODE_ALPHABET[randomInt(0, CODE_ALPHABET.length)];
  return code;
}

/** A code as typed: spaces and dashes are ignored, and upper case reads as lower. */
export function normalizeLoginCode(raw: unknown): string {
  return typeof raw === "string" ? raw.replace(/[\s-]/g, "").toLowerCase() : "";
}

/** HMAC-SHA256 with the auth secret over the binding and the code (R6). */
export function loginCodeMac(secret: string, bindingHash: string, code: string): string {
  return createHmac("sha256", secret).update(`${bindingHash}:${code}`).digest("hex");
}

function identifierOf(bindingHash: string): string {
  return PREFIX + bindingHash;
}

/* The value must start `{"loginCode":`, never `{"email":`, or supersedeLoginLinks would delete it (R3). */
function likeEmail(email: string): string {
  return `{"loginCode":${JSON.stringify(email).replace(/[\\%_]/g, "\\$&")}%`;
}

/** Removes every code row for an address, and the row of this browser when given (data-model.md, Supersession). */
export async function supersedeLoginCodes(db: Db, email: string, bindingHash?: string): Promise<void> {
  await db.deleteFrom("verification").where("identifier", "like", `${PREFIX}%`).where("value", "like", likeEmail(email)).execute();
  if (bindingHash) await db.deleteFrom("verification").where("identifier", "=", identifierOf(bindingHash)).execute();
}

/** Writes the code row for a browser, replacing any it had. */
export async function storeLoginCode(db: Db, secret: string, input: LoginCodeInput, now: Date = new Date()): Promise<void> {
  const value = JSON.stringify({
    loginCode: input.email,
    kind: input.kind,
    mac: loginCodeMac(secret, input.bindingHash, input.code),
    tries: 0,
    linkId: input.linkId,
    stay: input.stay,
    pid: input.pid,
    tab: input.tab
  });
  await db.transaction().execute(async (trx) => {
    await trx.deleteFrom("verification").where("identifier", "=", identifierOf(input.bindingHash)).execute();
    await trx
      .insertInto("verification")
      .values({ id: randomUUID(), identifier: identifierOf(input.bindingHash), value, expiresAt: input.expiresAt, createdAt: now, updatedAt: now })
      .execute();
  });
}

function parseRow(bindingHash: string, raw: string): LoginCode | null {
  try {
    const v = JSON.parse(raw) as Record<string, unknown>;
    if (typeof v.loginCode !== "string" || typeof v.mac !== "string" || typeof v.linkId !== "string") return null;
    if (v.kind !== "login" && v.kind !== "create") return null;
    return {
      bindingHash,
      email: v.loginCode,
      kind: v.kind,
      mac: v.mac,
      tries: typeof v.tries === "number" ? v.tries : 0,
      linkId: v.linkId,
      stay: v.stay === true,
      pid: typeof v.pid === "string" ? v.pid : null,
      tab: typeof v.tab === "string" ? v.tab : null
    };
  } catch {
    return null;
  }
}

/** The browser's valid code row (data-model.md, validity rules 1–3), or null; reads only. */
export async function findLoginCode(db: Db, bindingHash: string | null, now: Date = new Date()): Promise<LoginCode | null> {
  if (!bindingHash) return null;
  const row = await db
    .selectFrom("verification")
    .select("value")
    .where("identifier", "=", identifierOf(bindingHash))
    .where("expiresAt", ">", now)
    .executeTakeFirst();
  const code = row ? parseRow(bindingHash, row.value) : null;
  if (!code || code.tries >= MAX_CODE_TRIES) return null;
  const link = await db
    .selectFrom("verification")
    .select("id")
    .where("identifier", "=", code.linkId)
    .where("expiresAt", ">", now)
    .executeTakeFirst();
  return link ? code : null;
}

/** True only for the code this row was written with, for this browser. */
export function codeMatches(secret: string, row: LoginCode, code: string): boolean {
  if (!CODE_PATTERN.test(code)) return false;
  const expected = Buffer.from(row.mac, "hex");
  const actual = Buffer.from(loginCodeMac(secret, row.bindingHash, code), "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** Counts a wrong try under a row lock; the fifth deletes the row (FR-011). Returns the tries so far. */
export async function recordWrongTry(db: Db, bindingHash: string): Promise<number> {
  return db.transaction().execute(async (trx) => {
    const row = await trx
      .selectFrom("verification")
      .select("value")
      .where("identifier", "=", identifierOf(bindingHash))
      .forUpdate()
      .executeTakeFirst();
    const code = row ? parseRow(bindingHash, row.value) : null;
    if (!row || !code) return MAX_CODE_TRIES;
    const tries = code.tries + 1;
    if (tries >= MAX_CODE_TRIES) {
      await trx.deleteFrom("verification").where("identifier", "=", identifierOf(bindingHash)).execute();
      return tries;
    }
    const value = JSON.parse(row.value) as Record<string, unknown>;
    await trx
      .updateTable("verification")
      .set({ value: JSON.stringify({ ...value, tries }), updatedAt: new Date() })
      .where("identifier", "=", identifierOf(bindingHash))
      .execute();
    return tries;
  });
}

export async function deleteLoginCode(db: Db, bindingHash: string): Promise<void> {
  await db.deleteFrom("verification").where("identifier", "=", identifierOf(bindingHash)).execute();
}
