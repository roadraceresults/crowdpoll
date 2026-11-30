/**
 * One poll card mounted by hand on the stubbed home page: no server, the poll detail given directly.
 */
import { openStubbedHome, type StubbedHome } from "./single-column-page.js";

export interface Detail {
  title: string;
  subtitle: string;
  notesPreviewHtml: string;
  choiceMode: string;
  voteMutability: string;
  pollVisibility: string;
  pollSharingMode: string | null;
  pollState: string;
  startAt: string | null;
  endAt: string | null;
  ownPoll: boolean;
  canVote?: boolean;
  voteBlockedReason?: string;
  notPublished?: boolean;
  totalVoted: number;
  myChoiceIds: string[];
  choices: Array<{ id: string; label: string; position: number; pct: number; count: number }>;
  contentVersion: number;
  countsVersion: number;
}

export interface Card {
  applyPoll(detail: Detail): void;
  setMaximized(on: boolean, how?: { choices?: string }): void;
  showVoteFace(choiceId?: string): void;
  hasUnsavedChoices(): boolean;
  confirmLeave(): Promise<boolean>;
  element: HTMLElement;
}

export interface VoteStub {
  calls: string[][];
  result: { ok: boolean; error?: string; outcome?: { status: string; nextRefreshMs?: number } };
}

/** `count` choices whose shares fall from the first to the last, so the poll's own order is the share order. */
export function detail(count: number, overrides: Partial<Detail> = {}): Detail {
  return {
    title: `Poll of ${count}`,
    subtitle: "A subtitle",
    notesPreviewHtml: "",
    choiceMode: "Single-Choice Poll",
    voteMutability: "Dynamic-Vote Poll",
    pollVisibility: "Public Poll",
    pollSharingMode: null,
    pollState: "OPEN",
    startAt: null,
    endAt: null,
    ownPoll: false,
    totalVoted: 100,
    myChoiceIds: [],
    choices: Array.from({ length: count }, (_, i) => ({ id: `c${i + 1}`, label: `Choice ${i + 1}`, position: i, pct: Math.max(0, 30 - 2 * i), count: Math.max(0, 30 - 2 * i) })),
    contentVersion: 1,
    countsVersion: 1,
    ...overrides
  };
}

export interface MountOptions {
  phoneLayout?: boolean;
  signedIn?: boolean;
  touchOnly?: boolean;
}

export async function mountCard(poll: Detail, options: MountOptions = {}) {
  const home: StubbedHome = await openStubbedHome({
    scripts: ["discardDialog.js", "pollCard.js"],
    phone: false,
    phoneLayout: options.phoneLayout ?? false,
    beforeScripts: (window) => {
      if (!options.touchOnly) return;
      const base = window.matchMedia.bind(window);
      window.matchMedia = ((query: string) => {
        if (query === "(pointer: coarse)") return { matches: true, media: query, addEventListener: () => {}, removeEventListener: () => {} };
        if (query === "(any-pointer: fine)") return { matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {} };
        return base(query);
      }) as typeof window.matchMedia;
    }
  });
  const vote: VoteStub = { calls: [], result: { ok: true, outcome: { status: "recorded", nextRefreshMs: 0 } } };
  (home.window as unknown as { VoteClient: object }).VoteClient = {
    QUEUED_NOTICE: "Your vote is queued.",
    canVote: () => true,
    submit: async (_pid: string, ids: string[]) => {
      vote.calls.push(ids);
      return vote.result;
    }
  };
  const maximizeCalls: Array<[string, unknown?]> = [];
  const minimizeCalls: string[] = [];
  const voted: string[] = [];
  const grid = home.document.querySelector('.tab-panel[data-panel="trending"] .card-grid')!;
  const card = (home.window as unknown as { PollCard: { mount(el: Element, pid: string, opts: object): Card } }).PollCard.mount(grid, "pid-1", {
    isSignedIn: () => options.signedIn ?? true,
    choiceBounds: { minChoices: 2, maxChoices: 50, choiceLabelMax: 35 },
    onMaximize: (pid: string, how?: unknown) => maximizeCalls.push(how === undefined ? [pid] : [pid, how]),
    onMinimize: (pid: string) => minimizeCalls.push(pid),
    onVoted: (pid: string) => voted.push(pid)
  });
  card.applyPoll(poll);
  await home.settle();
  const el = card.element;
  const view = {
    home,
    card,
    el,
    vote,
    maximizeCalls,
    minimizeCalls,
    voted,
    resultRows: () => Array.from(el.querySelectorAll<HTMLElement>(".results-list > .result-row")),
    voteRows: () => Array.from(el.querySelectorAll<HTMLElement>(".voting-list > .vote-row")),
    selectedLabels: () => Array.from(el.querySelectorAll(".voting-list > .vote-row.is-selected .vote-label")).map((label) => label.textContent),
    isFlipped: () => el.querySelector(".card-flip")!.classList.contains("is-flipped"),
    submit: () => el.querySelector<HTMLButtonElement>(".submit-vote-btn")!,
    dialog: () => home.document.querySelector<HTMLElement>(".modal[role=alertdialog]"),
    dialogAction: (label: string) => Array.from(home.document.querySelectorAll<HTMLButtonElement>(".modal .modal-action")).find((b) => b.textContent === label) ?? null,
    click: async (target: string | Element | null) => {
      const element = typeof target === "string" ? el.querySelector<HTMLElement>(target) : (target as HTMLElement | null);
      if (!element) throw new Error(`Nothing matches ${String(target)}`);
      element.click();
      await home.settle();
    },
    key: async (target: Element, key: string) => {
      target.dispatchEvent(new home.window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      await home.settle();
    }
  };
  return view;
}

export type MountedCard = Awaited<ReturnType<typeof mountCard>>;
