/**
 * The "discard unsaved changes?" dialog shared by the poll admin page and the
 * poll card. It reuses Tabs.modal's markup, so tabs-modal-m3.css and
 * discard-dialog-m3.css dress it. Focus starts on the first action, Tab stays
 * on the actions, and focus returns to the opener.
 */
(function () {
  "use strict";

  let pendingAnswer = null;
  let dialogsBuilt = 0;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // TWEAK166: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. `icon` is a constant SVG string drawn
  // before the headline; `subtitle` is plain text shown under it.
  function ask({ headline, icon, subtitle, text, actions, escapeValue, backdropValue }) {
    if (pendingAnswer) return pendingAnswer;
    pendingAnswer = new Promise((resolve) => {
      const id = ++dialogsBuilt;
      const backdrop = el("div", "modal-backdrop");
      const box = el("div", "modal");
      box.setAttribute("role", "alertdialog");
      box.setAttribute("aria-modal", "true");
      box.setAttribute("aria-labelledby", "discard-headline-" + id);
      box.setAttribute("aria-describedby", (subtitle ? "discard-subtitle-" + id + " " : "") + "discard-text-" + id);
      const head = el("h2", "modal-headline");
      head.id = "discard-headline-" + id;
      if (icon) {
        const mark = el("span", "modal-headline-icon");
        mark.setAttribute("aria-hidden", "true");
        mark.innerHTML = icon;
        head.appendChild(mark);
      }
      head.appendChild(document.createTextNode(headline));
      const parts = [head];
      if (subtitle) {
        const line = el("p", "modal-subtitle", subtitle);
        line.id = "discard-subtitle-" + id;
        parts.push(line);
      }
      const body = el("p", "modal-text", text);
      body.id = "discard-text-" + id;
      const row = el("div", "modal-actions");
      const buttons = actions.map((action) => {
        const classes = ["tab-refresh", "modal-action"];
        if (action.className) classes.push(action.className);
        if (action.primary) classes.push("modal-primary");
        const button = el("button", classes.join(" "), action.label);
        button.type = "button";
        button.addEventListener("click", () => close(action.value));
        row.appendChild(button);
        return button;
      });
      box.append(...parts, body, row);
      backdrop.appendChild(box);
      const opener = document.activeElement;

      function close(answer) {
        document.removeEventListener("keydown", onKey);
        backdrop.remove();
        pendingAnswer = null;
        if (opener && opener !== document.body && opener.isConnected && opener.focus) opener.focus();
        resolve(answer);
      }
      function onKey(event) {
        if (event.key === "Escape") {
          close(escapeValue);
          return;
        }
        if (event.key === "Tab") {
          event.preventDefault();
          const at = buttons.indexOf(document.activeElement);
          const step = event.shiftKey ? -1 : 1;
          buttons[(at + step + buttons.length) % buttons.length].focus();
        }
      }
      if (backdropValue !== undefined) {
        backdrop.addEventListener("click", (event) => { if (event.target === backdrop) close(backdropValue); });
      }
      document.addEventListener("keydown", onKey);
      document.body.appendChild(backdrop);
      if (buttons[0]) buttons[0].focus();
    });
    return pendingAnswer;
  }

  window.DiscardDialog = { ask };
})();
