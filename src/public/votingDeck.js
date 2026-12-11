/*
  The voting deck: the polls of one tab that the viewer may still vote in, shown as a stack. The top of the stack is
  an ordinary card; each poll waiting under it is a button showing its title. A vote is the card's own; the deck sends
  the card away a short while after it, or at once when the viewer presses one of the buttons underneath.
*/
(function () {
  "use strict";

  // The wait after a vote, and how long a card takes to leave. The stylesheet takes its animation durations from
  // these, through the custom properties written in open().
  const ADVANCE_MS = 3000;
  const SPIN_MS = 2000;
  const FLIP_MS = 1000;
  const REDUCED_FADE_MS = 200;
  const STACK_SIZE = 4;
  const SINGLE_COLUMN_INSET_PX = 50;
  const SCROLL_GAP_PX = 8;
  const OPEN_FLOAT = ".voting-instruction-float:not([hidden]), .add-own-float:not([hidden])";
  const ACTIVITY = ["pointermove", "pointerdown", "touchstart", "keydown"];
  const LEAVING = { spin: "is-leaving-spin", flip: "is-leaving-flip" };

  let deck = null;

  function detailOf(controller, pid) {
    return window.DeltaClient.toPollDetail(controller.state, pid);
  }

  function hasVote(detail) {
    return Array.isArray(detail.myChoiceIds) && detail.myChoiceIds.length > 0;
  }

  function qualifies(controller, pid) {
    const detail = detailOf(controller, pid);
    if (!detail || detail.pollState !== "OPEN" || detail.notPublished || hasVote(detail)) return false;
    const card = controller.grid && controller.grid.cardOf(pid);
    return card ? card.mayVote() : detail.canVote !== false;
  }

  /* The tab's polls in its order, starting after the given poll and wrapping round, without that poll itself. */
  function listAfter(controller, afterPid) {
    if (!window.DeltaClient || !controller || !controller.state || !Array.isArray(controller.state.order)) return [];
    const order = controller.state.order;
    const at = order.indexOf(afterPid);
    const rotated = at === -1 ? order.slice() : order.slice(at + 1).concat(order.slice(0, at));
    return rotated.filter((pid) => pid !== afterPid && qualifies(controller, pid));
  }

  function wouldHold(controller, afterPid) {
    return listAfter(controller, afterPid).length > 0;
  }

  function part(selector) {
    return deck.el.querySelector(selector);
  }

  function reducedMotion() {
    return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function sharing() {
    return Boolean(window.SharePoll && window.SharePoll.isSharing && window.SharePoll.isSharing());
  }

  function floatOpen() {
    return sharing() || Boolean(deck.card && deck.card.element.querySelector(OPEN_FLOAT));
  }

  function cancelAdvance() {
    clearTimeout(deck.timer);
    deck.timer = null;
    deck.advancing = false;
  }

  function arm() {
    clearTimeout(deck.timer);
    deck.timer = setTimeout(() => {
      if (!deck) return;
      deck.timer = null;
      if (!deck.advancing || floatOpen()) return;
      leave("spin");
    }, ADVANCE_MS);
  }

  function onActivity() {
    if (deck && deck.advancing) arm();
  }

  /* An open panel, or the share sheet, holds the advance; it starts over when that closes. */
  function onCardChange() {
    if (deck && deck.advancing && deck.timer === null && !floatOpen()) arm();
  }

  function dropCard() {
    cancelAdvance();
    if (deck.watcher) deck.watcher.disconnect();
    deck.watcher = null;
    if (deck.card) deck.card.unmount();
    deck.card = null;
  }

  /* The page applies the outcome whether or not the deck is still on that poll, or open at all. */
  function onVoted(options, pid, outcome) {
    if (options.onVoted) options.onVoted(pid, outcome);
    if (!deck || !deck.card || deck.card.pid !== pid) return;
    deck.voted = outcome.myChoiceIds.length > 0;
    const undone = deck.undone;
    deck.undone = false;
    if (deck.leaving) return;
    if (deck.voted && !undone) {
      deck.advancing = true;
      arm();
    } else {
      cancelAdvance();
    }
  }

  function onVoteUndone() {
    if (!deck) return;
    deck.undone = true;
    cancelAdvance();
  }

  // ---- The stack ----

  /* The grid's card width, less a margin where the grid has a single column, so the cards underneath show beside it. */
  function deckCardWidth(columnWidth, columns) {
    return columns === 1 ? columnWidth - SINGLE_COLUMN_INSET_PX : columnWidth;
  }

  /* The ruler is laid out by the grid's own rule; its one cell is as wide as a card of the hidden grid would be. */
  function syncWidth() {
    if (!deck) return;
    const ruler = part(".deck-ruler");
    const cell = ruler && ruler.firstElementChild;
    if (!cell) return;
    const width = cell.getBoundingClientRect().width;
    if (!(width > 0)) return;
    const columns = getComputedStyle(ruler).gridTemplateColumns.split(" ").filter(Boolean).length;
    deck.el.style.setProperty("--deck-card-width", deckCardWidth(width, columns) + "px");
  }

  function underSignature(pids) {
    const controller = deck.options.controller;
    return pids.map((pid) => pid + "\n" + ((detailOf(controller, pid) || {}).title || "")).join("\n\n");
  }

  function renderStack() {
    const stack = part(".deck-stack");
    const controller = deck.options.controller;
    const pids = deck.queue.slice(1, STACK_SIZE);
    stack.querySelectorAll(":scope > .deck-under").forEach((button) => button.remove());
    pids.forEach((pid) => {
      const title = (detailOf(controller, pid) || {}).title || "";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "deck-under";
      button.dataset.pid = pid;
      button.setAttribute("aria-label", "Skip to: " + title);
      const text = document.createElement("span");
      text.className = "deck-under-title";
      text.textContent = title;
      button.appendChild(text);
      stack.appendChild(button);
    });
    stack.style.setProperty("--deck-under-count", String(pids.length));
    deck.shownUnder = underSignature(pids);
  }

  /* Mounts the first poll of the queue that the tab still holds. False when none is left. */
  function show() {
    const controller = deck.options.controller;
    dropCard();
    deck.queue = deck.queue.filter((pid) => detailOf(controller, pid));
    if (deck.queue.length === 0) {
      renderStack();
      return false;
    }
    const pid = deck.queue[0];
    const detail = detailOf(controller, pid);
    const card = window.PollCard.mount(
      part(".deck-card"),
      pid,
      Object.assign({}, deck.options.cardOpts, {
        deck: true,
        voteMessageMs: ADVANCE_MS,
        onVoted: onVoted.bind(null, deck.options),
        onVoteUndone: onVoteUndone,
        voteMessageActions: () => [],
        onMaximize: (shown) => {
          if (deck && deck.options.onFullView) deck.options.onFullView(shown);
        },
        onMinimize: () => {}
      })
    );
    card.applyPoll(detail);
    deck.card = card;
    deck.voted = hasVote(detail);
    ACTIVITY.forEach((type) => card.element.addEventListener(type, onActivity, { passive: true }));
    if (typeof MutationObserver === "function") {
      deck.watcher = new MutationObserver(onCardChange);
      deck.watcher.observe(card.element, { subtree: true, attributes: true, attributeFilter: ["hidden"] });
    }
    renderStack();
    if (deck.options.onChange) deck.options.onChange();
    return true;
  }

  function focusCard() {
    if (!deck || !deck.card) return;
    deck.card.element.setAttribute("tabindex", "-1");
    deck.card.element.focus({ preventScroll: true });
  }

  /* A tall card leaves the viewer scrolled down: the new card's title and the strips are brought back into view. */
  function revealStack() {
    const top = part(".deck-stack").getBoundingClientRect().top;
    const chrome = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--fixed-chrome-height")) || 0;
    if (top >= chrome && top <= window.innerHeight) return;
    window.scrollTo({ top: Math.max(0, window.scrollY + top - chrome - SCROLL_GAP_PX), behavior: reducedMotion() ? "auto" : "smooth" });
  }

  // ---- Leaving ----

  function stopLeaving() {
    clearTimeout(deck.leaveTimer);
    deck.leaveTimer = null;
    deck.leaving = false;
    part(".deck-card").classList.remove(LEAVING.spin, LEAVING.flip);
    part(".deck-stack").removeAttribute("inert");
  }

  /*
    The top card goes: a spin for a card that holds the viewer's vote, a flip for one passed over. The animation is
    ended by a timer of the same length, which also runs where nothing is drawn. `nextPid` names the poll that takes
    the top; without it, the next in the queue does.
  */
  function leave(kind, nextPid) {
    if (!deck || deck.leaving || !deck.card) return;
    deck.leaving = true;
    cancelAdvance();
    // The vote's message is outside the stack; its Undo must not reach a card that is on its way out.
    if (window.SharePoll && window.SharePoll.dismiss) window.SharePoll.dismiss(deck.card.element);
    part(".deck-card").classList.add(LEAVING[kind]);
    part(".deck-stack").setAttribute("inert", "");
    const duration = reducedMotion() ? REDUCED_FADE_MS : kind === "spin" ? SPIN_MS : FLIP_MS;
    deck.leaveTimer = setTimeout(() => {
      if (deck) finishLeave(nextPid);
    }, duration);
  }

  function finishLeave(nextPid) {
    const active = document.activeElement;
    const focusElsewhere = Boolean(active) && active !== document.body && !deck.el.contains(active);
    const controller = deck.options.controller;
    dropCard();
    stopLeaving();
    deck.queue.shift();
    if (nextPid && deck.queue.indexOf(nextPid) > 0) {
      deck.queue.splice(deck.queue.indexOf(nextPid), 1);
      deck.queue.unshift(nextPid);
    }
    deck.queue = deck.queue.filter((pid) => qualifies(controller, pid));
    if (!show()) {
      if (deck.options.onLeave) deck.options.onLeave();
      return;
    }
    revealStack();
    if (!focusElsewhere) focusCard();
  }

  /* A press on a waiting poll: the top card is passed over and that poll takes its place. */
  async function passTo(pid) {
    if (!deck || deck.leaving || !deck.card || deck.queue.indexOf(pid) < 1) return;
    const held = deck;
    const card = deck.card;
    if (!(await card.confirmLeave())) return;
    if (deck !== held || deck.hidden || deck.leaving || deck.card !== card) return;
    leave(deck.voted ? "spin" : "flip", pid);
  }

  function open(options) {
    const template = document.getElementById("votingDeckTemplate");
    if (deck || !template || !window.PollCard) return false;
    const queue = listAfter(options.controller, options.afterPid);
    if (queue.length === 0) return false;
    const el = template.content.firstElementChild.cloneNode(true);
    deck = {
      options: options,
      queue: queue,
      el: el,
      card: null,
      timer: null,
      advancing: false,
      undone: false,
      voted: false,
      leaving: false,
      leaveTimer: null,
      watcher: null,
      sizer: null,
      shownUnder: "",
      hidden: false
    };
    el.style.setProperty("--deck-spin-ms", SPIN_MS + "ms");
    el.style.setProperty("--deck-flip-ms", FLIP_MS + "ms");
    el.style.setProperty("--deck-fade-ms", REDUCED_FADE_MS + "ms");
    options.grid.element.hidden = true;
    options.grid.element.after(el);
    part(".deck-stack").addEventListener("click", (event) => {
      const button = event.target.closest("button.deck-under");
      if (button) passTo(button.dataset.pid);
    });
    document.addEventListener("sharepoll:change", onCardChange);
    syncWidth();
    if (typeof ResizeObserver === "function") {
      deck.sizer = new ResizeObserver(syncWidth);
      deck.sizer.observe(part(".deck-ruler"));
    }
    show();
    focusCard();
    return true;
  }

  /* Full view: the deck steps aside and keeps its place. */
  function hide() {
    if (!deck || deck.hidden) return;
    stopLeaving();
    dropCard();
    deck.hidden = true;
    deck.el.hidden = true;
  }

  function resume() {
    if (!deck || !deck.hidden) return;
    deck.hidden = false;
    deck.el.hidden = false;
    deck.options.grid.element.hidden = true;
    syncWidth();
    if (!show()) {
      if (deck.options.onLeave) deck.options.onLeave();
      return;
    }
    // A vote cast in the full view, or just before it opened: the card leaves as after any vote.
    if (deck.voted) {
      deck.advancing = true;
      arm();
    }
    focusCard();
  }

  function close() {
    if (!deck) return;
    const options = deck.options;
    const wasHidden = deck.hidden;
    clearTimeout(deck.leaveTimer);
    dropCard();
    if (deck.sizer) deck.sizer.disconnect();
    document.removeEventListener("sharepoll:change", onCardChange);
    deck.el.remove();
    deck = null;
    if (!wasHidden) options.grid.element.hidden = false;
  }

  /*
    The tab's copy of its polls changed (a refresh, a vote applied): the top card follows its poll, and a waiting poll
    that can no longer be voted in leaves the queue. The top card is never taken away by a refresh.
  */
  function refresh(pid) {
    if (!deck) return;
    const controller = deck.options.controller;
    if (deck.card && !deck.leaving && (!pid || deck.card.pid === pid)) {
      const detail = detailOf(controller, deck.card.pid);
      if (detail) deck.card.applyPoll(detail);
    }
    if (pid && deck.queue.indexOf(pid) < 1) return;
    deck.queue = deck.queue.filter((waiting, at) => at === 0 || qualifies(controller, waiting));
    if (deck.hidden || deck.leaving) return;
    if (underSignature(deck.queue.slice(1, STACK_SIZE)) !== deck.shownUnder) renderStack();
  }

  window.VotingDeck = {
    wouldHold: wouldHold,
    open: open,
    close: close,
    hide: hide,
    resume: resume,
    refresh: refresh,
    isOpen: () => Boolean(deck),
    isShown: () => Boolean(deck) && !deck.hidden,
    card: () => (deck ? deck.card : null),
    deckCardWidth: deckCardWidth
  };
})();
