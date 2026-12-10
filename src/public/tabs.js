/*
  TABS — the nine-tab home page. Each tab holds its own copy of what it last
  received and re-renders that copy on a click; a request leaves only when the
  copy is older than the manual floor, when nothing is held, when Refresh is
  pressed while the kind's burst allowance has a token, or when the user's own
  bookmark changed what a personal tab lists (then at the first allowed moment).
  Every response's nextRefreshMs sets the kind's refill interval; 429 and 503
  empty the allowance for retryAfterMs and show nothing.
*/
(function () {
  "use strict";

  const PERSONAL_TABS = ["home", "your-polls", "shared-with-you", "your-votes", "watching", "live"];
  const TAB_NAMES = ["home", "your-polls", "shared-with-you", "your-votes", "trending", "newest", "watching", "live", "search"];
  const controllers = {};
  const nextAllowedAt = {};
  let activeTab = "trending";
  let config = null;
  let configLoaded = null;

  const tabBar = () => document.getElementById("tabBar");
  const refreshBtn = () => document.getElementById("refreshBtn");
  const panelOf = (name) => document.querySelector('.tab-panel[data-panel="' + name + '"]');
  const isSignedIn = () => Boolean(window.Session && window.Session.getSession());
  // ENV_LIVE_RESULTS: off by default, and then no tab, card control or address leads to Live Results.
  const liveResultsOn = () => Boolean(config && config.liveResultsEnabled);

  window.M3Ripple?.add(".tab-notice-close, .modal .modal-ok");

  async function loadConfig() {
    if (!configLoaded) {
      const source = window.SiteConfig || fetch("/api/config").then((res) => (res.ok ? res.json() : null));
      configLoaded = Promise.resolve(source)
        .catch(() => null)
        .then((body) => {
          config = body || {};
          config.floors = config.floors || { live: 2000, refresh: 5000, search: 2000, vote: 2000 };
          return config;
        });
    }
    return configLoaded;
  }

  function manualFloorMs() {
    return (config && config.floors && config.floors.refresh) || 5000;
  }

  // ---- Notices ----

  let noticeTimer = null;
  function notice(text, ms) {
    const el = document.getElementById("tabNotice");
    if (!el) return;
    clearTimeout(noticeTimer);
    if (!text) {
      hideNotice(el);
      return;
    }
    el.replaceChildren(document.createTextNode(text));
    if (!ms) el.appendChild(noticeCloseButton(el));
    el.hidden = false;
    if (ms) noticeTimer = setTimeout(() => hideNotice(el), ms);
  }

  function hideNotice(el) {
    const focusWasInside = el.contains(document.activeElement);
    el.hidden = true;
    if (focusWasInside && refreshBtn()) refreshBtn().focus();
  }

  function noticeCloseButton(el) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tab-notice-close";
    button.setAttribute("aria-label", "Close");
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
    button.addEventListener("click", () => {
      clearTimeout(noticeTimer);
      hideNotice(el);
    });
    return button;
  }

  /* FIX027: a modal message with one OK button, for what a passing notice would
     undersell. OK, Escape and a click on the backdrop dismiss it; focus goes to
     the button and returns to where it was. */
  function modal(text) {
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    const box = document.createElement("div");
    box.className = "modal";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.innerHTML = '<p class="modal-text"></p><div class="modal-actions"><button type="button" class="tab-refresh modal-ok">OK</button></div>';
    box.querySelector(".modal-text").textContent = text;
    box.querySelector(".modal-text").id = "modal-text";
    box.setAttribute("aria-labelledby", "modal-text");
    backdrop.appendChild(box);
    const before = document.activeElement;
    function close() {
      document.removeEventListener("keydown", onKey);
      backdrop.remove();
      if (before && before.focus) before.focus();
    }
    function onKey(event) {
      if (event.key === "Escape") close();
      if (event.key === "Tab") {
        event.preventDefault();
        box.querySelector(".modal-ok").focus();
      }
    }
    box.querySelector(".modal-ok").addEventListener("click", close);
    backdrop.addEventListener("click", (event) => { if (event.target === backdrop) close(); });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(backdrop);
    box.querySelector(".modal-ok").focus();
  }

  // A logged-in user without the View Polls grant sees no poll cards anywhere, only this.
  // The grants come from /api/me: a rendering hint; the routes that know the user refuse too.
  const NO_VIEW_MESSAGE = "You do not have permission to view polls.";

  function viewerBarred() {
    const me = window.Session && window.Session.getSession();
    const granted = me && Array.isArray(me.permissions) ? me.permissions : null;
    if (!granted) return false;
    return !granted.includes("Administrator") && !granted.includes("View Polls");
  }

  const EMPTY_LINES = {
    home: "Nothing here yet. Polls shared with you, your polls, your votes, the polls you follow and trending polls will appear here.",
    "your-polls": "You have not created any polls yet.",
    "shared-with-you": "Nothing has been shared with you yet.",
    "your-votes": "You have not voted in any polls yet.",
    watching: "You are not following any polls yet."
  };

  function emptyLine(name) {
    return EMPTY_LINES[name] || "Nothing here yet.";
  }

  function offersCreatePoll(name, text) {
    return name === "your-polls" && text === EMPTY_LINES[name] && Boolean(window.Session && window.Session.canCreatePolls());
  }

  // TWEAK86: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. An empty tab shows a card, as the poll
  // cards: the tab's own icon, a headline, the line (.tab-empty, unchanged) and, where there is one, the next step.
  const EMPTY_TITLES = {
    home: "Nothing here yet",
    "your-polls": "No polls yet",
    "shared-with-you": "Nothing shared yet",
    "your-votes": "No votes yet",
    trending: "No polls yet",
    newest: "No polls yet",
    watching: "Not following any polls",
    live: "No polls yet",
    search: "No matches"
  };
  const SEE_TRENDING_TABS = ["your-votes", "watching"];

  // The line's card, built once around the panel's .tab-empty line.
  function emptyCard(el) {
    if (el.parentNode.classList.contains("tab-empty-card")) return el.parentNode;
    const card = document.createElement("div");
    card.className = "tab-empty-card";
    card.hidden = true;
    el.before(card);
    const icon = document.createElement("span");
    icon.className = "tab-empty-icon";
    icon.setAttribute("aria-hidden", "true");
    const title = document.createElement("h2");
    title.className = "tab-empty-title";
    const action = document.createElement("a");
    action.className = "tab-empty-action";
    action.hidden = true;
    action.addEventListener("click", (event) => {
      if (action.dataset.tab) {
        event.preventDefault();
        select(action.dataset.tab);
      }
    });
    card.append(icon, title, el, action);
    return card;
  }

  function fillEmptyCard(card, name, text) {
    // A line under a full grid (Search's "More results are not shown") stays a plain line.
    const empty = !card.previousElementSibling || !card.previousElementSibling.matches(".card-grid") ||
      card.previousElementSibling.children.length === 0;
    const headline = empty && text !== NO_VIEW_MESSAGE && text !== "More results are not shown. Try more specific words." ? EMPTY_TITLES[name] || "" : "";
    card.classList.toggle("is-plain", !headline);
    const icon = card.querySelector(".tab-empty-icon");
    icon.replaceChildren();
    const tabIcon = headline && document.querySelector('.tab[data-tab="' + name + '"] .tab-icon');
    if (tabIcon) icon.append(tabIcon.cloneNode(true));
    icon.hidden = !tabIcon;
    const title = card.querySelector(".tab-empty-title");
    title.textContent = headline;
    title.hidden = !headline;
    const action = card.querySelector(".tab-empty-action");
    delete action.dataset.tab;
    action.hidden = true;
    if (headline && offersCreatePoll(name, text)) {
      action.href = "/admin";
      action.textContent = "Create Poll";
      action.hidden = false;
    } else if (headline && SEE_TRENDING_TABS.indexOf(name) !== -1 && text === EMPTY_LINES[name]) {
      action.href = "/?tab=trending";
      action.dataset.tab = "trending";
      action.textContent = "See Trending polls";
      action.hidden = false;
    }
  }

  function emptyState(name, text) {
    if (viewerBarred()) text = NO_VIEW_MESSAGE;
    const panel = panelOf(name);
    const el = panel && panel.querySelector(".tab-empty");
    if (!el) return;
    const card = emptyCard(el);
    if (text) {
      el.textContent = text;
      fillEmptyCard(card, name, text);
      el.hidden = false;
      card.hidden = false;
    } else {
      el.hidden = true;
      card.hidden = true;
    }
  }

  // ---- Card grids: one per tab, cards kept mounted across tab switches ----

  let maximized = null;

  function shownMaximizeButton(cardEl) {
    const flipped = cardEl.querySelector(".card-flip").classList.contains("is-flipped");
    return cardEl.querySelector((flipped ? ".card-back" : ".card-front") + " .maximize-btn");
  }

  /*
    A view opened from a card is one step of the browser's history, at the same address, so the
    browser's Back closes it. Every other way of closing it takes that step back.
  */
  let droppingStep = false;
  let addressAfterDrop = "";

  function addressWithPoll(pid) {
    const params = new URLSearchParams(location.search);
    if (pid) params.set("PID", pid);
    else params.delete("PID");
    const query = params.toString();
    return location.pathname + (query ? "?" + query : "") + location.hash;
  }

  function addressWithoutPoll() {
    return addressWithPoll(null);
  }

  function hasMaximizedStep() {
    return Boolean(history.state && history.state.maximizedPid);
  }

  function stateWithoutStep() {
    const state = Object.assign({}, history.state);
    delete state.maximizedPid;
    return state;
  }

  function setMaximizedStep(pid, replace) {
    const state = Object.assign({}, history.state, { maximizedPid: pid });
    if (replace) history.replaceState(state, "", addressWithPoll(pid));
    else history.pushState(state, "", addressWithPoll(pid));
  }

  /* Deferred, so the address a tab change or a search writes in the same turn is carried over to the step left standing. */
  let stepsToDrop = 0;
  function dropSteps(count) {
    stepsToDrop += count;
    if (droppingStep) return;
    droppingStep = true;
    setTimeout(() => {
      addressAfterDrop = maximized ? addressWithPoll(maximized.pid) : addressWithoutPoll();
      const steps = stepsToDrop;
      stepsToDrop = 0;
      if (steps === 1) history.back();
      else history.go(-steps);
    }, 0);
  }

  function dropMaximizedStep() {
    if (droppingStep || !hasMaximizedStep()) return;
    dropSteps(1);
  }

  // ---- The voting deck: one more step of the browser's history, over the tab it was opened on ----

  let deckFullView = false;
  let deckScrollY = 0;

  function deckOpen() {
    return Boolean(window.VotingDeck) && window.VotingDeck.isOpen();
  }

  function hasDeckStep() {
    return Boolean(history.state && history.state.votingDeck);
  }

  function stateWithoutDeck() {
    const state = Object.assign({}, history.state);
    delete state.votingDeck;
    return state;
  }

  function keepVotingOffered(pid) {
    const controller = controllers[activeTab];
    return Boolean(window.VotingDeck) && Boolean(controller) && Boolean(controller.grid) && !deckOpen() && window.VotingDeck.wouldHold(controller, pid);
  }

  function syncKeepVoting() {
    if (maximized && maximized.grid.syncKeepVoting) maximized.grid.syncKeepVoting();
  }

  async function openDeck(afterPid) {
    const name = activeTab;
    const controller = controllers[name];
    if (!keepVotingOffered(afterPid)) return;
    let reuseStep = false;
    if (maximized) {
      const card = maximizedCard();
      if (card && !(await card.confirmLeave())) return;
      if (!maximized || deckOpen() || activeTab !== name) return;
      reuseStep = hasMaximizedStep();
      maximized.grid.restore({ quiet: true, keepStep: true });
    }
    const state = Object.assign(stateWithoutStep(), { votingDeck: true });
    if (reuseStep) history.replaceState(state, "", addressWithoutPoll());
    else history.pushState(state, "", addressWithoutPoll());
    deckScrollY = window.scrollY;
    deckFullView = false;
    const opened = window.VotingDeck.open({
      controller: controller,
      afterPid: afterPid,
      grid: controller.grid,
      cardOpts: controller.grid.cardOptions(),
      onVoted: (pid, outcome) => applyVote(name, pid, outcome),
      onChange: placeHint,
      onFullView: deckFullViewOf,
      onLeave: leaveDeck
    });
    if (!opened) history.back();
  }

  function finishDeck(options = {}) {
    if (!deckOpen()) return;
    window.VotingDeck.close();
    deckFullView = false;
    placeHint();
    syncKeepVoting();
    if (!options.quiet) window.scrollTo(0, deckScrollY);
  }

  function dropDeckStep() {
    if (hasDeckStep()) dropSteps(1);
  }

  async function leaveDeck() {
    const card = window.VotingDeck.card();
    if (card && !(await card.confirmLeave())) return;
    if (!deckOpen()) return;
    if (!hasDeckStep()) finishDeck();
    else if (!window.SiteBack || !window.SiteBack.leave()) history.back();
  }

  async function deckFullViewOf(pid) {
    const controller = controllers[activeTab];
    const card = window.VotingDeck.card();
    if (!controller || !controller.grid || !controller.grid.cardOf(pid)) return;
    if (card && !(await card.confirmLeave())) return;
    if (!window.VotingDeck.isShown()) return;
    deckFullView = true;
    window.VotingDeck.hide();
    controller.grid.maximize(pid, { fromCard: true });
  }

  /* The maximized view the deck opened was closed: the deck shows the same poll again. */
  function resumeDeck(options) {
    if (!deckFullView || !deckOpen() || options.left || options.keepStep) return false;
    deckFullView = false;
    window.VotingDeck.resume();
    return true;
  }

  function followDeckStep() {
    if (hasDeckStep()) {
      if (!deckOpen()) history.replaceState(stateWithoutDeck(), "", location.href);
      return;
    }
    if (!deckOpen()) return;
    const card = window.VotingDeck.card();
    if (card && card.hasUnsavedChoices()) {
      history.pushState(Object.assign({}, history.state, { votingDeck: true }), "", location.href);
      card.confirmLeave().then((leave) => { if (leave) leaveDeck(); });
      return;
    }
    finishDeck();
  }

  // ---- The first-vote hint: on one card at a time, for an account that has never voted ----

  let hintClosed = false;
  let votedThisPage = false;

  function placeHint() {
    const session = window.Session && window.Session.getSession ? window.Session.getSession() : null;
    const wanted = Boolean(session) && session.everVoted === false && !hintClosed && !votedThisPage;
    const deckCard = deckOpen() ? window.VotingDeck.card() : null;
    const grid = controllers[activeTab] && controllers[activeTab].grid;
    let target = null;
    if (wanted) {
      if (deckOpen() && window.VotingDeck.isShown()) target = deckCard;
      else if (maximized) target = maximizedCard();
      else if (grid && grid.cardsInOrder) target = grid.cardsInOrder().find((card) => card.mayVote()) || null;
      if (target && !target.mayVote()) target = null;
    }
    Object.keys(controllers).forEach((name) => {
      const held = controllers[name].grid;
      if (held && held.eachCard) held.eachCard((card) => card.setHint(card === target));
    });
    if (deckCard) deckCard.setHint(deckCard === target);
  }

  function onHistoryStep() {
    if (droppingStep) {
      droppingStep = false;
      history.replaceState(history.state, "", addressAfterDrop);
      return;
    }
    const pid = history.state && history.state.maximizedPid;
    if (!pid) {
      if (maximized) {
        const card = maximizedCard();
        if (card && card.hasUnsavedChoices()) {
          setMaximizedStep(maximized.pid);
          card.confirmLeave().then((leave) => { if (leave) closeMaximized(); });
          return;
        }
        maximized.grid.restore({ viaHistory: true });
      }
      followDeckStep();
      return;
    }
    if (maximized && maximized.pid === pid) return;
    const grid = controllers[activeTab] && controllers[activeTab].grid;
    if (grid && grid.cardOf(pid)) grid.maximize(pid, { viaHistory: true });
    else history.replaceState(stateWithoutStep(), "", addressWithoutPoll());
  }

  /* A tab change or a log-out closes the deck and the maximized view without asking, and takes their steps back. */
  function abandonViews(options) {
    const hadDeck = deckOpen();
    if (hadDeck) finishDeck({ quiet: true });
    closeMaximized(options);
    if (hadDeck) dropDeckStep();
  }

  function closeMaximized(options = {}) {
    if (!maximized) return;
    if (hasMaximizedStep() && !options.quiet && !droppingStep) history.back();
    else maximized.grid.restore(options);
  }

  async function leaveMaximized() {
    const card = maximizedCard();
    if (card && !(await card.confirmLeave())) return;
    closeMaximized();
  }

  // ---- The Submit bar: Back and Submit kept on screen while voting in a maximized card in the phone layout ----

  function maximizedCard() {
    return maximized ? maximized.grid.cardOf(maximized.pid) : null;
  }

  function syncVoteBar() {
    const bar = document.getElementById("voteBar");
    if (!bar) return;
    const card = maximizedCard();
    const shown = Boolean(card) && card.element.querySelector(".card-flip").classList.contains("is-flipped") && window.PollCard.isPhoneLayout();
    bar.hidden = !shown;
    document.documentElement.classList.toggle("vote-bar-shown", shown);
    if (!shown) return;
    const cardSubmit = card.element.querySelector(".submit-vote-btn");
    const submit = bar.querySelector(".vote-bar-submit");
    submit.textContent = cardSubmit.querySelector(".btn-vote-label").textContent;
    submit.disabled = cardSubmit.disabled;
    submit.hidden = cardSubmit.hidden;
    bar.querySelector(".vote-bar-count").textContent = card.element.querySelectorAll(".voting-list > .vote-row.is-selected").length + " selected";
  }

  function clickInMaximizedCard(selector) {
    const card = maximizedCard();
    if (card) card.element.querySelector(selector).click();
  }

  function setBackArrowShown(shown) {
    const bar = document.getElementById("maximizedBack");
    if (bar) bar.hidden = !shown;
  }

  function createGrid(gridEl, cardOpts) {
    const mounted = new Map();
    let lastOrder = [];
    let maximizedPid = null;
    let maximizedEl = null;
    let returnScrollY = 0;
    let retainedDetail = null;
    let graphPid = null;
    let votersShown = null;
    let pinnedPid = null;
    let keptPid = null;
    let linkedPid = null;
    let extraShown = null;
    const opts = Object.assign(
      {
        isSignedIn: isSignedIn,
        // TWEAK22: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. A card's Voting Notes panel asks here for the whole notes.
        loadNotesHtml: (pid) => fetch(isSignedIn() ? "/api/me/polls/" + encodeURIComponent(pid) : "/api/polls/" + encodeURIComponent(pid) + "/card")
          .then((res) => (res.ok ? res.json() : null))
          .then((body) => (body && body.poll && body.poll.notesHtml) || ""),
        onVoted: (pid, outcome) => applyVote(cardOpts.tab, pid, outcome),
        onChoicesAdded: (pid, answer) => applyAddedChoices(cardOpts.tab, pid, answer),
        onLive: (pid) => { if (window.LiveResults) window.LiveResults.addPoll(pid); },
        onBookmark: (pid, bookmarked) => toggleBookmark(pid, bookmarked),
        onMaximize: (pid, how) => maximize(pid, Object.assign({ fromCard: true }, how)),
        onMinimize: () => closeMaximized(),
        onFace: (pid, face) => { syncVoteBar(); followFace(pid, face); },
        onSelection: syncVoteBar,
        voteMessageActions: (pid) => (keepVotingOffered(pid) ? [{ label: "Keep voting", onPress: () => openDeck(pid) }] : []),
        onHintClosed: () => { hintClosed = true; placeHint(); },
        choiceBounds: {
          minChoices: (config && config.minChoices) || 2,
          maxChoices: (config && config.maxChoices) || 50,
          choiceLabelMax: (config && config.choiceLabelMax) || 35
        }
      },
      cardOpts
    );
    if (!liveResultsOn()) opts.showLive = false;

    function render(state, changed) {
      const barred = viewerBarred();
      const order = barred ? [] : state.order;
      lastOrder = order.slice();
      const seen = new Set();
      order.forEach((pid) => {
        const detail = window.DeltaClient.toPollDetail(state, pid);
        if (!detail) return;
        seen.add(pid);
        if (pid === maximizedPid) retainedDetail = null;
        let card = mounted.get(pid);
        if (!card) {
          card = window.PollCard.mount(gridEl, pid, opts);
          mounted.set(pid, card);
          card.applyPoll(detail);
        } else if (!changed || changed.has(pid)) {
          card.applyPoll(detail);
        }
        syncExtras(pid, detail);
        syncLineGraph(pid, card, detail);
        syncVoters(pid, detail);
      });
      Array.from(mounted.keys()).forEach((pid) => {
        if (seen.has(pid)) return;
        if (pid === keptPid && !barred) return;
        if (pid === maximizedPid) {
          if ((opts.retainMaximized || pid === pinnedPid) && !barred) {
            if (!retainedDetail) retainedDetail = mounted.get(pid).detail();
            return;
          }
          restore({ left: true });
        }
        mounted.get(pid).unmount();
        mounted.delete(pid);
      });
      // A card is moved only when its position is wrong: re-appending an element
      // that is already in place takes it out of the document and back, which
      // blurs whatever the visitor had focused.
      const typing = document.activeElement && document.activeElement.classList.contains("add-own-input") && gridEl.contains(document.activeElement)
        ? { input: document.activeElement, start: document.activeElement.selectionStart, end: document.activeElement.selectionEnd }
        : null;
      const kept = keptCard();
      if (kept && gridEl.firstElementChild !== kept.element) gridEl.insertBefore(kept.element, gridEl.firstElementChild);
      const first = kept ? 1 : 0;
      order.filter((pid) => pid !== maximizedPid && pid !== keptPid).forEach((pid, position) => {
        const card = mounted.get(pid);
        if (!card || !card.element) return;
        if (gridEl.children[position + first] !== card.element) {
          gridEl.insertBefore(card.element, gridEl.children[position + first] || null);
        }
      });
      if (typing && typing.input.isConnected && document.activeElement !== typing.input) {
        typing.input.focus({ preventScroll: true });
        typing.input.setSelectionRange(typing.start, typing.end);
      }
      if (barred) emptyState(cardOpts.tab, "");
      if (deckOpen()) window.VotingDeck.refresh();
      placeHint();
      syncKeepVoting();
    }

    /* A linked poll closed on this tab stays first in its grid until the tab's next server answer, whether or not its list holds it. */
    function keptCard() {
      return keptPid && mounted.has(keptPid) ? mounted.get(keptPid) : null;
    }

    function releaseKept() {
      const held = keptPid !== null;
      keptPid = null;
      return held;
    }

    function maximizedView() {
      if (!maximizedEl) {
        const template = document.getElementById("maximizedCardGrid");
        if (!template) return null;
        maximizedEl = template.content.firstElementChild.cloneNode(true);
        maximizedEl.querySelectorAll(".extras-tab").forEach((tab) => {
          // Poll Results and Vote show the card itself (TWEAK131); the others a section of their own.
          const content = maximizedEl.querySelector(".maximized-" + tab.dataset.extra);
          if (content) {
            content.id = "maximized-" + tab.dataset.extra + "-" + cardOpts.tab;
            tab.setAttribute("aria-controls", content.id);
          }
          tab.addEventListener("click", () => showExtra(tab.dataset.extra));
        });
        // TWEAK139: Share and Follow beside the back arrow press the card's own buttons.
        maximizedEl.querySelector(".maximized-share")?.addEventListener("click", () => pressInCard(".share-btn"));
        maximizedEl.querySelector(".maximized-follow")?.addEventListener("click", () => pressInCard(".bookmark-btn"));
        maximizedEl.querySelector(".maximized-keep-voting")?.addEventListener("click", () => { if (maximizedPid !== null) openDeck(maximizedPid); });
        // TWEAK179: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The card's own link leaves, once a
        // changed ballot is settled.
        maximizedEl.querySelector(".maximized-edit")?.addEventListener("click", (event) => {
          if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          pressInCard(".edit-poll-link");
        });
        gridEl.after(maximizedEl);
        if (typeof ResizeObserver === "function") {
          panelWatcher = new ResizeObserver(() => schedulePanels());
          panelWatcher.observe(maximizedEl);
          panelsInOrder().forEach((panel) => panelWatcher.observe(panel));
        }
      }
      return maximizedEl;
    }

    /* TWEAK139: the row on the back arrow's line holds copies of the card's Share and Follow, kept in step with the
       card's own (shown or not, pressed or not, their names), which they press. */
    let actionsWatcher = null;
    function showKeepVoting() {
      const button = maximizedEl && maximizedEl.querySelector(".maximized-keep-voting");
      if (button) button.hidden = maximizedPid === null || !keepVotingOffered(maximizedPid);
    }

    function pressInCard(selector) {
      const card = maximizedPid !== null ? mounted.get(maximizedPid) : null;
      if (!card) return;
      const face = card.isFlipped ? ".card-back " : ".card-front ";
      card.element.querySelector(face + selector)?.click();
    }

    function copyActions(card) {
      const pairs = [[".maximized-edit", ".card-front .edit-poll-link"], [".maximized-share", ".card-front .share-btn"], [".maximized-follow", ".card-front .bookmark-btn"]];
      pairs.forEach(([mine, theirs]) => {
        const copy = maximizedEl.querySelector(mine);
        const source = card && card.element.querySelector(theirs);
        if (!copy) return;
        copy.hidden = !source || source.hidden;
        if (!source) return;
        for (const name of ["aria-label", "title", "aria-pressed", "href"]) {
          const value = source.getAttribute(name);
          if (value === null) copy.removeAttribute(name);
          else copy.setAttribute(name, value);
        }
      });
    }

    function watchActions(card) {
      actionsWatcher?.disconnect();
      actionsWatcher = null;
      copyActions(card);
      if (!card || typeof MutationObserver !== "function") return;
      actionsWatcher = new MutationObserver(() => copyActions(card));
      card.element.querySelectorAll(".card-front .edit-poll-link, .card-front .share-btn, .card-front .bookmark-btn").forEach((button) => {
        actionsWatcher.observe(button, { attributes: true, attributeFilter: ["hidden", "aria-label", "title", "aria-pressed", "href"] });
      });
    }

    /* TWEAK139: while maximized, the Poll Tab Menu sits in the head of the face shown (the ballot's on Vote), so the
       poll's title stays above every tab; closing the view puts it back in the view, after the Share and Follow row. */
    function placeMenu(card) {
      const menu = maximizedEl.querySelector(".extras-tabs");
      if (!menu) return;
      const head = card && card.element.querySelector((extraShown === "vote" ? ".card-back" : ".card-front") + " .poll-title-wrap");
      if (head) {
        if (menu.parentNode !== head) head.appendChild(menu);
        return;
      }
      const actions = maximizedEl.querySelector(".maximized-actions");
      if (actions && menu.previousElementSibling !== actions) actions.after(menu);
    }

    /* TWEAK140: in the phone layout the sections (Voting Trend, Who Voted) show in the card's body, under its
       head, as the bars do on Poll Results; outside it, and once the view closes, the column is back beside the card. */
    function placeSections(card) {
      const right = maximizedEl.querySelector(".maximized-space-right");
      if (!right) return;
      const head = card && window.PollCard.isPhoneLayout() ? card.element.querySelector(".card-front > .poll-title-wrap") : null;
      if (head) {
        if (head.nextElementSibling !== right) head.after(right);
        return;
      }
      const rule = maximizedEl.querySelector(":scope > .col-rule");
      if (rule && rule.nextElementSibling !== right) rule.after(right);
    }

    /* The maximized view's panels, in their order: Voting Instructions, Who voted, the line graph.
       TWEAK22: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The notes panel (and the phone's Articles tab) is gone: the notes open in the card's own panel. */
    const PANEL_ORDER = [".maximized-instruction", ".maximized-voters", ".maximized-graph"];
    let panelsFrame = 0;
    let panelWatcher = null;
    function panelsInOrder() {
      return PANEL_ORDER.map((selector) => maximizedEl.querySelector(selector)).filter(Boolean);
    }

    function schedulePanels() {
      if (panelsFrame || typeof requestAnimationFrame !== "function") return;
      panelsFrame = requestAnimationFrame(() => {
        panelsFrame = 0;
        arrangePanels();
      });
    }

    /* Outside the phone layout a panel moves below the card, across both columns, once 25% or less of the card's height
       would sit beside it (the panel starts in the card's bottom quarter, or below the card); the panels after it follow, in order. Each pass puts every panel back in the right column and measures
       it there, so the result depends only on the card and the panels' heights in that column, never on where they were. */
    function arrangePanels() {
      if (!maximizedEl) return;
      const right = maximizedEl.querySelector(".maximized-space-right");
      const below = maximizedEl.querySelector(".maximized-space-below");
      if (!right || !below) return;
      const panels = panelsInOrder();
      const card = maximizedPid !== null ? mounted.get(maximizedPid) : null;
      const held = document.activeElement;
      placeSections(card && !maximizedEl.hidden ? card : null);
      panels.forEach((panel) => right.appendChild(panel));
      let split = panels.length;
      if (card && !maximizedEl.hidden && !window.PollCard.isPhoneLayout()) {
        const cardBox = card.element.getBoundingClientRect();
        const cardBottom = cardBox.bottom;
        // A right column already wrapped under the card has nothing beside it.
        if (right.getBoundingClientRect().top < cardBottom - 1) {
          split = panels.findIndex((panel) => {
            const box = panel.getBoundingClientRect();
            if (box.height <= 0) return false;
            const cardBeside = Math.min(Math.max(cardBottom - box.top, 0), cardBox.height);
            return cardBeside <= cardBox.height / 4;
          });
          if (split === -1) split = panels.length;
        }
      }
      panels.slice(split).forEach((panel) => below.appendChild(panel));
      if (held && held !== document.activeElement && held.isConnected && typeof held.focus === "function") held.focus({ preventScroll: true });
    }

    function maximize(pid, how = {}) {
      const card = mounted.get(pid);
      if (!card || maximizedPid === pid) return;
      const stepHeld = Boolean(maximized) && hasMaximizedStep();
      if (maximized) maximized.grid.restore({ quiet: true, keepStep: true });
      const view = maximizedView();
      if (!view) return;
      if (pid === keptPid) {
        keptPid = null;
        linkedPid = pid;
        if (lastOrder.indexOf(pid) === -1) {
          pinnedPid = pid;
          retainedDetail = card.detail();
        }
      }
      if (!how.fromCard && !how.viaHistory) linkedPid = pid;
      if (how.fromCard) setMaximizedStep(pid, stepHeld);
      else if (stepHeld && !how.viaHistory) dropMaximizedStep();
      if (!how.fromCard && !how.viaHistory && !document.body.dataset.pollPage) history.replaceState(history.state, "", addressWithPoll(pid));
      // TWEAK131: the Poll Tab Menu opens on Vote when a bar opened the view, and on Poll Results otherwise
      // (Maximize, More choices); TWEAK22 took away the Articles tab the notes line opened.
      extraShown = how.open || (how.face === "vote" ? "vote" : "results");
      returnScrollY = window.scrollY;
      maximizedPid = pid;
      gridEl.hidden = true;
      view.hidden = false;
      setBackArrowShown(true);
      view.insertBefore(card.element, view.querySelector(".col-rule"));
      card.setMaximized(true, { choices: how.choices });
      const top = gridEl.parentNode.getBoundingClientRect().top;
      const fixedChromeHeight = window.FixedChrome ? window.FixedChrome.height() : 0;
      if (top < fixedChromeHeight) window.scrollTo(0, window.scrollY + top - fixedChromeHeight);
      maximized = { grid: api, pid: pid };
      const detail = card.detail();
      if (how.face === "vote") card.showVoteFace(how.choice);
      syncExtras(pid, detail);
      syncLineGraph(pid, card, detail);
      syncVoters(pid, detail);
      syncVoteBar();
      watchActions(card);
      panelWatcher?.observe(card.element);
      arrangePanels();
      shownMaximizeButton(card.element).focus();
      showKeepVoting();
      placeHint();
    }

    /* In the phone layout the extras share a tab bar, one shown at a time, and the Who voted report and the graph are asked for when theirs is first shown. */
    function extraDeferred(extra) {
      return window.PollCard.isPhoneLayout() && extraShown !== extra;
    }

    /* TWEAK131: the Poll Tab Menu. Poll Results and Vote are the card's two faces, the others a section shown alone
       in the card's place. The tab shown is the one asked for while it can be used, else Poll Results; Vote can be
       used while the viewer may open the ballot (or has it open). */
    function syncExtras(pid, detail) {
      if (pid !== maximizedPid || !detail) return;
      const card = mounted.get(pid);
      const has = {
        results: true,
        vote: Boolean(card) && card.gesture !== "tap" && (card.isFlipped || card.mayVote()),
        voters: Boolean(window.WhoVoted?.qualifies?.(detail)),
        graph: Boolean(detail.lineGraphEnabled)
      };
      const tabs = Array.from(maximizedEl.querySelectorAll(".extras-tab"));
      if (!has[extraShown]) extraShown = "results";
      tabs.forEach((tab) => {
        const shown = tab.dataset.extra === extraShown;
        // Where a bar casts the vote there is no ballot to turn to.
        if (tab.dataset.extra === "vote") tab.hidden = Boolean(card) && card.gesture === "tap";
        if (has[tab.dataset.extra]) tab.removeAttribute("aria-disabled");
        else tab.setAttribute("aria-disabled", "true");
        tab.classList.toggle("is-active", shown);
        tab.setAttribute("aria-selected", String(shown));
      });
      maximizedEl.querySelector(".maximized-space-right").dataset.shown = extraShown || "";
      maximizedEl.dataset.shown = extraShown || "";
      placeMenu(card);
      placeSections(card);
    }

    /* Vote turns the card to its ballot, with the flip, from any other tab; Poll Results (or any section) from Vote
       turns it back, once unsaved choices are settled. */
    async function showExtra(extra) {
      const pid = maximizedPid;
      const card = mounted.get(pid);
      const detail = card && card.detail();
      if (!detail || extra === extraShown || maximizedEl.querySelector('.extras-tab[data-extra="' + extra + '"]').getAttribute("aria-disabled") === "true") return;
      if (extraShown === "vote" && !(await card.showResultsFace())) return;
      if (pid !== maximizedPid) return;
      extraShown = extra;
      syncExtras(pid, detail);
      syncLineGraph(pid, card, detail);
      syncVoters(pid, detail);
      if (extra !== "vote") return;
      // The card is shown first, so the flip that follows is seen.
      void card.element.offsetWidth;
      card.openBallot(null);
      if (!card.isFlipped) {
        extraShown = "results";
        syncExtras(pid, detail);
      }
    }

    /* The active tab follows the card's face: a bar, Cast this vote or the ballot's back arrow turn it (TWEAK131). */
    function followFace(pid, face) {
      if (pid !== maximizedPid || !maximizedEl) return;
      const card = mounted.get(pid);
      const detail = card && card.detail();
      if (face === "vote") extraShown = "vote";
      else if (extraShown === "vote") extraShown = "results";
      else return;
      syncExtras(pid, detail);
    }

    // The graph is drawn only while the poll's setting is on. A setting switched on while the
    // card is maximized is picked up on the next content refresh; one switched off stays drawn
    // until the view closes, and its own refresh then shows the results-unavailable note.
    function mountLineGraph(pid, card, detail) {
      graphPid = pid;
      window.PollLineGraph?.mount(maximizedEl.querySelector(".maximized-graph"), {
        pid: pid,
        title: detail.title || "",
        subtitle: detail.subtitle || "",
        card: card
      });
    }

    function syncLineGraph(pid, card, detail) {
      if (pid !== maximizedPid || graphPid === pid || !detail || !detail.lineGraphEnabled || extraDeferred("graph")) return;
      mountLineGraph(pid, card, detail);
    }

    function syncVoters(pid, detail) {
      if (pid !== maximizedPid || !detail || extraDeferred("voters")) return;
      if (votersShown && votersShown.pid === pid && votersShown.countsVersion === detail.countsVersion &&
          votersShown.contentVersion === detail.contentVersion) return;
      votersShown = { pid: pid, countsVersion: detail.countsVersion, contentVersion: detail.contentVersion };
      window.WhoVoted?.show(maximizedEl.querySelector(".maximized-voters"), pid, detail);
    }

    function clearVoters() {
      votersShown = null;
      if (maximizedEl) window.WhoVoted?.hide(maximizedEl.querySelector(".maximized-voters"));
    }

    function restore(options = {}) {
      if (!maximizedPid) return;
      placeMenu(null);
      placeSections(null);
      watchActions(null);
      window.PollLineGraph?.unmount();
      graphPid = null;
      clearVoters();
      const panel = maximizedEl && maximizedEl.querySelector(".maximized-instruction");
      if (panel) { panel.replaceChildren(); panel.hidden = true; }
      const pid = maximizedPid;
      maximizedPid = null;
      arrangePanels();
      maximizedPid = pid;
      const card = mounted.get(pid);
      if (card) panelWatcher?.unobserve(card.element);
      const leftTheTab = Boolean(options.left);
      const linked = pid === linkedPid && !leftTheTab;
      const position = lastOrder.filter((held) => mounted.has(held) && held !== keptPid).indexOf(pid) + (keptCard() ? 1 : 0);
      maximizedPid = null;
      maximized = null;
      gridEl.hidden = false;
      maximizedEl.hidden = true;
      setBackArrowShown(false);
      if (card && retainedDetail && options.left) {
        card.unmount();
        mounted.delete(pid);
      } else if (card && (retainedDetail || linked)) {
        gridEl.insertBefore(card.element, gridEl.firstElementChild);
        card.setMaximized(false);
        keptPid = pid;
      } else if (card) {
        gridEl.insertBefore(card.element, gridEl.children[position] || null);
        card.setMaximized(false);
      }
      retainedDetail = null;
      pinnedPid = null;
      linkedPid = null;
      mounted.forEach((held) => held.render());
      syncVoteBar();
      if (!options.viaHistory && !options.keepStep) dropMaximizedStep();
      if (!hasMaximizedStep()) history.replaceState(history.state, "", addressWithoutPoll());
      if (resumeDeck(options)) return;
      placeHint();
      if (options.quiet) return;
      window.scrollTo(0, returnScrollY);
      if (leftTheTab) setTimeout(focusTabStart, 0);
      else if (card) {
        revealCard(card.element);
        card.replayLift();
        focusCardAfterClose(card);
      }
    }

    /* Scrolls only as far as needed to show the whole card; its scroll-margin keeps it below the fixed header. */
    function revealCard(element) {
      if (element.scrollIntoView) element.scrollIntoView({ block: "nearest" });
    }

    function focusCardAfterClose(card) {
      shownMaximizeButton(card.element).focus();
    }

    function focusTabStart() {
      const held = document.activeElement;
      if (held && held !== document.body && !(maximizedEl && maximizedEl.contains(held))) return;
      const firstCard = gridEl.querySelector(".card-viewport");
      if (firstCard) {
        shownMaximizeButton(firstCard).focus();
        return;
      }
      const line = gridEl.parentNode.querySelector(".tab-empty");
      if (line) {
        line.tabIndex = -1;
        line.focus();
      }
    }

    function patchRetained(pid, patch) {
      if (pid !== maximizedPid || !retainedDetail) return;
      const next = Object.assign({}, retainedDetail);
      if (patch.overlay && "bookmarked" in patch.overlay) next.bookmarked = Boolean(patch.overlay.bookmarked);
      if (patch.outcome) {
        const total = patch.outcome.voteCount;
        next.totalVoted = total;
        next.myChoiceIds = patch.outcome.myChoiceIds || [];
        next.countsVersion = patch.outcome.countsVersion;
        const share = window.DeltaClient.percentDenominator(next.choiceMode, total, patch.outcome.choiceCounts, next.choices);
        next.choices = next.choices.map((choice) => {
          const count = patch.outcome.choiceCounts[choice.id] || 0;
          return Object.assign({}, choice, { count: count, pct: share > 0 ? Math.round((count / share) * 100) : 0 });
        });
      }
      if (patch.added) {
        const held = new Map(next.choices.map((c) => [c.id, c]));
        next.contentVersion = patch.added.contentVersion;
        next.choices = patch.added.choices.map((c) => {
          const known = held.get(c.id);
          return { id: c.id, label: c.label, position: c.position, color: c.color, count: known ? known.count : 0, pct: known ? known.pct : 0 };
        });
      }
      retainedDetail = next;
      mounted.get(pid).applyPoll(next);
      syncExtras(pid, next);
      syncVoters(pid, next);
    }

    /* A poll no list holds, shown maximized: it stays until it is closed, whatever the
       tab's own refreshes list, and is not added to the tab's list. */
    function mountRetained(pid, detail) {
      if (!mounted.has(pid)) {
        const card = window.PollCard.mount(gridEl, pid, opts);
        mounted.set(pid, card);
        card.applyPoll(detail);
        retainedDetail = detail;
        pinnedPid = pid;
      }
      maximize(pid);
    }

    function reapply(state, pid) {
      const card = mounted.get(pid);
      const detail = window.DeltaClient.toPollDetail(state, pid);
      if (!card || !detail) return;
      card.applyPoll(detail);
      syncExtras(pid, detail);
      syncVoters(pid, detail);
      if (deckOpen()) window.VotingDeck.refresh(pid);
    }

    function clear() {
      restore({ quiet: true });
      keptPid = null;
      mounted.forEach((card) => card.unmount());
      mounted.clear();
    }

    const api = {
      render: render,
      reapply: reapply,
      clear: clear,
      size: () => mounted.size,
      cardOf: (pid) => mounted.get(pid) || null,
      maximize: maximize,
      mountRetained: mountRetained,
      restore: restore,
      releaseKept: releaseKept,
      patchRetained: patchRetained,
      element: gridEl,
      cardOptions: () => opts,
      eachCard: (visit) => mounted.forEach((card) => visit(card)),
      cardsInOrder: () => (keptCard() ? [keptPid] : []).concat(lastOrder.filter((pid) => pid !== keptPid)).map((pid) => mounted.get(pid)).filter(Boolean),
      syncKeepVoting: showKeepVoting
    };
    return api;
  }

  // ---- Floors, the burst allowance and the shared response handling ----

  /*
    FIX008: the browser mirrors the server's buckets — one per request kind, of
    bursts[kind] tokens, one back every floor interval (the stretched interval a
    response hands back). A request spends a token when it is sent; a tab may ask
    while a token is left. TRENDING's Refresh is not a dynamic request, but gets
    the same allowance from a bucket of its own. Live Results and votes hold one
    token, which is the plain floor.
  */
  const KIND_OF = { home: "refresh", "your-polls": "refresh", "shared-with-you": "refresh", "your-votes": "refresh", watching: "refresh", "live-membership": "refresh", search: "refresh", live: "live", trending: "trending", newest: "newest" };
  const buckets = {};

  function kindOf(name) {
    return KIND_OF[name] || "refresh";
  }

  function bucketOf(kind) {
    let bucket = buckets[kind];
    if (!bucket) {
      const floorKind = kind === "trending" || kind === "newest" ? "refresh" : kind;
      const capacity = Math.max(1, (config && config.bursts && config.bursts[floorKind]) || 1);
      const intervalMs = (config && config.floors && config.floors[floorKind]) || manualFloorMs();
      bucket = { capacity: capacity, tokens: capacity, at: Date.now(), intervalMs: intervalMs };
      buckets[kind] = bucket;
    }
    return bucket;
  }

  function refill(bucket) {
    const now = Date.now();
    const earned = Math.floor((now - bucket.at) / bucket.intervalMs);
    if (earned > 0) {
      bucket.tokens += earned;
      bucket.at += earned * bucket.intervalMs;
    }
    if (bucket.tokens >= bucket.capacity) {
      bucket.tokens = bucket.capacity;
      bucket.at = now;
    }
  }

  /** Milliseconds until the kind has a token: 0 when it has one now. */
  function tokenWait(kind) {
    const bucket = bucketOf(kind);
    refill(bucket);
    return bucket.tokens >= 1 ? 0 : Math.max(1, bucket.at + bucket.intervalMs - Date.now());
  }

  function spend(kind) {
    const bucket = bucketOf(kind);
    refill(bucket);
    bucket.tokens = Math.max(0, bucket.tokens - 1);
    updateRefreshButton();
  }

  /* The interval a response handed back becomes the bucket's refill interval; when
     the last token has just gone, the refill clock starts at the response. */
  function settle(kind, intervalMs) {
    const bucket = bucketOf(kind);
    if (intervalMs) bucket.intervalMs = intervalMs;
    if (bucket.tokens === 0) bucket.at = Date.now();
    updateRefreshButton();
  }

  /* The server refused: another window spent what this mirror still counted.
     The bucket is emptied and refills only after the wait it named. */
  function drain(kind, waitMs) {
    const bucket = bucketOf(kind);
    bucket.tokens = 0;
    bucket.at = Date.now() + waitMs - bucket.intervalMs;
    updateRefreshButton();
  }

  function jitterMs() {
    return Math.floor(Math.random() * 1000);
  }

  function holdOff(name, ms) {
    nextAllowedAt[name] = Math.max(nextAllowedAt[name] || 0, Date.now() + ms);
    updateRefreshButton();
  }

  function nextAllowedIn(name, kind) {
    return Math.max(0, (nextAllowedAt[name] || 0) - Date.now(), tokenWait(kind || kindOf(name)));
  }

  function canRequest(name, kind) {
    return nextAllowedIn(name, kind) === 0;
  }

  /* How long the active tab's Refresh waits: its floor, and for Trending and
     Newest until a newer copy can exist (`refreshAvailableIn`). */
  function refreshWait() {
    const controller = controllers[activeTab];
    const listing = controller && controller.refreshAvailableIn ? controller.refreshAvailableIn() : 0;
    return Math.max(nextAllowedIn(activeTab), listing);
  }

  /* aria-disabled, not disabled, so the button keeps its tooltip, which counts
     the wait down a second at a time. */
  let refreshButtonTimer = null;
  function updateRefreshButton() {
    const btn = refreshBtn();
    if (!btn) return;
    clearTimeout(refreshButtonTimer);
    refreshButtonTimer = null;
    const controller = controllers[activeTab];
    const wait = controller && controller.refresh ? refreshWait() : 0;
    if (!controller || !controller.refresh || wait > 0) btn.setAttribute("aria-disabled", "true");
    else btn.removeAttribute("aria-disabled");
    btn.title = wait > 0 ? "Refresh available in " + Math.ceil(wait / 1000) + " s" : "Refresh";
    if (wait > 0) refreshButtonTimer = setTimeout(updateRefreshButton, Math.min(wait, 1000) + 10);
  }

  /*
    Runs one dynamic request for a tab, spending a token of its kind (`kind`
    overrides the tab's own, e.g. the Search tab's Refresh is refresh-kind). The
    caller's `onResponse` sees a 200 body or a 304; a 429/503 empties the bucket
    for retryAfterMs (+ jitter on 503) and, when `retry` is given, runs it once
    after that wait if the tab is still the one on screen. Returns true when the
    request was served.
  */
  async function dynamicRequest(name, input, init, onResponse, retry, kind) {
    kind = kind || kindOf(name);
    spend(kind);
    let res;
    try {
      res = await fetch(input, init);
    } catch {
      holdOff(name, manualFloorMs());
      return false;
    }
    if (res.status === 304) {
      settle(kind, null);
      await onResponse(null, res);
      return true;
    }
    if (res.status === 429 || res.status === 503) {
      const body = await res.json().catch(() => ({}));
      const wait = (body.retryAfterMs || manualFloorMs()) + (res.status === 503 ? jitterMs() : 0);
      drain(kind, wait);
      holdOff(name, wait);
      if (retry) setTimeout(() => { if (activeTab === name) retry(); }, wait + 20);
      return false;
    }
    if (res.status === 401) {
      holdOff(name, manualFloorMs());
      if (window.Session) window.Session.refresh();
      return false;
    }
    if (!res.ok) {
      holdOff(name, manualFloorMs());
      await onResponse(null, res);
      return false;
    }
    const body = await res.json();
    settle(kind, body.nextRefreshMs);
    await onResponse(body, res);
    return true;
  }

  // ---- The logged-in overlay for polls a tab holds (FR-019) ----

  /*
    One fetcher per tab that lists polls without their overlay (TRENDING, Search).
    `fetch()` asks /api/me/polls for the held polls that have no entry yet. The call
    is a refresh-kind request and takes the session's manual floor, so it can be
    refused when another request — a bookmark, a tab confirmation, the same call
    from another window — took the floor moments before; a refusal is asked again
    once the wait has passed (FIX06) rather than left until the next Refresh, up
    to a few times. While a retry is pending the pids stay claimed, so a second
    caller sends nothing.
  */
  function createOverlayFetcher(state, gridOf) {
    const MAX_RETRIES = 5;
    let requested = new Set();
    let retryTimer = null;
    let retries = 0;

    function release(pids) {
      pids.forEach((pid) => requested.delete(pid));
    }

    async function fetchOverlay() {
      if (!isSignedIn()) return;
      const missing = state.order.filter((pid) => !state.overlay.has(pid) && !requested.has(pid));
      if (missing.length === 0) return;
      missing.forEach((pid) => requested.add(pid));
      spend("refresh");
      let res;
      try {
        res = await fetch("/api/me/polls?pids=" + encodeURIComponent(missing.join(",")));
      } catch {
        release(missing);
        return;
      }
      if (res.status === 429 || res.status === 503) {
        const body = await res.json().catch(() => ({}));
        const wait = (body.retryAfterMs || manualFloorMs()) + (res.status === 503 ? jitterMs() : 0);
        drain("refresh", wait);
        if (retries >= MAX_RETRIES) {
          release(missing);
          return;
        }
        retries += 1;
        clearTimeout(retryTimer);
        retryTimer = setTimeout(() => {
          retryTimer = null;
          release(missing);
          fetchOverlay();
        }, wait + 20);
        return;
      }
      if (!res.ok) {
        release(missing);
        return;
      }
      retries = 0;
      const body = await res.json();
      settle("refresh", body.nextRefreshMs);
      const grid = gridOf();
      Object.keys(body.overlay || {}).forEach((pid) => {
        window.DeltaClient.setOverlay(state, pid, body.overlay[pid]);
        if (grid) grid.reapply(state, pid);
      });
    }

    return {
      fetch: fetchOverlay,
      reset() {
        clearTimeout(retryTimer);
        retryTimer = null;
        retries = 0;
        requested = new Set();
      }
    };
  }

  // ---- Instance-served tabs with version-keyed deltas ----

  function createDeltaTab(name, url, cardOpts) {
    const state = window.DeltaClient.createTabState();
    const panel = panelOf(name);
    const grid = createGrid(panel.querySelector(".card-grid"), cardOpts);
    let requested = false;
    // Set when what this tab lists may have changed behind its copy — the user's
    // own bookmark, one made in another window, or a return to this window with an
    // old copy: the copy is shown but is confirmed at the first allowed moment.
    let due = false;
    let dueTimer = null;
    // Home only: set once the user acts on one of its cards, so the server keeps the list as it was
    // shown until Home is next opened, and the card the user acted on does not move.
    let keepOrder = false;

    async function request() {
      if (!canRequest(name)) {
        // Nothing held yet, or a change to confirm: ask as soon as the allowance permits.
        if (due || !requested) retryWhenAllowed();
        return;
      }
      const served = await dynamicRequest(
        name,
        url,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(Object.assign(window.DeltaClient.versionsOf(state), keepOrder ? { keepOrder: true } : {}))
        },
        async (body) => {
          const released = grid.releaseKept();
          if (body) {
            const changed = window.DeltaClient.apply(state, body);
            grid.render(state, changed);
          } else {
            state.receivedAt = Date.now();
            if (released) grid.render(state);
          }
          emptyState(name, state.order.length === 0 ? emptyLine(name) : "");
        },
        requested && !due ? null : retryLater
      );
      if (served) {
        requested = true;
        due = false;
      }
    }

    function retryLater() {
      nextAllowedAt[name] = 0;
      request();
    }

    function retryWhenAllowed() {
      clearTimeout(dueTimer);
      dueTimer = setTimeout(() => {
        dueTimer = null;
        if (activeTab === name && (due || !requested)) request();
      }, nextAllowedIn(name) + 20);
    }

    /* Places a card this tab does not yet list at its top, from the copy another
       tab holds, so the user's own bookmark shows at once; the next confirmation
       brings the server's order. */
    function placeFirst(pid, card, counts, overlay) {
      if (state.cards.has(pid)) return;
      state.cards.set(pid, card);
      if (counts) state.counts.set(pid, counts);
      if (overlay) state.overlay.set(pid, overlay);
      state.order.unshift(pid);
      grid.render(state, new Set([pid]));
      emptyState(name, "");
    }

    /* Drops a card from this tab's copy at once; the next confirmation brings it
       back should the server still list it. */
    function remove(pid) {
      if (!state.cards.has(pid)) return;
      state.order = state.order.filter((held) => held !== pid);
      state.cards.delete(pid);
      state.counts.delete(pid);
      state.overlay.delete(pid);
      grid.render(state);
      emptyState(name, state.order.length === 0 ? emptyLine(name) : "");
    }

    return {
      state: state,
      grid: grid,
      guestsAllowed: false,
      async activate() {
        grid.render(state);
        const stale = Date.now() - state.receivedAt > manualFloorMs();
        if (!requested || due || (stale && canRequest(name))) await request();
      },
      refresh: request,
      placeFirst: placeFirst,
      remove: remove,
      markDue() {
        due = true;
        if (activeTab === name) request();
      },
      holdOrder() {
        keepOrder = true;
      },
      releaseOrder() {
        keepOrder = false;
      },
      confirmIfStale() {
        if (requested && Date.now() - state.receivedAt > manualFloorMs()) this.markDue();
      },
      reset() {
        clearTimeout(dueTimer);
        dueTimer = null;
        state.order = [];
        state.cards.clear();
        state.counts.clear();
        state.overlay.clear();
        state.membershipVersion = null;
        state.receivedAt = 0;
        requested = false;
        due = false;
        keepOrder = false;
        grid.clear();
      }
    };
  }

  // ---- A bookmark, like a vote, updates every tab's copy of the overlay locally ----

  function updateOverlayEverywhere(pid, entry) {
    Object.keys(controllers).forEach((name) => {
      const controller = controllers[name];
      if (!controller.state || !controller.grid) return;
      if (!controller.state.cards.has(pid)) return;
      window.DeltaClient.setOverlay(controller.state, pid, entry);
      controller.grid.reapply(controller.state, pid);
    });
    if (maximized) maximized.grid.patchRetained(pid, { overlay: entry });
  }

  /* The copy of a card any tab holds: the projection, its live counts and the
     visitor's overlay, or null when no tab lists the poll. */
  function heldCopy(pid) {
    const names = Object.keys(controllers);
    for (let i = 0; i < names.length; i++) {
      const state = controllers[names[i]].state;
      if (state && state.cards.has(pid)) {
        return { card: state.cards.get(pid), counts: state.counts.get(pid) || null, overlay: state.overlay.get(pid) || null };
      }
    }
    return null;
  }

  /** The visitor's overlay for a poll from whichever tab already holds one, or null. */
  function overlayOf(pid) {
    const names = Object.keys(controllers);
    for (let i = 0; i < names.length; i++) {
      const state = controllers[names[i]].state;
      if (state && state.overlay.has(pid)) return state.overlay.get(pid);
    }
    return null;
  }

  /*
    Watching a poll places it first in Watching, from the copy the pressed card came
    from; the other personal tabs list the poll for their own reasons and are left as
    they are. Stopping removes it from Watching only, and Watching is marked due for a
    confirmation at the first allowed moment.
  */
  function placeBookmark(pid, bookmarked) {
    const target = controllers.watching;
    if (!target || !target.markDue) return;
    const held = heldCopy(pid);
    if (bookmarked && held && target.placeFirst) target.placeFirst(pid, held.card, held.counts, held.overlay);
    if (!bookmarked && target.remove) target.remove(pid);
    target.markDue();
    if (controllers.home) controllers.home.markDue();
  }

  function waitNotice(ms) {
    notice("Please wait " + Math.max(1, Math.ceil(ms / 1000)) + " s and try again.", 3000);
  }

  /* A bookmark is a refresh-kind request: it spends a token of the same bucket
     the personal tabs draw on, so a click with none left is not sent at all. */
  async function toggleBookmark(pid, bookmarked) {
    const wait = tokenWait("refresh");
    if (wait > 0) {
      waitNotice(wait);
      return;
    }
    spend("refresh");
    let res;
    try {
      res = await fetch("/api/polls/" + encodeURIComponent(pid) + "/bookmark", { method: bookmarked ? "POST" : "DELETE" });
    } catch {
      return;
    }
    const body = await res.json().catch(() => ({}));
    if (res.status === 409 && body.error === "bookmark-cap") {
      settle("refresh", body.nextRefreshMs);
      modal(
        "You have reached the maximum number of polls you can follow. The limit is " + body.limit +
        ". Please stop following a poll on the Following tab before following another."
      );
      return;
    }
    if (res.status === 403 && body.code === "no-view-permission") {
      modal(body.error);
      return;
    }
    if (res.status === 429 || res.status === 503) {
      const retryMs = (body.retryAfterMs || manualFloorMs()) + (res.status === 503 ? jitterMs() : 0);
      drain("refresh", retryMs);
      waitNotice(retryMs);
      return;
    }
    if (!res.ok) return;
    settle("refresh", body.nextRefreshMs);
    if (activeTab === "home" && controllers.home) controllers.home.holdOrder();
    updateOverlayEverywhere(pid, { bookmarked: Boolean(body.bookmarked) });
    placeBookmark(pid, Boolean(body.bookmarked));
    tellOtherWindows({ type: "bookmark", pid: pid, bookmarked: Boolean(body.bookmarked) });
  }

  // ---- Other windows of this browser hear of a bookmark at once (FIX04) ----

  /*
    A bookmark made in one window is posted to the others on a broadcast channel;
    each applies it as if it were its own — the icon flips, the poll is placed in
    (or dropped from) the personal tab from any card it holds, and the tabs are
    marked due so the server's list is confirmed at the first allowed moment. No
    request is sent for the message itself. Browsers without the channel, and
    other devices, are covered by the return-to-window check below.
  */
  const CHANNEL_NAME = "crowdpoll-tabs";
  let channel = null;

  function openChannel() {
    if (typeof BroadcastChannel === "undefined") return;
    try {
      channel = new BroadcastChannel(CHANNEL_NAME);
    } catch {
      channel = null;
      return;
    }
    channel.onmessage = (event) => {
      const msg = event && event.data;
      if (!msg || msg.type !== "bookmark" || typeof msg.pid !== "string" || !isSignedIn()) return;
      updateOverlayEverywhere(msg.pid, { bookmarked: Boolean(msg.bookmarked) });
      // The other window spent a token of the session's bucket; this mirror follows.
      spend("refresh");
      placeBookmark(msg.pid, Boolean(msg.bookmarked));
    };
  }

  function tellOtherWindows(msg) {
    if (!channel) return;
    try {
      channel.postMessage(msg);
    } catch {
      /* the channel is a courtesy; the next confirmation covers it */
    }
  }

  /* Coming back to this window — focus, or the document becoming visible again —
     a personal tab whose copy is older than the floor confirms it, so a change
     made elsewhere shows without a press of Refresh. */
  function onReturnToWindow() {
    if (document.hidden) return;
    const controller = controllers[activeTab];
    if (controller && controller.confirmIfStale) controller.confirmIfStale();
  }

  // ---- A vote's outcome lands in the tab that owns the card ----

  function applyVote(name, pid, outcome) {
    Object.keys(controllers).forEach((other) => {
      const controller = controllers[other];
      if (!controller.state || !controller.grid || !controller.state.cards.has(pid)) return;
      window.DeltaClient.applyCounters(controller.state, {
        [pid]: { voteCount: outcome.voteCount, choiceCounts: outcome.choiceCounts, countsVersion: outcome.countsVersion }
      });
      const entry = { voted: outcome.myChoiceIds.length > 0, choiceIds: outcome.myChoiceIds };
      if (outcome.myChoiceIds.length === 0) {
        const current = controller.state.overlay.get(pid) || controller.state.cards.get(pid).overlay || {};
        if (Array.isArray(current.relations)) entry.relations = current.relations.filter((r) => r !== "voted");
      }
      window.DeltaClient.setOverlay(controller.state, pid, entry);
      controller.grid.reapply(controller.state, pid);
    });
    if (maximized) maximized.grid.patchRetained(pid, { outcome: outcome });
    votedThisPage = true;
    placeHint();
    syncKeepVoting();
    const owner = controllers[name];
    if (owner && owner.onVoted) owner.onVoted(pid);
    holdHomeOrderOrMarkDue(name);
  }

  /* An action on a Home card keeps Home's order until Home is next opened; one on another tab's card
     may change what Home lists, so Home confirms its list when next shown. */
  function holdHomeOrderOrMarkDue(name) {
    const home = controllers.home;
    if (!home) return;
    if (name === "home") home.holdOrder();
    else home.markDue();
  }

  /* A voter's added choice goes into every tab's copy of the poll, so a later rebuild
     (a vote, a refresh at the same version) keeps it. */
  function applyAddedChoices(name, pid, answer) {
    Object.keys(controllers).forEach((name) => {
      const controller = controllers[name];
      if (!controller.state || !controller.grid || !controller.state.cards.has(pid)) return;
      const card = controller.state.cards.get(pid);
      controller.state.cards.set(pid, Object.assign({}, card, { choices: answer.choices, contentVersion: answer.contentVersion }));
      controller.grid.reapply(controller.state, pid);
    });
    if (maximized) maximized.grid.patchRetained(pid, { added: answer });
    if (name === "home" && controllers.home) controllers.home.holdOrder();
  }

  // ---- Selection ----

  function setActiveButton(name) {
    const bar = tabBar();
    if (!bar) return;
    bar.querySelectorAll(".tab").forEach((btn) => {
      const selected = btn.dataset.tab === name;
      btn.classList.toggle("is-active", selected);
      btn.setAttribute("aria-selected", selected ? "true" : "false");
      btn.tabIndex = selected ? 0 : -1;
    });
    // TWEAK151: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details
    barItems(bar).forEach((item) => {
      const selected = item.classList.contains("tab-group-btn") ? Boolean(item.parentElement.querySelector('.tab[data-tab="' + name + '"]')) : item.dataset.tab === name;
      if (item.classList.contains("tab-group-btn")) item.classList.toggle("is-active", selected);
      item.tabIndex = selected ? 0 : -1;
      if (selected && item.scrollIntoView) item.scrollIntoView({ inline: "nearest", block: "nearest" });
    });
    updateOverflowFades();
  }

  /* The bar scrolls sideways when the tabs are wider than the window: the row says which
     side still holds tabs by fading that edge. */
  function updateOverflowFades() {
    const bar = tabBar();
    const wrap = bar && bar.closest(".tab-bar-wrap");
    if (!wrap) return;
    wrap.classList.toggle("has-tabs-before", bar.scrollLeft > 1);
    wrap.classList.toggle("has-tabs-after", bar.scrollLeft + bar.clientWidth < bar.scrollWidth - 1);
  }

  /* Arrow keys, Home and End move between the tabs and Enter or Space activates the one
     focused (manual activation: moving over a tab must not start a request or, for a guest,
     leave the page). */
  function barItems(bar) {
    return Array.from(bar.querySelectorAll(":scope > .tab, :scope > .tab-group > .tab-group-btn")).filter((btn) => !btn.hidden);
  }

  function moveTabFocus(event) {
    const keys = { ArrowRight: 1, ArrowLeft: -1, Home: 0, End: 0 };
    if (!(event.key in keys)) return;
    const tabs = barItems(tabBar());
    const at = tabs.indexOf(document.activeElement);
    if (at === -1) return;
    let next = at;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else next = (at + keys[event.key] + tabs.length) % tabs.length;
    event.preventDefault();
    tabs.forEach((btn, i) => { btn.tabIndex = i === next ? 0 : -1; });
    tabs[next].focus({ preventScroll: true });
    if (tabs[next].scrollIntoView) tabs[next].scrollIntoView({ inline: "nearest", block: "nearest" });
  }

  function showPanel(name) {
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.hidden = panel.dataset.panel !== name;
    });
    // FIX019: the row knows which tab is on screen; Live Results, which refreshes
    // itself, hides the Refresh control rather than showing it disabled.
    const wrap = document.querySelector(".tab-bar-wrap");
    if (wrap) wrap.dataset.active = name;
  }

  function showTabInAddress(name) {
    const params = new URLSearchParams(location.search);
    params.set("tab", name);
    params.delete("PID");
    if (name !== "search") params.delete("q");
    history.replaceState(history.state, "", location.pathname + "?" + params.toString() + location.hash);
  }

  function showSearchTerms(terms) {
    const params = new URLSearchParams(location.search);
    params.set("tab", "search");
    if (terms) params.set("q", terms);
    else params.delete("q");
    history.replaceState(history.state, "", location.pathname + "?" + params.toString() + location.hash);
  }

  async function select(name) {
    const controller = controllers[name];
    if (!controller || (name === "live" && !liveResultsOn())) return;
    abandonViews({ quiet: true, left: true });
    if (name === "home" && !isSignedIn()) {
      await select("trending");
      return;
    }
    if (!controller.guestsAllowed && !isSignedIn()) {
      location.href = "/login";
      return;
    }
    // Opening Home lets the server show its current list; choosing it again while it is showing does not.
    if (name === "home" && activeTab !== "home" && controller.releaseOrder) controller.releaseOrder();
    activeTab = name;
    showTabInAddress(name);
    setActiveButton(name);
    showPanel(name);
    updateRefreshButton();
    await controller.activate();
  }

  function applyGuestState() {
    const signedIn = isSignedIn();
    const bar = tabBar();
    if (!bar) return;
    const homeBtn = bar.querySelector('.tab[data-tab="home"]');
    // TWEAK71: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. Home shows for a guest too; choosing it opens Trending as a grid (select).
    if (homeBtn) homeBtn.hidden = false;
    PERSONAL_TABS.forEach((name) => {
      const btn = bar.querySelector('.tab[data-tab="' + name + '"]');
      if (!btn || name === "home") return;
      if (signedIn) btn.removeAttribute("aria-disabled");
      else btn.setAttribute("aria-disabled", "true");
      btn.title = signedIn ? "" : "Log in to use this tab";
    });
    if (!signedIn && PERSONAL_TABS.indexOf(activeTab) !== -1) select("trending");
  }

  // ---- Wiring ----

  /* The first tab render waits for the page's own session answer, which also says
     whether this load was refused for being too frequent. */
  function sessionReady() {
    return new Promise((resolve) => {
      if (!window.Session) {
        resolve();
        return;
      }
      const timer = setTimeout(resolve, 3000);
      const unsubscribe = window.Session.subscribe(() => {
        clearTimeout(timer);
        resolve();
        // Session.subscribe calls back at once when the session is known, before
        // `unsubscribe` is assigned; the arrow reads it once the timer fires.
        setTimeout(() => unsubscribe(), 0);
      });
    });
  }

  // ---- Where a poll link landed, /?open=<id>&tab=<tab>&notice=<kind> ----

  /*
    The server decides what a poll link shows (see the pages route) and sends the visitor
    here with a landing in the address. Only the fixed values below are honoured.
  */
  const POLL_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const LANDING_NOTICES = {
    unavailable: "That poll is not available.",
    unpublished: "This poll has not been published yet. It is waiting in Shared With You, and you can vote after it is Live."
  };
  const LANDING_PARAMS = ["open", "notice"];

  function takeLanding() {
    const params = new URLSearchParams(location.search);
    if (!LANDING_PARAMS.some((key) => params.has(key))) return null;
    const open = params.get("open") || "";
    const kind = params.get("notice") || "";
    LANDING_PARAMS.forEach((key) => params.delete(key));
    const rest = params.toString();
    history.replaceState(history.state, "", location.pathname + (rest ? "?" + rest : "") + location.hash);
    return {
      pid: POLL_ID.test(open) ? open : null,
      notice: Object.prototype.hasOwnProperty.call(LANDING_NOTICES, kind) ? LANDING_NOTICES[kind] : null
    };
  }

  // The tab the address names, as this visitor may see it: a guest's personal tab becomes Trending.
  function tabFromAddress() {
    const name = new URLSearchParams(location.search).get("tab") || "";
    if (TAB_NAMES.indexOf(name) === -1 || (name === "live" && !liveResultsOn())) return null;
    return !isSignedIn() && PERSONAL_TABS.indexOf(name) !== -1 ? "trending" : name;
  }

  async function mountLinkedPoll(grid, pid, source) {
    const url = source || "/api/me/polls/" + encodeURIComponent(pid);
    let res;
    try {
      res = await fetch(url);
    } catch {
      notice("This poll could not be opened.", 4000);
      return;
    }
    if (!res.ok) {
      notice(source ? "This poll could not be opened." : LANDING_NOTICES.unavailable, 4000);
      return;
    }
    const body = await res.json();
    const state = window.DeltaClient.createTabState();
    state.cards.set(pid, body.poll);
    state.counts.set(pid, body.counts);
    state.overlay.set(pid, body.overlay);
    grid.mountRetained(pid, window.DeltaClient.toPollDetail(state, pid));
  }

  /*
    A public poll's own page (/poll/<pid>) arrives with a plain summary for crawlers. A guest gets the
    live card in its place, maximized over Trending; if the card cannot be fetched the summary stays.
  */
  async function applyPollPage() {
    const pid = document.body.dataset.pollPage || "";
    if (!POLL_ID.test(pid) || isSignedIn()) return false;
    await select("trending");
    const grid = controllers.trending && controllers.trending.grid;
    if (!grid) return true;
    if (!grid.cardOf(pid)) await mountLinkedPoll(grid, pid, "/api/polls/" + encodeURIComponent(pid) + "/card");
    if (grid.cardOf(pid)) {
      grid.maximize(pid);
      const summary = document.getElementById("poll-summary");
      if (summary) summary.remove();
    }
    return true;
  }

  async function showLandingPoll(tab, pid) {
    const grid = controllers[tab] && controllers[tab].grid;
    if (!grid) return;
    if (!grid.cardOf(pid)) await mountLinkedPoll(grid, pid);
    if (grid.cardOf(pid)) grid.maximize(pid);
  }

  function canSearchFromAddress(terms) {
    return Boolean(terms && window.SearchTab && window.SearchTab.submit);
  }

  async function searchFromAddress(terms) {
    if (window.SiteSearch) window.SiteSearch.set(terms);
    await window.SearchTab.submit(terms);
  }

  async function init() {
    await loadConfig();
    await sessionReady();
    const bar = tabBar();
    if (!bar) return;
    const noticeEl = document.getElementById("tabNotice");
    if (noticeEl) noticeEl.setAttribute("role", "status");
    const liveBtn = bar.querySelector('.tab[data-tab="live"]');
    if (liveBtn) liveBtn.hidden = !liveResultsOn();

    ["home", "your-polls", "shared-with-you", "your-votes", "watching"].forEach((name) => {
      controllers[name] = createDeltaTab(name, "/api/tabs/" + name + "/refresh", { showVote: true, showLive: true, tab: name });
    });

    bar.addEventListener("keydown", moveTabFocus);
    bar.addEventListener("scroll", updateOverflowFades, { passive: true });
    window.addEventListener("resize", updateOverflowFades);
    updateOverflowFades();

    bar.addEventListener("click", (event) => {
      const btn = event.target.closest(".tab");
      if (!btn) return;
      if (btn.getAttribute("aria-disabled") === "true") {
        location.href = "/login";
        return;
      }
      if (btn.dataset.tab === activeTab && maximized) {
        closeMaximized();
        return;
      }
      if (btn.dataset.tab === activeTab && deckOpen()) {
        leaveDeck();
        return;
      }
      select(btn.dataset.tab);
    });

    const btn = refreshBtn();
    if (btn) {
      btn.addEventListener("click", () => {
        if (btn.getAttribute("aria-disabled") === "true") return;
        const controller = controllers[activeTab];
        if (controller && controller.refresh && refreshWait() === 0) controller.refresh();
      });
    }

    if (window.Session) {
      let lastSignedIn = null;
      window.Session.subscribe((session) => {
        const signedIn = Boolean(session);
        if (lastSignedIn !== null && lastSignedIn !== signedIn) {
          abandonViews({ quiet: true });
          Object.keys(controllers).forEach((name) => {
            if (controllers[name].reset) controllers[name].reset();
          });
          if (controllers[activeTab]) controllers[activeTab].activate();
        }
        lastSignedIn = signedIn;
        applyGuestState();
      });
    }
    applyGuestState();
    if (hasMaximizedStep()) history.replaceState(stateWithoutStep(), "", addressWithoutPoll());
    if (hasDeckStep()) history.replaceState(stateWithoutDeck(), "", location.href);
    window.addEventListener("popstate", onHistoryStep);
    document.querySelector("#voteBar .vote-bar-back")?.addEventListener("click", () => clickInMaximizedCard(".back-btn"));
    document.querySelector("#voteBar .vote-bar-submit")?.addEventListener("click", () => clickInMaximizedCard(".submit-vote-btn"));
    document.querySelector("#maximizedBack .maximized-back")?.addEventListener("click", () => leaveMaximized());
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || (!maximized && !deckOpen())) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      const target = event.target;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      if (maximized) leaveMaximized();
      else leaveDeck();
    });
    openChannel();
    window.addEventListener("focus", onReturnToWindow);
    document.addEventListener("visibilitychange", onReturnToWindow);
    if (await applyPollPage()) return;
    const landing = takeLanding();
    const tab = tabFromAddress();
    const terms = (new URLSearchParams(location.search).get("q") || "").trim();
    if (landing && landing.notice && isSignedIn()) notice(landing.notice, 6000);
    if (tab) {
      if (tab === "search" && canSearchFromAddress(terms)) await searchFromAddress(terms);
      else await select(tab);
      if (isSignedIn() && landing && landing.pid) await showLandingPoll(tab, landing.pid);
      return;
    }
    if (canSearchFromAddress(terms)) {
      await searchFromAddress(terms);
      return;
    }
    await select(isSignedIn() ? "home" : "trending");
  }

  window.Tabs = {
    register(name, controller) {
      controllers[name] = controller;
    },
    applyVote: applyVote,
    applyAddedChoices: applyAddedChoices,
    select: select,
    showSearchTerms: showSearchTerms,
    active: () => activeTab,
    config: loadConfig,
    manualFloorMs: manualFloorMs,
    createGrid: createGrid,
    createOverlayFetcher: createOverlayFetcher,
    overlayOf: overlayOf,
    dynamicRequest: dynamicRequest,
    holdOff: holdOff,
    canRequest: canRequest,
    nextAllowedIn: nextAllowedIn,
    spend: spend,
    settle: settle,
    updateRefreshButton: updateRefreshButton,
    notice: notice,
    modal: modal,
    emptyState: emptyState,
    isSignedIn: isSignedIn,
    controller: (name) => controllers[name]
  };

  document.addEventListener("DOMContentLoaded", init);
})();
