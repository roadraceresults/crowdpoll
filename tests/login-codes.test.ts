import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { hashToken, supersedeLoginLinks } from "../src/auth/auth.js";
import {
  CODE_ALPHABET,
  MAX_CODE_TRIES,
  codeMatches,
  deleteLoginCode,
  findLoginCode,
  generateLoginCode,
  normalizeLoginCode,
  recordWrongTry,
  storeLoginCode,
  supersedeLoginCodes,
  type LoginCodeInput
} from "../src/auth/loginCodes.js";
import { restoreTime, startTestContext, timeShiftMinutes, type TestContext } from "./helpers/setup.js";

let ctx: TestContext;
let n = 1;
const SECRET = "test-secret-0123456789-0123456789-0123";

beforeAll(async () => {
  ctx = await startTestContext();
});
afterAll(async () => {
  await ctx.stop();
});
afterEach(() => {
  restoreTime();
});

/** A link row like the magic-link plugin's, and a code row tied to it. */
async function seed(overrides: Partial<LoginCodeInput> = {}) {
  const i = n++;
  const email = `codes${i}@example.com`;
  const linkId = hashToken(`link-token-${i}`);
  const expiresAt = new Date(Date.now() + 15 * 60_000);
  await ctx.db
    .insertInto("verification")
    .values({ id: randomUUID(), identifier: linkId, value: JSON.stringify({ email }), expiresAt, createdAt: new Date(), updatedAt: new Date() })
    .execute();
  const input: LoginCodeInput = {
    bindingHash: hashToken(`binding-${i}`),
    code: "a2b3",
    email,
    kind: "login",
    linkId,
    stay: true,
    pid: null,
    tab: null,
    expiresAt,
    ...overrides
  };
  await storeLoginCode(ctx.db, SECRET, input);
  return input;
}

async function rawRow(bindingHash: string) {
  return ctx.db.selectFrom("verification").selectAll().where("identifier", "=", `login-code:${bindingHash}`).executeTakeFirst();
}

describe("login codes (data-model.md)", () => {
  // TWEAK02: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
  it("generates four characters of a-z and 2-9 without 0, o, 1, l and i (TWEAK02)", () => {
    expect(CODE_ALPHABET).toHaveLength(31);
    expect(CODE_ALPHABET).not.toMatch(/[01ilo]/);
    const seen = new Set<string>();
    for (let i = 0; i < 500; i++) {
      const code = generateLoginCode();
      expect(code).toMatch(/^[a-hjkmnp-z2-9]{4}$/);
      for (const c of code) seen.add(c);
    }
    expect(seen.size).toBeGreaterThan(25);
  });

  it("reads a typed code without spaces or dashes, in lower case (TWEAK02)", () => {
    expect(normalizeLoginCode(" A2-b3 ")).toBe("a2b3");
    expect(normalizeLoginCode(42)).toBe("");
  });

  it("stores a row keyed by the binding whose value starts loginCode and holds no readable code", async () => {
    const input = await seed({ code: "zq7k" });
    const row = (await rawRow(input.bindingHash))!;
    expect(row.value.startsWith(`{"loginCode":${JSON.stringify(input.email)}`)).toBe(true);
    expect(row.value).not.toContain("zq7k");
    const value = JSON.parse(row.value);
    expect(value).toMatchObject({ kind: "login", tries: 0, linkId: input.linkId, stay: true, pid: null, tab: null });
    expect(value.mac).toMatch(/^[0-9a-f]{64}$/);
  });

  it("finds a valid row and matches only the right code for the right binding", async () => {
    const input = await seed();
    const row = (await findLoginCode(ctx.db, input.bindingHash))!;
    expect(row.email).toBe(input.email);
    expect(codeMatches(SECRET, row, "a2b3")).toBe(true);
    expect(codeMatches(SECRET, row, "a2b4")).toBe(false);
    expect(codeMatches(SECRET, row, "a2b")).toBe(false);
    expect(codeMatches(SECRET, row, "A2B3")).toBe(false);
    expect(codeMatches(SECRET, row, "o2b3")).toBe(false);
    expect(codeMatches(SECRET, { ...row, bindingHash: hashToken("other") }, "a2b3")).toBe(false);
    expect(codeMatches("another-secret-0123456789-0123456789", row, "a2b3")).toBe(false);
  });

  it("returns null once expired", async () => {
    const input = await seed();
    timeShiftMinutes(16);
    expect(await findLoginCode(ctx.db, input.bindingHash)).toBeNull();
  });

  it("returns null when the link row is gone or expired", async () => {
    const gone = await seed();
    await ctx.db.deleteFrom("verification").where("identifier", "=", gone.linkId).execute();
    expect(await findLoginCode(ctx.db, gone.bindingHash)).toBeNull();
    const expired = await seed();
    await ctx.db.updateTable("verification").set({ expiresAt: new Date(Date.now() - 1000) }).where("identifier", "=", expired.linkId).execute();
    expect(await findLoginCode(ctx.db, expired.bindingHash)).toBeNull();
  });

  it("counts wrong tries and deletes the row on the fifth", async () => {
    const input = await seed();
    for (let i = 1; i < MAX_CODE_TRIES; i++) {
      expect(await recordWrongTry(ctx.db, input.bindingHash)).toBe(i);
      expect((await findLoginCode(ctx.db, input.bindingHash))!.tries).toBe(i);
    }
    expect(await recordWrongTry(ctx.db, input.bindingHash)).toBe(MAX_CODE_TRIES);
    expect(await rawRow(input.bindingHash)).toBeUndefined();
    expect(await findLoginCode(ctx.db, input.bindingHash)).toBeNull();
  });

  it("counts parallel wrong tries one at a time", async () => {
    const input = await seed();
    const results = await Promise.all([1, 2, 3].map(() => recordWrongTry(ctx.db, input.bindingHash)));
    expect(results.sort()).toEqual([1, 2, 3]);
  });

  it("supersedes an address's rows and the binding's row", async () => {
    const first = await seed();
    const second = await seed({ email: first.email });
    const other = await seed();
    await supersedeLoginCodes(ctx.db, first.email, other.bindingHash);
    expect(await rawRow(first.bindingHash)).toBeUndefined();
    expect(await rawRow(second.bindingHash)).toBeUndefined();
    expect(await rawRow(other.bindingHash)).toBeUndefined();
  });

  it("escapes LIKE characters in the address", async () => {
    const input = await seed({ email: "a_b%c@example.com" });
    const near = await seed({ email: "aXbYc@example.com" });
    await supersedeLoginCodes(ctx.db, "a_b%c@example.com");
    expect(await rawRow(input.bindingHash)).toBeUndefined();
    expect(await rawRow(near.bindingHash)).toBeDefined();
  });

  it("is left alone by supersedeLoginLinks", async () => {
    const input = await seed();
    await supersedeLoginLinks(ctx.db, input.email);
    expect(await rawRow(input.bindingHash)).toBeDefined();
  });

  it("deletes one browser's row", async () => {
    const input = await seed();
    await deleteLoginCode(ctx.db, input.bindingHash);
    expect(await rawRow(input.bindingHash)).toBeUndefined();
  });
});
