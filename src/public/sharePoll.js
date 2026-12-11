/*
  SHARE POLL — the poll link, offered through the system share sheet where the browser has one and copied to the
  clipboard otherwise. Both calls are made first thing in the tap: iOS refuses either once the tap has passed.
*/
(function () {
  "use strict";

  function link(pid) {
    return location.origin + "/?PID=" + encodeURIComponent(pid);
  }

  const SNACKBAR_MS = 3000;
  const ANCHOR_GAP_PX = 4;
  const ANCHOR_SETTLE_MS = 250;
  const SNACKBAR_WITH_ACTIONS_MS = 6000;

  function snackbar(message, options) {
    const actions = (options && options.actions) || [];
    let bar = document.querySelector(".m3-snackbar");
    if (!bar) {
      bar = document.createElement("div");
      bar.className = "m3-snackbar";
      bar.setAttribute("role", "status");
      document.body.appendChild(bar);
    }
    const hide = () => {
      clearTimeout(bar._hideTimer);
      bar.classList.remove("is-shown");
    };
    const text = document.createElement("span");
    text.className = "m3-snackbar-text";
    text.textContent = message;
    const buttons = actions.map((action) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "m3-snackbar-action";
      button.textContent = action.label;
      button.addEventListener("click", () => {
        hide();
        action.onPress();
      });
      return button;
    });
    bar.replaceChildren(text, ...buttons);
    const anchorOf = options && typeof options.anchor === "function" ? options.anchor : null;
    const showing = (bar._showing = {});
    const place = () => {
      const anchor = bar._showing === showing && anchorOf ? anchorOf() : null;
      if (!anchor || !anchor.isConnected) return false;
      const rect = anchor.getBoundingClientRect();
      bar.style.left = rect.left + (window.scrollX || 0) + "px";
      bar.style.top = rect.bottom + (window.scrollY || 0) + ANCHOR_GAP_PX + "px";
      bar.style.width = rect.width + "px";
      bar._anchor = anchor;
      return true;
    };
    bar._anchor = null;
    const anchored = place();
    bar.classList.toggle("m3-snackbar--anchored", anchored);
    if (anchored) {
      // The page may still be settling (a card going back to its grid): follow the anchor once it has.
      setTimeout(place, 0);
      setTimeout(place, ANCHOR_SETTLE_MS);
    } else {
      bar.style.left = bar.style.top = bar.style.width = "";
    }
    bar.classList.add("is-shown");
    clearTimeout(bar._hideTimer);
    const duration = (options && options.duration) || (actions.length > 0 ? SNACKBAR_WITH_ACTIONS_MS : SNACKBAR_MS);
    bar._hideTimer = setTimeout(hide, duration);
  }

  /* Hides a message anchored inside the given element, which is going away. */
  function dismiss(root) {
    const bar = document.querySelector(".m3-snackbar");
    if (!bar || !bar._anchor || !root.contains(bar._anchor)) return;
    clearTimeout(bar._hideTimer);
    bar.classList.remove("is-shown");
    bar._anchor = null;
  }

  async function copy(pid) {
    try {
      await navigator.clipboard.writeText(link(pid));
      snackbar("Link copied");
    } catch {
      snackbar("Could not copy the link");
    }
  }

  // The system share sheet is not part of the page: a script that waits on the viewer (the voting deck) asks here
  // whether it is open, and hears "sharepoll:change" on the document when it opens or closes.
  let sheetsOpen = 0;

  function noteSheet(change) {
    sheetsOpen += change;
    document.dispatchEvent(new Event("sharepoll:change"));
  }

  // https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share
  async function share(pid, title) {
    if (typeof navigator.share !== "function") {
      await copy(pid);
      return;
    }
    noteSheet(1);
    try {
      await navigator.share({ title: title, url: link(pid) });
    } catch (error) {
      if (error && error.name === "AbortError") return;
      await copy(pid);
    } finally {
      noteSheet(-1);
    }
  }

  window.SharePoll = { link: link, copy: copy, share: share, snackbar: snackbar, dismiss: dismiss, isSharing: () => sheetsOpen > 0 };
})();
