import { describe, expect, it, vi } from "vitest";
import { groupSittings, joinVisit, keysToDelete, playerPage, testerLabel, type VisitSummary } from "../devScripts/recordings.js";
import { emailDigest } from "../src/testRecording/activation.js";

const at = (time: string) => new Date(`2026-12-18T${time}:00.000Z`);

function visit(account: string, id: string, start: string, last: string): VisitSummary {
  return { account, visit: id, startedAt: at(start), lastBatchAt: at(last), keys: [`recordings/${account}/${id}/000000.jsonl`] };
}

describe("testerLabel", () => {
  it("names the address whose digest matches, else the account id", () => {
    const addresses = ["first@example.org", "Second@Example.org"];
    expect(testerLabel(emailDigest("second@example.org"), addresses, "acc-2")).toBe("Second@Example.org");
    expect(testerLabel(emailDigest("nobody@example.org"), addresses, "acc-9")).toBe("acc-9");
    expect(testerLabel("", addresses, "acc-3")).toBe("acc-3");
  });
});

describe("groupSittings", () => {
  it("starts a new sitting 30 minutes or more after the previous visit's last batch", () => {
    const sittings = groupSittings([visit("a", "v3", "11:30", "11:35"), visit("a", "v1", "10:00", "10:04"), visit("a", "v2", "10:20", "10:25")]);
    expect(sittings.map((s) => s.visits.map((v) => v.visit))).toEqual([["v1", "v2"], ["v3"]]);
  });

  it("never puts two accounts in one sitting", () => {
    const sittings = groupSittings([visit("a", "v1", "10:00", "10:04"), visit("b", "v2", "10:01", "10:05")]);
    expect(sittings).toHaveLength(2);
    expect(sittings.every((s) => new Set(s.visits.map((v) => v.account)).size === 1)).toBe(true);
  });
});

describe("joinVisit", () => {
  const context = JSON.stringify({ type: "context", account: "a", emailDigest: "d", visit: "v1", startedAt: "2026-12-18T10:00:00.000Z", page: "/" });
  const event = (n: number) => JSON.stringify({ type: 3, timestamp: n, data: {} });

  it("orders the parts by sequence, not by listing order, and separates the context line", () => {
    const joined = joinVisit([
      { key: "recordings/a/v1/000002.jsonl", body: `${event(3)}\n` },
      { key: "recordings/a/v1/000000.jsonl", body: `${context}\n${event(1)}\n` },
      { key: "recordings/a/v1/000001.jsonl", body: `${event(2)}\n` }
    ]);
    expect(joined.context).toMatchObject({ type: "context", visit: "v1" });
    expect(joined.events.map((e) => e.timestamp)).toEqual([1, 2, 3]);
  });

  it("skips a part that is not valid JSONL, with a warning naming its key", () => {
    const warn = vi.fn();
    const joined = joinVisit(
      [
        { key: "recordings/a/v1/000000.jsonl", body: `${context}\n${event(1)}\n` },
        { key: "recordings/a/v1/000001.jsonl", body: "{broken\n" },
        { key: "recordings/a/v1/000002.jsonl", body: `${event(3)}\n` }
      ],
      warn
    );
    expect(joined.events.map((e) => e.timestamp)).toEqual([1, 3]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("recordings/a/v1/000001.jsonl"));
  });
});

describe("playerPage", () => {
  it("loads nothing from another site and lists each named moment with its offset", () => {
    const html = playerPage({
      label: "tester@example.org",
      visits: [
        {
          context: { type: "context", page: "/", visit: "v1" },
          events: [
            { type: 4, timestamp: 1_000, data: {} },
            { type: 5, timestamp: 4_500, data: { tag: "vote_accepted", payload: { pid: "p1" } } },
            { type: 5, timestamp: 61_000, data: { tag: "message_shown", payload: { text: "</script><b>x" } } }
          ]
        }
      ]
    });
    expect(html).not.toMatch(/<script[^>]+src="https?:/);
    expect(html).not.toMatch(/<link[^>]+href="https?:/);
    expect(html).toContain("vote_accepted");
    expect(html).toContain("0:03");
    expect(html).toContain("message_shown");
    expect(html).toContain("1:00");
    expect(html).not.toContain("</script><b>");
  });
});

describe("keysToDelete (R14)", () => {
  const keys = [
    "recordings/acc-1/v1/000000.jsonl",
    "recordings/acc-1/v2/000000.jsonl",
    "recordings/acc-2/v3/000000.jsonl",
    "player/index.html"
  ];
  const digests = new Map([
    ["acc-1", emailDigest("one@example.org")],
    ["acc-2", emailDigest("two@example.org")]
  ]);

  it("selects the keys of the account whose digest matches the address", () => {
    expect(keysToDelete({ tester: "One@Example.org" }, keys, digests)).toEqual(keys.slice(0, 2));
    expect(keysToDelete({ tester: "nobody@example.org" }, keys, digests)).toEqual([]);
  });

  it("selects every key under recordings/ for --all", () => {
    expect(keysToDelete({ all: true }, keys, new Map())).toEqual(keys.slice(0, 3));
  });
});
