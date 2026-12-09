/**
 * Demo-client shared behavior (FR-015–017): fetch /api/me, render the
 * shared site header (005-admin-page-improvements: same markup on every
 * page, research.md R3/R4), toggle member/guest content, and wire logout.
 */
(function () {
  "use strict";

  window.M3Ripple?.add(
    ".tab-bar .tab, .tab-refresh--icon, .search-icon-btn, .header-search-clear, .btn-header-ghost, " +
    ".btn-header-primary, .avatar-btn, .avatar-menu a, .avatar-menu button, #cookie-banner button"
  );

  async function fetchMe() {
    try {
      const res = await fetch("/api/me");
      // Too many page loads in a minute: the home page renders its stored copy and
      // says so, instead of an error page.
      if (res.status === 429) window.TooManyLoads = true;
      if (!res.ok) return null;
      // Beside the snapshot, not in it: the snapshot is compared by value on every refresh.
      window.DeviceSignInDue = res.headers?.get("X-Device-Login-Due") === "1";
      const me = await res.json();
      if (me && me.termsAccepted === false) sendToAcceptTerms();
      return me;
    } catch {
      return null;
    }
  }

  const TERMS_EXEMPT_PATHS = ["/accept-terms", "/privacy", "/terms", "/faq", "/contact"];

  function sendToAcceptTerms() {
    if (TERMS_EXEMPT_PATHS.includes(location.pathname)) return;
    location.href = "/accept-terms?next=" + encodeURIComponent(location.pathname + location.search);
  }

  async function fetchConfig() {
    try {
      const res = await fetch("/api/config");
      if (!res.ok) return { signinMethod: "native" };
      return await res.json();
    } catch {
      return { signinMethod: "native" };
    }
  }

  // One configuration fetch per page; the tab modules read the same promise.
  const configPromise = fetchConfig();
  window.SiteConfig = configPromise;

  /* ==================================================================
     013 — the session snapshot (contract C4).

     One snapshot per page: the parsed GET /api/me body, or null for a
     401. Every part of the page reads it rather than fetching for
     itself, so the header and the grid's gating cannot disagree.
     ================================================================== */

  /** The page's current view of who is logged in. */
  let snapshot = null;
  let snapshotLoaded = false;
  const subscribers = [];
  /** At most one refresh outstanding; a second is dropped, not queued. */
  let refreshInFlight = false;

  /**
   * Compared by value over every field the body carries, not an enumerated
   * list: enumerating invites the question of whether a given field belongs,
   * and guarantees the next field added to /api/me is compared only if
   * someone remembers (research R5).
   */
  function sameSnapshot(a, b) {
    if (a === null || b === null) return a === b;
    const ka = Object.keys(a).sort();
    const kb = Object.keys(b).sort();
    if (ka.length !== kb.length) return false;
    for (let i = 0; i < ka.length; i++) {
      if (ka[i] !== kb[i]) return false;
      if (a[ka[i]] !== b[ka[i]]) return false;
    }
    return true;
  }

  function notify() {
    for (const fn of subscribers.slice()) {
      try {
        fn(snapshot);
      } catch (err) {
        // A failing subscriber must not stop the others re-rendering.
        console.error("[session] subscriber failed:", err);
      }
    }
  }

  /* ------------------------------------------------------------------
     Cross-window transport (FR-012, FR-016; research R6).

     On the channel the payload is the snapshot itself, never a "logged in"
     flag — an email change and a name change alter the body without altering
     logged-in-ness. The localStorage fallback is the opposite: it carries no
     session data at all, because localStorage outlives the session and a
     stored snapshot would put an address on the device and create a value
     that could be mistaken for a cache. It is write-and-notify only.
     ------------------------------------------------------------------ */
  const AUTH_CHANNEL = "auth-state";
  const AUTH_FALLBACK_KEY = "authStateChangedAt";

  let channel = null;
  try {
    if (window.BroadcastChannel) channel = new BroadcastChannel(AUTH_CHANNEL);
  } catch {
    channel = null;
  }

  function publish(next) {
    if (channel) {
      try {
        channel.postMessage(next);
      } catch {
        // A window being torn down can reject a post; nothing to recover.
      }
      return;
    }
    try {
      if (next === null) {
        // Removing a key fires a storage event of its own, so the removal is
        // the publish — and it leaves no identity behind on a shared device.
        localStorage.removeItem(AUTH_FALLBACK_KEY);
      } else {
        // The event fires only when the value actually changes, so a plain
        // timestamp could collide within the same millisecond.
        localStorage.setItem(AUTH_FALLBACK_KEY, Date.now() + ":" + Math.random());
      }
    } catch {
      // Private mode or blocked storage: the same-window render still happens.
    }
  }

  /**
   * Adopts a candidate snapshot. An identical one is discarded without a
   * re-render (FR-013). A page publishes only what it fetched itself, never a
   * snapshot it received, so one change cannot echo between windows.
   */
  function adopt(next, share) {
    if (snapshotLoaded && sameSnapshot(next, snapshot)) return false;
    snapshot = next;
    snapshotLoaded = true;
    if (document.body) document.body.classList.toggle("is-guest", !next);
    notify();
    if (share) publish(next);
    return true;
  }

  if (channel) {
    channel.onmessage = (event) => { adopt(event.data === undefined ? null : event.data, false); };
  } else {
    window.addEventListener("storage", (event) => {
      if (event.key === AUTH_FALLBACK_KEY) refreshSession();
    });
  }

  /**
   * A network failure holds what is held; a 401 is an answer, not a failure,
   * and re-renders the page as a guest (FR-017).
   */
  async function refreshSession() {
    if (refreshInFlight) return false;
    refreshInFlight = true;
    let next;
    try {
      const res = await fetch("/api/me");
      if (res.status === 401) next = null;
      else if (!res.ok) return false;
      else next = await res.json();
    } catch {
      return false;
    } finally {
      refreshInFlight = false;
    }
    return adopt(next, true);
  }

  window.Session = {
    getSession: () => snapshot,
    subscribe(fn) {
      subscribers.push(fn);
      if (snapshotLoaded) fn(snapshot);
      return () => {
        const i = subscribers.indexOf(fn);
        if (i >= 0) subscribers.splice(i, 1);
      };
    },
    refresh: refreshSession,
    canCreatePolls: () => canCreatePolls(snapshot)
  };

  // The exact header markup formerly hardcoded in index.html (brand mark +
  // wordmark, inert search box, and an empty
  // #header-actions slot) — now the single source of every page's header.
  const SITE_HEADER_MARKUP = `
        <a class="brand" href="/">
<svg class="brand-logo" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-labelledby="title desc">
  <title id="title">CrowdPoll logo</title>
  <desc id="desc">A speech bubble holding a green figure in front of a red one</desc>
  <defs>
    <mask id="brand-logo-front">
      <rect width="120" height="120" fill="white"></rect>
      <g fill="black" stroke="black" stroke-width="7">
        <circle cx="42" cy="42" r="13"></circle>
        <path d="M16 90 C16 70 28 61 43 61 C58 61 70 70 70 90 Z"></path>
      </g>
    </mask>
  </defs>
  <path d="M96 6 H24 A14 14 0 0 0 10 20 V82 A14 14 0 0 0 24 96 H78 L100 116 L96 96 A14 14 0 0 0 110 82 V20 A14 14 0 0 0 96 6 Z" fill="#FFFFFF"></path>
  <g mask="url(#brand-logo-front)" fill="#EC0606">
    <circle cx="73" cy="30" r="15"></circle>
    <path d="M46 78 C46 58 58 49 73 49 C88 49 100 58 100 78 Z"></path>
  </g>
  <circle cx="42" cy="42" r="13" fill="#006120"></circle>
  <path d="M16 90 C16 70 28 61 43 61 C58 61 70 70 70 90 Z" fill="#006120"></path>
  <path d="M96 6 H24 A14 14 0 0 0 10 20 V82 A14 14 0 0 0 24 96 H78 L100 116 L96 96 A14 14 0 0 0 110 82 V20 A14 14 0 0 0 96 6 Z" fill="none" stroke="#000000" stroke-width="4.5" stroke-linejoin="round"></path>
</svg>
<svg class="brand-wordmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1385 269">
  <title>CrowdPoll logo</title>
  <g transform="translate(-21.6 -740.6)">
    <path fill="#006120" d="M89.4 1003.7Q61 1003.7 46.5 993.4Q32 983 28.8 964.4Q25.7 945.7 30.6 920.4L48.1 830.2Q53.2 804.3 63.6 785.6Q74 767 92.5 756.8Q111 746.6 139.4 746.6Q167.2 746.6 181 755.7Q194.8 764.8 198.1 781.2Q201.4 797.5 197.3 818.8L193.1 840.4H139L143.9 815.4Q145.3 808 145.9 801.2Q146.4 794.4 143.6 790Q140.8 785.5 131.8 785.5Q123.2 785.5 118.1 790.1Q113 794.8 110.6 801.7Q108.2 808.6 106.7 816.4L83.8 934Q82.2 942.3 82.2 949.2Q82.3 956.2 85.6 960.3Q89 964.5 97 964.5Q105.7 964.5 110.2 960Q114.8 955.6 117.1 948.5Q119.4 941.4 120.9 934L126 907.7H180L175.8 929.3Q171.6 950.6 162 967.4Q152.4 984.3 135 994Q117.5 1003.7 89.4 1003.7ZM162 1000 196.7 821.6H247L241.3 851.2Q252.9 835.8 263.1 827.6Q273.4 819.4 285.7 819.4Q288.2 819.4 290 819.6Q291.8 819.8 293.2 820.4L283.5 870.4Q280.4 868.8 276.5 867.7Q272.5 866.7 267.9 866.7Q259.3 866.7 250.9 871.3Q242.6 875.9 234.9 884L212.3 1000ZM319.8 1003.1Q300.7 1003.1 287.9 996.6Q275.1 990.1 270.1 977.2Q265 964.2 268.8 944.8L282 876.9Q285.8 857.4 295.9 844.4Q306 831.5 321.3 825Q336.6 818.5 355.7 818.5Q374.8 818.5 387.6 825Q400.4 831.5 405.6 844.4Q410.8 857.4 407 876.9L393.8 944.8Q390 964.2 379.8 977.2Q369.6 990.1 354.3 996.6Q339 1003.1 319.8 1003.1ZM326.6 969.8Q331.6 969.8 334.8 967.1Q338.1 964.5 340.1 959.7Q342.1 954.9 343.5 948.1L358 873.5Q359.3 866.7 359.2 861.9Q359 857.1 356.7 854.5Q354.5 851.9 349.5 851.9Q344.6 851.9 341.3 854.5Q338 857.1 335.9 861.9Q333.7 866.7 332.4 873.5L317.9 948.1Q316.5 954.9 316.8 959.7Q317.1 964.5 319.4 967.1Q321.7 969.8 326.6 969.8ZM402.1 1000 410.6 821.6H452.5L445.8 922.8L479.4 821.6H515.8L507.7 925.3L543 821.6H581.9L520.6 1000H477.4L481.5 899.7L444.7 1000ZM581.2 1003.1Q561.5 1003.1 553.4 989.2Q545.3 975.3 550.6 948.1L564.9 874.4Q568.1 857.7 575.2 845.2Q582.3 832.7 592.9 825.6Q603.5 818.5 617.1 818.5Q627 818.5 635.2 822.4Q643.4 826.2 649.5 832.7L665.6 750H715.9L667.3 1000H617L619.7 986.1Q609.8 994.1 600 998.6Q590.2 1003.1 581.2 1003.1ZM609.4 971Q611.9 971 615.7 969.8Q619.4 968.5 623.6 966.4L645.5 853.7Q642.7 852.2 639.5 850.9Q636.4 849.7 633.3 849.7Q626.5 849.7 622.3 855.4Q618.1 861.1 616.5 869.1L600.6 951.2Q599.5 956.8 599.9 961.3Q600.2 965.7 602.5 968.4Q604.8 971 609.4 971Z"/>
    <path fill="#EC0606" d="M686.6 1000 735.2 750H819.2Q841.7 750 854.6 758.5Q867.4 767 871.4 783.2Q875.3 799.4 870.8 822.5Q865.2 851.5 852.6 866.8Q840.1 882.1 822.6 888Q805.1 893.8 784.7 893.8H762.5L741.9 1000ZM770 855.2H788.5Q798.7 855.2 804.7 851.5Q810.6 847.8 813.8 840.4Q816.9 833 819.1 821.6Q821 812 821 804.8Q821 797.5 816.6 793.2Q812.2 788.9 801.1 788.9H782.9ZM895.1 1003.1Q876 1003.1 863.2 996.6Q850.4 990.1 845.4 977.2Q840.3 964.2 844.1 944.8L857.3 876.9Q861.1 857.4 871.2 844.4Q881.2 831.5 896.5 825Q911.8 818.5 931 818.5Q950.1 818.5 962.9 825Q975.7 831.5 980.9 844.4Q986.1 857.4 982.3 876.9L969.1 944.8Q965.3 964.2 955.1 977.2Q944.8 990.1 929.5 996.6Q914.2 1003.1 895.1 1003.1ZM901.9 969.8Q906.8 969.8 910.1 967.1Q913.4 964.5 915.4 959.7Q917.4 954.9 918.7 948.1L933.3 873.5Q934.6 866.7 934.4 861.9Q934.3 857.1 932 854.5Q929.7 851.9 924.8 851.9Q919.9 851.9 916.6 854.5Q913.3 857.1 911.1 861.9Q909 866.7 907.6 873.5L893.1 948.1Q891.8 954.9 892.1 959.7Q892.4 964.5 894.7 967.1Q896.9 969.8 901.9 969.8ZM962.1 1000 1010.7 750H1060.7L1012.1 1000ZM1020.4 1000 1069 750H1119L1070.4 1000Z"/>
    <path fill="#000000" d="M1086.8 1000V971.6H1115.2V1000ZM1131.8 1000 1110.5 893.5H1139.2L1148 961.5L1156.1 893.5H1184.9L1163 1000ZM1222.5 1001.8Q1211.1 1001.8 1202.7 998Q1194.3 994.1 1189.8 986.4Q1185.3 978.6 1185.3 967V926.5Q1185.3 914.9 1189.8 907.1Q1194.3 899.4 1202.7 895.5Q1211.1 891.7 1222.5 891.7Q1233.9 891.7 1242.3 895.5Q1250.7 899.4 1255.3 907.1Q1259.9 914.9 1259.9 926.5V967Q1259.9 978.6 1255.3 986.4Q1250.7 994.1 1242.3 998Q1233.9 1001.8 1222.5 1001.8ZM1222.7 981.9Q1225.6 981.9 1227.3 980.4Q1228.9 978.8 1229.6 976Q1230.2 973.1 1230.2 969V924.5Q1230.2 920.4 1229.6 917.5Q1228.9 914.7 1227.3 913.1Q1225.6 911.6 1222.7 911.6Q1219.7 911.6 1218.1 913.1Q1216.4 914.7 1215.7 917.5Q1214.9 920.4 1214.9 924.5V969Q1214.9 973.1 1215.7 976Q1216.4 978.8 1218.1 980.4Q1219.7 981.9 1222.7 981.9ZM1304.4 1001.1Q1292.5 1001.1 1286 997.6Q1279.6 994.1 1277.1 987.4Q1274.6 980.7 1274.6 971.1V913.2H1264.3V893.5H1274.6V861.1H1305V893.5H1320.1V913.2H1305V968.1Q1305 972.7 1307.7 974.8Q1310.3 976.8 1314.4 976.8Q1316.8 976.8 1318.8 976.5Q1320.8 976.2 1322.5 976V999.6Q1320.1 1000 1314.9 1000.6Q1309.8 1001.1 1304.4 1001.1ZM1365.1 1001.8Q1353.5 1001.8 1345.2 997.7Q1336.9 993.6 1332.4 985.5Q1328 977.5 1328 966.3V927.2Q1328 915.8 1332.4 907.9Q1336.9 899.9 1345.3 895.8Q1353.6 891.7 1365.1 891.7Q1376.9 891.7 1384.7 895.7Q1392.5 899.8 1396.5 907.7Q1400.4 915.6 1400.4 927.2V948.6H1357.7V969Q1357.7 973.1 1358.6 975.7Q1359.5 978.3 1361.2 979.4Q1362.9 980.5 1365.1 980.5Q1367.3 980.5 1369 979.5Q1370.8 978.4 1371.8 976.2Q1372.8 974 1372.8 970.2V958.9H1400.4V969.2Q1400.4 985.4 1391 993.6Q1381.6 1001.8 1365.1 1001.8ZM1357.7 934.6H1372.8V923.9Q1372.8 919.7 1371.8 917.3Q1370.8 914.9 1369 914Q1367.3 913 1364.9 913Q1362.7 913 1361.1 914.1Q1359.5 915.2 1358.6 917.9Q1357.7 920.6 1357.7 925.6Z"/>
    <path fill="#000000" d="M1178.5 750V760.6H1160.7V816H1147.7V760.6H1129.9V750ZM1221 787.8Q1222.7 791 1224 794.3Q1224.7 792.6 1225.4 790.9Q1226 789.3 1226.9 787.7L1247.2 752Q1247.6 751.3 1248 750.9Q1248.5 750.4 1249 750.3Q1249.5 750.1 1250.1 750Q1250.7 750 1251.6 750H1261.4V816H1250V774.7Q1250 773.4 1250 771.8Q1250.1 770.2 1250.3 768.6L1229.4 805.5Q1227.9 808.3 1224.9 808.3H1223.1Q1220 808.3 1218.5 805.5L1197.4 768.4Q1197.6 770.1 1197.7 771.7Q1197.8 773.3 1197.8 774.7V816H1186.3V750H1196.2Q1197 750 1197.6 750Q1198.3 750.1 1198.8 750.3Q1199.3 750.5 1199.7 750.9Q1200.2 751.3 1200.6 752L1221 787.8Z"/>
  </g>
</svg>
        </a>


        <!-- FIX013: the site search. On the home page it fills the Search tab; on
             any other page it goes to the home page with the terms. "/" focuses it. -->
        <form class="header-search" id="siteSearch" role="search" autocomplete="off">
          <button class="search-icon-btn" type="submit" aria-label="Search" title="Search">
            <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          </button>
          <input type="search" id="siteSearchBox" name="q" placeholder="Search CrowdPoll" aria-label="Search CrowdPoll" maxlength="200">
          <button class="header-search-clear" id="siteSearchClear" type="button" aria-label="Clear Search Terms" title="Clear Search Terms" hidden>
            <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
          <span class="search-kbd" aria-hidden="true">/</span>
        </form>

        <div class="header-actions" id="header-actions"></div>
`;

  // On a phone, where the header's search field is hidden, the Search icon (the tab's magnifier)
  // opens the Search tab, on the home page or from any other page.
  function searchTabButton() {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "search-icon-btn header-search-tab-btn";
    button.setAttribute("aria-label", "Search");
    button.title = "Search";
    button.innerHTML = '<svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7"></circle>' +
      '<line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>';
    button.addEventListener("click", () => {
      const tab = document.getElementById("tab-search");
      if (tab) tab.click();
      else location.href = "/?tab=search";
    });
    return button;
  }

  // The avatar button's chevron, and the three-line menu icon phones show in its place.
  const AVATAR_CHEVRON = `<svg class="avatar-btn-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg>` +
    `<svg class="avatar-btn-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M4 6h16M4 12h16M4 18h16"/></svg>`;
  // A house outline: roof, walls and door, drawn like the Home tab's icon.
  const HOME_GLYPH = `<circle cx="32" cy="32" r="32" fill="currentColor"/><path d="M17.6 29.6 32 17.6l14.4 12M20.8 27.2v17.6h22.4V27.2M28.8 44.8v-9.6h6.4v9.6" fill="none" stroke="var(--paper)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  const CREATE_POLL_GLYPH = `<circle cx="32" cy="32" r="32" fill="currentColor"/><path d="M32 18v28M18 32h28" fill="none" stroke="var(--paper)" stroke-width="6" stroke-linecap="round"/>`;
  // TWEAK120: drawn in the menu's colours, as every other item's glyph is (it had fixed greys).
  const PROFILE_GLYPH = `<circle cx="32" cy="32" r="32" fill="currentColor"/><circle cx="32" cy="25" r="11" fill="var(--paper)"/><path d="M32 40c-11 0-19 6.5-19 14.5V64h38v-9.5C51 46.5 43 40 32 40z" fill="var(--paper)"/>`;
  const SETTINGS_GLYPH = `<circle cx="32" cy="32" r="32" fill="currentColor"/><circle cx="32" cy="32" r="18" fill="none" stroke="var(--paper)" stroke-width="8" pathLength="16" stroke-dasharray="1 1"/><circle cx="32" cy="32" r="14" fill="var(--paper)"/><circle cx="32" cy="32" r="6" fill="currentColor"/>`;
  // A checklist: three ticked boxes, each followed by a bar, the middle bar shorter.
  const ADMIN_GLYPH = `<circle cx="32" cy="32" r="32" fill="currentColor"/>` +
    [13, 27, 41].map((top, row) =>
      `<rect x="13" y="${top}" width="10" height="10" rx="2" fill="var(--paper)"/>` +
      `<path d="M15.5 ${top + 5}l2.5 2.5 4.5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<rect x="27" y="${top + 2}" width="${row === 1 ? 14 : 24}" height="6" rx="3" fill="var(--paper)"/>`
    ).join("");
  const LOGOUT_GLYPH = `<circle cx="32" cy="32" r="32" fill="currentColor"/><path d="M30 17H23a4 4 0 0 0-4 4v22a4 4 0 0 0 4 4h7M28 32h19M39 24l8 8-8 8" fill="none" stroke="var(--paper)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  // Logout turned round: the arrow goes in through the door, which stands on the right.
  const LOGIN_GLYPH = `<circle cx="32" cy="32" r="32" fill="currentColor"/><path d="M34 17h7a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4h-7M17 32h19M28 24l8 8-8 8" fill="none" stroke="var(--paper)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  const SEARCH_GLYPH = `<circle cx="32" cy="32" r="32" fill="currentColor"/><circle cx="29" cy="29" r="10" fill="none" stroke="var(--paper)" stroke-width="5"/><path d="M36.5 36.5 45 45" fill="none" stroke="var(--paper)" stroke-width="6" stroke-linecap="round"/>`;
  // A question mark.
  const FAQ_GLYPH = `<circle cx="32" cy="32" r="32" fill="currentColor"/><path d="M24.5 25.5a7.5 7.5 0 1 1 11 6.6c-2.2 1.2-3.5 2.9-3.5 5.4v1.5" fill="none" stroke="var(--paper)" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="46.5" r="3.2" fill="var(--paper)"/>`;
  // An envelope.
  const CONTACT_GLYPH = `<circle cx="32" cy="32" r="32" fill="currentColor"/><rect x="16" y="21" width="32" height="22" rx="3" fill="none" stroke="var(--paper)" stroke-width="4"/><path d="M18 24l14 10 14-10" fill="none" stroke="var(--paper)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;

  // TWEAK58: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The link's words drawn as the CreatePoll brand mark, in the wordmark's letters
  // (specs/20261206-110940-LOGIN-VERIFICATION-CODE/createpoll-brand-mark-sample.svg); its title keeps the name "Create Poll".
  // TWEAK59: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. With the wordmark's TM after Poll; preserveAspectRatio="none" lets a phone narrow it to 95%.
  const CREATE_POLL_WORDMARK = `<svg class="header-nav-wordmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1273.6 269" preserveAspectRatio="none" role="img" aria-label="Create Poll" focusable="false"><title>Create Poll</title><g transform="translate(-21.6 -740.6)"><path fill="#006120" d="M89.4 1003.7Q61 1003.7 46.5 993.4Q32 983 28.8 964.4Q25.7 945.7 30.6 920.4L48.1 830.2Q53.2 804.3 63.6 785.6Q74 767 92.5 756.8Q111 746.6 139.4 746.6Q167.2 746.6 181 755.7Q194.8 764.8 198.1 781.2Q201.4 797.5 197.3 818.8L193.1 840.4H139L143.9 815.4Q145.3 808 145.9 801.2Q146.4 794.4 143.6 790Q140.8 785.5 131.8 785.5Q123.2 785.5 118.1 790.1Q113 794.8 110.6 801.7Q108.2 808.6 106.7 816.4L83.8 934Q82.2 942.3 82.2 949.2Q82.3 956.2 85.6 960.3Q89 964.5 97 964.5Q105.7 964.5 110.2 960Q114.8 955.6 117.1 948.5Q119.4 941.4 120.9 934L126 907.7H180L175.8 929.3Q171.6 950.6 162 967.4Q152.4 984.3 135 994Q117.5 1003.7 89.4 1003.7ZM162 1000 196.7 821.6H247L241.3 851.2Q252.9 835.8 263.1 827.6Q273.4 819.4 285.7 819.4Q288.2 819.4 290 819.6Q291.8 819.8 293.2 820.4L283.5 870.4Q280.4 868.8 276.5 867.7Q272.5 866.7 267.9 866.7Q259.3 866.7 250.9 871.3Q242.6 875.9 234.9 884L212.3 1000H162ZM317.9 1003.1Q298.5 1003.1 285.9 996.1Q273.3 989.2 268.5 975.8Q263.6 962.4 267.2 943.5L279.6 878.1Q283.3 859 293.2 845.8Q303.1 832.5 318.5 825.5Q333.8 818.6 352.9 818.6Q372.7 818.6 384.5 825.4Q396.3 832.2 400.4 845.4Q404.6 858.7 400.9 878.1L394.1 913.9H322.5L316 948.2Q314.7 955 315.4 959.3Q316.1 963.6 318.6 965.4Q321 967.3 324.7 967.3Q328.4 967.3 331.6 965.6Q334.9 963.9 337.3 960.2Q339.7 956.5 340.9 950L344.5 931.2H390.8L387.5 948.5Q382.3 975.6 364 989.4Q345.7 1003.1 317.9 1003.1ZM326.9 890.5H352.2L355.6 872.6Q357 865.5 356.1 861.5Q355.1 857.5 352.5 855.9Q349.8 854.4 345.8 854.4Q342.1 854.4 339.2 856.2Q336.2 858.1 333.8 862.6Q331.4 867 329.8 875.4ZM412.4 1003.1Q398.8 1003.1 390.8 996.6Q382.7 990.1 380 980.1Q377.3 970.1 379.3 959.6Q382.4 942.9 391.3 931.5Q400.1 920.1 412.3 912.4Q424.6 904.7 438.6 899.3Q452.5 893.9 466 889.6L469.4 871.7Q470.3 867 470 863.5Q469.8 859.9 468 857.9Q466.2 855.9 461.9 855.9Q457.6 855.9 454.9 857.8Q452.3 859.6 450.7 862.9Q449.2 866.1 448.1 870.1L444.4 883.1L397.9 881.2Q405.5 849.1 424 833.9Q442.5 818.6 473.6 818.6Q500.8 818.6 511.4 833.6Q521.9 848.5 517.4 872.3L501.6 955.6Q499.5 966.7 498.4 975Q497.2 983.3 496.8 989.5Q496.4 995.7 496.2 1000H451.2Q451.6 992.9 452 984.6Q452.3 976.2 452 974.7Q446.8 985.8 436.7 994.4Q426.5 1003.1 412.4 1003.1ZM436.7 969.1Q439.8 969.1 442.6 967.9Q445.5 966.7 448.1 964.5Q450.6 962.4 452.6 960.2L461.9 911.5Q455 915.2 449 919Q443 922.9 438.4 927.5Q433.9 932.1 430.8 937.5Q427.8 942.9 426.5 949.7Q424.8 958.7 427.5 963.9Q430.2 969.1 436.7 969.1ZM554.6 1001.9Q534.5 1001.9 524.8 996Q515.1 990.1 513.1 978.9Q511.1 967.6 514.1 951.6L532.5 854.7H515.3L521.5 821.7H538.8L549.1 767.4H600L589.7 821.7H615L608.7 854.7H583.5L566 946.6Q564.5 954.3 568.3 957.7Q572.2 961.1 579 961.1Q583 961.1 586.5 960.7Q589.9 960.2 592.8 959.9L585.3 999.4Q581.1 1000 572.3 1000.9Q563.5 1001.9 554.6 1001.9ZM641.1 1003.1Q621.6 1003.1 609.1 996.1Q596.5 989.2 591.7 975.8Q586.8 962.4 590.4 943.5L602.8 878.1Q606.4 859 616.4 845.8Q626.3 832.5 641.7 825.5Q657 818.6 676.1 818.6Q695.9 818.6 707.7 825.4Q719.5 832.2 723.6 845.4Q727.7 858.7 724.1 878.1L717.3 913.9H645.7L639.2 948.2Q637.9 955 638.6 959.3Q639.3 963.6 641.8 965.4Q644.2 967.3 647.9 967.3Q651.6 967.3 654.8 965.6Q658.1 963.9 660.5 960.2Q662.9 956.5 664.1 950L667.7 931.2H714L710.7 948.5Q705.5 975.6 687.2 989.4Q668.8 1003.1 641.1 1003.1ZM650.1 890.5H675.4L678.8 872.6Q680.2 865.5 679.2 861.5Q678.3 857.5 675.7 855.9Q673 854.4 669 854.4Q665.3 854.4 662.4 856.2Q659.4 858.1 657 862.6Q654.6 867 653 875.4Z"/><path fill="#EC0606" d="M714.4 1000 763 750H847Q869.5 750 882.4 758.5Q895.2 767 899.2 783.2Q903.1 799.4 898.6 822.5Q893 851.5 880.4 866.8Q867.9 882.1 850.4 888Q832.9 893.8 812.5 893.8H790.3L769.7 1000H714.4ZM797.8 855.2H816.3Q826.5 855.2 832.5 851.5Q838.4 847.8 841.6 840.4Q844.7 833 846.9 821.6Q848.8 812 848.8 804.8Q848.8 797.5 844.4 793.2Q840 788.9 828.9 788.9H810.7L797.8 855.2ZM922.9 1003.1Q903.8 1003.1 891 996.6Q878.2 990.1 873.2 977.2Q868.1 964.2 871.9 944.8L885.1 876.9Q888.9 857.4 899 844.4Q909 831.5 924.3 825Q939.6 818.5 958.8 818.5Q977.9 818.5 990.7 825Q1003.5 831.5 1008.7 844.4Q1013.9 857.4 1010.1 876.9L996.9 944.8Q993.1 964.2 982.9 977.2Q972.6 990.1 957.3 996.6Q942 1003.1 922.9 1003.1ZM929.7 969.8Q934.6 969.8 937.9 967.1Q941.2 964.5 943.2 959.7Q945.2 954.9 946.5 948.1L961.1 873.5Q962.4 866.7 962.2 861.9Q962.1 857.1 959.8 854.5Q957.5 851.9 952.6 851.9Q947.7 851.9 944.4 854.5Q941.1 857.1 938.9 861.9Q936.8 866.7 935.4 873.5L920.9 948.1Q919.6 954.9 919.9 959.7Q920.2 964.5 922.5 967.1Q924.7 969.8 929.7 969.8ZM989.9 1000 1038.5 750H1088.5L1039.9 1000H989.9ZM1048.2 1000 1096.8 750H1146.8L1098.2 1000H1048.2Z"/><path fill="#000000" d="M1206.3 750V760.6H1188.5V816H1175.5V760.6H1157.7V750H1206.3ZM1248.8 787.8Q1250.5 791 1251.8 794.3Q1252.5 792.6 1253.2 790.9Q1253.8 789.3 1254.7 787.7L1275 752Q1275.4 751.3 1275.8 750.9Q1276.3 750.4 1276.8 750.3Q1277.3 750.1 1277.9 750Q1278.5 750 1279.4 750H1289.2V816H1277.8V774.7Q1277.8 773.4 1277.8 771.8Q1277.9 770.2 1278.1 768.6L1257.2 805.5Q1255.7 808.3 1252.7 808.3H1250.9Q1247.8 808.3 1246.3 805.5L1225.2 768.4Q1225.4 770.1 1225.5 771.7Q1225.6 773.3 1225.6 774.7V816H1214.1V750H1224Q1224.8 750 1225.4 750Q1226.1 750.1 1226.6 750.3Q1227.1 750.5 1227.5 750.9Q1228 751.3 1228.4 752L1248.8 787.8Z"/></g></svg>`;
  const CREATE_POLL_NAV = `<nav class="header-nav"><a href="/admin" class="header-nav-link"><svg class="header-nav-icon" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${CREATE_POLL_GLYPH}</svg>${CREATE_POLL_WORDMARK}</a></nav>`;

  // TWEAK68: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The same Create Poll link as the last item of the home page's tab bar, after Search;
  // shown only on a phone of 480px or less, where the header's is hidden (phone-m3.css). Not a .tab, so the tab
  // scripts pass it by. Rebuilt with the header, for the same users.
  function renderTabBarCreatePoll(me) {
    const tabBar = document.getElementById("tabBar");
    if (!tabBar) return;
    tabBar.querySelectorAll(".tab-create-poll").forEach((link) => link.remove());
    if (!canCreatePolls(me)) return;
    const link = document.createElement("a");
    link.className = "tab-create-poll";
    link.href = managePath(me);
    link.innerHTML = `<svg class="tab-icon" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${CREATE_POLL_GLYPH}</svg>${CREATE_POLL_WORDMARK}`;
    const search = tabBar.querySelector("#tab-search");
    if (search) search.insertAdjacentElement("afterend", link);
    else tabBar.appendChild(link);
  }

  function fillMenuItem(link, glyph, text) {
    link.innerHTML = `<svg class="avatar-menu-icon" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${glyph}</svg>`;
    const label = document.createElement("span");
    label.className = "avatar-menu-label";
    label.textContent = text;
    link.appendChild(label);
    return label;
  }

  // TWEAK200: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Manage Your Polls is /admin for an
  // administrator and /manage for a regular user (the server sends either to their own as well).
  function managePath(me) {
    return me && me.isAdmin === true ? "/admin" : "/manage";
  }

  function canCreatePolls(me) {
    if (!me) return false;
    const granted = Array.isArray(me.permissions) ? me.permissions : [];
    return me.isAdmin === true || (granted.includes("Create Poll") && granted.includes("View Polls"));
  }

  /**
   * Renders the shared header (SITE_HEADER_MARKUP) into every page's
   * `<header id="site-header">` shell, then mounts the session-driven
   * login/avatar area into the resulting `#header-actions` slot. Replaces
   * the former renderHeader()/renderHeaderActions() split — one header
   * implementation instead of two diverging ones (research.md R3/R4).
   */
  function renderSiteHeader(me) {
    const header = document.getElementById("site-header");
    if (!header) return;
    // The header is rebuilt on every session change; what was typed in the
    // search box survives the rebuild.
    const typed = siteSearchValue();
    header.className = "site-header";
    header.innerHTML = SITE_HEADER_MARKUP;
    setSiteSearch(typed);
    const slot = header.querySelector("#header-actions");
    if (!slot) return;
    // A member's phone header has the Search icon too, left of Create Poll.
    if (me) slot.insertAdjacentElement("beforebegin", searchTabButton());
    if (canCreatePolls(me)) slot.insertAdjacentHTML("beforebegin", CREATE_POLL_NAV.replace('href="/admin"', `href="${managePath(me)}"`));
    renderTabBarCreatePoll(me);

    const user = document.createElement("span");
    user.className = me ? "header-user" : "header-user header-user--guest";

    const menuBtn = document.createElement("button");
    menuBtn.type = "button";
    menuBtn.className = "avatar-btn";
    menuBtn.setAttribute("aria-haspopup", "menu");
    menuBtn.setAttribute("aria-expanded", "false");

    const menu = document.createElement("div");
    menu.className = "avatar-menu";
    menu.setAttribute("role", "menu");
    menu.hidden = true;

    // TWEAK157: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details
    let menuHideTimer = 0;

    function menuShown() {
      return !menu.hidden && !menu.classList.contains("is-closing");
    }

    function closeDuration() {
      const raw = window.getComputedStyle ? window.getComputedStyle(document.documentElement).getPropertyValue("--crowdpoll-hamburger-menu-close-duration").trim() : "";
      const match = /^([0-9.]+)(ms|s)$/.exec(raw);
      return match ? parseFloat(match[1]) * (match[2] === "s" ? 1000 : 1) : 0;
    }

    function setMenuOpen(open) {
      if (open) {
        clearTimeout(menuHideTimer);
        menu.classList.remove("is-closing");
        menu.hidden = false;
      } else if (menuShown()) {
        const wait = closeDuration();
        if (wait > 0) {
          menu.classList.add("is-closing");
          menuHideTimer = setTimeout(() => {
            menu.hidden = true;
            menu.classList.remove("is-closing");
          }, wait);
        } else {
          menu.hidden = true;
        }
      }
      menuBtn.setAttribute("aria-expanded", String(open));
    }

    function menuItem(href, glyph, text) {
      const link = document.createElement("a");
      link.href = href;
      link.setAttribute("role", "menuitem");
      fillMenuItem(link, glyph, text);
      menu.appendChild(link);
      return link;
    }

    function menuLine() {
      const line = document.createElement("div");
      line.className = "avatar-menu-divider";
      line.setAttribute("role", "separator");
      menu.appendChild(line);
    }

    // On the home page Home and Search select their tab in place.
    function selectsTab(link, tab) {
      link.addEventListener("click", (event) => {
        if (!window.Tabs || !window.Tabs.select) return;
        event.preventDefault();
        setMenuOpen(false);
        window.Tabs.select(tab);
      });
    }

    // TWEAK161: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details
    const actions = document.createElement("div");
    actions.className = "avatar-menu-actions";
    const close = document.createElement("button");
    close.type = "button";
    close.className = "avatar-menu-close";
    close.setAttribute("role", "menuitem");
    close.setAttribute("aria-label", "Close menu");
    close.title = "Close menu";
    close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    close.addEventListener("click", () => {
      setMenuOpen(false);
      menuBtn.focus();
    });
    actions.appendChild(close);
    menu.appendChild(actions);
    menuLine();

    selectsTab(menuItem("/?tab=home", HOME_GLYPH, "Home"), "home");
    selectsTab(menuItem("/?tab=search", SEARCH_GLYPH, "Search"), "search");
    menuLine();

    // A guest's Create Poll leads to Login; a member without the permission sees it greyed, with the reason.
    const createPollLink = menuItem(me ? managePath(me) : "/login", CREATE_POLL_GLYPH, "Create Poll");
    createPollLink.classList.add("avatar-menu-create-poll");
    // TWEAK69: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The words drawn as the CreatePoll mark, as in the header; its title keeps the name.
    createPollLink.querySelector(".avatar-menu-label").innerHTML = CREATE_POLL_WORDMARK;
    if (me && !canCreatePolls(me)) {
      const reason = document.createElement("span");
      reason.id = "createPollReason";
      reason.className = "avatar-menu-create-poll-reason";
      reason.textContent = "Needs permission to create polls";
      createPollLink.querySelector(".avatar-menu-label").appendChild(reason);
      createPollLink.setAttribute("aria-disabled", "true");
      createPollLink.setAttribute("aria-describedby", "createPollReason");
      createPollLink.title = "You need permission to create polls";
      createPollLink.addEventListener("click", (event) => event.preventDefault());
    }
    // Only for a user who may reach /admin; otherwise absent rather than disabled. `isAdmin` and
    // `permissions` are rendering hints: /admin enforces access itself.
    // TWEAK197: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The item's words; the page it opens
    // is Poll Administration still.
    // TWEAK244: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. An administrator's item reads Poll Administration,
    // so Manage Your Polls names only the regular users' page.
    if (canCreatePolls(me)) menuItem(managePath(me), ADMIN_GLYPH, me.isAdmin === true ? "Poll Administration" : "Manage Your Polls");

    if (me) {
      menuLine();
      menuItem("/profile", PROFILE_GLYPH, "Edit Profile");
      // Every logged-in user may change their own settings, whatever their permissions.
      menuItem("/settings", SETTINGS_GLYPH, "Site Settings");
    }

    menuLine();
    menuItem("/faq", FAQ_GLYPH, "FAQ");
    menuItem("/contact", CONTACT_GLYPH, "Contact Us");
    menuLine();

    if (me) {
      const logout = menuItem("#", LOGOUT_GLYPH, "Log out"); // TWEAK216: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
      logout.addEventListener("click", async (event) => {
        event.preventDefault();
        // TWEAK201: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. A changed ballot is settled first.
        if (window.PollCardLeave && !(await window.PollCardLeave.confirm())) return;
        await fetch("/api/auth/logout", { method: "POST" });
        /* Publish as soon as the request succeeds and before navigating, so the other windows drop
           to the guest state at once rather than waiting for this one to finish loading the home page. */
        adopt(null, true);
        location.href = "/";
      });
    } else {
      menuItem("/login", LOGIN_GLYPH, "Log in"); // TWEAK216: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
    }

    // The click goes on to the document, so other open menus (the Tab Bar's) close too.
    menuBtn.addEventListener("click", () => {
      setMenuOpen(!menuShown());
    });
    user.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !menuShown()) return;
      setMenuOpen(false);
      menuBtn.focus();
    });
    // In the capture phase, so a control that stops its click still closes the menu.
    document.addEventListener("click", (event) => {
      if (menuBtn.contains(event.target)) return;
      setMenuOpen(false);
    }, true);

    if (me) {
      const name = document.createElement("span");
      name.id = "header-username";
      name.textContent = me.userName || "";

      const avatar = document.createElement("img");
      avatar.className = "avatar";
      avatar.src = me.profileAvatar || "/avatar-default.svg";
      avatar.alt = "Profile avatar — open menu";
      menuBtn.appendChild(avatar);
      menuBtn.insertAdjacentHTML("beforeend", AVATAR_CHEVRON);

      user.append(name, menuBtn, menu);
      slot.replaceChildren(user);
    } else {
      // A guest's menu button is the three-line menu icon alone, at every width.
      menuBtn.setAttribute("aria-label", "Menu");
      menuBtn.title = "Menu";
      menuBtn.insertAdjacentHTML("beforeend", AVATAR_CHEVRON);
      user.append(menuBtn, menu);

      // Same elements/classes as the reference header's guest state
      // (<button>, not <a>) so the verbatim reference CSS applies as-is.
      const login = document.createElement("button");
      login.type = "button";
      login.className = "btn-header-ghost";
      login.textContent = "Log in"; // TWEAK216: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
      login.addEventListener("click", () => { location.href = "/login"; });
      slot.replaceChildren(searchTabButton(), login, user);
    }
  }

  function renderContent(me) {
    const memberMessage = document.getElementById("member-message");
    const guestMessage = document.getElementById("guest-message");
    const memberContent = document.getElementById("member-content");
    if (me) {
      if (memberMessage) {
        memberMessage.textContent = "You are logged in as " + (me.userName || "");
        memberMessage.hidden = false;
      }
      if (memberContent) memberContent.hidden = false;
      if (guestMessage) guestMessage.hidden = true;
    } else {
      if (guestMessage) guestMessage.hidden = false;
      if (memberMessage) memberMessage.hidden = true;
      if (memberContent) memberContent.hidden = true;
    }
  }

  // Cookie banner (FR-010): informational only, acknowledged once per
  // device via localStorage — never a second cookie.
  function renderCookieBanner() {
    if (localStorage.getItem("cookieBannerAcknowledged") === "1") return;
    const banner = document.createElement("div");
    banner.id = "cookie-banner";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", "Cookie notice");

    const text = document.createElement("span");
    text.textContent =
      "This app uses a strictly necessary session cookie to keep you logged in, " +
      "and a short-lived security cookie while a log in email's code or link is waiting to be used. " +
      "No other cookies are set.";

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "I understand"; // TWEAK296: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.

    const cookieUse = document.createElement("a");
    cookieUse.href = "/privacy#cookies";
    cookieUse.textContent = "Cookie Use";

    banner.append(text, " ", cookieUse, button);
    document.body.appendChild(banner);
    const stopOffset = raiseSnackbarsAbove(banner);
    button.addEventListener("click", () => {
      localStorage.setItem("cookieBannerAcknowledged", "1");
      banner.remove();
      stopOffset();
    });
  }

  function link(href, text) {
    const a = document.createElement("a");
    a.href = href;
    a.textContent = text;
    return a;
  }

  function renderSiteFooter() {
    if (document.querySelector("footer.site-footer")) return;
    const footer = document.createElement("footer");
    footer.className = "site-footer";
    const nav = document.createElement("nav");
    nav.setAttribute("aria-label", "Legal");
    const dot = () => {
      const span = document.createElement("span");
      span.className = "site-footer-dot";
      span.textContent = "·";
      return span;
    };
    // TWEAK75: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. Contact Us joins the links, after Cookie Use; the line of
    // email addresses under them is gone, as the Contact Us page lists them.
    nav.append(link("/privacy", "Privacy Policy"), " ", dot(), " ", link("/terms", "Terms of Service"), " ", dot(), " ", link("/privacy#cookies", "Cookie Use"), " ", dot(), " ", link("/contact", "Contact Us"));
    const deleteAccount = document.createElement("span");
    deleteAccount.className = "site-footer-delete-account";
    deleteAccount.hidden = true;
    deleteAccount.append(" ", dot(), " ", link("/profile#delete-account", "Delete Account"));
    nav.append(deleteAccount);
    const copyright = document.createElement("p");
    copyright.textContent = "© " + new Date().getFullYear() + " CrowdPoll™";
    footer.append(nav, copyright);
    document.body.appendChild(footer);
  }

  function showFooterDeleteAccount(me) {
    const item = document.querySelector(".site-footer-delete-account");
    if (item) item.hidden = !me;
  }

  function raiseSnackbarsAbove(banner) {
    const root = document.documentElement;
    const setOffset = () => root.style.setProperty("--cookie-banner-offset", (banner.offsetHeight + 8) + "px");
    const sizeWatch = typeof ResizeObserver === "function" ? new ResizeObserver(setOffset) : null;
    setOffset();
    if (sizeWatch) sizeWatch.observe(banner);
    return () => {
      if (sizeWatch) sizeWatch.disconnect();
      root.style.removeProperty("--cookie-banner-offset");
    };
  }

  // ---- FIX013: the site search box ----

  function siteSearchBox() {
    return document.getElementById("siteSearchBox");
  }

  function siteSearchValue() {
    const box = siteSearchBox();
    return box ? box.value : "";
  }

  function setSiteSearch(value) {
    const box = siteSearchBox();
    const clear = document.getElementById("siteSearchClear");
    if (box) box.value = value || "";
    if (clear) clear.hidden = !(value && value.length > 0);
  }

  function submitSiteSearch() {
    const terms = siteSearchValue().trim();
    setSiteSearch(siteSearchValue());
    if (window.SearchTab && window.SearchTab.submit) {
      window.SearchTab.submit(terms);
      return;
    }
    if (terms) location.href = "/?q=" + encodeURIComponent(terms);
  }

  /* The handlers are delegated: the header's markup is replaced whenever the
     session changes, and listeners on the elements would go with it. */
  // Narrowed to its icon, the header's search opens the Search tab, which holds the terms.
  function searchIsIcon() {
    return (document.documentElement.getAttribute("data-header-fit") || "").split(" ").includes("search-icon");
  }

  function openSearchTab() {
    const tab = document.getElementById("tab-search");
    if (tab) {
      tab.click();
      return;
    }
    const terms = siteSearchValue().trim();
    location.href = terms ? "/?q=" + encodeURIComponent(terms) : "/?tab=search";
  }

  document.addEventListener("submit", (event) => {
    if (!event.target || event.target.id !== "siteSearch") return;
    event.preventDefault();
    if (searchIsIcon()) openSearchTab();
    else submitSiteSearch();
  });
  document.addEventListener("input", (event) => {
    if (event.target && event.target.id === "siteSearchBox") setSiteSearch(event.target.value);
  });
  /* FIX014: the X clears the terms and, on the home page, the search itself —
     the Search tab is selected and asks for terms again. */
  document.addEventListener("click", (event) => {
    const clear = event.target && event.target.closest && event.target.closest("#siteSearchClear");
    if (!clear) return;
    setSiteSearch("");
    if (window.SearchTab && window.SearchTab.clear) window.SearchTab.clear();
    const box = siteSearchBox();
    if (box) box.focus();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "/" || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
    if (typing) return;
    const box = siteSearchBox();
    if (!box) return;
    event.preventDefault();
    box.focus();
    box.select();
  });

  window.SiteSearch = { value: siteSearchValue, set: setSiteSearch };
  window.SiteGlyphs = { settings: SETTINGS_GLYPH };


  const SIGN_IN_NOTICE_MS = 4500;

  /* A login lands with the mark in its address; it goes at once, so a reload shows nothing. */
  function takeSignInMark() {
    const params = new URLSearchParams(location.search);
    const mark = params.get("signedIn");
    if (mark === null) return false;
    params.delete("signedIn");
    const query = params.toString();
    history.replaceState(history.state, "", location.pathname + (query ? "?" + query : "") + location.hash);
    return mark === "1";
  }

  function svgElement(name, attributes) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
    return element;
  }

  function buildHourglass() {
    const svg = svgElement("svg", {
      class: "m3-snackbar-hourglass",
      viewBox: "0 0 22 32",
      width: "22",
      height: "32",
      "aria-hidden": "true",
      focusable: "false"
    });
    svg.append(
      svgElement("path", {
        class: "hourglass-frame",
        d: "M2 1.5H20M2 30.5H20M4 1.5C3.5 9.5 10 11.5 10 16C10 20.5 3.5 22.5 4 30.5M18 1.5C18.5 9.5 12 11.5 12 16C12 20.5 18.5 22.5 18 30.5"
      }),
      svgElement("path", { class: "hourglass-top hourglass-part", d: "M5 4H17C16.9 9.5 11.6 11.8 11.3 15.5H10.7C10.4 11.8 5.1 9.5 5 4Z" }),
      svgElement("rect", { class: "hourglass-stream hourglass-part", x: "10.5", y: "15.5", width: "1", height: "7.5" }),
      svgElement("path", { class: "hourglass-bottom hourglass-part", d: "M5.2 29.2C6 25.4 9 23.5 11 23.1C13 23.5 16 25.4 16.8 29.2Z" })
    );
    return svg;
  }

  function showSignInNotice(me) {
    if (!takeSignInMark() || !me || me.termsAccepted === false || !me.emailAddress) return;
    const bar = document.createElement("div");
    bar.className = "m3-snackbar m3-snackbar--top m3-snackbar--timed";
    bar.setAttribute("role", "status");
    bar.style.setProperty("--m3-snackbar-timer", SIGN_IN_NOTICE_MS + "ms");
    document.body.appendChild(bar);
    requestAnimationFrame(() => {
      const text = document.createElement("span");
      text.className = "m3-snackbar-text";
      text.textContent = "Logged in as " + me.emailAddress;
      bar.append(text, buildHourglass());
      bar.classList.add("is-shown");
      setTimeout(() => bar.classList.remove("is-shown"), SIGN_IN_NOTICE_MS);
    });
  }

  async function init() {
    renderSiteFooter();
    renderCookieBanner();
    const [me] = await Promise.all([fetchMe(), configPromise]);

    // Every re-render of the header goes through the snapshot, so a change
    // adopted later updates the name and avatar in place.
    subscribers.push((next) => {
      renderSiteHeader(next);
      renderContent(next);
      applyNavigationRule(next);
      showFooterDeleteAccount(next);
    });
    adopt(me, true);
    showSignInNotice(me);

    /* FR-010: refresh when the window is seen again — visibilitychange for an
       ordinary return, pageshow for a back/forward-cache restore, which fires
       no visibilitychange. FR-011: no timer; these are the only triggers
       besides load and the page's own PATCH. */
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") refreshSession();
    });
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) refreshSession();
    });
  }

  /* FR-014: adoption re-renders and does not navigate, with two exceptions.
     A page declares which it is with data-session-role. profile.html declares
     neither: profileCard.js owns that decision, because a session-less
     /profile carrying a verification result is a state that must not be
     navigated away from. */
  function applyNavigationRule(next) {
    const role = document.body && document.body.getAttribute("data-session-role");
    if (role === "obtains" && next) location.href = "/";
    else if (role === "requires" && !next) location.href = "/login";
  }

  init();
})();
