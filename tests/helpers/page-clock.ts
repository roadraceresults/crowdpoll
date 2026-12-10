/**
 * A clock a test moves by hand, for one jsdom window: `Date.now`, `setTimeout` and `clearTimeout` of the page's
 * scripts follow it. Install it in `beforeScripts`, before any script reads the time.
 */
import type { JSDOM } from "jsdom";

export interface PageClock {
  now(): number;
  /** Moves the clock on, running each timer that falls due at its own time and letting promises settle after each. */
  advance(ms: number): Promise<void>;
}

const settle = () => new Promise<void>((resolve) => setImmediate(resolve));

export function installClock(window: JSDOM["window"]): PageClock {
  let now = 1_700_000_000_000;
  let lastId = 0;
  const timers = new Map<number, { at: number; run: () => void }>();
  window.Date.now = () => now;
  window.setTimeout = ((run: () => void, ms = 0) => {
    lastId += 1;
    timers.set(lastId, { at: now + Math.max(0, Number(ms) || 0), run });
    return lastId;
  }) as unknown as typeof window.setTimeout;
  window.clearTimeout = ((id: number) => {
    timers.delete(id);
  }) as unknown as typeof window.clearTimeout;

  function nextDue(until: number): number | null {
    let found: number | null = null;
    timers.forEach((timer, id) => {
      if (timer.at <= until && (found === null || timer.at < timers.get(found)!.at)) found = id;
    });
    return found;
  }

  return {
    now: () => now,
    async advance(ms) {
      const until = now + ms;
      await settle();
      for (let id = nextDue(until); id !== null; id = nextDue(until)) {
        const timer = timers.get(id)!;
        timers.delete(id);
        now = Math.max(now, timer.at);
        timer.run();
        await settle();
      }
      now = until;
      await settle();
    }
  };
}
