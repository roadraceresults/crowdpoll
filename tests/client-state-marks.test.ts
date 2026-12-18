import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { POLL_STATES } from "../src/polls/store.js";

interface StateMarks {
  state(name: string): SVGSVGElement | null;
  live(): SVGSVGElement;
}

function load(): StateMarks {
  const { window } = new JSDOM("<!DOCTYPE html>", { runScripts: "outside-only" });
  window.eval(readFileSync("src/public/stateMarks.js", "utf8"));
  return (window as unknown as { StateMarks: StateMarks }).StateMarks;
}

describe("the poll list's marks", () => {
  it("has a mark of its own for every poll state, white letters on a shape in the text's colour, as decoration", () => {
    const marks = load();
    const letters = POLL_STATES.map((name) => {
      const svg = marks.state(name)!;
      expect(svg, name).not.toBeNull();
      expect(svg.getAttribute("viewBox"), name).toMatch(/^0 0 [\d.]+ 415$/);
      expect(svg.getAttribute("aria-hidden"), name).toBe("true");
      const [shape, word] = Array.from(svg.querySelectorAll("path"));
      expect(shape!.getAttribute("fill"), name).toBe("currentColor");
      expect(word!.getAttribute("fill"), name).toBe("#FFFFFF");
      return word!.getAttribute("d");
    });
    expect(new Set(letters).size).toBe(POLL_STATES.length);
  });

  it("draws a poll being set up as SetUpInProgress, the words of the generated SVG (TWEAK40)", () => {
    const dir = "specs/20261210-220626-STREAMLINE-POLL-CREATION/";
    expect(readFileSync(dir + "state-mark.py", "utf8")).toContain('("EDITING", "Set Up In Progress")');
    // The page's copy rounds the drawing to whole units; its size is the SVG's.
    const drawn = readFileSync(dir + "state-mark-set-up-in-progress.svg", "utf8");
    expect(drawn).toContain('viewBox="' + load().state("EDITING")!.getAttribute("viewBox") + '"');
  });

  it("has none for anything else", () => {
    expect(load().state("NO SUCH STATE")).toBeNull();
    expect(load().state("toString")).toBeNull();
  });

  it("draws Live on the Go Live mark's button, in its two colours, and names it", () => {
    const svg = load().live();
    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.getAttribute("aria-label")).toBe("Live");
    expect(svg.querySelector("rect")!.getAttribute("rx")).toBe("280");
    expect(svg.querySelector("rect")!.getAttribute("style")).toContain("--crowdpoll-color-alternate-control");
    expect(svg.querySelector("path")!.getAttribute("style")).toContain("--crowdpoll-color-on-alternate-control");
  });
});
