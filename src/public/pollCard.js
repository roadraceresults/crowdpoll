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
  { name: "blue", hex: "#0808FD" },
  { name: "darkslateblue", hex: "#1A539E" },
  { name: "cornflowerblue", hex: "#0579C7" },
  { name: "mediumorchid", hex: "#B045B0" },
  { name: "black", hex: "#000000" },
  { name: "darkslategray", hex: "#404040" },
  { name: "gray", hex: "#757575" },
  { name: "teal", hex: "#007A7E" },
  { name: "olive", hex: "#7B7924" },
  { name: "chocolate", hex: "#C75000" },
  { name: "peru", hex: "#AB6621" },
  { name: "olivedrab", hex: "#387000" }, // TWEAK91: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
  { name: "purple", hex: "#800080" },
  { name: "mediumvioletred", hex: "#C74389" }
];


// The Dark scheme's palette: entry i is drawn in Dark wherever entry i of the list above would be, for an
// automatic colour and for the same colour chosen by a poll's creator. Same length and order as the list above;
// Yes and No have their own Dark colours (SEMANTIC_..._DARK); any other colour (an older creator's) is drawn from
// itself in both schemes. src/polls/barPalette.ts holds the same list (RESULTS_PALETTE_DARK), for the creator's picker.
const RESULTS_PALETTE_ENTRIES_DARK = [
  { name: "maroon", hex: "#880015" },
  { name: "blue", hex: "#0808FD" },
  { name: "darkslateblue", hex: "#1A539E" },
  { name: "cornflowerblue", hex: "#0579C7" },
  { name: "mediumorchid", hex: "#B045B0" },
  { name: "black", hex: "#000000" },
  { name: "darkslategray", hex: "#404040" },
  { name: "gray", hex: "#757575" },
  { name: "teal", hex: "#007A7E" },
  { name: "olive", hex: "#7B7924" },
  { name: "chocolate", hex: "#C75000" },
  { name: "peru", hex: "#AB6621" },
  { name: "olivedrab", hex: "#387000" }, // TWEAK91: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
  { name: "purple", hex: "#800080" },
  { name: "mediumvioletred", hex: "#C74389" }
];

const SEMANTIC_AFFIRMATIVE_COLOR = '#006120';
const SEMANTIC_NEGATIVE_COLOR = '#EC0606';
// Yes and No as drawn in Dark (AFFIRMATIVE_COLOR_DARK and NEGATIVE_COLOR_DARK in src/polls/barPalette.ts).
const SEMANTIC_AFFIRMATIVE_COLOR_DARK = '#00872C';
const SEMANTIC_NEGATIVE_COLOR_DARK = '#EC0606';


// The text on a bar's fill, chosen by eye on a monitor and a phone: a stored color listed here takes its
// text color when that still reaches 4.5:1 on the fill as drawn; any other takes white or black, whichever
// contrasts more. One list per scheme (TWEAK135): No #EC0606 is the same hex in both, white in Light, black in
// Dark. Rules: devScripts/COLOR-CONTRAST.md
const TEXT_ON_FILL_OVERRIDES = new Map(Object.entries({
  '#006120': '#FFFFFF',
  '#EC0606': '#FFFFFF',
  '#880015': '#FFFFFF',
  '#C74389': '#FFFFFF',
  '#0808FD': '#FFFFFF',
  '#1A539E': '#FFFFFF',
  '#0579C7': '#FFFFFF',
  '#387000': '#FFFFFF', // TWEAK91: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
  '#B045B0': '#FFFFFF',
  '#000000': '#FFFFFF',
  '#404040': '#FFFFFF',
  '#757575': '#FFFFFF',
  '#800080': '#FFFFFF',
  '#C75000': '#FFFFFF',
  '#007A7E': '#FFFFFF',
  '#7B7924': '#FFFFFF',
  '#AB6621': '#FFFFFF'
  
}));

// The Dark list, keyed by the Dark fill (the Dark twin of the stored color).
const TEXT_ON_FILL_OVERRIDES_DARK = new Map(Object.entries({
  '#006120': '#000000',
  '#EC0606': '#000000',
  '#880015': '#000000',
  '#0808FD': '#000000',
  '#1A539E': '#000000',
  '#0579C7': '#000000',
  '#387000': '#000000', // TWEAK91: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.
  '#B045B0': '#000000',
  '#000000': '#000000',
  '#404040': '#000000',
  '#757575': '#000000',
  '#007A7E': '#000000',
  '#7B7924': '#000000',
  '#C75000': '#000000',
  '#AB6621': '#000000',
  '#800080': '#000000',
  '#C74389': '#000000'
}));

// TEMPORARY, for choosing the palettes: true draws every bar half filled, whatever its share (the percentage
// shown stays the real one), so each colour's fill and track can be compared. Remove once the palettes are final;
// tests/bar-palette.test.ts fails while it is true.
const PALETTE_PREVIEW_FILL = false;
const PALETTE_PREVIEW_FILL_PERCENTAGE = 50;

function setFillWidth(row, pct){
  const shown = PALETTE_PREVIEW_FILL ? PALETTE_PREVIEW_FILL_PERCENTAGE : pct;
  row.querySelector('.result-fill').style.width = shown + '%';
  const overlay = row.querySelector('.result-ink-on-fill');
  if (overlay) overlay.style.clipPath = clipToWidth(shown + '%');
}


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

function inkOnFillFor(fill, stored = fill, overrides = TEXT_ON_FILL_OVERRIDES){
  const listed = overrides.get(stored.toUpperCase());
  if (listed && contrastRatio(listed, fill) >= RESULTS_TEXT_ON_FILL_CONTRAST) return listed;
  return contrastRatio('#FFFFFF', fill) >= contrastRatio('#000000', fill) ? '#FFFFFF' : '#000000';
}

const RESULTS_LIGHT_SURFACE = '#FFFFFF';
const RESULTS_DARK_SURFACE = '#707070';
const RESULTS_TRACK_TARGET_CONTRAST = 1.5;
const RESULTS_TRACK_TINT_STEP = 0.05;
const RESULTS_DARK_INK_START_LIGHTNESS = 0.75;
const RESULTS_DARK_INK_CEILING_LIGHTNESS = 0.98;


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
// TWEAK86: the close function of the one floating Voting Instructions panel open on the page, if any.
let openFloatClose = null;

// TWEAK35: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. A press anywhere outside the open floating panel (Voting Instructions,
// Voting Notes, Add your own choice) closes it, as its X does. Seen in the capture phase, before any handler
// stops it; a press inside a panel (its text, X or drag) is left to the panel.
// TWEAK37: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. That press only closes the panel: it goes no further, and the click
// it ends in is dropped, so what lies under it (a bar, a link, a button) acts only on the next press.
let dropNextClick = false;
if (typeof document !== 'undefined') document.addEventListener('pointerdown', (event) => {
  dropNextClick = false;
  if (!openFloatClose) return;
  const target = event.target;
  if (target && typeof target.closest === 'function' && target.closest('.voting-instruction-float, .add-own-float')) return;
  openFloatClose();
  event.stopPropagation();
  dropNextClick = true;
}, true);
// Escape closes the open Voting Instructions panel, as its X does, and goes no further.
if (typeof document !== 'undefined') document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !openFloatClose) return;
  if (!document.querySelector('.voting-instruction-float:not([hidden])')) return;
  openFloatClose();
  event.stopPropagation();
}, true);
if (typeof document !== 'undefined') document.addEventListener('click', (event) => {
  if (!dropNextClick) return;
  dropNextClick = false;
  event.preventDefault();
  event.stopPropagation();
}, true);
// A key press is not that click: a drag that ended in no click must not swallow a later Enter.
if (typeof document !== 'undefined') document.addEventListener('keydown', () => { dropNextClick = false; }, true);

function dismissMaximizeHint(){
  maximizeHintDismissed = true;
  document.documentElement.classList.add('maximize-hint-dismissed');
  document.querySelectorAll('.maximize-hint').forEach((hint) => hint.remove());
}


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

// TWEAK112: above phones, a foot row in a bar list (on a maximized card, TWEAK126) is a 32px button 4px from the bars.
const MORE_ROW_HEIGHT = 32;
const MORE_ROW_GAP = 4;

// `reserve` is the height kept for the More choices row, which is then not one of the `count` rows sized here.
function measuredBarLayout(count, wrap, reserve){
  return reserve ? computeBarMetrics(count - 1, wrap.clientHeight - reserve) : computeBarMetrics(count, wrap.clientHeight);
}

const PHONE_LAYOUT_QUERY = '(max-width: 640px)';
// TWEAK153: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
const BAR_HEIGHT_TOKEN = '--crowdpoll-bar-height';
const BAR_SPACING_TOKEN = '--crowdpoll-bar-spacing';
const BAR_HEIGHT_FALLBACK = 28;
const BAR_SPACING_FALLBACK = 4;
const PHONE_VOTE_ROW_HEIGHT = 44;
// TWEAK196: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. A phone ballot's row height on the grid
// (px); PHONE_VOTE_ROW_HEIGHT stays the maximized view's. TWEAK198: each is the row as drawn and tapped, with no
// transparent tap borders, and the rows stand apart by the bar spacing (--crowdpoll-bar-spacing), as the results bars do.
const PHONE_GRID_VOTE_ROW_HEIGHT = 44;
// How long the message of a recorded vote stays: long enough to read it and reach Undo.
const VOTE_MESSAGE_MS = 6000;
const BALLOT_MAXIMIZED_ABOVE_ROWS = 10;
const PHONE_BAR_PAD = 14;
const PHONE_VOTE_RADIO = 24;
const PHONE_LABEL_GAP = 12;
const COMPACT_LIMITS = { lead: 6, allUpTo: 6 };
const CARD_TOP_GAP = 16;
const MAXIMIZED_LIMITS = { lead: 10, allUpTo: 12, abovePct: 2, allAbovePct: 0 };
// A maximized card lists every choice of a poll this small, with no Show all row.
const SMALL_POLL_CHOICES = 5;
// TWEAK142: a maximized phone card opens with every bar, as if Show all had been pressed, however it was opened;
// Show fewer choices and Show all work as before. false brings back the ten (or the voted choices from More choices).
const MAXIMIZED_OPENS_ALL_CHOICES = true;

function isPhoneLayout(){
  return Boolean(window.matchMedia) && window.matchMedia(PHONE_LAYOUT_QUERY).matches;
}

function barToken(name, fallback, least){
  const root = document.documentElement;
  const value = window.getComputedStyle ? parseFloat(window.getComputedStyle(root).getPropertyValue(name)) : NaN;
  return Number.isFinite(value) && value >= least ? value : fallback;
}

// TWEAK149/TWEAK153: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
// A bar that takes a touch is at least this tall: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
const TOUCH_BAR_MIN_HEIGHT = 44;

function tokenBarLayout(votable){
  const barHeight = barToken(BAR_HEIGHT_TOKEN, BAR_HEIGHT_FALLBACK, 1);
  return {
    barHeight: votable && isTouchOnly() ? Math.max(barHeight, TOUCH_BAR_MIN_HEIGHT) : barHeight,
    gap: barToken(BAR_SPACING_TOKEN, BAR_SPACING_FALLBACK, 0)
  };
}

function phoneBarLayout(votable){
  return Object.assign(tokenBarLayout(votable), { phone: true });
}

// How many token-sized bars fit in `height`.
function barsThatFit(height, votable){
  const { barHeight, gap } = tokenBarLayout(votable);
  return Math.floor((height + gap) / (barHeight + gap));
}

function phoneVoteLayout(maximized){
  return { barHeight: maximized ? PHONE_VOTE_ROW_HEIGHT : PHONE_GRID_VOTE_ROW_HEIGHT, gap: barToken(BAR_SPACING_TOKEN, BAR_SPACING_FALLBACK, 0), phone: true };
}

// How a bar of the poll's results takes a vote: 'tap' casts it at once, 'select' opens the ballot on that choice.
function voteGesture(poll){
  return Boolean(poll) && poll.choiceMode === 'Single-Choice Poll' && poll.voteMutability === 'Dynamic-Vote Poll' ? 'tap' : 'select';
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

// TWEAK162: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Sizes only the maximized ballot above
// phones; every results bar takes the bar tokens (TWEAK153).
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
  return { fill, track, inkOnTrack, inkOnFill: inkOnFillFor(fill, twin, TEXT_ON_FILL_OVERRIDES_DARK), selectedFill: whiteTextFillOf(fill) };
}

const BAR_COLORS = new Map();
const BAR_COLORS_DARK = new Map();

// TWEAK26: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. A TRIAL: true draws Light's bars exactly as Dark's (fill, track,
// text on each and the selected row's fill, from the Dark palette), on the Light card. Every bar's own text keeps its
// contrast (7:1 on the track, 12.8:1 or more on the fill), but a light fill stands only 1.2-1.6:1 from the white card,
// below the Light rules of devScripts/COLOR-CONTRAST.md, so the Light bar tests fail while it is true.
// false restores the Light rules. The line graph and the creator's colour picker are not affected.
const LIGHT_BARS_AS_DARK = false;
// TWEAK27, TWEAK28: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. Kept (no longer a trial): Dark draws every bar exactly as
// Light does (the Light palette and the Light rules: fill, pale track, deep text on the track, white or black on the
// fill, the selected row's fill), on the Dark card. The text in a bar keeps 7:1 on the track and 4.5:1 on the fill, and
// the pale track stands about 3:1 from the card; the fill is not held to 3:1 from the Dark card (devScripts/COLOR-CONTRAST.md).
// The line graph still draws Dark lines from the Dark palette. false brings back Dark's own bars.
const DARK_BARS_AS_LIGHT = true;

function barColorsOf(hex){
  if (!BAR_COLORS.has(hex)) BAR_COLORS.set(hex, LIGHT_BARS_AS_DARK ? darkBarColorsFor(hex) : barColorsFor(hex));
  if (!BAR_COLORS_DARK.has(hex)) BAR_COLORS_DARK.set(hex, DARK_BARS_AS_LIGHT ? barColorsFor(hex) : darkBarColorsFor(hex));
  return { light: BAR_COLORS.get(hex), dark: BAR_COLORS_DARK.get(hex) };
}

[...RESULTS_COLOR_PALETTE, SEMANTIC_AFFIRMATIVE_COLOR, SEMANTIC_NEGATIVE_COLOR].forEach(barColorsOf);

function clipToWidth(width){
  return 'inset(0 calc(100% - ' + width + ') 0 0)';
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

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

const CHECK_MARK_PATH = 'm5 12.5 4.5 4.5L19 7.5';
const CLOSE_X_PATH = 'M18 6 6 18M6 6l12 12';

// A 24 by 24 icon of one stroked path, in the text's colour.
function strokeIcon(d, strokeWidth){
  const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const path = document.createElementNS(SVG_NAMESPACE, 'path');
  path.setAttribute('d', d);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', String(strokeWidth));
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(path);
  return svg;
}

// A bar's label, led by the viewer's mark: a check on a choice they voted for, or, where `marks.boxes`, a box on
// every bar, ticked on those. The mark is part of the label, so it takes the label's ink over the fill and the track.
function setResultLabel(row, label, item, marks){
  const mine = Boolean(marks) && marks.ownIds.indexOf(item.id) !== -1;
  row.classList.toggle('is-mine', mine);
  if (!label) return;
  const parts = [];
  if (mine || (marks && marks.boxes)){
    const mark = document.createElement('span');
    mark.className = marks.boxes ? 'result-box' + (mine ? ' is-ticked' : '') : 'result-mark';
    mark.setAttribute('aria-hidden', 'true');
    if (mine) mark.appendChild(strokeIcon(CHECK_MARK_PATH, 3));
    parts.push(mark);
  }
  parts.push(document.createTextNode(item.label));
  label.replaceChildren(...parts);
}

function renderPollResults(wrap, list, allData, layoutFor, paletteOffset, palette, view, addOwn, addOwnTop, marks){
  if (!wrap || !list) return;

  const data = view ? view.shown : allData;
  const lastRow = view ? view.lastRow : null;
  const count = data.length;
  // TWEAK116: the foot row holds Add your own choice at its left and More choices at its right, either or both;
  // TWEAK126: on a maximized card Add your own choice has a row of its own above the first bar instead.
  const topRow = Boolean(addOwn) && Boolean(addOwnTop);
  const footRow = Boolean(lastRow || (addOwn && !topRow));
  const drawnRows = count + (footRow ? 1 : 0) + (topRow ? 1 : 0);

  // Measured before any DOM changes: the bar area is absolutely
  // positioned (see .bar-scroll-inner in the CSS), so the wrap's size
  // is content-independent by construction. Measuring first is what
  // lets the in-place path below skip the clear-and-rebuild entirely.
  const layout = layoutFor(drawnRows, wrap, ((footRow ? 1 : 0) + (topRow ? 1 : 0)) * (MORE_ROW_HEIGHT + MORE_ROW_GAP));
  const { barHeight, gap } = layout;
  const compact = barHeight < RESULTS_COMPACT_THRESHOLD;
  const phone = Boolean(layout.phone);

  const fontSize = scaleFontSize(barHeight);
  const pad = phone ? PHONE_BAR_PAD : scalePad(fontSize);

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
  const signature = [count, barHeight, gap, compact, fontSize, pad, phone, lastRow ? lastRow.className : '', Boolean(addOwn), topRow].join('|');
  if (list.dataset.renderSignature === signature && barRowsOf(list).length === drawnRows){
    if (lastRow) setLastRow(list.querySelector(':scope > .more-item > :not(.add-own-btn)'), lastRow);
    const rows = data.map((item, i) => {
      const row = list.children[i + (topRow ? 1 : 0)];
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
      setResultLabel(row, label, item, marks);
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

  const addOwnFocused = Boolean(addOwn) && document.activeElement === addOwn;
  barRowsOf(list).forEach((row) => row.remove());
  list.style.rowGap = gap + 'px';
  const anchor = null;
  if (topRow) list.appendChild(addOwnTopRow(addOwn, compact, phone, gap));

  const rows = data.map((item, i) => {
    const color = colors[i];

    const row = document.createElement('li');
    row.className = 'result-row' + (compact ? ' is-compact' : '') + (phone ? ' is-phone' : '');
    row.style.height = barHeight + 'px';
    // TWEAK138: the bar's text size, scaled in CSS by --crowdpoll-bar-label-size-scale / --crowdpoll-bar-pct-size-scale.
    if (!phone) row.style.setProperty('--bar-font-size', fontSize + 'px');
    row.title = item.label + ' — ' + item.pct + '%';
    row.dataset.choiceId = item.id;

    const fill = document.createElement('span');
    fill.className = 'result-fill';

    const label = document.createElement('span');
    label.className = 'result-label';
    setResultLabel(row, label, item, marks);
    label.style.left = pad + 'px';

    const pct = document.createElement('span');
    pct.className = 'result-pct';
    pct.textContent = item.pct + '%';
    pct.style.right = pad + 'px';

    row.append(fill, label, pct);
    list.insertBefore(row, anchor);

    return { row, label, pct: item.pct, color };
  });

  if (footRow){
    const item = document.createElement('li');
    item.className = 'more-item' + (compact ? ' is-compact' : '');
    if (addOwn && !topRow) item.appendChild(addOwn);
    if (lastRow){
      const button = document.createElement('button');
      button.type = 'button';
      setLastRow(button, lastRow);
      item.appendChild(button);
    }
    if (!phone){
      // TWEAK112: as tall as its button, 4px under the last bar whatever the gap between bars.
      item.style.height = MORE_ROW_HEIGHT + 'px';
      item.style.marginTop = (MORE_ROW_GAP - gap) + 'px';
    }
    list.appendChild(item);
  }
  if (addOwnFocused) addOwn.focus({ preventScroll: true });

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

/* TWEAK126: on a maximized card, Add your own choice sits in a row of its own above the first bar, at its right; above
   phones the row is as tall as its button and 4px above the first bar, whatever the gap between bars. */
function addOwnTopRow(addOwn, compact, phone, gap){
  const item = document.createElement('li');
  item.className = 'more-item is-top-row' + (compact ? ' is-compact' : '');
  item.appendChild(addOwn);
  if (!phone){
    item.style.height = MORE_ROW_HEIGHT + 'px';
    item.style.marginBottom = (MORE_ROW_GAP - gap) + 'px';
  }
  return item;
}

/* Every child of a bar list. The Add your own choice button outlives the redraws (TWEAK116): it is moved into the new
   foot row, keeping its focus. */
function barRowsOf(list){
  return Array.from(list.children);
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

// TWEAK109: writes a foot part as one span per item; the stylesheet draws the bullet between items, as between parts.
// TWEAK178: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. An item may be { text, icon }: the icon
// (a symbol id of the page's sprite, e.g. the Follow button's eye) goes before its text, hidden from screen readers.
// TWEAK179: with `href` too, the item is a link, its text underlined (`.card-foot-link-text`).
// TWEAK180: with `iconIsBullet`, its icon stands in for the bullet before it (`.has-icon-bullet`); the part says so
// when that item is its first (`.starts-with-icon-bullet`), since a maximized card draws a part's bullet on the part.
// TWEAK188: with `action: 'share'`, the item is a button that looks like the links (`.card-foot-share`); the card
// opens Share for it, as the header's Share button does.
function setFootItems(el, items){
  const first = items[0];
  el.classList.toggle('starts-with-icon-bullet', typeof first === 'object' && first !== null && first.iconIsBullet === true);
  el.replaceChildren(...items.map((item) => {
    const share = typeof item === 'object' && item.action === 'share';
    const link = typeof item === 'object' && (item.href || share);
    const span = document.createElement(share ? 'button' : link ? 'a' : 'span');
    span.className = share ? 'card-foot-item card-foot-link card-foot-share' : link ? 'card-foot-item card-foot-link' : 'card-foot-item';
    if (typeof item === 'object' && item.icon && item.iconIsBullet === true) span.classList.add('has-icon-bullet');
    if (share){
      span.type = 'button';
      span.title = 'Share poll';
    } else if (link) span.href = item.href;
    const text = typeof item === 'string' ? item : item.text;
    if (typeof item === 'object' && item.icon){
      const svgNs = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(svgNs, 'svg');
      svg.setAttribute('class', 'card-foot-icon');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
      const use = document.createElementNS(svgNs, 'use');
      use.setAttribute('href', '#' + item.icon);
      svg.appendChild(use);
      span.appendChild(svg);
    }
    const at = link && typeof item.linkWord === 'string' ? text.indexOf(item.linkWord) : -1;
    if (at !== -1){
      // TWEAK189: only the link word is underlined; the words around it are plain.
      const words = document.createElement('span');
      words.className = 'card-foot-link-text';
      words.textContent = item.linkWord;
      if (at > 0) span.appendChild(document.createTextNode(text.slice(0, at)));
      span.appendChild(words);
      if (at + item.linkWord.length < text.length) span.appendChild(document.createTextNode(text.slice(at + item.linkWord.length)));
    } else if (link){
      const words = document.createElement('span');
      words.className = 'card-foot-link-text';
      words.textContent = text;
      span.appendChild(words);
    } else if (typeof item === 'object' && item.icon){
      span.appendChild(document.createTextNode(text));
    } else {
      span.textContent = text;
    }
    return span;
  }));
}

// TWEAK179: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Poll Administration opened on a poll,
// editing it; offered on the cards of the viewer's own polls when the account may use Poll Administration.
function editPollHref(pid){
  return '/admin?' + new URLSearchParams({ PID: pid, edit: '1' }).toString();
}
function mayEditPolls(){
  return Boolean(window.Session && typeof window.Session.canCreatePolls === 'function' && window.Session.canCreatePolls());
}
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
  // TWEAK253, TWEAK274: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Start and end, not open and close.
  if (poll.pollState === 'CLOSED') return 'Voting has ended.';
  if (poll.pollState === 'WAITING TO OPEN'){
    // Without a start date there is no start to name ("Voting starts ." otherwise).
    if (!start) return end ? 'Voting ends ' + end + '.' : '';
    return end ? 'Voting starts ' + start + ', and ends ' + end + '.' : 'Voting starts ' + start + '.';
  }
  // An open poll with no end date needs no sentence: the card already reads as open.
  if (!end) return '';
  return start ? 'Voting started ' + start + ', and ends ' + end + '.' : 'Voting ends ' + end + '.';
}

// The words a Voting Instruction shows in bold, in any case: the buttons' names, what to pick, "You voted",
// "Private Poll", the "vote" of "may vote in" or "this poll or vote", and "view". Longer phrases come first, so they
// win over their beginnings.
const INSTRUCTION_BOLD = new RegExp([
  'Cast these votes', 'Cast this vote', 'Remove these votes', 'Remove this vote',
  '\\b(?:click|tap) a bar\\b', '\\b(?:click|tap) one of the other choices\\b', '\\b(?:click|tap) a choice\\b', '\\b(?:click|tap) another choice\\b',
  '\\bselect one or more of the \\d+ choices\\b', '\\bselect one of the \\d+ choices\\b', '\\bselect a choice\\b',
  '\\byou voted\\b', 'Private Poll', 'Public Poll', '\\bview\\b', '\\bmay vote(?= in\\b)', '\\bthis poll or vote\\b'
].join('|'), 'gi');
// The words matched before a bold "vote" that stay plain (no lookbehind: Safari before 16.4 cannot parse one).
const INSTRUCTION_PLAIN_PREFIX = /^(?:may |this poll or )/i;

// A sentence's text as runs, each bold or not.
function instructionTextRuns(text){
  const runs = [];
  let at = 0;
  for (const match of text.matchAll(INSTRUCTION_BOLD)){
    const prefix = (match[0].match(INSTRUCTION_PLAIN_PREFIX) || [''])[0];
    const start = match.index + prefix.length;
    if (start > at) runs.push({ text: text.slice(at, start), bold: false });
    runs.push({ text: match[0].slice(prefix.length), bold: true });
    at = match.index + match[0].length;
  }
  if (at < text.length || !runs.length) runs.push({ text: text.slice(at), bold: false });
  return runs;
}

// The round X that closes a Voting Instruction opened in full: the grid's floating panel, or the box maximized on a phone.
function instructionCloseButton(className){
  const close = document.createElement('button');
  close.type = 'button';
  close.className = className;
  close.setAttribute('aria-label', 'Close Voting Instructions');
  close.title = 'Close';
  const svgNs = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNs, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const cross = document.createElementNS(svgNs, 'path');
  cross.setAttribute('d', 'M7 7 17 17M17 7 7 17');
  cross.setAttribute('fill', 'none');
  cross.setAttribute('stroke', 'currentColor');
  cross.setAttribute('stroke-width', '2.5');
  cross.setAttribute('stroke-linecap', 'round');
  svg.appendChild(cross);
  close.appendChild(svg);
  return close;
}

// A sentence's text as text nodes, with its bold words in strong elements; never innerHTML.
// TWEAK237: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The unpublished line's "Click here" (or "Tap here") in
// an underlined span, to read as a link.
const UNPUBLISHED_LINK_WORDS = /((?:Click|Tap) here)(?= to finish setting up your poll)/;
function instructionTextNodes(text){
  return instructionTextRuns(text).flatMap((run) => {
    if (!run.bold){
      // split() with a capture group puts each match at an odd index.
      return run.text.split(UNPUBLISHED_LINK_WORDS).map((piece, i) => {
        if (i % 2 === 0) return document.createTextNode(piece);
        const words = document.createElement('span');
        words.className = 'voting-instruction-link-words';
        words.textContent = piece;
        return words;
      });
    }
    const strong = document.createElement('strong');
    strong.className = 'voting-instruction-bold';
    strong.textContent = run.text;
    return strong;
  });
}

// Each sentence of a Voting Instruction as runs of text, bold or a voted choice's label (italic), for scripts that
// write the instruction somewhere other than the page.
function votingInstructionRuns(poll, viewer, face, place){
  return votingInstructionSentences(poll, viewer, face, place).map((sentence) =>
    (Array.isArray(sentence) ? sentence : [sentence]).flatMap((part) =>
      typeof part === 'string' ? instructionTextRuns(part) : [{ text: part.label, choice: true }]));
}

// TWEAK236: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. An Initialized poll's creator reads first that it is
// not published, and that the line leads to its configuration (the pencil's page).
// TWEAK237: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Reworded; its "Click here" is underlined.
// TWEAK253: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
const UNPUBLISHED_LINE = /^(?:Your Poll can not receive votes|It needs to "Go Live"|(?:Click|Tap) here to finish setting up your poll)/;
function unpublishedSentence(viewer){
  return 'Your Poll can not receive votes. It needs to "Go Live". ' + (viewer && viewer.touchOnly ? 'Tap' : 'Click') +
    ' here to finish setting up your poll.';
}
function markUnpublishedLine(element, line){
  const on = UNPUBLISHED_LINE.test(sentenceText(line));
  element.classList.toggle('is-unpublished', on);
  if (on){
    element.setAttribute('role', 'link');
    element.tabIndex = 0;
  } else {
    element.removeAttribute('role');
    element.removeAttribute('tabindex');
  }
  return on;
}

// A logged-in viewer who may not vote reads why instead, so is not told who may.
function votingWhoLine(poll, viewer){
  if (viewer && viewer.blockedReason) return '';
  if (poll.pollVisibility !== 'Private Poll') return 'This is a Public Poll: anybody may vote in or view this poll.';
  if (poll.pollSharingMode === 'Invitation Only'){
    return poll.ownPoll === true ? 'This is a Private Poll: only people you invite may vote in or view this poll.' : 'This is a Private Poll: you have been invited. Only people who have been invited may view this poll or vote.';
  }
  return 'This is a Private Poll: only those who have been sent the link may vote in or view this poll.';
}

// The front face votes by clicking a row, which opens the ballot with that one choice; the voting face ticks choices.
// Beside the card (the maximized view's panel) the choices are not below the text, so it does not say so.
// The maximized view ('panel', or 'maximized' for the card's own box there) words both faces alike.
// Where a bar casts the vote (voteGesture 'tap') every place says so, and none mentions a Cast button.
// TWEAK42: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. "Choice" and "Choices" capitalized in every line it writes.
function votingHowLine(poll, viewer, face, place){
  const n = (poll.choices || []).length;
  const below = place === 'panel' ? '' : ' below';
  // A logged-in viewer who may not vote is told why, whether or not voting has opened.
  if (viewer.signedIn && !viewer.mayVote && viewer.blockedReason && poll.pollState !== 'CLOSED') return viewer.blockedReason;
  if (poll.pollState !== 'OPEN') return '';
  if (!viewer.signedIn) return 'Log in to vote.';
  if (!viewer.mayVote) return '';
  const finalVote = poll.voteMutability === 'Final-Vote Poll';
  const voted = (poll.myChoiceIds || []).length > 0;
  const front = face === 'front';
  if (finalVote && voted){
    return ['You voted'].concat(votedForParts(poll, ': '), '. This poll does not allow a vote to be changed.');
  }
  const verb = viewer.touchOnly ? 'tap' : 'click';
  if (voteGesture(poll) === 'tap'){
    const Verb = viewer.touchOnly ? 'Tap' : 'Click';
    if (!voted) return Verb + ' a Choice to vote. ' + Verb + ' your Choice again to remove your vote.';
    return ['You voted'].concat(votedForParts(poll, ': '), '. ' + Verb + ' another Choice to change it, or the same Choice to remove it.');
  }
  const change = finalVote ? 'After voting you may not change your vote.' : 'You may change your vote any number of times until voting ends.';
  if (place === 'panel' || place === 'maximized'){
    const multiple = poll.choiceMode === 'Multiple-Choice Poll';
    const select = 'Select one' + (multiple ? ' or more' : '') + ' of the ' + n + ' Choices';
    const cast = ' Then ' + verb + ' "Cast this vote".';
    const tail = multiple ? ' You may select more than one Choice. ' + change : '';
    if (!voted) return select + '.' + cast + tail;
    const remove = poll.voteMutability === 'Dynamic-Vote Poll' ? ' Or ' + verb + ' "Remove this vote" if you are removing your selection.' : '';
    // TWEAK85: a single-choice vote is replaced by another choice; a multiple-choice vote may keep its own.
    const pick = multiple ? ' one or more of the ' + n + ' Choices' : ' one of the other Choices';
    return ['You voted'].concat(votedForParts(poll, ': '), '. To change your vote, ' + verb + pick + ', followed by "Cast this vote".' + remove + tail);
  }
  // After a vote, a bar on the front opens the ballot with the recorded vote selected. TWEAK79/TWEAK84: where every
  // bar is shown, the bar of a single-choice poll is itself the new selection, so the viewer selects a choice and casts.
  if (voted && front){
    const single = poll.choiceMode === 'Single-Choice Poll';
    const opening = ['You voted'].concat(votedForParts(poll, ': '));
    if (single) return opening.concat('. To change this, select a Choice' + below + ', followed by "Cast this vote". ' + change);
    return opening.concat('. To change your vote, ' + verb + ' a bar' + below + '. Then change your ' + (single ? 'selection' : 'selections') +
      ' followed by "Cast this vote". ' + change);
  }
  if (poll.choiceMode === 'Single-Choice Poll'){
    return 'Select one of the ' + n + ' Choices' + below + '. Then ' + verb + ' "Cast this vote".';
  }
  const pick = front
    ? 'Select one of the ' + n + ' Choices' + below + '. Then ' + verb + ' "Cast this vote".'
    : 'Select one or more of the ' + n + ' Choices' + below + '. Then ' + verb + ' "Cast these votes".';
  return pick + ' You may select more than one Choice. ' + change;
}

// " for "A"", " for "A" and "B"" or " for "A", "B" and "C"" (or after `lead`, e.g. ": "), in the poll's order; each
// { label } part is a quoted choice label, drawn in italics. Empty when none of the recorded choices is still in the poll.
function votedForParts(poll, lead){
  const ownIds = poll.myChoiceIds || [];
  const labels = (poll.choices || []).filter((choice) => ownIds.indexOf(choice.id) !== -1).map((choice) => ({ label: '"' + choice.label + '"' }));
  if (labels.length === 0) return [];
  const parts = [lead || ' for '];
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
  return [votingHowLine(poll, viewer, face, place), votingDatesLine(poll), votingWhoLine(poll, viewer)].filter((sentence) => sentenceText(sentence) !== '');
}

// What a card that is not maximized keeps in view: only the sentences that change what the viewer can do. The rest
// is behind the card's Voting Instructions button.
function standingInstructionSentences(poll, viewer){
  const sentences = [];
  if (viewer.ownsUnpublished) sentences.push(unpublishedSentence(viewer));
  if (poll.pollState === 'CLOSED') return sentences;
  if (poll.pollState === 'OPEN' && !viewer.signedIn) sentences.push('Log in to vote.');
  if (viewer.signedIn && !viewer.mayVote && viewer.blockedReason) sentences.push(viewer.blockedReason);
  const notVoted = (poll.myChoiceIds || []).length === 0;
  if (poll.pollState === 'OPEN' && viewer.mayVote && notVoted && poll.voteMutability === 'Final-Vote Poll'){
    sentences.push('After voting you may not change your vote.');
  }
  return sentences;
}

// The panel's lines: one per sentence, split after a period that ends one, never inside a choice label.
function panelInstructionLines(sentences){
  const lines = [];
  let line = [];
  sentences.forEach((sentence) => {
    (Array.isArray(sentence) ? sentence : [sentence]).forEach((part) => {
      if (typeof part !== 'string'){ line.push(part); return; }
      part.split(/\.\s+/).map((piece, i, pieces) => (i < pieces.length - 1 ? piece + '.' : piece)).forEach((piece, i, pieces) => {
        if (piece) line.push(piece);
        if (i < pieces.length - 1 && line.length){ lines.push(line); line = []; }
      });
    });
    if (line.length){ lines.push(line); line = []; }
  });
  return lines;
}

function votingInstructionLines(poll, viewer, face, place){
  return votingInstructionSentences(poll, viewer, face, place).map(sentenceText);
}

function standingInstructionLines(poll, viewer){
  return standingInstructionSentences(poll, viewer).map(sentenceText);
}

// TWEAK116: a poll that takes the viewer's own choices shows this button at the left of the bars' foot row (beside
// More choices); it opens the add-your-own panel.
function createAddOwnButton(){
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'add-own-btn';
  button.textContent = 'Add your own choice';
  return button;
}

// TWEAK116: the add-your-own panel, floating over the card as the Voting Instructions panel does.
function createAddOwnPanel(maxLength){
  const n = ++addOwnRowsBuilt;
  const panel = document.createElement('div');
  panel.className = 'add-own-float';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Add your own choice');
  panel.hidden = true;
  const intro = document.createElement('p');
  intro.className = 'add-own-intro';
  intro.textContent = 'This poll allows you to add your own choice.';
  const field = document.createElement('div');
  field.className = 'add-own-field';
  const label = document.createElement('label');
  label.className = 'add-own-label';
  label.htmlFor = 'add-own-input-' + n;
  label.textContent = 'New Poll Choice';
  const input = document.createElement('input');
  input.className = 'add-own-input';
  input.id = 'add-own-input-' + n;
  input.type = 'text';
  input.autocomplete = 'off';
  input.setAttribute('enterkeyhint', 'done');
  input.maxLength = maxLength;
  input.placeholder = 'enter your choice here';
  input.setAttribute('aria-describedby', 'add-own-support-' + n);
  const counter = document.createElement('span');
  counter.className = 'add-own-counter';
  counter.setAttribute('aria-hidden', 'true');
  const support = document.createElement('p');
  support.className = 'add-own-support';
  support.id = 'add-own-support-' + n;
  support.setAttribute('aria-live', 'polite');
  support.hidden = true;
  field.append(label, input, counter, support);
  const actions = document.createElement('div');
  actions.className = 'add-own-actions';
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'add-own-cancel';
  cancel.textContent = 'Cancel';
  const save = document.createElement('button');
  save.type = 'button';
  save.className = 'add-own-save';
  save.textContent = 'Save';
  save.disabled = true;
  actions.append(cancel, save);
  // The intro sits under the field (the developer's order), close under its line (TWEAK123).
  panel.append(field, intro, actions);
  return { panel, input, counter, support, cancel, save };
}

// colorOf(item) is the hex the choice's bar has on the front face; a selected row is drawn in that bar's colours.
function renderVotingOptions(wrap, list, data, layoutFor, addOwn, colorOf, addOwnTop){
  if (!wrap || !list) return;

  const count = data.length;

  const addOwnFocused = Boolean(addOwn) && document.activeElement === addOwn;
  barRowsOf(list).forEach((row) => row.remove());

  const layout = layoutFor(count + (addOwn ? 1 : 0), wrap, addOwn ? MORE_ROW_HEIGHT + MORE_ROW_GAP : 0);
  const { barHeight, gap } = layout;
  const compact = barHeight < RESULTS_COMPACT_THRESHOLD;

  const phone = Boolean(layout.phone);
  // TWEAK116: Add your own choice sits alone at the left of the ballot's foot row; the rows go in before it.
  // TWEAK126: on a maximized card it sits above the first row instead, at the right, and the rows follow it.
  let anchor = null;
  if (addOwn && addOwnTop){
    list.appendChild(addOwnTopRow(addOwn, compact, phone, gap));
    if (addOwnFocused) addOwn.focus({ preventScroll: true });
  } else if (addOwn){
    anchor = document.createElement('li');
    anchor.className = 'more-item' + (compact ? ' is-compact' : '');
    anchor.appendChild(addOwn);
    if (!phone){
      anchor.style.height = MORE_ROW_HEIGHT + 'px';
      anchor.style.marginTop = (MORE_ROW_GAP - gap) + 'px';
    }
    list.appendChild(anchor);
    if (addOwnFocused) addOwn.focus({ preventScroll: true });
  }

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
    radio.className = 'vote-radio' + (list.classList.contains('is-multi') ? ' vote-radio--box' : '') + (item.selected ? ' is-selected' : '');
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
  // The voting deck's card has no Follow and no Live Results.
  if (opts.deck) opts = Object.assign({}, opts, { showBookmark: false, showLive: false });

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
  const editLinks = viewport.querySelectorAll('.edit-poll-link');
  const voteNoticeFront = viewport.querySelector('.card-front .poll-vote-notice');
  const closedMessageFront = viewport.querySelector('.card-front .poll-closed-message');
  const editingMessageFront = viewport.querySelector('.card-front .poll-editing-message');
  const stateMessageFront = viewport.querySelector('.card-front .poll-state-message');
  const footFront = viewport.querySelector('.card-front .card-foot');
  const initializedMessageFront = footFront?.querySelector('.poll-initialized-message');
  const closedMessageBack = viewport.querySelector('.poll-closed-message--back');
  const voteErrorBack = viewport.querySelector('.card-back .poll-vote-error');
  const notesBox = viewport.querySelector('.card-front .poll-notes');
  const notesText = notesBox?.querySelector('.poll-notes-text');
  const notesBody = notesBox?.querySelector('.poll-notes-body');
  const notesMore = notesBox?.querySelector('.poll-notes-more');
  const instructionFront = viewport.querySelector('.card-front .voting-instruction');
  const instructionBack = viewport.querySelector('.card-back .voting-instruction');

  // TWEAK87: on a maximized card the foot is one run of text, its parts (count, not yet voted, You voted, vote notice,
  // why listed) separated by bullets; on the grid it is two columns (TWEAK168).
  // Every shown, non-empty part after the first carries .is-foot-follower, whose ::before draws the bullet.
  const footParts = Array.from(viewport.querySelectorAll('.card-front .card-foot :is(.poll-totals, .poll-not-yet-voted, .poll-voted, .poll-vote-notice, .poll-listed-because)'));
  function markFootFollowers(){
    let first = true;
    footParts.forEach((part) => {
      const shown = !part.hidden && part.textContent.trim() !== '';
      part.classList.toggle('is-foot-follower', shown && !first);
      if (shown) first = false;
    });
  }
  const foot = viewport.querySelector('.card-front .card-foot');
  if (foot && typeof MutationObserver === 'function'){
    new MutationObserver(markFootFollowers).observe(foot, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden'] });
  }
  markFootFollowers();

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
  // Votes of this card that the page has not yet had answered, and the choices the server last confirmed.
  let pendingVotes = 0;
  let settledChoiceIds = [];
  // Set while a ballot that a grid bar opened maximized is shown: casting it returns to the grid.
  let castReturnsToGrid = false;

  // TWEAK153: the results bars take the bar tokens at every width; the ballot keeps layoutFor.
  function resultsLayoutFor(){
    const votable = mayOpenBallot();
    return isPhoneLayout() ? phoneBarLayout(votable) : tokenBarLayout(votable);
  }

  function votingLayoutFor(count, wrap, reserve){
    return isPhoneLayout() ? phoneVoteLayout(isMaximized) : layoutFor(count, wrap, reserve);
  }

  function essential(){
    return essentialChoices(data, (poll && poll.myChoiceIds) || [], isMaximized ? MAXIMIZED_LIMITS : COMPACT_LIMITS);
  }

  // `reserve`: the height kept for the foot row (TWEAK116).
  function capacity(wrap, reserve){
    return wrap.clientHeight === 0 ? Infinity : computeMaxBarsAtFloor(wrap.clientHeight - (reserve || 0));
  }

  function ballotRows(){
    return data.length;
  }

  function ballotOpensMaximized(){
    if (!data || isMaximized) return false;
    if (ballotRows() > BALLOT_MAXIMIZED_ABOVE_ROWS) return true;
    return isPhoneLayout() ? essential().hiddenCount > 0
      : ballotRows() > capacity(votingWrap, showsAddOwnRow() ? MORE_ROW_HEIGHT + MORE_ROW_GAP : 0);
  }

  function votedChoices(){
    const ownIds = (poll && poll.myChoiceIds) || [];
    if (!data.some((choice) => choice.pct >= 1)) return data;
    return data.filter((choice) => choice.pct >= 1 || ownIds.indexOf(choice.id) !== -1);
  }

  // TWEAK168: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The bars take the height the foot
  // leaves them; Show all goes into the foot before they are counted again, since the foot may grow with it.
  function fitting(){
    const all = { shown: data, hiddenCount: 0, hiddenShare: 0 };
    const refocus = Boolean(footShowAll) && document.activeElement === footShowAll;
    setFootShowAll(null);
    const votable = mayOpenBallot();
    if (resultsWrap.clientHeight === 0 || data.length <= barsThatFit(resultsWrap.clientHeight, votable)) return all;
    if (!footInitialized()) setFootShowAll(showAllRow());
    if (refocus && footShowAll.isConnected) footShowAll.focus({ preventScroll: true });
    return fittingChoices(data, (poll && poll.myChoiceIds) || [], Math.max(0, barsThatFit(resultsWrap.clientHeight, votable)));
  }

  function showAllRow(){
    return { className: 'more-row', text: 'Show all ' + data.length + ' choices' };
  }

  function rankedView(){
    if (opts.deck) return { shown: data, lastRow: null };
    const { shown, hiddenCount, hiddenShare } = isMaximized || isPhoneLayout() ? essential() : fitting();
    const share = poll.choiceMode === 'Single-Choice Poll' ? ' · ' + hiddenShare + '%' : '';
    if (!isMaximized){
      // TWEAK163: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details
      return { shown, lastRow: hiddenCount === 0 ? null : showAllRow() };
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

  // TWEAK168: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. On the grid both foot buttons are in
  // the card's foot, so the bar list ends at its last bar; a maximized card keeps them in its bar list.
  function resultsView(){
    setFootAddOwn(!isMaximized && showsAddOwnRow() && !footInitialized());
    if (isMaximized) setFootShowAll(null);
    const view = rankedView();
    if (isMaximized) return { shown: inDisplayOrder(view.shown), lastRow: view.lastRow };
    setFootShowAll(footInitialized() ? null : view.lastRow);
    return { shown: inDisplayOrder(view.shown), lastRow: null };
  }

  // ---- The grid's foot buttons (TWEAK168) ----
  // Add your own choice heads the foot's left column, Show all its right one; each is moved only when it is not
  // already in place, so it keeps its focus.
  const footStart = footFront?.querySelector('.card-foot-start');
  const footEnd = footFront?.querySelector('.card-foot-end');
  let footShowAll = null;

  function footInitialized(){
    return Boolean(poll) && poll.pollState === 'INITIALIZED';
  }

  function placeFootButton(column, button, shown){
    if (!column || !button) return;
    if (shown && column.firstElementChild !== button) column.prepend(button);
    else if (!shown && button.parentNode === column) button.remove();
  }

  function setFootAddOwn(shown){
    if (shown || addOwnButtons.results) placeFootButton(footStart, addOwnButton('results'), shown);
    syncFoot();
  }

  function setFootShowAll(lastRow){
    if (lastRow && !footShowAll){
      footShowAll = document.createElement('button');
      footShowAll.type = 'button';
      footShowAll.addEventListener('click', (event) => {
        event.stopPropagation();
        requestMaximize({ choices: 'voted' });
      });
    }
    if (lastRow) setLastRow(footShowAll, lastRow);
    placeFootButton(footEnd, footShowAll, Boolean(lastRow));
    syncFoot();
  }

  // The classes tell the stylesheet which columns start with a button; an Initialized poll's foot says so alone.
  function syncFoot(){
    if (!footFront) return;
    footFront.classList.toggle('has-add-own', Boolean(footStart) && Boolean(addOwnButtons.results) && addOwnButtons.results.parentNode === footStart);
    footFront.classList.toggle('has-show-all', Boolean(footEnd) && Boolean(footShowAll) && footShowAll.parentNode === footEnd);
    const initialized = footInitialized();
    footFront.classList.toggle('is-initialized', initialized);
    // TWEAK236: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The Voting Instructions say it instead.
    if (initializedMessageFront){
      initializedMessageFront.hidden = true;
      initializedMessageFront.textContent = '';
    }
  }

  function ballot(){
    return ballotOpensMaximized() && !cardFlip.classList.contains('is-flipped') ? [] : inDisplayOrder(data);
  }

  function renderBallot(){
    const hexById = new Map(resultColors().map((c) => [c.id, c.hex]));
    renderVotingOptions(votingWrap, votingList, ballot(), votingLayoutFor, shownAddOwnItem('vote'), (item) => hexById.get(item.id), isMaximized);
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

  // TWEAK72: whether the bottom Cast row is in the window once the card's top sits under the fixed chrome, as
  // opening the ballot places it, leaving out the top row's own height. Independent of the current scroll.
  function bottomRowFitsWindow(){
    const bottomRow = submitBtn.closest('.actions');
    if (!bottomRow) return true;
    const chrome = window.FixedChrome ? window.FixedChrome.height() : 0;
    const topHeight = topRow.hidden ? 0 : topRow.getBoundingClientRect().height + (parseFloat(getComputedStyle(topRow).marginBottom) || 0);
    const rowBottom = bottomRow.getBoundingClientRect().bottom - viewport.getBoundingClientRect().top - topHeight;
    return chrome + CARD_TOP_GAP + rowBottom <= window.innerHeight;
  }

  function syncTopRow(){
    if (!topRow || !submitBtn) return;
    const shown = isMaximized && !isPhoneLayout() && Boolean(poll) && poll.choices.length >= 10 && !submitBtn.hidden &&
      !bottomRowFitsWindow();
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

  // TWEAK02: See specs/20261209-121846-STREAMLINE-VOTING for details.
  function revealVoteError(){
    if (voteErrorBack && !voteErrorBack.hidden && voteErrorBack.scrollIntoView) voteErrorBack.scrollIntoView({ block: 'center' });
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

  // While read more shows, the notes' last line is cut to three quarters of its width (TWEAK129) (is-clipped: the .poll-notes-cut float),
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
    // On the personal tabs, why this poll is listed. Your Polls says nothing: every poll in it was created by the
    // viewer.
    const reasons = opts.tab === 'your-polls' || !Array.isArray(poll.listedBecause) ? [] : poll.listedBecause;
    // TWEAK109: every item of the foot is its own span, so the same large bullet stands between all of them.
    // TWEAK168: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Your poll follows the count;
    // not yet voted has a line of its own under it.
    const totals = [poll.totalVoted + noun + (poll.totalVoted === 1 ? '' : 's')];
    // TWEAK179: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Your poll is a link to edit it, after
    // the pencil, when the account may use Poll Administration.
    // TWEAK183: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Your Polls, which says no other
    // reason, still says Your poll (and so offers its link), on the grid and maximized.
    if (reasons.indexOf('created') !== -1 || opts.tab === 'your-polls'){
      // TWEAK190: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The pencil is its bullet.
      totals.push(mayEditThisPoll() ? { text: 'Your poll', icon: 'edit-poll-pencil', href: editPollHref(opts.pid), iconIsBullet: true } : 'Your poll');
    }
    viewport.querySelectorAll('.poll-totals').forEach((el) => { setFootItems(el, totals); });
    const notYet = typeof poll.totalNotYetVoted === 'number' && poll.totalNotYetVoted > 0 ? [poll.totalNotYetVoted + ' not yet voted'] : [];
    viewport.querySelectorAll('.poll-not-yet-voted').forEach((el) => {
      setFootItems(el, notYet);
      el.hidden = notYet.length === 0;
    });
    // TWEAK109: a private poll no longer says "Private" here.
    const votedEl = viewport.querySelector('.poll-voted');
    if (votedEl){
      // TWEAK182: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The Vote tab's ballot is its bullet.
      setFootItems(votedEl, reasons.indexOf('voted') !== -1 ? [{ text: 'You voted', icon: 'foot-ballot', iconIsBullet: true }] : []);
      showVotedLine();
    }
    const because = viewport.querySelector('.poll-listed-because');
    if (because){
      // TWEAK178: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. New wording, the Follow button's eye
      // before Following this poll, and no Trending (a trending poll's foot has no reason).
      const words = {
        // TWEAK181/TWEAK182: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. An envelope with Share's
        // mark, and Share's own icon, are their bullets.
        invited: { text: 'You have been invited', icon: 'foot-invited', iconIsBullet: true },
        // TWEAK189: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. "Link" capitalized; only it is
        // underlined when the item opens Share (`linkWord`).
        // TWEAK13: See specs/20261209-121846-STREAMLINE-VOTING for details. Reworded; the ordinary bullet, no icon.
        linked: { text: 'You opened the Link to this poll', linkWord: 'Link' },
        // TWEAK180: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The eye is its bullet.
        // TWEAK202: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details
        bookmarked: { text: 'Following this poll', icon: 'watching-eye-on', iconIsBullet: true }
      };
      // TWEAK188: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. You were sent the link opens Share,
      // when the header offers it.
      if (SHAREABLE_STATES.indexOf(poll.pollState) !== -1) words.linked = Object.assign({}, words.linked, { action: 'share' });
      const parts = reasons.map((r) => words[r]).filter(Boolean);
      setFootItems(because, parts);
      because.hidden = parts.length === 0;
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
    'This poll is momentarily unavailable for voting. Please try again shortly.';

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
    // The reason itself is the Voting Instructions' first sentence.
    if (!viewerBlockedReason()) return;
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
      closedMessageFront.textContent = closed ? 'Voting ended ' + dateText : '';   // TWEAK274
    }

    if (votingWrap) votingWrap.hidden = closed;
    if (submitBtn) submitBtn.hidden = closed;
    if (closedMessageBack){
      closedMessageBack.hidden = !closed;
      closedMessageBack.textContent = closed ? 'Voting ended ' + dateText : '';   // TWEAK274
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
    // TWEAK253: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
    'INITIALIZED': 'Waiting to "Go Live"',
    'EDITING': 'Setting up',
    'AWAITING APPROVAL': 'Being approved',
    'REJECTED': 'Rejected',
    'ARCHIVED': 'Hidden'
  };
  var NOT_VOTABLE_STATES = ['INITIALIZED', 'AWAITING APPROVAL', 'REJECTED', 'ARCHIVED'];

  function updateStateMessage(){
    const state = poll ? poll.pollState : '';
    const title = STATE_TITLES[state];
    if (stateMessageFront){
      // TWEAK168: Initialized is said in the foot instead (syncFoot).
      const shown = Boolean(title) && opts.tab === 'your-polls' && state !== 'INITIALIZED';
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
    const shown = !opts.deck && Boolean(poll) && !poll.notPublished && SHAREABLE_STATES.indexOf(poll.pollState) !== -1;
    shareBtns.forEach((btn) => {
      btn.hidden = !shown;
      if (shown) btn.setAttribute('aria-label', 'Share poll: ' + poll.title);
      btn.closest('.poll-title-row').classList.toggle('has-share', shown);
    });
    syncEditLinks();
  }

  // TWEAK179: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The pencil before Share, on the viewer's
  // own poll; .has-edit tells the stylesheet, as .has-share does.
  function mayEditThisPoll(){
    return Boolean(poll) && !poll.notPublished && poll.ownPoll === true && mayEditPolls();
  }
  function syncEditLinks(){
    const shown = mayEditThisPoll();
    editLinks.forEach((link) => {
      link.hidden = !shown;
      if (shown){
        link.href = editPollHref(opts.pid);
        link.setAttribute('aria-label', 'Edit poll: ' + poll.title);
      }
      link.closest('.poll-title-row').classList.toggle('has-edit', shown);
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

  // ---- Add your own choice (TWEAK116) ----
  // A button per face, kept across redraws, and one panel per card, floating over it as the Voting Instructions panel
  // does: its bottom on the bottom of the last bar of the face shown, dragged up and down within the card.
  const addOwnButtons = { results: null, vote: null };
  let addOwnPanel = null;

  function addOwnButton(face){
    if (!addOwnButtons[face]){
      const button = createAddOwnButton();
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        openAddOwnFloat(face);
      });
      addOwnButtons[face] = button;
    }
    return addOwnButtons[face];
  }

  function shownAddOwnItem(face){
    return showsAddOwnRow() ? addOwnButton(face) : null;
  }

  function addOwnFloatOpen(){
    return Boolean(addOwnPanel) && !addOwnPanel.panel.hidden;
  }

  function focusAfterFilling(face){
    const primary = face === 'vote' ? submitBtn : null;
    const target = primary && !primary.hidden && !primary.disabled
      ? primary
      : viewport.querySelector((face === 'vote' ? '.card-back' : '.card-front') + ' .maximize-btn');
    if (target) target.focus();
  }

  function buildAddOwnPanel(){
    addOwnPanel = createAddOwnPanel(choiceLabelMax);
    addOwnPanel.face = 'results';
    addOwnPanel.top = 0;
    const { panel, input, counter, support, cancel, save } = addOwnPanel;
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
      save.disabled = busy || input.value.trim() === '' || isListed();
    }
    addOwnPanel.update = update;

    async function add(){
      const label = input.value.trim();
      if (busy || label === '' || isListed()) return;
      busy = true;
      save.disabled = true;
      input.setAttribute('aria-busy', 'true');
      const result = await saveChoice(label);
      busy = false;
      input.removeAttribute('aria-busy');
      if (result.ok){
        const face = addOwnPanel.face;
        closeAddOwnFloat();
        if (window.SharePoll) window.SharePoll.snackbar('Choice added');
        const button = addOwnButtons[face];
        if (button && button.isConnected) button.focus();
        else focusAfterFilling(face);
        return;
      }
      update();
      showSupport(result.status === 429 ? ADD_OWN_TOO_SOON : result.error || ADD_OWN_FAILED);
      input.focus();
    }

    function cancelAdding(){
      const face = addOwnPanel.face;
      closeAddOwnFloat();
      const button = addOwnButtons[face];
      if (button && button.isConnected) button.focus();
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
        event.preventDefault();
        cancelAdding();
        return;
      }
      if (event.key !== 'Enter') return;
      event.preventDefault();
      add();
    });
    cancel.addEventListener('click', cancelAdding);
    save.addEventListener('click', add);
    // Taps and drags on the panel are the panel's own: they neither lift nor open the card.
    panel.addEventListener('click', (event) => event.stopPropagation());
    wireFloatDrag(panel, 'input, button, label', () => addOwnPanel.top, (top) => placeAddOwnFloat(top));
    viewport.appendChild(panel);
  }

  // The bottom of the last bar (or ballot row) of a face, from the card's top: the panel opens with its bottom there.
  function lastBarBottom(face){
    const list = face === 'vote' ? votingList : resultsList;
    if (!list) return 0;
    const bars = list.querySelectorAll(face === 'vote' ? ':scope > .vote-row' : ':scope > .result-row');
    const last = bars[bars.length - 1] || list.querySelector(':scope > .more-item');
    if (!last) return 0;
    return last.getBoundingClientRect().bottom - viewport.getBoundingClientRect().top;
  }

  function placeAddOwnFloat(top){
    if (!addOwnFloatOpen()) return;
    addOwnPanel.top = placeFloatPanel(addOwnPanel.panel, top);
  }

  function openAddOwnFloat(face){
    if (openFloatClose && openFloatClose !== closeAddOwnFloat) openFloatClose();
    openFloatClose = closeAddOwnFloat;
    if (!addOwnPanel) buildAddOwnPanel();
    addOwnPanel.face = face;
    addOwnPanel.panel.hidden = false;
    viewport.classList.add('has-instruction-float');
    addOwnPanel.update();
    // TWEAK126: on a maximized card the button is above the first bar, so the panel opens just under it.
    const topRow = addOwnButton(face).closest('.is-top-row');
    if (topRow) placeAddOwnFloat(topRow.getBoundingClientRect().bottom - viewport.getBoundingClientRect().top + MORE_ROW_GAP);
    else placeAddOwnFloat(lastBarBottom(face) - addOwnPanel.panel.offsetHeight);
    addOwnPanel.input.focus({ preventScroll: true });
  }

  // Closing empties the panel, so it opens empty next time.
  function closeAddOwnFloat(){
    if (openFloatClose === closeAddOwnFloat) openFloatClose = null;
    if (!addOwnPanel) return;
    const { panel, input, counter, support, save } = addOwnPanel;
    input.value = '';
    counter.textContent = '';
    support.textContent = '';
    support.hidden = true;
    input.removeAttribute('aria-invalid');
    save.disabled = true;
    if (panel.hidden) return;
    panel.hidden = true;
    if (!floatPanel || floatPanel.hidden) viewport.classList.remove('has-instruction-float');
  }

  function clearAddOwnRows(){
    closeAddOwnFloat();
  }

  function syncAddOwnRows(){
    if (!showsAddOwnRow()) closeAddOwnFloat();
    else if (addOwnFloatOpen()) addOwnPanel.update();
  }

  function render(){
    if (!data) return;
    votingList?.classList.toggle('is-multi', Boolean(poll) && poll.choiceMode !== 'Single-Choice Poll');
    if (!isPhoneLayout() && ballotOpensMaximized() && cardFlip.classList.contains('is-flipped') && !addOwnFloatOpen()){
      pendingSelection = selectedIds();
      cardFlip.classList.remove('is-flipped');
    }
    renderPollResults(resultsWrap, resultsList, data, resultsLayoutFor, paletteOffset, palette, resultsView(), isMaximized ? shownAddOwnItem('results') : null, isMaximized, resultMarks());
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

  function resultMarks(){
    return { ownIds: recordedChoiceIds(), boxes: mayOpenBallot() && poll.choiceMode === 'Multiple-Choice Poll' };
  }

  function mayOpenBallot(){
    if (!poll || poll.notPublished || opts.showVote === false) return false;
    if (poll.pollState === 'CLOSED' || NOT_VOTABLE_STATES.indexOf(poll.pollState) !== -1) return false;
    return !isEditing() && !viewerBlockedReason();
  }

  function syncVotableBars(){
    if (!resultsList) return;
    const votable = mayOpenBallot();
    const removable = voteGesture(poll) === 'tap' ? recordedChoiceIds() : [];
    resultsList.querySelectorAll(':scope > .result-row').forEach((row) => {
      row.classList.toggle('is-votable', votable);
      if (votable){
        const item = data.find((choice) => choice.id === row.dataset.choiceId);
        const label = item ? item.label : '';
        row.setAttribute('role', 'button');
        row.tabIndex = 0;
        row.setAttribute('aria-label', removable.indexOf(row.dataset.choiceId) !== -1 ? 'Your vote: ' + label + '. Press to remove.' : 'Vote: ' + label);
      } else {
        row.removeAttribute('role');
        row.removeAttribute('tabindex');
        row.removeAttribute('aria-label');
      }
    });
  }

  function instructionViewer(){
    const signedIn = !opts.isSignedIn || opts.isSignedIn();
    const blockedReason = signedIn ? viewerBlockedReason() : '';
    return { signedIn, mayVote: signedIn && !blockedReason, blockedReason, touchOnly: isTouchOnly() };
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
      markUnpublishedLine(span, line);
      const parts = Array.isArray(line) ? line : [line];
      const labels = parts.filter((part) => typeof part !== 'string').length;
      if (span.textContent === sentenceText(line) && span.querySelectorAll('em').length === labels) return;
      span.replaceChildren(...parts.flatMap((part) => {
        if (typeof part === 'string') return instructionTextNodes(part);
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
  // The floating Voting Instructions panel on a phone (TWEAK86, below): its element, text, place and the lines of each face.
  let floatPanel = null;
  let floatText = null;
  let floatTop = 0;
  let floatLines = { front: [], voting: [] };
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
      markUnpublishedLine(line, parts);
      line.replaceChildren(...parts.flatMap((part) => {
        if (typeof part === 'string') return instructionTextNodes(part);
        const em = document.createElement('em');
        em.className = 'voting-instruction-choice';
        em.textContent = part.label;
        return em;
      }));
      return line;
    });
    panel.replaceChildren(title, ...lines);
    panel.hidden = false;
    if (!panel.dataset.unpublishedLink){
      panel.dataset.unpublishedLink = '1';
      wireUnpublishedLinks(panel);
    }
  }

  // TWEAK236: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. A line marked is-unpublished goes where the
  // pencil goes, through the pencil itself so a ballot left unsaved still asks first.
  function openEditPage(){
    const link = editLinks[0];
    if (link && !link.hidden) link.click();
  }
  function wireUnpublishedLinks(container){
    container.addEventListener('click', (event) => {
      if (!event.target.closest || !event.target.closest('.is-unpublished')) return;
      event.stopPropagation();
      openEditPage();
    });
    container.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' || !event.target.classList || !event.target.classList.contains('is-unpublished')) return;
      event.preventDefault();
      event.stopPropagation();
      openEditPage();
    });
  }
  [instructionFront, instructionBack].forEach((block) => { if (block) wireUnpublishedLinks(block); });

  function unpublishedOwnPoll(){
    return footInitialized() && mayEditThisPoll();
  }
  // The creator's X keeps the panel closed until read more... opens it again.
  let unpublishedFloatClosed = false;

  // The maximized view shows the instructions in full; the grid's and the voting deck's cards only what stands.
  function showsFullInstructions(){
    return isMaximized && !opts.deck;
  }

  function syncVotingInstruction(){
    const placeholder = !poll || poll.notPublished;
    const viewer = placeholder ? null : instructionViewer();
    const unpublished = !placeholder && unpublishedOwnPoll();
    const linesFor = (face, place) => placeholder ? [] :
      (unpublished ? [unpublishedSentence(viewer)] : []).concat(votingInstructionSentences(poll, viewer, face, place));
    const panel = placeholder ? null : panelSlot();
    const full = showsFullInstructions();
    const boxPlace = full ? 'maximized' : undefined;
    const standing = placeholder || full ? [] : standingInstructionSentences(poll, Object.assign({}, viewer, { ownsUnpublished: unpublished }));
    const boxShown = !placeholder && !panel && (full || standing.length > 0);
    writeInstruction(instructionBack, full ? linesFor('voting', boxPlace) : standing, boxShown);
    writeInstruction(instructionFront, full ? linesFor('front', boxPlace) : standing, boxShown);
    writeInstructionPanel(panel, panel ? linesFor(cardFlip.classList.contains('is-flipped') ? 'voting' : 'front', 'panel') : []);
    floatLines = { front: linesFor('front', boxPlace), voting: linesFor('voting', boxPlace) };
    if (placeholder) closeInstructionFloat();
    else fillInstructionFloat();
    if (unpublished && !isMaximized && !unpublishedFloatClosed && (!floatPanel || floatPanel.hidden)) openInstructionFloat();
    else if (!unpublished && floatPanel && !floatPanel.hidden && floatPanel.classList.contains('is-unpublished')) closeInstructionFloat();
  }

  // The panel follows the face shown; when the card turns, the floating panel's bottom moves to the new face's box,
  // measured again once the turn has ended.
  let floatFlipped = cardFlip.classList.contains('is-flipped');
  // TWEAK147: See specs\20261129-003702-VOTING-FACE-INSTRUCTIONS for details.
  const INSTRUCTION_FLOAT_RAISE = 4;
  function alignInstructionFloat(){
    if (!floatPanel || floatPanel.hidden) return;
    placeInstructionFloat(instructionBoxBottom() - floatPanel.offsetHeight - INSTRUCTION_FLOAT_RAISE);
  }
  if (typeof MutationObserver === 'function'){
    new MutationObserver(() => {
      if (instructionPanel) syncVotingInstruction();
      fillInstructionFloat();
      const flipped = cardFlip.classList.contains('is-flipped');
      if (flipped !== floatFlipped){
        floatFlipped = flipped;
        // TWEAK116: the add-your-own panel belongs to the face it was opened from.
        closeAddOwnFloat();
        // Back on its front, the card closes the panel; turned to its voting face, the panel moves to that face's box.
        if (flipped) alignInstructionFloat();
        else closeInstructionFloat();
        if (flipped) closeNotesFloat(); // TWEAK22: the notes are the front's
      }
    }).observe(cardFlip, { attributes: true, attributeFilter: ['class'] });
  }
  cardFlip.addEventListener('transitionend', (event) => {
    if (event.target === cardFlip && event.propertyName === 'transform') alignInstructionFloat();
  });

  // As with the notes: while read more shows, the last line is cut to three quarters of its width and read more sits beside it.
  function decideInstructionMore(block){
    if (!block || block.hidden) return;
    const text = block.querySelector('.voting-instruction-text');
    const more = block.querySelector('.voting-instruction-more');
    text.classList.remove('is-clipped');
    if (!showsFullInstructions()){
      more.hidden = true;
      return;
    }
    if (block.classList.contains('is-expanded')){
      more.hidden = block.classList.contains('is-closable');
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
    let close = null;
    more.addEventListener('click', (event) => {
      event.stopPropagation();
      // TWEAK141: a maximized card's read more opens the floating panel on a phone.
      if (isPhoneLayout()){
        openInstructionFloat();
        return;
      }
      // Maximized above phones, the opened box closes with an X, as the grid's floating panel does, not with read less
      // (TWEAK101, on every device since TWEAK115; a phone's opens the floating panel since TWEAK141).
      block.classList.add('is-expanded', 'is-closable');
      if (!close){
        close = instructionCloseButton('voting-instruction-close');
        close.addEventListener('click', (closeEvent) => {
          closeEvent.stopPropagation();
          block.classList.remove('is-expanded', 'is-closable');
          close.hidden = true;
          more.textContent = 'read more...';
          decideInstructionMore(block);
        });
        block.appendChild(close);
      }
      close.hidden = false;
      decideInstructionMore(block);
    });
    if (typeof ResizeObserver === 'function') new ResizeObserver(() => decideInstructionMore(block)).observe(text);
  });

  // ---- Floating Voting Instructions (TWEAK86; above phones too since TWEAK115) ----
  // Read more opens the whole Voting Instruction in a panel floating over the card: on a phone as wide as the viewport,
  // above phones as wide as the card,
  // opening just under the title's first line, dragged up and down but never past the card's top or bottom. It sits in
  // the card's viewport, outside the flip, so it scrolls with the card and does not turn with it; its text follows the
  // face shown. Its X, maximizing, the card leaving, or another card's panel closes it.

  function buildInstructionFloat(){
    floatPanel = document.createElement('div');
    floatPanel.className = 'voting-instruction-float';
    floatPanel.setAttribute('role', 'dialog');
    floatPanel.setAttribute('aria-label', 'Voting Instructions');
    floatPanel.hidden = true;
    floatText = document.createElement('div');
    floatText.className = 'voting-instruction-float-text';
    const close = instructionCloseButton('voting-instruction-float-close');
    close.addEventListener('click', (event) => {
      event.stopPropagation();
      if (floatPanel.classList.contains('is-unpublished')) unpublishedFloatClosed = true;
      closeInstructionFloat();
    });
    floatPanel.append(floatText, close);
    // Taps and drags on the panel are the panel's own: they neither lift nor open the card.
    // TWEAK236: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. An unpublished poll's panel is all one link,
    // except its X; a drag is not a click.
    let pressedAt = null;
    floatPanel.addEventListener('pointerdown', (event) => { pressedAt = { x: event.clientX, y: event.clientY }; });
    floatPanel.addEventListener('click', (event) => {
      event.stopPropagation();
      if (!floatPanel.classList.contains('is-unpublished')) return;
      if (event.target.closest && event.target.closest('.voting-instruction-float-close')) return;
      const moved = pressedAt && Math.hypot(event.clientX - pressedAt.x, event.clientY - pressedAt.y) > 4;
      pressedAt = null;
      if (!moved) openEditPage();
    });
    wireFloatDrag(floatPanel, '.voting-instruction-float-close', () => floatTop, (top) => placeInstructionFloat(top));
    viewport.appendChild(floatPanel);
  }

  // A floating panel is dragged up and down by any pointer, except on the parts that `ignore` names (TWEAK116: shared
  // by the Voting Instructions and the add-your-own panels).
  function wireFloatDrag(panel, ignore, topOf, place){
    let drag = null;
    panel.addEventListener('pointerdown', (event) => {
      event.stopPropagation();
      if (event.target.closest && event.target.closest(ignore)) return;
      drag = { id: event.pointerId, y: event.clientY, top: topOf() };
      panel.classList.add('is-dragging');
      if (panel.setPointerCapture){
        try { panel.setPointerCapture(event.pointerId); } catch (error) { /* a pointer that cannot be captured still drags */ }
      }
    });
    panel.addEventListener('pointermove', (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      event.preventDefault();
      place(drag.top + event.clientY - drag.y);
    });
    const endDrag = (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      drag = null;
      panel.classList.remove('is-dragging');
    };
    panel.addEventListener('pointerup', endDrag);
    panel.addEventListener('pointercancel', endDrag);
  }

  function fillInstructionFloat(){
    if (!floatPanel || floatPanel.hidden) return;
    const lines = floatLines[cardFlip.classList.contains('is-flipped') ? 'voting' : 'front'] || [];
    const nodes = [];
    const icon = instructionFront && instructionFront.querySelector('.voting-instruction-icon');
    if (icon) nodes.push(icon.cloneNode(true));
    const label = document.createElement('strong');
    label.textContent = 'Voting Instructions:';
    nodes.push(label, document.createTextNode(' '));
    let unpublished = false;
    lines.forEach((line) => {
      const span = document.createElement('span');
      span.className = 'voting-instruction-line';
      if (markUnpublishedLine(span, line)) unpublished = true;
      (Array.isArray(line) ? line : [line]).forEach((part) => {
        if (typeof part === 'string'){
          span.append(...instructionTextNodes(part));
          return;
        }
        const em = document.createElement('em');
        em.className = 'voting-instruction-choice';
        em.textContent = part.label;
        span.appendChild(em);
      });
      nodes.push(span);
    });
    floatText.replaceChildren(...nodes);
    floatPanel.classList.toggle('is-unpublished', unpublished);
    placeInstructionFloat(floatTop);
  }

  // On a phone edge to edge across the viewport, above phones across the card (TWEAK115); `top` (from the card's top)
  // kept between the card's top and bottom.
  function placeInstructionFloat(top){
    if (!floatPanel || floatPanel.hidden) return;
    floatTop = placeFloatPanel(floatPanel, top);
  }

  // Places a floating panel and answers its top, kept within the card (TWEAK116: shared by both panels).
  function placeFloatPanel(panel, top){
    if (isPhoneLayout()){
      const left = viewport.getBoundingClientRect().left;
      panel.style.left = (-left) + 'px';
      panel.style.width = document.documentElement.clientWidth + 'px';
    } else {
      panel.style.left = '0px';
      panel.style.width = viewport.offsetWidth + 'px';
    }
    const room = Math.max(0, viewport.offsetHeight - panel.offsetHeight);
    const placed = Math.min(Math.max(0, top), room);
    panel.style.top = placed + 'px';
    return placed;
  }

  // The bottom of the face shown's Voting Instruction box, from the card's top: the panel opens with its bottom there.
  function instructionBoxBottom(){
    const face = cardFlip.classList.contains('is-flipped') ? '.card-back' : '.card-front';
    const box = viewport.querySelector(face + ' .voting-instruction');
    // With no box on the card the panel opens under the card's head.
    if (!box || box.hidden) return headerBottom() + (floatPanel ? floatPanel.offsetHeight : 0) + INSTRUCTION_FLOAT_RAISE;
    return box.getBoundingClientRect().bottom - viewport.getBoundingClientRect().top;
  }

  // TWEAK236: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. An unpublished poll's panel opens with its top at
  // the header's bottom, and stays open beside other cards' panels, since each such card has its own.
  function headerBottom(){
    const header = viewport.querySelector('.card-front .poll-title-wrap');
    return header ? header.getBoundingClientRect().bottom - viewport.getBoundingClientRect().top : 0;
  }
  function placeAtHeader(){
    placeInstructionFloat(headerBottom());
  }

  viewport.querySelectorAll('.instruction-help-btn').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      if (floatPanel && !floatPanel.hidden) closeInstructionFloat();
      else openInstructionFloat();
    });
  });

  // The hint a first-time voter reads above the bars; its X tells the owner, which does not place it again.
  let voteHint = null;
  function setHint(shown){
    if (!shown){
      if (voteHint) voteHint.remove();
      voteHint = null;
      return;
    }
    if (voteHint || !resultsWrap) return;
    voteHint = document.createElement('div');
    voteHint.className = 'first-vote-hint';
    voteHint.setAttribute('role', 'note');
    const text = document.createElement('span');
    text.className = 'first-vote-hint-text';
    text.textContent = (isTouchOnly() ? 'Tap' : 'Click') + ' a choice to vote';
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'first-vote-hint-close';
    close.setAttribute('aria-label', 'Close hint');
    close.appendChild(strokeIcon(CLOSE_X_PATH, 2));
    close.addEventListener('click', (event) => {
      event.stopPropagation();
      setHint(false);
      if (opts.onHintClosed) opts.onHintClosed(opts.pid);
    });
    voteHint.append(text, close);
    resultsWrap.before(voteHint);
  }

  function openInstructionFloat(){
    const unpublished = unpublishedOwnPoll();
    if (!unpublished){
      if (openFloatClose && openFloatClose !== closeInstructionFloat) openFloatClose();
      openFloatClose = closeInstructionFloat;
    }
    if (!floatPanel) buildInstructionFloat();
    floatPanel.hidden = false;
    viewport.classList.add('has-instruction-float');
    fillInstructionFloat();
    if (!unpublished){
      alignInstructionFloat();
      return;
    }
    unpublishedFloatClosed = false;
    placeAtHeader();
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(placeAtHeader);
  }

  function closeInstructionFloat(){
    if (openFloatClose === closeInstructionFloat) openFloatClose = null;
    if (!floatPanel || floatPanel.hidden) return;
    floatPanel.hidden = true;
    viewport.classList.remove('has-instruction-float');
  }

  window.addEventListener('resize', () => {
    if (addOwnFloatOpen()) placeAddOwnFloat(addOwnPanel.top);
    if (!floatPanel || floatPanel.hidden) return;
    // TWEAK115: the panel stays open across the phone boundary; it is placed again for the layout it is now in.
    placeInstructionFloat(floatTop);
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
    poll = pendingVotes > 0 && poll && !next.notPublished ? Object.assign({}, next, { myChoiceIds: recordedChoiceIds() }) : next;
    viewport.classList.toggle('is-placeholder', Boolean(next.notPublished));
    if (next.notPublished){
      const line = next.createdByName ? 'Shared by ' + next.createdByName : 'Shared with you';
      viewport.querySelectorAll('.poll-title').forEach((el) => { el.textContent = line; });
      viewport.querySelectorAll('.poll-subtitle').forEach((el) => { el.textContent = ''; });
      setNotes('');
      closeNotesFloat(); // TWEAK22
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

  // TWEAK22: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The Voting Notes open in a floating panel over the card, as the
  // Voting Instructions do, on the grid and maximized, on every device; Poll Details has no notes section of its own.
  let notesFloat = null;
  let notesFloatText = null;
  let notesFloatTop = 0;
  let notesAskedFor = 0;
  function buildNotesFloat(){
    notesFloat = document.createElement('div');
    notesFloat.className = 'voting-instruction-float poll-notes-float';
    notesFloat.setAttribute('role', 'dialog');
    notesFloat.setAttribute('aria-label', 'Voting Notes');
    notesFloat.hidden = true;
    notesFloatText = document.createElement('div');
    notesFloatText.className = 'voting-instruction-float-text poll-notes-float-text';
    const close = instructionCloseButton('voting-instruction-float-close');
    close.setAttribute('aria-label', 'Close Voting Notes');
    close.addEventListener('click', (event) => {
      event.stopPropagation();
      closeNotesFloat();
    });
    notesFloat.append(notesFloatText, close);
    notesFloat.addEventListener('pointerdown', (event) => event.stopPropagation());
    notesFloat.addEventListener('click', (event) => event.stopPropagation());
    wireFloatDrag(notesFloat, '.voting-instruction-float-close', () => notesFloatTop, (top) => placeNotesFloat(top));
    viewport.appendChild(notesFloat);
  }
  function placeNotesFloat(top){
    if (!notesFloat || notesFloat.hidden) return;
    notesFloatTop = placeFloatPanel(notesFloat, top);
  }
  // The notes' HTML (notesPreviewHtml, then notesHtml) is the server's sanitized rendering (src/polls/notes.ts).
  function fillNotesFloat(html){
    // TWEAK33: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The prefix is "(?) Read Me:", drawn as the instructions'
    // "(?) Voting Instructions:": the same (?) icon, then the bold label.
    const prefix = [];
    const icon = instructionFront && instructionFront.querySelector('.voting-instruction-icon');
    if (icon) prefix.push(icon.cloneNode(true));
    const label = document.createElement('strong');
    label.className = 'poll-notes-float-label';
    label.textContent = 'Read Me:';
    prefix.push(label, document.createTextNode(' ')); // TWEAK36: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The notes run on after it.
    const body = document.createElement('div');
    body.className = 'poll-notes-float-body';
    body.innerHTML = html;
    notesFloatText.replaceChildren(...prefix, body);
    placeNotesFloat(notesFloatTop);
  }
  function openNotesFloat(){
    if (!poll || !poll.notesPreviewHtml) return;
    if (openFloatClose && openFloatClose !== closeNotesFloat) openFloatClose();
    openFloatClose = closeNotesFloat;
    if (!notesFloat) buildNotesFloat();
    notesFloat.hidden = false;
    viewport.classList.add('has-notes-float');
    fillNotesFloat(poll.notesPreviewHtml);
    // It opens with its top at the notes' top, so the notes read on in place.
    const top = notesBox ? notesBox.getBoundingClientRect().top - viewport.getBoundingClientRect().top : headerBottom();
    placeNotesFloat(top);
    // Notes longer than the preview are asked of the card's owner, which reads the poll's whole notes.
    if (!poll.hasMoreNotes || typeof opts.loadNotesHtml !== 'function') return;
    const asked = ++notesAskedFor;
    Promise.resolve(opts.loadNotesHtml(opts.pid)).then((html) => {
      if (asked !== notesAskedFor || !notesFloat || notesFloat.hidden || !html) return;
      fillNotesFloat(html);
    }).catch(() => {});
  }
  function closeNotesFloat(){
    if (openFloatClose === closeNotesFloat) openFloatClose = null;
    notesAskedFor++;
    if (!notesFloat || notesFloat.hidden) return;
    notesFloat.hidden = true;
    viewport.classList.remove('has-notes-float');
  }
  window.addEventListener('resize', () => placeNotesFloat(notesFloatTop));

  if (maximizeHintDismissed) viewport.querySelector('.maximize-hint')?.remove();

  viewport.querySelectorAll('.poll-title, .poll-subtitle').forEach((el) => {
    el.addEventListener('click', () => requestMaximize());
  });
  notesMore?.addEventListener('click', (event) => {
    event.stopPropagation();
    openNotesFloat(); // TWEAK22
  });
  notesBox?.addEventListener('click', (event) => {
    event.stopPropagation();
    openNotesFloat(); // TWEAK22
  });

  function scrollToCardTop(){
    const chrome = window.FixedChrome ? window.FixedChrome.height() : 0;
    const top = viewport.getBoundingClientRect().top - chrome - CARD_TOP_GAP;
    if (top < 0) window.scrollTo(0, window.scrollY + top);
  }

  resultsList?.addEventListener('click', (event) => {
    if (event.target.closest('.add-own-btn')) return;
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
    // Where a vote can be cast, a bar opens the ballot on its choice (a guest is sent to log in). Elsewhere
    // (closed, the Search tab), a bar in the phone layout still opens the maximized view.
    const row = event.target.closest('.result-row');
    if (!row) return;
    if (mayOpenBallot()) voteOnBar(row.dataset.choiceId);
    else if (isPhoneLayout() && !opts.deck) requestMaximize();
  });

  // https://www.w3.org/WAI/ARIA/apg/patterns/button/#keyboardinteraction
  resultsList?.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'Spacebar') return;
    const row = event.target.closest('.result-row.is-votable');
    if (!row || event.target !== row) return;
    event.preventDefault();
    voteOnBar(row.dataset.choiceId);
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
    if (on) closeInstructionFloat();
    closeNotesFloat(); // TWEAK22
    clearAddOwnRows();
    if (!on) castReturnsToGrid = false;
    isMaximized = on;
    choiceView = !on ? 'essential' : MAXIMIZED_OPENS_ALL_CHOICES ? 'all' : how && how.choices === 'voted' ? 'voted' : 'essential';
    layoutFor = on ? (count) => maximizedBarLayout(count, opts.choiceBounds) : measuredBarLayout;
    viewport.classList.toggle('maximized-card-viewport', on);
    cardFlip.classList.toggle('maximized-card-flip', on);
    // TWEAK230: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The words only; the code keeps maximize.
    const name = on ? 'Back to Polls' : 'Show Poll Details';
    viewport.querySelectorAll('.maximize-btn').forEach((maximizeBtn) => {
      maximizeBtn.setAttribute('aria-label', name);
      maximizeBtn.title = on ? 'Back to Polls' : 'Show Poll Details';
      // TWEAK231: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Show Poll Details is query_stats; Back to Polls is grid_view.
      // TWEAK232: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Back to Polls: a left arrow beside a smaller grid.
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
  // Resolves false, having sent the guest to log in or shown why, when the viewer may not vote now.
  function mayVoteNow(){
    if (!requireSignIn()) return false;
    if (isEditing()){
      updateEditingState();
      return false;
    }
    if (viewerBlockedReason()){
      updateBlockedState();
      return false;
    }
    return true;
  }

  function voteOnBar(choiceId){
    if (voteGesture(poll) === 'tap') castTap(choiceId);
    else openBallot(choiceId);
  }

  function showOwnChoices(ids){
    poll = Object.assign({}, poll, { myChoiceIds: ids });
    rebuildData(ids);
    render();
  }

  // Before a vote changes what the card shows: the choices to go back to are those shown while none is unanswered.
  function noteSettledChoices(){
    if (pendingVotes === 0) settledChoiceIds = recordedChoiceIds();
  }

  // Sends this card's vote through the page's queue; the page asks before it is left while one is unanswered.
  async function sendVote(ids){
    pendingVotes += 1;
    syncLeavePrompt();
    const result = await window.VoteClient.enqueue(opts.pid, ids);
    pendingVotes -= 1;
    if (result.ok) settledChoiceIds = result.outcome.myChoiceIds || ids;
    syncLeavePrompt();
    return result;
  }

  function applyOutcome(outcome){
    if (opts.onVoted) opts.onVoted(opts.pid, outcome);
  }

  // The bar is marked at once; the counts are the server's and move when its answer arrives. A refusal puts the
  // choices back as the server last had them and says why on the card.
  async function castTap(choiceId){
    if (!mayVoteNow() || !window.VoteClient) return;
    const recorded = recordedChoiceIds();
    const ids = recorded.length === 1 && recorded[0] === choiceId ? [] : [choiceId];
    noteSettledChoices();
    const before = settledChoiceIds;
    showVoteNotice('');
    showOwnChoices(ids);
    const result = await sendVote(ids);
    if (result.replaced) return;
    if (result.ok){
      applyOutcome(result.outcome);
      if (result.outcome.status === 'queued') showVoteNotice(window.VoteClient.QUEUED_NOTICE);
      announceVote(before, ids);
      return;
    }
    if (pendingVotes === 0) showOwnChoices(settledChoiceIds);
    showVoteNotice(result.error || 'Your vote could not be recorded. Please try again.');
  }

  function voteMessage(ids){
    if (ids.length === 0) return 'Your vote was removed.';
    return sentenceText(['You voted'].concat(votedForParts(Object.assign({}, poll, { myChoiceIds: ids }))));
  }

  // The message a recorded vote shows. Where the vote may be changed it offers Undo, which sends the earlier choices.
  function announceVote(before, after){
    if (!window.SharePoll || !poll) return;
    const actions = [];
    if (poll.voteMutability === 'Dynamic-Vote Poll') actions.push({ label: 'Undo', onPress: () => undoVote(before, after) });
    if (opts.voteMessageActions) actions.push(...(opts.voteMessageActions(opts.pid) || []));
    window.SharePoll.snackbar(voteMessage(after), { actions: actions, duration: VOTE_MESSAGE_MS, anchor: () => voteAnchor(after, before) });
  }

  // TWEAK06: See specs/20261209-121846-STREAMLINE-VOTING for details. The bar a vote's message sits under: the lowest
  // bar shown of the choices named (of the others when none is named), else the last bar shown.
  function voteAnchor(ids, otherIds){
    if (!resultsList) return null;
    const rows = Array.from(resultsList.querySelectorAll(':scope > .result-row')).filter((row) => row.dataset.choiceId);
    const wanted = ids.length > 0 ? ids : otherIds;
    const own = rows.filter((row) => wanted.indexOf(row.dataset.choiceId) !== -1);
    return own[own.length - 1] || rows[rows.length - 1] || null;
  }

  async function undoVote(before, undone){
    if (!poll || !window.VoteClient) return;
    if (opts.onVoteUndone) opts.onVoteUndone(opts.pid);
    noteSettledChoices();
    showOwnChoices(before);
    const result = await sendVote(before);
    if (result.replaced) return;
    if (result.ok){
      applyOutcome(result.outcome);
      window.SharePoll.snackbar(before.length === 0 ? 'Your vote was removed.' : 'Your vote was restored.', { duration: VOTE_MESSAGE_MS, anchor: () => voteAnchor(before, undone) });
      return;
    }
    if (pendingVotes === 0) showOwnChoices(settledChoiceIds);
    showVoteNotice(result.error || 'Your vote could not be recorded. Please try again.');
  }

  // A bar click opens the ballot with its choice selected.
  function openBallot(choiceId){
    if (!mayVoteNow()) return;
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

  function hasPendingVote(){
    return pendingVotes > 0;
  }

  // TWEAK166: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details
  const DISCARD_DIALOG_ICON = '<svg viewBox="0 0 24 24" focusable="false"><circle cx="12" cy="12" r="12" fill="#8093a7"/><g fill="none" stroke="#e8edf2" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(12 12) scale(0.6) translate(-12 -12)"><path d="M3 13h18v8H3z"/><path d="M7 13V3h10v10"/><path d="m9.5 8 2 2 3.5-3.5"/></g></svg>';

  function leaveDialogWording(){
    const count = selectedIds().length;
    const castLabel = submitBtn ? submitBtn.querySelector('.btn-vote-label').textContent : 'Cast this vote';
    const shared = { icon: DISCARD_DIALOG_ICON, subtitle: (poll && poll.title) || '' };
    if (count === 0){
      const changes = recordedChoiceIds().length > 1;
      return Object.assign(shared, {
        headline: changes ? 'Discard your changed votes?' : 'Discard your changed vote?',
        text: 'Your vote has not been removed yet. Do you want to remove it?',
        actions: [{ label: changes ? 'Discard changes' : 'Discard change', value: 'discard' }, { label: castLabel, value: 'cast', primary: true }]
      });
    }
    const many = count > 1;
    return Object.assign(shared, {
      headline: many ? 'Discard your votes?' : 'Discard your vote?',
      text: many ? 'Your new votes have not been cast yet. Do you want to cast these votes?' : 'Your new vote has not been cast yet. Do you want to cast this vote?',
      actions: [{ label: many ? 'Discard votes' : 'Discard vote', value: 'discard' }, { label: castLabel, value: 'cast', primary: true }]
    });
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

  // TWEAK131: the Poll Tab Menu's Poll Results tab turns the ballot back to the results, staying maximized, once any
  // unsaved choice is settled; resolves false when the viewer keeps the ballot.
  async function showResultsFace(){
    if (!cardFlip.classList.contains('is-flipped')) return true;
    if (!(await confirmLeave())) return false;
    castReturnsToGrid = false;
    clearAddOwnRows();
    cardFlip.classList.remove('is-flipped');
    renderBallot();
    if (isMaximized) scrollToCardTop();
    return true;
  }

  // TWEAK131: the Vote tab can be used while a logged-in viewer may open the ballot.
  function mayVote(){
    return Boolean(poll) && mayOpenBallot() && !(opts.isSignedIn && !opts.isSignedIn());
  }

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
    if (!window.VoteClient) return false;
    submitBtn.disabled = true;
    noteSettledChoices();
    const before = settledChoiceIds;
    const result = await sendVote(ids);
    if (result.replaced){
      submitBtn.disabled = false;
      return false;
    }
    if (result.ok){
      pendingSelection = null;
      clearAddOwnRows();
      cardFlip.classList.remove('is-flipped');
      applyOutcome(result.outcome);
      showVoteNotice(result.outcome.status === 'queued' ? window.VoteClient.QUEUED_NOTICE : '');
      announceVote(before, ids);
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
    revealVoteError();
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
  // TWEAK179: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. The edit links leave the page: a changed
  // ballot is settled first (the leave dialog), as the card's other ways of leaving do; and they act on no card.
  viewport.addEventListener('click', (event) => {
    // TWEAK188: You were sent the link opens Share, as the header's Share button does, and leaves nothing.
    const footShare = event.target.closest && event.target.closest('.card-foot-share');
    if (footShare){
      event.stopPropagation();
      if (poll) window.SharePoll.share(opts.pid, poll.title);
      return;
    }
    const link = event.target.closest && event.target.closest('.edit-poll-link, a.card-foot-link');
    if (!link) return;
    event.stopPropagation();
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const unsaved = pollCardInstances.find((one) => one.hasUnsavedChoices());
    if (!unsaved) return;
    event.preventDefault();
    void Promise.resolve(unsaved.confirmLeave()).then((leave) => {
      if (!leave) return;
      syncLeavePrompt();
      window.location.assign(link.href);
    });
  });

  // TWEAK179: the session can arrive after the card: the edit links follow it.
  const stopSessionWatch = window.Session && typeof window.Session.subscribe === 'function'
    ? window.Session.subscribe(() => { if (poll && !poll.notPublished){ syncEditLinks(); setText(); } })
    : null;

  function unmount(){
    if (stopSessionWatch) stopSessionWatch();
    closeInstructionFloat();
    closeNotesFloat(); // TWEAK22
    closeAddOwnFloat();
    if (window.SharePoll && window.SharePoll.dismiss) window.SharePoll.dismiss(viewport);
    viewport.remove();
    const at = pollCardInstances.indexOf(instance);
    if (at >= 0) pollCardInstances.splice(at, 1);
  }

  // The voting deck's card lists every choice at its own height, as the maximized view does.
  if (opts.deck){
    viewport.classList.add('is-deck');
    setMaximized(true);
  }

  const instance = {
    render,
    applyPoll,
    unmount,
    setMaximized,
    replayLift,
    showVoteFace,
    showResultsFace,
    openBallot,
    mayVote,
    get isFlipped(){ return cardFlip.classList.contains('is-flipped'); },
    hasUnsavedChoices,
    hasPendingVote,
    setHint,
    get gesture(){ return voteGesture(poll); },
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
  const unsaved = pollCardInstances.some((instance) => instance.hasUnsavedChoices() || instance.hasPendingVote());
  if (unsaved === leavePromptOn) return;
  leavePromptOn = unsaved;
  if (unsaved) window.addEventListener('beforeunload', preventUnload);
  else window.removeEventListener('beforeunload', preventUnload);
}

// TWEAK201: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Leaving the page with a changed ballot asks
// with the card's discard dialog (every wording of it), not the browser's "Leave site?": resolves true when the page may
// be left. The browser's prompt stays only for what no click reaches (closing the tab, typing an address, a reload).
function confirmPageLeave(){
  const unsaved = pollCardInstances.find((one) => one.hasUnsavedChoices());
  if (!unsaved) return Promise.resolve(true);
  return Promise.resolve(unsaved.confirmLeave()).then((leave) => {
    if (leave) syncLeavePrompt();
    return leave;
  });
}
window.PollCardLeave = { confirm: confirmPageLeave };

// A link that leaves the page (the header's and the menus' Manage Your Polls, Create Poll, FAQ and the like): in the
// bubble phase, so a link its own handler keeps in the page (a tab, Home on the home page) has prevented its default
// and is let be; the card's own links settle the ballot themselves (TWEAK179) and stop their click.
document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const link = event.target && event.target.closest && event.target.closest('a[href]');
  if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
  const to = new URL(link.href, window.location.href);
  if (to.origin === window.location.origin && to.pathname === window.location.pathname && to.search === window.location.search) return;
  if (!pollCardInstances.some((one) => one.hasUnsavedChoices())) return;
  event.preventDefault();
  void confirmPageLeave().then((leave) => { if (leave) window.location.assign(link.href); });
});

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
// TWEAK34: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. The card's notes open with the same icon and "Read Me:" (as the Voting Notes panel, TWEAK33).
const VOTING_INSTRUCTION_ICON = '<svg class="voting-instruction-icon" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="32" fill="currentColor"/><path d="M24.5 25.5a7.5 7.5 0 1 1 11 6.6c-2.2 1.2-3.5 2.9-3.5 5.4v1.5" fill="none" stroke="var(--paper)" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="46.5" r="3.2" fill="var(--paper)"/></svg>';
// TWEAK15, TWEAK16: See specs/20261209-121846-STREAMLINE-VOTING for details. The Voting Instructions button's face: a
// ballot box (the lower 28.4 of the 43 units) with a question in a speech bubble above its right, tilted up to the
// right, its tail at its lower left corner, towards the box.
const VOTING_HELP_ICON = '<svg class="voting-help-icon" viewBox="0 0 64 43" aria-hidden="true" focusable="false">' +
  '<path d="M2 33.5h26V39a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z" fill="currentColor"/>' +
  '<path d="M2.6 33 6.6 28.2H9M27.4 33l-4-4.8H21" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<path d="M15.8 13.8 24 22l-8.2 8.2L7.6 22z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>' +
  '<g transform="rotate(-14 46 17)"><path d="M36.5 5h19A2.5 2.5 0 0 1 58 7.5v19a2.5 2.5 0 0 1-2.5 2.5H40L31.5 33l2.5-6.5v-19A2.5 2.5 0 0 1 36.5 5z" fill="currentColor"/>' +
  '<g transform="translate(46 17) scale(.5) translate(-32 -34)"><path d="M24.5 25.5a7.5 7.5 0 1 1 11 6.6c-2.2 1.2-3.5 2.9-3.5 5.4v1.5" fill="none" stroke="var(--card-head-background)" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="46.5" r="3.2" fill="var(--card-head-background)"/></g></g></svg>';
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
              <a class="edit-poll-link" href="/admin" title="Edit poll" aria-label="Edit poll" hidden><svg class="edit-poll-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle class="edit-poll-ring" cx="12" cy="12" r="10.25" stroke-width="1.5"/><path d="M7.39 16.61l.69-2.65L14.07 7.97a1.15 1.15 0 0 1 1.61 0l.35.35a1.15 1.15 0 0 1 0 1.61L10.04 15.92z" stroke-width="1.5"/><path d="M13.15 8.89l1.96 1.96" stroke-width="1.5"/></svg></a>
              <button class="instruction-help-btn" type="button" title="Voting Instructions" aria-label="Voting Instructions">${VOTING_HELP_ICON}</button>
              <button class="share-btn" type="button" title="Share poll" aria-label="Share poll" hidden>
                <svg class="share-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>
              </button>
              <!-- The Follow control: aria-pressed chooses between the outline eye and the
                   filled one (the symbols live once in index.html). -->
              <button class="bookmark-btn" type="button" aria-pressed="false" aria-label="Follow" title="Follow this Poll">
                <svg class="watch-icon watch-icon--off" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#watching-eye"/></svg>
                <svg class="watch-icon watch-icon--on" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#watching-eye-on"/></svg>
              </button>
              <button class="maximize-btn" type="button" aria-label="Show Poll Details" title="Show Poll Details">
                <svg class="maximize-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="currentColor" aria-hidden="true" focusable="false"><path d="M19.88 18.47c.44-.7.7-1.51.7-2.39 0-2.49-2.01-4.5-4.5-4.5s-4.5 2.01-4.5 4.5 2.01 4.5 4.49 4.5c.88 0 1.7-.26 2.39-.7L21.58 23 23 21.58l-3.12-3.11zm-3.8.11c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5zm-.36-8.5c-.74.02-1.45.18-2.1.45l-.55-.83-3.8 6.18-3.01-3.52-3.63 5.81L1 17l5-8 3 3.5L13 6l2.72 4.08zm2.59.5c-.64-.28-1.33-.45-2.05-.49L21.38 2 23 3.18l-4.69 7.4z"/></svg>
                <svg class="minimize-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" hidden><path d="M9.5 12H2.5M6 8.5L2.5 12L6 15.5"/><rect x="12" y="6.5" width="4.5" height="4.5" rx="0.75"/><rect x="18.5" y="6.5" width="4.5" height="4.5" rx="0.75"/><rect x="12" y="13" width="4.5" height="4.5" rx="0.75"/><rect x="18.5" y="13" width="4.5" height="4.5" rx="0.75"/></svg>
              </button>
              <span class="maximize-hint" aria-hidden="true">Show Poll Details</span>
            </div>
            <p class="poll-subtitle"></p>
          </div>

          <div class="poll-notes" hidden>
            <div class="poll-notes-frame"><div class="poll-notes-text"><span class="poll-notes-cut" aria-hidden="true"></span><span class="poll-notes-prefix">${VOTING_INSTRUCTION_ICON}<strong class="poll-notes-label">Read Me:</strong> </span><div class="poll-notes-body"></div></div></div>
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
          </div>
          <!-- FIX022: the vote count and, on the personal tabs, why the poll is
               listed (FIX020) sit under the action row. -->
          <!-- TWEAK168: See specs/20261129-003702-VOTING-FACE-INSTRUCTIONS for details. Two columns on the grid:
               Add your own choice, then the count, Your poll and not yet voted; Show all, then the descriptors.
               The vote notice (queued, or removed) takes the place of "You voted". -->
          <div class="card-foot">
            <div class="card-foot-start">
              <p class="poll-initialized-message" hidden></p>
              <p class="poll-totals"></p>
              <p class="poll-not-yet-voted" hidden></p>
            </div>
            <div class="card-foot-end">
              <p class="poll-voted" hidden></p>
              <p class="poll-vote-notice" hidden></p>
              <p class="poll-listed-because" hidden></p>
            </div>
          </div>
        </div>

        <!-- BACK — Vote-mode -->
        <div class="card-face card-back">
          <div class="poll-title-wrap">
            <div class="poll-title-row">
              <p class="poll-title"></p>
              <a class="edit-poll-link" href="/admin" title="Edit poll" aria-label="Edit poll" hidden><svg class="edit-poll-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle class="edit-poll-ring" cx="12" cy="12" r="10.25" stroke-width="1.5"/><path d="M7.39 16.61l.69-2.65L14.07 7.97a1.15 1.15 0 0 1 1.61 0l.35.35a1.15 1.15 0 0 1 0 1.61L10.04 15.92z" stroke-width="1.5"/><path d="M13.15 8.89l1.96 1.96" stroke-width="1.5"/></svg></a>
              <button class="instruction-help-btn" type="button" title="Voting Instructions" aria-label="Voting Instructions">${VOTING_HELP_ICON}</button>
              <button class="share-btn" type="button" title="Share poll" aria-label="Share poll" hidden>
                <svg class="share-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>
              </button>
              <button class="bookmark-btn" type="button" aria-pressed="false" aria-label="Follow" title="Follow this Poll">
                <svg class="watch-icon watch-icon--off" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#watching-eye"/></svg>
                <svg class="watch-icon watch-icon--on" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#watching-eye-on"/></svg>
              </button>
              <button class="maximize-btn" type="button" aria-label="Show Poll Details" title="Show Poll Details">
                <svg class="maximize-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="currentColor" aria-hidden="true" focusable="false"><path d="M19.88 18.47c.44-.7.7-1.51.7-2.39 0-2.49-2.01-4.5-4.5-4.5s-4.5 2.01-4.5 4.5 2.01 4.5 4.49 4.5c.88 0 1.7-.26 2.39-.7L21.58 23 23 21.58l-3.12-3.11zm-3.8.11c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5zm-.36-8.5c-.74.02-1.45.18-2.1.45l-.55-.83-3.8 6.18-3.01-3.52-3.63 5.81L1 17l5-8 3 3.5L13 6l2.72 4.08zm2.59.5c-.64-.28-1.33-.45-2.05-.49L21.38 2 23 3.18l-4.69 7.4z"/></svg>
                <svg class="minimize-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" hidden><path d="M9.5 12H2.5M6 8.5L2.5 12L6 15.5"/><rect x="12" y="6.5" width="4.5" height="4.5" rx="0.75"/><rect x="18.5" y="6.5" width="4.5" height="4.5" rx="0.75"/><rect x="12" y="13" width="4.5" height="4.5" rx="0.75"/><rect x="18.5" y="13" width="4.5" height="4.5" rx="0.75"/></svg>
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
          <p class="poll-vote-error" role="alert" hidden></p>

          <div class="actions">
            <button class="btn-primary btn-vote submit-vote-btn" type="button" disabled><span class="btn-vote-label">Cast this vote</span><span class="btn-vote-sizer" aria-hidden="true"></span><span class="btn-vote-sizer" aria-hidden="true"></span></button>
            <!-- The gaps where the arrow crosses the page are painted in the button's colour, not
                 masked, since a mask's id would repeat on every card. -->
            <button class="icon-btn back-btn" type="button" aria-label="Back to results without voting">
              <svg viewBox="-234.5 -218 1193 1193" fill="currentColor" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="M12 11H712V528H12Z M73 70V466H648V70Z"/><path d="M125 130h470v65H125zM125 243h385v65H125zM124 351h332v65H124z"/><g transform="matrix(-1 0 0 1 900 0)" style="fill:var(--crowdpoll-color-control);stroke:var(--crowdpoll-color-control)" stroke-linejoin="round"><path d="M163 169C81 187 6 245 6 335C7 553 293 623 468 628V531C339 526 118 484 77 331C76 283 123 252 163 236Z" stroke-width="80"/><path d="M468 431L695 579L468 746Z" stroke-width="56"/><path d="M468 431L695 579L720 541L493 393Z" stroke="none"/><circle cx="468" cy="431" r="42" stroke="none"/></g><path d="M648 11h64v289h-64z"/><g transform="matrix(-1 0 0 1 900 0)"><path d="M163 169C81 187 6 245 6 335C7 553 293 623 468 628V531C339 526 118 484 77 331C76 283 123 252 163 236Z"/><path d="M468 431L695 579L468 746Z"/></g></svg>
            </button>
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
  standingInstructionLines: standingInstructionLines,
  voteGesture: voteGesture,
  votingInstructionRuns: votingInstructionRuns,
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
