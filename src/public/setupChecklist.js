(function () {
  "use strict";

  var STEP_COUNT = 5;

  var STATUS_WORDS = {
    "needs-input": "Needs input",
    "default": "Default",
    "problem": "Fix"
  };

  /**
   * A step's status. A step is seen once its creator has left it with the wizard's forward button;
   * usable means its values could go live as they are; valid means they pass the step's checks.
   */
  function statusOf(step) {
    if (step.seen) return step.valid ? "done" : "problem";
    return step.usable ? "default" : "needs-input";
  }

  /** Whether a step may be opened: always. The rows' statuses say which are left, so they are done in any order. */
  function reachable() {
    return true;
  }

  /** The number of the first step whose status is not "done", or 0 when all are. */
  function firstNotDone(statuses) {
    for (var index = 0; index < statuses.length; index++) {
      if (statuses[index] !== "done") return index + 1;
    }
    return 0;
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  var SVG_NS = "http://www.w3.org/2000/svg";
  var BOX = { tag: "rect", x: "3.2", y: "5.2", width: "16", height: "16", fill: "none", stroke: "currentColor", "stroke-width": "2.4" };

  /**
   * The shapes of each status's icon, on a 24 by 24 grid: a ringed tick for Done, a box for a step still to do,
   * crossed for a Problem. A pen stroke starts round and ends in a point, and is edged where it crosses its ring or box.
   */
  var STATUS_ICONS = {
    "done": [
      { tag: "circle", cx: "10.4", cy: "12.6", r: "9.2", fill: "none", stroke: "currentColor", "stroke-width": "2.2" },
      { tag: "path", "class": "setup-row-icon-stroke", fill: "currentColor", d: "M5.5 9.7C6.3 8 8.3 8.3 10.8 11.8 14 7.3 18.5 3.8 23.7 2.8 18.2 5.6 13.7 11 11 17.3c-.2.5-.7.4-.8 0C9.4 14.7 8 12.5 6 11.1c-.5-.4-.8-.9-.5-1.4Z" }
    ],
    "problem": [
      BOX,
      { tag: "path", "class": "setup-row-icon-stroke", fill: "currentColor", d: "M3.2 2.5C6.5 9.1 12.8 13.9 21.4 15.8A1.5 1.5 0 0 1 20.8 18.7C12.5 16.9 5.5 11.1 3.2 2.5Z" },
      { tag: "path", "class": "setup-row-icon-stroke", fill: "currentColor", d: "M21.5 5.1C13 6.3 6.2 11.3 3.6 18.1A1.5 1.5 0 0 0 6.4 19.3C8.4 13.5 13.5 8.1 21.5 5.1Z" }
    ],
    "needs-input": [BOX],
    "default": [BOX],
    "ready": [{ tag: "circle", cx: "10.4", cy: "12.6", r: "9.2", fill: "none", stroke: "currentColor", "stroke-width": "2.2" }]
  };

  /** A status's icon. It is decoration: the row's tag says the status in words. */
  function statusIcon(status) {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "setup-row-icon");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.dataset.status = status;
    STATUS_ICONS[status].forEach(function (shape) {
      var node = document.createElementNS(SVG_NS, shape.tag);
      Object.keys(shape).forEach(function (name) {
        if (name !== "tag") node.setAttribute(name, shape[name]);
      });
      svg.appendChild(node);
    });
    return svg;
  }

  /** The down chevron of the poll list's rows (resultChevron in manageList.js and adminList.js) and of the Tab Bar's dropdowns: the same drawing. */
  var CHEVRON = "M2.1 6.9C6.6 7.6 10.2 10 12.1 13.3C14 10 17.5 7.6 21.9 6.9A0.45 0.45 0 0 1 22.1 7.7C17 11 13.9 13.8 12 17.8C10.1 13.8 7 11 1.9 7.7A0.45 0.45 0 0 1 2.1 6.9Z";

  function chevron(className) {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", className);
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", CHEVRON);
    svg.appendChild(path);
    return svg;
  }

  /** The Go Live mark (devScripts/CROWDPOLL-BRANDMARKS-INSTRUCTIONS.md, section 4), as decoration beside words that say the same. */
  var GO_LIVE_MARK = {
    viewBox: "0 0 1518.7 500",
    width: "1518.7",
    height: "500",
    letters: "M430.2 378.7Q404.3 378.7 391.4 367.9Q378.5 357.1 375.9 337.5Q373.3 317.9 378.2 292.3L394.1 208.4Q399.2 181.9 409.6 162.4Q420.1 143 438.6 132.4Q457.2 121.7 485.5 121.7Q513.3 121.7 527.4 131Q541.6 140.2 545.3 156.6Q548.9 172.9 544.8 194.8L541.7 210.9H487.7L491.6 190.5Q493.1 182.5 493.3 175.7Q493.5 168.9 490.5 164.8Q487.4 160.6 478.8 160.6Q469.8 160.6 464.9 165.4Q460 170.2 457.6 177.3Q455.1 184.3 453.7 192.1L431.7 307.7Q430.1 316.1 430.4 323.3Q430.8 330.6 434.4 335Q438 339.5 446.3 339.5Q455 339.5 460.5 334.9Q466 330.3 469.2 322.9Q472.5 315.5 474.1 307.1L479.6 277.8H457.1L463.3 245.4H535.5L510.8 375H474.4L475.3 354.3Q468.4 364.8 457.5 371.8Q446.6 378.7 430.2 378.7ZM576.7 378.1Q557.5 378.1 544.7 371.6Q531.9 365.1 526.8 352.2Q521.7 339.2 525.4 319.8L538.3 251.9Q542 232.5 552 219.5Q562 206.6 577.3 200.1Q592.6 193.6 611.7 193.6Q630.8 193.6 643.6 200.1Q656.4 206.6 661.7 219.5Q666.9 232.5 663.3 251.9L650.4 319.8Q646.7 339.2 636.5 352.2Q626.3 365.1 611 371.6Q595.8 378.1 576.7 378.1ZM583.3 344.8Q588.2 344.8 591.5 342.1Q594.8 339.5 596.8 334.7Q598.8 330 600 323.2L614.2 248.5Q615.5 241.7 615.3 236.9Q615.2 232.2 612.9 229.5Q610.6 226.9 605.7 226.9Q600.7 226.9 597.5 229.5Q594.2 232.2 592.1 236.9Q589.9 241.7 588.6 248.5L574.4 323.2Q573.1 330 573.5 334.7Q573.8 339.5 576.1 342.1Q578.4 344.8 583.3 344.8ZM701.4 375 748.9 125.1H804.1L763.7 337.7H821.1L814 375ZM818.4 375 852.3 196.7H902.5L868.7 375ZM857.7 166.5 864.3 131.6H914.9L908.3 166.5ZM908.6 375 906.7 196.7H954.8L948 310.5L983.2 196.7H1031.3L960.7 375ZM1059 378.1Q1039.6 378.1 1027 371.1Q1014.5 364.2 1009.6 350.8Q1004.8 337.4 1008.3 318.5L1020.8 253.1Q1024.4 234 1034.3 220.8Q1044.2 207.5 1059.6 200.5Q1074.9 193.6 1094.1 193.6Q1113.8 193.6 1125.6 200.4Q1137.5 207.2 1141.6 220.4Q1145.7 233.7 1142 253.1L1135.2 288.9H1063.6L1057.1 323.2Q1055.8 330 1056.5 334.3Q1057.3 338.6 1059.7 340.4Q1062.1 342.3 1065.8 342.3Q1069.5 342.3 1072.8 340.6Q1076 338.9 1078.4 335.2Q1080.8 331.5 1082.1 325L1085.6 306.2H1131.9L1128.6 323.5Q1123.5 350.6 1105.1 364.4Q1086.8 378.1 1059 378.1ZM1068.1 265.5H1093.4L1096.8 247.6Q1098.1 240.5 1097.2 236.5Q1096.3 232.5 1093.6 230.9Q1091 229.4 1087 229.4Q1083.3 229.4 1080.3 231.2Q1077.3 233.1 1074.9 237.6Q1072.5 242 1070.9 250.4Z"
  };

  function goLiveMark() {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "go-live-mark");
    svg.setAttribute("viewBox", GO_LIVE_MARK.viewBox);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var button = document.createElementNS(SVG_NS, "rect");
    button.setAttribute("width", GO_LIVE_MARK.width);
    button.setAttribute("height", GO_LIVE_MARK.height);
    button.setAttribute("rx", String(Number(GO_LIVE_MARK.height) / 2));
    button.setAttribute("style", "fill:var(--crowdpoll-color-alternate-control,#FFCD50)");
    var letters = document.createElementNS(SVG_NS, "path");
    letters.setAttribute("style", "fill:var(--crowdpoll-color-on-alternate-control,#000000)");
    letters.setAttribute("d", GO_LIVE_MARK.letters);
    svg.append(button, letters);
    return svg;
  }

  var FINAL_ICONS = { blocked: "problem", ready: "ready", live: "done" };
  var FINAL_WORDS = {
    blocked: "Complete all the steps above",
    ready: 'Final step: Click "Go Live"',
    live: "Your poll is live."
  };

  /**
   * Fills the list's last row, Go Live, which is not a step and has no page of its own.
   *   state    "blocked" (a step is not Done), "ready" (every step is Done) or "live"
   *   onPress  called with the row's head when it is pressed; without it the row is plain text
   *   label    the head's accessible name, when its words alone do not say enough
   *   words    the row's words in place of the state's own, when the caller has more to say
   */
  function fillFinal(item, final) {
    item.dataset.state = final.state;
    item.dataset.words = final.words || "";
    var head = el(final.onPress ? "button" : "div", "setup-row-head setup-final-head" +
      (final.state === "blocked" && final.onPress ? " card-continue-setup" : "") +
      (final.state === "ready" ? " setup-go-live" : ""));
    var parts = [statusIcon(FINAL_ICONS[final.state]), el("span", "setup-row-name", "Go Live")];
    if (final.state === "blocked") {
      parts.push(el("span", "setup-row-problem", FINAL_WORDS.blocked));
      var waiting = goLiveMark();
      waiting.classList.add("is-waiting");
      parts.push(waiting);
    } else {
      var value = el("span", "setup-row-value");
      value.appendChild(el("span", "setup-row-line", final.words || FINAL_WORDS[final.state]));
      // TWEAK02: See specs\20261217-050210-CREATEPOLL-TWEAKS for details.
      if (final.state === "ready") value.appendChild(el("span", "setup-row-line", "You may come back later to do this."));
      parts.push(value);
      if (final.state === "ready") parts.push(goLiveMark());
    }
    head.append.apply(head, parts);
    // Plain text once the poll is live, but able to hold the focus that was on the button it replaces.
    if (final.state === "live") head.tabIndex = -1;
    if (final.onPress) {
      head.type = "button";
      if (final.label) head.setAttribute("aria-label", final.label);
      head.addEventListener("click", function () { final.onPress(head); });
    }
    item.replaceChildren(head);
  }

  /** Fills a row's head: its status icon, its name, one line per value, its status tag (none when Done, nor Default once visited) and, for a Problem, what to fix. */
  function fillHead(head, row, status, problem, visited) {
    var value = el("span", "setup-row-value");
    (row.valueLines || []).forEach(function (line) {
      var holder = el("span", "setup-row-line", typeof line === "string" ? line : undefined);
      if (typeof line !== "string") holder.appendChild(line);
      value.appendChild(holder);
    });
    var parts = [el("span", "setup-row-name", row.name), value];
    if (status) {
      parts.unshift(statusIcon(status));
      // A Done row has no tag: its tick says it. Default is for values nobody has looked at yet.
      if (STATUS_WORDS[status] && !(status === "default" && visited)) {
        var tag = el("strong", "setup-tag", STATUS_WORDS[status]);
        tag.dataset.status = status;
        parts.push(tag);
      }
    }
    if (status === "problem" && problem) parts.push(el("span", "setup-row-problem", problem));
    head.replaceChildren.apply(head, parts);
  }

  /**
   * Draws the settings as a list of rows, one per step.
   *   rows       [{ n, name, valueLines, action }]: a value line is a string or a node; action is a row's own control
   *   statuses   one status per row, or null for a list without tags
   *   problems   what to fix, per row ("" when nothing)
   *   visited    whether a row's step has been opened before, which takes its Default tag away (default: none)
   *   openStep   the number of the open row, or 0
   *   body       the open row's content
   *   foot       the open row's last line, under its content (its Cancel and OK)
   *   onOpen     called with a row's number when its head is pressed; without it every head is plain text
   *   onClose    called with the open row's number when its own head is pressed (default: the press does nothing)
   *   reachable  whether a row may be opened (default: all)
   *   plain      whether a row's head is plain text although the list has onOpen (default: none)
   *   final      the last row, Go Live (see fillFinal); without it the list ends with its last step
   *   after      a row after Go Live, { n, name, valueLines, status, onOpen, onClose }: it is not a step, so it has its
   *              own status and its own handlers, and is always reachable
   */
  function render(options) {
    var list = el("ol", "setup-list");
    list.setAttribute("aria-label", "Settings");
    options.rows.forEach(function (row, index) {
      var pressable = Boolean(options.onOpen) && !(options.plain && options.plain(row.n));
      list.appendChild(rowItem(options, row, options.statuses ? options.statuses[index] : null,
        options.problems ? options.problems[index] : "", pressable ? options : null,
        Boolean(options.reachable) && !options.reachable(row.n)));
    });
    if (options.final) {
      var last = el("li", "setup-final");
      fillFinal(last, options.final);
      list.appendChild(last);
    }
    if (options.after) {
      var after = rowItem(options, options.after, options.after.status, "", options.after.onOpen ? options.after : null, false);
      after.classList.add("setup-row--after");
      list.appendChild(after);
    }
    return list;
  }

  /**
   * One row: its head, pressable when `press` holds onOpen (and onClose), and its body when it is the open one.
   * A row's own `action` (a control) stands at the end of the head's line, beside the head, not inside it: the head
   * may be a button.
   */
  function rowItem(options, row, status, problem, press, unreachable) {
    var open = row.n === options.openStep;
    var item = el("li", "setup-row" + (open ? " is-open" : ""));
    item.dataset.step = String(row.n);
    if (status) item.dataset.status = status;
    var head = el(press ? "button" : "div", "setup-row-head");
    fillHead(head, row, status, problem, Boolean(options.visited) && options.visited(row.n));
    if (press) {
      head.type = "button";
      head.setAttribute("aria-expanded", open ? "true" : "false");
      if (unreachable) {
        head.setAttribute("aria-disabled", "true");
        head.title = "Finish the steps above first.";
      } else {
        head.addEventListener("click", function () {
          if (head.getAttribute("aria-expanded") !== "true") press.onOpen(row.n);
          else if (press.onClose) press.onClose(row.n);
        });
      }
    }
    item.appendChild(head);
    if (row.action) {
      var action = el("span", "setup-row-action");
      action.appendChild(row.action);
      item.appendChild(action);
    }
    if (open && options.body) {
      var body = el("div", "setup-row-body");
      body.appendChild(options.body);
      item.appendChild(body);
      if (options.foot) item.appendChild(options.foot);
    }
    return item;
  }

  /** Redraws the heads of a drawn list in place, leaving the open row's body, and the focus in it, alone. */
  function refresh(list, options) {
    options.rows.forEach(function (row, index) {
      var item = list.querySelector('.setup-row[data-step="' + row.n + '"]');
      if (!item) return;
      var status = options.statuses ? options.statuses[index] : null;
      if (status) item.dataset.status = status;
      else delete item.dataset.status;
      fillHead(item.querySelector(".setup-row-head"), row, status, options.problems ? options.problems[index] : "",
        Boolean(options.visited) && options.visited(row.n));
    });
    if (options.after) {
      var after = list.querySelector('.setup-row[data-step="' + options.after.n + '"]');
      if (after) {
        after.dataset.status = options.after.status;
        fillHead(after.querySelector(".setup-row-head"), options.after, options.after.status, "");
      }
    }
    var last = list.querySelector(":scope > .setup-final");
    if (last && options.final && (last.dataset.state !== options.final.state || last.dataset.words !== (options.final.words || ""))) fillFinal(last, options.final);
  }

  /** Brings the open row's head into view. */
  function reveal(list) {
    var head = list.querySelector(".setup-row.is-open > .setup-row-head");
    // In the phone's card dialog the open step's head goes to the top, under the card's sticky header.
    // TWEAK28: See specs\20261217-050210-CREATEPOLL-TWEAKS for details.
    var top = Boolean(list.closest(".card-dialog"));
    if (head && typeof head.scrollIntoView === "function") head.scrollIntoView({ block: top ? "start" : "nearest" });
  }

  /** Scrolls the phone's card dialog back to the card's top once no step is open. */
  // TWEAK29: See specs\20261217-050210-CREATEPOLL-TWEAKS for details.
  function toCardTop(card) {
    var box = card.closest(".card-dialog");
    if (box && !card.querySelector(".setup-row.is-open")) box.scrollTop = 0;
  }

  /** How long a status that only confirms a save stays on the card. */
  var STATUS_PASSING_MS = 5000;

  /** Whether a status only confirms a save, and so may leave the card by itself. */
  function statusPasses(message) {
    return /^Saved\b/.test(message || "");
  }

  /** What the card says when its poll has just been created, and how long it says it. */
  // TWEAK11: See specs\20261217-050210-CREATEPOLL-TWEAKS for details.
  var NEW_POLL_STATUS = "This is your new poll. Proceed through every step below to complete the Set Up.";
  var NEW_POLL_STATUS_MS = 10000;

  /** How long a status stays before it leaves the card by itself; 0 for one that stays until it is replaced. */
  function statusPassingMs(message) {
    return statusPasses(message) ? STATUS_PASSING_MS : 0;
  }

  /** The new poll's greeting, or with `text` another message: a dark box over the card's first step, with a Close X that runs onClose. */
  // TWEAK24: See specs\20261217-050210-CREATEPOLL-TWEAKS for details.
  // TWEAK30: See specs\20261217-050210-CREATEPOLL-TWEAKS for details.
  function greeting(onClose, text) {
    var box = el("div", "setup-greeting");
    box.setAttribute("role", "status");
    box.hidden = true;
    // TWEAK35: See specs\20261217-050210-CREATEPOLL-TWEAKS for details. The X of the card's Close icon.
    var close = el("button", "setup-greeting-close");
    close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    close.type = "button";
    close.setAttribute("aria-label", "Close");
    close.addEventListener("click", onClose);
    box.append(el("span", "setup-greeting-text", text === undefined ? NEW_POLL_STATUS : text), close);
    return box;
  }

  /** Whether a press lands on one of the card's controls, other than the greeting's own X. */
  // TWEAK27: See specs\20261217-050210-CREATEPOLL-TWEAKS for details.
  var CONTROLS = "button, a[href], input, select, textarea, label, [role=button], [role=menuitem], [contenteditable=true]";
  function pressesControl(event, box) {
    var target = event.target;
    return Boolean(target && target.closest && target.closest(CONTROLS) && !box.contains(target));
  }

  /** Sets the greeting's top level with the card's first step row. */
  function placeGreeting(box, card) {
    var row = card.querySelector(".setup-row");
    box.style.top = row ? row.getBoundingClientRect().top - card.getBoundingClientRect().top + "px" : "";
  }

  // ---------- The keyboard in an open step ----------
  // Tab follows an order of its own, so a poll is set up with few keys: what a step asks, then its button, and what is
  // rarely needed last. The markup keeps the order on screen, which a screen reader reads. A control not named here
  // comes last; what "More options" opens comes right after that button.

  var STEP_BUTTON = ".wizard-step-nav > :is(.wizard-primary, .wizard-next)";
  var PREVIOUS = ".wizard-step-nav > .wizard-prev";
  var MORE = ".setup-more";
  var HELP = ".wizard-info";
  var TAB_ORDER = {
    1: [".m3-radio", STEP_BUTTON, MORE, HELP],
    2: [".m3-field-input", STEP_BUTTON, MORE, PREVIOUS],
    3: [".m3-field-input, .wizard-choices-preview", STEP_BUTTON, PREVIOUS, MORE, ".notes-editor-done"],
    4: [".m3-radio", STEP_BUTTON, PREVIOUS, HELP],
    5: [".m3-radio", STEP_BUTTON, PREVIOUS, ".m3-datetime", HELP]
  };
  var FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex], [contenteditable="true"]';

  /** The open step's own button: Next Step, or Finish set-up on the last. */
  function stepButton(panel) {
    return panel ? panel.querySelector(STEP_BUTTON) : null;
  }

  function takesFocus(element) {
    if (element.disabled || Number(element.getAttribute("tabindex")) < 0) return false;
    if (element.closest("[hidden], [inert]")) return false;
    return typeof element.checkVisibility !== "function" || element.checkVisibility({ visibilityProperty: true });
  }

  // A radio group is one stop: its chosen option, or its first when none is chosen.
  function isStop(element, all) {
    if (element.type !== "radio") return true;
    var group = all.filter(function (other) { return other.type === "radio" && other.name === element.name; });
    return element === (group.find(function (other) { return other.checked; }) || group[0]);
  }

  function focusables(root) {
    var all = Array.from(root.querySelectorAll(FOCUSABLE)).filter(takesFocus);
    return all.filter(function (element) { return isStop(element, all); });
  }

  /** Where an open step's questions start: the chosen option of its first question, or the first while none is chosen. */
  function firstOption(body) {
    return body ? focusables(body).find(function (element) { return element.matches(".m3-radio"); }) : undefined;
  }

  /** The open step's tab stops, in the order Tab visits them. */
  function tabStops(panel, step) {
    var order = TAB_ORDER[step];
    function rank(element) {
      var name = element.closest(".setup-more-region") ? order.indexOf(MORE) :
        order.findIndex(function (selector) { return element.matches(selector); });
      return name === -1 ? order.length : name;
    }
    // The sort is stable, so controls of one rank keep the order on screen.
    return focusables(panel).sort(function (a, b) { return rank(a) - rank(b); });
  }

  // The control before or after the whole step, as Tab would reach it were the step one stop.
  function outside(panel, back) {
    var side = back ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
    var found = focusables(document).filter(function (element) {
      return !panel.contains(element) && (panel.compareDocumentPosition(element) & side);
    });
    return back ? found[found.length - 1] : found[0];
  }

  function neighbour(panel, step, from, back) {
    var stops = tabStops(panel, step);
    var at = stops.findIndex(function (stop) {
      return stop === from || (from.type === "radio" && stop.type === "radio" && stop.name === from.name);
    });
    if (at === -1) return null;
    return stops[at + (back ? -1 : 1)] || outside(panel, back);
  }

  // The last Tab pressed and where, until another key or the pointer is used.
  var lastTab = null;
  var mouseIsDown = false;
  document.addEventListener("mousedown", function () { mouseIsDown = true; }, true);
  document.addEventListener("mouseup", function () { mouseIsDown = false; }, true);
  document.addEventListener("keydown", function (event) {
    mouseIsDown = false;
    lastTab = event.key === "Tab" ? { from: document.activeElement, back: event.shiftKey } : null;
  }, true);
  document.addEventListener("pointerdown", function () { lastTab = null; }, true);

  // Enter on an option or a date goes on to the step's next question, and on the last one presses the step's button.
  function enterMovesOn(panel, from) {
    var lists = Array.from(panel.querySelectorAll(".m3-radio-list")).filter(function (list) {
      return !list.closest(".setup-more-region");
    });
    var following = lists[lists.indexOf(from.closest(".m3-radio-list")) + 1];
    var stop = following && focusables(following).find(function (element) { return element.type === "radio"; });
    if (stop) stop.focus();
    else pressStepButton(panel);
  }

  function pressStepButton(panel) {
    var button = stepButton(panel);
    if (button) button.click();
  }

  /** Calls `open` when the keyboard brings the focus to a box that opens an editor. A press opens it with its click. */
  function openOnFocus(box, open) {
    var pressed = false;
    box.addEventListener("mousedown", function () { pressed = true; });
    box.addEventListener("blur", function () { pressed = false; });
    box.addEventListener("focus", function () {
      if (!pressed && box.getAttribute("aria-disabled") !== "true") open();
    });
  }

  /**
   * Calls `left` after the focus has left a control inside `field`, once it has arrived elsewhere. When a press took it,
   * that is after the press's click: a field that shrank sooner would move what is being pressed from under the pointer.
   */
  function whenLeft(field, left) {
    field.addEventListener("focusout", function () {
      if (!mouseIsDown) {
        setTimeout(left, 0);
        return;
      }
      document.addEventListener("mouseup", function () { setTimeout(left, 0); }, { once: true });
    });
  }

  /** Gives an open step its Tab order and what Enter does on its options, its dates and the Choices box. */
  function wireKeys(panel, step) {
    panel.addEventListener("keydown", function (event) {
      var from = event.target;
      if (event.defaultPrevented || event.isComposing || event.altKey) return;
      if (event.key === "Tab" && !event.ctrlKey && !event.metaKey) {
        // A date has stops of its own inside it, which only the browser knows: it moves first (see focusin).
        if (from.matches(".m3-datetime")) return;
        var to = neighbour(panel, step, from, event.shiftKey);
        if (!to) return;
        event.preventDefault();
        to.focus();
        return;
      }
      if (event.key !== "Enter" || from.closest(".setup-more-region")) return;
      var command = event.ctrlKey || event.metaKey;
      if (command ? step === 3 && from.matches("textarea") : from.matches(".m3-radio, .m3-datetime")) {
        event.preventDefault();
        // A key held down must not run through the steps.
        if (event.repeat) return;
        if (command) pressStepButton(panel);
        else enterMovesOn(panel, from);
      }
    });
    // Tab has entered the step, or left a date: the browser went by the order on screen, so the focus is put right.
    panel.addEventListener("focusin", function (event) {
      var tab = lastTab;
      var from = event.relatedTarget;
      if (!tab || !from || tab.from !== from) return;
      var to = null;
      if (!panel.contains(from)) {
        var stops = tabStops(panel, step);
        to = tab.back ? stops[stops.length - 1] : stops[0];
      } else if (from.matches(".m3-datetime")) {
        to = neighbour(panel, step, from, tab.back);
      }
      lastTab = null;
      if (to && to !== event.target) to.focus();
    });
  }

  // What a control of the card is called, without the poll's title, which may have changed.
  function controlName(control) {
    return (control.textContent.trim() || control.getAttribute("aria-label") || "").split(/: | for /)[0];
  }

  function sameControl(card, row, isHead, name) {
    var root = row ? card.querySelector(row) : card;
    if (!root) return null;
    if (isHead) return root.querySelector(".setup-row-head");
    return Array.from(root.querySelectorAll("button, a[href]")).find(function (control) {
      return !control.closest("[hidden]") && controlName(control) === name;
    });
  }

  /**
   * Notes which control of the card has the focus, before the card is drawn again. The function it returns gives the
   * focus to the same control of the new card, or to its X when that control is gone or can no longer be used.
   */
  function keepFocus(card) {
    var held = document.activeElement;
    // An open menu is opened again by the list, which places the focus in it.
    if (!held || held === card || !card.contains(held) || held.closest('[role="menu"]')) return function () {};
    var row = held.closest(".setup-row, .setup-final");
    var place = !row ? "" : row.matches(".setup-final") ? ".setup-final" : '.setup-row[data-step="' + row.dataset.step + '"]';
    var isHead = held.matches(".setup-row-head");
    var name = controlName(held);
    return function () {
      if (card.contains(document.activeElement)) return;
      var next = sameControl(card, place, isHead, name);
      if (next) next.focus({ preventScroll: true });
      if (card.contains(document.activeElement)) return;
      var close = card.querySelector(".card-close");
      if (close) close.focus({ preventScroll: true });
    };
  }

  window.SetupChecklist = {
    keepFocus: keepFocus,
    STEP_COUNT: STEP_COUNT,
    stepButton: stepButton,
    tabStops: tabStops,
    firstOption: firstOption,
    wireKeys: wireKeys,
    openOnFocus: openOnFocus,
    whenLeft: whenLeft,
    STATUS_PASSING_MS: STATUS_PASSING_MS,
    statusPasses: statusPasses,
    NEW_POLL_STATUS: NEW_POLL_STATUS,
    NEW_POLL_STATUS_MS: NEW_POLL_STATUS_MS,
    statusPassingMs: statusPassingMs,
    greeting: greeting,
    placeGreeting: placeGreeting,
    pressesControl: pressesControl,
    toCardTop: toCardTop,
    STATUS_WORDS: STATUS_WORDS,
    statusIcon: statusIcon,
    chevron: chevron,
    goLiveMark: goLiveMark,
    FINAL_WORDS: FINAL_WORDS,
    statusOf: statusOf,
    reachable: reachable,
    firstNotDone: firstNotDone,
    render: render,
    refresh: refresh,
    reveal: reveal
  };
})();
