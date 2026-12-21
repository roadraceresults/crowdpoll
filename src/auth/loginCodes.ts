import { createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import type { Db } from "../db/client.js";
import { emailKeyOf } from "./emailKey.js";
import { FOUR_LETTER_WORDS, THREE_LETTER_ACRONYMS, THREE_LETTER_WORDS } from "./loginCodeWords.js";

const PREFIX = "login-code:";

const TRIES_PREFIX = "code-tries:";
const ADDRESS_TRY_LIMIT = 10;
const ADDRESS_TRY_WINDOW_MS = 24 * 60 * 60 * 1000;

export type LoginCodeKind = "login" | "create";

export interface LoginCodeInput {
  bindingHash: string;
  code: string;
  email: string;
  kind: LoginCodeKind;
  linkId: string;
  stay: boolean;
  pid: string | null;
  tab: string | null;
  /** The sign-in was started from Create Poll. */
  create?: boolean;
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
  create: boolean;
}

const THREE_LETTERS = [...new Set([...THREE_LETTER_WORDS, ...THREE_LETTER_ACRONYMS])];
const DIGITS = "23456789";
const CODE_PATTERN = /^[a-z2-9]{4}$/;

/** Every four-letter word, and every three-letter entry with each digit before and after it. */
export const LOGIN_CODE_COUNT = FOUR_LETTER_WORDS.length + THREE_LETTERS.length * DIGITS.length * 2;

/** The code with this number, from 0 up to LOGIN_CODE_COUNT; each number gives a different code. */
export function loginCodeAt(index: number): string {
  const word = FOUR_LETTER_WORDS[index];
  if (word !== undefined) return word;
  const rest = index - FOUR_LETTER_WORDS.length;
  const letters = THREE_LETTERS[Math.floor(rest / (DIGITS.length * 2))]!;
  const digit = DIGITS[Math.floor(rest / 2) % DIGITS.length]!;
  return rest % 2 === 0 ? digit + letters : letters + digit;
}

export function generateLoginCode(): string {
  return loginCodeAt(randomInt(0, LOGIN_CODE_COUNT));
}

/** A code as typed: spaces and dashes are ignored, and upper case reads as lower. */
export function normalizeLoginCode(raw: unknown): string {
  return typeof raw === "string" ? raw.replace(/[\s-]/g, "").toLowerCase() : "";
}

export function loginCodeMac(secret: string, bindingHash: string, code: string): string {
  return createHmac("sha256", secret).update(`${bindingHash}:${code}`).digest("hex");
}

function identifierOf(bindingHash: string): string {
  return PREFIX + bindingHash;
}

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
    tab: input.tab,
    create: input.create === true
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
      tab: typeof v.tab === "string" ? v.tab : null,
      create: v.create === true
    };
  } catch {
    return null;
  }
}

/** The browser's valid code row (data-model.md, validity rules 1–3), or null; reads only. */
export async function findLoginCode(db: Db, bindingHash: string | null, tryLimit: number, now: Date = new Date()): Promise<LoginCode | null> {
  if (!bindingHash) return null;
  const row = await db
    .selectFrom("verification")
    .select("value")
    .where("identifier", "=", identifierOf(bindingHash))
    .where("expiresAt", ">", now)
    .executeTakeFirst();
  const code = row ? parseRow(bindingHash, row.value) : null;
  if (!code || code.tries >= tryLimit) return null;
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

function triesIdentifier(secret: string, email: string): string {
  return TRIES_PREFIX + createHmac("sha256", secret).update(TRIES_PREFIX + emailKeyOf(email)).digest("hex");
}

/** The times of an address's wrong tries inside the window, oldest first. */
function recentTries(raw: string | undefined, now: Date): string[] {
  if (raw === undefined) return [];
  const since = now.getTime() - ADDRESS_TRY_WINDOW_MS;
  const { codeTries } = JSON.parse(raw) as { codeTries: string[] };
  return codeTries.filter((time) => Date.parse(time) > since);
}

/** True while an address may not log in with a code: too many wrong ones in 24 hours, over all its codes. */
export async function addressAtTryLimit(db: Db, secret: string, email: string, now: Date = new Date()): Promise<boolean> {
  const row = await db.selectFrom("verification").select("value").where("id", "=", triesIdentifier(secret, email)).executeTakeFirst();
  return recentTries(row?.value, now).length >= ADDRESS_TRY_LIMIT;
}

export interface LoginCodeCheck {
  result: "right" | "wrong" | "used-up" | "expired" | "address-limited";
  /** Wrong tries on this code so far. */
  tries: number;
}

/** Checks a typed code and counts a wrong one, for the code and for its address, in one transaction. */
export async function checkLoginCode(
  db: Db,
  secret: string,
  row: LoginCode,
  typed: string,
  tryLimit: number,
  now: Date = new Date()
): Promise<LoginCodeCheck> {
  const right = codeMatches(secret, row, typed);
  const triesId = triesIdentifier(secret, row.email);
  return db.transaction().execute(async (trx) => {
    // The address row is always locked before the code row, so parallel checks cannot deadlock. The upsert locks it
    // whether or not it was there; a right code never creates it.
    const address = right
      ? await trx.selectFrom("verification").select("value").where("id", "=", triesId).forUpdate().executeTakeFirst()
      : await trx
          .insertInto("verification")
          .values({ id: triesId, identifier: triesId, value: '{"codeTries":[]}', expiresAt: now, createdAt: now, updatedAt: now })
          .onConflict((oc) => oc.column("id").doUpdateSet({ updatedAt: now }))
          .returning("value")
          .executeTakeFirstOrThrow();
    const addressTries = recentTries(address?.value, now);
    if (addressTries.length >= ADDRESS_TRY_LIMIT) return { result: "address-limited", tries: row.tries };

    const stored = await trx
      .selectFrom("verification")
      .select("value")
      .where("identifier", "=", identifierOf(row.bindingHash))
      .forUpdate()
      .executeTakeFirst();
    const code = stored ? parseRow(row.bindingHash, stored.value) : null;
    if (!stored || !code || code.mac !== row.mac || code.tries >= tryLimit) return { result: "expired", tries: tryLimit };
    if (right) return { result: "right", tries: code.tries };

    addressTries.push(now.toISOString());
    await trx
      .updateTable("verification")
      .set({ value: JSON.stringify({ codeTries: addressTries }), expiresAt: new Date(now.getTime() + ADDRESS_TRY_WINDOW_MS) })
      .where("id", "=", triesId)
      .execute();
    if (addressTries.length >= ADDRESS_TRY_LIMIT) return { result: "address-limited", tries: code.tries };

    const tries = code.tries + 1;
    if (tries >= tryLimit) {
      await trx.deleteFrom("verification").where("identifier", "=", identifierOf(row.bindingHash)).execute();
      return { result: "used-up", tries };
    }
    await trx
      .updateTable("verification")
      .set({ value: JSON.stringify({ ...(JSON.parse(stored.value) as Record<string, unknown>), tries }), updatedAt: now })
      .where("identifier", "=", identifierOf(row.bindingHash))
      .execute();
    return { result: "wrong", tries };
  });
}

export async function deleteLoginCode(db: Db, bindingHash: string): Promise<void> {
  await db.deleteFrom("verification").where("identifier", "=", identifierOf(bindingHash)).execute();
}
