(function () {
  "use strict";

  var LENGTH = 4;
  var NOT_IN_CODE = /[^A-Z2-9]/g;
  var HELP = "Enter the code from the email here. Capitals don't matter.";
  var NETWORK_ERROR = "Could not reach the server, please try again.";
  var NOT_LAUNCHED = "not-launched";
  var serial = 0;

  function el(tag, className) {
    var n = document.createElement(tag);
    if (className) n.className = className;
    return n;
  }

  function create(options) {
    var onComplete = (options && options.onComplete) || function () {};
    var id = "code-entry-" + ++serial;

    var element = el("div", "code-entry");
    var field = el("div", "code-entry-field");
    var boxes = el("div", "code-entry-boxes");
    boxes.setAttribute("aria-hidden", "true");
    var cells = [];
    for (var i = 0; i < LENGTH; i++) cells.push(boxes.appendChild(el("span", "code-entry-box")));

    var input = el("input", "code-entry-input");
    input.id = id;
    input.type = "text";
    input.setAttribute("inputmode", "text");
    input.setAttribute("autocomplete", "one-time-code");
    input.setAttribute("autocapitalize", "characters");
    input.setAttribute("autocorrect", "off");
    input.setAttribute("aria-label", "Verification code");
    input.setAttribute("aria-describedby", id + "-help");
    input.spellcheck = false;

    var hourglass = el("span", "code-entry-busy");
    hourglass.setAttribute("aria-hidden", "true");
    hourglass.textContent = "⌛";
    hourglass.hidden = true;

    field.append(boxes, input, hourglass);

    var help = el("p", "card-shell-hint code-entry-help");
    help.id = id + "-help";
    help.textContent = HELP;

    var error = el("p", "card-shell-status error code-entry-error");
    error.setAttribute("role", "alert");

    element.append(field, help, error);

    var busy = false;
    var fired = false;

    function draw() {
      var digits = input.value;
      var focused = document.activeElement === input;
      var caret = typeof input.selectionStart === "number" ? input.selectionStart : digits.length;
      var current = Math.min(caret, LENGTH - 1);
      cells.forEach(function (cell, n) {
        cell.textContent = digits.charAt(n);
        cell.classList.toggle("is-filled", n < digits.length);
        cell.classList.toggle("is-current", focused && !busy && n === current);
      });
    }

    /* C3, C4: only the code's characters, in upper case, at most four; four complete the entry once. A pasted code
       may run past four with spaces and dashes, so there is no maxlength. */
    function filter() {
      var digits = input.value.toUpperCase().replace(NOT_IN_CODE, "").slice(0, LENGTH);
      if (digits !== input.value) {
        input.value = digits;
        try {
          input.setSelectionRange(digits.length, digits.length);
        } catch (e) {
          /* not focusable yet */
        }
      }
      if (digits.length < LENGTH) fired = false;
      draw();
      if (digits.length === LENGTH && !busy && !fired) {
        fired = true;
        onComplete(digits);
      }
    }

    input.addEventListener("input", filter);
    // Enter in the code field must not submit the form around it, which would send the email again.
    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter") event.preventDefault();
    });
    ["focus", "blur", "keyup", "click", "select"].forEach(function (type) {
      input.addEventListener(type, draw);
    });
    draw();

    return {
      element: element,
      input: input,
      value: function () {
        return input.value;
      },
      focus: function () {
        input.focus();
        draw();
      },
      clear: function () {
        element.classList.remove("is-closed");
        input.readOnly = false;
        input.value = "";
        fired = false;
        input.focus();
        draw();
      },
      /* Empty and read-only until clear(): no code can be entered before a new email is sent. */
      close: function () {
        element.classList.add("is-closed");
        input.readOnly = true;
        input.value = "";
        fired = false;
        input.blur();
        draw();
      },
      setBusy: function (on) {
        busy = Boolean(on);
        input.readOnly = busy;
        hourglass.hidden = !busy;
        element.classList.toggle("is-busy", busy);
        if (busy) input.setAttribute("aria-busy", "true");
        else input.removeAttribute("aria-busy");
        draw();
      },
      showError: function (text) {
        error.textContent = text;
      },
      hideError: function () {
        error.textContent = "";
      },
      destroy: function () {
        element.remove();
      }
    };
  }

  /* POST /api/auth/verify-code; resolves to {res, body}, or {res: null} when the server cannot be reached. */
  function check(payload) {
    return fetch("/api/auth/verify-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (res) {
        return res
          .json()
          .then(function (body) {
            return { res: res, body: body };
          })
          .catch(function () {
            return { res: res, body: null };
          });
      })
      .catch(function () {
        return { res: null, body: null };
      });
  }

  /* C11: what a refused check says; null for the allowlist refusal, which the card shows under the address. */
  function errorText(r) {
    if (!r.res) return NETWORK_ERROR;
    var body = r.body || {};
    if (body.code === NOT_LAUNCHED) return null;
    if (r.res.status === 429 && body.nextAllowedAt) {
      return "Too many requests. You can try again at " + new Date(body.nextAllowedAt).toLocaleTimeString() + ".";
    }
    return body.error || "Something went wrong, please try again.";
  }

  /* True when a refused check means no code can be entered until a new email is sent. */
  function closes(r) {
    var code = r.body && r.body.code;
    return code === "code-used-up" || code === "address-limited";
  }

  /* C12: "Create your account as …", the Terms box and Create Account, posting the code with the agreement.
     `onDone(redirect)` on success; `onError(r)` with the refused check otherwise. */
  function createStep(container, options) {
    container.replaceChildren();
    var line = el("p", "card-shell-line code-entry-step");
    var who = el("strong");
    who.textContent = options.email;
    line.append(document.createTextNode("Create your account as "), who, document.createTextNode("."));
    container.appendChild(line);

    var terms = window.CardShell.termsBox(container, sync);

    var group = el("div", "card-shell-action code-entry-step-action");
    var button = el("button", "btn-primary btn-vote");
    button.type = "button";
    button.textContent = "Create account";
    var status = el("p", "card-shell-status");
    status.setAttribute("role", "status");
    group.append(button, status);
    container.appendChild(group);

    var running = false;
    function sync() {
      button.disabled = running || !terms.checked;
    }
    sync();

    button.addEventListener("click", function () {
      if (running || !terms.checked) return;
      running = true;
      button.classList.add("is-running");
      sync();
      check({ code: options.code, acceptedTerms: true, termsVersion: options.termsVersion }).then(function (r) {
        running = false;
        button.classList.remove("is-running");
        sync();
        if (r.res && r.res.ok && r.body && r.body.redirect) {
          options.onDone(r.body.redirect);
          return;
        }
        options.onError(r);
      });
    });

    return { terms: terms, button: button, status: status };
  }

  window.CodeEntry = { create: create, createStep: createStep, check: check, errorText: errorText, closes: closes };
})();
