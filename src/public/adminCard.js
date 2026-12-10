/**
 * Poll administration card: the read-only face and the six-step wizard that
 * sets up a new poll and edits an existing one. Its look is admin-card-m3.css.
 * Choices box behaviour ported from designDocs/smart-textbox.html
 */
(function () {
  "use strict";

  const DEFAULT_CHOICE_LABELS = ["Choice 1", "Choice 2"];
  const CHOICE_LABEL_MAX = 35;
  const SUMMARY_CHOICES_NAMED = 5;
  const HEARTBEAT_INTERVAL_MS = 10000;
  const DISCARD_HEADLINE = "Discard changes?";
  const DISCARD_TEXT = "Your edits will be lost.";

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
        { label: "Keep editing", value: false, className: "modal-keep" },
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
      if (block.examples) { // TWEAK337: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Example lists side by side, each in a rounded box.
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

  // TWEAK347: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. A help entry written as lines, one paragraph each:
  // the heading with its first line, then the rest. A null heading gives lines alone.
  function helpLines(heading, lines) {
    const [first, ...rest] = lines;
    return [heading ? { heading, text: first } : { text: first }, ...rest.map((text) => ({ text }))];
  }

  function infoButton(label, title, blocks) {
    const button = el("button", "wizard-info");
    button.type = "button";
    // TWEAK334: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. A filled help sign, "?", announced and titled "Help".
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
    return value ? new Date(value).toLocaleString() : "not Live"; // TWEAK302: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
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

  // TWEAK274: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The state words /manage uses, on /admin too.
  const STATE_WORDS = {
    "INITIALIZED": ["Poll setup incomplete", "poll setup incomplete"], // TWEAK293: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
    "EDITING": ["Setting up", "setting up"],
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
  // TWEAK17: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. A list row of a poll in setup whose only step left is
  // "Go Live" says so; the checks are a card's nextPublishStep, on the stored poll.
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
  function rowStateWords(poll) {
    if (poll.pollState === "INITIALIZED" && readyToGoLive(poll)) return "Poll setup incomplete. Last step: (Go Live)";
    return stateWords(poll.pollState);
  }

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

  // TWEAK84: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The card menu's items carry a round icon, as the hamburger menu's: a disc in the item's
  // colour with the glyph cut out in the page colour.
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

    function showStatus(message) {
      status.textContent = message || "";
      status.hidden = !message;
    }

    function pollUrl(suffix) {
      return "/api/admin/polls/" + encodeURIComponent(current.pid) + (suffix || "");
    }

    // ── new-poll wizard ───────────────────────────────────────────────────────
    // A poll that has not been published (worded state INITIALIZED) is set up
    // through a six-step wizard inside the card. Top to bottom: the Settings
    // Summary, the Named Circles, the current step's panel, and the Cancel / Save /
    // Publish footer. The wizard holds an edit session, so the one-card-at-a-time
    // rule applies.

    const WIZARD_STEPS = [
      { n: 1, name: "Who can vote", short: "Who" },
      { n: 2, name: "Title and Notes", short: "Title" }, // TWEAK279: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
      { n: 3, name: "Choices", short: "Choices" },
      { n: 4, name: "View", short: "View" },
      { n: 5, name: "How to vote", short: "How" },
      { n: 6, name: "When to vote", short: "When" }
    ];

    // Only an Administrator sees the line graph switch. Read once from GET /api/me, the
    // same field adminList.js reads; null until the answer arrives, and false on failure.
    let viewerIsAdmin = null;
    let viewerLookup = null;
    function lookupViewer() {
      if (!viewerLookup) {
        viewerLookup = fetch("/api/me")
          .then((res) => (res.ok ? res.json() : {}))
          .then((body) => { viewerIsAdmin = body?.isAdmin === true; })
          .catch(() => { viewerIsAdmin = false; });
      }
      return viewerLookup;
    }

    // Step 1's three answers and the values they store, verbatim.
    // TWEAK206: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The support lines and the Who can vote
    // dialog's texts, as worded there.
    const WHO_OPTIONS = [
      {
        key: "link", label: "Anyone you send the link to",
        support: "Only people you send the link to will be able to vote in and view your poll.",
        help: [ // TWEAK347: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. One line each.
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

    let wizard = null;       // the open wizard: answers, current step, visited/answered
    let wizardSaved = null;  // what the last Save kept, reopened from the Summary Text
    const richEditors = {};
    // The wizard is also open on a poll that is not in its new-poll wizard (anything
    // published). It then starts from the poll, with every step answered, and its
    // footer is Cancel / Save changes.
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

    // Step 5. "One or more choices" is Multiple-Choice Poll, 1 to every choice: the
    // server has no range or exact count yet, so the range's state stays at its
    // defaults.
    function storedHow() {
      return {
        multi: current.choiceMode === "Multiple-Choice Poll",
        rangeKind: "range",
        from: 1,
        to: null,
        exact: 2,
        mutable: current.voteMutability === "Dynamic-Vote Poll"
      };
    }

    // Step 6: "now" / "none" are no date (startAt / endAt null);
    // the dates are kept as datetime-local strings, in the browser's time zone.
    function storedWhen() {
      return {
        startMode: current.startAt ? "on" : "now",
        startLocal: toLocalInputValue(current.startAt),
        endMode: current.endAt ? "on" : "none",
        endLocal: toLocalInputValue(current.endAt)
      };
    }

    // An existing poll's answers, in the wizard's shape: every step answered, and
    // every choice it has.
    function pollAnswers() {
      return {
        who: whoFromPoll(current), step: 1, visited: [1, 2, 3, 4, 5, 6], answered: [1, 2, 3, 4, 5, 6],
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
      return wizardSaved || {
        who: whoFromPoll(current), step: 1, visited: [1], answered: [],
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
        visited: new Set(from.visited),
        answered: new Set(from.answered),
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
    function choicesProblem() {
      if (choiceLines().length < runtime.minChoices) return `Add at least ${runtime.minChoices} choices.`;
      return "";
    }

    // What Step 5's answers mean for the current number of choices: always 1 to
    // every choice. "One or more choices" needs 2 choices. It never makes the poll
    // unpublishable.
    function howPlan(s = wizard) {
      const n = choiceLines(s).length;
      if (!s.multi || n < 2) return { multi: false, kind: "one", min: 1, max: 1, n };
      return { multi: true, kind: "range", min: 1, max: n, n };
    }

    function howPhrase(plan) {
      if (plan.kind === "one") return "one choice";
      if (plan.kind === "exact") return "exactly " + plan.min + " choices";
      return "from " + plan.min + " to " + plan.max + " choices";
    }

    // Step 6's dates as Date objects, or null for "immediately" / "no end date".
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
    function scheduleProblem() {
      // On an existing poll, only a date that was changed is checked, so a CLOSED
      // poll's past end does not block saving its title.
      if (existing) {
        const base = wizardBase();
        const changed = ["startMode", "startLocal", "endMode", "endLocal"].some((k) => wizard[k] !== base[k]);
        if (!changed) return "";
      }
      const start = startDate();
      const end = endDate();
      // TWEAK263: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
      if (start && end && start >= end) return wizard.lastDateEdited === "start" ? START_AFTER_END : END_BEFORE_START;
      if (end && end <= new Date()) return "The end must be in the future.";
      return "";
    }

    // "Sat, Oct 3 at 9:00 AM", with the year when it is not this year (TWEAK274: no "on").
    function whenText(date) {
      const day = { weekday: "short", month: "short", day: "numeric" };
      if (date.getFullYear() !== new Date().getFullYear()) day.year = "numeric";
      return date.toLocaleDateString(undefined, day) + " at " +
        date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
    }

    // The Summary Text's when-line as [lead, part, field] triples, decided by the poll
    // state first and the dates second: "started" only once voting has started, "ended"
    // only once it is CLOSED or ARCHIVED, whatever the clock says. An unpublished poll
    // (the wizard) words its dates as plans.
    // TWEAK274: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Start and end, not open and close.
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
      const closing = end ? [" and ends ", whenText(end), "endAt"] : [" and ", 'continues until you "End voting"', "endAt"]; // TWEAK301
      return [opening, closing];
    }

    // A repeated choice blocks leaving Step 3, Save and Publish.
    function duplicateMessage() {
      const dup = firstDuplicateChoice(wizard.choicesText);
      return dup ? "\u201C" + dup + "\u201D is already a choice." : "";
    }

    function titleIsSet() {
      return wizard.title.trim() !== "" && !DEFAULT_TITLE.test(wizard.title);
    }

    function keywordsTotal(list) {
      return list.join(",").length;
    }

    function syncWizardDirty() {
      dirty = wizardDirty();
      if (dirty) armExitGuards();
      else disarmExitGuards();
    }

    async function goToStep(n) {
      if (!commitNotes() || !commitChoices()) return;
      if (wizard.step === 3 && n !== 3) {
        if (duplicateMessage()) {
          const box = card.querySelector('[id^="pollChoices-"]');
          if (box) box.focus();
          return;
        }
        if (!(await confirmChoiceDeletions())) return;
      }
      wizard.step = n;
      wizard.visited.add(n);
      renderWizard();
      // TWEAK295: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. On a phone, every step change (Prev, Next or a numbered
      // circle) scrolls the editor back to where it opened: the poll's row at the top, under the page's head.
      if (isPhoneLayout() && deps.onStepChange) deps.onStepChange(current.pid);
    }

    // The Choices textbox's text when the session began — what "Cancel"
    // restores, whole (C2).
    function sessionChoicesText() {
      return [...((session && session.poll.choices) || [])]
        .sort((a, b) => a.position - b.position)
        .map((c) => c.label)
        .join("\n");
    }

    // The deletions the current textbox implies, by the server's own rule: a
    // stored label with no matching trimmed line is deleted. Counts come from the
    // session-start snapshot, never a fresher number (C3).
    function pendingVotedDeletions() {
      if (!session || editMode() !== "UPDATE") return [];
      const lines = new Set(choiceLines().map((l) => l.trim()).filter((l) => l.length > 0));
      return ((session.poll.choices) || [])
        .filter((c) => !lines.has(c.label.trim()) && (session.choiceCounts && session.choiceCounts[c.id] || 0) > 0)
        .map((c) => ({ id: c.id, label: c.label, votes: session.choiceCounts[c.id] }));
    }

    // Resolves true when leaving the Choices section may proceed: no voted
    // deletion is pending, the same set was already confirmed, or Delete is
    // pressed. Cancel reverts the whole textbox to its session-entry text
    // and stays put. Zero-vote deletions never prompt (C2).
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

    // ── Settings Summary ──
    // A part is tappable only once its step has been answered (Next pressed on it).
    // A tappable part is inline text with a button's role: a real <button> is an
    // inline block, so a long part could not wrap with the sentence.
    function summaryPart(text, step, field, label = text) {
      if (!wizard.answered.has(step)) return plainPart(text);
      return tappablePart(text, label + ": change in Step " + step, () => goToStep(step));
    }

    function plainPart(text) {
      const span = el("span", "wizard-summary-part", typeof text === "string" ? text : undefined);
      if (typeof text !== "string") span.appendChild(text);
      return span;
    }

    function tappablePart(text, label, onActivate) {
      const link = el("span", "wizard-summary-part wizard-summary-link", typeof text === "string" ? text : undefined);
      if (typeof text !== "string") link.appendChild(text);
      link.setAttribute("role", "button");
      link.tabIndex = 0;
      link.setAttribute("aria-label", label);
      link.addEventListener("click", onActivate);
      link.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        onActivate();
      });
      return link;
    }

    function hasVisibleText(html) {
      const holder = el("div");
      holder.innerHTML = html || "";
      return holder.textContent.trim() !== "";
    }

    function invitationMessagePart(s, part) {
      const text = "A Custom Invitation Email Message has been entered";
      if (part !== summaryPart) return part(text, 1, "invitationMessage", "Custom Email Message");
      if (!s.answered.has(1)) return plainPart(text);
      return tappablePart(text, "Custom Email Message: change in Step 1", async () => {
        await goToStep(1);
        const edit = card.querySelector("#pollInvitationMessage-" + current.pid);
        if (edit) edit.focus();
      });
    }

    function linkPreviewMessagePart(s, part) {
      const text = "A Link Preview Message has been entered";
      if (part !== summaryPart) return part(text, 1, "linkPreviewMessage", "Link Preview Message");
      if (!s.answered.has(1)) return plainPart(text);
      return tappablePart(text, "Link Preview Message: change in Step 1", async () => {
        await goToStep(1);
        const edit = card.querySelector("#pollLinkPreviewMessage-" + current.pid);
        if (edit) edit.focus();
      });
    }

    // The Summary Text: the title and subtitle as the heading, drawn with the Poll
    // Card's own .poll-title / .poll-subtitle classes, then one line per aspect of the
    // poll. The heading is plain until Step 2 is answered.
    function buildSummary(s = wizard, part = summaryPart) {
      // An existing poll's summary in the wizard is worded for its state.
      if (s === wizard && existing) s = { ...wizard, state: wordedState() };
      const section = el("section", "wizard-summary");
      section.setAttribute("aria-label", "Settings summary");
      const who = s.who;
      const title = s.title.trim();
      const subtitle = s.subtitle.trim();
      // On the phone layout the wizard's own summary is the title and subtitle alone, as
      // plain text: the steps below it say the rest (TWEAK43).
      const brief = part === summaryPart && isPhoneLayout();
      if (title) {
        const heading = el("p", "poll-title wizard-summary-title");
        heading.id = "card-title-" + current.pid; // names the phone dialog that shows this card (cardDialog.js)
        heading.appendChild(brief ? plainPart(title) : part(title, 2, "title"));
        section.appendChild(heading);
      }
      if (subtitle) {
        const sub = el("p", "poll-subtitle wizard-summary-subtitle");
        sub.appendChild(brief ? plainPart(subtitle) : part(subtitle, 2, "subtitle"));
        section.appendChild(sub);
      }
      if (brief) return section;
      if (s.notesHtml) {
        const notes = el("span", "wizard-summary-notes-text");
        notes.innerHTML = s.notesHtml;
        // TWEAK214: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. One line, ending in an ellipsis
        // (its line breaks become spaces), and the "Notes" label, not the notes, is the link to Step 2.
        notes.querySelectorAll("br").forEach((br) => br.replaceWith(" "));
        const notesLine = el("p", "wizard-summary-text wizard-summary-notes");
        notesLine.append(part("Voting Notes", 2, "notes", "Voting Notes"), ": ", notes); // TWEAK279
        section.appendChild(notesLine);
      }
      const line = () => section.appendChild(el("p", "wizard-summary-text"));
      const who1 = line();
      who1.classList.add("wizard-summary-who");
      // TWEAK298: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. A link poll's line is its sharing sentence, then
      // whether votes are anonymous; it does not say "Your poll is a Private Poll".
      // TWEAK301: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. No "Your poll is a … Poll."
      // and no "Votes are anonymous.": only a poll that shows its voters says so.
      const anonymity = () => part("Users can see who voted for what.", 1, "pollVisibility");
      // An invitation poll says whether votes are anonymous before how the poll is shared (TWEAK03).
      if (who === "invite" && s.showVoters) who1.append(anonymity(), " ");
      // The two private wordings belong to the sharing mode, which a voted Private
      // poll may still switch, so they stay tappable when the visibility is frozen.
      const hasLinkMessage = s.hasLinkPreviewMessage !== undefined ? s.hasLinkPreviewMessage : hasVisibleText(s.linkPreviewMessageHtml);
      if (who === "link") {
        who1.append(part("Anyone you send the link to", 1, "pollSharingMode"), " can vote in and view your poll."); // TWEAK301
        if (s.showVoters) who1.append(" ", anonymity()); // TWEAK298
        // TWEAK245: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Copy poll link follows the sharing sentence, in the line.
        if (part === readOnlyPart && current.canCopyLink) who1.append(" ", copyLinkButton());
        // The link preview message belongs to the link, so its sentence ends the sharing paragraph.
        if (hasLinkMessage) {
          const linkMessage = el("span", "wizard-summary-link-preview-message");
          linkMessage.append(linkPreviewMessagePart(s, part), ".");
          who1.append(" ", linkMessage);
        }
      } else if (who === "invite") {
        who1.append(part("Only people you invite", 1, "pollSharingMode"), " by email can vote in or view your poll."); // TWEAK301
      } else {
        who1.append(part("Everyone on CrowdPoll", 1, "pollVisibility"), " can vote in and view your poll."); // TWEAK301
      }
      const hasMessage = s.hasInvitationMessage !== undefined ? s.hasInvitationMessage : hasVisibleText(s.invitationMessageHtml);
      if (who === "invite" && hasMessage) {
        const messageLine = line();
        messageLine.classList.add("wizard-summary-invitation-message");
        messageLine.append(invitationMessagePart(s, part), ".");
      }
      // TWEAK02: See specs/20261207-140613-POLL-CARD-MODAL for details. Each line shows whenever its setting has
      // something to say, whether or not its step has been answered.
      if (who === "public" && s.keywords.length) {
        const keywordsLine = line();
        keywordsLine.classList.add("wizard-summary-keywords");
        keywordsLine.append("It can be found by searching for ", part(s.keywords.join(", "), 2, "keywords"), ".");
      }
      // The choices themselves.
      if (choiceLines(s).length) {
        const choicesLine = line();
        choicesLine.classList.add("wizard-summary-choices");
        // The summary names five choices at most and counts the rest, at rest and in the
        // wizard alike (TWEAK27, TWEAK36); the Choices step lists them all.
        const labels = choiceLines(s).map((l) => l.trim());
        const named = labels.slice(0, SUMMARY_CHOICES_NAMED);
        const more = labels.length - named.length;
        choicesLine.append("Voters choose from ", part(named.join(", "), 3, "labels"));
        if (more) choicesLine.append("... (" + more + (more === 1 ? " more choice)" : " more choices)"));
        choicesLine.append(".");
      }
      if (who !== "public") {
        const addLine = line();
        addLine.classList.add("wizard-summary-add-choices");
        // TWEAK298: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Said only when voters may add choices.
        if (s.addChoices) addLine.append(part("Voters may add choices.", 3, "votersAddChoices"));
        else addLine.remove();
      }
      if (s.enteredOrder) {
        const orderLine = line();
        orderLine.classList.add("wizard-summary-entered-order");
        orderLine.append(part("Choices are shown in the order entered.", 3, "choicesInEnteredOrder"));
      }
      buildColorsSummaryLine(s, line, part);
      // How to vote.
      const howLine = line();
      howLine.classList.add("wizard-summary-how");
      howLine.append("Each voter selects ", part(howPhrase(howPlan(s)), 5, "choiceMode"), ", and ",
        part(s.mutable ? "can change their vote" : "their vote is final", 5, "voteMutability"), ".");
      // When to vote. The opening phrase is the start's part, the closing phrase the end's.
      const whenLine = line();
      whenLine.classList.add("wizard-summary-when");
      for (const [lead, text, field] of whenPhrases(s.state || "INITIALIZED", startDate(s), endDate(s))) {
        whenLine.append(lead, part(text, 6, field));
      }
      whenLine.append(".");
      return section;
    }

    // Colors set by hand, then the line graph; no line when there is neither.
    function buildColorsSummaryLine(s, line, part) {
      const colors = colorsOfLines(s);
      const colored = choiceLines(s).map((l) => l.trim()).filter((_label, i) => colors[i]);
      if (!colored.length && !s.lineGraph) return null;
      const colorsLine = line();
      colorsLine.classList.add("wizard-summary-colors");
      if (!colored.length) {
        colorsLine.append(part("The line graph is shown.", 4, "colors"));
        return colorsLine;
      }
      const count = colored.length;
      colorsLine.append(part(count + (count === 1 ? " color has" : " colors have") + " been set manually", 4, "colors"), ":");
      for (const label of colored) {
        const swatch = el("span", "wizard-summary-swatch");
        paintSwatch(swatch, s.colors[label]);
        swatch.setAttribute("role", "img");
        swatch.setAttribute("aria-label", label + ": " + colorName(s.colors[label]));
        swatch.title = label + ": " + colorName(s.colors[label]);
        colorsLine.append(" ", swatch);
      }
      colorsLine.append(".");
      appendLineGraphSentence(colorsLine, s, part);
      return colorsLine;
    }

    function appendLineGraphSentence(colorsLine, s, part) {
      if (s.lineGraph) colorsLine.append(" ", part("The line graph is shown.", 4, "colors"));
    }

    // Typing in Step 2 updates the summary and the footer (Publish) in place, so the
    // field being typed in keeps its focus.
    function refreshWizardChrome() {
      const summary = card.querySelector(".wizard-summary");
      if (summary) summary.replaceWith(buildSummary());
      card.querySelectorAll(".wizard-footer").forEach((footer) => {
        const fresh = buildFooter();
        fresh.className = footer.className;
        footer.replaceWith(fresh);
      });
      card.querySelectorAll(".wizard-next").forEach(setNextBlocked);
      if (existing) {
        const note = card.querySelector(".wizard-review-note");
        const needed = reviewNeeded();
        const fresh = card.querySelector(".wizard-footer");
        if (needed && !note && fresh) fresh.before(reviewNote());
        else if (!needed && note) note.remove();
      }
    }

    function setNextBlocked(next) {
      const blocked = Boolean(duplicateMessage());
      next.disabled = blocked;
      next.title = blocked ? "Remove the duplicate choice first." : "";
    }

    // Only one line of the summary, for a change made as a field loses focus: the
    // press that moved focus may be on a summary part or the footer, and replacing
    // either before the release would swallow that click. Used for the keywords
    // line and the choices line.
    function refreshSummaryLine(className) {
      const summary = card.querySelector(".wizard-summary");
      if (!summary) return;
      const fresh = buildSummary().querySelector("." + className);
      const old = summary.querySelector("." + className);
      if (old && fresh) old.replaceWith(fresh);
      else if (old) old.remove();
      else if (fresh) {
        // Keep the lines in order: insert before the line that follows it in a fresh build.
        const next = fresh.nextElementSibling;
        const nextClass = next && [...next.classList].find((c) => /^wizard-summary-(who|invitation-message|keywords|choices|colors|how|when)$/.test(c));
        summary.insertBefore(fresh, (nextClass && summary.querySelector("." + nextClass)) || null);
      }
    }

    // ── Named Circles ──
    // TWEAK331: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Every circle but the current one opens its step, in any order.
    // A complete step is a filled check, an incomplete one an outlined number, and the current step an outlined number
    // with a thick accent ring; all of them in the control colour. Every short name sits above its circle.
    // A step is complete when its answers would let the poll go live, whether or not it was visited.
    function stepComplete(n) {
      if (n === 2) return titleIsSet();
      if (n === 3) return choicesProblem() === "" && duplicateMessage() === "";
      if (n === 6) return scheduleProblem() === "";
      return true;
    }

    function buildCircles() {
      const nav = el("ol", "wizard-steps");
      nav.setAttribute("aria-label", "Steps");
      for (const st of WIZARD_STEPS) {
        const li = el("li", "wizard-step");
        const isCurrent = st.n === wizard.step;
        const isComplete = !isCurrent && stepComplete(st.n);
        li.classList.add(isCurrent ? "is-current" : isComplete ? "is-complete" : "is-incomplete");
        const btn = el("button", "wizard-step-btn");
        btn.type = "button";
        btn.setAttribute("aria-label", "Step " + st.n + ", " + st.name +
          (isCurrent ? " (current)" : isComplete ? " (complete)" : " (not complete)"));
        if (isCurrent) btn.setAttribute("aria-current", "step");
        const label = el("span", "wizard-step-label", st.short);
        const circle = el("span", "wizard-step-circle", isComplete ? "✓" : String(st.n));
        circle.setAttribute("aria-hidden", "true");
        label.setAttribute("aria-hidden", "true");
        btn.append(label, circle);
        if (!isCurrent) btn.addEventListener("click", () => goToStep(st.n));
        li.appendChild(btn);
        nav.appendChild(li);
      }
      return nav;
    }

    // ── Step panels ──
    // TWEAK287: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. "<< Prev" goes back a step, as Next goes on; going back is never blocked.
    function prevButton() {
      const prev = el("button", "m3-filled-btn wizard-prev", "<< Prev");
      prev.type = "button";
      prev.setAttribute("aria-label", "Previous step");
      prev.addEventListener("click", () => { void goToStep(wizard.step - 1); });
      return prev;
    }

    function nextButton() {
      const next = el("button", "m3-filled-btn wizard-next", "Next >>");
      next.type = "button";
      next.setAttribute("aria-label", "Next step");
      setNextBlocked(next);
      next.addEventListener("click", () => {
        if (wizard.step === 2) wizard.titleTouched = true;
        if (wizard.step === 3) wizard.choicesTouched = true;
        wizard.answered.add(wizard.step);
        goToStep(wizard.step + 1);
      });
      return next;
    }

    function buildStep1() {
      const body = el("div", "wizard-step-body");
      const group = el("div", "m3-radio-list");
      group.setAttribute("role", "radiogroup");
      group.setAttribute("aria-label", "Who can vote?");
      for (const option of WHO_OPTIONS) {
        // TWEAK349: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Each answer is its own bordered section: its radio, its field and,
        // for the chosen private answer, "Users can see who voted for what" (one setting, shown where it applies).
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
        if (option.key === "link" && wizard.who === "link") {
          section.appendChild(m3RichTextField({
            key: "linkPreviewMessage", htmlKey: "linkPreviewMessageHtml", idPrefix: "pollLinkPreviewMessage-",
            label: "Link Preview Message",
            // TWEAK210
            support: "Optional. If you would like a message to be displayed in a messaging app when the poll's link is shared, enter it here.",
            max: 100, editLabel: "Edit link preview message",
            fieldClass: "m3-field--link-preview", supportAbove: true // TWEAK281, TWEAK282
          }).wrap);
        }
        if (option.key === "invite" && wizard.who === "invite") {
          section.appendChild(m3RichTextField({
            key: "invitationMessage", htmlKey: "invitationMessageHtml", idPrefix: "pollInvitationMessage-",
            label: "Custom Email Message",
            support: "Optional. Added to the invitation email we send to the people you invite, and shown in the link preview when the poll's link is shared.",
            max: 1000, editLabel: "Edit custom email message",
            supportAbove: true, // TWEAK282
            fieldClass: "m3-field--email-message" // TWEAK289
          }).wrap);
        }
        if (option.key !== "public" && wizard.who === option.key) section.appendChild(buildVotersSwitch());
      }
      body.appendChild(group);
      return body;
    }

    // ── "Users can see who voted for what" ──
    // Yes / No radios inside the chosen private answer's section (TWEAK349), for private polls only (TWEAK329: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.).
    // No (the default) is voteAnonymity "Yes"; Yes is "No".
    const VOTERS_SWITCH_LABEL = "Users can see who voted for what";
    const VOTERS_SWITCH_HELP = [ // TWEAK347: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
      "No: votes are anonymous.",
      "Voters can see how many votes each choice has received, but not who cast them.",
      "Yes: a list of the voters and which choice(s) they voted for, will be available on the Poll Details page."
    ];

    const WHO_TITLE = "Who can vote";

    function whoHelp() {
      const blocks = WHO_OPTIONS.flatMap((option) => helpLines(option.label, option.help)); // TWEAK347
      if (wizard.who !== "public") blocks.push(...helpLines(VOTERS_SWITCH_LABEL, VOTERS_SWITCH_HELP));
      return blocks;
    }

    function buildVotersSwitch() {
      // TWEAK329: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. A Yes / No radio pair, not a switch: both answers in view.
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

    // TWEAK329: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The Yes / No pair that stands for every former switch: the setting's name
    // (with its info button, if any) over two radios, "Yes: …" first, then "No: …", each
    // saying what that answer does (the text the switch's On and Off states showed).
    // TWEAK12: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. Each question of Steps 3, 5 and 6 and its answers
    // inside one bordered box (TWEAK10 had drawn one box per answer).
    function optionGroup(...parts) {
      const group = el("div", "wizard-option-group");
      group.append(...parts);
      return group;
    }

    function yesNoGroup({ key, label, yes, no, checked, info, groupClass, onPick, noFirst, rowInfo, boxed }) {
      const group = el("div", "m3-yesno" + (groupClass ? " " + groupClass : "") + (boxed ? " wizard-option-group" : "")); // TWEAK12
      const heading = el("div", "m3-row-heading m3-yesno-heading");
      const name = el("span", "m3-yesno-label", label);
      name.id = key + "Heading-" + current.pid;
      heading.append(...(info ? [name, info] : [name]));
      const list = el("div", "m3-radio-list");
      list.setAttribute("role", "radiogroup");
      list.setAttribute("aria-labelledby", name.id);
      // TWEAK339: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. A [label, description] pair draws the description under the label, as on Step 1.
      const [yesLabel, yesSupport] = Array.isArray(yes) ? yes : [yes, null];
      const [noLabel, noSupport] = Array.isArray(no) ? no : [no, null];
      // TWEAK343: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. rowInfo(label) puts a help icon after each radio's label instead of the heading's.
      const yesRow = m3RadioRow(key, "yes", yesLabel, yesSupport, checked === true, () => onPick(true), false,
        rowInfo ? rowInfo(yesLabel) : undefined);
      const noRow = m3RadioRow(key, "no", noLabel, noSupport, checked !== true, () => onPick(false), false,
        rowInfo ? rowInfo(noLabel) : undefined);
      list.append(...(noFirst ? [noRow, yesRow] : [yesRow, noRow])); // TWEAK333: the display order lists Results order first
      group.append(heading, list);
      return group;
    }

    // ── Copy poll link ──
    // A short tonal button at the end of the Settings Summary's Who line, on the
    // read-only card only (TWEAK03): the wizard's summary describes unsaved settings,
    // and a link copied there previews the poll as it was last saved.
    function copyLinkButton() {
      const btn = el("button", "m3-tonal-btn wizard-summary-copy-link", "Copy poll link");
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

    // Keywords: Material 3 input chips. Enter or comma makes a chip; lower case
    // letters, digits and spaces; no duplicates; 200 characters in total.
    function m3KeywordsField() {
      const id = "pollKeywords-" + current.pid;
      const field = m3Field(
        "Keywords",
        id,
        "Keywords are used by Search.\nComma separates keywords (keyword1, keyword 2)." // TWEAK323: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
      );
      field.wrap.classList.add("m3-field--chips", "m3-field--inline"); // TWEAK324: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The chips start on the label's line.
      const chips = el("div", "m3-chip-row");
      const input = el("input", "m3-field-input m3-chip-input");
      input.id = id;
      input.type = "text";
      input.autocapitalize = "none";
      input.setAttribute("autocomplete", "off");
      input.setAttribute("enterkeyhint", "done");
      input.setAttribute("aria-describedby", field.support.id);
      chips.appendChild(input);
      field.box.appendChild(chips);

      function update() {
        field.counter.textContent = keywordsTotal(wizard.keywords) + " / " + KEYWORDS_TOTAL_MAX;
      }
      function changed(summaryOnly) {
        drawChips();
        syncWizardDirty();
        if (summaryOnly) refreshSummaryLine("wizard-summary-keywords");
        else refreshWizardChrome();
        update();
      }
      function drawChips() {
        chips.querySelectorAll(".m3-chip").forEach((chip) => chip.remove());
        wizard.keywords.forEach((word, i) => {
          const chip = el("span", "m3-chip");
          chip.appendChild(el("span", "m3-chip-text", word));
          const remove = el("button", "m3-chip-remove", "×");
          remove.type = "button";
          remove.setAttribute("aria-label", "Remove keyword " + word);
          remove.addEventListener("click", () => {
            wizard.keywords.splice(i, 1);
            field.setError("");
            changed();
            input.focus();
          });
          chip.appendChild(remove);
          chips.insertBefore(chip, input);
        });
      }
      // Returns true when the text became a chip (or was blank).
      function commit(text, summaryOnly) {
        const word = text.trim().replace(/ {2,}/g, " ");
        if (!word) return true;
        if (wizard.keywords.includes(word)) {
          field.setError("Already added.");
          return false;
        }
        if (keywordsTotal([...wizard.keywords, word]) > KEYWORDS_TOTAL_MAX) {
          field.setError("Keywords can total at most " + KEYWORDS_TOTAL_MAX + " characters.");
          return false;
        }
        wizard.keywords.push(word);
        field.setError("");
        changed(summaryOnly);
        return true;
      }
      input.addEventListener("keydown", (event) => {
        if (event.isComposing) return;
        if (event.key === "Enter") {
          event.preventDefault();
          if (commit(input.value)) input.value = "";
          update();
        } else if (event.key === "Backspace" && input.value === "" && wizard.keywords.length) {
          wizard.keywords.pop();
          field.setError("");
          changed();
        }
      });
      input.addEventListener("input", () => {
        field.setError("");
        // Capitals become lower case; anything but letters, digits, spaces and commas is dropped.
        let text = input.value.toLowerCase().replace(/[^a-z0-9 ,]/g, "");
        const parts = text.split(",");
        text = parts.pop();
        for (const part of parts) {
          if (!commit(part)) { text = part + text; break; }
        }
        if (input.value !== text) input.value = text;
        update();
      });
      // Leaving the field makes a chip of what is typed, so the last keyword is not
      // lost for want of a comma. Text that cannot become one keeps its error, and is
      // dropped when the user leaves the step, saves or publishes.
      input.addEventListener("blur", () => {
        if (commit(input.value, true)) input.value = "";
      });
      chips.addEventListener("click", (event) => { if (event.target === chips) input.focus(); });
      drawChips();
      update();
      return { ...field, input };
    }

    function commitNotes() {
      return Object.values(richEditors).every((editor) => editor.commit());
    }

    function m3NotesField() {
      return m3RichTextField({
        // TWEAK279: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
        key: "notes", htmlKey: "notesHtml", idPrefix: "pollNotes-", label: "Voting Notes",
        support: "Optional notes to guide the voters",
        max: window.NotesEditor.NOTES_MAX, editLabel: "Edit notes",
        info: infoButton("Voting Notes", "Voting Notes", helpLines(null, NOTES_HELP)), // TWEAK347
        fieldClass: "m3-field--poll-notes",
        supportAbove: true // TWEAK52: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. Its help under the label, as the Custom Email Message's.
      });
    }

    const NOTES_HELP = [ // TWEAK347: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
      "You can give the voters guidance beyond just the basic site-wide instructions on how to cast a vote.",
      "Such as, why the poll was created or how the results will be used.",
      "You could also provide background information or where to find more details related to the topic.",
      "The Voting Notes appear on the Poll Details view."
    ];


    function m3RichTextField({ key, htmlKey, idPrefix, label, support, max, editLabel, info, fieldClass, supportAbove }) {
      const id = idPrefix + current.pid;
      const field = m3Field(label, id, support, info);
      field.wrap.classList.add("m3-field--notes");
      if (fieldClass) field.wrap.classList.add(fieldClass);
      // TWEAK282: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. On every device a message's help sits under its label, the counter alone below the field.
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
        preview.appendChild(text);
        openFromBox(preview, id, editLabel, field.support.id, openEditor); // TWEAK210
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

      // TWEAK321: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Title and Subtitle beside their labels; no help under the Title
      // (it still shows its error), "Optional" under the Subtitle.
      const title = m3TextField("Title", "pollTitle-" + current.pid, "",
        TITLE_MAX, wizard.title,
        (value) => {
          wizard.title = value;
          syncWizardDirty();
          showTitleError();
          refreshWizardChrome();
        },
        () => subtitle.input.focus(), "next");
      // TWEAK204: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. A new poll's title starts empty, with a hint.
      title.input.placeholder = "enter your new poll title";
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
        () => (keywords ? keywords.input.focus() : subtitle.input.blur()),
        isPublic ? "next" : "done");

      title.wrap.classList.add("m3-field--inline"); // TWEAK321
      subtitle.wrap.classList.add("m3-field--inline");
      body.append(title.wrap, subtitle.wrap, m3NotesField().wrap);
      // Keywords are for public polls only; on a private poll they are kept but hidden.
      if (isPublic) {
        keywords = m3KeywordsField();
        body.appendChild(keywords.wrap);
      }
      return body;
    }

    // ── Step 3: Choices ──
    // The choices box and its rules (wireChoicesBox, sanitizeChoicesText) in Step
    // 2's underlined field: one choice per line, Enter starts a new one. Until it is
    // opened the field is a one-line preview of the choices (TWEAK299).

    function storedChoiceLabels() {
      return new Set(existing ? ((session && session.poll.choices) || []).map((c) => c.label.trim()) : []);
    }

    function openChoicesList() {
      wizard.choicesOpen = true;
      wizard.choicesAtOpen = wizard.choicesText;
      renderWizard();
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

    function commitChoices() {
      if (!wizard || !wizard.choicesOpen) return true;
      closeChoicesList();
      renderWizard();
      return true;
    }

    function focusChoicesLink() {
      const edit = card.querySelector(".wizard-choices-preview#pollChoices-" + current.pid); // TWEAK210
      if (edit) edit.focus();
    }

    function buildChoicesPreview(field, id) {
      const preview = el("div", "wizard-choices-preview");
      const lines = el("div", "wizard-choices-lines");
      const all = choiceLines();
      // TWEAK299, TWEAK300: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Every choice, separated by commas (the
      // sheets' ::after), on as many lines as they need; the placeholder is in italics.
      if (all.length) {
        for (const line of all) lines.appendChild(el("div", null, line));
      } else {
        lines.textContent = "Enter your choices here";
        lines.classList.add("is-placeholder");
      }
      preview.appendChild(lines);
      openFromBox(preview, id, "Edit choices", field.support.id, openChoicesList); // TWEAK210
      field.box.appendChild(preview);
    }

    // TWEAK210: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. No "... edit" link: the preview box
    // itself opens its editor, from a click or from Enter or Space, unless it is locked (aria-disabled).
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

    // TWEAK41: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. rowClass "choices-done-row": the same Done, in a row under the help line
    // (shown on phones only).
    function buildChoicesBar(rowClass) {
      const bar = el("div", rowClass || "notes-editor-bar");
      // TWEAK308: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. No "Choices" heading: the step heading names it.
      const actions = el("div", "notes-editor-actions");
      // TWEAK299: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. No Cancel: Done (or leaving the step) keeps the list.
      const done = el("button", "notes-editor-done", "Done");
      done.type = "button";
      done.addEventListener("click", () => {
        closeChoicesList();
        renderWizard();
        focusChoicesLink();
      });
      actions.append(done);
      bar.append(actions);
      return bar;
    }

    function buildStep3() {
      const body = el("div", "wizard-step-body wizard-fields");
      const id = "pollChoices-" + current.pid;
      // TWEAK299, TWEAK300: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. An error still takes the help line's place.
      // TWEAK16, TWEAK32: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The help line only while the
      // editor is open; closed, the line is empty unless an error takes its place.
      const field = m3Field("Choices", id, wizard.choicesOpen ? "Enter each Choice on a new line." : "");
      field.wrap.classList.add("m3-field--choices");
      field.wrap.classList.add("wizard-option-group"); // TWEAK13: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The Choices field boxed as the questions.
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
        field.box.append(buildChoicesBar(), box);
        field.wrap.append(buildChoicesBar("choices-done-row")); // TWEAK41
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
          refreshSummaryLine("wizard-summary-choices");
        }
      });

      update();
      setError("");
      requestAnimationFrame(grow);   // scrollHeight is only known once it is in the page
      body.append(field.wrap);
      const addedBy = buildAddedByList();
      if (addedBy) body.appendChild(addedBy);
      body.append(buildEnteredOrderSwitch()); // TWEAK300: no paste button
      if (wizard.who !== "public") body.appendChild(buildAddChoicesSwitch());
      return body;
    }

    // TWEAK333: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. "Choices Display Order": Results order (the default, first) or Natural order.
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
      { examples: [ // TWEAK337: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Two lists as their votes might rank them.
        ["Netflix", "Amazon Prime Video", "Disney+", "Paramount+", "HBO Max",  "Apple TV+"],
        [ "U.S. Football", "Basketball", "Hockey", "Football/Soccer", "Rugby", "Golf", "Tennis"]
      
        ] 
      },
      // TWEAK30: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. "Natural order" renamed, here and on its radio.
      { heading: "Order entered in Choices", text: "The choices are displayed in the order you entered them." },
      { text: "This order makes sense when the Choices have a logical order, " +
        "such as consecutive dates, or a sequence of numbers." },
      { text: "The size of the bar and the percentage label indicates which choices have the most votes."  },
      { text: "Here are some examples of Order entered in Choices: " }, // TWEAK30
      { examples: [ // TWEAK337: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The mockup's examples.
        ["2020", "2021", "2022", "2023", "2024", "2025", "2026"],
        ["5 Stars", "4 Stars", "3 Stars", "2 Stars", "1 Star"],
        ["< $50,000", "$50,000-$100,000", "$100,000-$200,000", "$200,000-$500,000", "$500,000-$1,000,000", "> $1,000,000"]
        ] 
      }
    ];

    function buildEnteredOrderSwitch() {
      return yesNoGroup({ // TWEAK329: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
        key: "enteredOrder",
        label: ENTERED_ORDER_LABEL,
        // TWEAK339: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. "Results order" / "Natural order" without the colon, the rest under it as on Step 1.
        yes: ["Order entered above", "choices are displayed to the user in the order you entered them above"], // TWEAK333, TWEAK30
        no: ["Results order", "choices are displayed to the user with most votes at the top"],
        noFirst: true,
        checked: wizard.enteredOrder,
        rowInfo: (rowLabel) => infoButton(rowLabel, choicesTitle(), choicesHelp()), // TWEAK343: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
        groupClass: "m3-yesno--entered-order",
        boxed: true, // TWEAK12
        onPick: (yes) => { wizard.enteredOrder = yes; howChanged(); }
      });
    }

    const CHOICES_TITLE = "Choices";

    // TWEAK333: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. A public poll's dialog is only the display order, so it is titled
    // "Choices Display Order"; a private poll's also explains Voters may add choices, so it stays "Choices".
    function choicesTitle() {
      return wizard.who === "public" ? ENTERED_ORDER_LABEL : CHOICES_TITLE;
    }

    function choicesHelp() {
      const blocks = [...ENTERED_ORDER_HELP];
      if (wizard.who !== "public") {
        const [first, ...rest] = ADD_CHOICES_HELP;
        blocks.push({ heading: ADD_CHOICES_LABEL, text: first }, ...rest.map((text) => ({ text }))); // TWEAK337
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

    // ── Step 4: Colors ──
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

    const LINE_GRAPH_SWITCH_LABEL = "Show the line graph";

    function buildLineGraphSwitch() {
      return yesNoGroup({ // TWEAK329: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
        key: "lineGraph",
        label: LINE_GRAPH_SWITCH_LABEL,
        yes: "Yes: the line graph is shown on the Poll Details view.", // TWEAK08: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
        no: "No: no line graph.",
        checked: wizard.lineGraph,
        groupClass: "m3-yesno--line-graph",
        boxed: true, // TWEAK13
        onPick: (yes) => { wizard.lineGraph = yes; howChanged(); }
      });
    }

    const COLORS_SWITCH_LABEL = "Select colors for the poll choices";

    function buildColorsSwitch() {
      return yesNoGroup({ // TWEAK329: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
        key: "colors",
        label: COLORS_SWITCH_LABEL,
        yes: "Yes: manually select colors for one or more choices below.",
        no: "No: colors are automatically assigned.",
        checked: wizard.manualColors,
        groupClass: "m3-yesno--colors",
        boxed: true, // TWEAK13
        onPick: (yes) => { wizard.manualColors = yes; howChanged(); }
      });
    }

    function buildColorsStep() {
      pruneColors();
      const body = el("div", "wizard-step-body wizard-colors");
      if (viewerIsAdmin === null) {
        lookupViewer().then(() => {
          if (viewerIsAdmin && wizard && wizard.step === 4) renderWizard();
        });
      }
      if (viewerIsAdmin) body.appendChild(buildLineGraphSwitch());
      body.appendChild(buildColorsSwitch());
      if (!wizard.manualColors) return body;
      const labels = choiceLines().map((line) => line.trim());
      if (!labels.length) {
        body.appendChild(el("p", "wizard-colors-empty",
          "Add your choices first, then come back to choose their colors."));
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

    // ── Step 5: How to vote ──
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
      } else {
        text.appendChild(labelEl);
      }
      if (supportEl) text.appendChild(supportEl);
      row.append(input, text);
      return row;
    }

    // Redraw Step 5 and keep focus on the control that changed.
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

    function buildStep5() {
      const body = el("div", "wizard-step-body wizard-how");
      const plan = howPlan();
      const n = plan.n;

      // How many choices can each voter select? // TWEAK348: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. "select", as voters read it.
      const manyQuestion = el("p", "wizard-question", "How many choices can each voter select?");
      const many = el("div", "m3-radio-list");
      many.setAttribute("role", "radiogroup");
      many.setAttribute("aria-label", "How many choices can each voter select?");
      const canMulti = n >= 2;
      many.appendChild(m3RadioRow("howmany", "one", "One choice", "Voters select a single choice.",
        !plan.multi, () => { wizard.multi = false; howChanged(); }, false, howInfo("One choice")));
      many.appendChild(m3RadioRow("howmany", "multi", "One or more choices",
        canMulti ? "Voters select several choices." : "Add at least 2 choices in Step 3 first.",
        plan.multi, () => { wizard.multi = true; howChanged(); }, !canMulti, howInfo("One or more choices")));
      body.appendChild(optionGroup(manyQuestion, many)); // TWEAK12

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
      body.appendChild(optionGroup(changeQuestion, change)); // TWEAK12
      return body;
    }

    const HOW_HELP = { // TWEAK347: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Each answer's help as lines.
      "How many choices may each voter select?" : [
        "One choice: each voter may select exactly one of the choices.", 
        "One or more choices: each voter may select one or more of the choices."
      ],
      "Can voters change their vote?" : 
      [
        "Yes: each voter may change their vote as often as they like until voting ends. Only their latest vote counts.",
        "No: a voter's first vote is final. A voter's first vote counts, and cannot be changed."
      ]
    };

    function howInfo(label) {
      return infoButton(label, "How to vote", Object.entries(HOW_HELP).flatMap(([heading, lines]) => helpLines(heading, lines)));
    }

    // ── "Voters may add choices" ──
    // Yes / No radios at the end of Step 3, below the display order (TWEAK329: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.), for
    // private polls only; it can change after votes.
    const ADD_CHOICES_LABEL = "Voters may add choices";
    // TWEAK337: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. One paragraph each for No, Yes and who may use it.
    const ADD_CHOICES_HELP = [
      "No: only you set the choices. (the default)",
      "Yes: anyone who may vote on your poll can add a choice until voting ends, up to the most choices a poll may have.",
      "This is only available for Private polls."
    ];

    function buildAddChoicesSwitch() {
      return yesNoGroup({ // TWEAK329: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
        key: "addChoices",
        label: ADD_CHOICES_LABEL,
        // TWEAK343: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. "Yes" / "No" with the rest under it, a help icon after each.
        yes: ["Yes", "voters can add a choice until voting ends."],
        no: ["No", "only you set the choices."],
        checked: wizard.addChoices,
        rowInfo: (rowLabel) => infoButton(ADD_CHOICES_LABEL + ": " + rowLabel, choicesTitle(), choicesHelp()),
        groupClass: "m3-yesno--add-choices",
        boxed: true, // TWEAK12
        onPick: (yes) => { wizard.addChoices = yes; howChanged(); }
      });
    }

    // ── Step 6: When to vote ──
    // Two radio lists; "starts on" / "ends on" carry a datetime-local control
    // inline. Picking a date selects its option. Any change answers Step 6.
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
      wizard.answered.add(6);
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

    function buildStep6() {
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

      // When does voting start?
      const startGroup = optionGroup(whenQuestion("When does voting start?")); // TWEAK12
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
          wizard.startMode === "now", () => { wizard.startMode = "now"; whenChanged(); }),
        opensPicker(m3RadioRow("starts", "on", ["Poll starts on ", startInput], "Voting starts at the date and time you choose.",
          wizard.startMode === "on", pickStart), "Start date and time", pickStart)
      );
      startGroup.appendChild(starts);
      body.appendChild(startGroup);
      // TWEAK263: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
      const problem = scheduleProblem();
      if (problem === START_AFTER_END) startGroup.appendChild(scheduleError(problem, startInput));
      const start = startDate();
      if (start && start < new Date() && (!existing || canChange("startAt"))) {
        const note = el("p", "wizard-note", 'This is in the past: voting starts after "Go Live".');
        note.setAttribute("role", "status");
        startGroup.appendChild(note);
      }

      // When does voting end?
      const endGroup = optionGroup(whenQuestion("When does voting end?")); // TWEAK12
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
          wizard.endMode === "none", () => { wizard.endMode = "none"; whenChanged(); }),
        opensPicker(m3RadioRow("ends", "on", ["Poll ends on ", endInput], "Voting ends at the date and time you choose.",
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

    const WHEN_HELP = [ // TWEAK347: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Each heading's help as lines.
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

    function whenQuestion(text) {
      const question = el("p", "wizard-question", text);
      question.appendChild(infoButton(text, "When to vote", WHEN_HELP));
      return question;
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
            // TWEAK210: the Choices preview box is no form control.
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
      if (n === 1 && !canChange("pollVisibility")) lock('.m3-radio[value="public"], .m3-yesno--voters .m3-radio', LOCKED_BY_VOTES); // TWEAK329
      if (n === 1 && !canChange("pollSharingMode")) lock('.m3-radio[value="link"], .m3-radio[value="invite"]', LOCKED_BY_VOTES);
      if (n === 2 && !canChange("keywords")) lock(".m3-chip-input, .m3-chip-remove", LOCKED_BY_VOTES);
      if (n === 3 && !canChange("labels")) {
        lock(".m3-field-input, .wizard-choices-preview", LOCKED_BY_VOTES);
      }
      // Step 5 locks per control. Choice mode widens one way after votes, so only
      // the single-choice option locks on a voted Multiple-Choice poll.
      if (n === 5 && !canChange("choiceMode")) lock('.m3-radio[value="one"]', LOCKED_BY_VOTES);
      if (n === 5 && !canChange("voteMutability")) lock('.m3-radio[value="change"], .m3-radio[value="final"]', LOCKED_BY_VOTES);
      if (n === 6) {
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

    function buildStepPanel() {
      const st = WIZARD_STEPS[wizard.step - 1];
      const panel = el("section", "wizard-panel");
      const heading = el("h3", "wizard-panel-heading", "Step " + st.n + " · " + st.name);
      const hasNext = st.n < WIZARD_STEPS.length;
      // TWEAK287: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. On every device the heading sits centred between "<< Prev" and "Next >>";
      // an empty spacer holds the place of the button Step 1 and Step 6 do not have.
      const spacer = () => {
        const gap = el("span", "wizard-panel-spacer");
        gap.setAttribute("aria-hidden", "true");
        return gap;
      };
      const top = el("div", "wizard-panel-top");
      top.append(st.n > 1 ? prevButton() : spacer(), heading, hasNext ? nextButton() : spacer());
      panel.appendChild(top);
      const body = st.n === 1 ? buildStep1() : st.n === 2 ? buildStep2() : st.n === 3 ? buildStep3() :
        st.n === 4 ? buildColorsStep() : st.n === 5 ? buildStep5() : buildStep6();
      if (existing) lockStep(body, st.n);
      panel.appendChild(body); // TWEAK328: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. No second "Next >>" below the step: only the one beside the heading.
      return panel;
    }

    // ── Footer: [Cancel] on the left, [Save] [Publish] on the right ──
    function buildFooter() {
      if (existing) return buildChangesFooter();
      const footer = el("div", "wizard-footer");
      const cancel = el("button", "btn-header-ghost wizard-cancel", "Cancel");
      cancel.type = "button";
      cancel.setAttribute("aria-label", "Cancel setting up poll: " + current.title);
      // The wizard's Cancel awaits the page dialog too.
      cancel.addEventListener("click", () => { void requestCancel(); });
      const right = el("div", "wizard-footer-right");
      const save = el("button", "btn-header-ghost wizard-save", "Save");
      save.type = "button";
      save.title = "Save and finish later";
      save.setAttribute("aria-label", "Save poll and finish later: " + current.title);
      const duplicate = Boolean(duplicateMessage());
      // aria-disabled, not disabled, so the tooltip that names what is missing shows
      // on hover, focus and a long press. A disabled button gets no pointer or
      // focus events. The click does nothing while blocked. Save is treated the
      // same, since its tooltip has the same job.
      save.addEventListener("click", () => {
        if (save.getAttribute("aria-disabled") === "true") return;
        void saveWizard();
      });
      if (duplicate) {
        save.setAttribute("aria-disabled", "true");
        save.title = "Remove the duplicate choice first.";
      }
      const publish = el("button", "btn-header-primary", "Go Live");
      publish.type = "button";
      const choicesBlock = choicesProblem();
      const scheduleBlock = scheduleProblem();
      // TWEAK331: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Go Live no longer waits for every step to be visited; its title names what is missing.
      const blocked = duplicate || !titleIsSet() || Boolean(choicesBlock) ||
        Boolean(scheduleBlock);
      if (blocked) publish.setAttribute("aria-disabled", "true");
      publish.title = duplicate ? "Remove the duplicate choice first."
        : !titleIsSet() ? 'Give your poll a title to "Go Live".'
        : choicesBlock ? choicesBlock.replace(/\.$/, ' to "Go Live".')
        : scheduleBlock ? scheduleBlock.replace(/\.$/, ' to "Go Live".') : "";
      publish.setAttribute("aria-label", "Go Live: " + current.title);
      publish.addEventListener("click", () => {
        if (publish.getAttribute("aria-disabled") === "true") return;
        void publishWizard();
      });
      right.append(save, publish);
      footer.append(cancel, right);
      return footer;
    }

    // An existing poll's footer is Cancel and one filled Save changes. It is
    // aria-disabled until something has changed, or while a setting is invalid,
    // with a tooltip saying why, as Publish.
    function buildChangesFooter() {
      const footer = el("div", "wizard-footer");
      const cancel = el("button", "btn-header-ghost wizard-cancel", "Cancel");
      cancel.type = "button";
      cancel.setAttribute("aria-label", "Cancel editing poll: " + current.title);
      cancel.addEventListener("click", () => { void requestCancel(); });
      const right = el("div", "wizard-footer-right");
      const save = el("button", "btn-header-primary wizard-save", "Save changes");
      save.type = "button";
      save.setAttribute("aria-label", "Save changes to poll: " + current.title);
      const choicesBlock = canChange("labels") ? choicesProblem() : "";
      const scheduleBlock = scheduleProblem();
      const why = !dirty ? "Change something to save."
        : duplicateMessage() ? "Remove the duplicate choice first."
        : !titleIsSet() ? "Give your poll a title to save."
        : choicesBlock ? choicesBlock.replace(/\.$/, " to save.")
        : scheduleBlock ? scheduleBlock.replace(/\.$/, " to save.") : "";
      if (why) save.setAttribute("aria-disabled", "true");
      save.title = why || "Save your changes";
      save.addEventListener("click", () => {
        if (save.getAttribute("aria-disabled") === "true") return;
        void saveChanges();
      });
      right.appendChild(save);
      footer.append(cancel, right);
      return footer;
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
      card.classList.add("poll-admin-card--new");
      const focusedStep = document.activeElement && document.activeElement.closest &&
        document.activeElement.closest(".poll-admin-card") === card;
      const listed = !existing && showsInvitees();
      // Editing an existing poll shows no summary: the banner sits over the step circles, at every width.
      // One button row, last; in the phone dialog it stays pinned to the bottom edge (card-dialog-m3.css).
      card.replaceChildren(status, ...(existing ? [] : [buildSummary()]), buildCircles(), buildStepPanel(),
        ...(listed ? [inviteesPanel()] : []), ...(existing && reviewNeeded() ? [reviewNote()] : []), buildFooter());
      if (listed && invitees.data === null) loadInvitees();
      if (focusedStep) {
        const target = card.querySelector(".m3-radio:checked:not(:disabled)") ||
          card.querySelector(".wizard-fields .m3-field-input:not(:disabled)") ||
          card.querySelector(".wizard-panel-top .wizard-next") || card.querySelector(".wizard-panel-heading"); // TWEAK328
        if (target && target.focus) target.focus();
        // The default title opens selected, so typing replaces it.
        if (wizard.step === 2 && target && target.select && !titleIsSet()) target.select();
      }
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
      fields.choiceMode = plan.multi ? "Multiple-Choice Poll" : "Single-Choice Poll";
      fields.voteMutability = s.mutable ? "Dynamic-Vote Poll" : "Final-Vote Poll";
      const start = startDate(s);
      const end = endDate(s);
      fields.startAt = start ? start.toISOString() : null;
      fields.endAt = end ? end.toISOString() : null;
      // "No" (not anonymous) only on a private poll with the switch on.
      fields.voteAnonymity = s.who !== "public" && s.showVoters ? "No" : "Yes";
      // Only an Administrator may change the line graph; the server refuses the field from anyone else.
      if (viewerIsAdmin) fields.lineGraphEnabled = s.lineGraph === true;
      // Only a private poll takes added choices; a switch to public turns it off.
      fields.votersAddChoices = s.who !== "public" && s.addChoices === true;
      fields.choicesInEnteredOrder = s.enteredOrder === true;
      return fields;
    }

    function keepWizardProgress() {
      const colors = colorsOfLines();
      wizardSaved = {
        who: wizard.who,
        step: wizard.step,
        visited: [...wizard.visited],
        answered: [...wizard.answered],
        title: wizard.title.trim(),
        subtitle: wizard.subtitle.trim(),
        notes: wizard.notes,
        notesHtml: wizard.notesHtml,
        invitationMessage: wizard.invitationMessage,
        invitationMessageHtml: wizard.invitationMessageHtml,
        linkPreviewMessage: wizard.linkPreviewMessage,
        linkPreviewMessageHtml: wizard.linkPreviewMessageHtml,
        keywords: [...wizard.keywords],
        choicesText: choiceLines().join("\n"),
        colors: Object.fromEntries(choiceLines().flatMap((line, i) => (colors[i] ? [[line.trim(), colors[i]]] : []))),
        // On with no color picked is saved as off.
        manualColors: colors.some(Boolean),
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
      wizard = null;
      for (const editor of Object.values(richEditors)) editor.close();
      existing = false;
      card.classList.remove("poll-admin-card--new");
      showStatus("");
      resetEditState();
      deps.onEditEnd(current.pid);
    }

    // The choices this card started from: a save keeps any a voter added since.
    function baseChoiceIds() {
      return ((session && session.poll.choices) || []).map((c) => c.id);
    }

    async function postWizard(suffix) {
      try {
        const res = await fetch(pollUrl(suffix), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...wizardFields(), baseChoiceIds: baseChoiceIds(), clientGuid: session.clientGuid,
            timeZone: timeZone() })
        });
        const body = await res.json().catch(() => ({}));
        return res.ok ? { ok: true, body } : { ok: false, body };
      } catch {
        return { ok: false, body: {} };
      }
    }

    // Save keeps the answers and the progress; the poll stays INITIALIZED.
    async function saveWizard() {
      if (!commitNotes() || !commitChoices()) return;
      const result = await postWizard("/save");
      if (!result.ok) {
        showStatus(result.body.error || "Could not save.");
        return;
      }
      keepWizardProgress();
      await releaseSession();
      leaveWizard();
      await deps.refresh({ focusPid: current.pid, message: result.body.message || "Saved: you can finish later." });
    }

    // Publish sends the poll on as the server would (screening: AWAITING APPROVAL).
    async function publishWizard() {
      if (!commitNotes() || !commitChoices()) return;
      if (wizard) wizard.answered.add(6);
      const result = await postWizard("/publish");
      if (!result.ok) {
        showStatus(result.body.error || 'Could not "Go Live".');
        return;
      }
      wizardSaved = null;
      sessionLost = true; // publishing ends the session on the server
      leaveWizard();
      await deps.refresh({ focusPid: current.pid, message: result.body.message || "" });
    }

    // A colors save, or a line graph change alone, goes to /colors: it never sends the poll to review.
    function savesColorsOnly(body) {
      return editMode() === "UPDATE" && (body.colors !== undefined || body.lineGraphEnabled !== undefined) &&
        Object.keys(body).every((name) => name === "clientGuid" || name === "colors" || name === "lineGraphEnabled");
    }

    // Save changes sends only the fields that changed and may change, to /publish.
    async function saveChanges() {
      if (!commitNotes() || !commitChoices()) return;
      if (!(await confirmChoiceDeletions())) return;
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
        showStatus("Could not save.");
        return;
      }
      if (!res.ok) {
        showStatus(answer.error || "Could not save.");
        return;
      }
      sessionLost = true; // saving ends the session on the server
      leaveWizard();
      await deps.refresh({ focusPid: current.pid, message: answer.message || "" });
    }

    async function requestCancel() {
      if (dirty && !(await confirmDiscard())) return false;
      await cancelWizard();
      return true;
    }

    // Cancel discards the answers since the last Save; the poll is unchanged.
    async function cancelWizard() {
      await releaseSession();
      leaveWizard();
      await deps.refresh({ focusPid: current.pid });
    }

    // ── read-only face ────────────────────────────────────────────────────────

    function buildActionsMenu() {
      const menu = el("div", "actions-menu");
      menu.setAttribute("role", "menu");
      menu.hidden = true;
      // TWEAK203: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
      menu.append(menuItem("Duplicate This Poll", "Duplicate This Poll: " + current.title, () => deps.onDuplicate(current), "copy"));
      if (current.canCopyLink) {
        menu.append(menuItem("Copy Poll Link", "Copy Link To This Poll: " + current.title, () => { copyPollLink(); deps.onCopyLink(current); }, "link"));
      }
      if (current.canRescreen) {
        menu.append(menuItem("Re-attempt Screening", "Re-attempt screening for poll: " + current.title,
                             () => deps.onRescreen(current), "retry"));
      }
      if (current.canArchive) {
        menu.append(menuItem("Hide Poll", "Hide Poll: " + current.title, () => deps.onArchive(current), "hide")); // TWEAK05: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
      }
      // TWEAK332: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Always offered; a poll that cannot be deleted says why.
      menu.append(menuItem("Delete This Poll", "Delete This Poll: " + current.title, () => deps.onDelete(current), "trash"));
      return menu;
    }

    function stateButton(target, label, enabled, enabledTitle) {
      const btn = el("button", "admin-state-btn", label);
      btn.type = "button";
      btn.disabled = !enabled;
      // TWEAK274: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
      const titles = { "OPEN": "Start voting on your poll", "CLOSED": "End voting on your poll", "ARCHIVED": "Hide your poll" }; // TWEAK302: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
      btn.title = enabled ? enabledTitle || titles[target]
                          : label + " is not available while " +
                            (STATE_WORDS[current.pollState] ? STATE_WORDS[current.pollState][1] : current.pollState) + ".";
      btn.setAttribute("aria-label", label + ": " + current.title);
      if (enabled) btn.addEventListener("click", () => deps.onState(current, target, btn));
      return btn;
    }

    // TWEAK203: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. What an unpublished poll still needs before it
    // can be published: the first missing or invalid value, in step order ({ step, text }), or null when only Publish
    // is left. The wizard's "visit all six steps" does not count here: a saved draft forgets its visits.
    function nextPublishStep() {
      const s = wizardBase();
      if (s.title.trim() === "" || DEFAULT_TITLE.test(s.title)) return { step: 2, text: "give your poll a title." };
      if (choiceLines(s).length < runtime.minChoices) return { step: 3, text: `add at least ${runtime.minChoices} choices.` };
      if (firstDuplicateChoice(s.choicesText)) return { step: 3, text: "remove the repeated choice." };
      const start = startDate(s);
      const end = endDate(s);
      if (start && end && start >= end) return { step: 6, text: "set a Start before the End." };
      if (end && end <= new Date()) return { step: 6, text: "set an End in the future." };
      return null;
    }

    // TWEAK203: the line under Poll State Is on an INITIALIZED poll: the next step, its name opening editing at that
    // step, or the last one, Publish, with the wizard's own Publish button, which publishes the saved answers at once.
    function buildPublishStep() {
      const line = el("div", "card-publish-step");
      const next = nextPublishStep();
      if (next) {
        const step = WIZARD_STEPS[next.step - 1];
        line.appendChild(el("span", "card-publish-step-lead", 'Next step to "Go Live":'));
        // TWEAK288: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. "Step N, " is plain text; only the step's name is the link.
        const open = el("button", "card-publish-step-link", step.name);
        open.type = "button";
        open.setAttribute("aria-label", "Edit Step " + step.n + ", " + step.name + ", of poll: " + current.title);
        open.addEventListener("click", () => { void requestEdit(step.n); });
        const what = el("span", "card-publish-step-text");
        what.append(document.createTextNode("Step " + step.n + ", "), open, document.createTextNode(": " + next.text));
        line.appendChild(what);
        return line;
      }
      line.appendChild(el("span", "card-publish-step-lead", 'Last step: Click "Go Live":'));
      // TWEAK17: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. Drawn as the Summary's Copy poll link, beside the words.
      const publish = el("button", "m3-tonal-btn card-publish-btn", "Go Live");
      publish.type = "button";
      publish.setAttribute("aria-label", "Go Live: " + current.title);
      publish.addEventListener("click", async () => {
        if (publish.getAttribute("aria-disabled") === "true") return;
        publish.setAttribute("aria-disabled", "true");
        await requestEdit(6);
        if (mode === "WIZARD" && session && wizard) await publishWizard();
        publish.removeAttribute("aria-disabled");
      });
      line.appendChild(publish);
      return line;
    }

    // No pen: the Summary Text's parts open the editor instead.
    function buildReadOnlyHeader(now) {
      const header = el("div", "card-header card-readonly-header");

      const stateWrap = el("div", "card-state");
      // TWEAK270: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The state shows without a label.
      stateWrap.appendChild(el("span", "card-state-value", stateWords(current.pollState)));
      const detail = stateDetailText(current, now);
      const detailNode = el("span", "card-state-detail", detail);
      if (!detail) detailNode.hidden = true;
      stateWrap.appendChild(detailNode);
      if (current.canRescreen) {
        const retry = el("button", "admin-rescreen-btn", "Re-attempt screening"); // TWEAK296: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
        retry.type = "button";
        retry.setAttribute("aria-label", "Re-attempt screening for poll: " + current.title);
        retry.addEventListener("click", () => deps.onRescreen(current));
        stateWrap.appendChild(retry);
      }
      header.appendChild(stateWrap);
      if (isWizardPoll()) header.appendChild(buildPublishStep());

      const icons = el("div", "card-actions");
      icons.append(iconButton("icon-copy", "Duplicate This Poll: " + current.title, true, () => deps.onDuplicate(current)));
      if (current.canCopyLink) {
        icons.append(iconButton("icon-link", "Copy Link To This Poll: " + current.title, true, () => { copyPollLink(); deps.onCopyLink(current); }));
      }
      icons.append(iconButton("icon-trash", "Delete This Poll: " + current.title, true, () => deps.onDelete(current))); // TWEAK332: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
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

    // TWEAK01: See specs/20261207-140613-POLL-CARD-MODAL for details.
    function closeX() {
      const btn = el("button", "card-close");
      btn.type = "button";
      btn.title = "Close";
      btn.setAttribute("aria-label", "Close poll: " + current.title);
      btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      btn.addEventListener("click", () => deps.onClose(current));
      return btn;
    }

    function closeFooter() {
      const footer = el("div", "card-readonly-footer");
      const btn = el("button", "btn-header-ghost card-close-btn", "Close");
      btn.type = "button";
      btn.setAttribute("aria-label", "Close poll: " + current.title);
      btn.addEventListener("click", () => deps.onClose(current));
      footer.appendChild(btn);
      return footer;
    }

    // The editor opens from the Summary Text while the poll can be edited or
    // updated and no other card is being edited (one at a time). Otherwise every
    // part is plain text.
    function canOpenEditor() {
      return (current.canEdit || current.canUpdate) && !deps.isLatched();
    }

    // The read-only face's answers, in the wizard's shape. A poll still in its wizard
    // reads as the wizard would reopen (its default "Choice 1 / Choice 2" are no
    // choices, and only the answered steps have lines); any other poll has every step
    // answered.
    function readOnlyAnswers() {
      const base = isWizardPoll() ? wizardBase() : pollAnswers();
      return { ...base, answered: new Set(base.answered), state: isWizardPoll() ? "INITIALIZED" : wordedState(),
        notesHtml: current.notesPreviewHtml || "", hasInvitationMessage: current.hasInvitationMessage === true,
        hasLinkPreviewMessage: current.hasLinkPreviewMessage === true };
    }

    // The state the when-line is worded for. A poll being edited is worded as the
    // state it came from; without that field, as OPEN once launched, else unpublished.
    function wordedState() {
      if (current.pollState !== "EDITING") return current.pollState;
      return current.pollStateBeforeEditUpdate || (current.launchedAt ? "OPEN" : "INITIALIZED");
    }

    // A tap opens the wizard at the part's step. A part is a link only when its
    // field can change in the poll's state.
    function readOnlyPart(text, step, field, label = text) {
      if (!canOpenEditor() || (field && !canChange(field))) return plainPart(text);
      return tappablePart(text, label + ": change in Step " + step, () => requestEdit(step));
    }

    function readOnlyPanel(className, children) {
      const panel = el("div", "card-panel " + className);
      panel.append(...children);
      return panel;
    }

    function renderReadOnly() {
      wizard = null;
      card.classList.remove("poll-admin-card--new");
      const now = deps.now ? deps.now() : Date.now();

      const states = el("div", "card-state-buttons");
      states.append(
        // TWEAK274: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
        stateButton("OPEN", "Start voting", current.canOpen),
        stateButton("CLOSED", "End voting", current.canClose),
        // TWEAK19: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. On a hidden poll the third button shows it again.
        current.canUnhide // TWEAK88: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. From the server's boolean, not the state.
          ? stateButton("CLOSED", "Un-hide/Show poll", current.canUnhide, "Show your poll again; voting stays ended") // TWEAK31: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
          : stateButton("ARCHIVED", "Hide poll", current.canArchive) // TWEAK302: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
      );
      const creator = createdByText(current);
      const createdBy = creator ? readOnlyField("Created By", creator) : null;
      const launched = readOnlyField("Go Live date", formatLaunched(current.launchedAt)); // TWEAK302: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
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
        counts.push(countField("Invitation Count", "invitations", current.invitationCount),
                    countField("Accepted Count", "accepted", current.acceptedCount));
      }
      counts.push(readOnlyField("Banned Voter Count", String(current.bannedVoterCount ?? 0), "card-banned-count"));

      const focused = invitees && invitees.panel.contains(document.activeElement) ? document.activeElement : null;
      const selection = focused && typeof focused.selectionStart === "number" ? [focused.selectionStart, focused.selectionEnd] : null;
      const body = el("div", "card-readonly");
      body.append(buildSummary(readOnlyAnswers(), readOnlyPart),
                  dates,
                  ...(phone && !showsInvitees() ? [] : [readOnlyPanel("card-counts-panel", counts)]),
                  ...(showsInvitees() ? [inviteesPanel()] : []));
      card.replaceChildren(status, buildReadOnlyHeader(now), body, closeFooter());
      if (focused && focused.isConnected) {
        focused.focus({ preventScroll: true });
        if (selection) focused.setSelectionRange(selection[0], selection[1]);
      }
      if (showsInvitees()) loadInvitees();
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

    function showsInvitees() {
      return whoFromPoll(current) === "invite";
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
      panel.setAttribute("aria-labelledby", id + "-title");

      const heading = el("div", "invitees-heading");
      const title = el("h3", "invitees-title", "Invitees");
      title.id = id + "-title";
      const capacity = el("span", "invitees-capacity");
      capacity.dataset.count = "capacity";
      heading.append(title, capacity);

      const add = el("div", "invitees-add");
      const label = el("label", "invitees-field-label", "Invite by email");
      label.htmlFor = id + "-input";
      const input = el("textarea", "invitees-input");
      input.id = id + "-input";
      input.rows = 3;
      input.placeholder = "Paste or type addresses, separated by commas, spaces or new lines";
      input.setAttribute("aria-describedby", id + "-results");
      const actions = el("div", "invitees-add-actions");
      const invite = el("button", "invitees-invite-btn", "Invite");
      invite.type = "button";
      actions.append(el("span", "invitees-hint", "Ctrl+Enter"), invite);
      const results = el("div", "invitees-results");
      results.id = id + "-results";
      results.hidden = true;
      const summary = el("p", "invitees-summary");
      summary.setAttribute("role", "status");
      results.append(summary, el("ul", "invitees-refusals"));
      add.append(label, input, actions, results);

      const list = el("ul", "invitee-list");
      list.setAttribute("aria-label", "Invitees");
      const pager = el("div", "invitees-pager");
      const range = el("span", "invitees-pager-range");
      range.setAttribute("aria-live", "polite");
      pager.append(range, pagerButton(-1, "Previous invitees", "M15 6l-6 6 6 6"),
                   pagerButton(1, "Next invitees", "M9 6l6 6-6 6"));

      panel.append(heading, add, list, pager);
      invite.addEventListener("click", addInvitees);
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
          event.preventDefault();
          addInvitees();
        }
      });
      invitees = { panel, input, invite, results, list, pager, range, add, capacity, data: null, page: 0, loaded: false, addSummary: null };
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
      invitees.data = { ...(invitees.data || {}), ...data };
      if (rowsBusy()) return;
      renderInvitees();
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
      // The server's editable decides; until its answer arrives, nothing can be changed.
      const readOnly = !data || data.editable === false;
      if (readOnly) invitees.panel.dataset.readonly = "";
      else delete invitees.panel.dataset.readonly;
      invitees.add.hidden = readOnly;

      const rows = data ? data.invitees : [];
      const limit = data && data.voterLimit != null ? data.voterLimit : current.voterCountLimit ?? runtime.privateVoterLimit;
      invitees.capacity.textContent = (data ? data.invitationCount : current.invitationCount ?? 0) + " of " + limit;
      if (data) {
        for (const node of card.querySelectorAll('[data-count="invitations"]')) node.textContent = String(data.invitationCount);
        for (const node of card.querySelectorAll('[data-count="accepted"]')) node.textContent = String(data.acceptedCount);
      }

      const size = runtime.participantsViewportSize;
      const pending = invitees.addSummary;
      if (pending && pending.waiting.size) {
        const notSent = new Set(rows.filter((r) => r.status === "Not sent yet").map((r) => r.email));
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
    }

    function inviteeRow(invitee, readOnly) {
      const row = el("li", "invitee-row");
      const who = el("div", "invitee-who");
      who.appendChild(el("span", "invitee-email", invitee.email));
      if (invitee.userName) who.appendChild(el("span", "invitee-name", invitee.userName));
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
      return ["Invited Emails: " + invited + ".",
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
      const answer = await postInvitees({ add: text });
      invitees.input.disabled = false;
      invitees.invite.disabled = false;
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
    }

    async function resendInvitee(invitee) {
      const answer = await postInvitees({ resend: invitee.email });
      if (answer.status === 429 && answer.body.code === "daily-limit") {
        showInviteesSummary(dailyLimitText(answer.body.retryAt), []);
        return;
      }
      if (!answer.ok) {
        showInviteesSummary(answer.body.error || "Could not resend.", []);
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

    // TWEAK11: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. A reload started from the keyboard (F5, Ctrl+R,
    // Ctrl+Shift+R, Cmd+R) asks with the app's own discard dialog; the toolbar's reload, closing the tab and a
    // typed address can only get the browser's box (onBeforeUnload).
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
      window.addEventListener("keydown", onReloadKey); // TWEAK11
    }

    function disarmExitGuards() {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("keydown", onReloadKey); // TWEAK11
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
        if (e.key !== "Enter" || e.isComposing) return;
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
      window.removeEventListener("pagehide", onPageHide); // TWEAK335
      if (heartbeatTimer !== null) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
    }

    // TWEAK335: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. A refresh, a closed tab, Back or a typed
    // address ends the page without Cancel or Save: release the edit session as the page goes, with keepalive so the
    // browser still sends it, or the poll stays locked until the stale-session sweep. A failure leaves it to the sweep.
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
        const body = await res.json().catch(() => ({}));
        alive = res.ok && body.alive === true;
      } catch {
        return;
      }
      if (!alive) loseSession();
    }

    function startHeartbeat() {
      stopHeartbeat();
      window.addEventListener("pagehide", onPageHide); // TWEAK335: held from the session's start to its end
      heartbeatTimer = setInterval(sendHeartbeat, HEARTBEAT_INTERVAL_MS);
    }

    async function releaseSession() {
      disarmExitGuards(); // leaving editing: no second, browser-drawn prompt (025 FIX10)
      stopHeartbeat();
      if (!session || sessionLost) return;
      try {
        await fetch(pollUrl("/edit-session"), {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clientGuid: session.clientGuid })
        });
      } catch {
        // The stale-session sweep releases it within a bounded time.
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

    // After Save, Cancel or a lost session: the first part that opens the editor.
    function focusSummary() {
      const part = card.querySelector(".card-readonly .wizard-summary-link");
      if (part) part.focus();
    }

    // `step` is the Summary Text part's step: the wizard opens there.
    // While the request is out, the summary is busy and ignores further taps.
    async function requestEdit(step) {
      const summary = card.querySelector(".card-readonly .wizard-summary");
      if (summary) {
        if (summary.getAttribute("aria-busy") === "true") return;
        summary.setAttribute("aria-busy", "true");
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
        if (summary) summary.removeAttribute("aria-busy");
        showStatus(body.message || "Your poll cannot be edited right now.");
        deps.onEditEnd(current.pid);
        return;
      }
      session = { clientGuid, poll: body.poll, mode: body.mode, choiceCounts: body.choiceCounts || {} };
      // Every poll opens the wizard; one that is not in its new-poll wizard starts
      // from its stored answers, with every step visited and answered.
      mode = "WIZARD";
      existing = !isWizardPoll();
      openWizardState();
      if (step) {
        wizard.step = step;
        wizard.visited.add(step);
      }
      dirty = false;
      deps.onEditStart(current.pid);
      renderWizard();
      // The wizard face has no state header, so the status line carries the
      // EDITING state the session put the poll in, until the session ends.
      if (existing) showStatus("Your poll is being edited in this tab. Poll state: Setting up.");
      startHeartbeat();
    }

    function loseSession() {
      stopHeartbeat();
      sessionLost = true;
      resetEditState();
      deps.onEditEnd(current.pid);
      renderReadOnly();
      showStatus("Your poll is no longer being edited in this tab.");
      focusSummary();
    }

    function update(nextPoll) {
      current = nextPoll;
      if (mode === "READ_ONLY") renderIdle();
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
      openWizard: () => requestEdit(1),
      requestCancel,
      hasSavedProgress: () => wizardSaved !== null,
      releaseSession
    };
  }

  window.AdminCard = { create, setRuntimeConfig, sanitizeChoicesText, runtime, showInfo, stateWords, rowStateWords, snackbar };
})();
