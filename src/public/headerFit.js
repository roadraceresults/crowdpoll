(function () {
  "use strict";

  // In order: the search box becomes its icon (and the user name may then shrink, down to
  // NAME_MIN_WIDTH), the Create Poll label wraps, the user name goes.
  const LADDER = ["search-icon", "wrap-create", "no-name"];
  const NAME_MIN_WIDTH = 200;
  const PHONE_QUERY = "(max-width: 640px)";
  const ATTRIBUTE = "data-header-fit";

  const header = document.getElementById("site-header");
  if (!header) return;

  const root = document.documentElement;
  const phone = window.matchMedia ? window.matchMedia(PHONE_QUERY) : null;
  const resizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(schedule) : null;
  let scheduled = 0;
  let searchWasHidden = false;

  function isPhone() {
    return Boolean(phone) && phone.matches;
  }

  // A user name cut short below its minimum width does not fit either.
  function nameTooNarrow() {
    const name = document.getElementById("header-username");
    return Boolean(name) && name.scrollWidth > name.clientWidth && name.clientWidth < NAME_MIN_WIDTH;
  }

  function overflows() {
    return header.scrollWidth > header.clientWidth || nameTooNarrow();
  }

  function applyTokens(tokens) {
    if (tokens.length === 0) root.removeAttribute(ATTRIBUTE);
    else root.setAttribute(ATTRIBUTE, tokens.join(" "));
  }

  function searchTabField() {
    return document.getElementById("searchTabBox");
  }

  function copyHeaderTermsToSearchTab() {
    const field = searchTabField();
    const terms = window.SiteSearch ? window.SiteSearch.value() : "";
    if (!field || !terms) return;
    field.value = terms;
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function syncTerms(tokens) {
    const searchIsHidden = tokens.includes("search-icon");
    if (searchIsHidden && !searchWasHidden) copyHeaderTermsToSearchTab();
    searchWasHidden = searchIsHidden;
  }

  // On phones the user name's box is narrowed to its widest shown line, so the room its wrapped,
  // right-aligned lines leave unused goes to the left of the Search icon instead.
  function fitNameToItsLines() {
    const name = document.getElementById("header-username");
    if (!name) return;
    name.style.width = "";
    if (!isPhone() || !name.firstChild || typeof document.createRange !== "function") return;
    const range = document.createRange();
    if (typeof range.getClientRects !== "function") return;
    range.selectNodeContents(name);
    const bottom = name.getBoundingClientRect().bottom;
    let widest = 0;
    for (const line of Array.from(range.getClientRects())) {
      if (line.bottom <= bottom + 1) widest = Math.max(widest, line.width);
    }
    const style = window.getComputedStyle(name);
    const padding = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
    if (widest <= 0 || widest >= name.clientWidth - padding - 0.5) return;
    name.style.width = Math.ceil(widest + (style.boxSizing === "border-box" ? padding : 0)) + "px";
  }

  function evaluate() {
    scheduled = 0;
    fitNameToItsLines();
    const tokens = [];
    applyTokens(tokens);
    if (!isPhone()) {
      for (const token of LADDER) {
        if (!overflows()) break;
        tokens.push(token);
        applyTokens(tokens);
      }
    }
    syncTerms(tokens);
  }

  function schedule() {
    if (scheduled) return;
    scheduled = window.requestAnimationFrame ? window.requestAnimationFrame(evaluate) : window.setTimeout(evaluate, 0);
  }

  function observeSizes() {
    if (!resizeObserver) return;
    resizeObserver.disconnect();
    resizeObserver.observe(header);
    Array.from(header.children).forEach((child) => resizeObserver.observe(child));
  }

  function onHeaderRebuilt() {
    observeSizes();
    schedule();
  }

  document.addEventListener("input", (event) => {
    if (!event.target || event.target.id !== "searchTabBox") return;
    if (!searchWasHidden || !window.SiteSearch) return;
    window.SiteSearch.set(event.target.value);
  });

  new MutationObserver(onHeaderRebuilt).observe(header, { childList: true });
  window.addEventListener("resize", schedule);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  if (phone && phone.addEventListener) phone.addEventListener("change", schedule);

  observeSizes();
  schedule();
})();
