import { execFileSync } from "node:child_process";
import { readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";

export type Language = "ts" | "js" | "css" | "html" | "ps1" | "tf";

export interface CommentSpan {
  start: number;
  end: number;
  kind: "line" | "block";
  ownLine: boolean;
}

export interface FileOutcome {
  path: string;
  removed: number;
  newText: string;
  bom: boolean;
  error?: string;
}

export interface WriteResult {
  written: string[];
  notWritten: string[];
  errors: string[];
}

interface RawComment {
  start: number;
  end: number;
  kind: "line" | "block";
}

export const TRACKING_PATTERNS: readonly { name: string; pattern: RegExp }[] = Object.freeze([
  { name: "tweak", pattern: /\bTWEAK ?\d+\b/ },
  { name: "requirement", pattern: /\b(?:N?FR|SC)-\d{3}[a-z]?\b/ },
  { name: "task", pattern: /\bT\d{3}\b/ },
  { name: "story", pattern: /\bUS\d+\b/ },
  { name: "research", pattern: /\bresearch R\d+\b/i },
  { name: "contract", pattern: /\bcontract C\d+\b/i },
  { name: "id range", pattern: /\b[RC]\d+[–-][RC]\d+\b/ },
  { name: "parenthesised id", pattern: /\([^()]*\b[RC]\d+\b[^()]*\)/ },
  { name: "finding", pattern: /\b(?:IN|AM|UA|NC|RS)\d+\b/ },
  { name: "spec path", pattern: /\b(?:specs|requirements)[/\\]/ },
]);

const PROCESSED_ROOTS = ["src", "tests", "devScripts", "devScripts.example", "infra"];
const SELF = "devScripts/remove-tracking-comments.ts";
const OWN_TEST = "tests/remove-tracking-comments.test.ts";
const USAGE = "Usage: npm run remove-tracking-comments [-- [--dry-run] [<path> ...]]";
const JS_SCRIPT_TYPES = new Set(["module", "text/javascript", "application/javascript"]);

export function isTracking(commentText: string): boolean {
  return TRACKING_PATTERNS.some(({ pattern }) => pattern.test(commentText));
}

export function languageOf(filePath: string): Language | undefined {
  const extension = path.extname(filePath).toLowerCase();
  if (extension === ".ts") return "ts";
  if (extension === ".js" || extension === ".mjs") return "js";
  if (extension === ".css") return "css";
  if (extension === ".html") return "html";
  if (extension === ".ps1") return "ps1";
  if (extension === ".tf") return "tf";
  return undefined;
}

function lineEndFrom(text: string, index: number): number {
  const newline = text.indexOf("\n", index);
  if (newline < 0) return text.length;
  return text[newline - 1] === "\r" ? newline - 1 : newline;
}

function blockEnd(text: string, from: number, closer: string): number {
  const close = text.indexOf(closer, from);
  return close < 0 ? text.length : close + closer.length;
}

function parseScript(text: string, language: "ts" | "js"): ts.SourceFile {
  const kind = language === "ts" ? ts.ScriptKind.TS : ts.ScriptKind.JS;
  return ts.createSourceFile(language === "ts" ? "file.ts" : "file.js", text, ts.ScriptTarget.Latest, true, kind);
}

function isJsDocNode(node: ts.Node): boolean {
  return node.kind >= ts.SyntaxKind.FirstJSDocNode && node.kind <= ts.SyntaxKind.LastJSDocNode;
}

function leafTokens(sourceFile: ts.SourceFile): ts.Node[] {
  const leaves: ts.Node[] = [];
  const visit = (node: ts.Node): void => {
    if (isJsDocNode(node)) return;
    const children = node.getChildren(sourceFile);
    if (children.length === 0) {
      if (node.kind !== ts.SyntaxKind.EndOfFileToken && node.end > node.getStart(sourceFile)) leaves.push(node);
      return;
    }
    children.forEach(visit);
  };
  visit(sourceFile);
  return leaves;
}

function commentsInTrivia(text: string, from: number, to: number, found: RawComment[]): void {
  let index = from;
  while (index < to) {
    if (text.startsWith("//", index)) {
      const end = Math.min(lineEndFrom(text, index), to);
      found.push({ start: index, end, kind: "line" });
      index = end;
    } else if (text.startsWith("/*", index)) {
      const end = Math.min(blockEnd(text, index + 2, "*/"), to);
      found.push({ start: index, end, kind: "block" });
      index = end;
    } else {
      index += 1;
    }
  }
}

function scriptComments(text: string, language: "ts" | "js"): RawComment[] {
  const sourceFile = parseScript(text, language);
  const found: RawComment[] = [];
  let previousEnd = text.startsWith("#!") ? lineEndFrom(text, 0) : 0;
  for (const token of leafTokens(sourceFile)) {
    const start = token.getStart(sourceFile);
    if (start > previousEnd) commentsInTrivia(text, previousEnd, start, found);
    previousEnd = Math.max(previousEnd, token.end);
  }
  commentsInTrivia(text, previousEnd, text.length, found);
  return found;
}

function skipQuoted(text: string, index: number, quote: string): number {
  let cursor = index + 1;
  while (cursor < text.length && text[cursor] !== quote && text[cursor] !== "\n") {
    cursor += text[cursor] === "\\" ? 2 : 1;
  }
  return cursor + 1;
}

function cssComments(text: string): RawComment[] {
  const found: RawComment[] = [];
  let index = 0;
  while (index < text.length) {
    const character = text[index];
    if (character === '"' || character === "'") {
      index = skipQuoted(text, index, character);
    } else if (text.startsWith("/*", index)) {
      const end = blockEnd(text, index + 2, "*/");
      found.push({ start: index, end, kind: "block" });
      index = end;
    } else {
      index += 1;
    }
  }
  return found;
}

function tagEnd(text: string, index: number): number {
  let cursor = index + 1;
  while (cursor < text.length && text[cursor] !== ">") {
    const character = text[cursor];
    if (character === '"' || character === "'") {
      const close = text.indexOf(character, cursor + 1);
      cursor = close < 0 ? text.length : close + 1;
    } else {
      cursor += 1;
    }
  }
  return Math.min(cursor + 1, text.length);
}

function offsetComments(comments: RawComment[], offset: number): RawComment[] {
  return comments.map((comment) => ({ ...comment, start: comment.start + offset, end: comment.end + offset }));
}

function isJavaScriptTag(tag: string): boolean {
  const type = /\btype\s*=\s*["']?([^"'\s>]+)/i.exec(tag);
  return !type || JS_SCRIPT_TYPES.has((type[1] ?? "").toLowerCase());
}

function htmlComments(text: string): RawComment[] {
  const lower = text.toLowerCase();
  const found: RawComment[] = [];
  let index = 0;
  while (index < text.length) {
    if (text.startsWith("<!--", index)) {
      const end = blockEnd(text, index + 4, "-->");
      found.push({ start: index, end, kind: "block" });
      index = end;
      continue;
    }
    const element = text[index] === "<" ? /^<([a-zA-Z][\w:-]*)/.exec(text.slice(index, index + 64)) : null;
    if (!element) {
      index += 1;
      continue;
    }
    const contentStart = tagEnd(text, index);
    const name = (element[1] ?? "").toLowerCase();
    const tag = text.slice(index, contentStart);
    if ((name === "script" || name === "style") && !tag.endsWith("/>")) {
      const close = lower.indexOf(`</${name}`, contentStart);
      const contentEnd = close < 0 ? text.length : close;
      const content = text.slice(contentStart, contentEnd);
      if (name === "style") found.push(...offsetComments(cssComments(content), contentStart));
      else if (isJavaScriptTag(tag)) found.push(...offsetComments(scriptComments(content, "js"), contentStart));
      index = contentEnd;
    } else {
      index = contentStart;
    }
  }
  return found;
}

function skipPowerShellSingle(text: string, index: number): number {
  let cursor = index + 1;
  while (cursor < text.length) {
    if (text[cursor] === "'") {
      if (text[cursor + 1] !== "'") return cursor + 1;
      cursor += 2;
    } else {
      cursor += 1;
    }
  }
  return cursor;
}

function skipPowerShellDouble(text: string, index: number): number {
  let cursor = index + 1;
  while (cursor < text.length) {
    if (text[cursor] === "`") {
      cursor += 2;
    } else if (text[cursor] === '"') {
      if (text[cursor + 1] !== '"') return cursor + 1;
      cursor += 2;
    } else {
      cursor += 1;
    }
  }
  return cursor;
}

function powerShellComments(text: string): RawComment[] {
  const found: RawComment[] = [];
  let index = 0;
  while (index < text.length) {
    const character = text[index];
    const hereString = /^@(['"])\r?\n/.exec(text.slice(index, index + 4));
    if (text.startsWith("<#", index)) {
      const end = blockEnd(text, index + 2, "#>");
      found.push({ start: index, end, kind: "block" });
      index = end;
    } else if (character === "#" && (index === 0 || /[\s;({]/.test(text[index - 1] ?? ""))) {
      const end = lineEndFrom(text, index);
      found.push({ start: index, end, kind: "line" });
      index = end;
    } else if (hereString) {
      const closer = `\n${hereString[1]}@`;
      const close = text.indexOf(closer, index + 2);
      index = close < 0 ? text.length : close + closer.length;
    } else if (character === "'") {
      index = skipPowerShellSingle(text, index);
    } else if (character === '"') {
      index = skipPowerShellDouble(text, index);
    } else {
      index += 1;
    }
  }
  return found;
}

function skipTerraformString(text: string, index: number): number {
  let cursor = index + 1;
  while (cursor < text.length && text[cursor] !== '"') {
    if (text[cursor] === "\\") {
      cursor += 2;
    } else if (text.startsWith("${", cursor)) {
      cursor += 1;
      let depth = 0;
      while (cursor < text.length) {
        if (text[cursor] === "{") depth += 1;
        if (text[cursor] === "}") depth -= 1;
        cursor += 1;
        if (depth === 0) break;
      }
    } else {
      cursor += 1;
    }
  }
  return cursor + 1;
}

function terraformComments(text: string): RawComment[] {
  const found: RawComment[] = [];
  let index = 0;
  while (index < text.length) {
    const character = text[index];
    const heredoc = character === "<" ? /^<<-?([A-Za-z_]\w*)\r?\n/.exec(text.slice(index, index + 80)) : null;
    if (character === "#" || text.startsWith("//", index)) {
      const end = lineEndFrom(text, index);
      found.push({ start: index, end, kind: "line" });
      index = end;
    } else if (text.startsWith("/*", index)) {
      const end = blockEnd(text, index + 2, "*/");
      found.push({ start: index, end, kind: "block" });
      index = end;
    } else if (character === '"') {
      index = skipTerraformString(text, index);
    } else if (heredoc) {
      const closer = new RegExp(`\\n[ \\t]*${heredoc[1]}[ \\t]*(?=\\r?\\n|$)`, "g");
      closer.lastIndex = index + heredoc[0].length - 1;
      const close = closer.exec(text);
      index = close ? close.index + close[0].length : text.length;
    } else {
      index += 1;
    }
  }
  return found;
}

function rawComments(text: string, language: Language): RawComment[] {
  if (language === "ts" || language === "js") return scriptComments(text, language);
  if (language === "css") return cssComments(text);
  if (language === "html") return htmlComments(text);
  if (language === "ps1") return powerShellComments(text);
  return terraformComments(text);
}

function lineStartOf(text: string, index: number): number {
  return text.lastIndexOf("\n", index - 1) + 1;
}

function textBefore(text: string, index: number): string {
  return text.slice(lineStartOf(text, index), index);
}

function textAfter(text: string, index: number): string {
  return text.slice(index, lineEndFrom(text, index));
}

function withLineInfo(text: string, comment: RawComment): CommentSpan {
  const ownLine = textBefore(text, comment.start).trim() === "" && textAfter(text, comment.end).trim() === "";
  return { ...comment, ownLine };
}

function joinsRun(text: string, run: CommentSpan, next: CommentSpan): boolean {
  if (run.kind !== "line" || next.kind !== "line" || !run.ownLine || !next.ownLine) return false;
  const indentation = textBefore(text, next.start);
  return textBefore(text, run.start) === indentation && /^\r?\n$/.test(text.slice(run.end, next.start - indentation.length));
}

export function findComments(text: string, language: Language): CommentSpan[] {
  const spans = rawComments(text, language)
    .sort((a, b) => a.start - b.start)
    .map((comment) => withLineInfo(text, comment));
  const merged: CommentSpan[] = [];
  for (const span of spans) {
    const run = merged[merged.length - 1];
    if (run && joinsRun(text, run, span)) run.end = span.end;
    else merged.push({ ...span });
  }
  return merged;
}

function cutComment(text: string, span: CommentSpan): string {
  if (span.ownLine) {
    const lineEnd = text.indexOf("\n", span.end);
    return text.slice(0, lineStartOf(text, span.start)) + (lineEnd < 0 ? "" : text.slice(lineEnd + 1));
  }
  if (textBefore(text, span.start).trim() === "") {
    let after = span.end;
    while (text[after] === " " || text[after] === "\t") after += 1;
    return text.slice(0, span.start) + text.slice(after);
  }
  let before = span.start;
  while (before > 0 && (text[before - 1] === " " || text[before - 1] === "\t")) before -= 1;
  const next = text[span.end];
  const keepApart = next !== undefined && !/[ \t\r\n]/.test(next);
  return text.slice(0, before) + (keepApart ? " " : "") + text.slice(span.end);
}

export function removeTrackingComments(text: string, language: Language): { text: string; removed: number } {
  const qualifying = findComments(text, language).filter((span) => isTracking(text.slice(span.start, span.end)));
  let result = text;
  for (const span of [...qualifying].reverse()) result = cutComment(result, span);
  return { text: result, removed: qualifying.length };
}

export function codeTokens(text: string, language: "ts" | "js"): string[] {
  const sourceFile = parseScript(text, language);
  return leafTokens(sourceFile).map((token) => token.getText(sourceFile));
}

export function checkCode(before: string, after: string, language: "ts" | "js"): string | undefined {
  const afterFile = parseScript(after, language);
  const afterTokens = leafTokens(afterFile);
  const beforeTexts = codeTokens(before, language);
  const length = Math.max(beforeTexts.length, afterTokens.length);
  for (let index = 0; index < length; index += 1) {
    const token = afterTokens[index];
    if (beforeTexts[index] === token?.getText(afterFile)) continue;
    const position = token ? token.getStart(afterFile) : after.length;
    return `code would change at line ${afterFile.getLineAndCharacterOfPosition(position).line + 1}`;
  }
  return undefined;
}

function git(args: string[], cwd: string): string {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 26 });
}

function isProcessed(file: string): boolean {
  const top = file.split("/")[0] ?? "";
  return (
    languageOf(file) !== undefined &&
    PROCESSED_ROOTS.includes(top) &&
    file !== SELF &&
    file !== OWN_TEST &&
    !file.startsWith("src/public/vendor/") &&
    !/(^|\/)fixtures\//.test(file)
  );
}

function trackedFiles(root: string, pathspecs: string[]): string[] {
  return git(["ls-files", "-z", "--", ...pathspecs], root)
    .split("\0")
    .filter((file) => file !== "" && isProcessed(file));
}

function toRepositoryPath(root: string, cwd: string, named: string): string | undefined {
  const relative = path.relative(root, path.resolve(cwd, named));
  if (relative.startsWith("..") || path.isAbsolute(relative)) return undefined;
  return relative.split(path.sep).join("/");
}

function decodeUtf8(bytes: Buffer): string | undefined {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return undefined;
  }
}

function examine(root: string, file: string): FileOutcome {
  const language = languageOf(file) as Language;
  let bytes: Buffer;
  try {
    bytes = readFileSync(path.join(root, file));
  } catch (error) {
    return { path: file, removed: 0, newText: "", bom: false, error: `cannot read (${(error as Error).message})` };
  }
  const decoded = decodeUtf8(bytes);
  if (decoded === undefined) return { path: file, removed: 0, newText: "", bom: false, error: "not valid UTF-8" };
  const bom = decoded.startsWith("﻿");
  const text = bom ? decoded.slice(1) : decoded;
  const { text: newText, removed } = removeTrackingComments(text, language);
  const codeProblem =
    removed > 0 && (language === "ts" || language === "js") ? checkCode(text, newText, language) : undefined;
  return { path: file, removed, newText, bom, ...(codeProblem ? { error: codeProblem } : {}) };
}

export function writeChanges(outcomes: FileOutcome[], cwd: string): WriteResult {
  const result: WriteResult = { written: [], notWritten: [], errors: [] };
  for (const outcome of outcomes) {
    if (outcome.removed === 0 || outcome.error) continue;
    const target = path.join(cwd, outcome.path);
    const temporary = `${target}.remove-tracking-comments.tmp`;
    try {
      writeFileSync(temporary, (outcome.bom ? "﻿" : "") + outcome.newText, "utf8");
      renameSync(temporary, target);
      result.written.push(outcome.path);
    } catch (error) {
      try {
        unlinkSync(temporary);
      } catch {
        /* empty */
      }
      result.errors.push(`Error: ${outcome.path}: cannot write (${(error as Error).message})`);
      result.notWritten.push(outcome.path);
    }
  }
  return result;
}

function parseArguments(argv: string[]): { dryRun: boolean; paths: string[]; unknown?: string } {
  const paths: string[] = [];
  let dryRun = false;
  for (const argument of argv) {
    if (argument === "--dry-run") dryRun = true;
    else if (argument.startsWith("-")) return { dryRun, paths, unknown: argument };
    else paths.push(argument);
  }
  return { dryRun, paths };
}

function selectFiles(root: string, cwd: string, named: string[]): { files: string[]; skipped: string[] } {
  if (named.length === 0) return { files: trackedFiles(root, PROCESSED_ROOTS), skipped: [] };
  const files = new Set<string>();
  const skipped: string[] = [];
  for (const name of named) {
    const repositoryPath = toRepositoryPath(root, cwd, name);
    const found = repositoryPath === undefined ? [] : trackedFiles(root, [repositoryPath === "" ? "." : repositoryPath]);
    if (found.length === 0) skipped.push(name);
    found.forEach((file) => files.add(file));
  }
  return { files: [...files].sort(), skipped };
}

export function main(argv: string[], options: { cwd?: string } = {}): number {
  const cwd = options.cwd ?? process.cwd();
  const { dryRun, paths, unknown } = parseArguments(argv);
  if (unknown) {
    console.error(`Unknown option: ${unknown}`);
    console.error(USAGE);
    return 1;
  }
  let root: string;
  try {
    root = git(["rev-parse", "--show-toplevel"], cwd).trim();
  } catch (error) {
    console.error(((error as { stderr?: string }).stderr ?? (error as Error).message).trim());
    console.error(USAGE);
    return 1;
  }
  const { files, skipped } = selectFiles(root, cwd, paths);
  const outcomes = files.map((file) => examine(root, file));
  const failed = outcomes.filter((outcome) => outcome.error);
  if (failed.length > 0) {
    failed.forEach((outcome) => console.error(`Error: ${outcome.path}: ${outcome.error}`));
    console.error(`Nothing written: ${failed.length} files failed.`);
    return 1;
  }
  const changed = outcomes.filter((outcome) => outcome.removed > 0).sort((a, b) => a.path.localeCompare(b.path));
  const total = changed.reduce((sum, outcome) => sum + outcome.removed, 0);
  changed.forEach((outcome) => console.log(`${outcome.path}: ${outcome.removed}`));
  skipped.forEach((name) => console.log(`Skipped: ${name} (not a processed file)`));
  if (changed.length === 0) {
    console.log(`No tracking comments in ${files.length} files.`);
    return 0;
  }
  if (dryRun) {
    console.log(
      `Would remove ${total} comments from ${changed.length} of ${files.length} files (dry run, nothing written).`,
    );
    return 0;
  }
  const result = writeChanges(changed, root);
  if (result.errors.length > 0) {
    result.errors.forEach((line) => console.error(line));
    console.error(["Written:", ...result.written].join("\n"));
    console.error(["Not written:", ...result.notWritten].join("\n"));
    return 1;
  }
  console.log(`Removed ${total} comments from ${changed.length} of ${files.length} files.`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
