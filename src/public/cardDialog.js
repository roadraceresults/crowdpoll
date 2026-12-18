/* A poll card shown over the page below the site header, on phones.
   Pattern: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
   inert: https://developer.mozilla.org/docs/Web/HTML/Global_attributes/inert */
(function () {
  "use strict";

  const STAYS_ACTIVE = "#site-header, .card-dialog-scrim, .card-dialog, .m3-snackbar, .modal-backdrop";
  const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const HISTORY_KEY = "cardDialogPid";
  // TWEAK26: See specs\20261217-050210-CREATEPOLL-TWEAKS for details.
  const CARD_HEADER = ":scope > .card-readonly-header";
  const LAST_SHOWN = ".card-dates-panel";

  let shown = null;
  let ignoreNextPopstate = false;
  let escapeMetConfirmation = false;

  function historyStateWithout() {
    const rest = Object.assign({}, history.state);
    delete rest[HISTORY_KEY];
    return rest;
  }

  // The page does not move under the dialog, so going back needs no scroll restored: the browser would do it after
  // the dialog has closed, and undo a scroll that the closing made.
  function keepScrollOnBack(keep) {
    if ("scrollRestoration" in history) history.scrollRestoration = keep ? "manual" : "auto";
  }

  function pushHistoryEntry(dialog) {
    keepScrollOnBack(true);
    history.pushState(Object.assign({}, history.state, { [HISTORY_KEY]: dialog.pid }), "");
    dialog.historyPushed = true;
  }

  // Everything but the header, the dialog and the page's own pop-ups is made inert. The header sits deep in the page,
  // so the branches holding it are walked into and only their other children are made inert.
  function makePageInert(dialog) {
    const kept = Array.from(document.querySelectorAll(STAYS_ACTIVE));
    (function walk(parent) {
      for (const child of Array.from(parent.children)) {
        if (kept.includes(child) || child.inert || child.hasAttribute("inert")) continue;
        if (kept.some((element) => child.contains(element))) {
          walk(child);
          continue;
        }
        child.inert = true;
        child.setAttribute("inert", "");
        dialog.inerted.push(child);
      }
    })(document.body);
  }

  function restorePage(dialog) {
    for (const child of dialog.inerted) {
      child.inert = false;
      child.removeAttribute("inert");
    }
    dialog.inerted = [];
  }

  function growToCard(dialog) {
    const height = dialog.element.offsetHeight;
    if (height <= dialog.grown) return;
    dialog.grown = height;
    dialog.box.style.setProperty("--card-dialog-grown", height + "px");
  }

  // Room under the card, so it can be scrolled up until only its header and the part from its dates panel down show.
  function leaveRoom(dialog) {
    const header = dialog.element.querySelector(CARD_HEADER);
    const last = dialog.element.querySelector(LAST_SHOWN);
    let room = 0;
    if (header && last) {
      const kept = header.offsetHeight + dialog.element.getBoundingClientRect().bottom - last.getBoundingClientRect().top;
      room = Math.max(0, dialog.box.clientHeight - kept);
    }
    dialog.box.style.setProperty("--card-dialog-room", room + "px");
    dialog.box.style.setProperty("--card-dialog-header", (header ? header.offsetHeight : 0) + "px");
  }

  function focusFirstControl(element) {
    const target = element.querySelector(FOCUSABLE);
    if (target) target.focus({ preventScroll: true });
  }

  async function dismiss(reason) {
    const dialog = shown;
    if (!dialog) return;
    await dialog.onDismiss(reason);
    if (reason === "back" && shown === dialog && !dialog.historyPushed) pushHistoryEntry(dialog);
  }

  // A card shown in place of another keeps the history entry already pushed for the dialog.
  function open(element, { pid, labelledBy, label, returnFocus, onDismiss }) {
    const previous = shown;
    if (previous) takeDown(previous);
    const scrim = document.createElement("div");
    scrim.className = "card-dialog-scrim";
    const box = document.createElement("div");
    box.className = "card-dialog";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    if (labelledBy) box.setAttribute("aria-labelledby", labelledBy);
    // The name when the card shows no title (an existing poll's editor, an untitled poll).
    if (label) box.setAttribute("aria-label", label);
    box.appendChild(element);
    const dialog = {
      element, box, scrim, pid: pid ?? null, returnFocus: returnFocus || null, onDismiss,
      grown: 0, inerted: [], historyPushed: false, observer: null
    };
    scrim.addEventListener("click", () => { void dismiss("scrim"); });
    // The room under the card is the box's own: a press there is a press on the scrim.
    box.addEventListener("click", (event) => { if (event.target === box) void dismiss("scrim"); });
    (document.querySelector("body > .page") || document.body).append(scrim, box);
    shown = dialog;
    makePageInert(dialog);
    document.documentElement.classList.add("card-dialog-open");
    if (typeof ResizeObserver === "function") {
      dialog.observer = new ResizeObserver(() => {
        growToCard(dialog);
        leaveRoom(dialog);
      });
      dialog.observer.observe(element);
    }
    growToCard(dialog);
    leaveRoom(dialog);
    if (previous && previous.historyPushed) {
      history.replaceState(Object.assign({}, history.state, { [HISTORY_KEY]: dialog.pid }), "");
      dialog.historyPushed = true;
    } else {
      pushHistoryEntry(dialog);
    }
    focusFirstControl(element);
  }

  function takeDown(dialog) {
    shown = null;
    if (dialog.observer) dialog.observer.disconnect();
    dialog.scrim.remove();
    dialog.box.remove();
    restorePage(dialog);
    document.documentElement.classList.remove("card-dialog-open");
  }

  function close() {
    const dialog = shown;
    if (!dialog) return;
    takeDown(dialog);
    if (dialog.historyPushed) {
      dialog.historyPushed = false;
      ignoreNextPopstate = true;
      history.back();
    }
    if (dialog.returnFocus && dialog.returnFocus.isConnected) dialog.returnFocus.focus({ preventScroll: true });
  }

  window.addEventListener("popstate", () => {
    if (ignoreNextPopstate) {
      ignoreNextPopstate = false;
      if (!shown) keepScrollOnBack(false);
      return;
    }
    if (!shown) return;
    shown.historyPushed = false;
    keepScrollOnBack(false);
    void dismiss("back");
  });

  window.addEventListener("resize", () => { if (shown) leaveRoom(shown); });

  // A confirmation closes itself on Escape before this key reaches the window, so whether one was open is noted first.
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") escapeMetConfirmation = Boolean(document.querySelector(".modal-backdrop"));
  }, true);

  window.addEventListener("keydown", (event) => {
    if (!shown || event.key !== "Escape" || event.defaultPrevented || escapeMetConfirmation) return;
    event.preventDefault();
    void dismiss("escape");
  });

  if (history.state && history.state[HISTORY_KEY] !== undefined) history.replaceState(historyStateWithout(), "");
  keepScrollOnBack(false);

  window.CardDialog = {
    open,
    close,
    isOpen: () => shown !== null,
    shows: (element) => shown !== null && shown.element === element
  };
})();
