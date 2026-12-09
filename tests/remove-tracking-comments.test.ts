import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TRACKING_PATTERNS,
  checkCode,
  codeTokens,
  findComments,
  isTracking,
  languageOf,
  main,
  removeTrackingComments,
  writeChanges,
  type FileOutcome,
  type Language,
} from "../devScripts/remove-tracking-comments.js";

const tweak = (n: number): string => `TWEAK${n}`;
const task = (n: number): string => `T0${n}`;
const requirement = (n: string): string => `FR-${n}`;

function texts(text: string, language: Language): string[] {
  return findComments(text, language).map((span) => text.slice(span.start, span.end));
}

describe("module", () => {
  it("imports without side effects and exports the catalogue", () => {
    expect(TRACKING_PATTERNS.length).toBeGreaterThan(0);
    expect(Object.isFrozen(TRACKING_PATTERNS)).toBe(true);
    expect(TRACKING_PATTERNS.every(({ pattern }) => !pattern.global)).toBe(true);
  });
});

describe("isTracking", () => {
  const matching = [
    "TWEAK145",
    "TWEAK 30",
    "FR-007a",
    "SC-005",
    "FR-024..FR-028",
    "T039",
    "US10",
    "research R5",
    "contract C4",
    "C1–C14",
    "R1-R16",
    "(R4)",
    "(R10, R15)",
    "(C2)",
    "(research R13, TWEAK02)",
    "UA14",
    "IN2",
    "(C99)",
    "specs\\20261129-003702-VOTING-FACE-INSTRUCTIONS",
    "specs/011-SIMPLIFY-POLL-STATES/data-model.md",
    "requirements/x",
  ];
  const notMatching = ["HTTP 404", "T10", "T1000", "R2", "C16 70 28 61", "tweak184", "TWEAKS", "ES2023", "US$", "FRANCE-123"];

  it.each(matching)("matches %s", (text) => {
    expect(isTracking(`// see ${text} here`)).toBe(true);
  });

  it.each(notMatching)("does not match %s", (text) => {
    expect(isTracking(`// see ${text} here`)).toBe(false);
  });
});

describe("languageOf", () => {
  it.each([
    ["a.ts", "ts"],
    ["a.d.ts", "ts"],
    ["a.js", "js"],
    ["a.mjs", "js"],
    ["a.css", "css"],
    ["a.html", "html"],
    ["a.ps1", "ps1"],
    ["a.tf", "tf"],
  ])("%s → %s", (file, language) => {
    expect(languageOf(file)).toBe(language);
  });

  it.each(["a.md", "a.json", "Makefile"])("%s → undefined", (file) => {
    expect(languageOf(file)).toBeUndefined();
  });
});

describe("findComments: TypeScript and JavaScript", () => {
  it("finds line, block and JSDoc comments with exact spans", () => {
    const text = "/** doc */\nconst a = 1; // trailing\n/* block */\n";
    const spans = findComments(text, "ts");
    expect(spans).toEqual([
      { start: 0, end: 10, kind: "block", ownLine: true },
      { start: 24, end: 35, kind: "line", ownLine: false },
      { start: 36, end: 47, kind: "block", ownLine: true },
    ]);
  });

  it("finds a comment inside an empty object and at end of file", () => {
    expect(texts("const o = { /* x */ };\n// end", "ts")).toEqual(["/* x */", "// end"]);
  });

  it("ignores strings, templates, regular expressions and a shebang", () => {
    const text = [
      "#!/usr/bin/env node",
      'const u = "https://a";',
      "const s = '/* no */';",
      "const t = `// ${a} /* b */`;",
      "const r = /\\/\\*x/g;",
      "const d = a / b // c",
    ].join("\n");
    expect(texts(text, "js")).toEqual(["// c"]);
  });
});

describe("codeTokens and checkCode", () => {
  const withComments = "// head\nconst a = 1; /* x */\nfunction f() { return a; } // tail\n";
  const without = "const a = 1;\nfunction f() { return a; }\n";

  it("gives the same tokens with and without comments", () => {
    expect(codeTokens(withComments, "ts")).toEqual(codeTokens(without, "ts"));
  });

  it("gives different tokens when code changes", () => {
    expect(codeTokens("const a = 1;", "ts")).not.toEqual(codeTokens("const b = 1;", "ts"));
    expect(codeTokens('const a = "x";', "ts")).not.toEqual(codeTokens('const a = "y";', "ts"));
    expect(codeTokens("a + b;", "js")).not.toEqual(codeTokens("a - b;", "js"));
  });

  it("reports the first differing line, or nothing when only comments differ", () => {
    expect(checkCode("const a = 1;\nconst b = 2;\n", "const a = 1;\nconst c = 2;\n", "ts")).toBe(
      "code would change at line 2",
    );
    expect(checkCode(withComments, without, "ts")).toBeUndefined();
  });
});

describe("findComments: CSS", () => {
  it("finds comments and ignores strings, urls and colours", () => {
    const text = [
      "/* own */",
      "a { color: #fff; } /* after */",
      'b { content: "/* no */"; }',
      "c { content: '\\'/*'; }",
      "d { background: url(//cdn.example/x.png); }",
    ].join("\n");
    expect(texts(text, "css")).toEqual(["/* own */", "/* after */"]);
  });
});

describe("findComments: HTML", () => {
  it("finds markup comments and inline script and style comments with page offsets", () => {
    const text = [
      "<!-- own -->",
      '<p title="<!-- no -->">x</p> <!-- after -->',
      "<script>",
      "  // in script",
      "  const a = 1; /* block */",
      "</script>",
      '<script type="module">// module</script>',
      "<style>/* style */ p { color: red; }</style>",
      '<script type="application/ld+json">{"a": "// no"}</script>',
    ].join("\n");
    expect(texts(text, "html")).toEqual([
      "<!-- own -->",
      "<!-- after -->",
      "// in script",
      "/* block */",
      "// module",
      "/* style */",
    ]);
  });
});

describe("findComments: PowerShell", () => {
  it("finds line and block comments and ignores strings and here-strings", () => {
    const text = [
      "# own",
      "$a = 1 # after",
      "<# block #>",
      "$b = '#no'",
      '$c = "#no"',
      '$d = "a`"#b"',
      "$e = @'",
      "# inside",
      "'@",
      "$a#b",
    ].join("\n");
    expect(texts(text, "ps1")).toEqual(["# own", "# after", "<# block #>"]);
  });
});

describe("findComments: Terraform", () => {
  it("finds the three comment forms and ignores strings and heredocs", () => {
    const text = [
      "# hash",
      "x = 0",
      "// slashes",
      "/* block */",
      'a = "#no"',
      'b = "${var.a} // no"',
      "c = <<EOT",
      "# no",
      "EOT",
      "d = <<-EOT",
      "  // no",
      "  EOT",
    ].join("\n");
    expect(texts(text, "tf")).toEqual(["# hash", "// slashes", "/* block */"]);
  });
});

describe("comment runs", () => {
  it("merges adjacent own-line comments at one indentation", () => {
    expect(texts("  // a\n  // b\n  // c\nx();\n", "ts")).toEqual(["// a\n  // b\n  // c"]);
  });

  it("splits on a blank line, a code line or a different indentation", () => {
    expect(texts("// a\n\n// b\n", "ts")).toHaveLength(2);
    expect(texts("// a\nx();\n// b\n", "ts")).toHaveLength(2);
    expect(texts("// a\n  // b\n", "ts")).toHaveLength(2);
  });

  it("never joins a trailing comment", () => {
    expect(texts("x(); // a\n// b\n", "ts")).toHaveLength(2);
  });

  it("merges # comments in PowerShell and Terraform", () => {
    expect(texts("# a\n# b\n", "ps1")).toHaveLength(1);
    expect(texts("# a\n# b\n", "tf")).toHaveLength(1);
  });
});

describe("removeTrackingComments", () => {
  it("removes an own-line comment and keeps its neighbours", () => {
    const before = `a();\n// ${tweak(145)}: fixed\nb();\n`;
    expect(removeTrackingComments(before, "ts")).toEqual({ text: "a();\nb();\n", removed: 1 });
  });

  it("removes a whole JSDoc block and keeps the declaration and the blank line", () => {
    const before = `a();\n\n/**\n * Explains it (${requirement("016")}).\n */\nexport function f() {}\n`;
    expect(removeTrackingComments(before, "ts").text).toBe("a();\n\nexport function f() {}\n");
  });

  it("removes a trailing comment and the spaces before it", () => {
    expect(removeTrackingComments(`x(); // ${task(39)}\n`, "ts").text).toBe("x();\n");
  });

  it("removes a comment between code", () => {
    expect(removeTrackingComments(`a /* ${task(39)} */ b`, "js").text).toBe("a b");
  });

  it("removes a whole comment run when one line qualifies", () => {
    const before = `// one\n// ${tweak(145)}\n// three\nx();\n`;
    expect(removeTrackingComments(before, "ts")).toEqual({ text: "x();\n", removed: 1 });
  });

  it("leaves comments that cite nothing, and test titles", () => {
    const plain = "// explains why\nx();\n";
    expect(removeTrackingComments(plain, "ts")).toEqual({ text: plain, removed: 0 });
    const title = `it("x (${tweak(146)})", () => {});\n`;
    expect(removeTrackingComments(title, "ts")).toEqual({ text: title, removed: 0 });
  });

  it("keeps CRLF line endings", () => {
    expect(removeTrackingComments(`a();\r\n// ${tweak(1)}\r\nb(); // ${task(39)}\r\n`, "ts").text).toBe(
      "a();\r\nb();\r\n",
    );
  });

  it("is idempotent", () => {
    const once = removeTrackingComments(`// ${tweak(2)}\na(); /* ${task(40)} */\n`, "ts");
    expect(removeTrackingComments(once.text, "ts")).toEqual({ text: once.text, removed: 0 });
  });

  it.each<[Language, string, string]>([
    ["css", `a { color: red; } /* ${tweak(3)} */\n/* keep */\n`, "a { color: red; }\n/* keep */\n"],
    ["html", `<p>x</p>\n<!-- ${tweak(4)} -->\n<p>y</p>\n`, "<p>x</p>\n<p>y</p>\n"],
    ["ps1", `# ${task(41)}\n$a = 1 # ${tweak(5)}\n`, "$a = 1\n"],
    ["tf", `# ${requirement("001")}\na = 1 // ${tweak(6)}\n`, "a = 1\n"],
  ])("removes %s comments", (language, before, after) => {
    expect(removeTrackingComments(before, language).text).toBe(after);
  });
});

describe("main", () => {
  let repository: string;
  let output: string[];
  let errors: string[];

  const git = (...args: string[]): string =>
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", ...args], {
      cwd: repository,
      encoding: "utf8",
    });

  const put = (file: string, content: string | Buffer): void => {
    mkdirSync(path.dirname(path.join(repository, file)), { recursive: true });
    writeFileSync(path.join(repository, file), content);
  };

  const read = (file: string): string => readFileSync(path.join(repository, file), "utf8");

  beforeEach(() => {
    repository = realpathSync.native(mkdtempSync(path.join(tmpdir(), "rtc-")));
    output = [];
    errors = [];
    vi.spyOn(console, "log").mockImplementation((line: string) => void output.push(line));
    vi.spyOn(console, "error").mockImplementation((line: string) => void errors.push(line));
    git("init", "-q");
    put("src/a.ts", `// ${tweak(1)}\nexport const a = 1; // ${task(39)}\n`);
    put("src/b.ts", "// plain\nexport const b = 2;\n");
    put("tests/c.ts", `// ${requirement("002")}\nexport const c = 3;\n`);
    put("devScripts/d.ps1", `\uFEFF# ${tweak(7)}\n$d = 4\n`);
    put("infra/e.tf", `# ${task(42)}\ne = 5\n`);
    put("src/public/vendor/lib.js", `// ${tweak(8)}\n`);
    put("tests/x/fixtures/page.html", `<!-- ${tweak(9)} -->\n`);
    put("docs/a.md", `<!-- ${tweak(10)} -->\n`);
    git("add", "-A");
    git("commit", "-q", "-m", "fixtures");
    put("src/new.ts", `// ${tweak(11)}\n`);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    rmSync(repository, { recursive: true, force: true });
  });

  it("removes comments from tracked processed files only, and a second run changes nothing", () => {
    expect(main([], { cwd: repository })).toBe(0);
    expect(output).toEqual([
      "devScripts/d.ps1: 1",
      "infra/e.tf: 1",
      "src/a.ts: 2",
      "tests/c.ts: 1",
      "Removed 5 comments from 4 of 5 files.",
    ]);
    expect(read("src/a.ts")).toBe("export const a = 1;\n");
    expect(read("devScripts/d.ps1")).toBe("\uFEFF$d = 4\n");
    expect(read("src/public/vendor/lib.js")).toBe(`// ${tweak(8)}\n`);
    expect(read("tests/x/fixtures/page.html")).toBe(`<!-- ${tweak(9)} -->\n`);
    expect(read("docs/a.md")).toBe(`<!-- ${tweak(10)} -->\n`);
    expect(read("src/new.ts")).toBe(`// ${tweak(11)}\n`);

    output = [];
    expect(main([], { cwd: repository })).toBe(0);
    expect(output).toEqual(["No tracking comments in 5 files."]);
  });

  it("processes uncommitted edits to tracked files", () => {
    put("src/b.ts", `// ${tweak(12)}\nexport const b = 2;\n`);
    expect(main([], { cwd: repository })).toBe(0);
    expect(read("src/b.ts")).toBe("export const b = 2;\n");
  });

  it("writes nothing when a file is not valid UTF-8", () => {
    put("src/bad.ts", Buffer.from([0x2f, 0x2f, 0x20, 0xff, 0xfe, 0x0a]));
    git("add", "src/bad.ts");
    const before = read("src/a.ts");
    expect(main([], { cwd: repository })).toBe(1);
    expect(errors).toEqual(["Error: src/bad.ts: not valid UTF-8", "Nothing written: 1 files failed."]);
    expect(read("src/a.ts")).toBe(before);
  });

  it("fails outside a git work tree", () => {
    const outside = realpathSync.native(mkdtempSync(path.join(tmpdir(), "rtc-out-")));
    try {
      expect(main([], { cwd: outside })).toBe(1);
      expect(errors.at(-1)).toMatch(/^Usage:/);
    } finally {
      rmSync(outside, { recursive: true, force: true });
    }
  });

  it("rejects an unknown option", () => {
    expect(main(["--x"], { cwd: repository })).toBe(1);
    expect(errors[0]).toBe("Unknown option: --x");
    expect(errors[1]).toMatch(/^Usage:/);
  });

  it("reports written and unwritten files when a write fails", () => {
    mkdirSync(path.join(repository, "src/folder.ts"));
    const outcomes: FileOutcome[] = [
      { path: "src/a.ts", removed: 1, newText: "export const a = 1;\n", bom: false },
      { path: "src/folder.ts", removed: 1, newText: "x\n", bom: false },
      { path: "src/b.ts", removed: 1, newText: "export const b = 2;\n", bom: false },
    ];
    const result = writeChanges(outcomes, repository);
    expect(result.written).toEqual(["src/a.ts", "src/b.ts"]);
    expect(result.notWritten).toEqual(["src/folder.ts"]);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toMatch(/^Error: src\/folder\.ts: cannot write/);
    expect(read("src/b.ts")).toBe("export const b = 2;\n");
  });

  it("previews with --dry-run and writes nothing", () => {
    const files = ["src/a.ts", "tests/c.ts", "devScripts/d.ps1", "infra/e.tf"];
    const before = files.map((file) => ({
      bytes: read(file),
      mtime: statSync(path.join(repository, file)).mtimeMs,
    }));
    expect(main(["--dry-run"], { cwd: repository })).toBe(0);
    const preview = [...output];
    expect(preview.at(-1)).toBe("Would remove 5 comments from 4 of 5 files (dry run, nothing written).");
    files.forEach((file, index) => {
      expect(read(file)).toBe(before[index]?.bytes);
      expect(statSync(path.join(repository, file)).mtimeMs).toBe(before[index]?.mtime);
    });

    output = [];
    expect(main([], { cwd: repository })).toBe(0);
    expect(output.slice(0, -1)).toEqual(preview.slice(0, -1));
  });

  it("narrows the run to named paths", () => {
    expect(main(["src/a.ts"], { cwd: repository })).toBe(0);
    expect(output).toEqual(["src/a.ts: 2", "Removed 2 comments from 1 of 1 files."]);
    expect(read("tests/c.ts")).toContain(requirement("002"));
  });

  it("accepts a folder and an absolute path", () => {
    expect(main([path.join(repository, "src")], { cwd: repository })).toBe(0);
    expect(output).toEqual(["src/a.ts: 2", "Removed 2 comments from 1 of 2 files."]);
  });

  it("skips named paths that are not processed files", () => {
    expect(main(["docs/a.md", "src/public/vendor"], { cwd: repository })).toBe(0);
    expect(output).toEqual([
      "Skipped: docs/a.md (not a processed file)",
      "Skipped: src/public/vendor (not a processed file)",
      "No tracking comments in 0 files.",
    ]);
  });
});
