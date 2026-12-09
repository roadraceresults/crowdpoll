/**
 * 013-UI-UX-revisions — the Login card (US4).
 *
 * Mounts the card shell and wires the one action. Replaces the inline script
 * login.html carried: an inline <script> runs during parsing, before any
 * deferred script, so it could not see window.CardShell or the shared session
 * snapshot (research R2).
 */
(function () {
  "use strict";

  var main = document.getElementById("card-root");

  function el(tag, className) {
    var n = document.createElement(tag);
    if (className) n.className = className;
    return n;
  }

  var NOT_LAUNCHED_ERROR = "not-launched";
  var NOT_LAUNCHED_MESSAGE =
    "CrowdPoll has not launched yet. For now, accounts are open to invited testers only.";

  /* Wording and start route of each provider button (contracts/ui-contracts.md C1). */
  var PROVIDERS = {
    google: { label: "Sign in with Google" },
    apple: { label: "Sign in with Apple" },
    microsoft: { label: "Sign in with Microsoft" },
    amazon: { label: "Login with Amazon" }
  };

  /* What a provider login that came back to /login?error=<code> says (C2). */
  var PROVIDER_ERRORS = {
    "not-launched": NOT_LAUNCHED_MESSAGE,
    access_denied: "Log in was cancelled.", // TWEAK216
    account_not_linked: "An account already uses this email address. Log in the way you usually do.",
    email_not_found: "CrowdPoll needs your email address to sign you in; try another way.",
    email_is_missing: "CrowdPoll needs your email address to sign you in; try another way."
  };
  var PROVIDER_FAILED = "Log in with that provider failed. Please try again."; // TWEAK216: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.

  var MS_PER_DAY = 86400000;
  var MS_PER_HOUR = 3600000;

  /* How long "stay logged in" lasts, from ENV_MAX_SIGNIN_COOKIE_DURATION: whole
     days (rounded down), "day" for one and "days" for more. Under a day it is
     hours to two decimals, which only a test deployment uses. */
  function stayDuration(ms) {
    if (typeof ms !== "number" || !(ms > 0)) return "";
    var days = Math.floor(ms / MS_PER_DAY);
    if (days >= 1) return days + (days === 1 ? " day" : " days");
    return Math.round((ms / MS_PER_HOUR) * 100) / 100 + " hours";
  }

  /* LOGIN-VERIFICATION-CODE C7, C8: the action's label, restored from this one constant when the code entry goes. */
  var SEND_LABEL = "Send log in email"; // TWEAK296: sentence case
  var SEND_AGAIN_LABEL = "Send again";
  var CODE_SENT = "Check your inbox for your code.";

  var currentConfig = null;
  /* What the person had typed when the server asked for the human check again. */
  var kept = null;
  /* C13: the address whose code is still waiting, when the page was reloaded after a send. */
  var restored = null;

  /* The human check stands before the card (humanCheck.js); without it the card is drawn at once. */
  function gated() {
    var draw = function () { render(currentConfig); };
    if (window.HumanCheck) window.HumanCheck.gate(main, "login", draw, currentConfig);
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

    fetch("/api/config")
      .then(function (r) { return r.ok ? r.json() : { signinMethod: "native" }; })
      .catch(function () { return { signinMethod: "native" }; })
      .then(function (config) {
        currentConfig = config;
        if (config.signinMethod === "oauth") {
          gated();
          return;
        }
        /* C13: a code still waiting for this browser brings the card back as it was, before and without the human
           check; sending again asks for the check as any send does. */
        fetch("/api/auth/verify-code/pending")
          .then(function (r) { return r.ok ? r.json() : null; })
          .catch(function () { return null; })
          .then(function (body) {
            if (body && typeof body.email === "string") {
              restored = body.email;
              render(currentConfig);
            } else {
              gated();
            }
          });
      });
  }

  function render(config) {
    var mode = config.signinMethod;
    var oauth = mode === "oauth";

    // TWEAK215: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
    var card = window.CardShell.mount(main, {
      title: "Log in",
      signin: true,
      subtitle: oauth
        ? ["Log in with your Google, Apple, Microsoft or Amazon account."]
        : mode === "both"
          ? ["Log in with a provider in one step,", "OR enter your email address and we will send you a Log in email."]
          : ["We will send you a Log in email."],
      note: "We do not store passwords.",
      closeHref: "/"
    });

    /* FR-037: the card offers only what the configured login method
       supports. Preserving the switch is correctness, not oauth design work —
       a card that offered a control the system refuses would be broken in a
       supported configuration. No layout is designed for oauth mode; it gets
       what the shell gives it. */
    window.CardShell.addSharedPollLine(card);
    var stayChoice = stayBox(config);
    if (mode === "oauth" || mode === "both") {
      card.body.appendChild(stayChoice.label);
      /* Agreement is asked for after a provider login, on the Accept Terms
         card, and only when the account has not accepted the current Terms;
         here the card only says what logging in means (TWEAKS06). It sits above
         the buttons with the box, since both apply to every way of logging in. */
      window.CardShell.termsLine(card.body, "By logging in you agree to");
      renderOauth(card, config.oauthProviders || [], stayChoice.input);
      if (oauth) {
        kept = null;
        return;
      }
      // card.body.prependChild(el("div", "oauth-divider")).textContent = "OR"; // TWEAK215
      card.body.appendChild(el("div", "oauth-divider")).textContent = "OR"; // TWEAK215
    }
    renderNative(card, stayChoice, mode !== "both");
  }

  function providerLogo(file, className) {
    var img = el("img", "oauth-logo" + (className ? " " + className : ""));
    img.src = "/oauth/" + file + ".svg";
    img.alt = "";
    img.width = 20;
    img.height = 20;
    return img;
  }

  /* Starts a provider login: the start route answers with the provider's
     address, and the browser goes there (research R9). */
  function startSignin(provider, stay) {
    var query = window.CardShell.sharedLinkQuery();
    var callbackURL = (query ? "/?" + query + "&" : "/?") + "signedIn=1";
    var amazon = provider === "amazon";
    var body = amazon
      ? { providerId: provider, callbackURL: callbackURL }
      : { provider: provider, callbackURL: callbackURL };
    if (stay) body.additionalData = { staySignedIn: true };
    return fetch(amazon ? "/api/auth/sign-in/oauth2" : "/api/auth/sign-in/social", {
      method: "POST",
      headers: Object.assign({ "Content-Type": "application/json" }, checkHeaders()),
      body: JSON.stringify(body)
    }).then(function (res) {
      return res.json().then(function (body) {
        if (refused(body)) {
          var again = new Error("human check required");
          again.refused = true;
          throw again;
        }
        if (!res.ok || !body || typeof body.url !== "string") throw new Error("start failed");
        return body.url;
      });
    });
  }

  function renderOauth(card, enabled, stay) {
    var wrap = el("div", "oauth-providers");
    var status = el("p", "card-shell-status");
    var busy = false;
    var buttons = enabled.filter(function (provider) { return PROVIDERS[provider]; }).map(function (provider) {
      var button = el("button", "oauth-button oauth-" + provider);
      button.type = "button";
      button.dataset.provider = provider;
      /* Apple's button is black with a white logo, and white with a black
         logo in dark mode; the stylesheet shows the one that fits. */
      if (provider === "apple") {
        button.append(providerLogo("apple-white", "oauth-logo-light"), providerLogo("apple", "oauth-logo-dark"));
      } else {
        button.appendChild(providerLogo(provider));
      }
      button.appendChild(el("span", "oauth-label")).textContent = PROVIDERS[provider].label;
      button.addEventListener("click", function () {
        if (busy) return;
        busy = true;
        button.classList.add("is-busy");
        button.setAttribute("aria-busy", "true");
        syncProviders();
        status.textContent = "";
        status.className = "card-shell-status";
        startSignin(provider, stay.checked)
          .then(function (url) { location.href = url; })
          .catch(function (err) {
            if (err && err.refused) {
              kept = { email: "", stay: stay.checked };
              gated();
              return;
            }
            busy = false;
            button.classList.remove("is-busy");
            button.removeAttribute("aria-busy");
            syncProviders();
            status.textContent = PROVIDER_FAILED;
            status.className = "card-shell-status error";
          });
      });
      var row = el("div", "oauth-provider");
      row.appendChild(button);
      window.CardShell.addProviderSharing(row, provider);
      wrap.appendChild(row);
      return button;
    });
    function syncProviders() {
      buttons.forEach(function (button) {
        var inert = busy && !button.classList.contains("is-busy");
        button.setAttribute("aria-disabled", inert ? "true" : "false");
      });
    }
    syncProviders();
    card.body.appendChild(wrap);
    card.body.appendChild(status);

    var error = new URLSearchParams(location.search).get("error");
    if (error && error !== "invalid-link") {
      status.textContent = PROVIDER_ERRORS[error] || PROVIDER_FAILED;
      status.className = "card-shell-status error";
    }
  }

  /* The one Stay logged in box: above the provider buttons when there are any, since it applies
     to them too, and otherwise in the email form. */
  function stayBox(config) {
    var label = el("label", "checkbox");
    var input = el("input");
    input.id = "stay";
    input.name = "stay";
    input.type = "checkbox";
    input.checked = kept ? kept.stay : config.staySignedInDefault === true;
    var duration = stayDuration(config.maxSigninCookieDurationMs);
    label.append(input, document.createTextNode(" Stay logged in on this device" + (duration ? " for " + duration : "")));
    return { label: label, input: input };
  }

  function renderNative(card, stayChoice, emailOnly) {
    // The form keeps id="login-form": tests/pages.test.ts asserts a guest's
    // GET /login contains it, and a page-guard test should not be rewritten
    // because a stylesheet changed.
    var form = el("form");
    form.id = "login-form";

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

    var stay = stayChoice.input;
    var stayLabel = stayChoice.label;

    /* One way in: an address with no account is emailed a link that creates it,
       so the card tells newcomers so instead of leading to Create Account. */
    var newHint = el("p", "card-shell-hint login-new-hint");
    // TWEAK215: its question on a line of its own; the provider buttons are named only when there are some.
    newHint.append(document.createTextNode("New to CrowdPoll.vote?"), document.createElement("br"));
    if (emailOnly) {
      newHint.append(document.createTextNode("Enter your email address and we will send you an email to create your account."));
    } else {
      // TWEAK219: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. "or enter …" on a line of its own.
      // TWEAK05: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
      // TWEAK06: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
      newHint.append(document.createTextNode("To Create an Account, use one of the provider buttons above."), document.createElement("br"),
        document.createTextNode("OR enter your email address and we will send you an email to create your account."));
    }

    // TWEAK05: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The action sits directly under the field,
    // above the hint; after a send the code entry joins it here, beside Send again.
    var sendSlot = el("div", "login-send");

    form.append(label, input, sendSlot, newHint);

    // TWEAK221: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The address's refusal ("invited
    // testers only") shows under the Email address field's line, not under the button; it is placed only while shown,
    // and goes when the address is edited or sent again.
    var fieldError = el("p", "card-shell-status error login-field-error");
    fieldError.setAttribute("role", "alert");
    function showFieldError(message) {
      fieldError.textContent = message;
      input.after(fieldError);
    }
    function hideFieldError() {
      fieldError.textContent = "";
      fieldError.remove();
    }
    input.addEventListener("input", hideFieldError);
    if (emailOnly) form.append(stayLabel);
    var homepage = window.CardShell.hiddenField(form);
    card.body.appendChild(form);

    /* LOGIN-VERIFICATION-CODE: the code entry, shown after a send (C8) and gone when the address is edited (C10). */
    var entry = null;

    function showEntry() {
      if (!entry) entry = window.CodeEntry.create({ onComplete: checkCode });
      else entry.clear();
      entry.hideError();
      // TWEAK05: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. In the slot under the Email address
      // input (after the TWEAK221 field error when it shows), before Send again.
      sendSlot.insertBefore(entry.element, sendSlot.firstChild);
      sendSlot.classList.add("has-code");
      newHint.hidden = true;
      action.button.textContent = SEND_AGAIN_LABEL;
      entry.focus();
    }

    function removeEntry() {
      if (!entry) return;
      entry.destroy();
      entry = null;
      sendSlot.classList.remove("has-code"); // TWEAK05
      newHint.hidden = false;
      action.button.textContent = SEND_LABEL;
      action.status.textContent = "";
      action.status.className = "card-shell-status";
    }

    /* C11: the code is checked as soon as it is whole. */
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
      if (message === null) {
        showFieldError((r.body && r.body.error) || NOT_LAUNCHED_MESSAGE);
        entry.clear();
        return;
      }
      entry.showError(message);
      entry.clear();
    }

    /* C12: a correct code for an address with no account opens the Create Account step in place of the card's body;
       a refusal there brings the code entry back with its message. */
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
    action = card.addAction(SEND_LABEL, function (status) { // TWEAK215; TWEAK05: into the slot under the field
      hideFieldError(); // TWEAK221
      return fetch("/api/auth/request-login-link", {
        method: "POST",
        headers: Object.assign({ "Content-Type": "application/json" }, checkHeaders()),
        body: JSON.stringify(window.CardShell.withSharedLink({ email: input.value, staySignedIn: stay.checked, homepage: homepage.value }))
      })
        .then(function (res) {
          return res.json().then(function (body) { return { res: res, body: body }; });
        })
        .then(function (r) {
          /* FR-032: the card stays and confirms. Navigating home on success
             would discard the only place this instruction can appear — the
             same defect R7 and R8 exist to fix elsewhere. C8: it shows the
             code entry and stays usable, as Send again (C9). */
          if (r.res.ok) {
            status.textContent = CODE_SENT;
            status.className = "card-shell-status";
            showEntry();
            return;
          }
          if (refused(r.body)) {
            kept = { email: input.value, stay: stay.checked };
            gated();
            return;
          }
          if (r.body.code === NOT_LAUNCHED_ERROR) { // TWEAK221: under the field
            status.textContent = "";
            status.className = "card-shell-status";
            showFieldError(r.body.error || NOT_LAUNCHED_MESSAGE);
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
    }, { into: sendSlot });

    if (emailOnly) window.CardShell.termsLine(card.body, "By logging in you agree to");

    // Submitting the form runs the same action, so Enter works in the field.
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      // Return on a phone keyboard: put the keyboard away so the outcome below can be seen.
      input.blur();
      action.button.click();
    });

    /* The action cannot be used until there is an address to send to. It is held
       unavailable while the field is empty, and becomes unavailable again if it is
       cleared, so a blank submission is not something the person can attempt and be
       refused for. When the email form is the only way in, the stay-logged-in choice
       is held with it; beside provider buttons it applies to them too. */
    function syncEnabled() {
      var hasAddress = input.value.trim().length > 0;
      action.setEnabled(hasAddress);
      if (!emailOnly) return;
      stay.disabled = !hasAddress;
      stayLabel.classList.toggle("is-disabled", !hasAddress);
    }
    if (kept) {
      input.value = kept.email;
      kept = null;
    }
    input.addEventListener("input", removeEntry); // C10
    input.addEventListener("input", syncEnabled);
    syncEnabled();
    if (restored !== null) {
      // C13: the state of C8, without a status message.
      input.value = restored;
      restored = null;
      syncEnabled();
      showEntry();
    }

    /* Android keyboard: the "Go" button sends an Enter key down the email input.
       Trigger the action only when the email is not empty (TWEAKS08). */
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && input.value.trim().length > 0 && !action.button.disabled) {
        e.preventDefault();
        action.button.click();
      }
    });

    /* FR-034: a notice arriving with the page rather than from an action goes
       to the status line of the action it concerns, or the first where it
       concerns none. /login?error=invalid-link concerns no action, and this
       card has only one status line. */
    var params = new URLSearchParams(location.search);
    if (params.get("error") === "invalid-link") {
      action.status.textContent =
        "That login link is no longer valid. Request a new one.";
      action.status.className = "card-shell-status error";
    } else if (params.get("error") === NOT_LAUNCHED_ERROR && emailOnly) {
      action.status.textContent = NOT_LAUNCHED_MESSAGE;
      action.status.className = "card-shell-status error";
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
