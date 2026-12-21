import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { hashToken, supersedeLoginLinks } from "../src/auth/auth.js";
import {
  LOGIN_CODE_COUNT,
  addressAtTryLimit,
  checkLoginCode,
  codeMatches,
  deleteLoginCode,
  findLoginCode,
  generateLoginCode,
  loginCodeAt,
  normalizeLoginCode,
  storeLoginCode,
  supersedeLoginCodes,
  type LoginCodeInput
} from "../src/auth/loginCodes.js";
import { FOUR_LETTER_WORDS, THREE_LETTER_ACRONYMS, THREE_LETTER_WORDS } from "../src/auth/loginCodeWords.js";
import { restoreTime, startTestContext, timeShiftMinutes, type TestContext } from "./helpers/setup.js";

let ctx: TestContext;
let n = 1;
const SECRET = "test-secret-0123456789-0123456789-0123";
const TRY_LIMIT = 4;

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
  it("generates only listed words, and listed three-letter entries with one digit from 2 to 9", () => {
    const four = new Set(FOUR_LETTER_WORDS);
    const three = new Set([...THREE_LETTER_WORDS, ...THREE_LETTER_ACRONYMS]);
    const wrong: string[] = [];
    for (let i = 0; i < 10_000; i++) {
      const code = generateLoginCode();
      const listed =
        four.has(code) || (/^[2-9]/.test(code) && three.has(code.slice(1))) || (/[2-9]$/.test(code) && three.has(code.slice(0, 3)));
      if (!listed || !/^[a-z2-9]{4}$/.test(code)) wrong.push(code);
    }
    expect(wrong).toEqual([]);
  });

  it("gives every one of the 22,791 codes one number, so an entry in both three-letter lists counts once", () => {
    expect(LOGIN_CODE_COUNT).toBe(22_791);
    const codes = Array.from({ length: LOGIN_CODE_COUNT }, (_, i) => loginCodeAt(i));
    expect(new Set(codes).size).toBe(LOGIN_CODE_COUNT);
    expect(codes[0]).toBe(FOUR_LETTER_WORDS[0]);
    expect(codes[FOUR_LETTER_WORDS.length - 1]).toBe(FOUR_LETTER_WORDS.at(-1));
    expect(codes).toEqual(expect.arrayContaining(["book", "2cat", "cat2", "9cat", "cat9"]));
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
    const row = (await findLoginCode(ctx.db, input.bindingHash, TRY_LIMIT))!;
    expect(row.email).toBe(input.email);
    expect(codeMatches(SECRET, row, "a2b3")).toBe(true);
    expect(codeMatches(SECRET, row, "a2b4")).toBe(false);
    expect(codeMatches(SECRET, row, "a2b")).toBe(false);
    expect(codeMatches(SECRET, row, "A2B3")).toBe(false);
    expect(codeMatches(SECRET, row, "o2b3")).toBe(false);
    const word = await seed({ code: "lion" });
    expect(codeMatches(SECRET, (await findLoginCode(ctx.db, word.bindingHash, TRY_LIMIT))!, "lion")).toBe(true);
    expect(codeMatches(SECRET, { ...row, bindingHash: hashToken("other") }, "a2b3")).toBe(false);
    expect(codeMatches("another-secret-0123456789-0123456789", row, "a2b3")).toBe(false);
  });

  it("returns null once expired", async () => {
    const input = await seed();
    timeShiftMinutes(16);
    expect(await findLoginCode(ctx.db, input.bindingHash, TRY_LIMIT)).toBeNull();
  });

  it("returns null when the link row is gone or expired", async () => {
    const gone = await seed();
    await ctx.db.deleteFrom("verification").where("identifier", "=", gone.linkId).execute();
    expect(await findLoginCode(ctx.db, gone.bindingHash, TRY_LIMIT)).toBeNull();
    const expired = await seed();
    await ctx.db.updateTable("verification").set({ expiresAt: new Date(Date.now() - 1000) }).where("identifier", "=", expired.linkId).execute();
    expect(await findLoginCode(ctx.db, expired.bindingHash, TRY_LIMIT)).toBeNull();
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

describe("checkLoginCode (data-model.md)", () => {
  const triesRows = () => ctx.db.selectFrom("verification").selectAll().where("identifier", "like", "code-tries:%").execute();
  const triesOf = async (bindingHash: string) => JSON.parse((await rawRow(bindingHash))!.value).tries as number;

  async function check(input: LoginCodeInput, code: string, limit = TRY_LIMIT) {
    const row = await findLoginCode(ctx.db, input.bindingHash, limit);
    return row ? (await checkLoginCode(ctx.db, SECRET, row, code, limit)).result : "not-found";
  }

  /** Wrong tries for an address through a code of their own, leaving its other codes untouched. */
  async function spend(email: string, tries: number) {
    const other = await seed({ email });
    for (let i = 0; i < tries; i++) expect(await check(other, "zzzz", 100)).toBe("wrong");
  }

  beforeEach(async () => {
    await ctx.db.deleteFrom("verification").where("identifier", "like", "code-tries:%").execute();
  });

  it("accepts the right code and leaves no trace of the check", async () => {
    const input = await seed();
    expect(await check(input, "a2b3")).toBe("right");
    expect(await triesOf(input.bindingHash)).toBe(0);
    expect(await triesRows()).toEqual([]);
  });

  it("counts a wrong try for the code and the address, and uses the code up on the last one, sparing its link", async () => {
    const input = await seed();
    for (let i = 1; i < TRY_LIMIT; i++) {
      expect(await check(input, "zzzz")).toBe("wrong");
      expect(await triesOf(input.bindingHash)).toBe(i);
    }
    expect(await check(input, "zzzz")).toBe("used-up");
    expect(await rawRow(input.bindingHash)).toBeUndefined();
    expect(await check(input, "a2b3")).toBe("not-found");
    expect(JSON.parse((await triesRows())[0]!.value).codeTries).toHaveLength(TRY_LIMIT);
    expect(await ctx.db.selectFrom("verification").select("id").where("identifier", "=", input.linkId).executeTakeFirst()).toBeDefined();
  });

  it("answers expired when the code went between finding it and checking it", async () => {
    const input = await seed();
    const row = (await findLoginCode(ctx.db, input.bindingHash, TRY_LIMIT))!;
    await deleteLoginCode(ctx.db, input.bindingHash);
    expect((await checkLoginCode(ctx.db, SECRET, row, "a2b3", TRY_LIMIT)).result).toBe("expired");
    expect(await triesRows()).toEqual([]);
  });

  it("refuses the tenth wrong try and every code after it, the right one included, and counts no more", async () => {
    const input = await seed();
    await spend(input.email, 9);
    expect(await addressAtTryLimit(ctx.db, SECRET, input.email)).toBe(false);
    expect(await check(input, "zzzz")).toBe("address-limited");
    expect(await addressAtTryLimit(ctx.db, SECRET, input.email)).toBe(true);
    const before = await triesRows();
    expect(await check(input, "a2b3")).toBe("address-limited");
    expect(await check(input, "zzzz")).toBe("address-limited");
    expect((await triesRows())[0]!.value).toBe(before[0]!.value);
    expect(await triesOf(input.bindingHash)).toBe(0);
  });

  it("keeps the code when the address's tenth try is also the code's last", async () => {
    const input = await seed();
    await spend(input.email, 6);
    for (let i = 1; i < TRY_LIMIT; i++) expect(await check(input, "zzzz")).toBe("wrong");
    expect(await check(input, "zzzz")).toBe("address-limited");
    expect(await triesOf(input.bindingHash)).toBe(TRY_LIMIT - 1);
    expect(await check(input, "a2b3")).toBe("address-limited");
  });

  it("forgets tries after 24 hours", async () => {
    const input = await seed();
    await spend(input.email, 9);
    timeShiftMinutes(24 * 60 + 1);
    const later = await seed({ email: input.email });
    expect(await check(later, "zzzz")).toBe("wrong");
    expect(JSON.parse((await triesRows())[0]!.value).codeTries).toHaveLength(1);
  });

  it("never loses or exceeds a count when tries arrive together", async () => {
    const one = await seed();
    const results = await Promise.all(Array.from({ length: 8 }, () => check(one, "zzzz")));
    expect(results.filter((r) => r === "wrong")).toHaveLength(TRY_LIMIT - 1);
    expect(results.filter((r) => r === "used-up")).toHaveLength(1);

    const email = "together@example.com";
    const codes = [await seed({ email }), await seed({ email }), await seed({ email }), await seed({ email })];
    const all = await Promise.all(codes.flatMap((code) => [1, 2, 3, 4].map(() => check(code, "zzzz"))));
    expect(all.filter((r) => r === "wrong" || r === "used-up")).toHaveLength(9);
    expect(all).toContain("address-limited");
    expect(await addressAtTryLimit(ctx.db, SECRET, email)).toBe(true);
  });

  it("shares one count between spellings of one mailbox", async () => {
    await spend("j.smith+news@gmail.com", 5);
    await spend("jsmith@gmail.com", 4);
    const input = await seed({ email: "jsm.ith@gmail.com" });
    expect(await check(input, "zzzz")).toBe("address-limited");
    expect(await triesRows()).toHaveLength(1);
  });

  it("stores no readable address, and is left alone by both supersessions", async () => {
    const input = await seed();
    await spend(input.email, 1);
    const [row] = await triesRows();
    expect(`${row!.id} ${row!.identifier} ${row!.value}`).not.toContain(input.email.split("@")[0]);
    expect(row!.id).toBe(row!.identifier);
    expect(row!.value.startsWith('{"codeTries":')).toBe(true);
    await supersedeLoginLinks(ctx.db, input.email);
    await supersedeLoginCodes(ctx.db, input.email, input.bindingHash);
    expect(await triesRows()).toHaveLength(1);
  });
});
