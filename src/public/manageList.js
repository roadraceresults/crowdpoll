// TWEAK200: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. manage.html's copy of adminList.js (Manage Your Polls for regular users);
// changed apart from it.
/**
 * admin.html logic: the view tabs (Newest, Awaiting Approval, Rejected, Search —
 * FIX010), the list of the view on screen as rows, each opening its poll's card,
 * and its periodic refresh, the shared actions-menu behaviour, and Create New Poll.
 */
(function () {
  "use strict";

  let openMenu = null;

  function closeMenu() {
    if (!openMenu) return;
    const { trigger, menu } = openMenu;
    menu.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    menu.classList.remove("actions-menu--flip-up", "actions-menu--flip-left");
    openMenu = null;
  }

  function positionMenu(trigger, menu) {
    const triggerRect = trigger.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();
    let left = triggerRect.right - menuRect.width;
    let top = triggerRect.bottom + 4;
    let flipUp = false;
    let flipLeft = false;
    if (top + menuRect.height > window.innerHeight) {
      top = triggerRect.top - 4 - menuRect.height;
      flipUp = true;
    }
    if (left < 0) {
      left = triggerRect.left;
      flipLeft = true;
    }
    menu.style.top = top + "px";
    menu.style.left = left + "px";
    menu.classList.toggle("actions-menu--flip-up", flipUp);
    menu.classList.toggle("actions-menu--flip-left", flipLeft);
  }

  function openMenuFor(trigger, menu) {
    if (openMenu && openMenu.menu !== menu) closeMenu();
    menu.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    positionMenu(trigger, menu);
    openMenu = { trigger, menu };
    const first = menu.querySelector('[role="menuitem"]');
    if (first) first.focus();
  }

  function toggleMenu(trigger, menu) {
    if (openMenu && openMenu.menu === menu) {
      closeMenu();
      trigger.focus();
    } else {
      openMenuFor(trigger, menu);
    }
  }

  function selectItem() {
    const trigger = openMenu && openMenu.trigger;
    closeMenu();
    if (trigger) trigger.focus();
  }

  document.addEventListener("click", (event) => {
    if (!openMenu) return;
    if (openMenu.menu.contains(event.target) || openMenu.trigger.contains(event.target)) return;
    closeMenu();
  });

  document.addEventListener("keydown", (event) => {
    if (!openMenu) return;
    if (event.key === "Escape") {
      event.preventDefault();
      const trigger = openMenu.trigger;
      closeMenu();
      trigger.focus();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const items = Array.from(openMenu.menu.querySelectorAll('[role="menuitem"]'));
    const currentIndex = items.indexOf(document.activeElement);
    if (currentIndex === -1) return;
    event.preventDefault();
    const delta = event.key === "ArrowDown" ? 1 : -1;
    items[(currentIndex + delta + items.length) % items.length].focus();
  });

  const controllers = new Map();
  let editingPid = null;

  function cardFor(pid) {
    const controller = controllers.get(pid);
    return controller ? controller.element : null;
  }

  function reportOnCard(poll, message) {
    const controller = controllers.get(poll.pid);
    if (controller) controller.showStatus(message);
  }

  function editingController() {
    return editingPid ? controllers.get(editingPid) : null;
  }

  async function actDuplicate(poll) {
    selectItem();
    const res = await fetch("/api/admin/polls/" + encodeURIComponent(poll.pid) + "/duplicate", { method: "POST" });
    if (!res.ok) {
      reportOnCard(poll, "Could not duplicate this poll.");
      return;
    }
    if (!dialogShows(poll.pid)) {
      loadList();
      return;
    }
    // On a phone the dialog closes and the copy's row, when the list being shown holds it, comes into view.
    const { pid } = await res.json().catch(() => ({}));
    closeResult();
    await loadList();
    const copy = pid ? resultRows.get(pid) : null;
    if (copy) copy.button.scrollIntoView({ block: "nearest" });
  }

  // The card copies the link itself (adminCard.js copyPollLink); this only closes the menu.
  function actCopyLink() {
    selectItem();
  }

  async function actRescreen(poll) {
    selectItem();
    const res = await fetch("/api/admin/polls/" + encodeURIComponent(poll.pid) + "/rescreen", { method: "POST" });
    if (res.ok) loadList();
    else reportOnCard(poll, "Could not re-attempt screening for this poll.");
  }

  // TWEAK208: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The deletion is confirmed in the
  // application's own dialog (discardDialog.js), as the page's other confirmations are, not the browser's.
  function askToDeletePoll(poll) {
    return window.DiscardDialog.ask({
      headline: "Delete this poll?",
      subtitle: (poll.title || "").trim() || "(untitled)",
      text: "This poll will be deleted. This cannot be undone.",
      actions: [
        { label: "Cancel", value: false, className: "modal-keep" },
        { label: "Delete this poll", value: true, className: "modal-discard" } // TWEAK296: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
      ],
      escapeValue: false,
      backdropValue: false
    });
  }

  // TWEAK332: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Why a poll cannot be deleted, and what to do first;
  // the server's rule is canDelete (INITIALIZED, REJECTED, ARCHIVED).
  function whyNoDelete(poll) {
    const title = (poll.title || "").trim() || "(untitled)";
    const endThenHide = 'First, you must "End voting" and then "Hide poll".';
    switch (poll.pollState) {
      case "OPEN": return title + " is Live and can not be deleted. " + endThenHide;
      case "WAITING TO OPEN": return title + " is waiting for voting to start and can not be deleted. " + endThenHide;
      case "CLOSED": return title + ' has ended voting and can not be deleted. First, you must "Hide poll".';
      case "AWAITING APPROVAL":
        return title + ' is being approved and can not be deleted. Once it is approved, you must "End voting" and then "Hide poll".';
      case "EDITING": return title + " is being edited and can not be deleted. First, finish or cancel the editing.";
      default: return title + " can not be deleted now.";
    }
  }

  function explainNoDelete(poll) {
    return window.DiscardDialog.ask({
      headline: "This poll can not be deleted", // TWEAK20: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
      text: whyNoDelete(poll),
      actions: [{ label: "OK", value: false, className: "modal-keep" }],
      escapeValue: false,
      backdropValue: false
    });
  }

  async function actDelete(poll) {
    selectItem();
    if (!poll.canDelete) { // TWEAK332
      await explainNoDelete(poll);
      return;
    }
    if (!(await askToDeletePoll(poll))) return;
    const res = await fetch("/api/admin/polls/" + encodeURIComponent(poll.pid), { method: "DELETE" });
    if (!res.ok) {
      reportOnCard(poll, "Could not delete this poll.");
      return;
    }
    if (openPid === poll.pid) closeResult();
    await loadList();
    window.AdminCard.snackbar("Poll deleted.");
  }

  // TWEAK209: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Archiving is confirmed in the same
  // dialog as deleting (TWEAK208), not the browser's.
  function askToArchivePoll(poll) {
    return window.DiscardDialog.ask({
      // TWEAK255: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
      headline: "Hide this poll?",
      subtitle: (poll.title || "").trim() || "(untitled)",
      text: "Confirm that you want to hide this poll.", // TWEAK18: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
      actions: [
        { label: "Cancel", value: false, className: "modal-keep" },
        { label: "Hide poll", value: true, className: "modal-discard" } // TWEAK296: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
      ],
      escapeValue: false,
      backdropValue: false
    });
  }

  async function actArchive(poll) {
    selectItem();
    if (!(await askToArchivePoll(poll))) return;
    await changeState(poll, "ARCHIVED", null, { closeCard: true });
  }

  // `closeCard`: the phone dialog showing the poll closes once the change is made (the actions menu's archive).
  async function changeState(poll, target, button, { closeCard = false } = {}) {
    if (target === "ARCHIVED" && button && !(await askToArchivePoll(poll))) return; // TWEAK209
    if (button) button.disabled = true;
    const res = await fetch("/api/admin/polls/" + encodeURIComponent(poll.pid), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pollState: target, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone })
    });
    if (res.ok) {
      if (closeCard && dialogShows(poll.pid)) closeResult();
      loadList();
      return;
    }
    const body = await res.json().catch(() => ({}));
    reportOnCard(poll, body.error || "Could not change this poll's state.");
    if (button) button.disabled = false;
  }

  /* Create and the other views are held while a card is being edited: the draft
     lives in that card's DOM, which a view change would replace. */
  const HELD_TITLE = "Finish editing the open poll first";
  const CANCEL_TITLE = "Cancel editing";

  function refreshCreateButton() {
    const editing = editingPid !== null;
    const createBtn = document.getElementById("createPollBtn");
    if (createBtn) createBtn.disabled = editing;
    document.querySelectorAll("#adminTabBar .tab").forEach((btn) => {
      const held = editing && btn.dataset.tab !== activeTab;
      btn.disabled = held;
      btn.title = held ? HELD_TITLE : "";
    });
    for (const result of resultRows.values()) holdResult(result, editing);
    document.querySelectorAll("#adminSearchForm .admin-search-btn, #adminSearchForm .admin-search-clear").forEach((btn) => {
      btn.disabled = editing;
      btn.title = editing ? HELD_TITLE : "";
    });
  }

  const deps = {
    now: () => Date.now(),
    isLatched: () => editingPid !== null,
    onEditStart: (pid) => {
      editingPid = pid;
      refreshCreateButton();
      redrawIdleCards();
    },
    onEditEnd: (pid) => {
      if (editingPid === pid) editingPid = null;
      refreshCreateButton();
      redrawIdleCards();
    },
    refresh: finishCard,
    onDuplicate: actDuplicate,
    onCopyLink: actCopyLink,
    onRescreen: actRescreen,
    onDelete: actDelete,
    onArchive: actArchive,
    onState: (poll, target, button) => changeState(poll, target, button),
    onMenuToggle: toggleMenu,
    onClose: (poll) => closeFromCard(poll.pid), // TWEAK01: See specs/20261207-140613-POLL-CARD-MODAL for details.
    onStepChange: rowToTop // TWEAK295: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  };

  // Save, Go Live and Cancel end here. On a phone the dialog closes, and the poll's row is brought into view and
  // focused, with the server's message in the snackbar; elsewhere the card stays open with the message on it.
  async function finishCard(options = {}) {
    const pid = options.focusPid;
    if (!pid || !dialogShows(pid)) {
      await loadList(options);
      return;
    }
    closeResult();
    await loadList();
    const result = resultRows.get(pid);
    if (result && result.button.isConnected) {
      result.button.scrollIntoView({ block: "nearest" });
      result.button.focus({ preventScroll: true });
    }
    if (options.message) window.AdminCard.snackbar(options.message);
  }

  function redrawIdleCards() {
    for (const controller of controllers.values()) {
      if (!controller.isEditing()) controller.update(controller.poll);
    }
  }

  // Reconcile the list in place instead of replaceChildren(): detaching a card
  // blurs whatever is focused inside it, which would kick the admin out of the
  // field they are typing in on every refresh tick while a card is in Edit mode.
  // Cards already in position are left alone; if the editing card still has to
  // move, focus (and the caret) is put back where it was.
  function syncChildren(container, nextOrder) {
    const active = document.activeElement;
    const caret = active && "selectionStart" in active
      ? { start: active.selectionStart, end: active.selectionEnd, dir: active.selectionDirection }
      : null;

    for (const child of Array.from(container.children)) {
      if (!nextOrder.includes(child)) child.remove();
    }
    nextOrder.forEach((node, i) => {
      if (container.children[i] !== node) container.insertBefore(node, container.children[i] || null);
    });

    if (active && container.contains(active) && document.activeElement !== active) {
      active.focus({ preventScroll: true });
      if (caret && caret.start !== null) {
        try { active.setSelectionRange(caret.start, caret.end, caret.dir || "none"); } catch { /* non-text input */ }
      }
    }
  }

  /* Disclosure pattern: https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/ */
  const resultRows = new Map();
  let openPid = null;
  const RESULT_HEADING = ["title", "subtitle"];
  const RESULT_FACTS = ["state", "visibility", "creator", "voters"]; // TWEAK307: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.

  function resultTitle(poll) {
    return (poll.title || "").trim() || "(untitled)";
  }

  function resultVisibility(poll) {
    // TWEAK273: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
    if (poll.pollVisibility !== "Private Poll") return "Everyone on CrowdPoll";
    return poll.pollSharingMode === "Invitation Only" ? "Invitation only" : "Shared link";
  }

  function resultCreated(poll) {
    if (!poll.createdAt) return "";
    return new Date(poll.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  }

  // TWEAK306: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Only the user's own polls are listed.
  function resultCreator(poll) {
    const created = resultCreated(poll);
    return created && "Created on " + created;
  }

  function resultVoters(poll) {
    const count = Number(poll.voteCount) || 0;
    return count.toLocaleString() + (count === 1 ? " voter" : " voters");
  }

  function resultChevron() {
    const SVG = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("class", "admin-result-chevron");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const path = document.createElementNS(SVG, "path");
    path.setAttribute("d", "m6 9 6 6 6-6");
    svg.appendChild(path);
    return svg;
  }

  function svgShape(name, attributes) {
    const shape = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const key of Object.keys(attributes)) shape.setAttribute(key, attributes[key]);
    return shape;
  }

  function resultOpenLink(poll) {
    const link = document.createElement("a");
    link.className = "admin-result-open";
    link.href = "/?PID=" + encodeURIComponent(poll.pid);
    link.dataset.tooltip = "View Poll";
    const svg = svgShape("svg", { viewBox: "0 0 46 46", "aria-hidden": "true", focusable: "false" });
    const mark = svgShape("g", { class: "admin-result-open-mark", transform: "translate(6.75 8.75)" });
    mark.append(
      svgShape("path", { d: "M4.5 1H31.5V27.5H14V25H29V5.5H7V15H4.5Z" }),
      svgShape("rect", { x: "9", y: "8", width: "18", height: "3" }),
      svgShape("path", { d: "M9 13H24V16H14V15H9Z" }),
      svgShape("rect", { x: "15", y: "18", width: "7", height: "3" }),
      svgShape("path", { d: "M4 16H13V25H10.5V18.4H4Z" }),
      svgShape("path", { class: "admin-result-open-stroke", d: "M11.5 17.5L2.3 26.7" })
    );
    svg.append(svgShape("circle", { class: "admin-result-open-disc", cx: "23", cy: "23", r: "23" }), mark);
    link.appendChild(svg);
    return link;
  }

  function paintOpenLink(result) {
    if (result.poll.canWatch !== true) {
      if (result.link) result.link.remove();
      result.link = null;
      return;
    }
    if (!result.link) {
      result.link = resultOpenLink(result.poll);
      result.element.insertBefore(result.link, result.button);
    }
    const label = "View Poll: " + resultTitle(result.poll);
    if (result.link.getAttribute("aria-label") !== label) result.link.setAttribute("aria-label", label);
  }

  function holdResult(result, editing) {
    const edited = editing && result.poll.pid === editingPid;
    const held = editing && !edited;
    result.button.disabled = held;
    const title = held ? HELD_TITLE : edited ? CANCEL_TITLE : resultTitle(result.poll);
    if (result.shownTitle !== title) {
      result.shownTitle = title;
      result.button.title = title;
    }
  }

  function paintResult(result) {
    const texts = {
      title: resultTitle(result.poll),
      subtitle: (result.poll.subtitle || "").trim(),
      visibility: resultVisibility(result.poll),
      state: window.AdminCard.rowStateWords(result.poll), // TWEAK253, TWEAK270: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. TWEAK17: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
      creator: resultCreator(result.poll),
      voters: resultVoters(result.poll)
    };
    for (const name of Object.keys(texts)) {
      if (result.cells[name].textContent !== texts[name]) result.cells[name].textContent = texts[name];
    }
    paintOpenLink(result);
    holdResult(result, editingPid !== null);
    if (onPhone()) result.button.setAttribute("aria-haspopup", "dialog");
    else result.button.removeAttribute("aria-haspopup");
  }

  function resultCells(className, names, cells) {
    const group = document.createElement("span");
    group.className = className;
    for (const name of names) {
      cells[name] = document.createElement("span");
      cells[name].className = "admin-result-" + name;
      group.appendChild(cells[name]);
    }
    return group;
  }

  function createResult(poll) {
    const element = document.createElement("div");
    element.className = "admin-result";
    element.dataset.pid = poll.pid;
    const panel = document.createElement("div");
    panel.className = "admin-result-panel";
    panel.id = "admin-result-panel-" + poll.pid;
    panel.hidden = true;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "admin-result-row";
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-controls", panel.id);
    const cells = {};
    const main = document.createElement("span");
    main.className = "admin-result-main";
    main.append(
      resultCells("admin-result-heading", RESULT_HEADING, cells),
      resultCells("admin-result-facts", RESULT_FACTS, cells)
    );
    button.append(main, resultChevron());
    button.addEventListener("click", () => toggleResult(poll.pid));
    element.append(button, panel);
    const result = { element, button, panel, cells, poll, link: null, shownTitle: null };
    paintResult(result);
    return result;
  }

  /* On a phone the open card is shown in a dialog under the header (cardDialog.js) instead of its row's panel. */
  const phoneQuery = typeof window.matchMedia === "function" ? window.matchMedia("(max-width: 640px)") : null;

  function onPhone() {
    return Boolean(window.CardDialog && phoneQuery && phoneQuery.matches);
  }

  function dialogShows(pid) {
    const controller = controllers.get(pid);
    return Boolean(controller && window.CardDialog && window.CardDialog.shows(controller.element));
  }

  // A tap outside the dialog, Escape or Back: an open actions menu closes alone; a card being edited cancels as its
  // Cancel does (asking first when there are changes, then closing through finishCard); any other card closes.
  async function dismissOpenCard() {
    if (openMenu) {
      closeMenu();
      return;
    }
    const controller = openPid === null ? null : controllers.get(openPid);
    if (controller && controller.isEditing()) {
      await controller.requestCancel();
      return;
    }
    closeResult();
  }

  function showInPanel(result, controller) {
    result.panel.appendChild(controller.element);
    result.panel.hidden = false;
    result.button.setAttribute("aria-expanded", "true");
    result.element.classList.add("admin-result--open");
  }

  function showInDialog(result, controller) {
    result.panel.hidden = true;
    result.button.removeAttribute("aria-expanded");
    result.element.classList.add("admin-result--open");
    window.CardDialog.open(controller.element, {
      pid: result.poll.pid,
      labelledBy: "card-title-" + result.poll.pid,
      label: resultTitle(result.poll),
      returnFocus: result.button,
      onDismiss: dismissOpenCard
    });
  }

  // Crossing the phone width moves an open card between the dialog and its row's panel, as it is (face, step, edits).
  function followPhoneWidth() {
    for (const result of resultRows.values()) paintResult(result);
    if (openPid === null) return;
    const result = resultRows.get(openPid);
    const controller = controllers.get(openPid);
    if (!result || !controller) return;
    if (onPhone()) {
      if (!dialogShows(openPid)) showInDialog(result, controller);
    } else if (dialogShows(openPid)) {
      window.CardDialog.close();
      showInPanel(result, controller);
    }
  }

  function closeResult() {
    if (openPid === null) return;
    const controller = controllers.get(openPid);
    if (controller) {
      const inDialog = dialogShows(openPid);
      controller.element.remove();
      if (inDialog) window.CardDialog.close();
      if (!controller.hasSavedProgress()) controllers.delete(openPid);
    }
    const result = resultRows.get(openPid);
    if (result) {
      result.panel.hidden = true;
      result.button.setAttribute("aria-expanded", "false");
      result.element.classList.remove("admin-result--open");
    }
    openPid = null;
  }

  function closeFromCard(pid) {
    closeMenu();
    if (openPid !== pid) return;
    closeResult();
    const result = resultRows.get(pid);
    if (result && result.button.isConnected) result.button.focus({ preventScroll: true });
  }

  function openResult(pid) {
    const result = resultRows.get(pid);
    if (!result) return;
    if (openPid !== pid) closeResult();
    let controller = controllers.get(pid);
    if (!controller) {
      controller = window.AdminCard.create(result.poll, deps);
      controller.poll = result.poll;
      controllers.set(pid, controller);
    }
    openPid = pid;
    if (onPhone()) showInDialog(result, controller);
    else showInPanel(result, controller);
  }

  // TWEAK248: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The fixed head's height, which the rows'
  // scroll margin adds to the site's bars so a row scrolled to the top shows below it.
  function followHeadHeight() {
    const head = document.getElementById("adminHead");
    if (!head || typeof ResizeObserver !== "function") return;
    const publish = () => document.documentElement.style.setProperty("--admin-head-height", head.offsetHeight + "px");
    new ResizeObserver(publish).observe(head);
    publish();
  }

  // TWEAK295: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The editing poll's row back at the top, under the
  // page's head (its scroll margin), as when its editing started.
  function rowToTop(pid) {
    if (window.CardDialog && window.CardDialog.isOpen()) return; // the row is behind the dialog
    const result = resultRows.get(pid);
    if (!result) return;
    const row = result.button;
    makeRoomFor(window.scrollY + row.getBoundingClientRect().top - (parseFloat(getComputedStyle(row).scrollMarginTop) || 0));
    row.scrollIntoView({ block: "start" });
  }

  function revealRow(row) {
    const box = row.getBoundingClientRect();
    const chromeBottom = parseFloat(getComputedStyle(row).scrollMarginTop) || 0;
    if (box.top < chromeBottom || box.bottom > window.innerHeight) row.scrollIntoView({ block: "start" });
  }

  async function cancelFromRow(pid) {
    const controller = controllers.get(pid);
    if (!controller || !(await controller.requestCancel())) return;
    if (openPid === pid) closeResult();
    const result = resultRows.get(pid);
    if (result && result.button.isConnected) result.button.focus();
  }

  // TWEAK262: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Blank room after the list, just enough for
  // the page to scroll to y, so a row near the list's end still reaches the top and stays there when it closes.
  let listRoom = null;
  function makeRoomFor(y) {
    const list = document.getElementById("pollList");
    if (!list) return;
    if (!listRoom) {
      listRoom = document.createElement("div");
      listRoom.className = "admin-list-room";
      listRoom.setAttribute("aria-hidden", "true");
    }
    if (list.nextElementSibling !== listRoom) list.after(listRoom);
    const reach = Math.max(0, document.documentElement.scrollHeight - listRoom.offsetHeight - window.innerHeight);
    listRoom.style.height = Math.max(0, Math.ceil(y - reach)) + "px";
  }

  function toggleResult(pid) {
    if (editingPid !== null) {
      if (pid === editingPid) void cancelFromRow(pid);
      return;
    }
    if (openPid === pid) {
      const stay = window.scrollY;
      closeResult();
      makeRoomFor(stay);
      return;
    }
    openResult(pid);
    if (dialogShows(pid)) return;
    const row = resultRows.get(pid).button;
    makeRoomFor(window.scrollY + row.getBoundingClientRect().top - (parseFloat(getComputedStyle(row).scrollMarginTop) || 0));
    // TWEAK242: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. A row opened by a click or tap always moves to
    // the top, just under the Tab Bar (its scroll-margin-top), or as far as the page scrolls, so its card shows.
    row.scrollIntoView({ block: "start" });
  }

  function forgetResults() {
    resultRows.clear();
    openPid = null;
  }

  function updateOpenCard(poll) {
    const controller = controllers.get(poll.pid);
    if (!controller || controller.isEditing()) return;
    controller.poll = poll;
    controller.update(poll);
  }

  // The result of the poll being edited stays where it is when the search stops returning it.
  function keepEditingResult(container, nextOrder) {
    const result = resultRows.get(editingPid);
    const index = Array.prototype.indexOf.call(container.children, result.element);
    nextOrder.splice(Math.min(Math.max(index, 0), nextOrder.length), 0, result.element);
  }

  function resultElements(container, polls) {
    const nextOrder = [];
    const seen = new Set();
    for (const poll of polls) {
      seen.add(poll.pid);
      let result = resultRows.get(poll.pid);
      if (result) {
        result.poll = poll;
        paintResult(result);
      } else {
        result = createResult(poll);
        resultRows.set(poll.pid, result);
      }
      if (poll.pid === openPid) updateOpenCard(poll);
      nextOrder.push(result.element);
    }
    for (const pid of [...resultRows.keys()]) {
      if (seen.has(pid)) continue;
      if (pid === editingPid) {
        keepEditingResult(container, nextOrder);
        continue;
      }
      if (pid === openPid) closeResult();
      resultRows.delete(pid);
    }
    return nextOrder;
  }

  /*
    017: the structured search narrows the list to the polls matching every filled-in
    control; the list keeps its own periodic refresh, which re-runs the active search.
    Dates are sent with the administrator's zone so a calendar day means their day.
  */
  let activeSearch = null;

  function readSearchForm(form) {
    const params = new URLSearchParams();
    const data = new FormData(form);
    for (const name of ["q", "state", "visibility", "choiceMode", "voteMutability", "lineGraphEnabled", "customColors", "createdBy"]) {
      const value = String(data.get(name) || "").trim();
      if (value) params.set(name, value);
    }
    let anyDate = false;
    for (const name of ["createdAt", "startAt", "endAt"]) {
      const day = String(data.get(name) || "").trim();
      if (!day) continue;
      anyDate = true;
      params.set(name, String(data.get(name + "Op") || "eq") + ":" + day);
    }
    if (anyDate) params.set("tz", Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
    for (const name of ["voteCount", "invitedVoterCount", "bannedVoterCount"]) {
      const n = String(data.get(name) || "").trim();
      if (n !== "") params.set(name, String(data.get(name + "Op") || "gte") + ":" + n);
    }
    return [...params.keys()].length > 0 ? params : null;
  }

  /*
    FIX010: the views. Each has its own request and its own empty and cut-off
    messages; the list on screen is always the active view's. The Search view
    asks nothing until a search has been submitted.
  */
  const TAB_KEY = "admin:tab";
  // TWEAK179: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. A card's Edit link opens this page on its
  // poll (`?PID=<pid>`, with `&edit=1` to start editing it); the list then always includes that poll.
  const linkParams = new URLSearchParams(window.location.search);
  const linkedPid = linkParams.get("PID") || null;
  const linkedEdit = linkedPid !== null && linkParams.get("edit") === "1";
  const newestUrl = () => "/api/admin/polls" + (linkedPid ? "?" + new URLSearchParams({ pid: linkedPid }).toString() : "");
  const VIEWS = {
    newest: {
      url: newestUrl,
      empty: "No polls yet.",
      cutOff: (n) => "Only the newest " + n + " polls are shown. Use Search to find others."
    },
    awaiting: {
      url: () => "/api/admin/polls/search?" + new URLSearchParams({ state: "AWAITING APPROVAL" }).toString(),
      empty: "No polls are awaiting approval.",
      cutOff: (n) => "Only the newest " + n + " polls awaiting approval are shown."
    },
    rejected: {
      url: () => "/api/admin/polls/search?" + new URLSearchParams({ state: "REJECTED" }).toString(),
      empty: "No rejected polls.",
      cutOff: (n) => "Only the newest " + n + " rejected polls are shown."
    },
    search: {
      url: () => (activeSearch ? "/api/admin/polls/search?" + activeSearch.toString() : null),
      empty: "No polls match.",
      count: (n) => (n === 1 ? "1 poll matches." : n + " polls match."),
      cutOff: () => "More polls match than are shown. Narrow the search."
    }
  };
  const CREATOR_VIEW = {
    url: newestUrl,
    empty: "You have not created any polls yet.",
    cutOff: (n) => "Only your newest " + n + " polls are shown."
  };
  let activeTab = "newest";
  try {
    const remembered = sessionStorage.getItem(TAB_KEY);
    if (remembered && VIEWS[remembered]) activeTab = remembered;
  } catch {
    // storage unavailable: the page opens on Newest
  }
  if (linkedPid) activeTab = "newest";

  function listUrl() {
    return VIEWS[activeTab].url();
  }

  function paintTabs() {
    document.querySelectorAll("#adminTabBar .tab").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === activeTab);
    });
    paintSearchPanel();
    refreshCreateButton();
  }

  /*
    The search panel shows only in the Search view and can be collapsed by hand. It collapses by
    itself after a search the user ran has put results on screen, and stays open when nothing
    matched or the search failed so the filters can be changed. Collapsing is in memory only.
  */
  let searchCollapsed = false;

  function paintSearchPanel() {
    const form = document.getElementById("adminSearchForm");
    const toggle = document.getElementById("adminSearchToggle");
    if (!form || !toggle) return;
    const inSearch = activeTab === "search";
    form.hidden = !inSearch;
    toggle.parentElement.hidden = !inSearch;
    form.toggleAttribute("data-collapsed", searchCollapsed);
    toggle.setAttribute("aria-expanded", String(!searchCollapsed));
    toggle.firstElementChild.textContent = searchCollapsed ? "Expand search" : "Collapse search"; // TWEAK296: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  }

  function setSearchCollapsed(collapsed) {
    searchCollapsed = collapsed;
    paintSearchPanel();
  }

  async function selectTab(name) {
    if (!VIEWS[name]) return;
    if (editingPid !== null && name !== activeTab) return;
    activeTab = name;
    try {
      sessionStorage.setItem(TAB_KEY, name);
    } catch {
      // not remembered, nothing else changes
    }
    paintTabs();
    showSearchNotice("");
    await loadList({ fresh: true });
  }

  function showSearchNotice(text) {
    const notice = document.getElementById("adminSearchNotice");
    if (!notice) return;
    notice.textContent = text;
    notice.hidden = !text;
  }

  // Forgets the cards of polls not in the view, except the one being edited and any
  // that holds a new poll's saved wizard progress, which must survive a view switch.
  function dropControllers(seen) {
    for (const [pid, controller] of [...controllers]) {
      if (!seen.has(pid) && pid !== editingPid && !controller.hasSavedProgress()) controllers.delete(pid);
    }
  }

  function emptyList() {
    if (editingPid !== null) return;
    forgetResults();
    makeRoomFor(0);
    dropControllers(new Set());
    syncChildren(document.getElementById("pollList"), []);
  }

  function noticeFor(view, count, truncated) {
    if (truncated) return view.cutOff(count);
    if (count === 0) return view.empty;
    return view.count ? view.count(count) : "";
  }

  // `fresh` is a search the administrator ran (Search, Clear, a view tab): only then may a
  // result be closed, or a single result opened, without a click on its row.
  async function loadList({ preserve = false, focusPid = null, message = "", fresh = false } = {}) {
    const menuPid = preserve && openMenu ? openMenu.trigger.closest(".poll-admin-card")?.dataset.pid : null;
    const scrollY = window.scrollY;
    if (!preserve) closeMenu();

    const inSearch = activeTab === "search";
    const view = VIEWS[activeTab];
    const url = view.url();
    if (!url) {
      // The Search view before a search: an empty list and no message.
      emptyList();
      showSearchNotice("");
      return;
    }
    const res = await fetch(url);
    if (!res.ok) {
      if (inSearch) {
        const body = await res.json().catch(() => ({}));
        showSearchNotice(body.error || "The search could not be run.");
        if (fresh) emptyList();
      }
      return;
    }
    const { polls, truncated } = await res.json();
    // FIX009/FIX010: every view is capped; it says so, and says when it is empty.
    showSearchNotice(noticeFor(view, polls.length, truncated));
    // SC-012 scale measurement: how many polls each refresh brings down.
    console.log(`[adminList] /admin received ${polls.length} polls`);

    const container = document.getElementById("pollList");
    if (fresh && editingPid === null) closeResult();
    syncChildren(container, resultElements(container, polls));
    dropControllers(new Set(openPid === null ? [] : [openPid]));
    if (fresh && editingPid === null && polls.length === 1 && !onPhone()) openResult(polls[0].pid);

    if (focusPid) {
      const controller = controllers.get(focusPid);
      if (controller) {
        if (message) controller.showStatus(message);
        controller.focusSummary();
      }
    }

    if (menuPid) {
      // A menu whose trigger survived the redraw (an invitee row's) is still open.
      const kept = openMenu && openMenu.trigger.isConnected;
      const trigger = kept ? null : cardFor(menuPid)?.querySelector(".actions-menu-trigger");
      if (trigger) trigger.click();
      window.scrollTo(0, scrollY);
    }
  }

  async function loadRuntimeConfig() {
    let intervalMs = 5000;
    try {
      const res = await fetch("/api/config");
      if (res.ok) {
        const cfg = await res.json();
        window.AdminCard.setRuntimeConfig(cfg);
        intervalMs = cfg.pollAdminPageRefreshIntervalMs || intervalMs;
      }
    } catch {
      // Fall back to the documented defaults rather than not refreshing at all.
    }
    return intervalMs;
  }

  // 025 FIX10: every link that stays on the site (the back arrow, the banner, the
  // header and avatar menu links) asks with the in-page dialog; beforeunload is
  // left for what a page cannot intercept (reload, closing the tab, a typed address).
  function guardNavigation() {
    document.addEventListener("click", async (event) => {
      const link = event.target.closest && event.target.closest("a[href]");
      if (!link || event.defaultPrevented || event.button !== 0) return;
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (link.target && link.target !== "_self") return;
      if (link.getAttribute("href").startsWith("#")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      const backLink = link.classList.contains("admin-back-link");
      const controller = editingController();
      if (!controller && !backLink) return;
      event.preventDefault();
      if (controller && controller.isDirty() && !(await controller.confirmDiscard())) return;
      const leave = () => {
        if (backLink && window.SiteBack) window.SiteBack.leave(url.href);
        else window.location.assign(url.href);
      };
      if (controller) controller.releaseSession().then(leave);
      else leave();
    });
  }

  async function isAdministrator() {
    try {
      const res = await fetch("/api/me");
      if (!res.ok) return false;
      return (await res.json())?.isAdmin === true;
    } catch {
      return false;
    }
  }

  // A poll creator who is not an administrator gets one list, their own polls, and
  // neither the views nor the search form, which the server refuses them anyway.
  function becomeCreatorView() {
    document.getElementById("adminTabBar")?.remove();
    document.getElementById("adminSearchForm")?.remove();
    document.getElementById("adminSearchToggle")?.parentElement.remove();
    VIEWS.newest = CREATOR_VIEW;
    activeTab = "newest";
  }

  // TWEAK179: the linked poll opened and scrolled to; with `&edit=1`, its editing started as a click on its summary
  // starts it (a refusal shows the server's reason on the card). The address drops `edit`, so a reload does not start
  // a second edit.
  function openLinkedPoll() {
    if (linkedEdit) {
      const url = new URL(window.location.href);
      url.searchParams.delete("edit");
      history.replaceState(history.state, "", url.href);
    }
    const result = resultRows.get(linkedPid);
    if (!result) return;
    openResult(linkedPid);
    if (!dialogShows(linkedPid)) revealRow(result.button);
    const controller = controllers.get(linkedPid);
    if (linkedEdit && editingPid === null && controller) void controller.openWizard();
  }

  function startAutoRefresh(intervalMs) {
    setInterval(() => void loadList({ preserve: true }), intervalMs);
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const intervalMs = await loadRuntimeConfig();
    if (!(await isAdministrator())) becomeCreatorView();
    paintTabs();
    followHeadHeight();
    await loadList({ fresh: true });
    if (linkedPid) openLinkedPoll();
    guardNavigation();
    phoneQuery?.addEventListener?.("change", followPhoneWidth);
    startAutoRefresh(intervalMs);
    document.getElementById("adminTabBar")?.addEventListener("click", (event) => {
      const btn = event.target.closest(".tab");
      if (!btn || btn.disabled) return;
      if (btn.dataset.tab === "search") setSearchCollapsed(false);
      void selectTab(btn.dataset.tab);
    });
    window.M3Ripple?.add("#pollList .admin-result-row");
    const searchForm = document.getElementById("adminSearchForm");
    if (searchForm) {
      window.M3Ripple?.add("#adminSearchForm .admin-search-btn, #adminSearchForm .admin-search-clear, #adminSearchToggle");
      document.getElementById("adminSearchToggle").addEventListener("click", () => setSearchCollapsed(!searchCollapsed));
      searchForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (editingPid !== null) return;
        activeSearch = readSearchForm(searchForm);
        await selectTab("search");
        if (document.querySelector("#pollList .admin-result")) setSearchCollapsed(true);
      });
      searchForm.querySelectorAll(".admin-search-clear").forEach((clear) => {
        clear.addEventListener("click", () => {
          if (editingPid !== null) return;
          searchForm.reset();
          activeSearch = null;
          setSearchCollapsed(false);
          void selectTab("search");
        });
      });
    }
    // Create New Poll works from any view: the new poll is the newest, so the page
    // moves to Newest, where its row is opened, scrolled into view, and its card opened for editing.
    document.getElementById("createPollBtn")?.addEventListener("click", async () => {
      if (editingPid !== null) return;
      const res = await fetch("/api/admin/polls", { method: "POST" });
      if (!res.ok) return;
      const { pid } = await res.json();
      await selectTab("newest");
      const result = resultRows.get(pid);
      if (!result) return;
      openResult(pid);
      if (!dialogShows(pid)) revealRow(result.button);
      controllers.get(pid).openWizard();
    });
  });
})();
