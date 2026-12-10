import type { Db } from "../db/client.js";

export const USERNAME_MAX = 200;

export async function isUserNameTaken(db: Db, userName: string): Promise<boolean> {
  const existing = await db
    .selectFrom("user")
    .select("id")
    .where((eb) => eb(eb.fn("lower", ["userName"]), "=", userName.toLowerCase()))
    .executeTakeFirst();
  return existing !== undefined;
}

/** Derive a free userName from an email address (or any base name). */
export async function defaultUserName(db: Db, baseSource: string): Promise<string> {
  const localPart = baseSource.includes("@") ? baseSource.split("@")[0]! : baseSource;
  const base = (localPart || "user").slice(0, USERNAME_MAX);
  if (!(await isUserNameTaken(db, base))) return base;
  for (let suffix = 2; ; suffix++) {
    const suffixStr = String(suffix);
    const candidate = base.slice(0, USERNAME_MAX - suffixStr.length) + suffixStr;
    if (!(await isUserNameTaken(db, candidate))) return candidate;
  }
}
