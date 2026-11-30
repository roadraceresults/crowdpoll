/*
  POLL CARD — multi-instance component script.
  Adapted from designDocs/pollUserInterface/poll-card.js (research.md
  R7): all layout, sizing, color, and flip mechanics are kept
  verbatim from the reference component; only its demo data layer
  (seeded random sample polls, DOMContentLoaded auto-init of static
  markup) is replaced with live data — cards are mounted
  programmatically via window.PollCard.mount (see tabs.js), are fed
  their data by the tab that owns them through applyPoll, and submit
  via POST /api/polls/:pid/vote. A card never fetches on its own.

  SHARED POLL DATA
  Both faces of a card render from the same sorted dataset — Results-
  mode bars and Vote-mode bars must show choices in the same order
  (highest percentage first), so each card keeps one canonical, cached
  dataset (in its initPollCard closure) rather than each face
  generating its own.
*/

// Each name is the nearest CSS named colour: https://developer.mozilla.org/en-US/docs/Web/CSS/named-color
// The order is chosen so neighbouring bars do not clash. The creator's palette (src/polls/barPalette.ts) is this
// list with the Yes and No colours in front; tests/bar-palette.test.ts keeps the two in step.
const RESULTS_PALETTE_ENTRIES = [
  { name: "maroon", hex: "#880015" },
  { name: "mediumvioletred", hex: "#C8468B" },
  { name: "blue", hex: "#0808FD" },
  { name: "darkslateblue", hex: "#1A539E" },
  { name: "dodgerblue", hex: "#0695F5" },
  { name: "darkcyan", hex: "#399FA2" },
  { name: "mediumorchid", hex: "#B045B0" },
  { name: "black", hex: "#000000" },
  { name: "darkslategray", hex: "#404040" },
  { name: "gray", hex: "#7D7D7D" },
  { name: "purple", hex: "#800080" },
  { name: "orangered", hex: "#FF6601" },
  { name: "teal", hex: "#007A7E" },
  { name: "olive", hex: "#7B7924" },
  { name: "peru", hex: "#DB9044" }
];

// The Dark scheme's palette: entry i is drawn in Dark wherever entry i of the list above would be, for an
// automatic colour and for the same colour chosen by a poll's creator. Same length and order as the list above;
// Yes and No have their own Dark colours (SEMANTIC_..._DARK); any other colour (an older creator's) is drawn from
// itself in both schemes. src/polls/barPalette.ts holds the same list (RESULTS_PALETTE_DARK), for the creator's picker.
const RESULTS_PALETTE_ENTRIES_DARK = [
  { name: "mediumvioletred", hex: "#D900B6" },
  { name: "hotpink", hex: "#FF82C8" },
  { name: "royalblue", hex: "#006EFE" },
  { name: "blueviolet", hex: "#5353FE" },
  { name: "deepskyblue", hex: "#00D4FF" },
  { name: "darkturquoise", hex: "#00C1C7" },
  { name: "mediumorchid", hex: "#C434C4" },
  { name: "darkgray", hex: "#9E9E9E" },
  { name: "gainsboro", hex: "#E0E0E0" },
  { name: "yellow", hex: "#FFF500" },
  { name: "plum", hex: "#C8A8FF" },
  { name: "chocolate", hex: "#C84F00" },
  { name: "mediumspringgreen", hex: "#02F2A4" },
  { name: "olivedrab", hex: "#4F8400" },
  { name: "gold", hex: "#FFD201" }
];

/*
  The list above is the base; the palette a card draws from is that list
  repeated until it holds one entry per choice the poll may have
  (ENV_MAX_CHOICES, handed to the card as choiceBounds.maxChoices).
  Repeating the list keeps equal colors a list length apart. When the count
  leaves the last entry equal to the first, one more entry is added so
  the wrap from the end back to the start never repeats a color.
*/
const DEFAULT_PALETTE_SIZE = 50;

function expandPalette(base, count){
  const size = Math.max(Number(count) || 0, base.length);
  const out = [];
  while (out.length < size) out.push(base[out.length % base.length]);
  if (out.length > 1 && out[out.length - 1] === out[0]) out.push(base[out.length % base.length]);
  return out;
}

const RESULTS_COLOR_PALETTE = expandPalette(RESULTS_PALETTE_ENTRIES.map(e => e.hex), DEFAULT_PALETTE_SIZE);

/*
  SEMANTIC CHOICE COLORS (009-POLL-CHOICE-COLORS)
  Choices that read as "yes" or "no" get a fixed color instead of a
  palette entry, so a viewer can read the shape of an agree/disagree
  poll without reading the labels. A neutral middle answer ("Neither
  agree nor disagree", "No opinion") is tested first and gets no
  semantic color, so it takes a palette entry like any other label.
  Affirmative is tested next, so a label matching both the affirmative
  and negative lists ("Yes and no") comes out affirmative.

  Two kinds of match:
    - word rules  -- the word appears as a WHOLE word anywhere in the
      label. The boundary is letters-only: only a letter on either side
      counts as "still part of the word", so a space, hyphen, digit, or
      underscore all delimit it. Plain \b can't express this (\b treats
      digits and underscore as word characters), so the boundary is
      built from lookaround instead of \b -- that is what keeps
      "correct" inside "Incorrect" from matching, while still letting
      "Agree2"/"yes_please" match (FR-004, amended 009 mid-flight: the
      original decision treated digits/underscore as word characters
      like \b does, which kept those two out; the boundary was
      widened to letters-only after testing showed the narrower one
      unintuitive).
    - exact rules -- the whole trimmed label is that token. These are
      short enough ("y", "n") that word-matching them would fire on any
      label containing a stray "N", so they must stay whole-label only.

  The words of a neutral phrase ("no opinion") are separated by one or
  more spaces, and "don't" takes a straight or curly apostrophe.

  These regexes MUST NOT carry the `g` flag: a global regex retains
  lastIndex between .test() calls, so a module-scope one would return
  alternating true/false for identical labels and produce colors that
  depend on how many bars were checked before them.
*/

let maximizeHintDismissed = false;

function dismissMaximizeHint(){
  maximizeHintDismissed = true;
  document.documentElement.classList.add('maximize-hint-dismissed');
  document.querySelectorAll('.maximize-hint').forEach((hint) => hint.remove());
}

const SEMANTIC_AFFIRMATIVE_COLOR = '#006120';
const SEMANTIC_NEGATIVE_COLOR = '#EC0606';
// Yes and No as drawn in Dark (AFFIRMATIVE_COLOR_DARK and NEGATIVE_COLOR_DARK in src/polls/barPalette.ts).
const SEMANTIC_AFFIRMATIVE_COLOR_DARK = '#00872C';
const SEMANTIC_NEGATIVE_COLOR_DARK = '#EC0606';

const AFFIRMATIVE_WORDS = /(?:^|[^a-z])(?:yes|true|correct|agree|yay|approve|approved|approval|support|favor|favour|accept|yeah|yep|aye)(?![a-z])/i;
const NEGATIVE_WORDS = /(?:^|[^a-z])(?:no|false|incorrect|disagree|nay|disapprove|disapproved|disapproval|oppose|against|reject|nah)(?![a-z])/i;
const NEUTRAL_WORDS = /(?:^|[^a-z])(?:neither|neutral|undecided|unsure|no +opinion|no +preference|don['’]t +know|do +not +know)(?![a-z])/i;
const AFFIRMATIVE_EXACT = ['y', 'yup'];
const NEGATIVE_EXACT = ['n', 'nope'];

// Returns the semantic color for a label, or null if no rule matches
// (in which case the caller draws from the palette). A non-string or
// missing label coerces to '' and simply matches nothing.
function semanticColorFor(label){
  const text = (typeof label === 'string' ? label : '').trim();
  if (!text) return null;
  const lower = text.toLowerCase();

  if (NEUTRAL_WORDS.test(text)) return null;
  if (AFFIRMATIVE_WORDS.test(text) || AFFIRMATIVE_EXACT.includes(lower)){
    return SEMANTIC_AFFIRMATIVE_COLOR;
  }
  if (NEGATIVE_WORDS.test(text) || NEGATIVE_EXACT.includes(lower)){
    return SEMANTIC_NEGATIVE_COLOR;
  }
  return null;
}

/*
  SHARED BAR SIZING
  Both Results-mode and Vote-mode bars are sized by the same rules —
  fixed card size regardless of choice count (2–50), so bar height and
  the gap between bars are calculated from the space actually
  available, capped at RESULTS_MAX_BAR_HEIGHT and never below
  RESULTS_MIN_BAR_HEIGHT. When even the floor size can't fit every
  choice, the card shows the ones that fit and a "More choices" row
  instead — see fittingChoices.
*/

const RESULTS_MAX_BAR_HEIGHT = 50; // cap so 2–3 bars don't grow absurdly tall
const RESULTS_MIN_BAR_HEIGHT = 25;  // floor so bars stay visible at high choice counts

// Below this bar height, label/% text is hidden entirely (row becomes
// a plain colored bar) — there just isn't room to render legible text.
// Above it, font-size scales continuously between MIN and MAX (see
// scaleFontSize) so labels keep showing, just smaller, as bars shrink.
const RESULTS_COMPACT_THRESHOLD = 10;
const RESULTS_FONT_MIN = 9;   // smallest still-legible label/% size
const RESULTS_FONT_MAX = 16;  // label/% size at/above RESULTS_FONT_FULL_HEIGHT
const RESULTS_FONT_FULL_HEIGHT = 26; // bar height at which font reaches max

// Gap between bars. Spacing is reduced before bar height is: bars stay
// at their ideal/max height with up to RESULTS_GAP_MAX between them
// when there's room, spacing shrinks toward RESULTS_GAP_MIN as room
// gets tighter, and only once it hits that floor does bar height
// itself start shrinking below its ideal size — see computeBarMetrics.
const RESULTS_GAP_MAX = 20;
const RESULTS_GAP_MIN = 1;
const RESULTS_GAP_FIXED = 2;

// Interpolates label/% font-size linearly between RESULTS_FONT_MIN (at
// RESULTS_COMPACT_THRESHOLD) and RESULTS_FONT_MAX (at
// RESULTS_FONT_FULL_HEIGHT), clamped at both ends.
function scaleFontSize(barHeight){
  const t = Math.min(1, Math.max(0,
    (barHeight - RESULTS_COMPACT_THRESHOLD) / (RESULTS_FONT_FULL_HEIGHT - RESULTS_COMPACT_THRESHOLD)
  ));
  return RESULTS_FONT_MIN + t * (RESULTS_FONT_MAX - RESULTS_FONT_MIN);
}

// Side padding shrinks with font-size too, so small text isn't stuck
// with disproportionately large inset at the edges of a thin bar.
function scalePad(fontSize){
  return Math.max(5, Math.min(10, fontSize - 1));
}

// Two-phase fit, in priority order, for a count of bars that's already
// known to fit in availableHeight:
//   1. Bars at RESULTS_MAX_BAR_HEIGHT, gap shrinking from RESULTS_GAP_MAX
//      down to RESULTS_GAP_MIN as space gets tighter.
//   2. Once gap has hit RESULTS_GAP_MIN and bars at max height still
//      don't fit, gap stays at RESULTS_GAP_MIN and bar height itself
//      shrinks (down to RESULTS_MIN_BAR_HEIGHT) to fit the remaining
//      space.
function computeBarMetrics(count, availableHeight){
  // Gap needed to fit `count` bars at max height in the available space.
  const gapForMaxHeight = count > 1
    ? (availableHeight - RESULTS_MAX_BAR_HEIGHT * count) / (count - 1)
    : RESULTS_GAP_MAX;

  if (gapForMaxHeight >= RESULTS_GAP_MIN){
    // Enough room for full-height bars — just dial the gap down from
    // its max as needed (never below RESULTS_GAP_MIN).
    return {
      barHeight: RESULTS_MAX_BAR_HEIGHT,
      gap: Math.min(RESULTS_GAP_MAX, gapForMaxHeight)
    };
  }

  // Not enough room even at the minimum gap — hold gap at its floor
  // and shrink bar height to fit exactly, floored so bars stay visible.
  const barHeight = Math.max(
    RESULTS_MIN_BAR_HEIGHT,
    (availableHeight - RESULTS_GAP_MIN * (count - 1)) / count
  );
  return { barHeight, gap: RESULTS_GAP_MIN };
}

// The theoretical maximum number of bars that could ever fit in
// availableHeight, at the smallest they're allowed to get (floor
// height + minimum gap). This is a property of the available space
// alone, independent of how many choices are actually being rendered.
function computeMaxBarsAtFloor(availableHeight){
  return Math.floor((availableHeight + RESULTS_GAP_MIN) / (RESULTS_MIN_BAR_HEIGHT + RESULTS_GAP_MIN));
}

function measuredBarLayout(count, wrap){
  return computeBarMetrics(count, wrap.clientHeight);
}

const PHONE_LAYOUT_QUERY = '(max-width: 640px)';
const PHONE_BAR_HEIGHT = 30;
const PHONE_BAR_GAP = 8;
const PHONE_VOTE_ROW_HEIGHT = 48;
const BALLOT_MAXIMIZED_ABOVE_ROWS = 10;
const PHONE_BAR_PAD = 14;
const PHONE_VOTE_RADIO = 24;
const PHONE_LABEL_GAP = 12;
const COMPACT_LIMITS = { lead: 4, allUpTo: 5 };
const CARD_TOP_GAP = 16;
const MAXIMIZED_LIMITS = { lead: 10, allUpTo: 12, abovePct: 2, allAbovePct: 0 };
// A maximized card lists every choice of a poll this small, with no Show all row.
const SMALL_POLL_CHOICES = 5;

function isPhoneLayout(){
  return Boolean(window.matchMedia) && window.matchMedia(PHONE_LAYOUT_QUERY).matches;
}

function phoneBarLayout(){
  return { barHeight: PHONE_BAR_HEIGHT, gap: PHONE_BAR_GAP, phone: true };
}

function phoneVoteLayout(){
  return { barHeight: PHONE_VOTE_ROW_HEIGHT, gap: 0, phone: true };
}

function essentialChoices(sorted, ownIds, limits){
  const whole = sorted.length <= limits.allUpTo;
  const floor = whole ? limits.allAbovePct : limits.abovePct;
  let leaders = whole ? sorted : sorted.slice(0, limits.lead);
  if (floor !== undefined){
    const above = leaders.filter((choice) => choice.pct > floor);
    if (above.length > 0) leaders = above;
  }
  const shown = sorted.filter((choice) => leaders.indexOf(choice) !== -1 || ownIds.indexOf(choice.id) !== -1);
  const hidden = sorted.filter((choice) => shown.indexOf(choice) === -1);
  return { shown, hiddenCount: hidden.length, hiddenShare: hidden.reduce((sum, choice) => sum + choice.pct, 0) };
}

function fittingChoices(sorted, ownIds, places){
  const isOwn = (choice) => ownIds.indexOf(choice.id) !== -1;
  const own = sorted.filter(isOwn).slice(0, places);
  const leaders = sorted.filter((choice) => !isOwn(choice)).slice(0, places - own.length);
  const shown = sorted.filter((choice) => own.indexOf(choice) !== -1 || leaders.indexOf(choice) !== -1);
  const hidden = sorted.filter((choice) => shown.indexOf(choice) === -1);
  return { shown, hiddenCount: hidden.length, hiddenShare: hidden.reduce((sum, choice) => sum + choice.pct, 0) };
}

function maximizedBarLayout(count, bounds){
  const { minChoices, maxChoices } = bounds;
  if (maxChoices <= minChoices){
    return { barHeight: RESULTS_MAX_BAR_HEIGHT, gap: RESULTS_GAP_FIXED };
  }
  const n = Math.min(Math.max(count, minChoices), maxChoices);
  const share = (n - minChoices) / (maxChoices - minChoices);
  const barHeight = RESULTS_MAX_BAR_HEIGHT - share * (RESULTS_MAX_BAR_HEIGHT - RESULTS_MIN_BAR_HEIGHT);
  return { barHeight, gap: RESULTS_GAP_FIXED };
}

/*
  RESULTS-MODE — horizontal bar list
  Renders a card's dataset inside its .results-list, one colored bar
  per choice, longest (highest %) first.

  Bar colors are assigned semantic-first: a choice whose label reads as
  "yes" or "no" takes its fixed semantic color (see semanticColorFor
  above), and every other choice, a neutral one included, takes the next
  unused entry from RESULTS_COLOR_PALETTE in display order. Semantically
  colored choices don't consume a palette entry.
*/

// FNV-1a: http://www.isthe.com/chongo/tech/comp/fnv/
function paletteOffsetFor(pid, length = RESULTS_COLOR_PALETTE.length){
  if (typeof pid !== 'string' || !pid) return 0;
  let hash = 0x811C9DC5;
  for (let i = 0; i < pid.length; i++){
    hash ^= pid.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) % length;
}

// Assigns a color to every choice in one left-to-right pass over the
// display-ordered dataset, returning an array parallel to `data`.
//
// A whole-dataset pass rather than a per-index lookup because a choice's
// palette entry depends on how many EARLIER choices took one -- which an
// index alone can't tell you once some choices are colored by another
// rule. Both render paths call this with the same freshly sorted data,
// so they can never disagree about a bar's color.
function assignResultColors(data, paletteOffset, palette = RESULTS_COLOR_PALETTE){
  let paletteIndex = paletteOffset;
  return data.map(item => {
    const manual = manualColorOf(item);
    const semantic = semanticColorFor(item.label);
    if (semantic) return manual || semantic;
    // Only choices that reach here consume a palette entry.
    const automatic = palette[paletteIndex++ % palette.length];
    return manual || automatic;
  });
}

const MANUAL_COLOR = /^#[0-9A-Fa-f]{6}$/;

// The creator's palette: the Yes and No colours and the result colours. A stored color outside it is ignored,
// and its choice takes its Automatic color.
const CREATOR_PALETTE = new Set(
  [SEMANTIC_AFFIRMATIVE_COLOR, SEMANTIC_NEGATIVE_COLOR, ...RESULTS_PALETTE_ENTRIES.map((entry) => entry.hex)].map((hex) => hex.toUpperCase())
);

function manualColorOf(item){
  if (typeof item.color !== 'string' || !MANUAL_COLOR.test(item.color)) return null;
  const hex = item.color.toUpperCase();
  return CREATOR_PALETTE.has(hex) ? hex : null;
}

// Relative luminance as WCAG defines it: https://www.w3.org/TR/WCAG21/#dfn-relative-luminance
function luminanceOf(hex){
  const c = hex.replace('#', '');
  const r = parseInt(c.substring(0, 2), 16) / 255;
  const g = parseInt(c.substring(2, 4), 16) / 255;
  const b = parseInt(c.substring(4, 6), 16) / 255;
  const lin = v => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

const RESULTS_INK_TARGET_CONTRAST = 7;
const RESULTS_INK_START_LIGHTNESS = 0.25;
const RESULTS_INK_FLOOR_LIGHTNESS = 0.08;
const RESULTS_TRACK_TINT = 0.9;
const RESULTS_DARK_TRACK_TINT = 0.8;

function hexToRgb(hex){
  const c = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(c.substring(i, i + 2), 16) / 255);
}

// Contrast ratio as WCAG defines it: https://www.w3.org/TR/WCAG21/#dfn-contrast-ratio
function contrastRatio(a, b){
  const [hi, lo] = [luminanceOf(a), luminanceOf(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function hexToHsl(hex){
  const [r, g, b] = hexToRgb(hex);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const l = (max + min) / 2;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return [h < 0 ? h + 360 : h, s, l];
}

function hslToHex(h, s, l){
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x]
    : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return '#' + [r, g, b].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('');
}

function darkShadeOf(hex){
  const [h, s] = hexToHsl(hex);
  let l = RESULTS_INK_START_LIGHTNESS;
  let ink = hslToHex(h, s, l);
  while (contrastRatio(ink, hex) < RESULTS_INK_TARGET_CONTRAST && l > RESULTS_INK_FLOOR_LIGHTNESS + 1e-9){
    l = Math.round((l - 0.01) * 100) / 100;
    ink = hslToHex(h, s, l);
  }
  return ink;
}

// The text on a bar's fill, chosen by eye on a monitor and a phone: a stored color listed here takes its
// text color when that still reaches 4.5:1 on the fill as drawn; any other takes white or black, whichever
// contrasts more. Rules: COLOR-CONTRAST.md
const TEXT_ON_FILL_OVERRIDES = new Map(Object.entries({
  '#0695F5': '#FFFFFF',
  '#399FA2': '#FFFFFF',
  '#C8468B': '#FFFFFF',
  '#FF6601': '#FFFFFF',
  '#006120': '#FFFFFF',
  '#9E9E9E': '#FFFFFF',
  '#000000': '#FFFFFF',
  '#0808FD': '#FFFFFF',
  '#007A7E': '#FFFFFF',
  '#B045B0': '#FFFFFF',
  '#800080': '#FFFFFF',
  '#1A539E': '#FFFFFF',
  '#880015': '#FFFFFF',
  '#E0E0E0': '#000000',
  // Colours darkened until white reaches 4.5:1 (black is only just higher on them): Dark palette colours, Dark Yes,
  // No (the same in both schemes) and Light olive.
  '#00872C': '#FFFFFF',
  '#EC0606': '#FFFFFF',
  '#7B7924': '#FFFFFF',
  '#D900B6': '#FFFFFF',
  '#006EFE': '#FFFFFF',
  '#C434C4': '#FFFFFF',
  '#C84F00': '#FFFFFF',
  '#4F8400': '#FFFFFF'
}));

const RESULTS_TEXT_ON_FILL_CONTRAST = 4.5;

// A selected ballot row always has white text: its fill is the bar's, darkened until white reaches 4.5:1 on it.
function whiteTextFillOf(fill){
  const [h, s, start] = hexToHsl(fill);
  let l = start;
  let shade = fill;
  while (contrastRatio('#FFFFFF', shade) < RESULTS_TEXT_ON_FILL_CONTRAST && l > 0){
    l = Math.max(0, Math.round((l - 0.01) * 100) / 100);
    shade = hslToHex(h, s, l);
  }
  return shade;
}

function inkOnFillFor(fill, stored = fill){
  const listed = TEXT_ON_FILL_OVERRIDES.get(stored.toUpperCase());
  if (listed && contrastRatio(listed, fill) >= RESULTS_TEXT_ON_FILL_CONTRAST) return listed;
  return contrastRatio('#FFFFFF', fill) >= contrastRatio('#000000', fill) ? '#FFFFFF' : '#000000';
}

const RESULTS_LIGHT_SURFACE = '#FFFFFF';
const RESULTS_DARK_SURFACE = '#344534';
const RESULTS_TRACK_TARGET_CONTRAST = 1.5;
const RESULTS_TRACK_TINT_STEP = 0.05;
const RESULTS_DARK_INK_START_LIGHTNESS = 0.75;
const RESULTS_DARK_INK_CEILING_LIGHTNESS = 0.98;

function mixWith(hex, base, amount){
  const b = hexToRgb(base);
  return '#' + hexToRgb(hex)
    .map((v, i) => Math.round((v * (1 - amount) + b[i] * amount) * 255).toString(16).padStart(2, '0'))
    .join('');
}

function lightShadeFor(hex){
  const [h, s] = hexToHsl(hex);
  let l = RESULTS_DARK_INK_START_LIGHTNESS;
  let ink = hslToHex(h, s, l);
  while (contrastRatio(ink, hex) < RESULTS_INK_TARGET_CONTRAST && l < RESULTS_DARK_INK_CEILING_LIGHTNESS - 1e-9){
    l = Math.round((l + 0.01) * 100) / 100;
    ink = hslToHex(h, s, l);
  }
  return ink;
}

const LINE_TARGET_CONTRAST = 3;

function lineColorOn(hex, surfaceHex){
  if (!surfaceHex || contrastRatio(hex, surfaceHex) >= LINE_TARGET_CONTRAST) return hex;
  const [h, s, start] = hexToHsl(hex);
  const step = hexToHsl(surfaceHex)[2] < 0.5 ? 0.01 : -0.01;
  let l = start;
  let shade = hslToHex(h, s, l);
  while (contrastRatio(shade, surfaceHex) < LINE_TARGET_CONTRAST && (step > 0 ? l < 1 : l > 0)){
    l = Math.min(1, Math.max(0, Math.round((l + step) * 100) / 100));
    shade = hslToHex(h, s, l);
  }
  return shade.toUpperCase();
}

// The track behind a fill: the fill mixed into the card, as pale as the tint allows while still
// standing the target contrast (1.5:1 unless m3-tokens.css says otherwise) apart from the card.
function trackOn(fill, surface, maxTint, target){
  let tint = maxTint;
  let track = mixWith(fill, surface, tint);
  while (contrastRatio(track, surface) < target && tint > RESULTS_TRACK_TINT_STEP + 1e-9){
    tint = Math.round((tint - RESULTS_TRACK_TINT_STEP) * 100) / 100;
    track = mixWith(fill, surface, tint);
  }
  return track;
}

// The most card colour a track may hold, per scheme: m3-tokens.css sets them as percentages
// (--bar-track-tint, --bar-track-tint-dark); without them, the defaults above. Read once, as the
// colours are derived once per page.
function trackTintFromCss(name, fallback){
  if (typeof document === 'undefined' || typeof getComputedStyle !== 'function') return fallback;
  const value = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isFinite(value) && value > 0 && value <= 100 ? value / 100 : fallback;
}

const BAR_TRACK_TINT = trackTintFromCss('--bar-track-tint', RESULTS_TRACK_TINT);
const BAR_TRACK_TINT_DARK = trackTintFromCss('--bar-track-tint-dark', RESULTS_DARK_TRACK_TINT);

// How far a track stands from the card, per scheme: --bar-track-contrast and --bar-track-contrast-dark
// in m3-tokens.css (a ratio above 1, at most 3), else RESULTS_TRACK_TARGET_CONTRAST. Lower is paler.
function trackContrastFromCss(name, fallback){
  if (typeof document === 'undefined' || typeof getComputedStyle !== 'function') return fallback;
  const value = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isFinite(value) && value > 1 && value <= 3 ? value : fallback;
}

const BAR_TRACK_CONTRAST = trackContrastFromCss('--bar-track-contrast', RESULTS_TRACK_TARGET_CONTRAST);
const BAR_TRACK_CONTRAST_DARK = trackContrastFromCss('--bar-track-contrast-dark', RESULTS_TRACK_TARGET_CONTRAST);

function barTrackTints(){
  return { light: BAR_TRACK_TINT, dark: BAR_TRACK_TINT_DARK, contrast: BAR_TRACK_CONTRAST, contrastDark: BAR_TRACK_CONTRAST_DARK };
}

// The colour a Light palette entry, Yes or No becomes in Dark; any other colour is itself.
const DARK_TWINS = new Map([
  ...RESULTS_PALETTE_ENTRIES.slice(0, RESULTS_PALETTE_ENTRIES_DARK.length)
    .map((entry, i) => [entry.hex.toUpperCase(), RESULTS_PALETTE_ENTRIES_DARK[i].hex.toUpperCase()]),
  [SEMANTIC_AFFIRMATIVE_COLOR, SEMANTIC_AFFIRMATIVE_COLOR_DARK],
  [SEMANTIC_NEGATIVE_COLOR, SEMANTIC_NEGATIVE_COLOR_DARK]
]);

function darkTwinOf(hex){
  return DARK_TWINS.get(String(hex).toUpperCase()) || hex;
}

// A bar as drawn on a card: the stored color at 3:1 against the card (the line graph's own shade), its
// track, and the text on each. The stored color itself never changes.
function barColorsFor(stored){
  const fill = lineColorOn(stored, RESULTS_LIGHT_SURFACE);
  const track = trackOn(fill, RESULTS_LIGHT_SURFACE, BAR_TRACK_TINT, BAR_TRACK_CONTRAST);
  return { fill, track, inkOnTrack: darkShadeOf(track), inkOnFill: inkOnFillFor(fill, stored), selectedFill: whiteTextFillOf(fill) };
}

function darkBarColorsFor(stored){
  const twin = darkTwinOf(stored);
  const fill = lineColorOn(twin, RESULTS_DARK_SURFACE);
  let track = trackOn(fill, RESULTS_DARK_SURFACE, BAR_TRACK_TINT_DARK, BAR_TRACK_CONTRAST_DARK);
  let inkOnTrack = lightShadeFor(track);
  // A bright fill leaves a track too light for its pale ink to reach 7:1 on the Dark card: darken the track
  // until it does (a 7:1 track still stands apart from the card).
  for (let i = 0; i < 40 && contrastRatio(inkOnTrack, track) < RESULTS_INK_TARGET_CONTRAST; i++){
    track = mixWith(track, '#000000', RESULTS_TRACK_TINT_STEP);
    inkOnTrack = lightShadeFor(track);
  }
  return { fill, track, inkOnTrack, inkOnFill: inkOnFillFor(fill, twin), selectedFill: whiteTextFillOf(fill) };
}

const BAR_COLORS = new Map();
const BAR_COLORS_DARK = new Map();

function barColorsOf(hex){
  if (!BAR_COLORS.has(hex)) BAR_COLORS.set(hex, barColorsFor(hex));
  if (!BAR_COLORS_DARK.has(hex)) BAR_COLORS_DARK.set(hex, darkBarColorsFor(hex));
  return { light: BAR_COLORS.get(hex), dark: BAR_COLORS_DARK.get(hex) };
}

[...RESULTS_COLOR_PALETTE, SEMANTIC_AFFIRMATIVE_COLOR, SEMANTIC_NEGATIVE_COLOR].forEach(barColorsOf);

function clipToWidth(width){
  return 'inset(0 calc(100% - ' + width + ') 0 0)';
}

// TEMPORARY, for choosing the palettes: true draws every bar half filled, whatever its share (the percentage
// shown stays the real one), so each colour's fill and track can be compared. Remove once the palettes are final;
// tests/bar-palette.test.ts fails while it is true.
const PALETTE_PREVIEW_HALF_FILL = false;

function setFillWidth(row, pct){
  const shown = PALETTE_PREVIEW_HALF_FILL ? 50 : pct;
  row.querySelector('.result-fill').style.width = shown + '%';
  const overlay = row.querySelector('.result-ink-on-fill');
  if (overlay) overlay.style.clipPath = clipToWidth(shown + '%');
}

function syncInkOnFill(row){
  let overlay = row.querySelector('.result-ink-on-fill');
  if (!overlay){
    overlay = document.createElement('span');
    overlay.className = 'result-ink-on-fill';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.style.clipPath = clipToWidth(row.querySelector('.result-fill').style.width || '0%');
    row.append(overlay);
    void overlay.offsetWidth;
  }
  const copies = Array.from(row.querySelectorAll(':scope > .result-label, :scope > .result-pct')).map((text) => {
    return text.cloneNode(true);
  });
  overlay.replaceChildren(...copies);
}

function renderPollResults(wrap, list, allData, layoutFor, paletteOffset, palette, view, addOwn){
  if (!wrap || !list) return;

  const data = view ? view.shown : allData;
  const lastRow = view ? view.lastRow : null;
  const count = data.length;
  const drawnRows = count + (lastRow ? 1 : 0);

  // Measured before any DOM changes: the bar area is absolutely
  // positioned (see .bar-scroll-inner in the CSS), so the wrap's size
  // is content-independent by construction. Measuring first is what
  // lets the in-place path below skip the clear-and-rebuild entirely.
  const layout = layoutFor(drawnRows + (addOwn ? 1 : 0), wrap);
  const { barHeight, gap } = layout;
  const compact = barHeight < RESULTS_COMPACT_THRESHOLD;
  const phone = Boolean(layout.phone);

  const fontSize = scaleFontSize(barHeight);
  const pad = phone ? PHONE_BAR_PAD : scalePad(fontSize);
  placeAddOwnRow(list, addOwn, barHeight);

  // Computed once, before the in-place/rebuild fork, so both paths color
  // the bars from the same array.
  const allColors = assignResultColors(allData, paletteOffset, palette);
  const colors = view ? data.map((item) => allColors[allData.indexOf(item)]) : allColors;

  // After layout, truncate a label with an ellipsis ONLY if it (plus
  // its left padding) would occupy more than 90% of the bar's total
  // width. Otherwise the full label renders, extending past the fill
  // into the track behind it if needed. Skipped for compact rows,
  // where label text is hidden entirely.
  function applyTruncation(rows){
    if (compact) return;
    rows.forEach(({ row, label }) => {
      const rowWidth = row.getBoundingClientRect().width;
      if (phone && !rowWidth) return;
      const naturalLabelWidth = label.scrollWidth;
      const occupiedWidth = pad + naturalLabelWidth;
      const pctWidth = phone ? row.querySelector(':scope > .result-pct').getBoundingClientRect().width : 0;
      const limit = phone ? rowWidth - pctWidth - pad - PHONE_LABEL_GAP : rowWidth * 0.90;

      if (occupiedWidth > limit){
        const maxWidth = Math.max(0, limit - pad);
        label.classList.add('is-truncated');
        label.style.maxWidth = maxWidth + 'px';
        label.style.lineHeight = barHeight + 'px';
      } else {
        label.classList.remove('is-truncated');
        label.style.maxWidth = 'none';
        label.style.lineHeight = '';
      }
    });
  }

  function applyBarColors(rows){
    rows.forEach(({ row, color }) => {
      const { light, dark } = barColorsOf(color);
      row.style.setProperty('--bar-fill', light.fill);
      row.style.setProperty('--bar-track', light.track);
      row.style.setProperty('--bar-ink', light.inkOnTrack);
      row.style.setProperty('--bar-ink-on-fill', light.inkOnFill);
      row.style.setProperty('--bar-fill-dark', dark.fill);
      row.style.setProperty('--bar-track-dark', dark.track);
      row.style.setProperty('--bar-ink-dark', dark.inkOnTrack);
      row.style.setProperty('--bar-ink-on-fill-dark', dark.inkOnFill);
      row.querySelectorAll(':scope > .result-label, :scope > .result-pct').forEach((text) => {
        text.style.textShadow = 'none';
      });
      syncInkOnFill(row);
    });
  }

  /*
    IN-PLACE UPDATE vs REBUILD
    A live refresh (every ENV_POLLING_INTERVAL) normally changes only
    the percentages — same choices, same bar sizing. Rebuilding the
    list in that case would recreate every .result-fill at its CSS
    width:0% and replay the grow-in animation on every poll, which
    reads as the bars flickering back to empty every few seconds.
    So when nothing layout-affecting has changed, the existing rows
    are updated instead: each fill transitions from its current width
    to the new one, which is the same animation doing the useful half
    of its job (showing the change) without the distracting reset.

    The signature covers everything the rebuilt DOM encodes — row
    count and every size/spacing value derived from it — so a resize,
    a choice added/removed, or a switch into/out of compact mode all
    still fall through to a full rebuild.
  */
  const signature = [count, barHeight, gap, compact, fontSize, pad, phone, lastRow ? lastRow.className : '', Boolean(addOwn)].join('|');
  if (list.dataset.renderSignature === signature && barRowsOf(list).length === drawnRows){
    if (lastRow) setLastRow(list.querySelector(':scope > .more-item').firstElementChild, lastRow);
    const rows = data.map((item, i) => {
      const row = list.children[i];
      const label = row.querySelector('.result-label');
      const pctEl = row.querySelector('.result-pct');

      // Each row's colors MUST be reapplied here (applyBarColors below), not
      // just on a rebuild. Bar color is a function of the choice, but `data`
      // re-sorts by percentage on every refresh, so a given DOM row shows a
      // DIFFERENT choice after a reorder. Skipping this leaves each row
      // wearing the previous occupant's color: in a Yes/No poll where No
      // overtakes Yes, the card would render "No" green and "Yes" red --
      // silently, never on page load, only after a live vote change.
      const color = colors[i];

      row.title = item.label + ' — ' + item.pct + '%';
      row.dataset.choiceId = item.id;
      if (label){
        label.textContent = item.label;
      }
      if (pctEl){
        pctEl.textContent = item.pct + '%';
      }
      return { row, label, pct: item.pct, color };
    });
    applyTruncation(rows);
    applyBarColors(rows);
    rows.forEach(({ row, pct }) => setFillWidth(row, pct));
    return;
  }

  barRowsOf(list).forEach((row) => row.remove());
  list.style.rowGap = gap + 'px';
  const anchor = list.querySelector(':scope > .add-own-item');

  const rows = data.map((item, i) => {
    const color = colors[i];

    const row = document.createElement('li');
    row.className = 'result-row' + (compact ? ' is-compact' : '') + (phone ? ' is-phone' : '');
    row.style.height = barHeight + 'px';
    row.title = item.label + ' — ' + item.pct + '%';
    row.dataset.choiceId = item.id;

    const fill = document.createElement('span');
    fill.className = 'result-fill';

    const label = document.createElement('span');
    label.className = 'result-label';
    label.textContent = item.label;
    if (!phone) label.style.fontSize = fontSize + 'px';
    label.style.left = pad + 'px';

    const pct = document.createElement('span');
    pct.className = 'result-pct';
    pct.textContent = item.pct + '%';
    if (!phone) pct.style.fontSize = fontSize + 'px';
    pct.style.right = pad + 'px';

    row.append(fill, label, pct);
    list.insertBefore(row, anchor);

    return { row, label, pct: item.pct, color };
  });

  if (lastRow){
    const item = document.createElement('li');
    item.className = 'more-item' + (compact ? ' is-compact' : '');
    const button = document.createElement('button');
    button.type = 'button';
    setLastRow(button, lastRow);
    if (!phone){
      item.style.height = barHeight + 'px';
      button.style.fontSize = fontSize + 'px';
    }
    item.appendChild(button);
    list.insertBefore(item, anchor);
  }

  applyTruncation(rows);
  applyBarColors(rows);

  list.dataset.renderSignature = signature;

  // Animate fill widths in. Deferring past a paint is load-bearing:
  // the fills are born at the stylesheet's width:0%, and setting the
  // real width in the same frame would land before that initial state
  // was ever rendered, so there'd be nothing to transition from.
  requestAnimationFrame(() => {
    setTimeout(() => {
      rows.forEach(({ row, pct }) => setFillWidth(row, pct));
    }, 60);
  });
}

/* Every child of a bar list but the add-your-own row, which outlives the redraws so a voter's
   typing, caret and focus survive a live update. */
function barRowsOf(list){
  return Array.from(list.children).filter((child) => !child.classList.contains('add-own-item'));
}

function placeAddOwnRow(list, addOwn, barHeight){
  const held = list.querySelector(':scope > .add-own-item');
  if (held && held !== addOwn) held.hidden = true;
  if (!addOwn) return;
  addOwn.hidden = false;
  addOwn.style.height = barHeight + 'px';
  if (addOwn.parentElement !== list) list.appendChild(addOwn);
}

function setLastRow(button, lastRow){
  button.className = lastRow.className;
  button.textContent = lastRow.text;
  if (lastRow.expanded === undefined) button.removeAttribute('aria-expanded');
  else button.setAttribute('aria-expanded', String(lastRow.expanded));
}

/*
  VOTE-MODE — horizontal bar list
  Same sizing/layout technique as Results-mode (same bar layout,
  same font/pad scaling, same order — highest % first, from the same
  shared dataset), but the visual meaning of each bar is different:
  there's no proportional fill and no per-position palette color, just
  two states. Unselected choices show --choice-unselected; selected
  choices (any number — this is multi-select) show their bar colour
  across the full width of the bar. A round button at the left of each
  bar fills in solid when that choice is selected. Clicking anywhere
  on a row toggles its selection.
*/

const VOTE_RADIO_MIN = 8;
const VOTE_RADIO_MAX = 18;
const VOTE_LABEL_GAP = 6; // space between the round button and label text

// Radio button scales with bar height, same spirit as scaleFontSize,
// but never exceeds the bar's own height (avoids overflow on very
// short/compact bars).
function scaleRadioSize(barHeight){
  return Math.max(VOTE_RADIO_MIN, Math.min(VOTE_RADIO_MAX, barHeight - 2, barHeight * 0.55));
}

// The ballot's buttons are as wide as their own longest label, so "Cast these votes" keeps the button's font size.
const BALLOT_WIDTH_LABELS = { single: 'Cast this vote', multiple: 'Cast these votes', removal: 'Remove these votes' };
const LABEL_FONT_FLOOR = 9;
const fittedLabels = new WeakMap();

function fitLabel(button){
  const label = button && button.querySelector('.btn-vote-label');
  if (!label) return;
  const fitted = fittedLabels.get(button);
  if (fitted && fitted.text === label.textContent && fitted.width === label.clientWidth) return;
  label.style.fontSize = '';
  label.style.whiteSpace = '';
  let size = parseFloat(getComputedStyle(label).fontSize);
  while (label.scrollWidth > label.clientWidth && size > LABEL_FONT_FLOOR){
    size = Math.max(LABEL_FONT_FLOOR, size - 0.5);
    label.style.fontSize = size + 'px';
  }
  if (label.scrollWidth > label.clientWidth) label.style.whiteSpace = 'normal';
  fittedLabels.set(button, { text: label.textContent, width: label.clientWidth });
}

const ADD_OWN_TOO_SOON = 'Please wait a moment and try again.';
const ADD_OWN_DUPLICATE = 'This poll already has that choice.';
const ADD_OWN_FAILED = 'Your choice could not be added. Please try again.';

const keyOf = (label) => String(label).trim().replace(/\s+/g, ' ').toLowerCase();

let addOwnRowsBuilt = 0;

function isTouchOnly(){
  return Boolean(window.matchMedia) && window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(any-pointer: fine)').matches;
}

const VOTING_DATE_FORMAT = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

function votingDate(iso){
  return VOTING_DATE_FORMAT.format(new Date(iso));
}

function votingDatesLine(poll){
  const start = poll.startAt ? votingDate(poll.startAt) : '';
  const end = poll.endAt ? votingDate(poll.endAt) : '';
  if (poll.pollState === 'CLOSED') return 'Voting has closed.';
  if (poll.pollState === 'WAITING TO OPEN'){
    return end ? 'Voting opens on ' + start + ', and closes on ' + end + '.' : 'Voting opens on ' + start + '.';
  }
  // An open poll with no end date needs no sentence: the card already reads as open.
  if (!end) return '';
  return start ? 'Voting opened on ' + start + ', and closes on ' + end + '.' : 'Voting closes on ' + end + '.';
}

function votingWhoLine(poll){
  if (poll.pollVisibility !== 'Private Poll') return 'Anybody may vote in this poll.';
  if (poll.pollSharingMode === 'Invitation Only'){
    return poll.ownPoll === true ? 'Only the people you invite may vote in this poll.' : 'You have been invited to vote in this poll.';
  }
  return 'Anyone with the link may vote in this poll.';
}

// The front face votes by clicking a row, which opens the ballot with that one choice; the voting face ticks choices.
// Beside the card (the maximized view's panel) the choices are not below the text, so it does not say so.
// The maximized view ('panel', or 'maximized' for the card's own box there) words both faces alike.
// A grid front that leaves choices out ('hidden', under a More choices row) says to pick a bar first.
function votingHowLine(poll, viewer, face, place){
  const n = (poll.choices || []).length;
  const below = place === 'panel' ? '' : ' below';
  if (poll.pollState !== 'OPEN') return '';
  if (!viewer.signedIn) return 'Log in to vote.';
  if (!viewer.mayVote) return '';
  const finalVote = poll.voteMutability === 'Final-Vote Poll';
  const voted = (poll.myChoiceIds || []).length > 0;
  const front = face === 'front';
  if (finalVote && voted){
    // Maximized, both faces list every choice, so the count is left out there.
    const counted = !front && place !== 'panel' && place !== 'maximized';
    const rest = '. This poll does not allow a vote to be changed.' + (counted ? ' There are ' + n + ' choices.' : '');
    return ['You have already voted'].concat(votedForParts(poll), rest);
  }
  const verb = viewer.touchOnly ? 'press' : 'click';
  const change = finalVote ? 'After voting you may not change your vote.' : 'You may change your vote any number of times until voting closes.';
  if (place === 'panel' || place === 'maximized'){
    const multiple = poll.choiceMode === 'Multiple-Choice Poll';
    const select = 'Select one' + (multiple ? ' or more' : '') + ' of the ' + n + ' choices';
    const cast = ' Then ' + verb + ' "Cast this vote".';
    const tail = multiple ? ' This is a multiple-choice poll. ' + change : '';
    if (!voted) return select + '.' + cast + tail;
    const remove = poll.voteMutability === 'Dynamic-Vote Poll' ? ' Or "Remove this vote" if you are removing your vote.' : '';
    return ['You have voted'].concat(votedForParts(poll), '. ' + select + ' to change your vote.' + cast + remove + tail);
  }
  if (place === 'hidden' && front && !voted){
    const multiple = poll.choiceMode === 'Multiple-Choice Poll';
    const Verb = verb.charAt(0).toUpperCase() + verb.slice(1);
    return Verb + ' one of the bars below. Then select one' + (multiple ? ' or more' : '') + ' of the ' + n + ' choices. ' +
      'Followed by "Cast this vote". ' + (multiple ? 'This is a multiple-choice poll. ' : '') + change;
  }
  // After a vote, a bar on the front opens the ballot with the recorded vote selected.
  if (voted && front) return ['You have voted'].concat(votedForParts(poll), '. Select a choice' + below + ' to change your vote.');
  if (poll.choiceMode === 'Single-Choice Poll'){
    return 'Select one of the ' + n + ' choices' + below + '. Then ' + verb + ' "Cast this vote".';
  }
  const pick = front
    ? 'Select one of the ' + n + ' choices' + below + '. Then ' + verb + ' "Cast this vote".'
    : 'Select one or more of the ' + n + ' choices' + below + '. Then ' + verb + ' "Cast these votes".';
  return pick + ' This is a multiple-choice poll. ' + change;
}

// " for "A"", " for "A" and "B"" or " for "A", "B" and "C"", in the poll's order; each { label } part is a quoted
// choice label, drawn in italics. Empty when none of the recorded choices is still in the poll.
function votedForParts(poll){
  const ownIds = poll.myChoiceIds || [];
  const labels = (poll.choices || []).filter((choice) => ownIds.indexOf(choice.id) !== -1).map((choice) => ({ label: '"' + choice.label + '"' }));
  if (labels.length === 0) return [];
  const parts = [' for '];
  labels.forEach((label, i) => {
    if (i > 0) parts.push(i === labels.length - 1 ? ' and ' : ', ');
    parts.push(label);
  });
  return parts;
}

// Whether clamped text hides a line. With tight line spacing the glyphs and the icon reach a few pixels past the last
// line, which scrollHeight counts; only overflow of at least half a line is text the clamp hides.
function clampHidesText(text){
  const line = parseFloat(getComputedStyle(text).lineHeight) || 0;
  return text.scrollHeight - text.clientHeight > line / 2;
}

// A sentence is a string, or an array of strings and { label } parts.
function sentenceText(sentence){
  return Array.isArray(sentence) ? sentence.map((part) => typeof part === 'string' ? part : part.label).join('') : sentence;
}

function votingInstructionSentences(poll, viewer, face, place){
  // Once a poll has closed, that is all there is to say.
  if (poll.pollState === 'CLOSED') return [votingDatesLine(poll)];
  return [votingHowLine(poll, viewer, face, place), votingDatesLine(poll), votingWhoLine(poll)].filter((sentence) => sentenceText(sentence) !== '');
}

// The panel's lines: one per sentence, split after a period that ends one, never inside a choice label.
function panelInstructionLines(sentences){
  const lines = [];
  let line = [];
  sentences.forEach((sentence) => {
    (Array.isArray(sentence) ? sentence : [sentence]).forEach((part) => {
      if (typeof part !== 'string'){ line.push(part); return; }
      part.split(/(?<=\.)\s+/).forEach((piece, i, pieces) => {
        if (piece) line.push(piece);
        if (i < pieces.length - 1 && line.length){ lines.push(line); line = []; }
      });
    });
    if (line.length){ lines.push(line); line = []; }
  });
  return lines;
}

function votingInstructionLines(poll, viewer, face){
  return votingInstructionSentences(poll, viewer, face).map(sentenceText);
}

function addOwnPlaceholder(){
  return 'You may enter your own choice, then press ' + (isTouchOnly() ? '↵' : 'Enter') + '.';
}

function createAddOwnRow(wrap, maxLength){
  const supportId = 'add-own-support-' + ++addOwnRowsBuilt;
  const item = document.createElement('li');
  item.className = 'add-own-item';
  item.hidden = true;
  const input = document.createElement('input');
  input.className = 'add-own-input';
  input.type = 'text';
  input.autocomplete = 'off';
  input.setAttribute('enterkeyhint', 'enter');
  input.maxLength = maxLength;
  input.placeholder = addOwnPlaceholder();
  input.setAttribute('aria-label', 'Add your own choice');
  input.setAttribute('aria-describedby', supportId);
  const counter = document.createElement('span');
  counter.className = 'add-own-counter';
  counter.setAttribute('aria-hidden', 'true');
  item.append(input, counter);
  const support = document.createElement('p');
  support.className = 'add-own-support';
  support.id = supportId;
  support.setAttribute('aria-live', 'polite');
  support.hidden = true;
  wrap.after(support);
  return { item, input, counter, support };
}

// colorOf(item) is the hex the choice's bar has on the front face; a selected row is drawn in that bar's colours.
function renderVotingOptions(wrap, list, data, layoutFor, addOwn, colorOf){
  if (!wrap || !list) return;

  const count = data.length;

  barRowsOf(list).forEach((row) => row.remove());

  const layout = layoutFor(count + (addOwn ? 1 : 0), wrap);
  const { barHeight, gap } = layout;
  const compact = barHeight < RESULTS_COMPACT_THRESHOLD;

  const phone = Boolean(layout.phone);
  placeAddOwnRow(list, addOwn, barHeight);
  const anchor = list.querySelector(':scope > .add-own-item');

  list.style.rowGap = gap + 'px';

  const fontSize = scaleFontSize(barHeight);
  const pad = phone ? PHONE_BAR_PAD : scalePad(fontSize);
  const radioSize = phone ? PHONE_VOTE_RADIO : scaleRadioSize(barHeight);
  const labelLeft = pad + radioSize + (phone ? PHONE_LABEL_GAP : VOTE_LABEL_GAP);

  const rows = data.map((item, i) => {
    const row = document.createElement('li');
    row.className = 'vote-row'
      + (item.selected ? ' is-selected' : '')
      + (compact ? ' is-compact' : '')
      + (phone ? ' is-phone' : '');
    row.style.height = barHeight + 'px';
    row.dataset.index = i;
    row.dataset.choiceId = item.id;
    const hex = colorOf ? colorOf(item) : null;
    if (hex){
      const { light, dark } = barColorsOf(hex);
      row.style.setProperty('--bar-fill', light.fill);
      row.style.setProperty('--bar-ink-on-fill', light.inkOnFill);
      row.style.setProperty('--bar-fill-dark', dark.fill);
      row.style.setProperty('--bar-ink-on-fill-dark', dark.inkOnFill);
      row.style.setProperty('--bar-fill-selected', light.selectedFill);
      row.style.setProperty('--bar-fill-selected-dark', dark.selectedFill);
    }
    const labelText = item.label;
    row.title = labelText;

    const radio = document.createElement('span');
    radio.className = 'vote-radio' + (item.selected ? ' is-selected' : '');
    radio.style.width = radioSize + 'px';
    radio.style.height = radioSize + 'px';
    radio.style.left = pad + 'px';
    row.appendChild(radio);

    let label = null;
    if (!compact){
      label = document.createElement('span');
      label.className = 'vote-label';
      label.textContent = labelText;
      if (!phone) label.style.fontSize = fontSize + 'px';
      label.style.left = labelLeft + 'px';
      row.appendChild(label);
    }

    list.insertBefore(row, anchor);
    return { row, label };
  });

  // Same width-based truncation approach as Results-mode, just offset
  // by the round button's width instead of starting at the row edge.
  if (!compact){
    rows.forEach(({ row, label }) => {
      const rowWidth = row.getBoundingClientRect().width;
      const naturalLabelWidth = label.scrollWidth;
      const occupiedWidth = labelLeft + naturalLabelWidth;
      const limit = rowWidth * 0.90;

      if (occupiedWidth > limit){
        const maxWidth = Math.max(0, limit - labelLeft);
        label.classList.add('is-truncated');
        label.style.maxWidth = maxWidth + 'px';
        label.style.lineHeight = barHeight + 'px';
      } else {
        label.classList.remove('is-truncated');
        label.style.maxWidth = 'none';
        label.style.lineHeight = '';
      }
    });
  }
}

/*
  CARD INSTANCES
  initPollCard wires one .card-viewport: flip buttons, vote-row
  toggling, and the card's own cached dataset.
  All lookups are class-based and scoped to the viewport, so the same
  markup can repeat any number of times per page (see
  contracts/poll-card-component.md in the feature spec for the markup
  contract). Both faces re-render together so they always reflect the
  same underlying data and stay correctly sized as the card's
  container changes size. Bar resizing never changes the card's own
  size — see poll-card.css (.card-flip / .card-face) — and front/back
  always match because both faces share the same sizing logic and
  render from the same underlying dataset.
*/

function initPollCard(viewport, opts){
  const cardFlip = viewport.querySelector('.card-flip');
  if (!cardFlip) return null;
  opts = opts || {};

  // ---- Face elements ----
  const resultsWrap = viewport.querySelector('.results-scroll-wrap');
  const resultsList = viewport.querySelector('.results-list');

  const votingWrap = viewport.querySelector('.voting-scroll-wrap');
  const votingList = viewport.querySelector('.voting-list');

  const submitBtn = viewport.querySelector('.submit-vote-btn');

  // 007-closed-state: front (Live Results link/Vote) and back (choice
  // bars/Submit vote) elements swapped for a closed message once a poll
  // closes — see updateClosedState() below.
  const liveLink = viewport.querySelector('.live-link');
  const liveBars = viewport.querySelector('.live-bars');
  const liveX = viewport.querySelector('.live-x');
  const removeMode = typeof opts.onClose === 'function';
  const bookmarkBtns = viewport.querySelectorAll('.bookmark-btn');
  const shareBtns = viewport.querySelectorAll('.share-btn');
  const voteNoticeFront = viewport.querySelector('.card-front .poll-vote-notice');
  const closedMessageFront = viewport.querySelector('.card-front .poll-closed-message');
  const editingMessageFront = viewport.querySelector('.card-front .poll-editing-message');
  const stateMessageFront = viewport.querySelector('.card-front .poll-state-message');
  const blockedMessageFront = viewport.querySelector('.card-front .poll-blocked-message');
  const closedMessageBack = viewport.querySelector('.poll-closed-message--back');
  const voteErrorBack = viewport.querySelector('.card-back .poll-vote-error');
  const notesBox = viewport.querySelector('.card-front .poll-notes');
  const notesText = notesBox?.querySelector('.poll-notes-text');
  const notesBody = notesBox?.querySelector('.poll-notes-body');
  const notesMore = notesBox?.querySelector('.poll-notes-more');
  const instructionFront = viewport.querySelector('.card-front .voting-instruction');
  const instructionBack = viewport.querySelector('.card-back .voting-instruction');

  // ---- This card's dataset ----
  // `poll` is the latest PollDetail from GET /api/polls/:pid; `data` is
  // the render dataset both faces share (reference invariant: sorted by
  // percentage descending, selections carried on the items).
  let poll = null;
  let data = null;
  /* 012 FR-045: the voter's in-progress selection, held independently of the flip
     state so it survives a flip the system forced (W1/W3) and is restored when the
     poll reopens (W5). null means "nothing pending — use the recorded vote". */
  let pendingSelection = null;
  let layoutFor = measuredBarLayout;
  const palette = expandPalette(RESULTS_PALETTE_ENTRIES.map(e => e.hex), opts.choiceBounds && opts.choiceBounds.maxChoices);
  const paletteOffset = paletteOffsetFor(opts.pid, palette.length);
  let isMaximized = false;
  let choiceView = 'essential';
  let ballotHeldUntil = 0;
  // Set while a ballot that a grid bar opened maximized is shown: casting it returns to the grid.
  let castReturnsToGrid = false;

  function resultsLayoutFor(count, wrap){
    return isPhoneLayout() ? phoneBarLayout() : layoutFor(count, wrap);
  }

  function votingLayoutFor(count, wrap){
    return isPhoneLayout() ? phoneVoteLayout() : layoutFor(count, wrap);
  }

  function essential(){
    return essentialChoices(data, (poll && poll.myChoiceIds) || [], isMaximized ? MAXIMIZED_LIMITS : COMPACT_LIMITS);
  }

  function capacity(wrap){
    return wrap.clientHeight === 0 ? Infinity : computeMaxBarsAtFloor(wrap.clientHeight);
  }

  function ballotRows(){
    return data.length + (showsAddOwnRow() ? 1 : 0);
  }

  function ballotOpensMaximized(){
    if (!data || isMaximized) return false;
    if (ballotRows() > BALLOT_MAXIMIZED_ABOVE_ROWS) return true;
    return isPhoneLayout() ? essential().hiddenCount > 0 : ballotRows() > capacity(votingWrap);
  }

  function votedChoices(){
    const ownIds = (poll && poll.myChoiceIds) || [];
    if (!data.some((choice) => choice.pct >= 1)) return data;
    return data.filter((choice) => choice.pct >= 1 || ownIds.indexOf(choice.id) !== -1);
  }

  function fitting(){
    const places = capacity(resultsWrap);
    const addOwn = showsAddOwnRow() ? 1 : 0;
    if (data.length <= places - addOwn) return { shown: data, hiddenCount: 0, hiddenShare: 0 };
    return fittingChoices(data, (poll && poll.myChoiceIds) || [], Math.max(0, places - 1 - addOwn));
  }

  function rankedView(){
    const { shown, hiddenCount, hiddenShare } = isMaximized || isPhoneLayout() ? essential() : fitting();
    const share = poll.choiceMode === 'Single-Choice Poll' ? ' · ' + hiddenShare + '%' : '';
    if (!isMaximized){
      return { shown, lastRow: hiddenCount === 0 ? null : { className: 'more-row', text: 'More choices' + share } };
    }
    // Maximized outside the phone layout, the front lists every choice, as the voting face does.
    if (!isPhoneLayout()) return { shown: data, lastRow: null };
    if (data.length <= SMALL_POLL_CHOICES) return { shown: data, lastRow: null };
    // Opened from More choices: the same "Show all" row, with the share of the choices left out.
    if (choiceView === 'voted'){
      const voted = votedChoices();
      if (voted.length < data.length){
        const rest = data.filter((choice) => voted.indexOf(choice) === -1).reduce((sum, choice) => sum + choice.pct, 0);
        const restShare = poll.choiceMode === 'Single-Choice Poll' ? ' · ' + rest + '%' : '';
        return { shown: voted, lastRow: { className: 'show-all-row', text: 'Show all ' + data.length + ' choices' + restShare, expanded: false } };
      }
    }
    if (hiddenCount === 0) return { shown, lastRow: null };
    if (choiceView !== 'essential'){
      return { shown: data, lastRow: { className: 'show-all-row', text: 'Show fewer choices', expanded: true } };
    }
    return { shown, lastRow: { className: 'show-all-row', text: 'Show all ' + data.length + ' choices' + share, expanded: false } };
  }

  function inDisplayOrder(choices){
    if (!poll || poll.choicesInEnteredOrder !== true) return choices;
    return choices.slice().sort((a, b) => a.position - b.position);
  }

  function resultsView(){
    const view = rankedView();
    return { shown: inDisplayOrder(view.shown), lastRow: view.lastRow };
  }

  function ballot(){
    return ballotOpensMaximized() && !cardFlip.classList.contains('is-flipped') ? [] : inDisplayOrder(data);
  }

  function renderBallot(){
    const hexById = new Map(resultColors().map((c) => [c.id, c.hex]));
    renderVotingOptions(votingWrap, votingList, ballot(), votingLayoutFor, shownAddOwnItem('vote'), (item) => hexById.get(item.id));
  }

  function rebuildData(selectedIds){
    data = poll.choices.map((c) => ({
      id: c.id,
      label: c.label,
      position: c.position,
      color: c.color,
      pct: c.pct,
      count: c.count || 0,
      selected: selectedIds.indexOf(c.id) !== -1
    }));
    data.sort((a, b) => b.pct - a.pct);
  }

  function selectedIds(){
    return data ? data.filter((d) => d.selected).map((d) => d.id) : [];
  }

  function recordedChoiceIds(){
    return (poll && poll.myChoiceIds) || [];
  }

  function selectionChanged(){
    const recorded = recordedChoiceIds();
    const selected = selectedIds();
    return selected.length !== recorded.length || selected.some((id) => recorded.indexOf(id) === -1);
  }

  // A vote the viewer may still change; an empty selection then removes it.
  function holdsVote(){
    return Boolean(poll) && poll.voteMutability === 'Dynamic-Vote Poll' && (poll.myChoiceIds || []).length > 0;
  }

  const topRow = viewport.querySelector('.actions--top');
  const topSubmitBtn = viewport.querySelector('.top-submit-btn');

  function syncTopRow(){
    if (!topRow || !submitBtn) return;
    const shown = isMaximized && !isPhoneLayout() && Boolean(poll) && poll.choices.length >= 10 && !submitBtn.hidden;
    topRow.hidden = !shown;
    topSubmitBtn.querySelector('.btn-vote-label').textContent = submitBtn.querySelector('.btn-vote-label').textContent;
    const sizers = submitBtn.querySelectorAll('.btn-vote-sizer');
    topSubmitBtn.querySelectorAll('.btn-vote-sizer').forEach((el, i) => { el.textContent = sizers[i] ? sizers[i].textContent : ''; });
    topSubmitBtn.disabled = submitBtn.disabled;
    topSubmitBtn.hidden = submitBtn.hidden;
    if (shown) fitLabel(topSubmitBtn);
  }

  function updateSubmitState(){
    if (!submitBtn) return;
    const empty = selectedIds().length === 0;
    const removal = empty && holdsVote();
    submitBtn.disabled = !selectionChanged() || (empty && !removal) || Boolean(viewerBlockedReason());
    const label = submitBtn.querySelector('.btn-vote-label');
    const removing = recordedChoiceIds().length >= 2 ? 'Remove these votes' : 'Remove this vote';
    if (label) label.textContent = removal ? removing : (selectedIds().length >= 2 ? 'Cast these votes' : 'Cast this vote');
    fitLabel(submitBtn);
    syncTopRow();
    if (opts.onSelection) opts.onSelection(opts.pid, selectedIds().length);
    syncLeavePrompt();
  }

  /** 012 FR-058: a refused vote must say why, on the face the voter is looking at. */
  function showVoteError(message){
    if (!voteErrorBack) return;
    voteErrorBack.textContent = message;
    voteErrorBack.hidden = false;
  }

  function clearVoteError(){
    if (voteErrorBack) voteErrorBack.hidden = true;
  }

  let shownNotesHtml = '';

  function setNotes(html){
    if (!notesBox) return;
    if (html !== shownNotesHtml){
      notesBody.innerHTML = html;
      shownNotesHtml = html;
    }
    notesBox.hidden = !html;
    decideNotesMore();
  }

  // While read more shows, the notes' last line is cut to half its width (is-clipped: the .poll-notes-cut float),
  // and read more sits in the other half; notes longer than the lines shown end in an ellipsis there. Whether
  // they are longer is measured without that cut.
  function decideNotesMore(){
    if (!notesBox || notesBox.hidden) return;
    notesText.classList.remove('is-clipped');
    const overflows = clampHidesText(notesText);
    const showMore = Boolean(poll && poll.hasMoreNotes) || overflows;
    notesText.classList.toggle('is-clipped', showMore);
    notesMore.hidden = !showMore;
  }

  if (notesText && typeof ResizeObserver === 'function') new ResizeObserver(decideNotesMore).observe(notesText);

  // The bars are sized for the height their area has when drawn. When that height changes with
  // no window resize (the title rewrapping once its web font arrives, the notes' "Read more"
  // appearing), they are drawn again; otherwise the last bar is cut off until the next render.
  if (typeof ResizeObserver === 'function'){
    const drawnFor = new Map();
    const areas = new ResizeObserver(() => {
      const changed = [resultsWrap, votingWrap].some((wrap) => wrap && drawnFor.get(wrap) !== wrap.clientHeight);
      [resultsWrap, votingWrap].forEach((wrap) => { if (wrap) drawnFor.set(wrap, wrap.clientHeight); });
      if (changed) render();
    });
    [resultsWrap, votingWrap].forEach((wrap) => { if (wrap) areas.observe(wrap); });
  }

  function setText(){
    viewport.querySelectorAll('.poll-title').forEach((el) => { el.textContent = poll.title; });
    viewport.querySelectorAll('.poll-subtitle').forEach((el) => { el.textContent = poll.subtitle || ''; });
    setNotes(poll.notesPreviewHtml || '');
    // The ballot's buttons take their own labels' width; fitLabel shrinks a longer label into what is left.
    const widths = [
      poll.choiceMode === 'Multiple-Choice Poll' ? BALLOT_WIDTH_LABELS.multiple : BALLOT_WIDTH_LABELS.single,
      poll.voteMutability === 'Dynamic-Vote Poll' ? BALLOT_WIDTH_LABELS.removal : ''
    ];
    if (submitBtn) submitBtn.querySelectorAll('.btn-vote-sizer').forEach((el, i) => { el.textContent = widths[i] || ''; });
    // FR-022: totals alongside the results (app addition; see site.css).
    // 008 FR-004/FR-005: written to both faces' copies from one composition
    // in one call, so they can never show different values.
    // FIX022/TWEAK02/TWEAK03: the count is of participants who voted. Only a
    // multiple-choice poll says "voters", where the votes cast can differ; on a
    // single-choice poll the two counts are the same, so it reads "votes".
    const noun = poll.choiceMode === 'Multiple-Choice Poll' ? ' voter' : ' vote';
    let text = poll.totalVoted + noun + (poll.totalVoted === 1 ? '' : 's');
    if (typeof poll.totalNotYetVoted === 'number' && poll.totalNotYetVoted > 0){
      text += ' · ' + poll.totalNotYetVoted + ' not yet voted';
    }
    viewport.querySelectorAll('.poll-totals').forEach((el) => { el.textContent = text; });
    // On the personal tabs, why this poll is listed. "You voted" shares the count's
    // line; the other reasons take a line of their own. Your Polls says nothing: every
    // poll in it was created by the viewer.
    const reasons = opts.tab === 'your-polls' || !Array.isArray(poll.listedBecause) ? [] : poll.listedBecause;
    // A private poll says so on the same line, on every tab, after "You voted".
    const votedEl = viewport.querySelector('.poll-voted');
    if (votedEl){
      const marks = [];
      if (reasons.indexOf('voted') !== -1) marks.push('You voted');
      if (poll.pollVisibility === 'Private Poll') marks.push('Private');
      votedEl.textContent = marks.join(' · ');
      showVotedLine();
    }
    // Anonymous Votes applies to private polls only; the server then hides who chose what from the creator.
    const anonymousEl = viewport.querySelector('.poll-anonymous');
    if (anonymousEl) anonymousEl.hidden = !poll.anonymousVotes;
    const because = viewport.querySelector('.poll-listed-because');
    if (because){
      const words = { invited: 'You were invited', linked: 'You opened the link', created: 'Your poll', bookmarked: 'You are following', trending: 'Trending' };
      const parts = reasons.map((r) => words[r]).filter(Boolean);
      because.textContent = parts.join(' · ');
      because.hidden = parts.length === 0;
    }
    const rulesEl = viewport.querySelector('.poll-ballot-rules');
    if (rulesEl){
      const rules = [];
      if (poll.choiceMode === 'Multiple-Choice Poll') rules.push('Multiple-choice poll');
      if (poll.voteMutability === 'Dynamic-Vote Poll') rules.push('You may change your vote');
      rulesEl.textContent = rules.join(' · ');
      rulesEl.hidden = rules.length === 0;
    }
  }

  // 007-closed-state FR-003: date-only, no time -- compact for the space
  // this message occupies (research.md R4).
  function formatClosedDate(isoString){
    return new Date(isoString).toLocaleDateString();
  }

  // 007-closed-state: swaps the Live Results link/Vote button (front) and
  // the choice bars/Submit vote button (back) for a closed message once a
  // poll closes (FR-001/002/004/005/006, contracts/ui-contracts.md).
  // .back-btn is never touched here, so it stays usable (FR-007).
  /*
    012 US6 (FR-042/FR-042a/FR-043): while a poll is being edited the card shows its
    FRONT face carrying one message, in place of both the Vote and Live Results
    controls. It takes precedence over the closed-poll message: a closed poll can
    still be opened for editing, and "try again shortly" is the actionable truth in
    that moment — the closed message returns when editing ends.
  */
  var EDITING_MESSAGE =
    'This poll is momentarily unavailable to cast a vote. Please try again shortly.';

  function isEditing(){
    return !!poll && poll.pollState === 'EDITING';
  }

  /*
    012 FR-057: this viewer may not vote in this poll — banned, not invited, or the
    poll is full. The server has always refused these (004 FR-028); what it never did
    was tell the card, so the card offered a Vote button, then a Submit button, then
    swallowed the refusal. Say it once, up front, on the front face.
  */
  function viewerBlockedReason(){
    if (viewerMayNotVote()) return 'You do not have permission to vote.';
    return poll && poll.canVote === false ? (poll.voteBlockedReason || '') : '';
  }

  // The logged-in viewer's grants, from /api/me: a rendering hint, re-checked by the vote route.
  function viewerMayNotVote(){
    const me = window.Session && window.Session.getSession();
    const granted = me && Array.isArray(me.permissions) ? me.permissions : null;
    if (!granted) return false;
    return !granted.includes('Administrator') && !granted.includes('Vote on Polls');
  }

  function updateBlockedState(){
    const reason = viewerBlockedReason();
    if (blockedMessageFront){
      blockedMessageFront.hidden = !reason;
      blockedMessageFront.textContent = reason;
    }
    if (!reason) return;
    // Results stay visible — a public poll is still readable. Only the ballot is withdrawn.
    if (submitBtn) submitBtn.hidden = true;
    if (cardFlip.classList.contains('is-flipped')) cardFlip.classList.remove('is-flipped');
  }

  function updateEditingState(){
    const editing = isEditing();
    if (editingMessageFront) {
      editingMessageFront.hidden = !editing;
      editingMessageFront.textContent = editing ? EDITING_MESSAGE : '';
    }
    if (!editing) return;
    // Precedence: whatever the underlying state, nothing else claims the slot.
    if (liveLink && !removeMode) liveLink.hidden = true;
    if (closedMessageFront) closedMessageFront.hidden = true;
    // W1/W3: the card ends on the front face. The selection is not discarded —
    // it lives in pendingSelection and is restored when the poll reopens (W5).
    if (cardFlip.classList.contains('is-flipped')){
      pendingSelection = selectedIds();
      cardFlip.classList.remove('is-flipped');
    }
  }

  function updateClosedState(){
    const closed = !!poll && poll.pollState === 'CLOSED';
    const dateText = closed ? formatClosedDate(poll.endAt) : '';

    if (liveLink && !removeMode) liveLink.hidden = closed;
    if (closedMessageFront){
      closedMessageFront.hidden = !closed;
      closedMessageFront.textContent = closed ? 'Poll closed on ' + dateText : '';
    }

    if (votingWrap) votingWrap.hidden = closed;
    if (submitBtn) submitBtn.hidden = closed;
    if (closedMessageBack){
      closedMessageBack.hidden = !closed;
      closedMessageBack.textContent = closed ? 'This Poll closed on ' + dateText : '';
    }
    // A viewer who may not vote is told so whatever the poll's state; the editing
    // message still outranks everything, so it is applied last.
    updateBlockedState();
    updateEditingState();
  }

  /*
    A creator follows a poll before it launches from Your Polls, so that tab says the
    poll's state (and why it was rejected). A poll that is not open for voting offers no
    vote, no Live Results and no Watch, on any tab.
  */
  var STATE_TITLES = {
    'INITIALIZED': 'Initialized',
    'EDITING': 'Editing',
    'AWAITING APPROVAL': 'Awaiting Approval',
    'REJECTED': 'Rejected',
    'ARCHIVED': 'Archived'
  };
  var NOT_VOTABLE_STATES = ['INITIALIZED', 'AWAITING APPROVAL', 'REJECTED', 'ARCHIVED'];

  function updateStateMessage(){
    const state = poll ? poll.pollState : '';
    const title = STATE_TITLES[state];
    if (stateMessageFront){
      const shown = Boolean(title) && opts.tab === 'your-polls';
      const reason = shown && state === 'REJECTED' && poll.rejectionReason ? ' — ' + poll.rejectionReason : '';
      stateMessageFront.hidden = !shown;
      stateMessageFront.textContent = shown ? title + reason : '';
    }
    if (NOT_VOTABLE_STATES.indexOf(state) === -1) return;
    if (submitBtn) submitBtn.hidden = true;
    if (liveLink && !removeMode) liveLink.hidden = true;
    bookmarkBtns.forEach((btn) => { btn.hidden = true; });
    syncTitleIcons();
    if (cardFlip.classList.contains('is-flipped')) cardFlip.classList.remove('is-flipped');
  }

  /* .has-bookmark tells the stylesheet the Follow button shows, where :has() would — Chromium before 105
     (Opera 83) has no :has(). */
  function syncTitleIcons(){
    bookmarkBtns.forEach((btn) => {
      const row = btn.closest('.poll-title-row');
      if (row) row.classList.toggle('has-bookmark', !btn.hidden && getComputedStyle(btn).display !== 'none');
    });
  }

  var SHAREABLE_STATES = ['WAITING TO OPEN', 'OPEN', 'CLOSED'];

  function syncShare(){
    const shown = Boolean(poll) && !poll.notPublished && SHAREABLE_STATES.indexOf(poll.pollState) !== -1;
    shareBtns.forEach((btn) => {
      btn.hidden = !shown;
      if (shown) btn.setAttribute('aria-label', 'Share poll: ' + poll.title);
      btn.closest('.poll-title-row').classList.toggle('has-share', shown);
    });
  }

  /* Private polls whose creator lets voters add choices: offered to whom a vote is open,
     until their final vote (the creator excepted). The server checks it all again. */
  function mayAddChoice(){
    if (!poll || poll.pollVisibility !== 'Private Poll' || !poll.votersAddChoices) return false;
    if (poll.pollState !== 'OPEN' || poll.canVote === false) return false;
    const me = window.Session && window.Session.getSession();
    if (!me) return false;
    const granted = Array.isArray(me.permissions) ? me.permissions : null;
    if (granted && !granted.includes('Administrator') && !(granted.includes('Vote on Polls') && granted.includes('View Polls'))) return false;
    const finalVoteCast = poll.voteMutability === 'Final-Vote Poll' && (poll.myChoiceIds || []).length > 0;
    return !finalVoteCast || poll.ownPoll === true;
  }

  const maxChoices = (opts.choiceBounds && opts.choiceBounds.maxChoices) || 50;
  const choiceLabelMax = (opts.choiceBounds && opts.choiceBounds.choiceLabelMax) || 35;

  function showsAddOwnRow(){
    return mayAddChoice() && poll.choices.length < maxChoices && !isEditing() && !poll.notPublished;
  }

  const addOwnRows = { results: null, vote: null };

  function addOwnRow(face){
    if (!addOwnRows[face]){
      addOwnRows[face] = createAddOwnRow(face === 'vote' ? votingWrap : resultsWrap, choiceLabelMax);
      wireAddOwnRow(addOwnRows[face], face);
    }
    return addOwnRows[face];
  }

  function addOwnInUse(face){
    const row = addOwnRows[face];
    return Boolean(row) && (row.input.value !== '' || document.activeElement === row.input);
  }

  function focusAfterFilling(face){
    const primary = face === 'vote' ? submitBtn : null;
    const target = primary && !primary.hidden && !primary.disabled
      ? primary
      : viewport.querySelector((face === 'vote' ? '.card-back' : '.card-front') + ' .maximize-btn');
    if (target) target.focus();
  }

  function wireAddOwnRow(row, face){
    const { input, counter, support } = row;
    let busy = false;

    function showSupport(text){
      support.textContent = text;
      support.hidden = !text;
      if (text) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }

    function isListed(){
      const key = keyOf(input.value);
      return key !== '' && Boolean(poll) && poll.choices.some((choice) => keyOf(choice.label) === key);
    }

    function update(){
      counter.textContent = input.value ? input.value.length + ' / ' + choiceLabelMax : '';
      showSupport(isListed() ? ADD_OWN_DUPLICATE : '');
    }

    async function add(){
      const label = input.value.trim();
      if (busy || label === '' || isListed()) return;
      busy = true;
      input.setAttribute('aria-busy', 'true');
      const result = await saveChoice(label);
      busy = false;
      input.removeAttribute('aria-busy');
      if (result.ok){
        input.value = '';
        update();
        if (window.SharePoll) window.SharePoll.snackbar('Choice added');
        if (poll.choices.length >= maxChoices) focusAfterFilling(face);
        else input.focus();
        return;
      }
      showSupport(result.status === 429 ? ADD_OWN_TOO_SOON : result.error || ADD_OWN_FAILED);
      input.focus();
    }

    input.addEventListener('input', update);
    input.addEventListener('paste', (event) => {
      const pasted = event.clipboardData && event.clipboardData.getData('text');
      if (typeof pasted !== 'string') return;
      event.preventDefault();
      const flat = pasted.replace(/\r\n|\r|\n/g, ' ');
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? input.value.length;
      const room = choiceLabelMax - (input.value.length - (end - start));
      const inserted = flat.slice(0, Math.max(0, room));
      input.value = input.value.slice(0, start) + inserted + input.value.slice(end);
      const caret = start + inserted.length;
      input.setSelectionRange(caret, caret);
      update();
    });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Escape'){
        input.value = '';
        update();
        return;
      }
      if (event.key !== 'Enter') return;
      event.preventDefault();
      add();
    });
  }

  function clearAddOwnRows(){
    Object.values(addOwnRows).forEach(clearAddOwnRow);
  }

  function shownAddOwnItem(face){
    return showsAddOwnRow() ? addOwnRow(face).item : null;
  }

  function clearAddOwnRow(row){
    if (!row) return;
    row.input.value = '';
    row.counter.textContent = '';
    row.support.textContent = '';
    row.support.hidden = true;
    row.input.removeAttribute('aria-invalid');
  }

  function syncAddOwnRows(){
    const shown = showsAddOwnRow();
    Object.values(addOwnRows).forEach((row) => {
      if (!row) return;
      row.input.placeholder = addOwnPlaceholder();
      if (!shown) clearAddOwnRow(row);
    });
  }

  function render(){
    if (!data) return;
    votingList?.classList.toggle('is-multi', Boolean(poll) && poll.choiceMode !== 'Single-Choice Poll');
    if (!isPhoneLayout() && ballotOpensMaximized() && cardFlip.classList.contains('is-flipped') && !addOwnInUse('vote')){
      pendingSelection = selectedIds();
      cardFlip.classList.remove('is-flipped');
    }
    renderPollResults(resultsWrap, resultsList, data, resultsLayoutFor, paletteOffset, palette, resultsView(), shownAddOwnItem('results'));
    renderBallot();
    syncAddOwnRows();
    updateSubmitState();
    updateClosedState();
    updateActionButtons();
    updateStateMessage();
    syncVotableBars();
    syncVotingInstruction();
    syncLeavePrompt();
    fitLabel(submitBtn);
    syncTopRow();
  }

  function mayOpenBallot(){
    if (!poll || poll.notPublished || opts.showVote === false) return false;
    if (poll.pollState === 'CLOSED' || NOT_VOTABLE_STATES.indexOf(poll.pollState) !== -1) return false;
    return !isEditing() && !viewerBlockedReason();
  }

  function syncVotableBars(){
    if (!resultsList) return;
    const votable = mayOpenBallot();
    resultsList.querySelectorAll(':scope > .result-row').forEach((row) => {
      row.classList.toggle('is-votable', votable);
      if (votable){
        const item = data.find((choice) => choice.id === row.dataset.choiceId);
        row.setAttribute('role', 'button');
        row.tabIndex = 0;
        row.setAttribute('aria-label', 'Vote: ' + (item ? item.label : ''));
      } else {
        row.removeAttribute('role');
        row.removeAttribute('tabindex');
        row.removeAttribute('aria-label');
      }
    });
  }

  function instructionViewer(){
    const signedIn = !opts.isSignedIn || opts.isSignedIn();
    return { signedIn, mayVote: signedIn && !viewerBlockedReason(), touchOnly: isTouchOnly() };
  }

  function writeInstruction(block, lines, shown){
    if (!block) return;
    block.hidden = !shown;
    if (!shown) return;
    const text = block.querySelector('.voting-instruction-text');
    const spans = text.querySelectorAll('.voting-instruction-line');
    lines.forEach((line, i) => {
      let span = spans[i];
      if (!span){
        span = document.createElement('span');
        span.className = 'voting-instruction-line';
        text.appendChild(span);
      }
      const parts = Array.isArray(line) ? line : [line];
      const labels = parts.filter((part) => typeof part !== 'string').length;
      if (span.textContent === sentenceText(line) && span.querySelectorAll('em').length === labels) return;
      span.replaceChildren(...parts.map((part) => {
        if (typeof part === 'string') return document.createTextNode(part);
        const em = document.createElement('em');
        em.className = 'voting-instruction-choice';
        em.textContent = part.label;
        return em;
      }));
    });
    for (let i = lines.length; i < spans.length; i++) spans[i].remove();
    decideInstructionMore(block);
  }

  // The maximized view's right column, in the wide layout: its first panel holds the Voting Instruction in place of the card's box.
  let instructionPanel = null;
  function panelSlot(){
    if (!isMaximized || isPhoneLayout() || !viewport.parentElement) return null;
    return viewport.parentElement.querySelector(':scope > :is(.maximized-space-right, .maximized-space-below) > .maximized-instruction');
  }

  function writeInstructionPanel(panel, sentences){
    if (instructionPanel && instructionPanel !== panel){
      instructionPanel.replaceChildren();
      instructionPanel.hidden = true;
    }
    instructionPanel = panel;
    if (!panel) return;
    const title = document.createElement('div');
    title.className = 'maximized-instruction-title';
    const icon = instructionFront && instructionFront.querySelector('.voting-instruction-icon');
    if (icon) title.appendChild(icon.cloneNode(true));
    const label = document.createElement('strong');
    label.textContent = 'Voting Instructions:';
    title.appendChild(label);
    const lines = panelInstructionLines(sentences).map((parts) => {
      const line = document.createElement('div');
      line.className = 'maximized-instruction-line';
      line.replaceChildren(...parts.map((part) => {
        if (typeof part === 'string') return document.createTextNode(part);
        const em = document.createElement('em');
        em.className = 'voting-instruction-choice';
        em.textContent = part.label;
        return em;
      }));
      return line;
    });
    panel.replaceChildren(title, ...lines);
    panel.hidden = false;
  }

  function syncVotingInstruction(){
    const placeholder = !poll || poll.notPublished;
    const viewer = placeholder ? null : instructionViewer();
    const linesFor = (face, place) => placeholder ? [] : votingInstructionSentences(poll, viewer, face, place);
    const panel = placeholder ? null : panelSlot();
    const boxPlace = isMaximized ? 'maximized' : undefined;
    writeInstruction(instructionBack, linesFor('voting', boxPlace), !placeholder && !panel);
    const frontPlace = boxPlace || (resultsHideChoices() ? 'hidden' : undefined);
    writeInstruction(instructionFront, linesFor('front', frontPlace), !placeholder && !panel);
    writeInstructionPanel(panel, panel ? linesFor(cardFlip.classList.contains('is-flipped') ? 'voting' : 'front', 'panel') : []);
  }

  // The panel follows the face shown.
  if (typeof MutationObserver === 'function'){
    new MutationObserver(() => { if (instructionPanel) syncVotingInstruction(); })
      .observe(cardFlip, { attributes: true, attributeFilter: ['class'] });
  }

  // As with the notes: while read more shows, the last line is cut to half its width and read more sits beside it.
  function decideInstructionMore(block){
    if (!block || block.hidden) return;
    const text = block.querySelector('.voting-instruction-text');
    const more = block.querySelector('.voting-instruction-more');
    text.classList.remove('is-clipped');
    if (block.classList.contains('is-expanded')){
      more.hidden = false;
      return;
    }
    const overflows = clampHidesText(text);
    text.classList.toggle('is-clipped', overflows);
    more.hidden = !overflows;
  }

  [instructionFront, instructionBack].forEach((block) => {
    if (!block) return;
    const text = block.querySelector('.voting-instruction-text');
    const more = block.querySelector('.voting-instruction-more');
    more.addEventListener('click', (event) => {
      event.stopPropagation();
      const expanded = block.classList.toggle('is-expanded');
      more.textContent = expanded ? 'read less' : 'read more...';
      decideInstructionMore(block);
    });
    if (typeof ResizeObserver === 'function') new ResizeObserver(() => decideInstructionMore(block)).observe(text);
  });

  /*
    A card is fed from data rather than fetching its own: the tab that owns it
    hands it a fresh PollDetail whenever something it holds changed.

    FR-045: the in-progress selection is held in `pendingSelection`, independent of
    the flip state. The old rule kept a selection only *while the card was flipped*,
    which used the flip as a proxy for "the voter is mid-vote" — a proxy 012 breaks
    by introducing a flip the voter did not ask for.
  */
  function applyPoll(next){
    poll = next;
    viewport.classList.toggle('is-placeholder', Boolean(next.notPublished));
    if (next.notPublished){
      const line = next.createdByName ? 'Shared by ' + next.createdByName : 'Shared with you';
      viewport.querySelectorAll('.poll-title').forEach((el) => { el.textContent = line; });
      viewport.querySelectorAll('.poll-subtitle').forEach((el) => { el.textContent = ''; });
      setNotes('');
      syncShare();
      return;
    }
    syncShare();
    if (cardFlip.classList.contains('is-flipped')) pendingSelection = selectedIds();
    const keep = pendingSelection !== null ? pendingSelection : (poll.myChoiceIds || []);
    rebuildData(keep);
    setText();
    render();
  }

  function requireSignIn(){
    if (opts.isSignedIn && !opts.isSignedIn()){
      location.href = '/login';
      return false;
    }
    return true;
  }

  /* The card actions: Live Results everywhere but the Live Results tab, Follow everywhere a tab sets
     showBookmark, and the X that removes the poll on the Live Results tab alone. Guests are sent to log in by
     the first two. */
  function updateActionButtons(){
    if (opts.showBookmark === false) bookmarkBtns.forEach((btn) => { btn.hidden = true; });
    syncTitleIcons();
    if (liveLink){
      if (opts.showLive === false) liveLink.hidden = true;
      else {
        liveLink.classList.remove('is-inert');
        liveLink.removeAttribute('aria-disabled');
        liveLink.setAttribute('role', 'button');
        liveLink.tabIndex = 0;
      }
      if (liveBars) liveBars.hidden = removeMode;
      if (liveX) liveX.hidden = !removeMode;
      const name = removeMode ? 'Remove from Live Results' : 'Add to Live Results';
      liveLink.title = name;
      if (removeMode) liveLink.setAttribute('aria-label', name);
      else liveLink.removeAttribute('aria-label');
    }
    if (poll){
      const bookmarked = Boolean(poll.bookmarked);
      bookmarkBtns.forEach((btn) => {
        btn.hidden = opts.showBookmark === false || poll.mayWatch === false;
        btn.setAttribute('aria-label', bookmarked ? 'Following' : 'Follow');
        btn.title = bookmarked ? 'Stop following this Poll' : 'Follow this Poll';
        btn.setAttribute('aria-pressed', bookmarked ? 'true' : 'false');
      });
      syncTitleIcons();
    }
  }

  function activateLiveLink(){
    if (opts.showLive === false || !requireSignIn()) return;
    if (removeMode) opts.onClose(opts.pid, poll);
    else if (opts.onLive) opts.onLive(opts.pid, poll);
  }

  liveLink?.addEventListener('click', (event) => {
    event.preventDefault();
    activateLiveLink();
  });

  // https://www.w3.org/WAI/ARIA/apg/patterns/button/#keyboardinteraction
  liveLink?.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'Spacebar') return;
    event.preventDefault();
    activateLiveLink();
  });

  bookmarkBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (opts.showBookmark === false || !requireSignIn()) return;
      if (opts.onBookmark) opts.onBookmark(opts.pid, !(poll && poll.bookmarked), poll);
    });
  });

  shareBtns.forEach((btn) => {
    btn.addEventListener('click', (event) => {
      event.stopPropagation();
      if (poll) window.SharePoll.share(opts.pid, poll.title);
    });
  });

  function requestMaximize(how){
    if (isMaximized || !opts.onMaximize) return;
    dismissMaximizeHint();
    if (how) opts.onMaximize(opts.pid, how);
    else opts.onMaximize(opts.pid);
  }

  function requestMaximizedNotes(){
    requestMaximize({ open: 'notes' });
  }

  if (maximizeHintDismissed) viewport.querySelector('.maximize-hint')?.remove();

  viewport.querySelectorAll('.poll-title, .poll-subtitle').forEach((el) => {
    el.addEventListener('click', () => requestMaximize());
  });
  notesMore?.addEventListener('click', (event) => {
    event.stopPropagation();
    requestMaximizedNotes();
  });
  notesBox?.addEventListener('click', () => requestMaximizedNotes());

  function scrollToCardTop(){
    const chrome = window.FixedChrome ? window.FixedChrome.height() : 0;
    const top = viewport.getBoundingClientRect().top - chrome - CARD_TOP_GAP;
    if (top < 0) window.scrollTo(0, window.scrollY + top);
  }

  resultsList?.addEventListener('click', (event) => {
    if (event.target.closest('.add-own-item')) return;
    const showAllRow = event.target.closest('.show-all-row');
    if (showAllRow){
      const expanding = showAllRow.getAttribute('aria-expanded') !== 'true';
      choiceView = expanding ? 'all' : 'essential';
      render();
      // Focus stays on the row without moving the view: expanding leaves the reader where they are; collapsing
      // shortens the page under them, so the view goes back to the card's top, under the fixed header.
      resultsList.querySelector('.show-all-row')?.focus({ preventScroll: true });
      if (!expanding) scrollToCardTop();
      return;
    }
    if (event.target.closest('.more-row')){
      requestMaximize({ choices: 'voted' });
      return;
    }
    // Where a vote can be cast, a bar opens the ballot on its choice (a guest is sent to log in). Elsewhere
    // (closed, the Search tab), a bar in the phone layout still opens the maximized view.
    const row = event.target.closest('.result-row');
    if (!row) return;
    if (mayOpenBallot()) openBallot(row.dataset.choiceId);
    else if (isPhoneLayout()) requestMaximize();
  });

  // https://www.w3.org/WAI/ARIA/apg/patterns/button/#keyboardinteraction
  resultsList?.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'Spacebar') return;
    const row = event.target.closest('.result-row.is-votable');
    if (!row || event.target !== row) return;
    event.preventDefault();
    openBallot(row.dataset.choiceId);
  });

  if (opts.onFace && typeof MutationObserver === 'function'){
    let flipped = cardFlip.classList.contains('is-flipped');
    new MutationObserver(() => {
      const now = cardFlip.classList.contains('is-flipped');
      if (now === flipped) return;
      flipped = now;
      opts.onFace(opts.pid, now ? 'vote' : 'results');
    }).observe(cardFlip, { attributes: true, attributeFilter: ['class'] });
  }

  viewport.querySelectorAll('.maximize-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (isMaximized){
        if (!(await confirmLeave())) return;
        if (opts.onMinimize) opts.onMinimize(opts.pid);
      } else {
        requestMaximize();
      }
    });
  });

  function setMaximized(on, how){
    clearAddOwnRows();
    if (!on) castReturnsToGrid = false;
    isMaximized = on;
    choiceView = on && how && how.choices === 'voted' ? 'voted' : 'essential';
    layoutFor = on ? (count) => maximizedBarLayout(count, opts.choiceBounds) : measuredBarLayout;
    viewport.classList.toggle('maximized-card-viewport', on);
    cardFlip.classList.toggle('maximized-card-flip', on);
    const name = on ? 'Minimize Poll Card' : 'Maximize Poll Card';
    viewport.querySelectorAll('.maximize-btn').forEach((maximizeBtn) => {
      maximizeBtn.setAttribute('aria-label', name);
      maximizeBtn.title = on ? 'Minimize Poll Card' : 'Maximize Poll';
      maximizeBtn.querySelector('.maximize-icon').toggleAttribute('hidden', on);
      maximizeBtn.querySelector('.minimize-icon').toggleAttribute('hidden', !on);
    });
    if (ballotOpensMaximized() && cardFlip.classList.contains('is-flipped')){
      pendingSelection = selectedIds();
      cardFlip.classList.remove('is-flipped');
    }
    render();
  }

  // ---- Lift ----
  // A grid card rises while a mouse is over it, or while a finger or pen presses it; a press
  // that turns into a scroll is cancelled, so the card drops back at once.
  const lift = (on) => {
    // Any other lift plays the full edge, so a mouse's earlier leave must not replay its fall afterwards.
    if (on) viewport.classList.remove('is-settling');
    viewport.classList.toggle('is-lifted', on && !isMaximized);
  };
  let mouseOver = false;
  let replayTimer = null;
  // Under a mouse the edge rises and holds (.is-held); on leaving it finishes stepping down (.is-settling),
  // whose end state is the card's normal look, so that class stays until the mouse comes back.
  const hold = (on) => {
    viewport.classList.toggle('is-held', on);
    viewport.classList.toggle('is-settling', !on);
  };
  viewport.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse'){ mouseOver = true; hold(true); lift(true); } });
  viewport.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse'){ mouseOver = false; hold(false); lift(false); } });
  viewport.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') lift(true); });
  viewport.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') lift(false); });
  viewport.addEventListener('pointercancel', () => lift(false));

  // Plays the lift once, as when pointed at, then drops the card once its edge has gone,
  // unless a mouse is over it by then. The class is taken off first so the edge restarts.
  const LIFT_REPLAY_MS = 1500;
  function replayLift(){
    if (isMaximized) return;
    clearTimeout(replayTimer);
    viewport.classList.remove('is-lifted');
    void viewport.offsetWidth;
    lift(true);
    replayTimer = setTimeout(() => {
      replayTimer = null;
      if (!mouseOver) lift(false);
    }, LIFT_REPLAY_MS);
  }

  // ---- Flip wiring ----
  // A guest is sent to log in. A click in the moment before the grid refreshes into editing, or before a
  // blocked viewer's bars stop being buttons, shows the message and leaves the card on its front face.
  // The results list leaves choices out while it ends in More choices or a collapsed Show all row.
  function resultsHideChoices(){
    return Boolean(resultsList && resultsList.querySelector('.more-row, .show-all-row[aria-expanded="false"]'));
  }

  // A bar click selects its choice only when every choice is in view; otherwise the ballot opens unchanged.
  function openBallot(barChoiceId){
    const choiceId = resultsHideChoices() ? null : barChoiceId;
    if (!requireSignIn()) return;
    if (isEditing()){
      updateEditingState();
      return;
    }
    if (viewerBlockedReason()){
      updateBlockedState();
      return;
    }
    if (Date.now() < ballotHeldUntil) return;
    if (ballotOpensMaximized() && opts.onMaximize){
      castReturnsToGrid = true;
      requestMaximize({ face: 'vote', choice: choiceId });
      return;
    }
    showVoteFace(choiceId);
  }

  // A clicked choice is selected whether or not the viewer has voted: alone on a single-choice poll, added to the
  // selection (the recorded vote, or one not yet cast) on a multiple-choice poll.
  function selectionFor(choiceId){
    const kept = pendingSelection !== null ? pendingSelection : recordedChoiceIds();
    if (!choiceId || !poll.choices.some((c) => c.id === choiceId)) return kept;
    if (poll.choiceMode === 'Single-Choice Poll') return [choiceId];
    return kept.indexOf(choiceId) === -1 ? kept.concat(choiceId) : kept;
  }

  // A clicked choice is selected, brought into view below the fixed header and focused;
  // without one the ballot starts at the card's top.
  function showVoteFace(choiceId){
    clearAddOwnRows();
    if (!poll) return;
    rebuildData(selectionFor(choiceId));
    cardFlip.classList.add('is-flipped');
    render();
    const row = choiceId
      ? Array.from(votingList ? votingList.querySelectorAll(':scope > .vote-row') : []).find((r) => r.dataset.choiceId === choiceId)
      : null;
    if (!row){
      scrollToCardTop();
      return;
    }
    const chrome = window.FixedChrome ? window.FixedChrome.height() : 0;
    const box = row.getBoundingClientRect();
    if (box.top < chrome || box.bottom > window.innerHeight){
      window.scrollTo(0, window.scrollY + box.top - chrome - CARD_TOP_GAP);
    }
    row.tabIndex = -1;
    row.focus({ preventScroll: true });
  }

  function hasUnsavedChoices(){
    return cardFlip.classList.contains('is-flipped') && Boolean(submitBtn) && !submitBtn.hidden && !submitBtn.disabled;
  }

  function leaveDialogWording(){
    const count = selectedIds().length;
    const castLabel = submitBtn ? submitBtn.querySelector('.btn-vote-label').textContent : 'Cast this vote';
    if (count === 0){
      return {
        headline: 'Discard change?',
        text: 'Your vote has not been removed yet. Do you want to remove it?',
        actions: [{ label: 'Keep my vote', value: 'discard' }, { label: castLabel, value: 'cast', primary: true }]
      };
    }
    const many = count > 1;
    return {
      headline: many ? 'Discard votes?' : 'Discard vote?',
      text: many ? 'Your new votes have not been cast yet. Do you want to cast these votes?' : 'Your new vote has not been cast yet. Do you want to cast this vote?',
      actions: [{ label: many ? 'Discard votes' : 'Discard vote', value: 'discard' }, { label: castLabel, value: 'cast', primary: true }]
    };
  }

  // Resolves true when the voter may go on leaving the ballot.
  async function confirmLeave(){
    if (!hasUnsavedChoices() || !window.DiscardDialog) return true;
    const answer = await window.DiscardDialog.ask(Object.assign(leaveDialogWording(), { escapeValue: 'stay' }));
    if (answer === 'discard'){
      pendingSelection = null;
      rebuildData(recordedChoiceIds());
      renderBallot();
      updateSubmitState();
      return true;
    }
    if (answer === 'cast') return castSelection();
    return false;
  }

  // Back flips the card without submitting, once any unsaved choice is settled.
  // Flipping back from a long maximized ballot shortens the page under the reader: back to the card's top.
  viewport.querySelector('.back-btn')?.addEventListener('click', async () => {
    if (!(await confirmLeave())) return;
    const backToGrid = castReturnsToGrid && isMaximized;
    castReturnsToGrid = false;
    clearAddOwnRows();
    cardFlip.classList.remove('is-flipped');
    renderBallot();
    // A ballot that a grid bar opened maximized goes back to the grid, as Minimize does.
    if (backToGrid && opts.onMinimize) opts.onMinimize(opts.pid);
    else if (isMaximized) scrollToCardTop();
  });

  topSubmitBtn?.addEventListener('click', () => submitBtn.click());
  viewport.querySelector('.top-back-btn')?.addEventListener('click', () => viewport.querySelector('.back-btn').click());

  // Submit posts the current selection through the vote client; the response
  // carries the poll's live counts and the voter's choices, which the owning tab
  // applies to this card at once.
  // Resolves true once the vote is recorded.
  async function castSelection(){
    const ids = selectedIds();
    if (!poll || (ids.length === 0 && !holdsVote())) return false;
    clearVoteError();
    if (!window.VoteClient || !window.VoteClient.canVote()){
      showVoteError('Please wait a moment before voting again.');
      return false;
    }
    submitBtn.disabled = true;
    const result = await window.VoteClient.submit(opts.pid, ids);
    if (result.ok){
      pendingSelection = null;
      clearAddOwnRows();
      cardFlip.classList.remove('is-flipped');
      if (opts.onVoted) opts.onVoted(opts.pid, result.outcome);
      holdBallot(result.outcome.nextRefreshMs || 0);
      showVoteNotice(result.outcome.status === 'queued' ? window.VoteClient.QUEUED_NOTICE : (ids.length === 0 ? 'Your vote was removed.' : ''));
      // The results side is shorter than a long ballot: start it at the card's top.
      scrollToCardTop();
      syncLeavePrompt();
      return true;
    }
    // 012 W3/W4: the poll entered EDITING; nothing was recorded, the selection
    // is kept, and the card ends on the front face showing the message.
    if (result.code === 'POLL_EDITING'){
      pendingSelection = ids;
      if (poll) poll.pollState = 'EDITING';
      cardFlip.classList.remove('is-flipped');
      render();
      submitBtn.disabled = false;
      return false;
    }
    showVoteError(result.error || 'Your vote could not be recorded. Please try again.');
    render();
    return false;
  }

  // Every Cast copy clicks this button. A ballot that a grid bar opened maximized goes back to the grid once cast.
  submitBtn?.addEventListener('click', async () => {
    if (!(await castSelection())) return;
    const backToGrid = castReturnsToGrid && isMaximized;
    castReturnsToGrid = false;
    if (backToGrid && opts.onMinimize) opts.onMinimize(opts.pid);
  });

  function applyAddedChoices(answer){
    const held = new Map(poll.choices.map((c) => [c.id, c]));
    applyPoll(Object.assign({}, poll, {
      contentVersion: answer.contentVersion,
      choices: answer.choices.map((c) => {
        const known = held.get(c.id);
        return { id: c.id, label: c.label, position: c.position, color: c.color, count: known ? known.count : 0, pct: known ? known.pct : 0 };
      })
    }));
  }

  async function saveChoice(label){
    let res;
    try {
      res = await fetch('/api/polls/' + encodeURIComponent(opts.pid) + '/choices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: label })
      });
    } catch {
      return { error: '' };
    }
    const body = await res.json().catch(() => ({}));
    if (res.ok){
      applyAddedChoices(body);
      if (opts.onChoicesAdded) opts.onChoicesAdded(opts.pid, body);
      return { ok: true };
    }
    const known = typeof body.error === 'string' && body.error !== 'too-soon' && body.error !== 'busy';
    return { status: res.status, error: known ? body.error : '' };
  }

  function holdBallot(ms){
    ballotHeldUntil = Date.now() + ms;
  }

  function showVoteNotice(text){
    if (!voteNoticeFront) return;
    voteNoticeFront.textContent = text;
    voteNoticeFront.hidden = !text;
    showVotedLine();
  }

  // The vote notice takes the voted line's place while it shows.
  function showVotedLine(){
    const votedEl = viewport.querySelector('.poll-voted');
    if (votedEl) votedEl.hidden = !votedEl.textContent || !!(voteNoticeFront && !voteNoticeFront.hidden);
  }

  // Clicking anywhere on a row toggles that choice's selection. A
  // Single-Choice Poll keeps at most one selection — picking a new
  // choice deselects the previous one (FR-024); a Multiple-Choice Poll
  // toggles any number independently (FR-025).
  votingList?.addEventListener('click', (event) => {
    const row = event.target.closest('.vote-row');
    if (!row || !data) return;
    const item = data.find((choice) => choice.id === row.dataset.choiceId);
    if (!item) return;
    const single = poll && poll.choiceMode === 'Single-Choice Poll';
    if (single && !item.selected){
      data.forEach((d) => { d.selected = false; });
    }
    item.selected = !item.selected;
    renderBallot();
    updateSubmitState();
  });

  /* The colours this card assigned its choices, in display order, for the
     maximized view's line graph — read from the one assignment the bars use,
     so the two can never disagree. */
  function resultColors(){
    if (!data) return [];
    const colors = assignResultColors(data, paletteOffset, palette);
    return data.map((item, i) => ({ id: item.id, label: item.label, hex: colors[i] }));
  }

  /* The owning tab tears the card down when a poll leaves its listing. */
  function unmount(){
    viewport.remove();
    const at = pollCardInstances.indexOf(instance);
    if (at >= 0) pollCardInstances.splice(at, 1);
  }

  const instance = {
    render,
    applyPoll,
    unmount,
    setMaximized,
    replayLift,
    showVoteFace,
    hasUnsavedChoices,
    confirmLeave,
    resultColors,
    detail: () => poll,
    get isMaximized(){ return isMaximized; },
    element: viewport,
    pid: opts.pid
  };
  return instance;
}

const pollCardInstances = [];

function preventUnload(event){
  event.preventDefault();
}

let leavePromptOn = false;

// https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event
function syncLeavePrompt(){
  const unsaved = pollCardInstances.some((instance) => instance.hasUnsavedChoices());
  if (unsaved === leavePromptOn) return;
  leavePromptOn = unsaved;
  if (unsaved) window.addEventListener('beforeunload', preventUnload);
  else window.removeEventListener('beforeunload', preventUnload);
}

// Global re-render entry point (all mounted cards) — driven by the
// shared resize handler below, same as the reference component.
function renderCard(){
  pollCardInstances.forEach(instance => instance.render());
}

/*
  LIVE MOUNTING
  The reference page auto-initializes static demo markup on
  DOMContentLoaded; the app instead mounts cards programmatically
  (tabs.js), one per poll, injecting the reference grid page's card
  markup verbatim — with a few app deltas: the "Live Results" link adds
  the poll to the Live Results tab; a Bookmark icon button (a tag with a
  star) sits at the right of the title row (FIX03, FIX05), joined on the
  Live Results tab by an X that removes the poll (FIX025); a .poll-totals
  line under the action row (FIX022) carries FR-022's
  totals; and two
  hidden .poll-closed-message elements (007-closed-state) stand in for
  the Live Results link/Vote button (front) and the choice bars/Submit
  vote button (back) once a poll closes (contracts/ui-contracts.md).
*/
// The avatar menu's FAQ question mark, before the Voting Instructions label.
const VOTING_INSTRUCTION_ICON = '<svg class="voting-instruction-icon" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="32" fill="currentColor"/><path d="M24.5 25.5a7.5 7.5 0 1 1 11 6.6c-2.2 1.2-3.5 2.9-3.5 5.4v1.5" fill="none" stroke="var(--paper)" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="46.5" r="3.2" fill="var(--paper)"/></svg>';
const VOTING_INSTRUCTION_MARKUP = '<div class="voting-instruction" hidden><div class="voting-instruction-frame"><div class="voting-instruction-text"><span class="voting-instruction-cut" aria-hidden="true"></span>' +
  VOTING_INSTRUCTION_ICON + '<strong>Voting Instructions:</strong> </div></div><button type="button" class="voting-instruction-more" hidden>read more...</button></div>';

const POLL_CARD_TEMPLATE = `
    <div class="card-viewport">
      <div class="card-flip">

        <!-- FRONT — Results-mode -->
        <div class="card-face card-front">
          <div class="poll-title-wrap">
            <div class="poll-title-row">
              <p class="poll-title"></p>
              <button class="share-btn" type="button" title="Share poll" aria-label="Share poll" hidden>
                <svg class="share-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>
              </button>
              <!-- The Follow control: aria-pressed chooses between the outline eye and the
                   filled one (the symbols live once in index.html). -->
              <button class="bookmark-btn" type="button" aria-pressed="false" aria-label="Follow" title="Follow this Poll">
                <svg class="watch-icon watch-icon--off" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#watching-eye"/></svg>
                <svg class="watch-icon watch-icon--on" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#watching-eye-on"/></svg>
              </button>
              <button class="maximize-btn" type="button" aria-label="Maximize Poll Card" title="Maximize Poll">
                <svg class="maximize-icon" viewBox="-2 -2 28 28" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="1.125" y="1.125" width="21.75" height="21.75" rx="4.125"/><path d="M14 10L19 5M14.5 5H19V9.5M10 14L5 19M5 14.5V19H9.5"/></svg>
                <svg class="minimize-icon" viewBox="-2 -2 28 28" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" hidden><rect x="1.125" y="1.125" width="21.75" height="21.75" rx="4.125"/><path d="M19.5 4.5L14 10M18 10H14V6M4.5 19.5L10 14M6 14H10V18"/></svg>
              </button>
              <span class="maximize-hint" aria-hidden="true">Maximize Poll</span>
            </div>
            <p class="poll-subtitle"></p>
          </div>

          <div class="poll-notes" hidden>
            <div class="poll-notes-frame"><div class="poll-notes-text"><span class="poll-notes-cut" aria-hidden="true"></span><div class="poll-notes-body"></div></div></div>
            <button type="button" class="poll-notes-more" hidden>read more...</button>
          </div>
          ${VOTING_INSTRUCTION_MARKUP}

          <div class="bar-scroll-wrap results-scroll-wrap">
            <div class="bar-scroll-inner">
            <ul class="results-list"></ul>
            </div>
          </div>

          <div class="actions">
            <a class="live-link" href="#" role="button" title="Add to Live Results">
              <span class="live-bars" aria-hidden="true"><i></i><i></i><i></i></span>
              <span class="live-x" aria-hidden="true" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18"/><path d="M6 6l12 12"/></svg></span>
              <span class="live-link-label">Live Results</span>
            </a>
            <p class="poll-closed-message" hidden></p>
            <p class="poll-editing-message" hidden></p>
            <p class="poll-state-message" hidden></p>
            <p class="poll-blocked-message" hidden></p>
          </div>
          <!-- FIX022: the vote count and, on the personal tabs, why the poll is
               listed (FIX020) sit under the action row. -->
          <div class="card-foot">
            <!-- FIX023: the count on the left and "you voted" on the right of one
                 line; any other reason the poll is listed on its own line, right. -->
            <div class="card-foot-row">
              <p class="poll-totals"></p>
              <p class="poll-voted" hidden></p>
              <!-- The vote notice (queued, or removed) takes the place "You voted" has
                   on this line, not the action row, which keeps both its buttons. -->
              <p class="poll-vote-notice" hidden></p>
            </div>
            <p class="poll-listed-because" hidden></p>
          </div>
        </div>

        <!-- BACK — Vote-mode -->
        <div class="card-face card-back">
          <div class="poll-title-wrap">
            <div class="poll-title-row">
              <p class="poll-title"></p>
              <button class="share-btn" type="button" title="Share poll" aria-label="Share poll" hidden>
                <svg class="share-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>
              </button>
              <button class="bookmark-btn" type="button" aria-pressed="false" aria-label="Follow" title="Follow this Poll">
                <svg class="watch-icon watch-icon--off" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#watching-eye"/></svg>
                <svg class="watch-icon watch-icon--on" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#watching-eye-on"/></svg>
              </button>
              <button class="maximize-btn" type="button" aria-label="Maximize Poll Card" title="Maximize Poll">
                <svg class="maximize-icon" viewBox="-2 -2 28 28" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="1.125" y="1.125" width="21.75" height="21.75" rx="4.125"/><path d="M14 10L19 5M14.5 5H19V9.5M10 14L5 19M5 14.5V19H9.5"/></svg>
                <svg class="minimize-icon" viewBox="-2 -2 28 28" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" hidden><rect x="1.125" y="1.125" width="21.75" height="21.75" rx="4.125"/><path d="M19.5 4.5L14 10M18 10H14V6M4.5 19.5L10 14M6 14H10V18"/></svg>
              </button>
            </div>
            <p class="poll-subtitle"></p>
          </div>
          ${VOTING_INSTRUCTION_MARKUP}

          <div class="actions actions--top" hidden>
            <button class="btn-primary btn-vote top-submit-btn" type="button" disabled><span class="btn-vote-label">Cast this vote</span><span class="btn-vote-sizer" aria-hidden="true"></span><span class="btn-vote-sizer" aria-hidden="true"></span></button>
            <button class="icon-btn top-back-btn" type="button" aria-label="Back to results without voting">
              <svg viewBox="-234.5 -218 1193 1193" fill="currentColor" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="M12 11H712V528H12Z M73 70V466H648V70Z"/><path d="M125 130h470v65H125zM125 243h385v65H125zM124 351h332v65H124z"/><g transform="matrix(-1 0 0 1 900 0)" style="fill:var(--crowdpoll-color-control);stroke:var(--crowdpoll-color-control)" stroke-linejoin="round"><path d="M163 169C81 187 6 245 6 335C7 553 293 623 468 628V531C339 526 118 484 77 331C76 283 123 252 163 236Z" stroke-width="80"/><path d="M468 431L695 579L468 746Z" stroke-width="56"/><path d="M468 431L695 579L720 541L493 393Z" stroke="none"/><circle cx="468" cy="431" r="42" stroke="none"/></g><path d="M648 11h64v289h-64z"/><g transform="matrix(-1 0 0 1 900 0)"><path d="M163 169C81 187 6 245 6 335C7 553 293 623 468 628V531C339 526 118 484 77 331C76 283 123 252 163 236Z"/><path d="M468 431L695 579L468 746Z"/></g></svg>
            </button>
          </div>

          <div class="bar-scroll-wrap voting-scroll-wrap">
            <div class="bar-scroll-inner">
            <ul class="voting-list"></ul>
            </div>
          </div>

          <p class="poll-closed-message poll-closed-message--back" hidden></p>
          <!-- 012 FR-058: a refused vote says why, on the face the voter is on. -->
          <p class="poll-vote-error" hidden></p>

          <div class="actions">
            <button class="btn-primary btn-vote submit-vote-btn" type="button" disabled><span class="btn-vote-label">Cast this vote</span><span class="btn-vote-sizer" aria-hidden="true"></span><span class="btn-vote-sizer" aria-hidden="true"></span></button>
            <!-- The gaps where the arrow crosses the page are painted in the button's colour, not
                 masked, since a mask's id would repeat on every card. -->
            <button class="icon-btn back-btn" type="button" aria-label="Back to results without voting">
              <svg viewBox="-234.5 -218 1193 1193" fill="currentColor" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="M12 11H712V528H12Z M73 70V466H648V70Z"/><path d="M125 130h470v65H125zM125 243h385v65H125zM124 351h332v65H124z"/><g transform="matrix(-1 0 0 1 900 0)" style="fill:var(--crowdpoll-color-control);stroke:var(--crowdpoll-color-control)" stroke-linejoin="round"><path d="M163 169C81 187 6 245 6 335C7 553 293 623 468 628V531C339 526 118 484 77 331C76 283 123 252 163 236Z" stroke-width="80"/><path d="M468 431L695 579L468 746Z" stroke-width="56"/><path d="M468 431L695 579L720 541L493 393Z" stroke="none"/><circle cx="468" cy="431" r="42" stroke="none"/></g><path d="M648 11h64v289h-64z"/><g transform="matrix(-1 0 0 1 900 0)"><path d="M163 169C81 187 6 245 6 335C7 553 293 623 468 628V531C339 526 118 484 77 331C76 283 123 252 163 236Z"/><path d="M468 431L695 579L468 746Z"/></g></svg>
            </button>
          </div>
          <div class="card-foot">
            <!-- The anonymity note shares the count's line, as "You voted" does on the front;
                 how this ballot works takes a line of its own, like the front's
                 listed-because line. -->
            <div class="card-foot-row">
              <p class="poll-totals"></p>
              <p class="poll-anonymous" hidden>Votes are anonymous.</p>
            </div>
            <p class="poll-ballot-rules" hidden></p>
          </div>

        </div>

      </div>
    </div>
  `;

window.M3Ripple?.add(
  '.card-face .btn-vote, .card-face .icon-btn, .card-face .bookmark-btn, .card-face .share-btn, .card-face .maximize-btn, ' +
  '.card-face .live-link, .card-face .vote-row, .maximized-card-close, .card-face .top-back-btn, ' +
  '.card-face .poll-notes-more, .card-face .voting-instruction-more'
);

window.PollCard = {
  /** Mounts a live, votable poll card for `pid` into `container`. */
  mount(container, pid, opts){
    container.insertAdjacentHTML('beforeend', POLL_CARD_TEMPLATE);
    const viewport = container.lastElementChild;
    const instance = initPollCard(viewport, Object.assign({ pid: pid }, opts));
    if (instance) pollCardInstances.push(instance);
    return instance;
  },
  lineColorOn: lineColorOn,
  votingInstructionLines: votingInstructionLines,
  darkTwinOf: darkTwinOf,
  isPhoneLayout: isPhoneLayout,
  essentialChoices: essentialChoices,
  fittingChoices: fittingChoices,
  COMPACT_LIMITS: COMPACT_LIMITS,
  MAXIMIZED_LIMITS: MAXIMIZED_LIMITS
};

let cardResizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(cardResizeTimer);
  cardResizeTimer = setTimeout(renderCard, 100);
});
