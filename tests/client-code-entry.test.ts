/**
 * LOGIN-VERIFICATION-CODE: the shared code entry (contracts/ui.md C1–C6), on its own in jsdom.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { JSDOM } from "jsdom";
import { afterEach, describe, expect, it } from "vitest";

interface Entry {
  element: HTMLElement;
  focus(): void;
  clear(): void;
  setBusy(on: boolean): void;
  showError(text: string): void;
  hideError(): void;
  destroy(): void;
}

let dom: JSDOM | null = null;
afterEach(() => {
  dom?.window.close();
  dom = null;
});

function mount() {
  dom = new JSDOM("<!DOCTYPE html><body><form><div id='root'></div></form></body>", { runScripts: "outside-only", pretendToBeVisual: true });
  const { window } = dom;
  window.eval(readFileSync(path.resolve("src/public/codeEntry.js"), "utf8"));
  const completed: string[] = [];
  const entry = (window as unknown as { CodeEntry: { create(o: { onComplete(code: string): void }): Entry } }).CodeEntry.create({
    onComplete: (code) => completed.push(code)
  });
  window.document.getElementById("root")!.appendChild(entry.element);
  const input = entry.element.querySelector("input") as HTMLInputElement;
  const type = (value: string) => {
    input.value = value;
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
  };
  const boxes = () => [...entry.element.querySelectorAll(".code-entry-box")].map((b) => b.textContent);
  return { window, entry, input, type, boxes, completed };
}

describe("the code entry (C1–C6)", () => {
  it("holds four boxes with one input over them, the help text and an empty alert line, in that order (C1)", () => {
    const { entry, input } = mount();
    const children = [...entry.element.children];
    expect(children).toHaveLength(3);
    expect(children[0]!.querySelectorAll(".code-entry-box")).toHaveLength(4);
    expect(children[0]!.querySelector(".code-entry-boxes")!.getAttribute("aria-hidden")).toBe("true");
    expect(children[0]!.contains(input)).toBe(true);
    // TWEAK04: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
    expect(children[1]!.textContent).toBe("Type or Paste the verification code from the email here.");
    expect(children[2]!.getAttribute("role")).toBe("alert");
    expect(children[2]!.textContent).toBe("");
  });

  it("gives the input the attributes that let phones offer the code (C2)", () => {
    const { entry, input } = mount();
    expect(input.type).toBe("text");
    // TWEAK02: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
    expect(input.getAttribute("inputmode")).toBe("text");
    expect(input.getAttribute("autocomplete")).toBe("one-time-code");
    expect(input.getAttribute("autocapitalize")).toBe("characters");
    expect(input.getAttribute("autocorrect")).toBe("off");
    expect(input.hasAttribute("maxlength")).toBe(false);
    expect(input.hasAttribute("pattern")).toBe(false);
    expect(input.getAttribute("aria-label")).toBe("Verification code");
    const help = entry.element.querySelector(`#${input.getAttribute("aria-describedby")}`);
    expect(help?.textContent).toBe("Type or Paste the verification code from the email here.");
  });

  it("keeps only the code's characters, in upper case, at most four, and mirrors them in the boxes (C3, TWEAK02)", () => {
    const { input, type, boxes } = mount();
    type("a2!");
    expect(input.value).toBe("A2");
    expect(boxes()).toEqual(["A", "2", "", ""]);
    type("a2 b3");
    expect(input.value).toBe("A2B3");
    type("A2-B3");
    expect(input.value).toBe("A2B3");
    type("0o1li");
    expect(input.value).toBe("");
    type("a2b3c4d5");
    expect(input.value).toBe("A2B3");
    expect(boxes()).toEqual(["A", "2", "B", "3"]);
  });

  it("marks the box at the caret while the input has focus (C3)", () => {
    const { entry, type } = mount();
    entry.focus();
    type("A2"); // TWEAK02: "1" is not in the code alphabet
    const current = [...entry.element.querySelectorAll(".code-entry-box")].map((b) => b.classList.contains("is-current"));
    expect(current).toEqual([false, false, true, false]);
  });

  it("calls onComplete once at four characters, and not while busy (C4)", () => {
    const { entry, type, completed } = mount();
    type("A2B");
    expect(completed).toEqual([]);
    type("A2B3");
    expect(completed).toEqual(["A2B3"]);
    type("A2B3");
    expect(completed).toEqual(["A2B3"]);
    type("A2B");
    entry.setBusy(true);
    type("A2B4");
    expect(completed).toEqual(["A2B3"]);
    entry.setBusy(false);
    type("ZQ7K");
    expect(completed).toEqual(["A2B3", "ZQ7K"]);
  });

  it("makes the input read-only and shows the hourglass while busy (C5)", () => {
    const { entry, input } = mount();
    const hourglass = entry.element.querySelector(".code-entry-busy") as HTMLElement;
    expect(hourglass.hidden).toBe(true);
    entry.setBusy(true);
    expect(input.readOnly).toBe(true);
    expect(hourglass.hidden).toBe(false);
    entry.setBusy(false);
    expect(input.readOnly).toBe(false);
    expect(hourglass.hidden).toBe(true);
  });

  it("clears and focuses, and shows and hides an error (C6)", () => {
    const { window, entry, input, type, boxes, completed } = mount();
    type("A2B3");
    entry.clear();
    expect(input.value).toBe("");
    expect(boxes()).toEqual(["", "", "", ""]);
    expect(window.document.activeElement).toBe(input);
    type("A2B3");
    expect(completed).toEqual(["A2B3", "A2B3"]);
    const error = entry.element.querySelector("[role=alert]")!;
    entry.showError("That code is not correct. Check the email and try again.");
    expect(error.textContent).toBe("That code is not correct. Check the email and try again.");
    entry.hideError();
    expect(error.textContent).toBe("");
  });

  it("keeps Enter from submitting the form around it", () => {
    const { window, input } = mount();
    const event = new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    input.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it("removes itself on destroy", () => {
    const { window, entry } = mount();
    entry.destroy();
    expect(window.document.querySelector(".code-entry")).toBeNull();
  });
});
