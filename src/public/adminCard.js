/**
 * Poll administration card: the read-only face and the five-step wizard that
 * sets up a new poll and edits an existing one. Its look is admin-card-m3.css.
 * Choices box behaviour ported from designDocs/smart-textbox.html
 */
(function () {
  "use strict";

  const DEFAULT_CHOICE_LABELS = ["Choice 1", "Choice 2"];
  const CHOICE_LABEL_MAX = 35;
  const SUMMARY_CHOICES_NAMED = 5;
  const HEARTBEAT_INTERVAL_MS = 10000;
  // TWEAK40: See specs\20261217-050210-CREATEPOLL-TWEAKS for details.
  const DISCARD_HEADLINE = "Discard changes?";
  const DISCARD_TEXT = "Your Poll Set Up changes will be lost.";

  window.M3Ripple?.add(".modal .modal-action");
  for (const selector of [
    ".poll-admin-card .m3-filled-btn",
    ".poll-admin-card .m3-tonal-btn",
    ".poll-admin-card .btn-header-primary",
    ".poll-admin-card .btn-header-ghost",
    ".poll-admin-card .admin-state-btn",
    ".poll-admin-card .admin-rescreen-btn",
    ".poll-admin-card .admin-icon-btn",
    ".poll-admin-card .actions-menu-trigger",
    ".poll-admin-card .m3-radio-item",
    ".poll-admin-card .wizard-color-btn",
    ".poll-admin-card .wizard-swatch",
    ".poll-admin-card .invitees-invite-btn",
    ".poll-admin-card .invitees-page-btn",
    ".actions-menu a",
    ".actions-menu button"
  ]) {
    window.M3Ripple?.add(selector);
  }

  // 014: minChoices / maxChoices are ENV_MIN_CHOICES / ENV_MAX_CHOICES, told to the
  // page by /api/config like the voter limit; the values here are only the fallback
  // until it answers.
  const runtime = { privateVoterLimit: 100, participantsViewportSize: 10, maxInvitationsPerDay: 200, minChoices: 2, maxChoices: 50, choiceLabelMax: CHOICE_LABEL_MAX, barPalette: [] };

  function setRuntimeConfig(cfg) {
    if (Number.isInteger(cfg.maxPrivatePollVoters)) runtime.privateVoterLimit = cfg.maxPrivatePollVoters;
    if (Number.isInteger(cfg.participantsViewportSize)) runtime.participantsViewportSize = cfg.participantsViewportSize;
    if (Number.isInteger(cfg.maxInvitationsPerDay)) runtime.maxInvitationsPerDay = cfg.maxInvitationsPerDay;
    if (Number.isInteger(cfg.minChoices)) runtime.minChoices = cfg.minChoices;
    if (Number.isInteger(cfg.maxChoices)) runtime.maxChoices = cfg.maxChoices;
    if (Number.isInteger(cfg.choiceLabelMax)) runtime.choiceLabelMax = cfg.choiceLabelMax;
    if (Array.isArray(cfg.barPalette)) runtime.barPalette = cfg.barPalette;
  }

  // A swatch shows the colour as drawn: its hex in Light, its Dark twin (darkHex) in Dark.
  function paintSwatch(node, hex) {
    const entry = runtime.barPalette.find((c) => c.hex === String(hex).toUpperCase());
    node.style.setProperty("--swatch", hex);
    node.style.setProperty("--swatch-dark", (entry && entry.darkHex) || hex);
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // The Not Saved page dialog: Keep editing, Escape and the scrim answer false.
  // The snackbar: one per page, at the bottom of the screen (Material 3); the list uses it too.
  function snackbar(message) {
    let bar = document.querySelector(".m3-snackbar");
    if (!bar) {
      bar = el("div", "m3-snackbar");
      bar.setAttribute("role", "status");
      document.body.appendChild(bar);
    }
    bar.textContent = message;
    bar.classList.add("is-shown");
    clearTimeout(bar._hideTimer);
    bar._hideTimer = setTimeout(() => bar.classList.remove("is-shown"), 3000);
  }

  function askToDiscard() {
    return window.DiscardDialog.ask({
      headline: DISCARD_HEADLINE,
      text: DISCARD_TEXT,
      actions: [
        { label: "Continue Poll Set Up", value: false, className: "modal-keep" },
        { label: "Discard", value: true, className: "modal-discard" },
      ],
      escapeValue: false,
      backdropValue: false,
    });
  }

  // The deletion confirmation. Same dialog pattern as askToDiscard, with one line
  // per deleted choice that holds votes. Cancel, Escape and the scrim answer
  // false; Delete answers true.
  let pendingDeleteAnswer = null;

  function askToDeleteChoices(deletions) {
    if (pendingDeleteAnswer) return pendingDeleteAnswer;
    pendingDeleteAnswer = new Promise((resolve) => {
      const backdrop = el("div", "modal-backdrop");
      const box = el("div", "modal");
      box.setAttribute("role", "alertdialog");
      box.setAttribute("aria-modal", "true");
      box.setAttribute("aria-labelledby", "delete-choices-headline");
      box.setAttribute("aria-describedby", "delete-choices-text");
      const headline = el("h2", "modal-headline", "Delete choices with votes?");
      headline.id = "delete-choices-headline";
      const text = el("div", "modal-text");
      text.id = "delete-choices-text";
      for (const d of deletions) {
        text.appendChild(el("p", "modal-deleted-choice", d.label + " — " + d.votes + " vote(s)"));
      }
      const keep = el("button", "tab-refresh modal-action modal-keep", "Cancel");
      const remove = el("button", "tab-refresh modal-action modal-discard", "Delete");
      keep.type = remove.type = "button";
      const actions = el("div", "modal-actions");
      actions.append(keep, remove);
      box.append(headline, text, actions);
      backdrop.appendChild(box);
      const opener = document.activeElement;

      function close(answer) {
        document.removeEventListener("keydown", onKey);
        backdrop.remove();
        pendingDeleteAnswer = null;
        if (opener && opener !== document.body && opener.isConnected && opener.focus) opener.focus();
        resolve(answer);
      }
      function onKey(event) {
        if (event.key === "Escape") close(false);
        if (event.key === "Tab") {
          event.preventDefault();
          (document.activeElement === keep ? remove : keep).focus();
        }
      }
      keep.addEventListener("click", () => close(false));
      remove.addEventListener("click", () => close(true));
      backdrop.addEventListener("click", (event) => { if (event.target === backdrop) close(false); });
      document.addEventListener("keydown", onKey);
      document.body.appendChild(backdrop);
      keep.focus();
    });
    return pendingDeleteAnswer;
  }

  let infoOpen = false;

  function showInfo(title, blocks) {
    if (infoOpen) return;
    infoOpen = true;
    const backdrop = el("div", "modal-backdrop");
    const box = el("div", "modal modal--info");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-labelledby", "info-headline");
    box.setAttribute("aria-describedby", "info-text");
    const headline = el("h2", "modal-headline", title);
    headline.id = "info-headline";
    const text = el("div", "modal-text");
    text.id = "info-text";
    for (const block of blocks) {
      if (block.heading) text.appendChild(el("p", "modal-info-heading", block.heading));
      if (block.examples) {
        const row = el("div", "modal-info-examples");
        for (const items of block.examples) {
          const list = el("ul", "modal-info-example");
          for (const item of items) list.appendChild(el("li", null, item));
          row.appendChild(list);
        }
        text.appendChild(row);
      } else text.appendChild(el("p", null, block.text));
    }
    const close = el("button", "tab-refresh modal-action modal-keep", "Close");
    close.type = "button";
    const actions = el("div", "modal-actions");
    actions.appendChild(close);
    box.append(headline, text, actions);
    backdrop.appendChild(box);
    const opener = document.activeElement;

    function dismiss() {
      document.removeEventListener("keydown", onKey);
      backdrop.remove();
      infoOpen = false;
      if (opener && opener !== document.body && opener.isConnected && opener.focus) opener.focus();
    }
    function onKey(event) {
      if (event.key === "Escape") {
        event.stopPropagation();
        dismiss();
      }
      if (event.key === "Tab") {
        event.preventDefault();
        close.focus();
      }
    }
    close.addEventListener("click", dismiss);
    backdrop.addEventListener("click", (event) => { if (event.target === backdrop) dismiss(); });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(backdrop);
    close.focus();
  }

  function helpLines(heading, lines) {
    const [first, ...rest] = lines;
    return [heading ? { heading, text: first } : { text: first }, ...rest.map((text) => ({ text }))];
  }

  function infoButton(label, title, blocks) {
    const button = el("button", "wizard-info");
    button.type = "button";
    button.setAttribute("aria-label", "Help: " + label);
    button.title = "Help";
    const SVG = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(SVG, "svg");
    for (const [name, value] of Object.entries({ viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" })) {
      svg.setAttribute(name, value);
    }
    const shapes = [
      ["circle", { class: "wizard-info-disc", cx: "12", cy: "12", r: "10" }],
      ["path", { class: "wizard-info-mark", d: "M15.07 11.25l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26" +
        "c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25zM13 19h-2v-2h2v2z" }]
    ];
    for (const [tag, attributes] of shapes) {
      const shape = document.createElementNS(SVG, tag);
      for (const [name, value] of Object.entries(attributes)) shape.setAttribute(name, value);
      svg.appendChild(shape);
    }
    button.appendChild(svg);
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      showInfo(title, blocks);
    });
    return button;
  }

  function formatTimestamp(value) {
    return value ? new Date(value).toLocaleString() : "—";
  }

  /** "<username> (<email>)", the email alone when there is no username, and nothing for a poll with no recorded creator. */
  function createdByText(poll) {
    const name = poll.createdByName || "";
    const email = poll.createdByEmail || "";
    if (name && email) return name + " (" + email + ")";
    return name || email;
  }

  function formatLaunched(value) {
    return value ? new Date(value).toLocaleString() : "not Live";
  }

  function toLocalInputValue(isoString) {
    if (!isoString) return "";
    const d = new Date(isoString);
    const pad = (n) => String(n).padStart(2, "0");
    return (
      d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) +
      "T" + pad(d.getHours()) + ":" + pad(d.getMinutes())
    );
  }

  // TWEAK11: See specs\20261217-050210-CREATEPOLL-TWEAKS for details.
  const STATE_WORDS = {
    "INITIALIZED": ["Poll Set Up incomplete", "poll Set Up incomplete"],
    "EDITING": ["Finishing Set Up", "finishing Set Up"],
    "AWAITING APPROVAL": ["Being approved", "being approved"],
    "REJECTED": ["Rejected", "rejected"],
    "WAITING TO OPEN": ["Waiting for voting to start", "waiting for voting to start"],
    "OPEN": ["Voting has started", "voting has started"],
    "CLOSED": ["Voting has ended", "voting has ended"],
    "ARCHIVED": ["Hidden", "hidden"]
  };
  function stateWords(state) {
    return STATE_WORDS[state] ? STATE_WORDS[state][0] : state;
  }
  function readyToGoLive(poll) {
    const title = poll.title || "";
    if (title.trim() === "" || /^New Poll \d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(title)) return false;
    let text = [...(poll.choices || [])].sort((a, b) => a.position - b.position).map((c) => c.label).join("\n");
    if (holdsOnlyDefaultChoices(text)) text = "";
    if (text.split("\n").filter((l) => l.trim() !== "").length < runtime.minChoices) return false;
    if (firstDuplicateChoice(text)) return false;
    const start = poll.startAt ? new Date(poll.startAt) : null;
    const end = poll.endAt ? new Date(poll.endAt) : null;
    if (start && end && start >= end) return false;
    return !(end && end <= new Date());
  }
  // The state of a card that is not being edited here: a poll being edited is being edited somewhere else.
  function cardStateWords(state) {
    return state === "EDITING" ? "Finishing the Set Up in another window" : stateWords(state);
  }
  function rowStateWords(poll) {
    const passed = (poll.setupStepsSeen || []).length >= window.SetupChecklist.STEP_COUNT;
    if (poll.pollState === "INITIALIZED" && passed && readyToGoLive(poll)) return "Poll Set Up incomplete. Last step: (Go Live)";
    return stateWords(poll.pollState);
  }

  // An invitation-only poll's invitees in one line: how many, how many voted, how many could not be reached.
  function invitationSummary(total, counts) {
    const invited = Number(total) || 0;
    const parts = [invited.toLocaleString() + " invited"];
    if (counts && counts.voted) parts.push(counts.voted.toLocaleString() + " voted");
    if (counts && counts.failed) parts.push(counts.failed.toLocaleString() + " couldn't deliver");
    return parts.join(" · ");
  }
  // The invitation statuses in the order an invitation moves through them, each with the key of its count.
  const INVITEE_STATUSES = [["Waiting", "waiting"], ["Sent", "sent"], ["Delivered", "delivered"], ["Seen", "seen"],
    ["Opened", "opened"], ["Voted", "voted"], ["Couldn't deliver", "failed"]];
  const INVITEE_REASONS = {
    bounced: "The email bounced.",
    complaint: "Marked as spam.",
    "send-failed": "Could not be sent.",
    declined: "This address has asked not to receive invitations."
  };

  function elapsedSinceApproval(poll, now) {
    if (!poll.pollApprovalTimestamp) return "queued";
    const seconds = Math.max(0, Math.round((now - new Date(poll.pollApprovalTimestamp)) / 1000));
    if (seconds < 60) return seconds + "s";
    return Math.floor(seconds / 60) + "m " + (seconds % 60) + "s";
  }

  function stateDetailText(poll, now) {
    if (poll.pollState === "AWAITING APPROVAL") return elapsedSinceApproval(poll, now);
    if (poll.pollState === "REJECTED") return poll.pollRejectionReason || "no reason given";
    // A pending update never changes the poll's own state: the poll stays OPEN
    // (or whatever it is) and only the saved changes are under review.
    if (poll.pendingUpdate) return "changes pending review";
    if (poll.pendingRejectionReason) return "changes rejected: " + poll.pendingRejectionReason;
    return "";
  }

  const isBlank = (s) => s.trim() === "";

  function lineStartAt(value, pos) {
    return value.lastIndexOf("\n", pos - 1) + 1;
  }

  function sanitizeChoicesText(text, caret, { keepCaretLine = true, maxLabel = CHOICE_LABEL_MAX, storedLabels = new Set() } = {}) {
    text = text.replace(/\r\n?/g, "\n");
    if (caret > text.length) caret = text.length;

    const head = text.slice(0, caret);
    let caretLine = head.split("\n").length - 1;
    let caretCol = caret - (head.lastIndexOf("\n") + 1);

    let lines = text.split("\n");
    let truncated = false;
    let droppedBlank = false;
    let droppedOverflow = false;

    lines = lines.map((line, i) => {
      if (line.length <= maxLabel || storedLabels.has(line.trim())) return line;
      truncated = true;
      if (i === caretLine) caretCol = Math.min(caretCol, maxLabel);
      return line.slice(0, maxLabel);
    });

    const kept = [];
    let newCaretLine = 0;
    lines.forEach((line, i) => {
      const exempt = keepCaretLine && i === caretLine;
      if (!isBlank(line) || exempt) {
        if (i === caretLine) newCaretLine = kept.length;
        kept.push(line);
      } else {
        droppedBlank = true;
      }
    });
    if (kept.length === 0) kept.push("");

    if (kept.length > runtime.maxChoices) {
      kept.length = runtime.maxChoices;
      droppedOverflow = true;
      if (newCaretLine >= runtime.maxChoices) {
        newCaretLine = runtime.maxChoices - 1;
        caretCol = kept[newCaretLine].length;
      }
    }

    let newCaret = 0;
    for (let i = 0; i < newCaretLine; i++) newCaret += kept[i].length + 1;
    newCaret += Math.min(caretCol, kept[newCaretLine].length);

    return { text: kept.join("\n"), caret: newCaret, truncated, droppedBlank, droppedOverflow };
  }

  function holdsOnlyDefaultChoices(text) {
    const lines = text.split("\n").map((l) => l.trim()).filter((l) => l.length > 0);
    return lines.length === DEFAULT_CHOICE_LABELS.length &&
      lines.every((l, i) => l === DEFAULT_CHOICE_LABELS[i]);
  }

  // Two choices are the same when they differ only in capitals or spaces
  // ("Taco Town", "taco  town ").
  function choiceKey(line) {
    return line.trim().replace(/\s+/g, " ").toLowerCase();
  }

  // The first line that repeats an earlier one, trimmed, or null.
  function firstDuplicateChoice(text) {
    const seen = new Set();
    for (const line of text.split("\n")) {
      if (isBlank(line)) continue;
      const key = choiceKey(line);
      if (seen.has(key)) return line.trim();
      seen.add(key);
    }
    return null;
  }

  // Drops repeated choices, keeping the first of each; blank lines are left for
  // sanitizeChoicesText. Returns the text and how many were dropped.
  function withoutDuplicateChoices(text) {
    const seen = new Set();
    let removed = 0;
    const kept = text.split("\n").filter((line) => {
      if (isBlank(line)) return true;
      const key = choiceKey(line);
      if (seen.has(key)) { removed++; return false; }
      seen.add(key);
      return true;
    });
    return { text: kept.join("\n"), removed };
  }

  function svgIcon(symbol) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", "#" + symbol);
    svg.appendChild(use);
    return svg;
  }

  function iconButton(symbol, label, enabled, onClick) {
    const btn = el("button", "admin-icon-btn");
    btn.type = "button";
    btn.disabled = !enabled;
    btn.title = label;
    btn.setAttribute("aria-label", label);
    btn.appendChild(svgIcon(symbol));
    if (enabled && onClick) btn.addEventListener("click", onClick);
    return btn;
  }

  const MENU_GLYPHS = {
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    retry: '<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v6h-6"/>',
    hide: '<path d="M3 3l18 18"/><path d="M10.6 6.1Q11.3 6 12 6c5.5 0 9 6 9 6a17 17 0 0 1-2.6 3.3M6.4 6.6C3.9 8.3 3 12 3 12s3.5 6 9 6c1.7 0 3.2-.5 4.5-1.3"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>'
  };
  function menuIcon(name) {
    return '<svg class="actions-menu-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<circle cx="12" cy="12" r="12" fill="currentColor"/>' +
      '<g transform="translate(4 4) scale(.667)" fill="none" stroke="var(--paper)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
      MENU_GLYPHS[name] + '</g></svg>';
  }

  function menuItem(text, label, onSelect, icon) {
    const btn = el("button", null, text);
    btn.type = "button";
    btn.setAttribute("role", "menuitem");
    btn.setAttribute("aria-label", label);
    if (icon) btn.insertAdjacentHTML("afterbegin", menuIcon(icon));
    btn.addEventListener("click", onSelect);
    return btn;
  }

  // The phone layout's own query (phone-admin-m3.css); pollCard.js, which has the same test, is not on this page.
  function isPhoneLayout() {
    return typeof window.matchMedia === "function" && window.matchMedia("(max-width: 640px)").matches;
  }

  function readOnlyField(labelText, value, extraClass) {
    const wrap = el("div", "card-field" + (extraClass ? " " + extraClass : ""));
    wrap.appendChild(el("span", "card-field-label", labelText));
    wrap.appendChild(el("span", "card-field-value", value));
    return wrap;
  }

  function create(poll, deps) {
    const card = el("article", "poll-admin-card");
    card.dataset.pid = poll.pid;
    card.setAttribute("aria-label", "Poll: " + poll.title);

    let mode = "READ_ONLY";
    let current = poll;
    let session = null;
    let dirty = false;
    let heartbeatTimer = null;
    let sessionLost = false;
    let exitGuardsArmed = false;

    const status = el("p", "card-status-line");
    status.hidden = true;
    status.setAttribute("role", "status");

    let statusTimer = null;

    // A status that only confirms a save, or greets a new poll, leaves by itself; any other stays until it is replaced.
    function showStatus(message) {
      clearTimeout(statusTimer);
      statusTimer = null;
      status.textContent = message || "";
      status.hidden = !message;
      const passingMs = window.SetupChecklist.statusPassingMs(message);
      if (passingMs) statusTimer = setTimeout(() => showStatus(""), passingMs);
    }

    // The greeting of a new poll has done its work once its creator moves on to the next step.
    // TWEAK24: See specs\20261217-050210-CREATEPOLL-TWEAKS for details.
    const greeting = window.SetupChecklist.greeting(() => dropGreeting());
    let greetingTimer = null;
    // TWEAK27: See specs\20261217-050210-CREATEPOLL-TWEAKS for details.
    card.addEventListener("click", (event) => {
      if (!greeting.hidden && window.SetupChecklist.pressesControl(event, greeting)) dropGreeting();
    }, true);

    // TWEAK30: See specs\20261217-050210-CREATEPOLL-TWEAKS for details.
    // Why the editing stopped: it stays until its X, or any press outside it.
    const lostNotice = window.SetupChecklist.greeting(() => dropLostNotice(), "");

    function showLostNotice(text) {
      lostNotice.querySelector(".setup-greeting-text").textContent = text;
      lostNotice.hidden = false;
      window.SetupChecklist.placeGreeting(lostNotice, card);
      document.addEventListener("click", pressOutsideLostNotice, true);
    }

    function pressOutsideLostNotice(event) {
      if (!lostNotice.contains(event.target)) dropLostNotice();
    }

    function dropLostNotice() {
      lostNotice.hidden = true;
      document.removeEventListener("click", pressOutsideLostNotice, true);
    }

    function greet() {
      greeting.hidden = false;
      window.SetupChecklist.placeGreeting(greeting, card);
      clearTimeout(greetingTimer);
      greetingTimer = setTimeout(dropGreeting, window.SetupChecklist.NEW_POLL_STATUS_MS);
    }

    function dropGreeting() {
      clearTimeout(greetingTimer);
      greetingTimer = null;
      greeting.hidden = true;
    }

    function pollUrl(suffix) {
      return "/api/admin/polls/" + encodeURIComponent(current.pid) + (suffix || "");
    }

    // ── new-poll wizard ───────────────────────────────────────────────────────
    // A poll that has not been published (worded state INITIALIZED) is set up
    // through five steps inside the card: the card looks the same while it is edited, and
    // the row that is pressed opens its step in place, with Cancel and OK at its foot.
    // The wizard holds an edit session, so the one-card-at-a-time rule applies.

    const WIZARD_STEPS = [
      { n: 1, name: "Who can vote", short: "Who", question: "Who can vote?" },
      { n: 2, name: "Title and Notes", short: "Title", question: "What is your poll called?", implied: true },
      { n: 3, name: "Choices", short: "Choices", question: "What are the choices?", implied: true },
      { n: 4, name: "How to vote", short: "How", question: "How do people vote?", implied: true },
      { n: 5, name: "When to vote", short: "When", question: "When can people vote?", implied: true }
    ];
    // The invitees row stands after Go Live, on an invitation-only poll. It is not a step: it is never saved as seen.
    const INVITE_STEP = WIZARD_STEPS.length + 1;

    const WHO_OPTIONS = [
      {
        key: "link", label: "Anyone you send the link to",
        support: "Only people you send the link to will be able to vote in and view your poll.",
        help: [
          "Only people you send the link to will be able to vote in and view your poll.",
          "It will be listed only in the \"Private Polls Shared With You\" page for the people you share it with."
        ],
        pollVisibility: "Private Poll", pollSharingMode: "Anyone With The Link"
      },
      {
        key: "invite", label: "Only people you invite",
        support: "An Invitation Email will be sent to the email addresses you enter, after the poll is Live. Nobody else will be able to vote in or view your poll.",
        help: [
          "An invitation email will be sent to the email addresses you enter, after the poll is Live.",
          "Nobody else will be able to vote in or view your poll.",
          "It will be listed only in the \"Private Polls Shared With You\" page.",
          "Nobody else will be able to vote in or view your poll."
        ],
        pollVisibility: "Private Poll", pollSharingMode: "Invitation Only"
      },
      {
        key: "public", label: "Everyone on CrowdPoll",
        support: "Anyone will be able to view and vote in your poll.",
        help: [
          "Anybody will be able to Search for your poll.",
          "Anybody will be able to view the results of your poll.",
          "Anybody will be able to vote in your poll."
        ],
        pollVisibility: "Public Poll", pollSharingMode: null
      }
    ];

    let wizard = null;        // the open wizard: answers, the open row (0 for none), the steps passed
    let savedAnswers = null;  // the answers as a step button last saved them: what Cancel goes back to
    let fresh = false;        // the poll was created for this edit session and has not been saved: it goes when the session ends
    let lastStep = 0;         // the row that was open when the editing ended, which takes the focus back
    let wentLive = false;     // Go Live was just pressed: its row takes the focus back instead
    const richEditors = {};
    // The wizard is also open on a poll that is not in its new-poll wizard (anything
    // published). It then starts from the poll, with every step passed, and what is
    // changed on any step is kept until OK or Close sends it.
    let existing = false;

    function isWizardPoll() {
      return wordedState() === "INITIALIZED";
    }

    function whoFromPoll(p) {
      if (p.pollVisibility === "Public Poll") return "public";
      return p.pollSharingMode === "Invitation Only" ? "invite" : "link";
    }

    function whoOption(key) {
      return WHO_OPTIONS.find((o) => o.key === key);
    }

    // What the poll's state lets change, field by field. The mode is the server's
    // (editModeFor): EDIT with no votes, UPDATE with votes, none while AWAITING
    // APPROVAL, ARCHIVED or edited elsewhere. With votes the title, subtitle,
    // dates and choices can change (UPDATE_FIELDS) — choices change by id through
    // the merge, so the textbox stays editable. The dates are tighter than the
    // server: the start only before the poll opens, the end only until it closes.
    const START_STATES = ["INITIALIZED", "REJECTED", "WAITING TO OPEN"];

    function editMode() {
      if (session) return session.mode;
      return current.canEdit ? "EDIT" : current.canUpdate ? "UPDATE" : null;
    }

    function canChange(field) {
      const mode = editMode();
      if (!mode) return false;
      const state = wordedState();
      if (field === "startAt") return START_STATES.includes(state);
      if (field === "endAt") return state !== "CLOSED" && state !== "ARCHIVED";
      if (field === "title" || field === "subtitle" || field === "notes" || field === "invitationMessage" ||
        field === "linkPreviewMessage" || field === "colors" || field === "lineGraphEnabled") return true;
      if (field === "labels") return true;
      // A Private poll's sharing mode switches both ways after votes; visibility
      // itself stays frozen, and a public poll's mode is locked with it.
      if (field === "pollSharingMode") return mode === "EDIT" || current.pollVisibility === "Private Poll";
      // Choice mode widens one way after votes: a Single-Choice poll may become
      // Multiple-Choice, never back. Mutability switches both ways.
      if (field === "choiceMode") return mode === "EDIT" || current.choiceMode === "Single-Choice Poll";
      if (field === "voteMutability" || field === "votersAddChoices" || field === "choicesInEnteredOrder") return true;
      return mode === "EDIT";   // pollVisibility, keywords
    }

    // The field each stored value belongs to, for canChange.
    const FIELD_OF = {
      voteAnonymity: "pollVisibility"
    };

    // Step 2's limits. Lengths count UTF-16 units, as the server does.
    const TITLE_MAX = 60;
    const SUBTITLE_MAX = 40;
    const KEYWORDS_TOTAL_MAX = 200;   // every keyword plus one comma between each pair
    const DEFAULT_TITLE = /^New Poll \d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/;

    function storedNotes() {
      const p = session ? session.poll : {};
      return {
        notes: p.notes || "", notesHtml: p.notesHtml || "",
        invitationMessage: p.invitationMessage || "", invitationMessageHtml: p.invitationMessageHtml || "",
        linkPreviewMessage: p.linkPreviewMessage || "", linkPreviewMessageHtml: p.linkPreviewMessageHtml || ""
      };
    }

    function keywordsFromPoll(p) {
      return p.keywords ? p.keywords.split(",").filter(Boolean) : [];
    }

    // A new poll is stored with the sample "Choice 1 / Choice 2"; the wizard shows
    // them as no choices, so Step 3 starts empty.
    function storedChoicesText() {
      const text = [...(current.choices || [])].sort((a, b) => a.position - b.position)
        .map((c) => c.label).join("\n");
      return holdsOnlyDefaultChoices(text) ? "" : text;
    }

    // The How step. "One or more choices" is Multiple-Choice Poll, 1 to every choice: the
    // server has no range or exact count yet, so the range's state stays at its
    // defaults.
    function storedHow() {
      return {
        // null until one of the two is chosen: a new poll has no default.
        multi: current.choiceMode ? current.choiceMode === "Multiple-Choice Poll" : null,
        rangeKind: "range",
        from: 1,
        to: null,
        exact: 2,
        mutable: current.voteMutability === "Dynamic-Vote Poll"
      };
    }

    // The When step: "now" / "none" are no date (startAt / endAt null);
    // the dates are kept as datetime-local strings, in the browser's time zone.
    function storedWhen() {
      return {
        startMode: current.startAt ? "on" : "now",
        startLocal: toLocalInputValue(current.startAt),
        endMode: current.endAt ? "on" : "none",
        endLocal: toLocalInputValue(current.endAt)
      };
    }

    // An existing poll's answers, in the wizard's shape: every step passed, and
    // every choice it has.
    function pollAnswers() {
      return {
        who: whoFromPoll(current), step: 0, seen: [1, 2, 3, 4, 5],
        title: current.title,
        subtitle: current.subtitle || "",
        ...storedNotes(),
        keywords: keywordsFromPoll(current),
        choicesText: [...(current.choices || [])].sort((a, b) => a.position - b.position)
          .map((c) => c.label).join("\n"),
        colors: storedColors(),
        manualColors: Object.keys(storedColors()).length > 0,
        lineGraph: current.lineGraphEnabled === true,
        addChoices: current.votersAddChoices === true,
        enteredOrder: current.choicesInEnteredOrder === true,
        ...storedHow(),
        ...storedWhen(),
        showVoters: current.voteAnonymity === "No"
      };
    }

    function wizardBase() {
      if (existing) return pollAnswers();
      return savedAnswers || {
        who: whoFromPoll(current), step: 0, seen: current.setupStepsSeen || [],
        title: current.title, subtitle: current.subtitle || "", ...storedNotes(), keywords: keywordsFromPoll(current),
        choicesText: storedChoicesText(),
        colors: storedColors(),
        manualColors: Object.keys(storedColors()).length > 0,
        lineGraph: current.lineGraphEnabled === true,
        addChoices: current.votersAddChoices === true,
        enteredOrder: current.choicesInEnteredOrder === true,
        ...storedHow(),
        ...storedWhen(),
        showVoters: current.voteAnonymity === "No"
      };
    }

    function openWizardState() {
      const from = wizardBase();
      wizard = {
        who: from.who,
        step: from.step,
        seen: new Set(from.seen),
        notice: "",
        moreOpen: {},
        title: from.title,
        subtitle: from.subtitle,
        notes: from.notes,
        notesHtml: from.notesHtml,
        invitationMessage: from.invitationMessage,
        invitationMessageHtml: from.invitationMessageHtml,
        linkPreviewMessage: from.linkPreviewMessage,
        linkPreviewMessageHtml: from.linkPreviewMessageHtml,
        keywords: [...from.keywords],
        choicesText: from.choicesText,
        colors: { ...from.colors },
        manualColors: from.manualColors === true,
        lineGraph: from.lineGraph,
        addChoices: from.addChoices,
        enteredOrder: from.enteredOrder === true,
        multi: from.multi,
        rangeKind: from.rangeKind,
        from: from.from,
        to: from.to,
        exact: from.exact,
        mutable: from.mutable,
        showVoters: from.showVoters,
        startMode: from.startMode,
        startLocal: from.startLocal,
        endMode: from.endMode,
        endLocal: from.endLocal,
        titleTouched: false,
        lastDateEdited: "end",
        choicesTouched: false,
        choicesOpen: false,
        keywordsOpen: false,
        choicesAtOpen: ""
      };
    }

    function wizardDirty() {
      const base = wizardBase();
      return wizard.who !== base.who || wizard.title !== base.title ||
        wizard.subtitle !== base.subtitle || wizard.notes !== base.notes || wizard.invitationMessage !== base.invitationMessage ||
        wizard.linkPreviewMessage !== base.linkPreviewMessage ||
        Object.values(richEditors).some((editor) => editor.changed()) ||
        wizard.keywords.join(",") !== base.keywords.join(",") ||
        wizard.choicesText !== base.choicesText ||
        JSON.stringify(colorsOfLines(wizard)) !== JSON.stringify(colorsOfLines(base)) ||
        ["multi", "rangeKind", "from", "to", "exact", "mutable",
          "startMode", "startLocal", "endMode", "endLocal", "showVoters", "lineGraph", "addChoices", "enteredOrder"].some((k) => wizard[k] !== base[k]);
    }

    // Step 3: the choices are the box's non-blank lines. These helpers read the open
    // wizard, or the read-only card's answers.
    function choiceLines(s = wizard) {
      return s.choicesText.split("\n").filter((l) => !isBlank(l));
    }

    // With the colors switch off, every choice is colored automatically; the picks stay in
    // wizard.colors, so turning it back on before saving restores them.
    function colorsOfLines(s = wizard) {
      return choiceLines(s).map((line) => (s.manualColors === false ? null : s.colors[line.trim()] ?? null));
    }

    // A stored color outside the palette is ignored: its choice opens on Automatic. Until /api/config has
    // answered the palette is unknown, so the color is kept and the server saves it as Automatic.
    function storedColors() {
      const colors = {};
      const known = runtime.barPalette.length > 0;
      for (const choice of current.choices || []) {
        if (!choice.color) continue;
        const hex = String(choice.color).toUpperCase();
        if (known && !runtime.barPalette.some((color) => color.hex === hex)) continue;
        colors[choice.label] = choice.color;
      }
      return colors;
    }

    function pruneColors() {
      const labels = new Set(choiceLines().map((line) => line.trim()));
      for (const label of Object.keys(wizard.colors)) if (!labels.has(label)) delete wizard.colors[label];
    }

    // Why the choices cannot be published yet, or "" when they can.
    function choicesProblem(s = wizard) {
      if (choiceLines(s).length < runtime.minChoices) return `Add at least ${runtime.minChoices} choices.`;
      return "";
    }

    // What the How step's answers mean for the current number of choices: always 1 to
    // every choice. "One or more choices" needs 2 choices. It never makes the poll
    // unpublishable.
    function howPlan(s = wizard) {
      const n = choiceLines(s).length;
      if (s.multi === null) return { multi: false, kind: "unset", min: 0, max: 0, n };
      if (!s.multi || n < 2) return { multi: false, kind: "one", min: 1, max: 1, n };
      return { multi: true, kind: "range", min: 1, max: n, n };
    }

    function howPhrase(plan) {
      if (plan.kind === "one") return "one choice";
      if (plan.kind === "exact") return "exactly " + plan.min + " choices";
      return "from " + plan.min + " to " + plan.max + " choices";
    }

    // the When step's dates as Date objects, or null for "immediately" / "no end date".
    function startDate(s = wizard) {
      return s.startMode === "on" && s.startLocal ? new Date(s.startLocal) : null;
    }
    function endDate(s = wizard) {
      return s.endMode === "on" && s.endLocal ? new Date(s.endLocal) : null;
    }

    const START_AFTER_END = "Start must be before end.";
    const END_BEFORE_START = "End must be after start.";

    // Why the schedule cannot be published, or "": Start before End, plus, in the
    // wizard, an end that is already past.
    function scheduleProblem(s = wizard) {
      // On an existing poll, only a date that was changed is checked, so a CLOSED
      // poll's past end does not block saving its title.
      if (s === wizard && existing) {
        const base = wizardBase();
        const changed = ["startMode", "startLocal", "endMode", "endLocal"].some((k) => wizard[k] !== base[k]);
        if (!changed) return "";
      }
      const start = startDate(s);
      const end = endDate(s);
      if (start && end && start >= end) return s.lastDateEdited === "start" ? START_AFTER_END : END_BEFORE_START;
      if (end && end <= new Date()) return "The end must be in the future.";
      return "";
    }

    function whenText(date) {
      const day = { weekday: "short", month: "short", day: "numeric" };
      if (date.getFullYear() !== new Date().getFullYear()) day.year = "numeric";
      return date.toLocaleDateString(undefined, day) + " at " +
        date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
    }

    function whenPhrases(state, start, end) {
      if (state === "CLOSED" || state === "ARCHIVED") {
        return [end ? ["Voting ended ", whenText(end), "endAt"] : ["", "Voting has ended", "endAt"]];
      }
      let opening;
      if (state === "OPEN") {
        opening = start ? ["Voting started ", whenText(start), "startAt"] : ["", "Voting has started", "startAt"];
      } else if (state === "INITIALIZED") {
        opening = ["Voting starts ", start ? whenText(start) : 'after "Go Live"', "startAt"];
      } else if (state === "WAITING TO OPEN" || (start && start > new Date())) {
        opening = ["Voting starts ", start ? whenText(start) : "as soon as your poll is approved", "startAt"];
      } else {
        opening = ["Voting starts ", "as soon as your poll is approved", "startAt"];   // AWAITING APPROVAL, REJECTED
      }
      const closing = end ? [" and ends ", whenText(end), "endAt"] : [" and ", 'continues until you "End voting"', "endAt"];
      return [opening, closing];
    }

    // A repeated choice blocks leaving Step 3 and Go Live.
    function duplicateMessage(s = wizard) {
      const dup = firstDuplicateChoice(s.choicesText);
      return dup ? "\u201C" + dup + "\u201D is already a choice." : "";
    }

    function titleIsSet(s = wizard) {
      return s.title.trim() !== "" && !DEFAULT_TITLE.test(s.title);
    }

    function keywordsTotal(list) {
      return list.join(",").length;
    }

    function syncWizardDirty() {
      dirty = wizardDirty();
      if (dirty) armExitGuards();
      else disarmExitGuards();
    }

    // The open step's fields, taken into the answers. False when one of them cannot be kept as it stands.
    function takeFields() {
      if (!commitNotes() || !commitKeywords() || !commitChoices()) return false;
      syncWizardDirty();
      return true;
    }

    // Opens row `n`: Prev, a tap on a row, and Next on a poll that has gone live. On a poll being set up, what was
    // changed on the open step is saved first, without passing that step. A poll that has gone live keeps its changes
    // in hand until OK or Close, since one save may send it to be reviewed, which ends the editing.
    async function goToStep(n) {
      if (!takeFields()) return;
      if (wizard.step === 3 && n !== 3) {
        if (duplicateMessage()) {
          const box = card.querySelector('[id^="pollChoices-"]');
          if (box) box.focus();
          return;
        }
        if (!(await confirmChoiceDeletions())) return;
      }
      if (!existing && dirty && n !== wizard.step) {
        await once(() => leaveStep(n, false));
        return;
      }
      wizard.step = n;
      wizard.notice = "";
      renderWizard();
      revealOpenRow();
    }

    function sessionChoicesText() {
      return [...((session && session.poll.choices) || [])]
        .sort((a, b) => a.position - b.position)
        .map((c) => c.label)
        .join("\n");
    }

    function pendingVotedDeletions() {
      if (!session || editMode() !== "UPDATE") return [];
      const lines = new Set(choiceLines().map((l) => l.trim()).filter((l) => l.length > 0));
      return ((session.poll.choices) || [])
        .filter((c) => !lines.has(c.label.trim()) && (session.choiceCounts && session.choiceCounts[c.id] || 0) > 0)
        .map((c) => ({ id: c.id, label: c.label, votes: session.choiceCounts[c.id] }));
    }

    async function confirmChoiceDeletions() {
      const deletions = pendingVotedDeletions();
      if (deletions.length === 0) return true;
      const key = deletions.map((d) => d.id).sort().join(",");
      if (wizard.confirmedDeletions === key) return true;
      if (await askToDeleteChoices(deletions)) {
        wizard.confirmedDeletions = key;
        return true;
      }
      wizard.choicesText = sessionChoicesText();
      wizard.confirmedDeletions = null;
      syncWizardDirty();
      renderWizard();
      return false;
    }

    // ── The settings as a list ──
    // Five rows, one per step: the step's short name, its values in words and, while the poll is being set up, its
    // status. The wizard and the read-only face draw the same rows; `s` is the open wizard's answers or the stored
    // poll's, in the wizard's shape.

    function hasVisibleText(html) {
      const holder = el("div");
      holder.innerHTML = html || "";
      return holder.textContent.trim() !== "";
    }

    function whoLines(s) {
      const lines = [whoOption(s.who).label];
      if (s.who !== "public" && s.showVoters) lines.push(VOTERS_SWITCH_LABEL);
      const hasLinkMessage = s.hasLinkPreviewMessage !== undefined ? s.hasLinkPreviewMessage : hasVisibleText(s.linkPreviewMessageHtml);
      if (s.who === "link" && hasLinkMessage) lines.push("A Link Preview Message has been entered");
      const hasMessage = s.hasInvitationMessage !== undefined ? s.hasInvitationMessage : hasVisibleText(s.invitationMessageHtml);
      if (s.who === "invite" && hasMessage) lines.push("A Custom Invitation Email Message has been entered");
      return lines;
    }

    function titleLines(s) {
      // The title and the subtitle are set as on the poll’s card, so each is an element the sheet can name.
      const lines = [titleIsSet(s) ? el("span", "setup-row-title", s.title.trim()) : "No title yet"];
      if (s.subtitle.trim()) lines.push(el("span", "setup-row-subtitle", s.subtitle.trim()));
      if (s.notesHtml) {
        const notes = el("span", "setup-row-notes");
        notes.innerHTML = s.notesHtml;
        notes.querySelectorAll("br").forEach((br) => br.replaceWith(" "));
        if (notes.textContent.trim() !== "") {
          const line = el("span", "setup-row-notes-line", "Voting Notes: ");
          line.appendChild(notes);
          lines.push(line);
        }
      }
      if (s.who === "public" && s.keywords.length) lines.push("Found by searching for " + s.keywords.join(", "));
      return lines;
    }

    function choicesLines(s) {
      const labels = choiceLines(s).map((l) => l.trim());
      const named = labels.slice(0, SUMMARY_CHOICES_NAMED);
      const more = labels.length - named.length;
      const lines = [labels.length ? named.join(", ") + (more ? "... (" + more + (more === 1 ? " more choice)" : " more choices)") : "") : "No choices yet"];
      lines.push(...colorLines(s));
      if (s.who !== "public" && s.addChoices) lines.push("Voters may add choices");
      if (s.enteredOrder) lines.push("Shown in the order entered");
      return lines;
    }

    // Colors set by hand, each as a swatch; no line when every color is chosen automatically.
    function colorLines(s) {
      const colors = colorsOfLines(s);
      const colored = choiceLines(s).map((l) => l.trim()).filter((_label, i) => colors[i]);
      const lines = [];
      if (colored.length) {
        const line = el("span", "setup-row-colors", colored.length + (colored.length === 1 ? " color set by hand" : " colors set by hand"));
        for (const label of colored) {
          const swatch = el("span", "setup-row-swatch");
          paintSwatch(swatch, s.colors[label]);
          swatch.setAttribute("role", "img");
          swatch.setAttribute("aria-label", label + ": " + colorName(s.colors[label]));
          swatch.title = label + ": " + colorName(s.colors[label]);
          line.append(" ", swatch);
        }
        lines.push(line);
      }
      return lines;
    }

    function howLines(s) {
      const plan = howPlan(s);
      return [plan.kind === "unset" ? "Choices per voter not chosen yet" : "Voters select " + howPhrase(plan), s.mutable ? "Voters can change their vote" : "A vote is final"];
    }

    // Worded for the poll's state: a poll that has gone live reads the same in its wizard as on its read-only face.
    function whenLines(s) {
      const state = s.state || (s === wizard && existing ? wordedState() : "INITIALIZED");
      return [whenPhrases(state, startDate(s), endDate(s)).map(([lead, text]) => lead + text).join("")];
    }

    function settingsRows(s = wizard) {
      const lines = [whoLines(s), titleLines(s), choicesLines(s), howLines(s), whenLines(s)];
      return WIZARD_STEPS.map((st, i) => ({ n: st.n, name: st.short, valueLines: lines[i] }));
    }

    // What stops a step's values going live as they are, in one line, or "".
    function stepProblem(n, s = wizard) {
      if (n === 2) return titleIsSet(s) ? "" : "Give your poll a title.";
      if (n === 3) return duplicateMessage(s) || choicesProblem(s);
      if (n === 4) return s.multi === null ? "Choose how many choices a voter may select." : "";
      if (n === 5) return scheduleProblem(s);
      return "";
    }

    // A step is usable when its values could go live as they are, and valid when they pass its checks: today the
    // same test. A default counts as usable, never as done.
    function stepUsable(n, s = wizard) {
      return stepProblem(n, s) === "";
    }

    function stepValid(n, s = wizard) {
      return stepProblem(n, s) === "";
    }

    // The steps whose panel has been opened on this card: their rows no longer say Default.
    const visitedSteps = new Set();
    const stepVisited = (n) => visitedSteps.has(n);

    // A poll that has gone live has passed every step; one being set up, the steps left with the step button.
    function stepStatuses(s = wizard, seen = wizard.seen, everLive = existing) {
      return WIZARD_STEPS.map((st) => window.SetupChecklist.statusOf({
        seen: everLive || seen.has(st.n), usable: stepUsable(st.n, s), valid: stepValid(st.n, s)
      }));
    }

    // What the rows show: each step's status, a Done step's tick included on a poll that has gone live.
    // TWEAK19: See specs\20261217-050210-CREATEPOLL-TWEAKS for details.
    function shownStatuses() {
      return stepStatuses();
    }

    function stepProblems(s = wizard) {
      return WIZARD_STEPS.map((st) => stepProblem(st.n, s));
    }

    function stepReachable(n) {
      return window.SetupChecklist.reachable(n, [...wizard.seen], existing);
    }

    // The card's heading: the title and subtitle, drawn with the Poll Card's own classes. It names the phone dialog
    // that shows this card (cardDialog.js).
    function buildHeading(s) {
      const heading = el("header", "setup-heading");
      const title = el("p", "poll-title setup-heading-title", titleIsSet(s) ? s.title.trim() : "New poll");
      title.id = "card-title-" + current.pid;
      heading.appendChild(title);
      if (s.subtitle.trim()) heading.appendChild(el("p", "poll-subtitle setup-heading-subtitle", s.subtitle.trim()));
      return heading;
    }

    function buildChecklist() {
      if (wizard.step) visitedSteps.add(wizard.step);
      const rows = settingsRows();
      // As on the read view; the open Who row leaves the line to its step.
      if (current.canCopyLink && wizard.step !== 1 && wizard.who === "link" && storedWho() === "link") {
        rows[0] = { ...rows[0], action: copyLinkButton() };
      }
      return window.SetupChecklist.render({
        rows,
        statuses: shownStatuses(),
        visited: stepVisited,
        problems: stepProblems(),
        openStep: wizard.step,
        body: wizard.step ? buildStepPanel() : null,
        foot: hasFooter() ? buildFooter() : null,
        reachable: stepReachable,
        onOpen: (n) => { void goToStep(n); },
        // The head of the open row does what its step's OK does.
        onClose: () => { void once(finishStep); },
        final: wizardFinal(),
        after: wizardInviteRow()
      });
    }

    // Typing in a step updates the rows' values and tags in place, so the field being typed in keeps its focus.
    function refreshRowHeads() {
      const list = card.querySelector(".setup-list");
      if (list) window.SetupChecklist.refresh(list, { rows: settingsRows(), statuses: shownStatuses(), visited: stepVisited, problems: stepProblems(), final: wizardFinal(), after: wizardInviteRow() });
      const heading = card.querySelector(".setup-heading");
      if (heading) heading.replaceWith(buildHeading(wizard));
      const words = card.querySelector(".card-readonly-header .card-state-value");
      if (words) words.textContent = cardWords();
    }

    // The rows and the footer, for a change that also moves what the step button offers.
    function refreshWizardChrome() {
      refreshRowHeads();
      refreshFooter();
      card.querySelectorAll(".wizard-step-nav").forEach((nav) => nav.replaceWith(buildStepNav()));
    }

    function buildStep1() {
      const body = el("div", "wizard-step-body");
      const group = el("div", "m3-radio-list");
      group.setAttribute("role", "radiogroup");
      group.setAttribute("aria-label", "Who can vote?");
      for (const option of WHO_OPTIONS) {
        const section = el("div", "wizard-who-section");
        group.appendChild(section);
        section.appendChild(m3RadioRow("who", option.key, option.label, option.support, wizard.who === option.key, () => {
          // An open editor's text is kept before the redraw; one over its limit keeps the choice as it was.
          if (!commitNotes()) {
            const previous = group.querySelector('input[value="' + wizard.who + '"]');
            if (previous) previous.checked = true;
            return;
          }
          wizard.who = option.key;
          syncWizardDirty();
          renderWizard();
        }, false, infoButton(option.label, WHO_TITLE, whoHelp())));
        const more = [];
        if (option.key === "link" && wizard.who === "link") {
          more.push(m3RichTextField({
            key: "linkPreviewMessage", htmlKey: "linkPreviewMessageHtml", idPrefix: "pollLinkPreviewMessage-",
            label: "Link Preview Message",
            support: "Optional. If you would like a message to be displayed in a messaging app when the poll's link is shared, enter it here.",
            max: 100, editLabel: "Set Up link preview message",
            fieldClass: "m3-field--link-preview",
            placeholder: "enter your link preview message here"
          }).wrap);
        }
        if (option.key === "invite" && wizard.who === "invite") {
          more.push(m3RichTextField({
            key: "invitationMessage", htmlKey: "invitationMessageHtml", idPrefix: "pollInvitationMessage-",
            label: "Custom Email Message",
            support: "Optional. Added to the invitation email we send to the people you invite, and shown in the link preview when the poll's link is shared.",
            max: 1000, editLabel: "Set Up custom email message",
            fieldClass: "m3-field--email-message",
            placeholder: "enter your custom email message here"
          }).wrap);
        }
        if (option.key !== "public" && wizard.who === option.key) {
          // TWEAK05: See specs\20261217-050210-CREATEPOLL-TWEAKS for details.
          section.appendChild(buildVotersSwitch());
          const message = option.key === "link" ? wizard.linkPreviewMessageHtml : wizard.invitationMessageHtml;
          section.appendChild(moreOptions(1, more, hasVisibleText(message)));
        }
      }
      body.appendChild(group);
      return body;
    }

    const VOTERS_SWITCH_LABEL = "Users can see who voted for what";
    const VOTERS_SWITCH_HELP = [
      "No: votes are anonymous.",
      "Voters can see how many votes each choice has received, but not who cast them.",
      "Yes: a list of the voters and which choice(s) they voted for, will be available on the Poll Details page."
    ];

    const WHO_TITLE = "Who can vote";

    function whoHelp() {
      const blocks = WHO_OPTIONS.flatMap((option) => helpLines(option.label, option.help));
      if (wizard.who !== "public") blocks.push(...helpLines(VOTERS_SWITCH_LABEL, VOTERS_SWITCH_HELP));
      return blocks;
    }

    function buildVotersSwitch() {
      return yesNoGroup({
        key: "voters",
        label: VOTERS_SWITCH_LABEL,
        yes: "Yes: voters' names are shown with their choices.",
        no: "No: votes are anonymous.",
        checked: wizard.showVoters,
        info: infoButton(VOTERS_SWITCH_LABEL, WHO_TITLE, whoHelp()),
        groupClass: "m3-yesno--voters",
        onPick: (yes) => {
          // As for the radios: an open editor's text is kept, and one over its limit refuses the change.
          const editing = Object.keys(richEditors).length > 0;
          if (!commitNotes()) {
            const kept = card.querySelector('input[name="voters-' + current.pid + '"][value="' + (wizard.showVoters ? "yes" : "no") + '"]');
            if (kept) kept.checked = true;
            return;
          }
          wizard.showVoters = yes;
          howChanged();
          if (editing) {
            const again = card.querySelector('input[name="voters-' + current.pid + '"][value="' + (yes ? "yes" : "no") + '"]');
            if (again) again.focus();
          }
        }
      });
    }

    // Marks a field that may be left empty, beside its label.

    // Settings most polls leave alone, folded under one button. It stands open when one of them differs from its
    // default, and from then on as its creator left it.
    function moreOptions(stepNumber, children, differsFromDefault) {
      const wrap = el("div", "setup-more-wrap");
      const open = wizard.moreOpen[stepNumber] !== undefined ? wizard.moreOpen[stepNumber] : differsFromDefault;
      const button = el("button", "setup-more", "More advanced settings");
      button.type = "button";
      button.prepend(window.SetupChecklist.chevron("setup-more-chevron"));
      const region = el("div", "setup-more-region");
      region.id = "setupMore" + stepNumber + "-" + current.pid;
      region.setAttribute("role", "group");
      region.setAttribute("aria-label", "More advanced settings");
      region.hidden = !open;
      region.append(...children);
      button.setAttribute("aria-expanded", open ? "true" : "false");
      button.setAttribute("aria-controls", region.id);
      button.addEventListener("click", () => {
        const opened = button.getAttribute("aria-expanded") !== "true";
        wizard.moreOpen[stepNumber] = opened;
        button.setAttribute("aria-expanded", opened ? "true" : "false");
        region.hidden = !opened;
      });
      wrap.append(button, region);
      return wrap;
    }

    function optionGroup(...parts) {
      const group = el("div", "wizard-option-group");
      group.append(...parts);
      return group;
    }

    function yesNoGroup({ key, label, yes, no, checked, info, groupClass, onPick, noFirst, rowInfo, boxed }) {
      const group = el("div", "m3-yesno" + (groupClass ? " " + groupClass : "") + (boxed ? " wizard-option-group" : ""));
      const heading = el("div", "m3-row-heading m3-yesno-heading");
      const name = el("span", "m3-yesno-label", label);
      name.id = key + "Heading-" + current.pid;
      heading.append(...(info ? [name, info] : [name]));
      const list = el("div", "m3-radio-list");
      list.setAttribute("role", "radiogroup");
      list.setAttribute("aria-labelledby", name.id);
      const [yesLabel, yesSupport] = Array.isArray(yes) ? yes : [yes, null];
      const [noLabel, noSupport] = Array.isArray(no) ? no : [no, null];
      const yesRow = m3RadioRow(key, "yes", yesLabel, yesSupport, checked === true, () => onPick(true), false,
        rowInfo ? rowInfo(yesLabel) : undefined);
      const noRow = m3RadioRow(key, "no", noLabel, noSupport, checked !== true, () => onPick(false), false,
        rowInfo ? rowInfo(noLabel) : undefined);
      list.append(...(noFirst ? [noRow, yesRow] : [yesRow, noRow]));
      group.append(heading, list);
      return group;
    }

    function copyLinkButton() {
      const btn = el("button", "m3-tonal-btn card-copy-link", "Copy poll link");
      btn.type = "button";
      btn.setAttribute("aria-label", "Copy the link to your poll");
      btn.addEventListener("click", copyPollLink);
      return btn;
    }

    // Every Copy control (the Summary button, the link icon and the menu item) copies here,
    // first thing in the tap: iOS refuses a clipboard write once focus has moved or the
    // menu has closed, and the icon and menu item, which did both first, copied nothing.
    function copyPollLink() {
      return window.SharePoll.copy(current.pid);
    }

    // ── Step 2: Title and Notes ──
    // Underlined text fields: the label always above the input, an underline, the
    // supporting text below on the left, a counter below on the right, and an error
    // in place of the supporting text.
    function m3Field(labelText, id, supportText, info) {
      const wrap = el("div", "m3-field");
      const box = el("div", "m3-field-box");
      const label = el("label", "m3-field-label", labelText);
      label.setAttribute("for", id);
      let heading = label;
      if (info) {
        heading = el("span", "m3-row-heading");
        heading.append(label, info);
      }
      const below = el("div", "m3-field-below");
      const support = el("p", "m3-field-support", supportText);
      support.id = id + "-support";
      support.setAttribute("aria-live", "polite");
      const counter = el("span", "m3-field-counter");
      counter.setAttribute("aria-hidden", "true");
      below.append(support, counter);
      box.appendChild(heading);
      wrap.append(box, below);

      function setError(message) {
        support.textContent = message || supportText;
        wrap.classList.toggle("is-error", Boolean(message));
      }
      return { wrap, box, support, counter, setError };
    }

    // A single-line field that wraps and grows: a textarea whose Enter moves on.
    function m3TextField(labelText, id, supportText, max, value, onChange, onEnter, enterHint) {
      const field = m3Field(labelText, id, supportText);
      const input = el("textarea", "m3-field-input");
      input.id = id;
      input.rows = 1;
      input.maxLength = max;
      input.value = value;
      input.setAttribute("enterkeyhint", enterHint);
      input.setAttribute("aria-describedby", field.support.id);
      field.box.appendChild(input);

      function grow() {
        input.style.height = "auto";
        input.style.height = input.scrollHeight + "px";
      }
      function update() {
        field.counter.textContent = input.value.length + " / " + max;
        grow();
      }
      input.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" || event.isComposing) return;
        event.preventDefault();
        onEnter();
      });
      input.addEventListener("input", () => {
        // No newlines: pasted ones become spaces.
        if (/[\r\n]/.test(input.value)) {
          const caret = input.selectionStart;
          input.value = input.value.replace(/\r\n|[\r\n]/g, " ");
          input.setSelectionRange(caret, caret);
        }
        onChange(input.value);
        update();
      });
      requestAnimationFrame(grow);   // scrollHeight is only known once it is in the page
      update();
      return { ...field, input };
    }

    // Keywords: lower case letters, digits and spaces; no duplicates; 200 characters in total.
    // The keywords a list of lines holds: trimmed, single-spaced, each once.
    function keywordsFromText(text) {
      const list = [];
      for (const line of text.split("\n")) {
        const word = line.trim().replace(/ {2,}/g, " ");
        if (word && !list.includes(word)) list.push(word);
      }
      return list;
    }

    function keywordsProblem() {
      return keywordsTotal(wizard.keywords) > KEYWORDS_TOTAL_MAX
        ? "Keywords can total at most " + KEYWORDS_TOTAL_MAX + " characters."
        : "";
    }

    function openKeywordsList() {
      if (!commitNotes()) return;
      wizard.keywordsOpen = true;
      wizard.moreOpen[2] = true;
      renderWizard();
      const box = card.querySelector("textarea#pollKeywords-" + current.pid);
      if (box) box.focus();
    }

    // Closes the keywords list. It stays open, and nothing may go on, while the keywords are too long to keep.
    function commitKeywords() {
      if (!wizard || !wizard.keywordsOpen) return true;
      const box = card.querySelector("textarea#pollKeywords-" + current.pid);
      if (box) wizard.keywords = keywordsFromText(box.value);
      if (keywordsProblem()) {
        if (box) box.focus();
        return false;
      }
      wizard.keywordsOpen = false;
      syncWizardDirty();
      renderWizard();
      return true;
    }

    // The keywords are edited like the choices: a box that shows them with commas between, and opens a plain list
    // with one keyword on each line.
    function m3KeywordsField() {
      const id = "pollKeywords-" + current.pid;
      const field = m3Field("Keywords", id, wizard.keywordsOpen ? "Enter keywords, one per line." : "Keywords are used by Search.");
      field.wrap.classList.add("m3-field--keywords");
      const host = el("div", "wizard-keywords");
      field.box.appendChild(host);
      let input = null;

      function update() {
        field.counter.textContent = keywordsTotal(wizard.keywords) + " / " + KEYWORDS_TOTAL_MAX;
        field.setError(keywordsProblem());
      }

      if (wizard.keywordsOpen) {
        const box = input = el("textarea", "m3-field-input");
        box.id = id;
        box.rows = 3;
        box.spellcheck = false;
        box.autocapitalize = "none";
        box.placeholder = "enter keywords here";
        box.setAttribute("autocomplete", "off");
        box.setAttribute("enterkeyhint", "enter");
        box.setAttribute("aria-label", "Keywords");
        box.setAttribute("aria-describedby", field.support.id);
        box.value = wizard.keywords.join("\n");
        const grow = () => {
          box.style.height = "auto";
          box.style.height = box.scrollHeight + "px";
        };
        // Capitals become lower case, a comma starts a new line, and anything but letters, digits and spaces is dropped.
        const clean = (text) => text.toLowerCase().replace(/,/g, "\n").replace(/[^a-z0-9 \n]/g, "");
        box.addEventListener("input", () => {
          const text = clean(box.value);
          if (box.value !== text) {
            const caret = clean(box.value.slice(0, box.selectionStart)).length;
            box.value = text;
            box.setSelectionRange(caret, caret);
          }
          wizard.keywords = keywordsFromText(text);
          syncWizardDirty();
          update();
          grow();
          refreshWizardChrome();
        });
        const bar = el("div", "notes-editor-bar");
        const actions = el("div", "notes-editor-actions");
        const done = el("button", "notes-editor-done", "Done");
        done.type = "button";
        done.addEventListener("click", () => {
          if (!commitKeywords()) return;
          const preview = card.querySelector(".wizard-choices-preview#" + id);
          if (preview) preview.focus();
        });
        actions.append(done);
        bar.append(actions);
        host.append(bar, box);
        requestAnimationFrame(grow);   // scrollHeight is only known once it is in the page
      } else {
        const preview = input = el("div", "wizard-choices-preview");
        const lines = el("div", "wizard-choices-lines");
        if (wizard.keywords.length) {
          for (const word of wizard.keywords) lines.appendChild(el("div", null, word));
        } else {
          lines.textContent = "enter keywords here";
          lines.classList.add("is-placeholder");
        }
        preview.appendChild(lines);
        openFromBox(preview, id, "Set Up keywords", field.support.id, openKeywordsList);
        host.appendChild(preview);
      }
      update();
      return { ...field, input };
    }

    function commitNotes() {
      return Object.values(richEditors).every((editor) => editor.commit());
    }

    function m3NotesField() {
      return m3RichTextField({
        key: "notes", htmlKey: "notesHtml", idPrefix: "pollNotes-", label: "Voting Notes",
        support: "Optional notes to guide the voters",
        max: window.NotesEditor.NOTES_MAX, editLabel: "Set Up notes",
        info: infoButton("Voting Notes", "Voting Notes", helpLines(null, NOTES_HELP)),
        fieldClass: "m3-field--poll-notes",
        placeholder: "enter voting notes here"
      });
    }

    const NOTES_HELP = [
      "When the Title, Subtitle and Choices aren't explanatory enough, you can give the voters the information they need to be able to cast their vote.",
      "This could be an explanation of what each choice represents.",
      "This could also be an explanation of why the Poll Creator launched the poll and how the results can give them feedback on the topic.",
      "The Voting Notes appear on the Poll Details view."
    ];


    function m3RichTextField({ key, htmlKey, idPrefix, label, support, max, editLabel, info, fieldClass, supportAbove, placeholder }) {
      const id = idPrefix + current.pid;
      const field = m3Field(label, id, support, info);
      field.wrap.classList.add("m3-field--notes");
      if (fieldClass) field.wrap.classList.add(fieldClass);
      if (supportAbove) {
        field.wrap.classList.add("m3-field--support-above");
        field.box.appendChild(field.support);
      }
      const host = el("div", "wizard-notes");
      field.box.appendChild(host);

      function showPreview() {
        const preview = el("div", "wizard-notes-preview");
        const text = el("div", "wizard-notes-text");
        text.innerHTML = wizard[htmlKey];
        // Drawn by the sheet while the field is empty, so the box itself stays empty.
        if (placeholder && !hasVisibleText(wizard[htmlKey])) preview.dataset.placeholder = placeholder;
        preview.appendChild(text);
        openFromBox(preview, id, editLabel, field.support.id, openEditor);
        host.replaceChildren(preview);
        field.counter.textContent = wizard[key].length + " / " + max;
        return preview;
      }

      function openEditor() {
        field.counter.textContent = "";
        const editor = richEditors[key] = window.NotesEditor.open(host, {
          html: wizard[htmlKey],
          max,
          label,
          onInput: () => {
            syncWizardDirty();
            refreshWizardChrome();
          },
          onDone: (text, html) => {
            wizard[key] = text;
            wizard[htmlKey] = html;
          },
          onClose: () => {
            // Only its own registration: an editor reopened on this field since is another one.
            if (richEditors[key] === editor) delete richEditors[key];
            if (!wizard || !host.isConnected) return;
            syncWizardDirty();
            refreshWizardChrome();
            showPreview().focus();
          }
        });
      }

      showPreview();
      return field;
    }

    function buildStep2() {
      const body = el("div", "wizard-step-body wizard-fields");
      const isPublic = wizard.who === "public";
      let subtitle = null;
      let keywords = null;

      const title = m3TextField("Title", "pollTitle-" + current.pid, "",
        TITLE_MAX, wizard.title,
        (value) => {
          wizard.title = value;
          syncWizardDirty();
          showTitleError();
          refreshWizardChrome();
        },
        () => subtitle.input.focus(), "next");
      title.input.placeholder = "enter your new poll title here";
      function showTitleError() {
        title.setError(wizard.titleTouched && !titleIsSet() ? "Give your poll a title." : "");
      }
      title.input.addEventListener("blur", () => {
        wizard.titleTouched = true;
        showTitleError();
      });
      showTitleError();

      subtitle = m3TextField("Subtitle", "pollSubtitle-" + current.pid, "Optional",
        SUBTITLE_MAX, wizard.subtitle,
        (value) => {
          wizard.subtitle = value;
          syncWizardDirty();
          refreshWizardChrome();
        },
        () => window.SetupChecklist.stepButton(subtitle.input.closest(".wizard-panel"))?.focus(),
        isPublic ? "next" : "done");

      title.wrap.classList.add("m3-field--inline");
      subtitle.wrap.classList.add("m3-field--inline");
      // The notes and the keywords are settings most polls leave alone.
      const notes = m3NotesField();
      notes.wrap.classList.add("m3-field--side-label");
      const more = [notes.wrap];
      // Keywords are for public polls only; on a private poll they are kept but hidden.
      if (isPublic) {
        keywords = m3KeywordsField();
        keywords.wrap.classList.add("m3-field--side-label");
        more.push(keywords.wrap);
      }
      // The title and the subtitle stand in one bordered section, as the options of the other steps do.
      const naming = el("div", "wizard-field-group");
      naming.append(title.wrap, subtitle.wrap);
      body.append(naming,
        moreOptions(2, more, hasVisibleText(wizard.notesHtml) || (isPublic && wizard.keywords.length > 0)));
      return body;
    }


    function storedChoiceLabels() {
      return new Set(existing ? ((session && session.poll.choices) || []).map((c) => c.label.trim()) : []);
    }

    function openChoicesList() {
      wizard.choicesOpen = true;
      wizard.choicesAtOpen = wizard.choicesText;
      redrawChoicesField();
      const box = card.querySelector("textarea#pollChoices-" + current.pid);
      if (box) box.focus();
    }

    function closeChoicesList() {
      const box = card.querySelector("textarea#pollChoices-" + current.pid);
      if (box) {
        wizard.choicesText = sanitizeChoicesText(box.value, box.selectionStart,
          { keepCaretLine: false, maxLabel: runtime.choiceLabelMax, storedLabels: storedChoiceLabels() }).text;
      }
      wizard.choicesTouched = true;
      wizard.choicesOpen = false;
      syncWizardDirty();
    }

    // Only the field is drawn again, so the focus stays where it is in the rest of the step.
    function redrawChoicesField() {
      const field = card.querySelector(".m3-field--choices");
      if (field) field.replaceWith(buildChoicesField());
    }

    // The focus has gone elsewhere: the list closes with what was typed. Another window taking the focus leaves it open.
    function leaveChoicesList() {
      if (!wizard || !wizard.choicesOpen) return;
      const field = card.querySelector(".m3-field--choices");
      if (!field || field.contains(document.activeElement)) return;
      closeChoicesList();
      redrawChoicesField();
      redrawColorControls();
    }

    // The colors list the choices by name, so they follow a changed list; a color being chosen stays in hand.
    function redrawColorControls() {
      const old = card.querySelector(".wizard-color-controls");
      if (!old || !wizard.manualColors || wizard.choicesText === wizard.choicesAtOpen) return;
      pruneColors();
      const expanded = old.querySelector('.wizard-color-btn[aria-expanded="true"]');
      const held = old.contains(document.activeElement) ? expanded || document.activeElement : null;
      const fresh = buildColorControls();
      old.replaceWith(fresh);
      const twin = held && Array.from(fresh.querySelectorAll(held.tagName)).find((other) =>
        other.getAttribute("aria-label") === held.getAttribute("aria-label") && other.value === held.value);
      if (!twin) return;
      twin.focus();
      if (expanded) twin.click();
    }

    function commitChoices() {
      if (!wizard || !wizard.choicesOpen) return true;
      closeChoicesList();
      renderWizard();
      return true;
    }

    function buildChoicesPreview(field, id) {
      const preview = el("div", "wizard-choices-preview");
      const lines = el("div", "wizard-choices-lines");
      const all = choiceLines();
      if (all.length) {
        for (const line of all) lines.appendChild(el("div", null, line));
      } else {
        lines.textContent = "Enter your choices here";
        lines.classList.add("is-placeholder");
      }
      preview.appendChild(lines);
      openFromBox(preview, id, "Set Up choices", field.support.id, openChoicesList);
      window.SetupChecklist.openOnFocus(preview, openChoicesList);
      field.box.appendChild(preview);
    }

    function openFromBox(box, id, label, describedBy, open) {
      box.id = id;
      box.tabIndex = 0;
      box.setAttribute("role", "button");
      box.setAttribute("aria-label", label);
      box.setAttribute("aria-describedby", describedBy);
      const locked = () => box.getAttribute("aria-disabled") === "true";
      box.addEventListener("click", () => {
        if (!locked()) open();
      });
      box.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        if (!locked()) open();
      });
    }

    function buildChoicesBar() {
      const bar = el("div", "choices-done-row");
      const actions = el("div", "notes-editor-actions");
      const done = el("button", "notes-editor-done", "Done");
      done.type = "button";
      done.addEventListener("click", () => {
        closeChoicesList();
        renderWizard();
        // Not the closed field: the focus would open it again.
        window.SetupChecklist.stepButton(card.querySelector(".wizard-panel"))?.focus();
      });
      actions.append(done);
      bar.append(actions);
      return bar;
    }

    function buildChoicesField() {
      const id = "pollChoices-" + current.pid;
      const field = m3Field("Choices", id, wizard.choicesOpen ? "Enter each Choice on a new line." : "");
      field.wrap.classList.add("m3-field--choices");
      field.wrap.classList.add("wizard-option-group");
      // No label (the step heading names it), a placeholder instead, and an
      // accessible name for screen readers.
      field.box.querySelector(".m3-field-label").remove();
      let box = null;
      if (wizard.choicesOpen) {
        box = el("textarea", "m3-field-input");
        box.id = id;
        box.rows = 4;
        box.spellcheck = false;
        box.placeholder = "Enter your choices here";
        box.setAttribute("aria-label", "Choices");
        box.value = wizard.choicesText;
        box.setAttribute("enterkeyhint", "enter");
        box.setAttribute("aria-describedby", field.support.id);
        field.box.append(box);
        // TWEAK37: See specs\20261217-050210-CREATEPOLL-TWEAKS for details. The count, the help or the error, and Done
        // share the bar at the field's foot.
        const bar = buildChoicesBar();
        bar.prepend(field.wrap.querySelector(":scope > .m3-field-below"));
        field.wrap.append(bar);
        window.SetupChecklist.whenLeft(field.wrap, leaveChoicesList);
      } else {
        buildChoicesPreview(field, id);
      }

      function grow() {
        if (!box) return;
        box.style.height = "auto";
        box.style.height = box.scrollHeight + "px";
      }
      function update() {
        // Names its unit, so it is not read as the 35-character cap beside it.
        field.counter.textContent = choiceLines().length + " / " + runtime.maxChoices + " choices";
        grow();
      }
      function problem() {
        return wizard.choicesTouched ? choicesProblem() : "";
      }
      // A duplicate wins, since it blocks; then a message from the rules; otherwise
      // the field shows why it cannot be published.
      function setError(message) {
        const duplicate = duplicateMessage();
        field.wrap.classList.toggle("is-duplicate", Boolean(duplicate));
        field.setError(duplicate || message || problem());
      }
      // Any paste (the button, Ctrl+V, long-press) drops repeated choices, keeping
      // the first, and says how many went.
      function insertPasted(text, start, end) {
        text = text.replace(/\r\n?/g, "\n");
        const before = box.value.slice(0, start);
        const joined = before + text + box.value.slice(end);
        const result = withoutDuplicateChoices(joined);
        const caretAfter = withoutDuplicateChoices(before + text).text.length;
        box.value = result.text;
        const caret = Math.min(caretAfter, box.value.length);
        box.setSelectionRange(caret, caret);
        box.dispatchEvent(new Event("input"));
        if (result.removed) {
          snackbar(result.removed === 1 ? "1 duplicate was removed." : result.removed + " duplicates were removed.");
        }
        return result.removed;
      }
      if (box) box.addEventListener("paste", (event) => {
        const text = event.clipboardData && event.clipboardData.getData("text/plain");
        if (!text) return;
        event.preventDefault();
        insertPasted(text, box.selectionStart, box.selectionEnd);
      });
      if (box) wireChoicesBox(box, {
        maxLabel: runtime.choiceLabelMax,
        storedLabels: storedChoiceLabels(),
        setError,
        onInput: () => {
          wizard.choicesText = box.value;
          syncWizardDirty();
          update();
          refreshWizardChrome();
        },
        onBlur: () => {
          wizard.choicesText = box.value;
          wizard.choicesTouched = true;
          syncWizardDirty();
          setError("");
          update();
          refreshRowHeads();
        }
      });

      update();
      setError("");
      requestAnimationFrame(grow);   // scrollHeight is only known once it is in the page
      return field.wrap;
    }

    function buildStep3() {
      const body = el("div", "wizard-step-body wizard-fields");
      body.append(buildChoicesField());
      const addedBy = buildAddedByList();
      if (addedBy) body.appendChild(addedBy);
      if (!wizard.choicesOpen) pruneColors();
      const mayAdd = wizard.who !== "public";
      body.appendChild(moreOptions(3, [buildColorControls(), ...(mayAdd ? [buildAddChoicesSwitch()] : []), buildEnteredOrderSwitch()],
        wizard.manualColors || wizard.enteredOrder || (mayAdd && wizard.addChoices)));
      return body;
    }

    const ENTERED_ORDER_LABEL = "What order are the Choices displayed on the Poll Card?";

    const ENTERED_ORDER_HELP = [
      { heading: "Results order", text: "The choices are displayed with the choices receiving the most votes at the top of the Poll card and the choices with the least votes at the bottom." } ,
      { text: 
        "This order makes it clear which choices have the most votes by the order, " +
        "as well as by the size of the bar. " },
      { text: 
         "This is the default order." },
      { text: 
        "Here are some examples of Results Order: "},
      { examples: [
        ["Netflix", "Amazon Prime Video", "Disney+", "Paramount+", "HBO Max",  "Apple TV+"],
        [ "U.S. Football", "Basketball", "Hockey", "Football/Soccer", "Rugby", "Golf", "Tennis"]
      
        ] 
      },
      { heading: "Order entered in Choices", text: "The choices are displayed in the order you entered them." },
      { text: "This order makes sense when the Choices have a logical order, " +
        "such as consecutive dates, or a sequence of numbers." },
      { text: "The size of the bar and the percentage label indicates which choices have the most votes."  },
      { text: "Here are some examples of Order entered in Choices: " },
      { examples: [
        ["2020", "2021", "2022", "2023", "2024", "2025", "2026"],
        ["5 Stars", "4 Stars", "3 Stars", "2 Stars", "1 Star"],
        ["< $50,000", "$50,000-$100,000", "$100,000-$200,000", "$200,000-$500,000", "$500,000-$1,000,000", "> $1,000,000"]
        ] 
      }
    ];

    function buildEnteredOrderSwitch() {
      return yesNoGroup({
        key: "enteredOrder",
        label: ENTERED_ORDER_LABEL,
        yes: ["Order entered above", "choices are displayed to the user in the order you entered them above"],
        no: ["Results order", "choices are displayed to the user with most votes at the top"],
        noFirst: true,
        checked: wizard.enteredOrder,
        rowInfo: (rowLabel) => infoButton(rowLabel, choicesTitle(), choicesHelp()),
        groupClass: "m3-yesno--entered-order",
        boxed: true,
        onPick: (yes) => { wizard.enteredOrder = yes; howChanged(); }
      });
    }

    const CHOICES_TITLE = "Choices";

    function choicesTitle() {
      return wizard.who === "public" ? ENTERED_ORDER_LABEL : CHOICES_TITLE;
    }

    function choicesHelp() {
      const blocks = [...ENTERED_ORDER_HELP];
      if (wizard.who !== "public") {
        const [first, ...rest] = ADD_CHOICES_HELP;
        blocks.push({ heading: ADD_CHOICES_LABEL, text: first }, ...rest.map((text) => ({ text })));
      }
      return blocks;
    }

    // The voters who added choices, in choice order; the names reach this card only.
    function buildAddedByList() {
      const added = [...(current.choices || [])].sort((a, b) => a.position - b.position)
        .filter((c) => c.addedByName);
      if (!added.length) return null;
      const list = el("ul", "wizard-added-by");
      list.setAttribute("aria-label", "Choices added by voters");
      for (const choice of added) list.appendChild(el("li", null, choice.label + ": Added by " + choice.addedByName));
      return list;
    }

    // ── Colors, under More options on the Choices step ──
    function colorName(hex) {
      if (!hex) return "Automatic";
      const entry = runtime.barPalette.find((c) => c.hex === hex);
      return entry ? entry.name : hex;
    }

    function colorDot(hex) {
      const dot = el("span", "wizard-color-dot" + (hex ? "" : " is-automatic"));
      if (hex) paintSwatch(dot, hex);
      dot.setAttribute("aria-hidden", "true");
      return dot;
    }

    function paintColorButton(button, hex) {
      const arrow = el("span", "wizard-color-arrow", "\u25BE");
      arrow.setAttribute("aria-hidden", "true");
      button.replaceChildren(colorDot(hex), el("span", "wizard-color-name", colorName(hex)), arrow);
    }

    const COLORS_SWITCH_LABEL = "Select colors for the poll choices";

    function buildColorsSwitch() {
      return yesNoGroup({
        key: "colors",
        label: COLORS_SWITCH_LABEL,
        yes: "Yes: manually select colors for one or more choices below.",
        no: "No: colors are automatically assigned.",
        checked: wizard.manualColors,
        groupClass: "m3-yesno--colors",
        boxed: true,
        onPick: (yes) => { wizard.manualColors = yes; howChanged(); }
      });
    }

    // The colors: whether they are set by hand and, when they are, one picker per choice.
    function buildColorControls() {
      const body = el("div", "wizard-color-controls");
      body.appendChild(buildColorsSwitch());
      if (!wizard.manualColors) return body;
      const labels = choiceLines().map((line) => line.trim());
      if (!labels.length) {
        body.appendChild(el("p", "wizard-colors-empty",
          "Add your choices first, then choose their colors."));
        return body;
      }
      body.appendChild(el("p", "wizard-colors-help", "Optional. Leave a choice on Automatic and an appropriate color is automatically assigned."));

      const popover = el("div", "wizard-color-popover");
      popover.hidden = true;
      popover.setAttribute("role", "radiogroup");
      popover.setAttribute("aria-label", "Colors");
      let opened = null;

      function swatchButton(hex, name) {
        const swatch = el("button", "wizard-swatch wizard-swatch-outlined" + (hex ? "" : " wizard-swatch-automatic"));
        swatch.type = "button";
        swatch.setAttribute("role", "radio");
        swatch.setAttribute("aria-label", name);
        swatch.title = name;
        swatch.dataset.color = hex || "";
        swatch.appendChild(hex ? el("span", "wizard-swatch-fill") : el("span", "wizard-swatch-fill is-automatic"));
        if (hex) paintSwatch(swatch.firstChild, hex);
        swatch.appendChild(el("span", "wizard-swatch-check", "\u2713"));
        if (!hex) swatch.appendChild(el("span", "wizard-swatch-name", name));
        swatch.addEventListener("click", () => chooseColor(hex));
        return swatch;
      }
      popover.appendChild(swatchButton(null, "Automatic"));
      for (const color of runtime.barPalette) popover.appendChild(swatchButton(color.hex, color.name));

      const allSwatches = () => Array.from(popover.querySelectorAll(".wizard-swatch"));

      function paintSwatches(hex) {
        for (const swatch of allSwatches()) {
          const chosen = (swatch.dataset.color || null) === (hex || null);
          swatch.setAttribute("aria-checked", chosen ? "true" : "false");
          swatch.classList.toggle("is-chosen", chosen);
          swatch.tabIndex = chosen ? 0 : -1;
        }
      }

      function focusSwatch(swatch) {
        for (const other of allSwatches()) other.tabIndex = other === swatch ? 0 : -1;
        swatch.focus();
      }

      function dismissOnOutsidePress(event) {
        if (!popover.isConnected) {
          document.removeEventListener("pointerdown", dismissOnOutsidePress);
          return;
        }
        if (popover.contains(event.target) || (event.target.closest && event.target.closest(".wizard-color-btn"))) return;
        const holdsFocus = popover.contains(document.activeElement);
        closePopover();
        if (holdsFocus) opened.button.focus();
      }

      function closePopover() {
        popover.hidden = true;
        document.removeEventListener("pointerdown", dismissOnOutsidePress);
        if (opened) opened.button.setAttribute("aria-expanded", "false");
      }

      function placePopover(button) {
        popover.classList.remove("wizard-color-popover--above");
        const height = popover.offsetHeight;
        const room = window.innerHeight - button.getBoundingClientRect().bottom;
        if (room < height && button.getBoundingClientRect().top > height) {
          popover.classList.add("wizard-color-popover--above");
        }
      }

      function openPopover(button, label) {
        if (opened && opened.button !== button) closePopover();
        opened = { button, label };
        button.parentElement.appendChild(popover);
        button.setAttribute("aria-expanded", "true");
        popover.setAttribute("aria-label", "Color for " + label);
        paintSwatches(wizard.colors[label]);
        popover.hidden = false;
        placePopover(button);
        focusSwatch(allSwatches().find((swatch) => swatch.tabIndex === 0) || allSwatches()[0]);
        document.addEventListener("pointerdown", dismissOnOutsidePress);
      }

      popover.addEventListener("keydown", (event) => {
        const swatches = allSwatches();
        const at = swatches.indexOf(document.activeElement);
        const move = {
          ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1,
          Home: 0, End: swatches.length - 1
        }[event.key];
        if (move !== undefined) {
          event.preventDefault();
          focusSwatch(swatches[Math.max(0, Math.min(swatches.length - 1, move))]);
        } else if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          if (at >= 0) swatches[at].click();
        } else if (event.key === "Escape" || event.key === "Tab") {
          event.preventDefault();
          event.stopPropagation();
          closePopover();
          opened.button.focus();
        }
      });
      popover.addEventListener("keyup", (event) => {
        if (event.key === " ") event.preventDefault();
      });

      function chooseColor(hex) {
        const { button, label } = opened;
        if (hex) wizard.colors[label] = hex;
        else delete wizard.colors[label];
        paintColorButton(button, hex);
        closePopover();
        button.focus();
        syncWizardDirty();
        refreshWizardChrome();
      }

      const list = el("ul", "wizard-color-list");
      for (const label of labels) {
        const row = el("li", "wizard-color-row");
        const text = el("span", "wizard-color-label", label);
        text.title = label;
        const button = el("button", "wizard-color-btn");
        button.type = "button";
        button.setAttribute("aria-haspopup", "true");
        button.setAttribute("aria-expanded", "false");
        button.setAttribute("aria-label", "Color for " + label);
        paintColorButton(button, wizard.colors[label]);
        button.addEventListener("click", () => {
          if (!popover.hidden && opened && opened.button === button) closePopover();
          else openPopover(button, label);
        });
        row.append(text, button);
        list.appendChild(row);
      }
      body.append(list, popover);
      return body;
    }

    // ── The How step ──
    // Two Material radio lists, as Step 1's. "One or more choices" opens no range or
    // exact count (storedHow).
    function m3RadioRow(name, value, label, support, checked, onPick, disabled, info) {
      const row = el(info ? "div" : "label", "m3-radio-item" + (disabled ? " is-disabled" : ""));
      const input = el("input", "m3-radio");
      input.type = "radio";
      input.name = name + "-" + current.pid;
      input.value = value;
      input.checked = checked;
      input.disabled = Boolean(disabled);
      input.addEventListener("change", () => { if (input.checked) onPick(); });
      const text = el("span", "m3-radio-text");
      const labelEl = el(info ? "label" : "span", "m3-radio-label");
      labelEl.append(...(Array.isArray(label) ? label : [label]));
      const supportEl = support ? el(info ? "label" : "span", "m3-radio-support", support) : null;
      if (info) {
        input.id = input.name + "-" + value;
        labelEl.htmlFor = input.id;
        if (supportEl) supportEl.htmlFor = input.id;
        const heading = el("span", "m3-row-heading");
        heading.append(labelEl, info);
        text.appendChild(heading);
        // A row with a help button cannot be one label, so its two labels leave gaps: the padding, the space
        // between the lines and the room beside them. A click there selects the option too.
        row.addEventListener("click", (event) => {
          if (input.disabled || event.target.closest("button, a, input, label")) return;
          input.click();
        });
      } else {
        text.appendChild(labelEl);
      }
      if (supportEl) text.appendChild(supportEl);
      row.append(input, text);
      return row;
    }

    // Redraw the step and keep focus on the control that changed.
    function howChanged() {
      const a = document.activeElement;
      let key = null;
      if (a && (a.tagName === "SELECT" || a.type === "datetime-local")) {
        key = a.tagName.toLowerCase() + '[aria-label="' + a.getAttribute("aria-label") + '"]';
      }
      else if (a && a.type === "radio") key = 'input[name="' + a.name + '"][value="' + a.value + '"]';
      syncWizardDirty();
      renderWizard();
      const target = key && card.querySelector(key);
      if (target) target.focus();
    }

    function buildHowStep() {
      const body = el("div", "wizard-step-body wizard-how");
      const plan = howPlan();
      const n = plan.n;

      const manyQuestion = el("p", "wizard-question", "How many choices may a voter select?");
      const many = el("div", "m3-radio-list");
      many.setAttribute("role", "radiogroup");
      many.setAttribute("aria-label", "How many choices may a voter select?");
      const canMulti = n >= 2;
      many.appendChild(m3RadioRow("howmany", "one", "One choice", "Voters select a single choice.",
        plan.kind === "one", () => { wizard.multi = false; howChanged(); }, false, howInfo("One choice")));
      many.appendChild(m3RadioRow("howmany", "multi", "One or more choices",
        canMulti ? "Voters select several choices." : "Add at least 2 choices in Step 3 first.",
        plan.multi, () => { wizard.multi = true; howChanged(); }, !canMulti, howInfo("One or more choices")));
      body.appendChild(optionGroup(manyQuestion, many));

      // Can voters change their vote?
      const changeQuestion = el("p", "wizard-question", "Can voters change their vote?");
      const change = el("div", "m3-radio-list");
      change.setAttribute("role", "radiogroup");
      change.setAttribute("aria-label", "Can voters change their vote?");
      // "Yes" first, and the default (a new poll is Dynamic-Vote).
      change.append(
        m3RadioRow("mutable", "change", "Yes, as often as they like until voting ends",
          "Voters can change their vote until voting ends.",
          wizard.mutable, () => { wizard.mutable = true; howChanged(); }, false,
          howInfo("Yes, as often as they like until voting ends")),
        m3RadioRow("mutable", "final", "No, their first vote is final", "Once a vote is cast, it cannot be changed.",
          !wizard.mutable, () => { wizard.mutable = false; howChanged(); }, false, howInfo("No, their first vote is final"))
      );
      body.appendChild(optionGroup(changeQuestion, change));
      return body;
    }

    const HOW_HELP = {
      "How many choices may a voter select?" : [
        "One choice: a voter may select exactly one choice.", 
        "One or more choices: a voter may select one or more choices."
      ],
      "Can voters change their vote?" : 
      [
        "Yes: a voter may change their vote as often as they like until voting ends. The latest vote counts.",
        "No: the first vote is final and cannot be changed."
      ]
    };

    function howInfo(label) {
      return infoButton(label, "How to vote", Object.entries(HOW_HELP).flatMap(([heading, lines]) => helpLines(heading, lines)));
    }

    const ADD_CHOICES_LABEL = "Voters may add choices";
    const ADD_CHOICES_HELP = [
      "No: only you set the choices. (the default)",
      "Yes: anyone who may vote on your poll can add a choice until voting ends, up to the most choices a poll may have.",
      "This is only available for Private polls."
    ];

    function buildAddChoicesSwitch() {
      return yesNoGroup({
        key: "addChoices",
        label: ADD_CHOICES_LABEL,
        yes: ["Yes", "voters can add a choice until voting ends."],
        no: ["No", "only you set the choices."],
        checked: wizard.addChoices,
        rowInfo: (rowLabel) => infoButton(ADD_CHOICES_LABEL + ": " + rowLabel, choicesTitle(), choicesHelp()),
        groupClass: "m3-yesno--add-choices",
        boxed: true,
        onPick: (yes) => { wizard.addChoices = yes; howChanged(); }
      });
    }

    // ── The When step ──
    // Two radio lists; "starts on" / "ends on" carry a datetime-local control
    // inline. Picking a date selects its option. Any change answers the When step.
    function dayAt9Tomorrow() {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      d.setHours(9, 0, 0, 0);
      return d;
    }

    function weekAfter(from) {
      const d = new Date(from.getTime());
      d.setDate(d.getDate() + 7);
      d.setSeconds(0, 0);
      return d;
    }

    function whenChanged() {
      howChanged();
    }

    function m3DateTime(value, ariaLabel, onChange) {
      const input = el("input", "m3-datetime");
      input.type = "datetime-local";
      input.value = value;
      input.setAttribute("aria-label", ariaLabel);
      input.addEventListener("change", () => onChange(input.value));
      return input;
    }

    function opensPicker(row, ariaLabel, onPick) {
      row.addEventListener("click", (event) => {
        const radio = row.querySelector(".m3-radio");
        if (radio.disabled) return;
        if (event.target.type === "datetime-local") {
          showDatePicker(event.target);
          return;
        }
        if (event.target === radio && event.detail === 0) return;
        event.preventDefault();
        if (!radio.checked) onPick();
        showDatePicker(card.querySelector('input[aria-label="' + ariaLabel + '"]'));
      });
      return row;
    }

    // https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/showPicker
    function showDatePicker(input) {
      if (!input || input.disabled || typeof input.showPicker !== "function") return;
      try {
        input.showPicker();
      } catch {
        return;
      }
    }

    function buildWhenStep() {
      const body = el("div", "wizard-step-body wizard-how wizard-when");

      function pickStart() {
        wizard.startMode = "on";
        wizard.lastDateEdited = "start";
        if (!wizard.startLocal) wizard.startLocal = toLocalInputValue(dayAt9Tomorrow().toISOString());
        whenChanged();
      }
      function pickEnd() {
        wizard.endMode = "on";
        wizard.lastDateEdited = "end";
        if (!wizard.endLocal) {
          wizard.endLocal = toLocalInputValue(weekAfter(startDate() || new Date()).toISOString());
        }
        whenChanged();
      }

      // When does voting start? The question is not drawn: its help button stands on the group's first option.
      const startGroup = optionGroup();
      const starts = el("div", "m3-radio-list");
      starts.setAttribute("role", "radiogroup");
      starts.setAttribute("aria-label", "When does voting start?");
      const startInput = m3DateTime(wizard.startLocal, "Start date and time", (v) => {
        wizard.startMode = "on";
        wizard.startLocal = v;
        wizard.lastDateEdited = "start";
        whenChanged();
      });
      starts.append(
        m3RadioRow("starts", "now", "Poll starts immediately", 'Voting starts after "Go Live".',
          wizard.startMode === "now", () => { wizard.startMode = "now"; whenChanged(); }, false, whenInfo("When does voting start?")),
        opensPicker(m3RadioRow("starts", "on", ["Poll starts on ", startInput], "",
          wizard.startMode === "on", pickStart), "Start date and time", pickStart)
      );
      startGroup.appendChild(starts);
      body.appendChild(startGroup);
      const problem = scheduleProblem();
      if (problem === START_AFTER_END) startGroup.appendChild(scheduleError(problem, startInput));
      const start = startDate();
      if (start && start < new Date() && (!existing || canChange("startAt"))) {
        const note = el("p", "wizard-note", 'This is in the past: voting starts after "Go Live".');
        note.setAttribute("role", "status");
        startGroup.appendChild(note);
      }

      // When does voting end?
      const endGroup = optionGroup();
      const ends = el("div", "m3-radio-list");
      ends.setAttribute("role", "radiogroup");
      ends.setAttribute("aria-label", "When does voting end?");
      const endInput = m3DateTime(wizard.endLocal, "End date and time", (v) => {
        wizard.endMode = "on";
        wizard.endLocal = v;
        wizard.lastDateEdited = "end";
        whenChanged();
      });
      ends.append(
        m3RadioRow("ends", "none", "Poll has no end date", 'Voting continues until you "End voting".',
          wizard.endMode === "none", () => { wizard.endMode = "none"; whenChanged(); }, false, whenInfo("When does voting end?")),
        opensPicker(m3RadioRow("ends", "on", ["Poll ends on ", endInput], "",
          wizard.endMode === "on", pickEnd), "End date and time", pickEnd)
      );
      endGroup.appendChild(ends);
      body.appendChild(endGroup);
      if (problem && problem !== START_AFTER_END) body.appendChild(scheduleError(problem, endInput));

      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const tz = el("p", "wizard-tz", "Times are in your time zone" + (zone ? " (" + zone + ")." : "."));
      tz.appendChild(infoButton("Time zone", "When to vote", WHEN_HELP));
      body.appendChild(tz);
      return body;

      function scheduleError(text, input) {
        const error = el("p", "wizard-error", text);
        error.setAttribute("role", "alert");
        error.id = "scheduleError-" + current.pid;
        input.setAttribute("aria-describedby", error.id);
        input.setAttribute("aria-invalid", "true");
        return error;
      }
    }

    const WHEN_HELP = [
      ...helpLines("Poll starts immediately", [
        'Voting starts after "Go Live".',
        "On a public poll it starts once the poll has been reviewed."
      ]),
      ...helpLines("Poll starts on", [
        "Your poll waits until this date and time, then voting starts.",
        "Until then, anyone who opens it sees that voting has not started yet."
      ]),
      ...helpLines("Poll has no end date", ["Voting continues until you end it from its card."]),
      ...helpLines("Poll ends on", [
        "Voting ends at this date and time.",
        "The results stay available after it ends."
      ]),
      ...helpLines("Time zone", [
        "Dates and times are in your time zone.",
        "Voters see them in their own."
      ])
    ];

    function whenInfo(text) {
      return infoButton(text, "When to vote", WHEN_HELP);
    }

    // On an existing poll, what cannot change is shown disabled, with one line
    // saying why. Next still moves on.
    const LOCKED_BY_VOTES = "This can not change once your poll has votes.";
    const LOCKED_START = "Voting has started, so the start date can not change.";
    const LOCKED_CLOSED = "Voting has ended, so its dates can not change.";

    function lockStep(body, n) {
      const reasons = [];
      function lock(selector, reason) {
        const controls = body.querySelectorAll(selector);
        if (!controls.length) return;
        controls.forEach((control) => {
          if ("disabled" in control) control.disabled = true;
          else {
            control.setAttribute("aria-disabled", "true");
            control.tabIndex = -1;
          }
          const row = control.closest(".m3-radio-item, .m3-switch-row");
          if (row) row.classList.add("is-disabled");
        });
        if (!reasons.includes(reason)) reasons.push(reason);
      }
      const closed = ["CLOSED", "ARCHIVED"].includes(wordedState());
      // Step 1 locks per control: the two private options follow the sharing mode,
      // which a voted Private poll may still switch; the public option and the
      // anonymity switch follow the frozen visibility and anonymity.
      if (n === 1 && !canChange("pollVisibility")) lock('.m3-radio[value="public"], .m3-yesno--voters .m3-radio', LOCKED_BY_VOTES);
      if (n === 1 && !canChange("pollSharingMode")) lock('.m3-radio[value="link"], .m3-radio[value="invite"]', LOCKED_BY_VOTES);
      if (n === 2 && !canChange("keywords")) lock(".wizard-keywords .wizard-choices-preview, .wizard-keywords .m3-field-input", LOCKED_BY_VOTES);
      if (n === 3 && !canChange("labels")) {
        lock(".m3-field-input, .wizard-choices-preview", LOCKED_BY_VOTES);
      }
      // The How step locks per control. Choice mode widens one way after votes, so only
      // the single-choice option locks on a voted Multiple-Choice poll.
      if (n === 4 && !canChange("choiceMode")) lock('.m3-radio[value="one"]', LOCKED_BY_VOTES);
      if (n === 4 && !canChange("voteMutability")) lock('.m3-radio[value="change"], .m3-radio[value="final"]', LOCKED_BY_VOTES);
      if (n === 5) {
        if (!canChange("startAt")) {
          lock('input[name="starts-' + current.pid + '"], input[aria-label="Start date and time"]',
            closed ? LOCKED_CLOSED : LOCKED_START);
        }
        if (!canChange("endAt")) {
          lock('input[name="ends-' + current.pid + '"], input[aria-label="End date and time"]', LOCKED_CLOSED);
        }
      }
      if (reasons.length) {
        const note = el("p", "wizard-locked", reasons.join(" "));
        body.insertBefore(note, body.firstChild);
      }
    }

    // The open row's content: the step's question, then its controls. A step whose first control asks the question
    // again keeps its heading for assistive technology only.
    function buildStepPanel() {
      const panel = el("section", "wizard-panel");
      if (wizard.step === INVITE_STEP) {
        panel.appendChild(buildInviteBlock());
        return panel;
      }
      const st = WIZARD_STEPS[wizard.step - 1];
      const question = el("h3", "wizard-panel-heading", st.question);
      if (st.implied) question.classList.add("is-implied");
      panel.appendChild(question);
      const body = st.n === 1 ? buildStep1() : st.n === 2 ? buildStep2() : st.n === 3 ? buildStep3() :
        st.n === 4 ? buildHowStep() : buildWhenStep();
      if (existing) lockStep(body, st.n);
      panel.append(body, buildStepNav());
      window.SetupChecklist.wireKeys(panel, st.n);
      return panel;
    }

    // The buttons that move a step stand at the foot of the open step: Previous at the left, and at the right the
    // step's own button (Next Step, or Finish set-up on the last) or, for a poll that has gone live, a plain Next.
    function buildStepNav() {
      const nav = el("div", "wizard-step-nav");
      const duplicate = wizard.step === 3 && duplicateMessage();
      let forward;
      if (existing) {
        // Worded as while setting up; on the last step there is no step to name, and the button is unavailable.
        const following = WIZARD_STEPS[wizard.step];
        forward = footerButton("btn-header-ghost wizard-next wizard-next-step", following ? "Next Step: " + following.short : "Next Step",
          following ? "Go to " + following.name : "Next step", () => goToStep(wizard.step + 1));
        if (!following) forward.disabled = true;
      } else if (wizard.step < WIZARD_STEPS.length) {
        // TWEAK29: See specs\20261217-050210-CREATEPOLL-TWEAKS for details. The last step has no step button: OK finishes it.
        const action = primaryStep();
        forward = footerButton("btn-header-primary wizard-primary", action.text, action.label, action.run);
        if (action.title) {
          forward.title = action.title;
          forward.classList.add("wizard-next-step");
        }
      }
      if (forward && duplicate && !forward.disabled) block(forward, "Remove the duplicate choice first.");
      nav.append(prevButton(), ...(forward ? [forward] : []));
      return nav;
    }

    // ── The open step's last line ──
    // Cancel takes back what was changed on the step, and OK keeps it; both close the step.

    function footerButton(className, text, label, onClick) {
      const button = el("button", className, text);
      button.type = "button";
      button.setAttribute("aria-label", label);
      // aria-disabled, not disabled, so a tooltip that names what is missing still shows on hover, focus and a long
      // press; the click does nothing while blocked.
      button.addEventListener("click", () => {
        if (button.getAttribute("aria-disabled") === "true") return;
        void onClick();
      });
      return button;
    }

    function block(button, why) {
      button.setAttribute("aria-disabled", "true");
      button.title = why;
    }

    function prevButton() {
      const prev = footerButton("btn-header-ghost wizard-prev", "Previous", "Previous step", () => goToStep(wizard.step - 1));
      // The first step has no step before it, so its Previous is not shown.
      if (wizard.step <= 1) prev.hidden = true;
      return prev;
    }

    function footerNotice() {
      const notice = el("p", "wizard-footer-notice", wizard.notice || "");
      notice.setAttribute("role", "status");
      notice.hidden = !wizard.notice;
      return notice;
    }

    function setNotice(text) {
      wizard.notice = text;
      card.querySelectorAll(".wizard-footer-notice").forEach((notice) => {
        notice.textContent = text;
        notice.hidden = !text;
      });
    }

    // The step button of a poll being set up saves and moves on; the last step has none.
    function primaryStep() {
      const step = wizard.step;
      const text = "Next Step: " + WIZARD_STEPS[step].short;
      return { text, title: text, label: "Save and go to " + WIZARD_STEPS[step].name, run: () => { dropGreeting(); return once(() => leaveStep(step + 1)); } };
    }

    // TWEAK07: See specs\20261217-050210-CREATEPOLL-TWEAKS for details. Go Live asks nothing, even with nobody invited.
    async function goLive() {
      await publishWizard();
    }

    // TWEAK07: See specs\20261217-050210-CREATEPOLL-TWEAKS for details. The invitees row has Cancel and OK too.
    function hasFooter() {
      return wizard.step !== 0;
    }

    function refreshFooter() {
      const old = card.querySelector(".wizard-footer");
      if (old && hasFooter()) {
        old.replaceWith(buildFooter());
        return;
      }
      if (Boolean(old) === hasFooter()) return;
      const open = card.querySelector(".setup-row.is-open");
      if (old) {
        old.remove();
        card.lastElementChild.before(footerNotice());
      } else if (open) {
        card.querySelectorAll(".wizard-footer-notice").forEach((notice) => notice.remove());
        open.append(buildFooter());
      }
    }

    function buildFooter() {
      const footer = el("div", "wizard-footer");
      const cancel = footerButton("btn-header-ghost wizard-cancel", "Cancel", "Cancel the changes to this step: " + current.title,
        () => once(cancelStep).then(() => window.SetupChecklist.toCardTop(card)));
      const ok = footerButton(existing ? "btn-header-primary wizard-save" : "btn-header-ghost wizard-finish-later", "OK",
        "Save and close this step: " + current.title, () => once(finishStep).then(() => window.SetupChecklist.toCardTop(card)));
      const why = duplicateMessage() ? "Remove the duplicate choice first." : existing && dirty ? liveProblem() : "";
      if (why) block(ok, why);
      else ok.title = "Save and close this step";
      footer.append(...(existing && dirty && reviewNeeded() ? [reviewNote()] : []), footerNotice(), cancel, ok);
      return footer;
    }

    // Why the changes to a poll that has gone live cannot be sent as they stand, or "".
    function liveProblem() {
      const choicesBlock = canChange("labels") ? choicesProblem() : "";
      const scheduleBlock = scheduleProblem();
      return duplicateMessage() ? "Remove the duplicate choice first."
        : !titleIsSet() ? "Give your poll a title to save."
        : choicesBlock ? choicesBlock.replace(/\.$/, " to save.")
        : scheduleBlock ? scheduleBlock.replace(/\.$/, " to save.") : "";
    }

    // /publish sends every saved poll back to screening, with or without votes, so
    // the card says so first.
    function reviewNote() {
      return el("p", "wizard-review-note", "Saving sends your poll to be reviewed again.");
    }

    // An ever-voted poll only goes to review for a change the screener reads
    // (title, subtitle or choices), so the note shows only while the pending save
    // contains one. A never-voted poll is re-screened whole on every save.
    function reviewNeeded() {
      if (editMode() !== "UPDATE") return true;
      const before = wizardFields(pollAnswers());
      const after = wizardFields();
      return ["title", "subtitle", "notes", "invitationMessage", "linkPreviewMessage", "labels"].some((name) =>
        canChange(FIELD_OF[name] || name) &&
        JSON.stringify(after[name]) !== JSON.stringify(before[name]));
    }

    function renderWizard() {
      inviteOpen = false;
      card.classList.add("poll-admin-card--new");
      const focusedStep = document.activeElement && document.activeElement.closest &&
        document.activeElement.closest(".poll-admin-card") === card;
      const before = card.querySelector(".setup-row.is-open");
      const moved = !before || before.dataset.step !== String(wizard.step);
      renderCard();
      if (focusedStep && !card.contains(document.activeElement)) {
        const target = window.SetupChecklist.firstOption(card.querySelector(".setup-row-body")) ||
          card.querySelector(".setup-row-body .wizard-fields .m3-field-input:not(:disabled)") ||
          // The focus opens the Choices box, so only a step just arrived at gets it: Done closes the box and stays.
          (moved && card.querySelector('.setup-row-body .wizard-choices-preview:not([aria-disabled="true"])')) ||
          window.SetupChecklist.stepButton(card.querySelector(".setup-row-body")) ||
          card.querySelector(".setup-row.is-open > button.setup-row-head") ||
          card.querySelector(".wizard-primary, .wizard-save, .setup-go-live, button.setup-row-head");
        if (target && target.focus) target.focus();
        // The default title opens selected, so typing replaces it.
        if (wizard.step === 2 && target && target.select && !titleIsSet()) target.select();
      }
    }

    function revealOpenRow() {
      const list = card.querySelector(".setup-list");
      if (list) window.SetupChecklist.reveal(list);
      if (isPhoneLayout() && deps.onStepChange) deps.onStepChange(current.pid);
    }

    // Takes the answers to read (the open wizard by default), so an existing poll's
    // stored answers map to the same fields for the comparison in saveChanges.
    function wizardFields(s = wizard) {
      const option = whoOption(s.who);
      const fields = { pollVisibility: option.pollVisibility };
      if (option.pollSharingMode) fields.pollSharingMode = option.pollSharingMode;
      fields.title = s.title.trim();
      fields.subtitle = s.subtitle.trim();
      fields.notes = s.notes;
      fields.invitationMessage = s.invitationMessage;
      fields.linkPreviewMessage = s.linkPreviewMessage;
      // Keywords are stored only with a public poll.
      if (s.who === "public") fields.keywords = s.keywords.join(",");
      fields.labels = choiceLines(s).map((l) => l.trim());
      fields.colors = colorsOfLines(s);
      const plan = howPlan(s);
      if (plan.kind !== "unset") fields.choiceMode = plan.multi ? "Multiple-Choice Poll" : "Single-Choice Poll";
      fields.voteMutability = s.mutable ? "Dynamic-Vote Poll" : "Final-Vote Poll";
      const start = startDate(s);
      const end = endDate(s);
      fields.startAt = start ? start.toISOString() : null;
      fields.endAt = end ? end.toISOString() : null;
      // "No" (not anonymous) only on a private poll with the switch on.
      fields.voteAnonymity = s.who !== "public" && s.showVoters ? "No" : "Yes";
      // Only a private poll takes added choices; a switch to public turns it off.
      fields.votersAddChoices = s.who !== "public" && s.addChoices === true;
      fields.choicesInEnteredOrder = s.enteredOrder === true;
      return fields;
    }

    // The answers as they stand, in the shape the wizard opens from: what a step button has just saved, and what a
    // poll that replaces a discarded one starts from.
    function snapshotAnswers() {
      return {
        who: wizard.who,
        step: wizard.step,
        seen: [...wizard.seen],
        title: wizard.title,
        subtitle: wizard.subtitle,
        notes: wizard.notes,
        notesHtml: wizard.notesHtml,
        invitationMessage: wizard.invitationMessage,
        invitationMessageHtml: wizard.invitationMessageHtml,
        linkPreviewMessage: wizard.linkPreviewMessage,
        linkPreviewMessageHtml: wizard.linkPreviewMessageHtml,
        keywords: [...wizard.keywords],
        choicesText: wizard.choicesText,
        colors: { ...wizard.colors },
        manualColors: wizard.manualColors,
        multi: wizard.multi,
        rangeKind: wizard.rangeKind,
        from: wizard.from,
        to: wizard.to,
        exact: wizard.exact,
        mutable: wizard.mutable,
        startMode: wizard.startMode,
        startLocal: wizard.startLocal,
        endMode: wizard.endMode,
        endLocal: wizard.endLocal,
        showVoters: wizard.showVoters,
        lineGraph: wizard.lineGraph,
        addChoices: wizard.addChoices,
        enteredOrder: wizard.enteredOrder
      };
    }

    function leaveWizard() {
      if (wizard) lastStep = wizard.step;
      fresh = false;
      wizard = null;
      savedAnswers = null;
      for (const editor of Object.values(richEditors)) editor.close();
      existing = false;
      showStatus("");
      resetEditState();
      deps.onEditEnd(current.pid);
    }

    // The choices this card started from: a save keeps any a voter added since.
    function baseChoiceIds() {
      return ((session && session.poll.choices) || []).map((c) => c.id);
    }

    async function postWizard(suffix, extra = {}) {
      try {
        const res = await fetch(pollUrl(suffix), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...wizardFields(), baseChoiceIds: baseChoiceIds(), clientGuid: session.clientGuid,
            timeZone: timeZone(), ...extra })
        });
        const body = await res.json().catch(() => ({}));
        return { ok: res.ok, status: res.status, body };
      } catch {
        return { ok: false, status: 0, body: {} };
      }
    }

    // Saves a poll being set up and opens row `next`, or with 0 ends the editing. The open step is passed unless
    // `passes` is false. A failed save changes nothing on screen but the notice. Answers whether it was saved.
    async function leaveStep(next, passes = true) {
      const step = wizard.step;
      if (!takeFields()) return false;
      if (step === 3 && duplicateMessage()) {
        const box = card.querySelector('[id^="pollChoices-"]');
        if (box) box.focus();
        return false;
      }
      const passed = passes && step >= 1 && step <= WIZARD_STEPS.length;
      if (passed && step === 2) wizard.titleTouched = true;
      if (passed && step === 3) wizard.choicesTouched = true;
      const stepsSeen = passed ? [...wizard.seen, step] : [...wizard.seen];
      const result = await postWizard("/save", next ? { keepSession: true, stepsSeen } : { stepsSeen });
      if (!wizard) return false;
      if (result.status === 404) {
        await restartDiscarded();
        return false;
      }
      if (!result.ok) {
        setNotice("This step was not saved. " + (result.body.error || "Please try again."));
        return false;
      }
      if (!next) {
        sessionLost = true; // saving without keepSession ends the session on the server
        leaveWizard();
        await deps.refresh({ focusPid: current.pid });
        return true;
      }
      fresh = false;
      if (passed) wizard.seen.add(step);
      wizard.step = next;
      wizard.notice = "";
      session.poll = result.body;
      savedAnswers = snapshotAnswers();
      syncWizardDirty();
      renderWizard();
      revealOpenRow();
      return true;
    }

    // One save or close at a time: a second press joins the one under way.
    let underWay = null;
    function once(run) {
      if (!underWay) underWay = run().finally(() => { underWay = null; });
      return underWay;
    }

    // OK, Finish set-up and the open row's own head: the step is saved and closed, and the editing ends. The invitees
    // row is no step, and has nothing of its own to save.
    async function finishStep() {
      if (existing) return saveLive();
      if (wizard.step !== INVITE_STEP) return leaveStep(0);
      if (!takeFields()) return false;
      if (dirty) return leaveStep(0, false);
      if (fresh) closeRows();
      else await cancelWizard();
      return true;
    }

    function closeRows() {
      wizard.step = 0;
      wizard.notice = "";
      renderWizard();
    }

    // Sends every change made to a poll that has gone live, if there is one, and ends the editing.
    async function saveLive() {
      if (!takeFields()) return false;
      if (!dirty) {
        await cancelWizard();
        return true;
      }
      const why = liveProblem();
      if (why) {
        setNotice(why);
        return false;
      }
      return saveChanges();
    }

    // Cancel on the open step. A poll just created stays, with its rows closed, until it is saved or its card closes.
    async function cancelStep() {
      if (dirty && !(await confirmDiscard())) return;
      if (!fresh) {
        await cancelWizard();
        return;
      }
      for (const editor of Object.values(richEditors)) editor.close();
      savedAnswers = null;
      openWizardState();
      syncWizardDirty();
      closeRows();
    }

    // Ends the editing for what comes next, saving what was changed: the card's Close and X, and with `keep` an action
    // on the poll, for which a poll never saved is saved too. What cannot be saved may be discarded. Answers whether to
    // go on.
    async function settle(keep) {
      if (!takeFields() || duplicateMessage() || (existing && dirty && liveProblem())) {
        if (!(await confirmDiscard())) return false;
        return !(await cancelWizard()) || !keep;
      }
      if (existing) return saveLive();
      if (dirty || (fresh && keep)) return leaveStep(0, false);
      await cancelWizard();
      return true;
    }

    let savedMessage = "";    // what the server said of the last save of a poll that has gone live

    async function closeCard() {
      savedMessage = "";
      if (session && !(await once(() => settle(false)))) return;
      deps.onClose(current);
      // The card that would have shown it is gone.
      if (savedMessage) snackbar(savedMessage);
    }

    async function afterEditing(run) {
      if (session && !(await once(() => settle(true)))) return;
      run();
    }

    // The poll was discarded while its wizard stood open: its edit session ended before anything was saved. A new
    // poll takes every answer, and its wizard says what happened.
    async function restartDiscarded() {
      const carried = { answers: snapshotAnswers(), visited: [...visitedSteps], notice: "This poll was discarded, so a new one was started." };
      stopHeartbeat();
      sessionLost = true;
      leaveWizard();
      await deps.onReplace(current.pid, carried);
    }

    // Go Live sends the poll on as the server would (screening: AWAITING APPROVAL).
    async function publishWizard() {
      if (!commitNotes() || !commitKeywords() || !commitChoices()) return;
      const result = await postWizard("/publish", { stepsSeen: [...wizard.seen] });
      if (!result.ok) {
        setNotice(result.body.message || result.body.error || 'Could not "Go Live".');
        return;
      }
      sessionLost = true; // publishing ends the session on the server
      leaveWizard();
      wentLive = true;
      await deps.refresh({ focusPid: current.pid, message: result.body.message || "" });
    }

    // A colors save, or a line graph change alone, goes to /colors: it never sends the poll to review.
    function savesColorsOnly(body) {
      return editMode() === "UPDATE" && (body.colors !== undefined || body.lineGraphEnabled !== undefined) &&
        Object.keys(body).every((name) => name === "clientGuid" || name === "colors" || name === "lineGraphEnabled");
    }

    // Sends only the fields that changed and may change, to /publish. Answers whether they were saved.
    async function saveChanges() {
      if (!(await confirmChoiceDeletions())) return false;
      const before = wizardFields(pollAnswers());
      const after = wizardFields();
      const body = { clientGuid: session.clientGuid };
      for (const [name, value] of Object.entries(after)) {
        if (JSON.stringify(value) === JSON.stringify(before[name])) continue;
        if (!canChange(FIELD_OF[name] || name)) continue;
        body[name] = value;
      }
      if (body.labels !== undefined) Object.assign(body, { colors: after.colors, baseChoiceIds: baseChoiceIds() });
      let res;
      let answer = {};
      try {
        res = await fetch(pollUrl(savesColorsOnly(body) ? "/colors" : "/publish"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...body, timeZone: timeZone() })
        });
        answer = await res.json().catch(() => ({}));
      } catch {
        setNotice("Could not save.");
        return false;
      }
      if (!res.ok) {
        setNotice(answer.error || "Could not save.");
        return false;
      }
      sessionLost = true; // saving ends the session on the server
      savedMessage = answer.message || "";
      leaveWizard();
      await deps.refresh({ focusPid: current.pid, message: savedMessage });
      return true;
    }

    // Ends the editing without the answers since the last save; the poll is unchanged. A poll that was never saved is
    // gone, which is the answer.
    async function cancelWizard() {
      const discarded = await releaseSession();
      leaveWizard();
      if (discarded) await deps.onDiscarded(current.pid);
      else await deps.refresh({ focusPid: current.pid });
      return discarded;
    }

    // ── read-only face ────────────────────────────────────────────────────────

    function buildActionsMenu() {
      const menu = el("div", "actions-menu");
      menu.setAttribute("role", "menu");
      menu.hidden = true;
      menu.append(menuItem("Duplicate This Poll", "Duplicate This Poll: " + current.title, () => afterEditing(() => deps.onDuplicate(current)), "copy"));
      if (current.canCopyLink) {
        menu.append(menuItem("Copy Poll Link", "Copy Link To This Poll: " + current.title, () => { copyPollLink(); deps.onCopyLink(current); }, "link"));
      }
      if (current.canRescreen) {
        menu.append(menuItem("Re-attempt Screening", "Re-attempt screening for poll: " + current.title,
                             () => afterEditing(() => deps.onRescreen(current)), "retry"));
      }
      if (current.canArchive) {
        menu.append(menuItem("Hide Poll", "Hide Poll: " + current.title, () => afterEditing(() => deps.onArchive(current)), "hide"));
      }
      return menu;
    }

    // Deleting is always offered: a poll that cannot be deleted yet answers with the reason.
    function deleteButton() {
      const btn = el("button", "admin-state-btn card-delete-btn", "Delete poll");
      btn.type = "button";
      btn.title = "Delete your poll";
      btn.setAttribute("aria-label", "Delete This Poll: " + current.title);
      btn.addEventListener("click", () => afterEditing(() => deps.onDelete(current)));
      return btn;
    }

    function stateButton(target, label, enabled, enabledTitle) {
      const btn = el("button", "admin-state-btn", label);
      btn.type = "button";
      btn.disabled = !enabled;
      const titles = { "OPEN": "Start voting on your poll", "CLOSED": "End voting on your poll", "ARCHIVED": "Hide your poll" };
      btn.title = enabled ? enabledTitle || titles[target]
                          : label + " is not available while " +
                            (STATE_WORDS[current.pollState] ? STATE_WORDS[current.pollState][1] : current.pollState) + ".";
      btn.setAttribute("aria-label", label + ": " + current.title);
      if (enabled) btn.addEventListener("click", () => afterEditing(() => deps.onState(current, target, btn)));
      return btn;
    }

    // The list's last row on the read view: what stands between the poll and going live. Pressing it carries on at
    // the first row that is not Done or, once none is left, goes live.
    function readOnlyFinal() {
      if (!isWizardPoll()) return { state: "live" };
      const unfinished = window.SetupChecklist.firstNotDone(readOnlyStatuses());
      if (unfinished) {
        return {
          state: "blocked",
          label: current.title + ": finish Set Up at " + WIZARD_STEPS[unfinished - 1].name + " step",
          onPress: () => { void requestEdit(unfinished); }
        };
      }
      return {
        state: "ready",
        label: "Go Live: " + current.title,
        onPress: async (head) => {
          if (head.getAttribute("aria-disabled") === "true") return;
          head.setAttribute("aria-disabled", "true");
          await requestEdit(0);
          if (mode === "WIZARD" && session && wizard) await goLive();
          head.removeAttribute("aria-disabled");
        }
      };
    }

    // The same row while the poll is edited.
    function wizardFinal() {
      if (existing) return { state: "live" };
      if (window.SetupChecklist.firstNotDone(stepStatuses())) {
        return {
          state: "blocked",
          label: current.title + ": finish Set Up",
          // Asked when it is pressed: the row stays as drawn while the steps above it change.
          onPress: () => { void goToStep(window.SetupChecklist.firstNotDone(stepStatuses())); }
        };
      }
      // TWEAK13: See specs\20261217-050210-CREATEPOLL-TWEAKS for details.
      return { state: "ready", label: "Go Live: " + current.title, onPress: () => { void goLive(); } };
    }

    // No pen: a row of the settings list opens the editor instead.
    // A poll still being set up names the first step that is not Done, which is where its creator goes next, or Go
    // Live with none left; for every other state, the state's own words.
    function cardWords() {
      if (wizard ? !existing : current.pollState === "INITIALIZED") {
        const unfinished = window.SetupChecklist.firstNotDone(wizard ? stepStatuses() : readOnlyStatuses());
        return 'NEXT: complete the "' + (unfinished ? WIZARD_STEPS[unfinished - 1].short : "Go Live") + '" step below';
      }
      return wizard ? stateWords(wordedState()) : cardStateWords(current.pollState);
    }

    function buildReadOnlyHeader(now) {
      const header = el("div", "card-header card-readonly-header");

      const stateWrap = el("div", "card-state");
      stateWrap.appendChild(el("span", "card-state-value", cardWords()));
      const detail = stateDetailText(current, now);
      const detailNode = el("span", "card-state-detail", detail);
      if (!detail) detailNode.hidden = true;
      stateWrap.appendChild(detailNode);
      if (current.canRescreen) {
        const retry = el("button", "admin-rescreen-btn", "Re-attempt screening");
        retry.type = "button";
        retry.setAttribute("aria-label", "Re-attempt screening for poll: " + current.title);
        retry.addEventListener("click", () => afterEditing(() => deps.onRescreen(current)));
        stateWrap.appendChild(retry);
      }
      header.appendChild(stateWrap);
      // A line of the header itself, placed last by the sheet, so it never pushes the icons off the first line.
      if (current.pollState === "OPEN" && (wizard || canOpenEditor())) {
        header.appendChild(el("p", "card-state-hint", stateHint()));
      }

      const icons = el("div", "card-actions");
      icons.append(iconButton("icon-copy", "Duplicate This Poll: " + current.title, true, () => afterEditing(() => deps.onDuplicate(current))));
      if (current.canCopyLink) {
        icons.append(iconButton("icon-link", "Copy Link To This Poll: " + current.title, true, () => { copyPollLink(); deps.onCopyLink(current); }));
      }
      const menu = buildActionsMenu();
      const trigger = el("button", "actions-menu-trigger");
      trigger.type = "button";
      trigger.setAttribute("aria-haspopup", "true");
      trigger.setAttribute("aria-expanded", "false");
      trigger.setAttribute("aria-label", "Actions for " + current.title);
      trigger.innerHTML =
        '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
        '<circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/>' +
        "</svg>";
      trigger.addEventListener("click", (event) => {
        event.stopPropagation();
        deps.onMenuToggle(trigger, menu);
      });
      icons.append(trigger, menu, closeX());
      header.appendChild(icons);
      return header;
    }

    function closeX() {
      const btn = el("button", "card-close");
      btn.type = "button";
      btn.title = "Close";
      btn.setAttribute("aria-label", "Close poll: " + current.title);
      btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      btn.addEventListener("click", () => closeCard());
      return btn;
    }

    function closeFooter() {
      const footer = el("div", "card-readonly-footer");
      const btn = el("button", "btn-header-ghost card-close-btn", "Close");
      btn.type = "button";
      btn.setAttribute("aria-label", "Close poll: " + current.title);
      btn.addEventListener("click", () => closeCard());
      footer.appendChild(btn);
      return footer;
    }

    // The editor opens from a settings row while the poll can be edited or
    // updated and no other card is being edited (one at a time). Otherwise every
    // row is plain text.
    function canOpenEditor() {
      return (current.canEdit || current.canUpdate) && !deps.isLatched();
    }

    // The read-only face's answers, in the wizard's shape. A poll still being set up reads as its wizard would
    // reopen (its default "Choice 1 / Choice 2" are no choices).
    function readOnlyAnswers() {
      const base = isWizardPoll() ? wizardBase() : pollAnswers();
      return { ...base, state: isWizardPoll() ? "INITIALIZED" : wordedState(),
        notesHtml: current.notesPreviewHtml || "", hasInvitationMessage: current.hasInvitationMessage === true,
        hasLinkPreviewMessage: current.hasLinkPreviewMessage === true };
    }

    function readOnlyStatuses() {
      return stepStatuses(readOnlyAnswers(), new Set(current.setupStepsSeen || []), !isWizardPoll());
    }

    // The fields of each step, for canChange: a row opens the editor when any of its step's fields may change.
    const STEP_FIELDS = {
      1: ["pollVisibility", "pollSharingMode", "invitationMessage", "linkPreviewMessage"],
      2: ["title", "subtitle", "notes"],
      3: ["labels", "votersAddChoices", "choicesInEnteredOrder", "colors"],
      4: ["choiceMode", "voteMutability"],
      5: ["startAt", "endAt"]
    };

    // The same rows as the wizard's, closed. A poll being set up shows each row's status; a tap on a row opens the
    // wizard there, while the poll can be edited and no other card is being edited.
    function buildReadOnlyRows() {
      const answers = readOnlyAnswers();
      const setup = isWizardPoll();
      const rows = settingsRows(answers);
      // A poll shared by link offers its link on the Who row, which says so.
      if (current.canCopyLink && whoFromPoll(current) === "link") rows[0] = { ...rows[0], action: copyLinkButton() };
      return window.SetupChecklist.render({
        rows,
        // TWEAK19: See specs\20261217-050210-CREATEPOLL-TWEAKS for details. A poll that has gone live ticks every step.
        statuses: setup ? readOnlyStatuses() : WIZARD_STEPS.map(() => "done"),
        visited: stepVisited,
        problems: setup ? stepProblems(answers) : null,
        openStep: inviteOpen && showsInvitees() ? INVITE_STEP : 0,
        body: inviteOpen && showsInvitees() ? readOnlyInviteBlock() : null,
        onOpen: canOpenEditor() ? (n) => { void requestEdit(n); } : null,
        plain: (n) => !STEP_FIELDS[n].some((field) => canChange(field)),
        final: readOnlyFinal(),
        after: readOnlyInviteRow(),
        foot: inviteOpen && showsInvitees() ? readOnlyInviteFooter() : null
      });
    }

    // The state the when-line is worded for. A poll being edited is worded as the
    // state it came from; without that field, as OPEN once launched, else unpublished.
    function wordedState() {
      if (current.pollState !== "EDITING") return current.pollState;
      return current.pollStateBeforeEditUpdate || (current.launchedAt ? "OPEN" : "INITIALIZED");
    }

    function readOnlyPanel(className, children) {
      const panel = el("div", "card-panel " + className);
      panel.append(...children);
      return panel;
    }

    function renderReadOnly() {
      wizard = null;
      card.classList.remove("poll-admin-card--new");
      renderCard();
      if (showsInvitees()) loadInvitees();
    }

    // The card, the same whether a step is open in it or not: its state and actions, the rows, the poll's dates and
    // counts, and Close. A notice that has no open step to stand in goes above Close.
    function renderCard() {
      const now = deps.now ? deps.now() : Date.now();

      const states = el("div", "card-state-buttons");
      states.append(
        stateButton("OPEN", "Start voting", current.canOpen),
        stateButton("CLOSED", "End voting", current.canClose),
        current.canUnhide
          ? stateButton("CLOSED", "Un-hide/Show poll", current.canUnhide, "Show your poll again; voting stays ended")
          : stateButton("ARCHIVED", "Hide poll", current.canArchive),
        deleteButton()
      );
      const creator = createdByText(current);
      const createdBy = creator ? readOnlyField("Created By", creator) : null;
      const launched = readOnlyField("Go Live date", formatLaunched(current.launchedAt));
      if (!current.launchedAt) launched.querySelector(".card-field-value").classList.add("admin-date-absent");
      const voted = [readOnlyField("Voter Count", String(current.voteCount ?? 0))];
      // On a multiple-choice poll the voters and the votes cast differ, so both show.
      if (current.choiceMode === "Multiple-Choice Poll") {
        voted.push(readOnlyField("Vote Count", String(current.voteTotal ?? 0)));
      }
      // On the phone layout the vote counts join the dates, and the counts panel holds the invitation counts only.
      const phone = isPhoneLayout();
      const dates = readOnlyPanel("card-dates-panel", [
        states,
        ...(createdBy ? [createdBy] : []),
        readOnlyField("Created", formatTimestamp(current.createdAt)),
        launched,
        ...(phone ? voted : [])
      ]);

      const counts = phone ? [] : voted;
      if (showsInvitees()) {
        const known = invitees && invitees.data;
        counts.push(countField("Invitations", "invitation-summary", known
          ? invitationSummary(known.invitationCount, known.counts)
          : invitationSummary(current.invitationCount, current.invitationCounts)));
      }
      counts.push(readOnlyField("Banned Voter Count", String(current.bannedVoterCount ?? 0), "card-banned-count"));

      const focused = invitees && invitees.panel.contains(document.activeElement) ? document.activeElement : null;
      const selection = focused && typeof focused.selectionStart === "number" ? [focused.selectionStart, focused.selectionEnd] : null;
      const body = el("div", "card-readonly");
      body.append(buildHeading(wizard || readOnlyAnswers()), wizard ? buildChecklist() : buildReadOnlyRows(),
                  dates,
                  ...(phone && !showsInvitees() ? [] : [readOnlyPanel("card-counts-panel", counts)]));
      card.replaceChildren(status, ...(wizard ? [greeting] : [lostNotice]), buildReadOnlyHeader(now), body,
        ...(wizard && !body.querySelector(".wizard-footer") ? [footerNotice()] : []), closeFooter());
      if (focused && focused.isConnected) {
        focused.focus({ preventScroll: true });
        if (selection) focused.setSelectionRange(selection[0], selection[1]);
      }
      drawnFrom = wizard ? "" : cardSource();
    }

    // What the read view was last drawn from; "" while a step is open, so the end of the editing always draws it again.
    let drawnFrom = "";

    // Everything the read view depends on, but for the time since the approval was asked for. What the card newly
    // shows must be in the poll or named here, or a list refresh leaves the old value on it.
    function cardSource() {
      return JSON.stringify([current, runtime, isPhoneLayout(), deps.isLatched(), isWizardPoll() ? readOnlyStatuses() : null]);
    }

    function countField(labelText, name, value) {
      const field = readOnlyField(labelText, String(value ?? 0));
      field.querySelector(".card-field-value").dataset.count = name;
      return field;
    }

    // ── invitees ──────────────────────────────────────────────────────────────
    // The panel is built once and moved between faces, so a list refresh keeps a
    // draft in its field and leaves an open row menu or confirmation alone.

    let invitees = null;
    // Whether the invitees row is open on the read view, where it opens in place and needs no edit session.
    let inviteOpen = false;

    // The invitees row's value: one line per status that anybody holds, or what to do while nobody is invited.
    function inviteRowLines() {
      const counts = invitees && invitees.data ? invitees.data.counts : current.invitationCounts;
      const lines = INVITEE_STATUSES.filter(([, key]) => counts && counts[key] > 0)
        .map(([status, key]) => counts[key].toLocaleString() + " " + status);
      if (!lines.length && invitedCount() > 0) lines.push(invitedCount().toLocaleString() + " invited");
      // TWEAK07: See specs\20261217-050210-CREATEPOLL-TWEAKS for details.
      if (lines.length) return lines;
      return ["Enter email addresses", isWizardPoll() ? 'You may do this after "Go Live".' : "You may come back later to do this."];
    }

    // The line under a live poll's state: what is left to do while an invitation-only poll has nobody invited.
    function stateHint() {
      return showsInvitees() && invitedCount() === 0 ? "Final step: add email addresses to Invite participants." : "Click a step below to make a change";
    }

    function inviteRow(handlers) {
      return { n: INVITE_STEP, name: "Invitees", valueLines: inviteRowLines(), status: invitedCount() > 0 ? "done" : "needs-input", ...handlers };
    }

    function wizardInviteRow() {
      if (wizard.who !== "invite") return null;
      return inviteRow({ onOpen: (n) => { void goToStep(n); }, onClose: () => { void once(finishStep); } });
    }

    function readOnlyInviteRow() {
      if (!showsInvitees()) return null;
      return inviteRow({
        onOpen: () => {
          inviteOpen = true;
          renderReadOnly();
          const list = card.querySelector(".setup-list");
          if (list) window.SetupChecklist.reveal(list);
        },
        onClose: () => {
          inviteOpen = false;
          renderReadOnly();
        }
      });
    }

    // TWEAK07: See specs\20261217-050210-CREATEPOLL-TWEAKS for details. The open invitees row of the read view closes with Cancel or OK, as a step does; its invitations are
    // already sent, so both close it, and Cancel drops addresses typed and not yet invited.
    function readOnlyInviteFooter() {
      const footer = el("div", "wizard-footer");
      const close = () => {
        inviteOpen = false;
        renderReadOnly();
        const head = card.querySelector('.card-readonly .setup-row[data-step="' + INVITE_STEP + '"] > button.setup-row-head');
        if (head) head.focus();
        window.SetupChecklist.toCardTop(card);
      };
      const cancel = footerButton("btn-header-ghost wizard-cancel", "Cancel", "Cancel the changes to this step: " + current.title, close);
      const ok = footerButton("btn-header-ghost wizard-finish-later", "OK", "Save and close this step: " + current.title, close);
      ok.title = "Save and close this step";
      footer.append(cancel, ok);
      return footer;
    }

    function readOnlyInviteBlock() {
      const block = el("div", "setup-invite");
      block.appendChild(inviteesPanel());
      return block;
    }

    // Redraws the invitees row's head from the latest counts, leaving an open panel alone.
    function refreshInviteRow() {
      if (wizard) {
        refreshRowHeads();
        return;
      }
      const list = card.querySelector(".card-readonly .setup-list");
      const after = readOnlyInviteRow();
      if (list && after) window.SetupChecklist.refresh(list, { rows: [], after });
      const hint = card.querySelector(".card-readonly-header .card-state-hint");
      if (hint) hint.textContent = stateHint();
    }

    function showsInvitees() {
      return whoFromPoll(current) === "invite";
    }

    // The audience as the server holds it: the invitee routes need the stored poll to be Invitation Only.
    function storedWho() {
      return whoFromPoll(session && session.poll ? session.poll : current);
    }

    function unsavedInviteDraft() {
      return Boolean(wizard) && !existing && storedWho() !== "invite";
    }

    function invitedCount() {
      return invitees && invitees.data ? invitees.data.invitationCount : current.invitationCount ?? 0;
    }

    // When the invitation emails go out, from the poll's start. Once voting is open they go out at once, and no line says so.
    function invitationTimingText() {
      if (!isWizardPoll() && wordedState() === "OPEN") return "";
      const start = wizard ? startDate() : current.startAt ? new Date(current.startAt) : null;
      return start && start > new Date() ? "Invitations are emailed when voting starts, " + whenText(start) + "."
        : "Invitations are emailed when voting starts.";
    }

    // The open invitees row's content in the wizard. A poll that has gone live with another audience keeps
    // that audience until its changes are saved, so its invitees wait for the save.
    function buildInviteBlock() {
      const block = el("div", "setup-invite");
      if (existing && storedWho() !== "invite") {
        block.appendChild(el("p", "setup-invite-save-first", "Save this change, then invite people."));
        return block;
      }
      block.appendChild(inviteesPanel());
      if (invitees.data === null && storedWho() === "invite") loadInvitees();
      return block;
    }

    // A draft's invitees need the stored poll to be Invitation Only: the wizard's answers are saved first, and the
    // wizard stays open.
    async function saveBeforeInviting() {
      if (!commitNotes() || !commitKeywords() || !commitChoices()) return false;
      const result = await postWizard("/save", { keepSession: true, stepsSeen: [...wizard.seen] });
      if (!wizard) return false;
      if (!result.ok) {
        showInviteesSummary("Could not invite: " + (result.body.error || "your poll was not saved."), []);
        return false;
      }
      fresh = false;
      session.poll = result.body;
      savedAnswers = snapshotAnswers();
      syncWizardDirty();
      return true;
    }

    function timeZone() {
      return Intl.DateTimeFormat().resolvedOptions().timeZone;
    }

    function dailyLimitText(retryAt) {
      const time = new Date(retryAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      return "Your daily invitation limit is reached until " + time.replace(/\.$/, "") + ".";
    }

    function pagerButton(step, label, path) {
      const btn = el("button", "invitees-page-btn");
      btn.type = "button";
      btn.dataset.step = String(step);
      btn.setAttribute("aria-label", label);
      btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path +
        '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      btn.addEventListener("click", () => {
        invitees.page += step;
        renderInvitees();
      });
      return btn;
    }

    function inviteesPanel() {
      if (invitees) {
        if (!rowsBusy()) renderInvitees();
        return invitees.panel;
      }
      const id = "invitees-" + current.pid;
      const panel = el("section", "card-panel card-invitees-panel");
      // TWEAK15: See specs\20261217-050210-CREATEPOLL-TWEAKS for details. The row already names the panel, so it shows no heading;
      // how many may be invited stands on the Invite button's line, at its left.
      panel.setAttribute("aria-label", "Invitees");
      const capacity = el("span", "invitees-capacity");
      capacity.dataset.count = "capacity";

      const add = el("div", "invitees-add");
      const input = el("textarea", "invitees-input");
      input.id = id + "-input";
      // The panel's heading and the placeholder say what the box is for; its name is kept for assistive technology.
      input.setAttribute("aria-label", "Invite by email");
      input.rows = 3;
      input.placeholder = "Enter the email addresses, one per line.";
      input.setAttribute("aria-describedby", id + "-results");
      const actions = el("div", "invitees-add-actions");
      const invite = el("button", "invitees-invite-btn", "Invite");
      invite.type = "button";
      // When the invitations are sent, on the Invite button's own line, before it.
      const timing = el("p", "invitees-timing");
      actions.append(capacity, timing, invite);
      const results = el("div", "invitees-results");
      results.id = id + "-results";
      results.hidden = true;
      const summary = el("p", "invitees-summary");
      summary.setAttribute("role", "status");
      results.append(summary, el("ul", "invitees-refusals"));
      add.append(input, actions, results);

      const list = el("ul", "invitee-list");
      list.setAttribute("aria-label", "Invitees");
      const tally = el("ul", "invitee-counts");
      tally.setAttribute("aria-label", "Invitations by status");
      const waitingLine = el("p", "invitees-pending");
      const pager = el("div", "invitees-pager");
      const range = el("span", "invitees-pager-range");
      range.setAttribute("aria-live", "polite");
      pager.append(range, pagerButton(-1, "Previous invitees", "M15 6l-6 6 6 6"),
                   pagerButton(1, "Next invitees", "M9 6l6 6-6 6"));

      panel.append(add, tally, waitingLine, list, pager);
      invite.addEventListener("click", addInvitees);
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
          event.preventDefault();
          addInvitees();
        }
      });
      invitees = { panel, input, invite, results, list, pager, range, add, timing, tally, waitingLine, capacity, data: null, page: 0, loaded: false, addSummary: null };
      renderInvitees();
      return panel;
    }

    // A1, on first show and on every list refresh.
    async function loadInvitees() {
      try {
        const res = await fetch(pollUrl("/invitees"));
        if (!res.ok) return;
        takeInvitees(await res.json());
      } catch {
        // The next list refresh tries again.
      }
    }

    function takeInvitees(data) {
      if (!invitees) inviteesPanel();
      invitees.data = { ...(invitees.data || {}), ...data };
      if (rowsBusy()) return;
      renderInvitees();
      refreshGoLive();
    }

    // An open row menu or confirmation holds the rows until it closes.
    function rowsBusy() {
      return !!invitees.list.querySelector(".invitee-confirm, .actions-menu:not([hidden])");
    }

    function lastPage() {
      const size = runtime.participantsViewportSize;
      return Math.max(0, Math.ceil((invitees.data ? invitees.data.invitees.length : 0) / size) - 1);
    }

    function renderInvitees() {
      const data = invitees.data;
      // The server's editable decides; until its answer arrives, nothing can be changed. A draft that is not stored
      // as Invitation Only yet has no list to wait for: its first invitee saves it.
      const readOnly = unsavedInviteDraft() ? false : !data || data.editable === false;
      if (readOnly) invitees.panel.dataset.readonly = "";
      else delete invitees.panel.dataset.readonly;
      invitees.add.hidden = readOnly;

      invitees.timing.textContent = invitationTimingText();
      invitees.timing.hidden = invitees.timing.textContent === "";
      const rows = data ? data.invitees : [];
      const limit = data && data.voterLimit != null ? data.voterLimit : current.voterCountLimit ?? runtime.privateVoterLimit;
      invitees.capacity.textContent = (data ? data.invitationCount : current.invitationCount ?? 0) + " of " + limit + " per poll";
      if (data) {
        const summary = invitationSummary(data.invitationCount, data.counts);
        for (const node of card.querySelectorAll('[data-count="invitation-summary"]')) node.textContent = summary;
      }
      renderInviteeCounts(data ? data.counts : null);
      const pendingText = data && data.pendingSend ? pendingSendText(data.pendingSend) : "";
      invitees.waitingLine.textContent = pendingText;
      invitees.waitingLine.hidden = pendingText === "";

      const size = runtime.participantsViewportSize;
      const pending = invitees.addSummary;
      if (pending && pending.waiting.size) {
        const notSent = new Set(rows.filter((r) => r.status === "Waiting").map((r) => r.email));
        for (const email of pending.waiting) if (!notSent.has(email)) pending.waiting.delete(email);
        invitees.results.querySelector(".invitees-summary").textContent = addSummaryText(pending);
      }

      invitees.page = Math.min(Math.max(0, invitees.page), lastPage());
      const start = invitees.page * size;
      invitees.list.replaceChildren(...rows.slice(start, start + size).map((row) => inviteeRow(row, readOnly)));
      invitees.pager.hidden = rows.length <= size;
      invitees.range.textContent = rows.length === 0 ? "" :
        (start + 1) + "–" + Math.min(start + size, rows.length) + " of " + rows.length;
      invitees.pager.querySelector('[data-step="-1"]').disabled = invitees.page === 0;
      invitees.pager.querySelector('[data-step="1"]').disabled = start + size >= rows.length;
      refreshInviteRow();
    }

    // One count per status that anybody holds. An email may be opened without the mail service seeing it, so Seen is
    // a lower bound and says so.
    function renderInviteeCounts(counts) {
      const shown = INVITEE_STATUSES.filter(([, key]) => counts && counts[key] > 0);
      invitees.tally.hidden = shown.length === 0;
      invitees.tally.replaceChildren(...shown.map(([status, key]) => {
        const item = el("li", "invitee-count");
        item.dataset.status = status;
        item.append(el("span", "invitee-count-label", status + ":"), " ", el("span", "invitee-count-number", counts[key].toLocaleString()));
        if (status === "Seen") item.append(" ", el("span", "invitee-count-note", "(at least)"));
        return item;
      }));
    }

    // When the waiting invitations go out.
    function pendingSendText(pending) {
      const many = pending.count === 1 ? "1 invitation is waiting" : pending.count.toLocaleString() + " invitations are waiting";
      const sent = pending.count === 1 ? "It is sent" : "They are sent";
      if (pending.when === "daily-limit") {
        return many + " for your daily limit of " + runtime.maxInvitationsPerDay +
          (runtime.maxInvitationsPerDay === 1 ? " email. " : " emails. ") + sent + " as the limit allows; the rest follow the next day.";
      }
      const start = pending.when === "start-date" && pending.startAt ? ", " + whenText(new Date(pending.startAt)) : "";
      return "Waiting invitations are sent when voting starts" + start + ". When your daily limit of " +
        runtime.maxInvitationsPerDay + (runtime.maxInvitationsPerDay === 1 ? " invitation" : " invitations") +
        " across all polls is reached, the rest will follow the next day.";
    }

    function inviteeRow(invitee, readOnly) {
      const row = el("li", "invitee-row");
      const who = el("div", "invitee-who");
      who.appendChild(el("span", "invitee-email", invitee.email));
      if (invitee.userName) who.appendChild(el("span", "invitee-name", invitee.userName));
      if (invitee.statusReason && INVITEE_REASONS[invitee.statusReason]) {
        who.appendChild(el("span", "invitee-reason", INVITEE_REASONS[invitee.statusReason]));
      }
      const chip = el("span", "invitee-chip", invitee.status);
      chip.dataset.status = invitee.status;
      row.append(who, chip);
      if (readOnly) return row;

      const trigger = el("button", "actions-menu-trigger");
      trigger.type = "button";
      trigger.setAttribute("aria-haspopup", "true");
      trigger.setAttribute("aria-expanded", "false");
      trigger.setAttribute("aria-label", "Actions for " + invitee.email);
      trigger.innerHTML =
        '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
        '<circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/>' +
        "</svg>";
      const menu = el("div", "actions-menu");
      menu.setAttribute("role", "menu");
      menu.hidden = true;
      const choose = (action) => () => {
        deps.onMenuToggle(trigger, menu);
        action();
      };
      const resend = menuItem("Resend invitation", "Resend invitation to " + invitee.email, choose(() => resendInvitee(invitee)));
      if (!invitee.canResend) {
        resend.disabled = true;
        resend.title = invitee.resendBlockedReason || "";
        resend.appendChild(el("span", "invitee-menu-reason", invitee.resendBlockedReason || ""));
      }
      if (invitee.canFix) menu.appendChild(menuItem("Fix address", "Fix the address of " + invitee.email, choose(() => openFix(invitee.email))));
      menu.append(resend, menuItem("Remove", "Remove " + invitee.email, choose(() => {
        if (invitee.status === "Voted") confirmRemoval(invitee.email);
        else removeInvitee(invitee.email, false);
      })));
      trigger.addEventListener("click", (event) => {
        event.stopPropagation();
        deps.onMenuToggle(trigger, menu);
      });
      row.append(trigger, menu);
      return row;
    }

    // Fix: a corrected address is typed on the row itself. A refusal stays on the row with its reason.
    function openFix(email) {
      const row = Array.from(invitees.list.querySelectorAll(".invitee-row"))
        .find((r) => r.querySelector(".invitee-email").textContent === email);
      if (!row || row.querySelector(".invitee-confirm")) return;
      const strip = el("div", "invitee-confirm invitee-fix");
      strip.setAttribute("role", "group");
      const id = "fix-" + current.pid + "-" + email.replace(/[^a-z0-9]/gi, "-");
      const label = el("label", "invitee-fix-label", "Corrected address");
      label.htmlFor = id;
      strip.setAttribute("aria-label", "Fix the address of " + email);
      const input = el("input", "invitee-fix-input");
      input.id = id;
      input.type = "email";
      input.value = email;
      input.autocomplete = "off";
      input.spellcheck = false;
      const error = el("p", "invitee-fix-error");
      error.id = id + "-error";
      error.setAttribute("role", "alert");
      error.hidden = true;
      input.setAttribute("aria-describedby", error.id);
      const cancel = el("button", null, "Cancel");
      cancel.type = "button";
      const save = el("button", "invitee-fix-save", "Fix");
      save.type = "button";
      const close = () => {
        strip.remove();
        renderInvitees();
      };
      const submit = async () => {
        const to = input.value.trim();
        if (!to || save.disabled) return;
        save.disabled = true;
        input.disabled = true;
        const answer = await postInvitees({ fix: { email, to } });
        if (!answer.ok) {
          save.disabled = false;
          input.disabled = false;
          error.textContent = answer.body.message || (typeof answer.body.error === "string" && answer.body.error.includes(" ") ? answer.body.error : "Could not fix this address.");
          error.hidden = false;
          input.focus();
          return;
        }
        strip.remove();
        invitees.data = answer.body;
        showInviteesSummary("Fixed: " + answer.body.fixed.from + " is now " + answer.body.fixed.to + ".", []);
        renderInvitees();
        refreshGoLive();
      };
      cancel.addEventListener("click", close);
      save.addEventListener("click", submit);
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          submit();
        } else if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      });
      strip.append(label, input, cancel, save, error);
      row.appendChild(strip);
      window.M3Ripple?.add(".poll-admin-card .invitee-confirm button");
      input.focus();
      input.select();
    }

    function confirmRemoval(email) {
      const row = Array.from(invitees.list.querySelectorAll(".invitee-row"))
        .find((r) => r.querySelector(".invitee-email").textContent === email);
      if (!row || row.querySelector(".invitee-confirm")) return;
      const strip = el("div", "invitee-confirm");
      strip.setAttribute("role", "alertdialog");
      const text = el("span", "invitee-confirm-text", "Remove " + email + "? Their vote will be removed too.");
      text.id = "confirm-" + current.pid + "-" + email.replace(/[^a-z0-9]/gi, "-");
      strip.setAttribute("aria-labelledby", text.id);
      const cancel = el("button", null, "Cancel");
      cancel.type = "button";
      cancel.addEventListener("click", () => {
        strip.remove();
        renderInvitees();
      });
      const confirm = el("button", "invitee-confirm-remove", "Remove");
      confirm.type = "button";
      confirm.addEventListener("click", () => {
        strip.remove();
        removeInvitee(email, true);
      });
      strip.append(text, cancel, confirm);
      row.appendChild(strip);
      window.M3Ripple?.add(".poll-admin-card .invitee-confirm button");
      cancel.focus();
    }

    async function postInvitees(body) {
      try {
        const res = await fetch(pollUrl("/invitees"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...body, timeZone: timeZone() })
        });
        return { status: res.status, ok: res.ok, body: await res.json().catch(() => ({})) };
      } catch {
        return { status: 0, ok: false, body: {} };
      }
    }

    function addSummaryText({ invited, waiting, refused }) {
      return ["Invitation Count: " + invited + ".",
        waiting.size ? waiting.size + (waiting.size === 1 ? " Email" : " Emails") +
          " will be sent when your daily limit allows.\nDaily Limit: " + runtime.maxInvitationsPerDay +
          (runtime.maxInvitationsPerDay === 1 ? " Email" : " Emails") : "",
        refused ? "Emails that could not be added: " + refused : ""].filter(Boolean).join("\n");
    }

    function showInviteesSummary(text, refusals) {
      invitees.addSummary = null;
      invitees.results.hidden = false;
      invitees.results.querySelector(".invitees-summary").textContent = text;
      invitees.results.querySelector(".invitees-refusals").replaceChildren(...refusals.map((refusal) => {
        const line = el("li");
        line.append(el("span", "invitees-refused-address", refusal.email), " — " + refusal.reason);
        return line;
      }));
    }

    async function addInvitees() {
      const text = invitees.input.value;
      if (!text.trim() || invitees.input.disabled) return;
      invitees.input.disabled = true;
      invitees.invite.disabled = true;
      const before = invitees.data ? invitees.data.invitees.length : 0;
      const answer = !unsavedInviteDraft() || await saveBeforeInviting() ? await postInvitees({ add: text }) : null;
      invitees.input.disabled = false;
      invitees.invite.disabled = false;
      if (!answer) return;
      if (!answer.ok) {
        showInviteesSummary(answer.body.error || "Could not invite.", []);
        return;
      }
      const results = answer.body.results || [];
      const refused = results.filter((r) => r.outcome !== "added");
      const summary = {
        invited: results.length - refused.length,
        waiting: new Set(results.filter((r) => r.waiting).map((r) => r.email)),
        refused: refused.length
      };
      invitees.input.value = refused.map((r) => r.email).join("\n");
      showInviteesSummary(addSummaryText(summary), refused);
      invitees.addSummary = summary;
      invitees.data = answer.body;
      if (answer.body.invitees.length > before) {
        invitees.page = Math.floor((answer.body.invitees.length - 1) / runtime.participantsViewportSize);
      }
      renderInvitees();
      refreshGoLive();
    }

    // The step button names how many people Go Live invites, so it follows the list.
    function refreshGoLive() {
      if (!wizard) return;
      refreshFooter();
      card.querySelectorAll(".wizard-step-nav").forEach((nav) => nav.replaceWith(buildStepNav()));
    }

    async function removeInvitee(email, confirmVoted) {
      const answer = await postInvitees({ remove: [email], confirmVoted });
      if (answer.status === 409 && answer.body.code === "invitee-voted") {
        await loadInvitees();
        confirmRemoval(email);
        return;
      }
      if (!answer.ok) {
        showInviteesSummary(answer.body.error || "Could not remove.", []);
        return;
      }
      invitees.data = answer.body;
      showInviteesSummary("Removed " + email + ".", []);
      renderInvitees();
      refreshGoLive();
    }

    async function resendInvitee(invitee) {
      const answer = await postInvitees({ resend: invitee.email });
      if (answer.status === 429 && answer.body.code === "daily-limit") {
        showInviteesSummary(dailyLimitText(answer.body.retryAt), []);
        return;
      }
      if (!answer.ok) {
        showInviteesSummary(answer.body.message || answer.body.error || "Could not resend.", []);
        return;
      }
      invitees.data = { ...invitees.data, ...answer.body };
      showInviteesSummary("Reminder sent to " + invitee.email + ".", []);
      renderInvitees();
    }

    // ── leaving with edits ────────────────────────────────────────────────────

    // A Promise<boolean>, so every caller awaits it.
    function confirmDiscard() {
      return askToDiscard();
    }

    function onBeforeUnload(event) {
      if (!dirty) return undefined;
      event.preventDefault();
      event.returnValue = "";
      return "";
    }

    let reloadAsking = false;
    async function onReloadKey(event) {
      if (!dirty) return;
      const key = event.key;
      const reload = key === "F5" || ((event.ctrlKey || event.metaKey) && !event.altKey && (key === "r" || key === "R"));
      if (!reload) return;
      event.preventDefault();
      if (reloadAsking) return;
      reloadAsking = true;
      const discard = await confirmDiscard();
      reloadAsking = false;
      if (!discard) return;
      disarmExitGuards();
      window.location.reload();
    }

    function armExitGuards() {
      if (exitGuardsArmed) return;
      exitGuardsArmed = true;
      window.addEventListener("beforeunload", onBeforeUnload);
      window.addEventListener("keydown", onReloadKey);
    }

    function disarmExitGuards() {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("keydown", onReloadKey);
      exitGuardsArmed = false;
    }

    // The wizard's Step 3 box: the caller says where messages go (setError) and
    // what to do after input and on blur.
    function wireChoicesBox(box, hooks) {
      const maxLabel = hooks.maxLabel || CHOICE_LABEL_MAX;
      const storedLabels = hooks.storedLabels;
      let keepDefaultSelection = false;
      box.addEventListener("focus", () => {
        if (!holdsOnlyDefaultChoices(box.value)) return;
        box.select();
        keepDefaultSelection = true;
      });
      box.addEventListener("mouseup", (event) => {
        if (!keepDefaultSelection) return;
        event.preventDefault();
        keepDefaultSelection = false;
      });
      box.addEventListener("blur", () => {
        keepDefaultSelection = false;
        const result = sanitizeChoicesText(box.value, box.selectionStart, { keepCaretLine: false, maxLabel, storedLabels });
        if (result.text !== box.value) box.value = result.text;
        hooks.onBlur();
      });
      box.addEventListener("keydown", (e) => {
        // Ctrl+Enter presses the step's button (setupChecklist.js); it starts no line.
        if (e.key !== "Enter" || e.isComposing || e.ctrlKey || e.metaKey) return;
        const { value, selectionStart: start, selectionEnd: end } = box;
        if (isBlank(value.slice(lineStartAt(value, start), start))) {
          e.preventDefault();
          hooks.setError("Type a choice before starting a new line.");
          return;
        }
        if ((value.slice(0, start) + "\n" + value.slice(end)).split("\n").length > runtime.maxChoices) {
          e.preventDefault();
          hooks.setError(`That is the limit — ${runtime.maxChoices} choices maximum.`);
        }
      });
      box.addEventListener("input", () => {
        const result = sanitizeChoicesText(box.value, box.selectionStart, { maxLabel, storedLabels });
        if (result.text !== box.value) {
          box.value = result.text;
          box.setSelectionRange(result.caret, result.caret);
        }
        hooks.onInput();   // first, so setError sees the new text
        if (result.droppedOverflow) hooks.setError(`Only the first ${runtime.maxChoices} choices were kept.`);
        else if (result.truncated) hooks.setError(`Choices are capped at ${maxLabel} characters.`);
        else if (result.droppedBlank) hooks.setError("Blank lines were removed.");
        else hooks.setError("");
      });
    }

    // ── editing session ───────────────────────────────────────────────────────

    function stopHeartbeat() {
      window.removeEventListener("pagehide", onPageHide);
      if (heartbeatTimer !== null) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
    }

    function onPageHide() {
      if (!session || sessionLost) return;
      try {
        void fetch(pollUrl("/edit-session"), {
          method: "DELETE",
          keepalive: true,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clientGuid: session.clientGuid })
        }).catch(() => {});
      } catch {
        // The stale-session sweep releases it within a bounded time.
      }
    }

    async function sendHeartbeat() {
      let alive = false;
      try {
        const res = await fetch(pollUrl("/edit-session/heartbeat"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clientGuid: session.clientGuid })
        });
        // A page shown again after it was hidden finds its never-saved poll discarded.
        if (res.status === 404) {
          stopHeartbeat();
          sessionLost = true;
          leaveWizard();
          await deps.onDiscarded(current.pid);
          return;
        }
        const body = await res.json().catch(() => ({}));
        alive = res.ok && body.alive === true;
      } catch {
        return;
      }
      if (!alive) loseSession();
    }

    function startHeartbeat() {
      stopHeartbeat();
      window.addEventListener("pagehide", onPageHide);
      heartbeatTimer = setInterval(sendHeartbeat, HEARTBEAT_INTERVAL_MS);
    }

    // Answers whether the server discarded the poll: one that was never saved does not outlive its session.
    async function releaseSession() {
      disarmExitGuards(); // leaving editing: no second, browser-drawn prompt (025 FIX10)
      stopHeartbeat();
      if (!session || sessionLost) return false;
      try {
        const res = await fetch(pollUrl("/edit-session"), {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clientGuid: session.clientGuid })
        });
        const body = await res.json().catch(() => ({}));
        return body.discarded === true;
      } catch {
        // The stale-session sweep releases it within a bounded time.
        return false;
      }
    }

    function newClientGuid() {
      return (window.crypto && window.crypto.randomUUID && window.crypto.randomUUID()) ||
        String(Date.now()) + "-" + Math.random().toString(36).slice(2);
    }

    function resetEditState() {
      session = null;
      dirty = false;
      sessionLost = false;
      mode = "READ_ONLY";
      disarmExitGuards();
      stopHeartbeat();
    }

    // After OK, Cancel or a lost session: the row that was open or, failing that, the first control that opens a step.
    function focusSummary() {
      const liveRow = wentLive && card.querySelector(".card-readonly .setup-final > .setup-row-head");
      wentLive = false;
      const opener = liveRow || (lastStep && card.querySelector('.card-readonly .setup-row[data-step="' + lastStep + '"] > button.setup-row-head')) ||
        card.querySelector(".card-readonly button.setup-row-head, .card-continue-setup");
      if (opener) opener.focus();
    }

    // Where the wizard opens: a poll that has gone live at the row asked for; one being set up at the row asked
    // for when it may be opened, else at its first row that is not Done (none when all are).
    function openingStep(step) {
      if (existing) return step || 1;
      if (step && stepReachable(step)) return step;
      return window.SetupChecklist.firstNotDone(stepStatuses());
    }

    // `step` is the row to open the wizard at. `carried` holds the answers of a poll this one replaces.
    // `created` says the poll was made a moment ago by its creator's own request.
    // While the request is out, the list is busy and ignores further taps.
    async function requestEdit(step, carried, created) {
      const list = card.querySelector(".card-readonly .setup-list");
      if (list) {
        if (list.getAttribute("aria-busy") === "true") return;
        list.setAttribute("aria-busy", "true");
      }
      showStatus("");
      const clientGuid = newClientGuid();
      let body = {};
      let ok = false;
      try {
        const res = await fetch(pollUrl("/edit-session"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clientGuid })
        });
        body = await res.json().catch(() => ({}));
        ok = res.ok && body.granted === true;
      } catch {
        body = {};
      }
      if (!ok) {
        if (list) list.removeAttribute("aria-busy");
        // TWEAK32: See specs\20261217-050210-CREATEPOLL-TWEAKS for details.
        showLostNotice(body.message || "You cannot Set Up your poll at this time.");
        deps.onEditEnd(current.pid);
        return;
      }
      session = { clientGuid, poll: body.poll, mode: body.mode, choiceCounts: body.choiceCounts || {} };
      // Every poll opens the wizard; one that has gone live starts from its stored answers, with every step passed.
      mode = "WIZARD";
      existing = !isWizardPoll();
      fresh = Boolean(created || carried);
      openWizardState();
      if (carried) {
        const answers = carried.answers;
        for (const n of carried.visited || []) visitedSteps.add(n);
        Object.assign(wizard, answers, { seen: new Set(answers.seen), keywords: [...answers.keywords], colors: { ...answers.colors }, notice: carried.notice || "" });
        if (!wizard.step) wizard.step = openingStep(0);
      } else {
        wizard.step = openingStep(step);
      }
      dirty = false;
      if (carried) syncWizardDirty();
      deps.onEditStart(current.pid);
      renderWizard();
      revealOpenRow();
      if (created) greet();
      startHeartbeat();
    }

    function loseSession() {
      if (wizard) lastStep = wizard.step;
      // TWEAK09: See specs\20261217-050210-CREATEPOLL-TWEAKS for details.
      const lostStep = !wizard ? "" : wizard.step === INVITE_STEP ? "Invitees" : (WIZARD_STEPS[wizard.step - 1] || {}).short || "";
      stopHeartbeat();
      sessionLost = true;
      resetEditState();
      deps.onEditEnd(current.pid);
      renderReadOnly();
      showLostNotice(lostStep
        ? 'After a period of inactivity, the "' + lostStep + '" Set Up step has closed.'
        : "Poll Set Up has closed in this window.");
      focusSummary();
    }

    function update(nextPoll) {
      current = nextPoll;
      if (mode !== "READ_ONLY") return;
      if (drawnFrom === cardSource()) {
        refreshStateDetail();
        if (showsInvitees()) loadInvitees();
        return;
      }
      const giveFocusBack = window.SetupChecklist.keepFocus(card);
      renderIdle();
      giveFocusBack();
    }

    function refreshStateDetail() {
      const node = card.querySelector(".card-state-detail");
      const text = stateDetailText(current, deps.now ? deps.now() : Date.now());
      if (node && node.textContent !== text) node.textContent = text;
    }

    function renderIdle() {
      renderReadOnly();
    }

    renderIdle();

    return {
      element: card,
      pid: poll.pid,
      isEditing: () => mode !== "READ_ONLY",
      isDirty: () => dirty,
      confirmDiscard,
      update,
      showStatus,
      focusSummary,
      openWizard: async (carried, created) => {
        await requestEdit(0, carried, created);
        // Every step is Done, so none opened and there is nothing to edit.
        if (wizard && !wizard.step && !fresh) await cancelWizard();
      },
      close: closeCard,
      releaseSession
    };
  }

  window.AdminCard = { create, setRuntimeConfig, sanitizeChoicesText, runtime, showInfo, stateWords, rowStateWords, invitationSummary, snackbar };
})();
