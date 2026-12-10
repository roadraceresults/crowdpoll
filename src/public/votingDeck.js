/*
  The voting deck: the polls of one tab that the viewer may still vote in, shown one ordinary card at a time. A vote
  is the card's own; the deck only moves on to the next poll a short while after it.
*/
(function () {
  "use strict";

  const ADVANCE_MS = 3000;
  const OPEN_FLOAT = ".voting-instruction-float:not([hidden]), .add-own-float:not([hidden])";
  const ACTIVITY = ["pointermove", "pointerdown", "touchstart", "keydown"];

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

  function floatOpen() {
    return Boolean(deck.card && deck.card.element.querySelector(OPEN_FLOAT));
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
      next();
    }, ADVANCE_MS);
  }

  function onActivity() {
    if (deck && deck.advancing) arm();
  }

  /* An open panel holds the advance; it starts over when the panel closes. */
  function onCardChange() {
    if (deck && deck.advancing && deck.timer === null && !floatOpen()) arm();
  }

  function syncSkip() {
    part(".deck-skip").textContent = deck.voted ? "Next" : "Skip";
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
    syncSkip();
    const undone = deck.undone;
    deck.undone = false;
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

  function show() {
    const controller = deck.options.controller;
    const hadFocus = deck.el.contains(document.activeElement);
    dropCard();
    let detail = null;
    while (deck.position < deck.pids.length && !(detail = detailOf(controller, deck.pids[deck.position]))) deck.position++;
    const ended = !detail;
    part(".deck-card").hidden = ended;
    part(".deck-actions").hidden = ended;
    part(".deck-end").hidden = !ended;
    if (ended) {
      if (hadFocus) part(".deck-back").focus();
    } else {
      const pid = deck.pids[deck.position];
      const holder = part(".deck-card");
      const card = window.PollCard.mount(
        holder,
        pid,
        Object.assign({}, deck.options.cardOpts, {
          deck: true,
          onVoted: onVoted.bind(null, deck.options),
          onVoteUndone: onVoteUndone,
          voteMessageActions: () => [],
          onMaximize: () => {},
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
      syncSkip();
      if (hadFocus) part(".deck-skip").focus();
    }
    if (deck.options.onChange) deck.options.onChange();
  }

  function next() {
    deck.position++;
    show();
  }

  function open(options) {
    const template = document.getElementById("votingDeckTemplate");
    if (deck || !template || !window.PollCard) return false;
    const pids = listAfter(options.controller, options.afterPid);
    if (pids.length === 0) return false;
    const el = template.content.firstElementChild.cloneNode(true);
    deck = { options: options, pids: pids, position: 0, el: el, card: null, timer: null, advancing: false, undone: false, voted: false, watcher: null, hidden: false };
    options.grid.element.hidden = true;
    options.grid.element.after(el);
    part(".deck-skip").addEventListener("click", next);
    part(".deck-full-view").addEventListener("click", () => {
      if (deck.card && deck.options.onFullView) deck.options.onFullView(deck.card.pid);
    });
    part(".deck-back").addEventListener("click", () => {
      if (deck.options.onLeave) deck.options.onLeave();
    });
    show();
    part(".deck-skip").focus({ preventScroll: true });
    return true;
  }

  /* Full view: the deck steps aside and keeps its place. */
  function hide() {
    if (!deck || deck.hidden) return;
    dropCard();
    deck.hidden = true;
    deck.el.hidden = true;
  }

  function resume() {
    if (!deck || !deck.hidden) return;
    deck.hidden = false;
    deck.el.hidden = false;
    deck.options.grid.element.hidden = true;
    show();
    part(deck.card ? ".deck-full-view" : ".deck-back").focus({ preventScroll: true });
  }

  function close() {
    if (!deck) return;
    const options = deck.options;
    const wasHidden = deck.hidden;
    dropCard();
    deck.el.remove();
    deck = null;
    if (!wasHidden) options.grid.element.hidden = false;
  }

  /* The tab's copy of the poll shown changed (a refresh, a vote applied): the deck's card follows it. */
  function refresh(pid) {
    if (!deck || !deck.card || (pid && deck.card.pid !== pid)) return;
    const detail = detailOf(deck.options.controller, deck.card.pid);
    if (detail) deck.card.applyPoll(detail);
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
    card: () => (deck ? deck.card : null)
  };
})();
