import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// TWEAK09: See specs\20261218-212321-USER-TRACKING for details.
describe("ARCHITECTURE.md mermaid diagrams", () => {
  const lines = readFileSync(path.resolve("ARCHITECTURE.md"), "utf8").split(/\r?\n/);

  it("writes a semicolon in a sequence diagram as #59;, since a bare one ends the statement", () => {
    const bare: string[] = [];
    let inSequence = false;
    let inMermaid = false;
    lines.forEach((line, index) => {
      if (/^```mermaid/.test(line)) {
        inMermaid = true;
        inSequence = /^\s*sequenceDiagram/.test(lines[index + 1] ?? "");
        return;
      }
      if (inMermaid && /^```/.test(line)) {
        inMermaid = false;
        inSequence = false;
        return;
      }
      if (inSequence && /;/.test(line.replace(/(?:&[a-z]+|#\d+);/g, ""))) bare.push(`${index + 1}: ${line.trim()}`);
    });
    expect(bare).toEqual([]);
  });

  // TWEAK10: See specs\20261218-212321-USER-TRACKING for details.
  it("closes every code block with a fence on its own line", () => {
    const fenceWithText = lines.flatMap((line, index) => (/^```\s+\S/.test(line) ? [`${index + 1}: ${line}`] : []));
    expect(fenceWithText).toEqual([]);
  });
});
