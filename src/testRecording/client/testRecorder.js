/*
 * Beta-tester recorder. Present only in a build made with ENV_VERBOSE_TEST_LOGGING=true, first in every page's <head>.
 * It records only when the visitor's own GET /api/me answer carries testRecording; otherwise it loads and sends nothing.
 * It observes the page from outside and never changes what the page's scripts see.
 */
(function () {
  "use strict";

  var BUILD = "__BUILD_VERSION__";
  var SEND_PATH = "/api/test-recordings";
  var FLUSH_MS = 5000;
  var EARLY_FLUSH_BYTES = 256 * 1024;
  // Browsers cap keepalive and beacon bodies at 64 kB in flight.
  var IN_FLIGHT_BYTES = 60 * 1024;
  var IDLE_MS = 30 * 60 * 1000;
  var REQUEST_TIMEOUT_MS = 15000;
  var SELF_CALL_DELAY_MS = 3000;
  var KEPT_PARAMETERS = ["tab", "q", "pid"];
  var EMAIL = /[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[A-Za-z]{2,}/;
  var EMAILS = /[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[A-Za-z]{2,}/g;
  var MESSAGE_SELECTOR = "[role=alert],[role=alertdialog],.m3-snackbar[role=status],.profile-snackbar[role=status]";
  var INTERACTIONS = ["pointerdown", "keydown", "wheel", "touchstart", "scroll", "pointermove"];

  var win = window;
  var doc = document;
  var pageFetch = typeof win.fetch === "function" ? win.fetch : null;
  var ownFetch = pageFetch ? pageFetch.bind(win) : null;
  var pushState = history.pushState;
  var replaceState = history.replaceState;

  var decided = false;
  var askedForMe = false;
  var recording = false;
  var stopRecord = null;
  var pausedAt = 0;
  var pauseReason = "";
  var lastActivity = Date.now();
  var buffer = [];
  var bufferBytes = 0;
  var seq = 0;
  var visit = newVisitId();
  var lastPage = "";
  var creationStartedAt = 0;
  var shownTexts = typeof WeakMap === "function" ? new WeakMap() : null;

  function ignore() {}

  function guarded(work) {
    return function () {
      try {
        return work.apply(this, arguments);
      } catch (e) {
        return undefined;
      }
    };
  }

  function newVisitId() {
    var cryptoApi = win.crypto;
    if (cryptoApi && typeof cryptoApi.randomUUID === "function") return cryptoApi.randomUUID();
    var bytes = new Uint8Array(16);
    if (cryptoApi && typeof cryptoApi.getRandomValues === "function") cryptoApi.getRandomValues(bytes);
    else for (var i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    var hex = "";
    for (var j = 0; j < 16; j++) hex += (bytes[j] + 0x100).toString(16).slice(1);
    return hex.slice(0, 8) + "-" + hex.slice(8, 12) + "-" + hex.slice(12, 16) + "-" + hex.slice(16, 20) + "-" + hex.slice(20);
  }

  function utf8Length(text) {
    var length = 0;
    for (var i = 0; i < text.length; i++) {
      var code = text.charCodeAt(i);
      if (code < 0x80) length += 1;
      else if (code < 0x800) length += 2;
      else if (code >= 0xd800 && code <= 0xdbff) {
        length += 4;
        i++;
      } else length += 3;
    }
    return length;
  }

  // ---- What is recorded, and masking ----

  function cleanAddress(address) {
    var url;
    try {
      url = new URL(String(address), location.href);
    } catch (e) {
      return "";
    }
    var kept = [];
    for (var i = 0; i < KEPT_PARAMETERS.length; i++) {
      var name = KEPT_PARAMETERS[i];
      if (url.searchParams.has(name)) kept.push(encodeURIComponent(name) + "=" + encodeURIComponent(url.searchParams.get(name)));
    }
    return url.pathname + (kept.length ? "?" + kept.join("&") : "");
  }

  function maskText(text) {
    return String(text).replace(EMAILS, "•••@•••");
  }

  function stars(text) {
    return new Array(String(text).length + 1).join("*");
  }

  function maskInput(text, element) {
    var value = String(text);
    var type = element && element.getAttribute ? String(element.getAttribute("type") || "").toLowerCase() : "";
    var autocomplete = element && element.getAttribute ? String(element.getAttribute("autocomplete") || "").toLowerCase() : "";
    if (type === "email" || autocomplete === "one-time-code" || EMAIL.test(value)) return stars(value);
    return value;
  }

  function cleanEvent(event) {
    if (event && event.type === 4 && event.data && typeof event.data.href === "string") {
      event.data.href = cleanAddress(event.data.href);
    }
    return event;
  }

  function contextLine() {
    var pointer = win.matchMedia ? win.matchMedia("(pointer: coarse)").matches : false;
    return {
      type: "context",
      account: "",
      emailDigest: "",
      visit: visit,
      startedAt: new Date().toISOString(),
      page: cleanAddress(location.href),
      userAgent: navigator.userAgent,
      viewport: { width: win.innerWidth, height: win.innerHeight },
      pointer: pointer ? "coarse" : "fine",
      colorScheme: doc.documentElement.dataset.theme === "dark" ? "dark" : "light",
      build: BUILD
    };
  }

  // ---- Buffering and sending ----

  function queue(value) {
    var line = JSON.stringify(value);
    buffer.push(line);
    bufferBytes += utf8Length(line) + 1;
    if (bufferBytes > EARLY_FLUSH_BYTES) flush();
  }

  function batchBody(lines) {
    var body = JSON.stringify({ visit: visit, seq: seq }) + "\n" + lines.join("\n") + "\n";
    seq += 1;
    return body;
  }

  function takeBuffer() {
    var lines = buffer;
    buffer = [];
    bufferBytes = 0;
    return lines;
  }

  function flush() {
    if (buffer.length === 0 || !ownFetch) return;
    var body = batchBody(takeBuffer());
    try {
      ownFetch(SEND_PATH, {
        method: "POST",
        headers: { "Content-Type": "application/x-ndjson" },
        body: body,
        credentials: "same-origin",
        keepalive: utf8Length(body) < IN_FLIGHT_BYTES
      }).then(ignore, ignore);
    } catch (e) {
      // A send that cannot start is dropped, as a failed one is.
    }
  }

  function beaconFlush() {
    if (buffer.length === 0 || !navigator.sendBeacon) return;
    var lines = takeBuffer();
    var part = [];
    var partBytes = 0;
    var budget = IN_FLIGHT_BYTES - 100;
    var sendPart = function () {
      if (part.length === 0) return;
      var body = batchBody(part);
      part = [];
      partBytes = 0;
      try {
        navigator.sendBeacon(SEND_PATH, new Blob([body], { type: "text/plain;charset=UTF-8" }));
      } catch (e) {
        // A part the browser refuses is dropped.
      }
    };
    for (var i = 0; i < lines.length; i++) {
      var size = utf8Length(lines[i]) + 1;
      if (part.length > 0 && partBytes + size > budget) sendPart();
      part.push(lines[i]);
      partBytes += size;
    }
    sendPart();
  }

  // ---- Recording, pausing and named moments ----

  function emit(event) {
    queue(cleanEvent(event));
  }

  function recordOptions() {
    return {
      emit: guarded(emit),
      recordCanvas: false,
      collectFonts: false,
      inlineImages: false,
      sampling: { mousemove: 50 },
      maskInputOptions: { text: true, textarea: true, email: true, search: true, tel: true, url: true, number: true },
      maskInputFn: maskInput,
      maskTextSelector: "*",
      maskTextFn: maskText
    };
  }

  function startRecord() {
    stopRecord = win.rrwebRecord.record(recordOptions()) || null;
  }

  function mark(tag, payload) {
    if (!recording || pausedAt) return;
    win.rrwebRecord.record.addCustomEvent(tag, payload);
  }

  function pause(reason) {
    if (!recording || pausedAt) return;
    mark("recording_paused", { reason: reason });
    if (stopRecord) stopRecord();
    stopRecord = null;
    pausedAt = Date.now();
    pauseReason = reason;
    flush();
  }

  function resume() {
    if (!recording || !pausedAt) return;
    var pausedMs = Date.now() - pausedAt;
    pausedAt = 0;
    pauseReason = "";
    lastActivity = Date.now();
    startRecord();
    mark("recording_resumed", { pausedMs: pausedMs });
  }

  function onInteraction() {
    lastActivity = Date.now();
    if (pausedAt && pauseReason === "idle") resume();
  }

  function tick() {
    if (!pausedAt && Date.now() - lastActivity >= IDLE_MS) pause("idle");
    if (!pausedAt) flush();
  }

  function pageChanged() {
    if (!recording) return;
    var page = cleanAddress(location.href);
    if (page === lastPage) return;
    lastPage = page;
    mark("page_viewed", { page: page });
  }

  function routeOf(path) {
    return path
      .split("/")
      .map(function (segment) {
        return /\d/.test(segment) ? ":id" : segment;
      })
      .join("/");
  }

  function placeOf(element) {
    var holder = element.closest("article, section, [class*='card'], main");
    var heading = holder ? holder.querySelector("h1, h2, h3, .poll-title") : null;
    var text = heading ? heading.textContent : doc.title;
    return maskText(String(text || "").replace(/\s+/g, " ").trim()).slice(0, 120);
  }

  function noteMessage(element) {
    var text = String(element.textContent || "").replace(/\s+/g, " ").trim();
    if (!text) return;
    if (shownTexts) {
      if (shownTexts.get(element) === text) return;
      shownTexts.set(element, text);
    }
    mark("message_shown", { text: maskText(text).slice(0, 500), role: element.getAttribute("role") || "", where: placeOf(element) });
  }

  function watchMessages(mutations) {
    var found = [];
    var add = function (element) {
      if (element && found.indexOf(element) < 0) found.push(element);
    };
    for (var i = 0; i < mutations.length; i++) {
      var target = mutations[i].target;
      var element = target && target.nodeType === 1 ? target : target && target.parentElement;
      if (element && element.closest) add(element.closest(MESSAGE_SELECTOR));
      var added = mutations[i].addedNodes || [];
      for (var j = 0; j < added.length; j++) {
        var node = added[j];
        if (node.nodeType !== 1) continue;
        if (node.matches(MESSAGE_SELECTOR)) add(node);
        var inner = node.querySelectorAll(MESSAGE_SELECTOR);
        for (var k = 0; k < inner.length; k++) add(inner[k]);
      }
    }
    for (var m = 0; m < found.length; m++) noteMessage(found[m]);
  }

  function onClick(event) {
    var target = event.target;
    if (!target || !target.closest || !target.closest("#createPollBtn")) return;
    if (creationStartedAt) mark("poll_creation_abandoned", { afterMs: Date.now() - creationStartedAt });
    creationStartedAt = Date.now();
    mark("poll_creation_started", {});
  }

  function onPageHide() {
    if (!recording) return;
    if (creationStartedAt) {
      mark("poll_creation_abandoned", { afterMs: Date.now() - creationStartedAt });
      creationStartedAt = 0;
    }
    beaconFlush();
  }

  function onVisibility() {
    if (doc.visibilityState === "hidden") pause("hidden");
    else if (pausedAt) resume();
  }

  function start() {
    if (recording || !win.rrwebRecord || typeof win.rrwebRecord.record !== "function") return;
    recording = true;
    lastActivity = Date.now();
    lastPage = cleanAddress(location.href);
    queue(contextLine());
    startRecord();
    mark("page_viewed", { page: lastPage });
    for (var i = 0; i < INTERACTIONS.length; i++) {
      win.addEventListener(INTERACTIONS[i], guarded(onInteraction), { capture: true, passive: true });
    }
    doc.addEventListener("click", guarded(onClick), true);
    doc.addEventListener("visibilitychange", guarded(onVisibility));
    win.addEventListener("pagehide", guarded(onPageHide));
    if (typeof MutationObserver === "function" && doc.body) {
      new MutationObserver(guarded(watchMessages)).observe(doc.body, { childList: true, subtree: true, characterData: true });
    }
    setInterval(guarded(tick), FLUSH_MS);
  }

  function decide(me) {
    if (decided) return;
    decided = true;
    var rrwebUrl = me && me.testRecording && me.testRecording.rrwebUrl;
    if (typeof rrwebUrl !== "string" || !rrwebUrl) return;
    var script = doc.createElement("script");
    script.src = rrwebUrl;
    script.addEventListener("load", guarded(start));
    (doc.head || doc.documentElement).appendChild(script);
  }

  function readMe(answer) {
    if (!answer || !answer.ok || typeof answer.clone !== "function") {
      decided = true;
      return;
    }
    answer
      .clone()
      .json()
      .then(guarded(decide), function () {
        decided = true;
      });
  }

  // ---- Observing the page's own requests ----

  function observeAnswer(method, path, answer) {
    var status = answer.status;
    var vote = /^\/api\/polls\/([^/]+)\/vote$/.exec(path);
    if (vote && method === "POST") {
      if (answer.ok) mark("vote_accepted", { pid: decodeURIComponent(vote[1]) });
      else if (status >= 400 && status < 500 && typeof answer.clone === "function") {
        var pid = decodeURIComponent(vote[1]);
        answer
          .clone()
          .json()
          .then(
            guarded(function (body) {
              mark("vote_refused", { pid: pid, status: status, message: maskText(body && body.error ? body.error : "") });
            }),
            guarded(function () {
              mark("vote_refused", { pid: pid, status: status, message: "" });
            })
          );
      }
    }
    if (method === "POST" && answer.ok && /^\/api\/admin\/polls\/[^/]+\/publish$/.test(path)) {
      mark("poll_creation_submitted", { status: status });
      creationStartedAt = 0;
    }
    if (status >= 400) mark("request_failed", { method: method, route: routeOf(path), status: status });
  }

  function observe(input, init, result) {
    var address = typeof input === "string" ? input : input && (input.href || input.url);
    if (!address) return;
    var url = new URL(String(address), location.href);
    if (url.origin !== location.origin || url.pathname.indexOf("/api/") !== 0 || url.pathname === SEND_PATH) return;
    var method = String((init && init.method) || (input && input.method) || "GET").toUpperCase();
    var path = url.pathname;
    if (path === "/api/me" && method === "GET" && !decided) {
      askedForMe = true;
      result.then(guarded(readMe), function () {
        decided = true;
      });
    }
    if (!recording) return;
    var settled = false;
    var timer = setTimeout(
      guarded(function () {
        settled = true;
        mark("request_failed", { method: method, route: routeOf(path), status: "timeout" });
      }),
      REQUEST_TIMEOUT_MS
    );
    result.then(
      guarded(function (answer) {
        clearTimeout(timer);
        if (!settled) observeAnswer(method, path, answer);
      }),
      guarded(function () {
        clearTimeout(timer);
        if (!settled) mark("request_failed", { method: method, route: routeOf(path), status: "network" });
      })
    );
  }

  if (pageFetch) {
    win.fetch = function (input, init) {
      var result = pageFetch.apply(this === undefined || this === win ? win : this, arguments);
      try {
        if (result && typeof result.then === "function") observe(input, init, result);
      } catch (e) {
        // Observing never changes what the page sees.
      }
      return result;
    };
  }

  history.pushState = function () {
    var result = pushState.apply(this, arguments);
    guarded(pageChanged)();
    return result;
  };
  history.replaceState = function () {
    var result = replaceState.apply(this, arguments);
    guarded(pageChanged)();
    return result;
  };
  win.addEventListener("popstate", guarded(pageChanged));

  win.addEventListener(
    "error",
    guarded(function (event) {
      if (event.target && event.target !== win) return;
      mark("script_error", {
        message: maskText(event.message || ""),
        source: cleanAddress(event.filename || ""),
        line: event.lineno || 0,
        column: event.colno || 0
      });
    })
  );
  win.addEventListener(
    "unhandledrejection",
    guarded(function (event) {
      var reason = event.reason;
      mark("script_error", {
        message: maskText(reason && reason.message ? reason.message : String(reason)),
        source: "",
        line: 0,
        column: 0
      });
    })
  );

  win.addEventListener(
    "load",
    guarded(function () {
      setTimeout(
        guarded(function () {
          if (askedForMe || decided || !ownFetch) return;
          askedForMe = true;
          ownFetch("/api/me", { credentials: "same-origin" }).then(guarded(readMe), function () {
            decided = true;
          });
        }),
        SELF_CALL_DELAY_MS
      );
    })
  );
})();
