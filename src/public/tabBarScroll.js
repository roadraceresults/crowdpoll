(function () {
  "use strict";

  const DRAG_START_PX = 5;

  const tabBar = document.getElementById("tabBar");
  const menuButton = document.getElementById("tabMenuBtn");
  const menu = document.getElementById("tabMenu");
  if (!tabBar || !menuButton || !menu) return;
  const openers = [menuButton, document.getElementById("tabMoreBtn")].filter(Boolean);
  let opener = menuButton;

  const phoneWidth = window.matchMedia ? window.matchMedia("(max-width: 900px)") : null;

  function maxScroll() {
    return Math.max(0, tabBar.scrollWidth - tabBar.clientWidth);
  }

  function clampScroll(value) {
    return Math.min(maxScroll(), Math.max(0, value));
  }

  let dragStartX = 0;
  let dragStartScroll = 0;
  let dragPending = false;
  let dragging = false;
  let swallowDragClick = false;
  let wheelTarget = null;

  function beginDrag(event) {
    wheelTarget = null;
    if (event.pointerType === "touch" || event.button) return;
    dragPending = true;
    dragging = false;
    dragStartX = event.clientX;
    dragStartScroll = tabBar.scrollLeft;
  }

  function moveDrag(event) {
    if (!dragPending) return;
    const distance = event.clientX - dragStartX;
    if (!dragging && Math.abs(distance) > DRAG_START_PX) {
      dragging = true;
      tabBar.classList.add("is-dragging");
    }
    if (dragging) tabBar.scrollLeft = clampScroll(dragStartScroll - distance);
  }

  function endDrag() {
    if (!dragPending) return;
    dragPending = false;
    tabBar.classList.remove("is-dragging");
    if (!dragging) return;
    dragging = false;
    swallowDragClick = true;
    setTimeout(() => {
      swallowDragClick = false;
    }, 0);
  }

  function swallowClickAfterDrag(event) {
    if (!swallowDragClick) return;
    event.stopImmediatePropagation();
    event.preventDefault();
  }

  function scrollByWheel(event) {
    if (!phoneWidth || !phoneWidth.matches || event.deltaY === 0 || event.deltaX !== 0) return;
    const from = wheelTarget === null ? tabBar.scrollLeft : wheelTarget;
    const target = clampScroll(from + event.deltaY);
    if (target === from) return;
    event.preventDefault();
    wheelTarget = target;
    tabBar.scrollLeft = target;
  }

  function forgetWheelTarget() {
    wheelTarget = null;
  }

  function findTab(name) {
    return tabBar.querySelector('.tab[data-tab="' + name + '"]');
  }

  const REFRESH_GLYPH = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>';

  function menuDivider() {
    const line = document.createElement("div");
    line.className = "tab-menu-divider";
    line.setAttribute("role", "separator");
    return line;
  }

  // TWEAK161: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details
  const CLOSE_GLYPH = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  function actionButton(action, label, glyph) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tab-menu-action";
    button.dataset.action = action;
    button.setAttribute("role", "menuitem");
    button.setAttribute("aria-label", label);
    button.title = label;
    button.innerHTML = glyph;
    return button;
  }

  // A row of icon buttons above the tabs: the Tab Bar's Refresh, which it presses, on the left; Close on the right.
  function menuActions() {
    const row = document.createElement("div");
    row.className = "tab-menu-actions";
    const refresh = document.getElementById("refreshBtn");
    if (refresh) {
      const button = actionButton("refresh", "Refresh", REFRESH_GLYPH);
      button.title = refresh.title || "Refresh";
      if (refresh.getAttribute("aria-disabled") === "true" || refresh.disabled) button.setAttribute("aria-disabled", "true");
      row.appendChild(button);
    }
    row.appendChild(actionButton("close", "Close menu", CLOSE_GLYPH));
    return row;
  }

  // A menu's copy of a tab: its icon and label, current and greyed as the tab is; choosing it clicks the tab.
  function menuItem(tab, nested) {
    const item = document.createElement("button");
    item.type = "button";
    item.className = nested ? "tab-menu-item tab-menu-item--nested" : "tab-menu-item";
    item.setAttribute("role", "menuitem");
    item.dataset.tab = tab.dataset.tab;
    item.classList.toggle("is-active", tab.classList.contains("is-active"));
    // TWEAK69: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. A guest's Your Polls items are not greyed: choosing one leads to Login, as its tab does.
    if (tab.title) item.title = tab.title;
    const icon = tab.querySelector(".tab-icon");
    if (icon) item.appendChild(icon.cloneNode(true));
    const label = document.createElement("span");
    label.textContent = tab.textContent.trim();
    item.appendChild(label);
    return item;
  }

  // TWEAK151: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details
  function groupButton(group) {
    return group.querySelector(":scope > .tab-group-btn");
  }

  function groupTabs(group) {
    return Array.from(group.querySelectorAll(":scope > .tab")).filter((tab) => !tab.hidden);
  }

  // TWEAK69: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The Tab Bar's Create Poll link (app.js, for users who may create polls), as the menu's item after Home:
  // its icon and the CreatePoll mark; a plain link, so choosing it leaves the page.
  function createPollItem() {
    const link = tabBar.querySelector(".tab-create-poll");
    if (!link) return null;
    const item = document.createElement("a");
    item.className = "tab-menu-item tab-menu-create-poll";
    item.setAttribute("role", "menuitem");
    item.href = link.getAttribute("href");
    Array.from(link.children).forEach((child) => item.appendChild(child.cloneNode(true)));
    return item;
  }

  function buildTabMenu() {
    menu.textContent = "";
    menu.appendChild(menuActions());
    menu.appendChild(menuDivider());
    let first = true;
    let createPoll = createPollItem();
    Array.from(tabBar.children).forEach((child) => {
      const isGroup = child.classList.contains("tab-group");
      if (!isGroup && (!child.classList.contains("tab") || child.hidden)) return;
      const tabs = isGroup ? groupTabs(child) : [child];
      if (!tabs.length) return;
      if (!first) menu.appendChild(menuDivider());
      first = false;
      if (isGroup) {
        const title = document.createElement("div");
        title.className = "tab-menu-group-title";
        title.setAttribute("role", "presentation");
        title.textContent = groupButton(child).textContent.trim();
        menu.appendChild(title);
      }
      tabs.forEach((tab) => menu.appendChild(menuItem(tab, isGroup)));
      if (createPoll && !isGroup && child.dataset.tab === "home") {
        menu.appendChild(createPoll);
        createPoll = null;
      }
    });
    if (createPoll) {
      if (!first) menu.appendChild(menuDivider());
      menu.appendChild(createPoll);
    }
  }

  function menuItems() {
    return Array.from(menu.querySelectorAll(".tab-menu-action, .tab-menu-item"));
  }

  // TWEAK157: each menu's opening and closing time is a token in m3-tokens.css; a close waits for its fade.
  const KEBAB_CLOSE_TOKEN = "--crowdpoll-kebab-menu-close-duration";
  const TAB_BAR_MENU_CLOSE_TOKEN = "--crowdpoll-tab-bar-menu-close-duration";
  let kebabHideTimer = 0;

  function menuDuration(name, fallback) {
    const raw = window.getComputedStyle ? window.getComputedStyle(document.documentElement).getPropertyValue(name).trim() : "";
    const match = /^([0-9.]+)(ms|s)$/.exec(raw);
    if (!match) return fallback;
    const value = parseFloat(match[1]) * (match[2] === "s" ? 1000 : 1);
    return Number.isFinite(value) ? value : fallback;
  }

  function menuShown() {
    return !menu.hidden && !menu.classList.contains("is-closing");
  }

  function setMenuOpen(open, focusTarget) {
    if (open) {
      clearTimeout(kebabHideTimer);
      closeGroupMenu(false);
      buildTabMenu();
      menu.classList.remove("is-closing");
      menu.hidden = false;
    } else if (menuShown()) {
      const wait = menuDuration(KEBAB_CLOSE_TOKEN, 0);
      if (wait > 0) {
        menu.classList.add("is-closing");
        kebabHideTimer = setTimeout(() => {
          menu.hidden = true;
          menu.classList.remove("is-closing");
        }, wait);
      } else {
        menu.hidden = true;
      }
    }
    openers.forEach((button) => button.setAttribute("aria-expanded", String(open && button === opener)));
    if (open) {
      const tabs = Array.from(menu.querySelectorAll(".tab-menu-item"));
      const current = tabs.find((item) => item.classList.contains("is-active")) || tabs[0] || menuItems()[0];
      if (current) current.focus();
    } else if (focusTarget) {
      opener.focus();
    }
  }

  function chooseMenuItem(item) {
    const tab = findTab(item.dataset.tab);
    if (!tab) return;
    tab.click();
    setMenuOpen(false, true);
  }

  function moveMenuFocus(event) {
    const items = menuItems();
    const at = items.indexOf(document.activeElement);
    const moves = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 };
    if (!(event.key in moves) || !items.length) return;
    event.preventDefault();
    items[(moves[event.key] + items.length) % items.length].focus();
  }

  function closeMenuOnEscape(event) {
    if (event.key !== "Escape" || !menuShown()) return;
    setMenuOpen(false, true);
  }

  function closeMenuOnOutsideClick(event) {
    if (!menuShown() || menu.contains(event.target) || openers.some((button) => button.contains(event.target))) return;
    setMenuOpen(false, false);
  }

  // ---- The Tab Bar's dropdowns (Your Polls, Popular): a click or tap toggles one, as the other menus open (TWEAK159). ----
  let groupMenu = document.getElementById("tabGroupMenu");
  if (!groupMenu) {
    groupMenu = document.createElement("div");
    groupMenu.id = "tabGroupMenu";
    groupMenu.className = "tab-menu tab-group-menu";
    groupMenu.setAttribute("role", "menu");
    groupMenu.hidden = true;
    menu.after(groupMenu);
  }
  let openGroup = null;
  let hideTimer = 0;

  function groupItems() {
    return Array.from(groupMenu.querySelectorAll(".tab-menu-item"));
  }

  // Under its button, in the row rather than the bar, whose faded edges would hide it.
  function placeGroupMenu() {
    if (!openGroup) return;
    const from = groupButton(openGroup).getBoundingClientRect();
    const box = groupMenu.parentElement.getBoundingClientRect();
    const left = Math.max(0, Math.min(from.left - box.left, box.width - groupMenu.offsetWidth));
    groupMenu.style.left = left + "px";
    groupMenu.style.top = from.bottom - box.top + "px";
  }

  function openGroupMenu(group, focusItem) {
    clearTimeout(hideTimer);
    if (menuShown()) setMenuOpen(false, false);
    if (openGroup && openGroup !== group) groupButton(openGroup).setAttribute("aria-expanded", "false");
    openGroup = group;
    const button = groupButton(group);
    groupMenu.textContent = "";
    groupTabs(group).forEach((tab) => groupMenu.appendChild(menuItem(tab, false)));
    groupMenu.setAttribute("aria-labelledby", button.id);
    groupMenu.dataset.group = group.dataset.group;
    groupMenu.hidden = false;
    placeGroupMenu();
    button.setAttribute("aria-expanded", "true");
    void groupMenu.offsetWidth;
    groupMenu.classList.add("is-open");
    if (focusItem) {
      const items = groupItems();
      const current = items.find((item) => item.classList.contains("is-active")) || items[0];
      if (current) current.focus();
    }
  }

  function closeGroupMenu(returnFocus) {
    if (!openGroup) return;
    const button = groupButton(openGroup);
    openGroup = null;
    button.setAttribute("aria-expanded", "false");
    groupMenu.classList.remove("is-open");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!openGroup) groupMenu.hidden = true;
    }, menuDuration(TAB_BAR_MENU_CLOSE_TOKEN, 150));
    if (returnFocus) button.focus();
  }

  tabBar.querySelectorAll(".tab-group").forEach((group) => {
    const button = groupButton(group);
    if (!button) return;
    button.addEventListener("click", (event) => {
      if (openGroup === group) closeGroupMenu(false);
      else openGroupMenu(group, event.detail === 0);
    });
    button.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowDown") return;
      event.preventDefault();
      openGroupMenu(group, true);
    });
  });
  groupMenu.addEventListener("click", (event) => {
    const item = event.target.closest(".tab-menu-item");
    if (!item) return;
    const tab = findTab(item.dataset.tab);
    closeGroupMenu(true);
    if (tab) tab.click();
  });
  groupMenu.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      closeGroupMenu(false);
      return;
    }
    const items = groupItems();
    const at = items.indexOf(document.activeElement);
    const moves = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 };
    if (!(event.key in moves) || !items.length) return;
    event.preventDefault();
    items[(moves[event.key] + items.length) % items.length].focus();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !openGroup) return;
    closeGroupMenu(groupMenu.contains(document.activeElement) || openGroup.contains(document.activeElement));
  });
  document.addEventListener("click", (event) => {
    if (openGroup && !groupMenu.contains(event.target) && !openGroup.contains(event.target)) closeGroupMenu(false);
  }, true);
  tabBar.addEventListener("scroll", placeGroupMenu, { passive: true });
  window.addEventListener("resize", () => closeGroupMenu(false));

  tabBar.addEventListener("pointerdown", beginDrag);
  tabBar.addEventListener("click", swallowClickAfterDrag, true);
  tabBar.addEventListener("wheel", scrollByWheel, { passive: false });
  tabBar.addEventListener("scrollend", forgetWheelTarget);
  window.addEventListener("pointermove", moveDrag);
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  openers.forEach((button) => {
    button.addEventListener("click", () => {
      const open = !menuShown() || button !== opener;
      opener = button;
      setMenuOpen(open, false);
    });
  });
  menu.addEventListener("click", (event) => {
    const action = event.target.closest(".tab-menu-action");
    if (action) {
      if (action.getAttribute("aria-disabled") === "true") return;
      if (action.dataset.action === "close") {
        setMenuOpen(false, true);
        return;
      }
      const refresh = document.getElementById("refreshBtn");
      setMenuOpen(false, true);
      if (refresh) refresh.click();
      return;
    }
    const item = event.target.closest(".tab-menu-item");
    if (!item) return;
    if (item.classList.contains("tab-menu-create-poll")) setMenuOpen(false, false);
    else chooseMenuItem(item);
  });
  menu.addEventListener("keydown", moveMenuFocus);
  document.addEventListener("keydown", closeMenuOnEscape);
  // In the capture phase, so a control that stops its click (the header's menu, a card's buttons) still closes the menu.
  document.addEventListener("click", closeMenuOnOutsideClick, true);
})();
