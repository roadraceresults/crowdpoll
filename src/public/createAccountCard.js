(function () {
  "use strict";

  var main = document.getElementById("card-root");

  function el(tag, className) {
    var n = document.createElement(tag);
    if (className) n.className = className;
    return n;
  }

  var EXPIRED = "That link has expired or has been used. Enter your email address to get a new one.";

  function paragraph(parent, text) {
    var p = el("p", "card-shell-line");
    p.textContent = text;
    parent.appendChild(p);
    return p;
  }

  /* The one-time link emailed to an address with no account: no address
     field, no second email. */
  function startToken(token) {
    var card = window.CardShell.mount(main, { title: "Create Account", signin: true, closeHref: "/" });
    paragraph(card.body, "Checking your link…");

    fetch("/api/auth/create-account/link-info?token=" + encodeURIComponent(token))
      .then(function (res) {
        return res.json().then(function (body) { return { res: res, body: body }; }).catch(function () { return { res: res, body: null }; });
      })
      .then(function (r) {
        if (!r.res.ok) {
          gatedForm(EXPIRED);
          return;
        }
        renderToken(card, r.body, token);
      })
      .catch(function () {
        card.body.replaceChildren();
        paragraph(card.body, "Could not reach the server, please reload the page.");
      });
  }

  function renderToken(card, info, token) {
    card.body.replaceChildren();
    window.CardShell.addSharedPollLine(card);
    var line = paragraph(card.body, info.hasAccount ? "Log in as " : "Create your account as ");
    var who = el("strong");
    who.textContent = info.email;
    line.append(who, document.createTextNode("."));

    var terms = info.hasAccount ? null : window.CardShell.termsBox(card.body, function () { sync(); });

    var action = card.addAction(info.hasAccount ? "Log in" : "Create account", function (status) {
      var tab = window.CardShell.sharedTab();
      var body = tab ? { token: token, tab: tab } : { token: token };
      if (terms) {
        body.acceptedTerms = terms.checked;
        body.termsVersion = info.termsVersion;
      }
      return fetch("/api/auth/create-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      })
        .then(function (res) {
          return res.json().then(function (b) { return { res: res, body: b }; }).catch(function () { return { res: res, body: null }; });
        })
        .then(function (r) {
          if (r.res.ok && r.body && r.body.redirect) {
            location.href = r.body.redirect;
            return;
          }
          if (r.body && r.body.code === "invalid-link") {
            gatedForm(EXPIRED);
            return;
          }
          if (r.res.status === 429 && r.body && r.body.nextAllowedAt) {
            status.textContent =
              "Too many requests. You can try again at " +
              new Date(r.body.nextAllowedAt).toLocaleTimeString() + ".";
          } else {
            status.textContent = (r.body && r.body.error) || "Something went wrong, please try again.";
          }
          status.className = "card-shell-status error";
        })
        .catch(function () {
          status.textContent = "Could not reach the server, please try again.";
          status.className = "card-shell-status error";
        });
    });

    function sync() {
      action.setEnabled(!terms || terms.checked);
    }
    sync();
  }

  /* What the person had typed when the server asked for the human check again. */
  var kept = null;

  /* The human check stands before the form (humanCheck.js); without it the form is drawn at once.
     Finishing from an emailed link needs no check. */
  function gatedForm(notice) {
    var draw = function () { startForm(notice); };
    if (window.HumanCheck) window.HumanCheck.gate(main, "create-account", draw);
    else draw();
  }

  function checkHeaders() {
    return window.HumanCheck ? window.HumanCheck.headers() : {};
  }

  function refused(body) {
    return Boolean(window.HumanCheck && window.HumanCheck.refused(body));
  }

  function start() {
    if (!main) return;
    var token = new URLSearchParams(location.search).get("token");
    if (token) {
      startToken(token);
      return;
    }
    /* LOGIN-VERIFICATION-CODE C16: a code still waiting for this browser brings the form back with its code entry,
       before and without the human check. */
    fetch("/api/auth/verify-code/pending")
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (body) {
        if (body && typeof body.email === "string") startForm(null, body.email);
        else gatedForm(null);
      });
  }

  /* C15: the Create Account button's label, restored from here when the code entry goes. */
  var CREATE_LABEL = "Create account";
  var SEND_AGAIN_LABEL = "Send again";
  var CODE_SENT = "Check your email Inbox for a 4-character code. Come back to this page and enter it here.";

  function startForm(notice, restoredEmail) {
    var card = window.CardShell.mount(main, {
      title: "Create Account",
      signin: true,
      subtitle: ["Enter your email address.", "We will create your account and email your first Log in code."],
      note: "We do not store passwords.",
      closeHref: "/"
    });

    window.CardShell.addSharedPollLine(card);

    var form = el("form");
    form.id = "create-form";

    var label = el("label");
    label.setAttribute("for", "email");
    label.textContent = "Email address";

    var input = el("input");
    input.id = "email";
    input.name = "email";
    input.type = "email";
    input.maxLength = 200;
    input.required = true;
    input.autocomplete = "email";

    form.append(label, input);
    var terms = window.CardShell.termsBox(form, function () { syncEnabled(); });
    var homepage = window.CardShell.hiddenField(form);
    card.body.appendChild(form);
    var termsVersion = window.CardShell.termsVersion();

    var termsLabel = terms.closest("label") || terms;
    var entry = null;
    /* A send was answered with a notice instead of a code. */
    var noticed = false;

    function showEntry() {
      if (!entry) entry = window.CodeEntry.create({ onComplete: checkCode });
      else entry.clear();
      noticed = false;
      entry.hideError();
      termsLabel.after(entry.element);
      action.button.textContent = SEND_AGAIN_LABEL;
      entry.focus();
    }

    function removeEntry() {
      if (!entry && !noticed) return;
      if (entry) entry.destroy();
      entry = null;
      noticed = false;
      action.button.textContent = CREATE_LABEL;
      action.status.textContent = "";
      action.status.className = "card-shell-status";
    }

    function showNotice(text) {
      removeEntry();
      noticed = true;
      action.button.textContent = SEND_AGAIN_LABEL;
      action.status.textContent = text;
      action.status.className = "card-shell-status error";
    }

    function checkCode(code) {
      var current = entry;
      current.setBusy(true);
      current.hideError();
      window.CodeEntry.check({ code: code }).then(function (r) {
        if (r.res && r.res.ok && r.body && r.body.redirect) {
          location.href = r.body.redirect;
          return;
        }
        current.setBusy(false);
        if (r.res && r.res.ok && r.body && r.body.step === "create-account") {
          drawCreateStep(r.body, code);
          return;
        }
        refuseCode(r);
      });
    }

    function refuseCode(r) {
      if (!entry) return;
      var message = window.CodeEntry.errorText(r);
      entry.showError(message === null ? (r.body && r.body.error) || "Something went wrong, please try again." : message);
      if (window.CodeEntry.closes(r)) {
        entry.close();
        action.button.focus();
      } else {
        entry.clear();
      }
    }

    function drawCreateStep(info, code) {
      var hidden = [];
      var group = action.button.parentElement;
      Array.prototype.forEach.call(card.body.children, function (child) {
        if (!child.hidden) {
          child.hidden = true;
          hidden.push(child);
        }
      });
      if (group && !group.hidden) {
        group.hidden = true;
        hidden.push(group);
      }
      var step = card.body.appendChild(el("div", "code-entry-step-box"));
      window.CodeEntry.createStep(step, {
        email: info.email,
        termsVersion: info.termsVersion,
        code: code,
        onDone: function (redirect) { location.href = redirect; },
        onError: function (r) {
          step.remove();
          hidden.forEach(function (child) { child.hidden = false; });
          refuseCode(r);
        }
      });
    }

    var action;
    action = card.addAction(CREATE_LABEL, function (status) {
      return termsVersion.then(function (version) {
        var body = window.CardShell.withSharedLink({ email: input.value, acceptedTerms: terms.checked, termsVersion: version, homepage: homepage.value });
        return fetch("/api/auth/create-account", {
          method: "POST",
          headers: Object.assign({ "Content-Type": "application/json" }, checkHeaders()),
          body: JSON.stringify(body)
        });
      })
        .then(function (res) {
          return res.json().then(function (body) { return { res: res, body: body }; });
        })
        .then(function (r) {
          if (r.res.ok && r.body.notice) {
            showNotice(r.body.notice);
            return;
          }
          if (r.res.ok) {
            status.textContent = CODE_SENT;
            status.className = "card-shell-status";
            showEntry();
            return;
          }
          if (refused(r.body)) {
            kept = { email: input.value, terms: terms.checked };
            gatedForm(notice);
            return;
          }
          if (r.res.status === 429 && r.body.nextAllowedAt) {
            status.textContent =
              "Too many requests. You can try again at " +
              new Date(r.body.nextAllowedAt).toLocaleTimeString() + ".";
          } else {
            status.textContent = r.body.error || "Something went wrong, please try again.";
          }
          status.className = "card-shell-status error";
        })
        .catch(function () {
          status.textContent = "Could not reach the server, please try again.";
          status.className = "card-shell-status error";
        });
    });

    if (notice) {
      action.status.textContent = notice;
      action.status.className = "card-shell-status error";
    }

    window.CardShell.addFootLine(card, "Already have an account?", "/login", "Log in");

    /* The action is unavailable until there is an address to create an account
       for, and unavailable again if the field is emptied, so a blank
       submission is not something the person can attempt and be refused for. */
    function syncEnabled() {
      action.setEnabled(input.value.trim().length > 0 && terms.checked);
    }
    if (kept) {
      input.value = kept.email;
      terms.checked = kept.terms;
      kept = null;
    }
    input.addEventListener("input", removeEntry);
    input.addEventListener("input", syncEnabled);
    syncEnabled();
    if (restoredEmail) {
      // C16: the address and the code entry come back, without a status message.
      input.value = restoredEmail;
      syncEnabled();
      showEntry();
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      // Return on a phone keyboard: put the keyboard away so the outcome below can be seen.
      input.blur();
      action.button.click();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
