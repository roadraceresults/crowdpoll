import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FOUR_LETTER_WORDS, THREE_LETTER_ACRONYMS, THREE_LETTER_WORDS } from "../src/auth/loginCodeWords.js";

const SUPPLIED = path.resolve("requirements/20261220-231211-memorable-login-codes");
const LISTS = [
  {
    name: "four-letter words",
    entries: FOUR_LETTER_WORDS,
    file: "four_letter_common_english_words.txt",
    length: 4,
    size: 1943,
    blocked:
      "anus arse butt cock crap damn dead dick died dies dike fuck gimp hell hoes jerk kill lewd lube nude orgy pimp piss poof puke rape scum sexy shag shit slag suck tits"
  },
  {
    name: "three-letter words",
    entries: THREE_LETTER_WORDS,
    file: "three_letter_common_english_words.txt",
    length: 3,
    size: 563,
    blocked: "ass bum die fat gay god hoe poo pox sex sob tit"
  },
  {
    name: "three-letter acronyms",
    entries: THREE_LETTER_ACRONYMS,
    file: "three_letter_well_known_acronyms.txt",
    length: 3,
    size: 801,
    blocked: "ddt fat gyn hiv iud kgb kkk lsd nra std sti thc wtf"
  }
];
const ALL_BLOCKED = new Set(LISTS.flatMap((list) => list.blocked.split(" ")));

describe.each(LISTS)("the $name", ({ entries, file, length, size, blocked }) => {
  it("are lower-case letters of one length, without duplicates", () => {
    expect(entries).toHaveLength(size);
    expect(entries.filter((entry) => !new RegExp(`^[a-z]{${length}}$`).test(entry))).toEqual([]);
    expect(new Set(entries).size).toBe(size);
  });

  it("are the supplied list without its blocked entries", () => {
    const supplied = readFileSync(path.join(SUPPLIED, file), "utf8").toLowerCase().match(/[a-z]+/g)!;
    const left = new Set(blocked.split(" "));
    expect([...entries].sort()).toEqual(supplied.filter((entry) => !left.has(entry)).sort());
  });

  it("hold no entry blocked in any list", () => {
    expect(entries.filter((entry) => ALL_BLOCKED.has(entry))).toEqual([]);
  });

  it("are in no file sent to the browser", () => {
    const run = new RegExp(entries.slice(0, 5).join("[^a-z]+"), "i");
    const files = readdirSync("src/public", { recursive: true, withFileTypes: true }).filter(
      (f) => f.isFile() && /\.(js|html|css|json)$/.test(f.name)
    );
    expect(files.length).toBeGreaterThan(20);
    for (const f of files) {
      const source = readFileSync(path.join(f.parentPath, f.name), "utf8");
      expect(source.includes("loginCodeWords"), f.name).toBe(false);
      expect(run.test(source), f.name).toBe(false);
    }
  });
});
