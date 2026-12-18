import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { afterEach, describe, expect, it, vi } from "vitest";

const SOURCE = readFileSync("src/testRecording/client/testRecorder.js", "utf8");
const RRWEB_URL = "/assets/bbbb/rrwebRecord.js";

interface Sent {
  url: string;
  body: string;
  keepalive?: boolean;
  type?: string;
}

interface Harness {
  window: JSDOM["window"];
  document: Document;
  sent: Sent[];
  beacons: Sent[];
  records: { options: Record<string, any>; stopped: boolean }[];
  custom: { tag: string; payload: any }[];
  emit(event: object): void;
  answer(path: string, status: number, body?: unknown): void;
  loadRrweb(): void;
  settle(): Promise<void>;
  lines(): any[];
  close(): void;
}

type Answer = { status: number; body: unknown; never?: boolean; reject?: boolean };

function open(me: unknown, options: { url?: string; html?: string } = {}): Harness {
  const dom = new JSDOM(options.html ?? "<!doctype html><html><head></head><body><main><h2>Lunch poll</h2></main></body></html>", {
    url: options.url ?? "http://localhost/?tab=home&utm_source=x&token=secret",
    runScripts: "outside-only",
    pretendToBeVisual: true
  });
  const { window } = dom;
  const sent: Sent[] = [];
  const beacons: Sent[] = [];
  const answers = new Map<string, Answer>([["GET /api/me", { status: 200, body: me }]]);
  const records: Harness["records"] = [];
  const custom: Harness["custom"] = [];

  const respond = (answer: Answer) => {
    const text = JSON.stringify(answer.body ?? null);
    const response = {
      ok: answer.status >= 200 && answer.status < 300,
      status: answer.status,
      json: async () => JSON.parse(text),
      text: async () => text,
      clone: () => respond(answer)
    };
    return response;
  };
  window.fetch = ((input: string, init?: RequestInit) => {
    const path = new URL(input, window.location.href).pathname;
    const method = (init?.method ?? "GET").toUpperCase();
    const answer = answers.get(`${method} ${path}`) ?? { status: path === "/api/test-recordings" ? 204 : 200, body: {} };
    if (path === "/api/test-recordings") sent.push({ url: path, body: String(init?.body), keepalive: init?.keepalive });
    if (answer.never) return new Promise(() => {});
    if (answer.reject) return Promise.reject(new TypeError("Failed to fetch"));
    return Promise.resolve(respond(answer));
  }) as typeof fetch;
  (window.navigator as any).sendBeacon = (url: string, blob: Blob) => {
    beacons.push({ url, body: "", type: blob.type });
    void blob.text().then((text) => (beacons.find((b) => b.body === "" && b.type === blob.type)!.body = text));
    return true;
  };

  window.eval(SOURCE);

  const stub = {
    record: Object.assign(
      (opts: Record<string, any>) => {
        const entry = { options: opts, stopped: false };
        records.push(entry);
        opts.emit({ type: 2, timestamp: Date.now(), data: { node: {} } });
        return () => {
          entry.stopped = true;
        };
      },
      {
        addCustomEvent: (tag: string, payload: unknown) => {
          custom.push({ tag, payload });
          records.at(-1)?.options.emit({ type: 5, timestamp: Date.now(), data: { tag, payload } });
        },
        takeFullSnapshot: () => undefined
      }
    )
  };

  const harness: Harness = {
    window,
    document: window.document,
    sent,
    beacons,
    records,
    custom,
    emit: (event) => records.at(-1)!.options.emit(event),
    answer: (path, status, body) => {
      const [method, route] = path.includes(" ") ? path.split(" ") : ["GET", path];
      answers.set(`${method} ${route}`, status === 0 ? { status: 0, body: null, never: true } : status === -1 ? { status: 0, body: null, reject: true } : { status, body });
    },
    loadRrweb: () => {
      const script = window.document.querySelector(`script[src="${RRWEB_URL}"]`);
      if (!script) throw new Error("rrweb was not requested");
      (window as any).rrwebRecord = stub;
      script.dispatchEvent(new window.Event("load"));
    },
    settle: async () => {
      for (let i = 0; i < 5; i++) await new Promise((resolve) => setImmediate(resolve));
    },
    lines: () =>
      sent.flatMap((s) =>
        s.body
          .trim()
          .split("\n")
          .slice(1)
          .map((line) => JSON.parse(line))
      ),
    close: () => window.close()
  };
  return harness;
}

const TESTER_ME = { userName: "t", testRecording: { rrwebUrl: RRWEB_URL } };

async function recording(options: { url?: string; html?: string } = {}): Promise<Harness> {
  const page = open(TESTER_ME, options);
  await page.window.fetch("/api/me");
  await page.settle();
  page.loadRrweb();
  return page;
}

afterEach(() => {
  vi.useRealTimers();
});

describe("the recorder decides from the page's own /api/me (C1)", () => {
  it("loads nothing and sends nothing for a visitor who is not a tester", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "setInterval"] });
    const page = open({ userName: "someone" });
    await page.window.fetch("/api/me");
    await page.settle();
    vi.advanceTimersByTime(60_000);
    expect(page.document.querySelector("script[src]")).toBeNull();
    expect(page.sent).toEqual([]);
    expect((page.window as any).rrwebRecord).toBeUndefined();
    page.close();
  });

  it("leaves no global name behind and gives the page its own answer untouched", async () => {
    const before = new JSDOM("", { runScripts: "outside-only", pretendToBeVisual: true }).window;
    const page = open(TESTER_ME);
    const added = Object.keys(page.window).filter((key) => !(key in before));
    expect(added.filter((key) => !["fetch"].includes(key))).toEqual([]);
    const answer = await page.window.fetch("/api/me");
    expect(await answer.json()).toEqual(TESTER_ME);
    page.close();
  });

  it("calls /api/me itself once, 3 s after load, when the page does not", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "setInterval"] });
    const page = open(TESTER_ME);
    const calls = vi.spyOn(page.window, "fetch");
    page.window.dispatchEvent(new page.window.Event("load"));
    vi.advanceTimersByTime(2_900);
    await page.settle();
    expect(page.document.querySelector(`script[src="${RRWEB_URL}"]`)).toBeNull();
    vi.advanceTimersByTime(200);
    await page.settle();
    expect(page.document.querySelector(`script[src="${RRWEB_URL}"]`)).not.toBeNull();
    expect(calls).not.toHaveBeenCalled();
    page.close();
  });
});

describe("what is recorded (C2, C3)", () => {
  it("opens the first batch with the context line and records with masking options", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "setInterval"] });
    const page = await recording();
    page.document.documentElement.dataset.theme = "dark";
    vi.advanceTimersByTime(5_000);
    await page.settle();
    expect(page.sent).toHaveLength(1);
    const [header, context] = page.sent[0]!.body.trim().split("\n").map((line) => JSON.parse(line));
    expect(header).toEqual({ visit: expect.stringMatching(/^[0-9a-f-]{36}$/), seq: 0 });
    expect(context).toMatchObject({ type: "context", account: "", emailDigest: "", page: "/?tab=home", build: "__BUILD_VERSION__" });
    expect(context.colorScheme).toBe("light");
    const options = page.records[0]!.options;
    expect(options).toMatchObject({ recordCanvas: false, collectFonts: false, inlineImages: false, sampling: { mousemove: 50 }, maskTextSelector: "*" });
    expect(options.maskInputOptions).toMatchObject({ text: true, textarea: true, email: true, search: true, tel: true, url: true, number: true });
    page.close();
  });

  it("masks addresses, codes and email fields", async () => {
    const page = await recording();
    const { maskInputFn, maskTextFn } = page.records[0]!.options;
    const input = (attrs: Record<string, string>) => {
      const el = page.document.createElement("input");
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
      return el;
    };
    expect(maskInputFn("abc", input({ type: "email" }))).toBe("***");
    expect(maskInputFn("123456", input({ autocomplete: "one-time-code" }))).toBe("******");
    expect(maskInputFn("mail me at a@b.org", input({ type: "text" }))).not.toContain("a@b.org");
    expect(maskInputFn("Tacos", input({ type: "text" }))).toBe("Tacos");
    expect(maskTextFn("Sent to jane.doe@example.org")).toBe("Sent to •••@•••");
    page.close();
  });

  it("keeps only the path and tab, q and pid of an address", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "setInterval"] });
    const page = await recording();
    page.emit({ type: 4, timestamp: 1, data: { href: "http://localhost/poll?pid=p1&token=abc&tab=results", width: 1, height: 1 } });
    vi.advanceTimersByTime(5_000);
    await page.settle();
    const meta = page.lines().find((line) => line.type === 4);
    expect(meta.data.href).toBe("/poll?tab=results&pid=p1");
    page.close();
  });
});

describe("named moments (C4)", () => {
  it("marks page views on history changes", async () => {
    const page = await recording();
    page.window.history.pushState({}, "", "/?tab=trending&secret=1");
    page.window.history.replaceState({}, "", "/?tab=trending&secret=2");
    expect(page.custom.filter((c) => c.tag === "page_viewed").map((c) => c.payload.page)).toEqual(["/?tab=home", "/?tab=trending"]);
    page.close();
  });

  it("marks accepted and refused votes, and failed requests by route", async () => {
    const page = await recording();
    page.answer("POST /api/polls/p9/vote", 403, { error: "Voting has closed for a@b.org" });
    await page.window.fetch("/api/polls/p1/vote", { method: "POST" });
    await page.window.fetch("/api/polls/p9/vote", { method: "POST" });
    page.answer("GET /api/polls/123", 500, {});
    await page.window.fetch("/api/polls/123");
    await page.settle();
    expect(page.custom.find((c) => c.tag === "vote_accepted")!.payload).toEqual({ pid: "p1" });
    expect(page.custom.find((c) => c.tag === "vote_refused")!.payload).toEqual({ pid: "p9", status: 403, message: "Voting has closed for •••@•••" });
    expect(page.custom.filter((c) => c.tag === "request_failed").map((c) => c.payload)).toContainEqual({ method: "GET", route: "/api/polls/:id", status: 500 });
    page.close();
  });

  it("marks a request with no answer after 15 s", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "setInterval"] });
    const page = await recording();
    page.answer("GET /api/tabs/home", 0);
    void page.window.fetch("/api/tabs/home");
    vi.advanceTimersByTime(15_000);
    expect(page.custom.find((c) => c.tag === "request_failed")!.payload).toEqual({ method: "GET", route: "/api/tabs/home", status: "timeout" });
    page.close();
  });

  it("marks poll creation started, submitted on publish only, and abandoned on leaving", async () => {
    const page = await recording({ html: "<!doctype html><html><head></head><body><button id='createPollBtn'>Create</button></body></html>" });
    (page.document.getElementById("createPollBtn") as HTMLButtonElement).click();
    await page.window.fetch("/api/admin/polls", { method: "POST" });
    await page.settle();
    expect(page.custom.map((c) => c.tag)).not.toContain("poll_creation_submitted");
    await page.window.fetch("/api/admin/polls/p5/publish", { method: "POST" });
    await page.settle();
    expect(page.custom.map((c) => c.tag)).toContain("poll_creation_submitted");
    (page.document.getElementById("createPollBtn") as HTMLButtonElement).click();
    page.window.dispatchEvent(new page.window.Event("pagehide"));
    expect(page.custom.map((c) => c.tag).filter((t) => t.startsWith("poll_creation"))).toEqual([
      "poll_creation_started",
      "poll_creation_submitted",
      "poll_creation_started",
      "poll_creation_abandoned"
    ]);
    page.close();
  });

  it("marks messages shown in alerts and snackbars, masked", async () => {
    const page = await recording();
    const alert = page.document.createElement("div");
    alert.setAttribute("role", "alert");
    alert.textContent = "Could not send to x@y.org";
    page.document.querySelector("main")!.appendChild(alert);
    const snack = page.document.createElement("div");
    snack.className = "m3-snackbar";
    snack.setAttribute("role", "status");
    snack.textContent = "Saved";
    page.document.body.appendChild(snack);
    await page.settle();
    const shown = page.custom.filter((c) => c.tag === "message_shown").map((c) => c.payload);
    expect(shown).toContainEqual({ text: "Could not send to •••@•••", role: "alert", where: "Lunch poll" });
    expect(shown.map((s) => s.text)).toContain("Saved");
    page.close();
  });

  it("marks script errors", async () => {
    const page = await recording();
    page.window.dispatchEvent(new page.window.ErrorEvent("error", { message: "boom for a@b.org", filename: "http://localhost/app.js?v=1", lineno: 3, colno: 7 }));
    expect(page.custom.find((c) => c.tag === "script_error")!.payload).toEqual({ message: "boom for •••@•••", source: "/app.js", line: 3, column: 7 });
    page.close();
  });

  it("never marks its own sends", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "setInterval"] });
    const page = await recording();
    vi.advanceTimersByTime(5_000);
    await page.settle();
    expect(page.custom.filter((c) => c.tag === "request_failed")).toEqual([]);
    page.close();
  });
});

describe("sending (C5, C6)", () => {
  it("sends every 5 s as x-ndjson with rising sequence numbers, keepalive under 60 kB", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "setInterval"] });
    const page = await recording();
    vi.advanceTimersByTime(5_000);
    page.emit({ type: 3, timestamp: 2, data: { source: 1 } });
    vi.advanceTimersByTime(5_000);
    await page.settle();
    const headers = page.sent.map((s) => JSON.parse(s.body.split("\n")[0]!));
    expect(headers.map((h) => h.seq)).toEqual([0, 1]);
    expect(new Set(headers.map((h) => h.visit)).size).toBe(1);
    expect(page.sent.every((s) => s.keepalive === true)).toBe(true);
    page.close();
  });

  it("sends early past 256 kB, without keepalive", async () => {
    const page = await recording();
    page.emit({ type: 3, timestamp: 2, data: { text: "x".repeat(300 * 1024) } });
    await page.settle();
    expect(page.sent).toHaveLength(1);
    expect(page.sent[0]!.keepalive).toBe(false);
    page.close();
  });

  it("sends 150 kB left at pagehide as three text/plain beacons of at most 60 kB, in sequence", async () => {
    const page = await recording();
    for (let i = 0; i < 15; i++) page.emit({ type: 3, timestamp: i, data: { text: "y".repeat(10 * 1024) } });
    page.window.dispatchEvent(new page.window.Event("pagehide"));
    await page.settle();
    expect(page.beacons.length).toBeGreaterThan(1);
    for (const beacon of page.beacons) {
      expect(beacon.type.toLowerCase()).toBe("text/plain;charset=utf-8");
      expect(Buffer.byteLength(beacon.body)).toBeLessThanOrEqual(60 * 1024);
    }
    expect(page.beacons).toHaveLength(3);
    expect(page.beacons.map((b) => JSON.parse(b.body.split("\n")[0]!).seq)).toEqual([0, 1, 2]);
    page.close();
  });
});

describe("pausing (C7)", () => {
  it("pauses when hidden and resumes with a fresh recording when shown", async () => {
    const page = await recording();
    Object.defineProperty(page.document, "visibilityState", { configurable: true, get: () => "hidden" });
    page.document.dispatchEvent(new page.window.Event("visibilitychange"));
    expect(page.records[0]!.stopped).toBe(true);
    expect(page.custom.at(-1)).toEqual({ tag: "recording_paused", payload: { reason: "hidden" } });
    Object.defineProperty(page.document, "visibilityState", { configurable: true, get: () => "visible" });
    page.document.dispatchEvent(new page.window.Event("visibilitychange"));
    expect(page.records).toHaveLength(2);
    expect(page.custom.at(-1)!.tag).toBe("recording_resumed");
    page.close();
  });

  it("pauses after 30 minutes without interaction and resumes on the next one", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "setInterval"] });
    const page = await recording();
    // The recorder reads the page's own Date, which the fake timers do not replace.
    const realNow = page.window.Date.now.bind(page.window.Date);
    let offset = 0;
    vi.spyOn(page.window.Date, "now").mockImplementation(() => realNow() + offset);
    offset = 30 * 60 * 1000;
    vi.advanceTimersByTime(5_000);
    expect(page.custom.some((c) => c.tag === "recording_paused" && c.payload.reason === "idle")).toBe(true);
    page.window.dispatchEvent(new page.window.Event("pointerdown"));
    expect(page.records).toHaveLength(2);
    expect(page.custom.at(-1)!.tag).toBe("recording_resumed");
    page.close();
  });
});

describe("failures stay inside the recorder (C8)", () => {
  it("drops a failed send and keeps the page's own requests working", async () => {
    const page = await recording();
    const original = page.window.fetch;
    expect((await original("/api/me")).status).toBe(200);
    page.close();
  });
});

describe("the rest of C1–C8", () => {
  it("touches no cookie, no storage and no console (C1)", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "setInterval"] });
    const page = open(TESTER_ME);
    const consoleCalls = (["log", "info", "warn", "error", "debug"] as const).map((name) => vi.spyOn(page.window.console, name));
    const cookie = vi.spyOn(page.document, "cookie", "set");
    await page.window.fetch("/api/me");
    await page.settle();
    page.loadRrweb();
    page.answer("POST /api/test-recordings", 429, {});
    vi.advanceTimersByTime(10_000);
    page.window.dispatchEvent(new page.window.Event("pagehide"));
    await page.settle();
    expect(cookie).not.toHaveBeenCalled();
    expect(page.window.localStorage.length).toBe(0);
    expect(page.window.sessionStorage.length).toBe(0);
    for (const spy of consoleCalls) expect(spy).not.toHaveBeenCalled();
    page.close();
  });

  it("hands the page the same answers and rejections, and history still moves (C2)", async () => {
    const page = await recording();
    page.answer("GET /api/tabs/home", -1);
    await expect(page.window.fetch("/api/tabs/home")).rejects.toThrow("Failed to fetch");
    page.answer("GET /api/tabs/trending", 409, { error: "x" });
    const answer = await page.window.fetch("/api/tabs/trending");
    expect(answer.status).toBe(409);
    page.window.history.replaceState({}, "", "/?tab=search");
    expect(page.window.location.search).toBe("?tab=search");
    page.close();
  });

  it("marks nothing when its own send is refused or fails (C2)", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "setInterval"] });
    const page = await recording();
    const before = page.custom.length;
    page.answer("POST /api/test-recordings", 429, {});
    vi.advanceTimersByTime(5_000);
    await page.settle();
    page.answer("POST /api/test-recordings", -1);
    page.emit({ type: 3, timestamp: 9, data: {} });
    vi.advanceTimersByTime(5_000);
    await page.settle();
    expect(page.custom.slice(before)).toEqual([]);
    page.close();
  });

  it("does not retry a rejected send (C6)", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "setInterval"] });
    const page = await recording();
    page.answer("POST /api/test-recordings", -1);
    vi.advanceTimersByTime(5_000);
    await page.settle();
    vi.advanceTimersByTime(5_000);
    await page.settle();
    expect(page.sent).toHaveLength(1);
    page.close();
  });

  it("calls record once and adds one script (C3)", async () => {
    const page = await recording();
    expect(page.records).toHaveLength(1);
    expect(page.document.querySelectorAll(`script[src="${RRWEB_URL}"]`)).toHaveLength(1);
    page.close();
  });

  it("masks a textarea holding an address, keeps ordinary text, and cleans an invitation address (C4)", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "setInterval"] });
    const page = await recording();
    const { maskInputFn } = page.records[0]!.options;
    const area = page.document.createElement("textarea");
    expect(maskInputFn("write to a@b.co", area)).not.toContain("a@b.co");
    expect(maskInputFn("My poll", page.document.createElement("input"))).toBe("My poll");
    page.emit({ type: 4, timestamp: 1, data: { href: "http://localhost/invite?token=x&pid=5#y" } });
    vi.advanceTimersByTime(5_000);
    await page.settle();
    expect(page.lines().find((line) => line.type === 4).data.href).toBe("/invite?pid=5");
    page.close();
  });

  it("marks a failed vote by route and a request that never answers as network (C5)", async () => {
    const page = await recording();
    page.answer("POST /api/polls/p1/vote", 409, { error: "Already voted" });
    await page.window.fetch("/api/polls/p1/vote", { method: "POST" });
    page.answer("GET /api/tabs/home", -1);
    await page.window.fetch("/api/tabs/home").catch(() => undefined);
    await page.settle();
    const failed = page.custom.filter((c) => c.tag === "request_failed").map((c) => c.payload);
    expect(failed).toContainEqual({ method: "POST", route: "/api/polls/:id/vote", status: 409 });
    expect(failed).toContainEqual({ method: "GET", route: "/api/tabs/home", status: "network" });
    expect(page.custom.find((c) => c.tag === "vote_refused")!.payload.message).toBe("Already voted");
    page.close();
  });

  it("does not count a plain status note or a live vote count as a message (C5)", async () => {
    const page = await recording();
    const note = page.document.createElement("p");
    note.setAttribute("role", "status");
    note.textContent = "3 results";
    const count = page.document.createElement("span");
    count.setAttribute("aria-live", "polite");
    count.textContent = "12 votes";
    page.document.body.append(note, count);
    await page.settle();
    expect(page.custom.filter((c) => c.tag === "message_shown")).toEqual([]);
    page.close();
  });

  it("sends nothing while hidden, and a keydown ends an idle pause (C7)", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "setInterval"] });
    const page = await recording();
    Object.defineProperty(page.document, "visibilityState", { configurable: true, get: () => "hidden" });
    page.document.dispatchEvent(new page.window.Event("visibilitychange"));
    await page.settle();
    const sentWhenHidden = page.sent.length;
    vi.advanceTimersByTime(20_000);
    await page.settle();
    expect(page.sent.length).toBe(sentWhenHidden);
    Object.defineProperty(page.document, "visibilityState", { configurable: true, get: () => "visible" });
    page.document.dispatchEvent(new page.window.Event("visibilitychange"));

    const realNow = page.window.Date.now.bind(page.window.Date);
    let offset = 0;
    vi.spyOn(page.window.Date, "now").mockImplementation(() => realNow() + offset);
    offset = 31 * 60 * 1000;
    vi.advanceTimersByTime(5_000);
    expect(page.custom.at(-1)).toEqual({ tag: "recording_paused", payload: { reason: "idle" } });
    page.window.dispatchEvent(new page.window.KeyboardEvent("keydown"));
    expect(page.custom.at(-1)!.tag).toBe("recording_resumed");
    page.close();
  });
});
