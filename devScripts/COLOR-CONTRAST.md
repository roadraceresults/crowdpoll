# Colour contrast

Use online:  
https://webaim.org/resources/contrastchecker/

## Purpose and standard

How far every colour on the site stands from what it is drawn on, in the Light and the Dark scheme, and the
colours that never change. `tests/color-contrast.test.ts` reads the tables below and checks each row against the
colours `src/public/m3-tokens.css` sets, so a colour change that loses contrast fails a test named after the pair.

The standard is [WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA, measured with its
[contrast ratio](https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio):

- text at least 4.5:1 against what it sits on; a control's boundary, a selected state or a chart mark at least 3:1;
- house rules above that: 7:1 for text on a Light card and on a vote row, an amber selected row and a result bar's track; 4.5:1 for text
  over a bar's fill (black or white), and white text at 4.5:1 on a selected vote row, drawn in its bar's fill
  darkened until white reaches it; 1.5:1 for a bar's track against the card unless `--bar-track-contrast` (or its `-dark`
  twin) in `m3-tokens.css` sets another ratio; a card's border at least 1.5:1 and below
  3:1 against the card and the page, so it frames the card without outshouting its content.

Each scheme's colours are set in one place: the two alias blocks of `m3-tokens.css`,
`:root:not([data-theme="dark"])` (Light) and `:root[data-theme="dark"]` (Dark). The legacy `:root` palettes in
`tabs.css`, `pollCard.css` and `site.css` are shadowed by them. To add a pair, add a row to **Required pairs**; to
change a colour, change it in `m3-tokens.css` and run `npx vitest run tests/color-contrast.test.ts`.

## Frozen colours

These colours are the brand: their values never change, in either scheme.

| Role | Light | Dark |
|---|---|---|
| `--crowdpoll-color-control` | `#2C6A46` | `#2C6A46` |
| `--crowdpoll-color-on-control` | `#FFFFFF` | `#FFFFFF` |
| `--crowdpoll-color-control-on-card` | `#2C6A46` | `#D5E1DA` |
| `--crowdpoll-color-on-control-on-card` | `#FFFFFF` | `#00391E` |
| `--crowdpoll-color-alternate-control` | `#FFCD50` | `#FFCD50` |
| `--crowdpoll-color-on-alternate-control` | `#000000` | `#000000` |
| `--crowdpoll-color-alternate-control-medium` | `#DEB345` | `#DEB345` |
| `--crowdpoll-color-on-alternate-control-medium` | `#000000` | `#000000` |
| `--crowdpoll-color-alternate-control-dark` | `#7A6226` | `#7A6226` |
| `--crowdpoll-color-on-alternate-control-dark` | `#FFFFFF` | `#FFFFFF` |
| `SEMANTIC_AFFIRMATIVE_COLOR` | `#006120` | `#006120` |

## Required pairs

| Foreground | Background | Minimum | Schemes | Why |
|---|---|---|---|---|
| `--choice-edge` | `--paper-raised` | 3 | both | a vote row's edge marks the row on the card |
| `--md-sys-color-on-surface` | `--choice-unselected` | 7 | both | a vote row's label |
| `--md-sys-color-on-surface-variant` | `--choice-unselected` | 3 | both | an unselected row's radio ring |
| `--paper-raised` | `--paper` | 1.1 | dark | a card is a different tone from the page (in Light both are white: the page's glows set the card apart, Techniques 2 and 7) |
| `--line` | `--paper-raised` | 1.5–<3 | both | a card's border is seen on the card, without outshouting its content |
| `--line` | `--paper` | 1.5–<3 | both | a card's border is seen on the page |
| `--md-sys-color-on-surface` | `--paper` | 4.5 | both | text on the page |
| `--md-sys-color-on-surface` | `--paper-raised` | 7 | light | text on a card |
| `--md-sys-color-on-surface` | `--paper-raised` | 4.5 | dark | text on a card: on the `#707070` Dark card no colour reaches 7:1 (white is 4.95:1) |
| `--card-head-text` | `--card-head-background` | 7 | both | a poll card's title and subtitle |
| `--card-head-icon` | `--card-head-background` | 3 | both | the icons in a poll card's title section |
| `--crowdpoll-color-control` | `--card-head-background` | 3 | both | a Follow that is on, in a poll card's title section |
| `--muted` | `--paper` | 4.5 | both | secondary text on the page |
| `--muted` | `--paper-raised` | 4.5 | both | secondary text on a card |
| `--tab-text` | `--tab-bar-background` | 4.5 | both | an inactive tab's text |
| `--tab-active-text` | `--tab-bar-background` | 3 | both | the active tab's text |
| `--tab-indicator` | `--tab-bar-background` | 3 | both | the active tab's underline |
| `--header-text` | `--header-paper` | 4.5 | both | the header's search text and the user's name |
| `--header-link` | `--header-paper` | 3 | both | the header's nav link and outlined button |
| `--on-header-button` | `--header-button` | 4.5 | both | the header's filled button's text |
| `--md-sys-color-on-surface-variant` | `--paper-raised` | 4.5 | both | radio and checkbox rings |
| `--md-sys-color-outline` | `--paper-raised` | 3 | both | the admin search field's border; the verification code boxes |
| `--md-sys-color-on-surface` | `--crowdpoll-color-light-control` | 4.5 | both | the admin and manage cards' status line (`.card-status-line`) |
| `--crowdpoll-color-on-light-control` | `--crowdpoll-color-light-control` | 4.5 | both | text on a tinted area: panels, dialogs, tables; the glyph on a filled icon button (Refresh, back arrow, phone vote bar) |
| `--on-admin-row-alternate` | `--admin-row-alternate` | 4.5 | both | the text of every other admin result, and of an open one |
| `--crowdpoll-color-on-alternate-control` | `--crowdpoll-color-alternate-control` | 4.5 | both | an open admin list row's text; an editing footer's Save, Cancel and Finish later |
| `--crowdpoll-color-on-control` | `--crowdpoll-color-control` | 4.5 | both | a card's More choices, Show all and Show fewer button |
| `--crowdpoll-color-on-alternate-control-medium` | `--crowdpoll-color-alternate-control-medium` | 4.5 | both | text on the medium tan (10.64:1), not used since an editing footer's Cancel took the light tan |
| `--crowdpoll-color-on-alternate-control-dark` | `--crowdpoll-color-alternate-control-dark` | 4.5 | both | text on the dark tan (5.83:1), not yet used |
| `--crowdpoll-color-control-on-card` | `--paper-raised` | 3 | both | the focus outline and green icons on a poll card; the current verification code box |
| `--crowdpoll-on-filled-button` | `--crowdpoll-filled-button` | 4.5 | both | every filled button's label (Cast, Save, Send, a card-shell action) |
| `--on-first-vote-hint` | `--first-vote-hint-background` | 4.5 | both | the first-vote hint's text and X on a poll card (21:1) |
| `--header-search-icon-color` | `--header-search-icon-background` | 3 | both | the header's folded search magnifier |
| `--crowdpoll-color-control` | `--admin-row-alternate` | 3 | both | the focus outline on an even or open admin row |
| `--crowdpoll-green-100-percent` | `--admin-row-alternate` | 3 | both | the chevron of an even or open row, and the state's mark (white letters on this green) of an even or open row of the poll list (4.08:1) |
| `--setup-tag-on-done` | `--setup-tag-done-background` | 4.5 | both | a set-up row's status tag |
| `--setup-tag-on-default` | `--setup-tag-default-background` | 4.5 | both | a set-up row's status tag |
| `--setup-tag-on-needs-input` | `--setup-tag-needs-input-background` | 4.5 | both | a set-up row's status tag |
| `--setup-tag-on-problem` | `--setup-tag-problem-background` | 4.5 | both | a set-up row's status tag |
| `--card-lift-edge` | `--paper-raised` | 3 | both | a lifted card's growing edge |
| `--md-sys-color-on-surface` | `--poll-notes-background` | 4.5 | both | a card's notes and Voting Instruction; in Dark, their read more (TWEAK114) |
| `--crowdpoll-color-control-on-card` | `--poll-notes-background` | 4.5 | both | the notes' Read more button |
| `--on-cookie-banner` | `--cookie-banner-background` | 4.5 | both | the cookie banner's text and Cookie Use link |
| `--crowdpoll-color-alternate-control` | `--cookie-banner-background` | 4.5 | light | the cookie banner's button text in Light (Dark names `--crowdpoll-color-control`) |
| `--crowdpoll-color-control` | `--cookie-banner-background` | 4.5 | dark | the cookie banner's button text in Dark |

## Result colours

**Dark draws the bars as Light does (TWEAK27, TWEAK28: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details.)**: `DARK_BARS_AS_LIGHT` in `pollCard.js` is
`true`, so a bar in Dark has exactly its Light colours: the Light palette entry, fill, pale track, text on each and the
selected row's fill, all derived against the Light card `#FFFFFF` by the rules below. On the `#707070` Dark card the text
in a bar keeps 7:1 on the track and 4.5:1 on the fill, and the pale track stands about 3:1 from the card; the fill is
held to 3:1 from the Light card only (most stand 1.0–2.1:1 from the Dark card, set apart by their track). The Dark rules
and Dark palette below now apply to the results graph's Dark lines only (and the creator's picker, which still shows
each colour's `darkHex`). TWEAK26's opposite switch, `LIGHT_BARS_AS_DARK`, stays `false`.

A result bar's colour is stored once (a creator's choice, Yes/No green and red, or the poll's palette entry) and is
never changed. `pollCard.js` derives what is drawn from it, once per colour and scheme, against the card colour
(`#FFFFFF` in Light, `#707070` in Dark):

- **Fill**: the stored colour if it already stands 3:1 from the card, else the nearest shade of its hue that does
  (darker on the light card, lighter on the dark one). The results graph draws its line for that choice in the same
  shade, so a bar and its line match; the graph is always drawn on the card colour.
- **Track**: the fill mixed into the card, as pale as it can be (at most `--bar-track-tint` card in Light, 90%, and
  `--bar-track-tint-dark` in Dark, 80%, both in `m3-tokens.css`; in 5% steps) while still standing `--bar-track-contrast` (Light) or `--bar-track-contrast-dark` (Dark) from the card,
  1.5:1 unless changed; a lower ratio gives a paler track, so the fill stands further from it.
- **Text on the track**: a deep (Light) or pale (Dark) shade of the track's own hue at 7:1. In Dark, where a bright
  fill leaves the track too light for even the palest shade to reach 7:1, the track is darkened (5% black per step)
  until it does.
- **Text on the fill**: black or white, whichever contrasts more with the fill (never below 4.58:1); a colour listed
  in `TEXT_ON_FILL_OVERRIDES` (Light) or `TEXT_ON_FILL_OVERRIDES_DARK` (Dark, keyed by the Dark twin) keeps its chosen
  text colour only while that reaches 4.5:1. The lists are separate because No `#EC0606` is the same hex in both
  schemes: in one shared list its Dark entry (black) replaced the Light one, so Light drew No in black (TWEAK135).

- **Selected vote row**: the fill, its HSL lightness lowered in 0.01 steps until white (`--crowdpoll-on-selected-choice`,
  `#FFFFFF` in both schemes) reaches 4.5:1 on it; a fill that already reaches it is used as it is. The row's label,
  radio ring, dot and check are white. `tests/color-contrast.test.ts` checks every colour, Light and Dark, here rather
  than in Required pairs, since the fill differs per colour.

Each row carries these as `--bar-fill`, `--bar-track`, `--bar-ink`, `--bar-ink-on-fill`, `--bar-fill-selected` and
their `-dark` twins; the stylesheet picks the scheme's set.

The base palette (`RESULTS_PALETTE_ENTRIES` in `pollCard.js`, `RESULTS_PALETTE` in `src/polls/barPalette.ts`) is the
reviewed original, in the order that keeps neighbouring bars from clashing. The creator's palette is the Yes and No
colours followed by that list. The aim is that, as drawn, no two of its colours are closer than ΔE 13
([CIE76](https://en.wikipedia.org/wiki/Color_difference#CIE76)) in either scheme; `tests/color-contrast.test.ts` checks it.
Each name is the nearest CSS named colour.

The Dark scheme has its own palette, `RESULTS_PALETTE_ENTRIES_DARK` in `pollCard.js`, one entry for each entry of the
Light list, in the same order: in Dark, a bar or graph line in Light entry *i* (automatic, or chosen by the creator) is
drawn from Dark entry *i*, then through the same fill, track and text rules. Yes and No have their own Dark colours
(`SEMANTIC_AFFIRMATIVE_COLOR_DARK` `#006120`, `SEMANTIC_NEGATIVE_COLOR_DARK` `#EC0606`, the Light colours since Dark is drawn as Light); any other colour (an older
creator's) is drawn from itself. The colour stored is always the Light hex. `src/polls/barPalette.ts` holds the same Dark
list and Dark Yes and No (`BAR_PALETTE_DARK`), sent to the creator's picker as each colour's `darkHex`, so in Dark the
picker shows what Dark voters see (TWEAK26, TWEAK28). On the lighter Dark card (`#344534`) every Dark fill is lightened
to 3:1 from the card, where white no longer reaches 4.5:1, so the Dark fills that `TEXT_ON_FILL_OVERRIDES` lists with
white (Yes, No, mediumvioletred, royalblue, mediumorchid, chocolate and olivedrab, TWEAK29) take black. White text stays on
No `#EC0606` (the same in both schemes) and olive `#7B7924` in Light,
darkened from `#F91010` and `#817F26` for white text (TWEAK31); polls that stored either old colour keep it, drawn from
itself with black text.

## Techniques

1. **An edge on every option**: a vote row has a 1 px `outline` border (3:1 on the card) and keeps a light fill.
2. **A wider tonal step**: in Dark the page is darker than the card (1.1:1 or more). In Light the page and the card
   are both white (`#FFFFFF`); the card stands apart by the page's glows (Technique 7), which tint the page green
   around and behind every card, by its shadow and by its border, which stays 1.5:1 or more on the white page.
3. **A saturated selected state from the amber (tertiary) family, never green**: a selected row is `#643F00` with
   white text in Light and `#FFB956` with `#462B00` text in Dark, 3:1 or more from an unselected row; its radio, dot
   and check take the row's text colour.
4. **Every bar fill at 3:1 on the Light card**, by the shade rule above; Dark draws the same bars (TWEAK28), and the
   Dark lines of the results graph are at 3:1 on the Dark card.
5. **Lower track tints**, so a bar's length shows and the card reads as colourful.
6. **A lifted card**: a grid card rises 4 px with M3 elevation 3 while a mouse is over it or a finger presses it; in
   Dark, where a shadow does not show, its border also takes `outline`. As it rises, a blue edge (`--card-lift-edge`
   `#2178F5`) grows from 1 px to 4 px with a glow (`--card-lift-glow` `#55A6FF`), holds, then steps down through 3, 2
   and 1 px and goes, within 1.5 s; under reduced motion it stays at 4 px while lifted. The maximized card never lifts.
   When it returns to its tab's grid (Minimize, the back arrow, Escape, Back, or its own tab chosen again) it is
   scrolled into view below the fixed header and lifts once, for those 1.5 s.
7. **The page background**: `--paper` with two faint glows fixed to the window (`.page-decor`), moss green at the top
   left and amber at the bottom right, each fading out at 60% of its radii. Each glow's colour and strength are set per
   scheme (`--page-glow-1-color`, `--page-glow-1-strength`, `--page-glow-2-color`, `--page-glow-2-strength`), its size
   and centre once (`--page-glow-N-size`, `--page-glow-N-at`), all in `m3-tokens.css`. They are not part of any
   Required pair: text never relies on them. In Light they are what sets a card apart from the white page, so a glow
   change there is checked by eye, on a monitor and a phone, that every card still stands clear of the page. They are
   drawn under the page's content and the footer, so the footer keeps its own colours.
8. **The header and the Tab Bar** take their colours from their own tokens, set per scheme in `m3-tokens.css`:
   `--header-paper`, `--header-divider`, `--header-text`, `--header-link`, `--header-button`,
   `--on-header-button`; `--tab-bar-background`, `--tab-bar-divider`, `--tab-text`,
   `--tab-active-text`, `--tab-indicator`. The filled icon buttons (Refresh, the back arrow, the phone vote bar's) are light controls
   (`--crowdpoll-color-light-control` with `--crowdpoll-color-on-light-control`). Each starts as the role it
   replaced (a `var()`), and must stay a `#RRGGBB` colour or a `var()` so the pairs above can be checked.
   Every Tab Bar icon is a circle in the tab's text colour with its glyph cut in `--tab-bar-background`, and the
   wordmark has no ground of its own in either scheme, so the header's background and glows show around its letters.
   The header's Search field and the Search tab's field are bordered as a card is (`1px solid var(--line)`) and
   filled from one token, `--search-field-background`, so both change together; both are fully rounded, with the
   header's magnifier (`.search-icon-btn`) at the left.
9. **The header's glows**: two horizontal gradients over the header and the Tab Bar (`--header-paper`,
   `--tab-bar-background`), the width of the window, moss from the left edge and amber from the right, one band from the
   top of the header to the foot of the Tab Bar (`--header-glows`). The header's layer is pinned to the window, not
   drawn wider than the header, so the header never measures as overflowing and keeps its Search field. Each is full strength from its edge to `--header-glow-<side>-at`, then
   fades out over `--header-glow-<side>-size` (both shared); its colour and strength
   (`--header-glow-<side>-color`, `--header-glow-<side>-strength`, `0%` turns it off) are set per scheme. Like the
   page glows they are decoration, not part of any Required pair. The header is two sections, each with its own
   background over its own colour: the first row's `--header-row-background` (its raised bevel over
   `--crowdpoll-green-40-percent`, no glows) and the Tab Bar's `--tab-bar-section-background` (the glows, also under
   the strip below it on narrow screens); setting either gives that section a background of its own.

Green (`primary`) stays the brand: icons, links, buttons and the logo; it is never a selected-row colour, and no vote
row takes its choice's result colour.

## CrowdPoll green shades

The brand green `#2C6A46` lightened toward white. Each shade is written once, as a custom property in the plain
`:root` block of `m3-tokens.css`; roles and rules name it with `var()`. The emails' copy is `src/brandColors.ts`, and
`tests/color-contrast.test.ts` keeps the two the same and finds no other place that spells a shade's hex.

| Shade | CSS custom property | Server constant |
|---|---|---|
| `#F4F8F6` | `--crowdpoll-green-5-percent` | `CROWDPOLL_GREEN_5_PERCENT` |
| `#EAF0ED` | `--crowdpoll-green-10-percent` | `CROWDPOLL_GREEN_10_PERCENT` |
| `#D5E1DA` | `--crowdpoll-green-20-percent` | `CROWDPOLL_GREEN_20_PERCENT` |
| `#C0D2C8` | `--crowdpoll-green-30-percent` | `CROWDPOLL_GREEN_30_PERCENT` |
| `#ABC3B5` | `--crowdpoll-green-40-percent` | `CROWDPOLL_GREEN_40_PERCENT` |
| `#96B5A3` | `--crowdpoll-green-50-percent` | `CROWDPOLL_GREEN_50_PERCENT` |
| `#80A690` | `--crowdpoll-green-60-percent` | `CROWDPOLL_GREEN_60_PERCENT` |
| `#6B977E` | `--crowdpoll-green-70-percent` | `CROWDPOLL_GREEN_70_PERCENT` |
| `#56886B` | `--crowdpoll-green-80-percent` | `CROWDPOLL_GREEN_80_PERCENT` |
| `#417959` | `--crowdpoll-green-90-percent` | `CROWDPOLL_GREEN_90_PERCENT` |
| `#2C6A46` | `--crowdpoll-green-100-percent` | `CROWDPOLL_GREEN_100_PERCENT` |

To work out a shade, paste this into the browser's console. `percent` is how much of the colour is kept, as in the
property names; for "N% lighter", pass `100 - N`. From `#2C6A46` it gives every shade in the table above.

```js
const lighter = (hex, percent) => '#' + hex.replace('#', '').match(/../g)
  .map((c) => Math.round(255 - (255 - parseInt(c, 16)) * percent / 100).toString(16).padStart(2, '0'))
  .join('').toUpperCase();
lighter('#2C6A46', 10);   // "#EAF0ED": 10% of the colour, 90% white
```

The brand's second colour, CrowdPoll tan, has three tones, kept the same way (written once in the same `:root` block,
copied in `src/brandColors.ts`, its hex spelled nowhere else). The result bars' palettes are not brand colours and do
not use them.

| Tan | CSS custom property | Server constant |
|---|---|---|
| `#7A6226` | `--crowdpoll-tan-dark` | `CROWDPOLL_TAN_DARK` |
| `#DEB345` | `--crowdpoll-tan-medium` | `CROWDPOLL_TAN_MEDIUM` |
| `#FFCD50` | `--crowdpoll-tan-light` | `CROWDPOLL_TAN_LIGHT` |

The logo's two figures, also the No and Yes bars, are CrowdPoll red and CrowdPoll green, kept the same way. The files
that cannot read a custom property spell the hex, and the test keeps them equal: `favicon.svg`, `og-logo.svg`, the
raster `og-image.png` and `email-logo.png`, `pollCard.js`'s `SEMANTIC_NEGATIVE_COLOR`, `SEMANTIC_NEGATIVE_COLOR_DARK`
and `SEMANTIC_AFFIRMATIVE_COLOR` (its bar arithmetic needs the hex), and the header logo's `fill` attributes, which
`header-tab-bar-m3.css` points at the tokens. `src/polls/barPalette.ts` imports them.

| Colour | CSS custom property | Server constant |
|---|---|---|
| `#EC0606` | `--crowdpoll-red` | `CROWDPOLL_RED` |
| `#006120` | `--crowdpoll-green` | `CROWDPOLL_GREEN` |

White is not one of them: it stays `#FFFFFF`. The Google sign-in button's borders and the email's small grey text
(`#5C6058`, 6.42:1 on white) keep their own colours. In the legacy `:root` palettes,
`--line` and `--track` are 20%; their other colours are their own.

## Change log

### 2026-12-17 — the 20% green behind tinted areas, in Light

CREATEPOLL-TWEAKS TWEAK13 records two changes STREAMLINE-POLL-CREATION made in the code. In Light,
`--crowdpoll-color-light-control` is the 20% green (`#D5E1DA`), not the 10% (`#EAF0ED`): text on it in
`--crowdpoll-color-on-light-control`, the 100% green, stands at 4.79:1 (it was 5.58:1); Dark is unchanged. The admin and
manage cards' status line (`.card-status-line`, STREAMLINE-POLL-CREATION TWEAK107) writes its text in
`--md-sys-color-on-surface` on that tint, a new Required pair: Light black on the 20% green, 15.61:1.

### 2026-12-10 — brushed metal behind the page, in Light

TWEAK98–100: in Light, `.page-decor` (the fixed layer behind every page's content, under the header and Tab Bar) is
brushed metal instead of the glows: fine 1px lines over a 110° gradient of the developer's stops, `--crowdpoll-metal-1`
(`#d6dce2`, new), `--paper` and the green 5, 10 and 20% shades. Cards, the header and the Tab Bar keep their own
backgrounds, so no Required pair changes; Dark is unchanged.

### 2026-12-07 — the Dark card at #707070

The developer set Dark `--paper-raised` (cards, menus, panels) to `#707070`, from `#344534` (3.92:1 from the page).
On a mid grey no colour reaches 7:1 (white 4.95:1, black 4.24:1), so the Required pair for text on a card is 7:1 in Light
and 4.5:1 in Dark. To keep every other pair, these Dark colours move:

| Role | Was | Now | On the card |
|---|---|---|---|
| `--md-sys-color-on-surface-variant` (and `--muted`, radio and checkbox rings) | green 30 % | green 5 % `#F4F8F6` | 4.62:1 |
| `--md-sys-color-outline` (and `--choice-edge`) | green 70 % | green 20 % `#D5E1DA` | 3.68:1 |
| `--line` | `#545F55` | `#454E46` | 1.74:1 (2.25:1 on the page) |
| `--crowdpoll-color-control-on-card` (Frozen) | green 50 % `#96B5A3` | green 20 % `#D5E1DA` | 3.68:1, 12.15:1 on the notes |
| `--crowdpoll-color-on-control-on-card` (Frozen) | `#00391E` | `#00391E` (unchanged) | 9.73:1 on the control |
| `--card-lift-edge` | `#4A90FF` | `#B5D3FF` | 3.24:1 |

Secondary text is now nearly as light as the main text, since 4.5:1 on the card leaves only the palest shades.
`pollCard.js`'s `RESULTS_DARK_SURFACE` follows the card, so the Dark bar fills, tracks and graph lines are derived
against `#707070`.

On a mid grey a fill stands 3:1 only when very light or very dark, and lightening every Dark twin left seven palette
pairs closer than ΔE 13. Five Dark twins change (`RESULTS_PALETTE_ENTRIES_DARK` in `pollCard.js` and
`RESULTS_PALETTE_DARK` in `src/polls/barPalette.ts`): four become deep shades that already stand 3:1 and are drawn as
they are, with white text: maroon `#500010` (was mediumvioletred `#D900B6`), midnightblue `#0A1E58` (was blueviolet
`#5353FE`), black `#000000` (was darkgray `#9E9E9E`, 4.24:1 on the card) and indigo `#3A0A5A` (was plum `#C8A8FF`);
hotpink moves from `#FF82C8` to `#FF5FA0`. `TEXT_ON_FILL_OVERRIDES_DARK` follows. Every other Dark fill is lightened to
3:1 and takes black text.

### 2026-12-01 — a black edge on Dark result bars

`--result-edge` (`#000000`), set only in Dark, draws a 1px edge round every result bar (`.result-row::after` in
`pollCard-m3.css`), over its fill and text (TWEAK113). It is decoration, not a Required pair: the track and fill already
stand from the card. Light sets no `--result-edge`, so its bars have no edge.

### 2026-12-01 — the medium and dark tan controls

`--crowdpoll-color-alternate-control-medium` (`--crowdpoll-tan-medium`, `#DEB345`, black text, 10.64:1) and
`--crowdpoll-color-alternate-control-dark` (`--crowdpoll-tan-dark`, `#7A6226`, white text, 5.83:1), the same in both
schemes. The admin card's editing footers use the medium tan for Cancel and the light tan for Save and Save changes
(TWEAK106); the dark tan is not used yet.

### 2026-12-01 — the Voting Instructions question mark in the alternate control colours

The (?) before every "Voting Instructions:" label (the card's box, the maximized instruction and the phone's floating
panel) is a `--crowdpoll-color-alternate-control` circle (`#FFCD50`) with an `--crowdpoll-color-on-alternate-control`
question mark (`#000000`, 14.10:1), in both schemes; it was a green circle with a `--paper` mark. The icon is
`aria-hidden` decoration beside its text label, so the circle on the notes surface needs no Required pair.

### 2026-11-29 — white text on a selected ballot row

A selected vote row was drawn in its bar's fill and text-on-fill colour, so some rows were selected in black text.
It is now always white (`--crowdpoll-on-selected-choice`, new, `#FFFFFF` in both schemes) on the bar's fill darkened
until white reaches 4.5:1 (`--bar-fill-selected`, `--bar-fill-selected-dark`).

### 2026-11-28 — the extras tab row on the outline colour

The phone extras tab row is `--md-sys-color-outline-variant` (the 30% green in Light, the 90% green in Dark) with the
maximized notes' small corners. The control green is 4.08:1 on it in Light and 1.26:1 in Dark, so the open tab's label
and underline are `--md-sys-color-on-surface`, like the other tabs (13.29:1 Light, 5.12:1 Dark), and only the underline
marks it; disabled tabs stay `on-surface` at 38%.

### 2026-11-28 — the maximized notes and extras tabs like the card notes and the Tab Menu

A maximized card's notes panel takes a card's notes colours: `--md-sys-color-on-surface` on `--poll-notes-background`
(a Required pair), where it was the light control pair. On phones the maximized card's extras tabs (Read More, Polling
History, Who Voted) take the Tab Menu's: the row on `--md-sys-color-surface`, the tabs in `on-surface` (was
`on-surface-variant`), the open tab and its underline in `--crowdpoll-color-control`, a disabled tab `on-surface` at 38%.
No colour value changes.

### 2026-11-27 — filled buttons in green, titles in the text colour

Every filled button (a poll card's Cast, the production `.btn-primary`, a card-shell action such as Save user name or
Send verification link) is white on green 100 % in both schemes (`--crowdpoll-filled-button`,
`--crowdpoll-on-filled-button`, 6.45:1); the card-shell actions were black on white in Light and white on black in Dark,
and a poll card's Cast green 50 % in Dark. Titles and subtitles in the title font take `--md-sys-color-on-surface`
(black in Light, white in Dark): the card-shell titles and subtitles (they were green), the Profile and Site Settings
labels, a card's subtitle and the poll editor's summary subtitle. A poll card's title section keeps its own text colour
(black on the tan in both schemes, where white would be 1.49:1), and the Tab Bar its tab colours.

### 2026-11-27 — the Dark control green 100 %, a poll card's green 50 %

The developer set the Dark `--crowdpoll-color-control` to green 100 % (`#2C6A46`) with white text, which reads on the
Dark scheme's light surfaces (4.08:1 on the admin page's alternate row, 6.45:1 on the white cookie banner, 4.33:1 on a
poll card's tan title section) but not on the dark card (1.59:1) or the notes (2.54:1). Inside a poll card the control
colour is now `--crowdpoll-color-control-on-card`, green 50 % (`#96B5A3`) with `#00391E` text in Dark (4.61:1 on the
card, 7.34:1 on the notes, its text 5.88:1), the control colour in Light; a card's title section keeps the head's icon
colour. The Frozen table records both.

### 2026-11-27 — Dark tracks darkened for their text

On the lighter Dark card (`#344534`) a bright fill mixed at 80% card gave a track too light for its pale text to reach
7:1 (5.86:1 to 6.83:1 for dodgerblue, darkslategray, gray, purple, teal, peru and the creator's light grey). The track
is now darkened in 5% steps of black until its text reaches 7:1; every result colour then has text at 7.02:1 or more
on its track, and its track at 1.26:1 or more from the card. Light is unchanged.

### 2026-11-27 — a poll card's title section in its own text and icon colours

The developer set `--card-head-background` to `#FFCD50` in both schemes (Dark through `--crowdpoll-tan-light`). Its
title and subtitle take `--card-head-text` and its icons `--card-head-icon`: in Light `--md-sys-color-on-surface`
(black, 14.10:1) and `--md-sys-color-on-surface-variant` (green 100 %, 4.33:1), as before; in Dark black (14.10:1) and
`--crowdpoll-green-100-percent` (4.33:1), where the white text was 1.49:1. A Follow that is on stays
`--crowdpoll-color-control` (green 100 % in both schemes, 4.33:1).

### 2026-11-27 — a poll card's title section on its own background

`--card-head-background` (new) paints a poll card's title section, from the card's top edge down to its divider. It
starts as `var(--paper-raised)` in both schemes, so nothing changes until it is set; the title and subtitle
(`--md-sys-color-on-surface`, 7:1) and the icons (`--crowdpoll-color-control`, 3:1) on it join the Required pairs.

### 2026-11-27 — the first row raised by a bevel

The header's first row is `--crowdpoll-green-40-percent` (the developer's, in place of the glows) with a raised bevel
in place of its tan edges: a white highlight along its top (6 px, up to 89 %) and along its bottom a dark line (6 px,
up to 78 % black) with a faint light line under it (2 px, up to 29 % white), `--header-bevel-highlight` and
`--header-bevel-shadow`, the same in both schemes; decoration, so no Required pair. The header's text and icons
stand on `--crowdpoll-green-40-percent` (`#ABC3B5`) in both schemes, since it is set in the shared `:root`. In Light,
`--header-text` (black) on it is 11.2:1 and `--header-link` (green 100 %) 3.44:1, above their 4.5:1 and 3:1. In Dark,
`--header-text` (white) on it is 1.87:1, below the Required 4.5:1 of `--header-text` / `--header-paper`: the pair the
tests check is still met by the tokens, but the row now paints over `--header-paper`. Open: set the row colour per
scheme, or make it `--header-paper` itself.

### 2026-11-27 — header glows: the left one across the window, the right one off

`--header-glow-left-size` is `140%` (was `90%`) and `--header-glow-right-size` `0%` (was `30%`), so the left glow fades
across the whole header and Tab Bar and the right glow does not show, in both schemes; decoration, so no Required pair.

### 2026-11-27 — tan header edges, avatar and chevron

The header has a 3 px tan edge at its top and its bottom: three 1 px lines, `--crowdpoll-tan-dark`, `--crowdpoll-tan-medium`,
`--crowdpoll-tan-light` (`--header-edge-lines`), the same in both schemes; decoration, so no Required pair. The default
avatar is a tan dark circle (`#7A6226`) with a tan light figure (`#FFCD50`), 3.91:1 between them; the avatar menu's chevron
is tan dark, 5.83:1 on the Light header and 3.33:1 on the Dark one, above the 3:1 of a graphic.

### 2026-11-25 — inactive tabs, per scheme

`--tab-text` (an inactive tab's label and its icon's circle) is the 100% green in Light (6.45:1 on the white Tab Bar)
and the 50% green in Dark (8.73:1 on `#0A0E0B`). As set by hand they were the other way round, 2.23:1 and 3.01:1,
below the 4.5:1 Required pair; no single shade passes on both bars.

### 2026-11-25 — the header painted with --header-paper

`--header-background` is removed: the fixed header (`header-fixed-m3.css`) is painted with `--header-paper`, which
Light sets to `#ffffff` and Dark now sets to `var(--paper)`. No colour changes. The two Required pairs for the
header's text and link, and Techniques 8 and 9, name `--header-paper`.

### 2026-11-25 — the icon buttons as light controls

`--icon-button-background` is removed: the back arrow and the phone vote bar's icon buttons are
`--crowdpoll-color-light-control` with their glyphs in `--crowdpoll-color-on-light-control`, as Refresh already is.
Light: the 10% green with the 100% green (5.58:1; it was the 30% green with black). Dark: `#1C211D` with the 20% green
(12.15:1; it was the light tan with black). The Required pair for the glyph on `--icon-button-background` is folded
into the light control pair. The phone vote bar's Back button keeps the control colour.

### 2026-11-25 — --crowdpoll-color-control

`--crowdpoll-color-primary` and `--crowdpoll-color-on-primary` are renamed `--crowdpoll-color-control` and
`--crowdpoll-color-on-control`, in `m3-tokens.css`, every sheet, the SVGs `pollCard.js` and `index.html` draw, and the
tables above. Their values are unchanged. The earlier entries keep the old names.

### 2026-11-25 — the Refresh button as a light control

`--tab-refresh-background` and `--tab-refresh-icon` are removed: the Tab Bar's Refresh button is
`--crowdpoll-color-light-control` with its glyph in `--crowdpoll-color-on-light-control`, in both schemes. Light: the
10% green with the 100% green (5.58:1; it was the 30% green with black). Dark: `#1C211D` with the 20% green (12.15:1;
it was the light tan with black). The button itself is 1.15:1 on the white Tab Bar in Light and 1.19:1 on Dark's
`#0A0E0B` Tab Bar, so its glyph, not its fill, marks it. The back arrow and phone vote bar keep
`--icon-button-background`.

### 2026-11-25 — a lighter Dark card

Dark `--paper-raised` (cards, menus, panels, the `/admin` list) is `#344534`, from `#1C211D`: 1.89:1 from the page
(was 1.19:1). On it: text 10.26:1, secondary text and rings 6.49:1, a vote row's edge 3.10:1. Two Dark colours move
to keep their Required pairs: `--line` `#4A524B` → `#545F55` (1.54:1 on the card, 2.91:1 on the page, inside 1.5 to
under 3; the old border was 1.27:1 on the new card), and `--card-lift-edge` `#2178F5` → `#4A90FF` (3.29:1 on the card;
the old blue was 2.48:1); Light keeps `#2178F5`. `pollCard.js`'s `RESULTS_DARK_SURFACE` follows the card, so Dark bar
fills, tracks and graph lines are derived against it. The light control colour (`#1C211D`) now sits darker than the
card. The focus ring and green icons (`--crowdpoll-color-primary`, the 100% green) are 1.59:1 on the Dark card (2.54:1
before): that Required pair already failed and still does.

### 2026-11-25 — --ink replaced by on-surface

`--ink` is removed: its 31 uses in `site.css`, `pollCard.css`, `admin.css`, `tabs.css`, `styles.css` and
`pollCard-m3.css` name `--md-sys-color-on-surface`, and its six declarations go (the two aliases in `m3-tokens.css`,
the legacy `#1E2422` in three palettes, the Dark admin-row re-declaration). Every page already resolved `--ink` to
`on-surface`, so nothing on screen changes. The three Required pairs that named it name `on-surface`.

### 2026-11-25 — the cookie banner in black and white

The cookie banner has its own pair, `--cookie-banner-background` and `--on-cookie-banner`: black with white text in
Light, white with black text in Dark (21:1), for its text and its Cookie Use link, which had no colour of its own and
showed the browser's link purple. It was `inverse-surface` with `inverse-on-surface` (in Dark the 20% green with
`#2C322D`). "I understand" stays the light tan in Light (14.10:1 on black) and the 100% green in Dark (6.45:1 on
white). Snackbars and tooltips keep the inverse roles. Wider than 640px the banner's text, link and button are Body
Large.

### 2026-11-25 — inverse-primary retired

`--md-sys-color-inverse-primary` is removed (and its Frozen row). The cookie banner's "I understand" text and the
snackbar hourglass's sand are `--crowdpoll-color-alternate-control`, the light tan, in Light (14.10:1 on the black
banner; it was the 50% green, 9.44:1), and `--crowdpoll-color-primary`, the 100% green, in Dark (4.79:1 on the 20%
green banner, as before), through one Dark rule each: the tan would be 1.11:1 there. Two Required pairs check the
button text, one per scheme.

### 2026-11-25 — the admin rows in the 30% green

Every other result in the `/admin` list, and an open result with its admin card, are `--admin-row-alternate`, the
30% green `#C0D2C8`, with `--on-admin-row-alternate` black text (13.29:1), in both schemes; they were the light
control colour (even rows) and the light tan (open rows). The 100% green would be 4.08:1 on it, so the text is black;
the focus ring stays 4.08:1, above 3:1. In Dark these rows re-declare the Light text and surface colours
(`on-surface`, `on-surface-variant`, `--ink`, `--muted`, `--line`, `--paper-raised`, the light control pair, and
`outline-variant` as the 50% green), so the admin card inside reads as it does in Light.

### 2026-11-25 — one light control colour

The five surface containers (`--md-sys-color-surface-container-lowest`, `-low`, the plain one, `-high`, `-highest`) are
removed. Every tinted area they filled (admin card panels, menus and dialogs, an even admin row, the legal summary and
table heads, the live idle prompt, Who voted, the phone vote bar, the maximized notes, the profile and tabs dialogs,
the add-your-own row, the search fields) is `--crowdpoll-color-light-control` with its text in
`--crowdpoll-color-on-light-control`: Light the 10% green with the 100% green (5.58:1; text there was black), Dark
`#1C211D` with the 20% green (12.15:1). Dark `--paper-raised` keeps `#1C211D`; a bar's `--track` (Light 20%, Dark
`#313631`) and Dark `--choice-unselected` (`#313631`) name their shades, since the 10% green stands only 1.15:1 from
a white card. In Dark the dialogs and panels no longer step up in tone from the card.

### 2026-11-25 — the site's own colours named --crowdpoll-color-*

So they no longer read as Material 3 roles, `--md-sys-color-primary` and `--md-sys-color-on-primary` are renamed
`--crowdpoll-color-primary` and `--crowdpoll-color-on-primary`, and `--md-color-alternate-control` and
`--md-color-on-alternate-control` are renamed `--crowdpoll-color-alternate-control` and
`--crowdpoll-color-on-alternate-control`: in `m3-tokens.css`, every sheet, the SVGs `pollCard.js` and `index.html`
draw, and every table above. Dark's alternate control is now the light tan with black, as Light's is (14.10:1); the
Frozen row follows. The earlier entries keep the old names.

### 2026-11-25 — the primary container renamed the alternate control

`--md-sys-color-primary-container` and `--md-sys-color-on-primary-container` are renamed
`--md-color-alternate-control` and `--md-color-on-alternate-control`, in `m3-tokens.css`, every sheet that reads
them, the Frozen table and the Required pairs. Light is now `--crowdpoll-tan-light` with black (14.10:1; it was the 20%
green with 100% text, 4.79:1); Dark is unchanged (100% green with 20%). The earlier entries keep the old names.

### 2026-11-25 — the secondary roles folded into primary

`--md-sys-color-secondary`, `on-secondary`, `secondary-container` and `on-secondary-container` are removed from both
schemes. Every focus ring names `primary` (the same 100% green in both schemes), and every tonal fill and its text
(the tonal buttons, an open admin row, the line graph's and Who voted's chips, `--icon-button-background` and
`--tab-refresh-icon` in Dark, the back arrow's glyph) name `primary-container` and `on-primary-container`. To keep
their look, Light `primary-container` moves from the 40% green `#ABC3B5` to the 20% `#D5E1DA` (Frozen row updated);
its text stays the 100% green (4.79:1 on it). The two Required pairs that named the secondary container name the
primary container. Nothing on screen changes.

### 2026-11-25 — the card-shell badge in primary

The round badge at the top of the sign-in and Terms cards (`.card-shell-badge`, `card-shell-m3.css`) is
`--md-sys-color-primary` with `on-primary`, white on the 100% green in both schemes (6.45:1); it was
`primary-container` with `on-primary-container` (3.44:1 in Light, 4.79:1 in Dark). Nothing reads the
`primary-container` pair now. `tests/color-contrast.test.ts` reads the rule and checks the icon at 3:1.

### 2026-11-25 — the tertiary roles removed

`--md-sys-color-tertiary`, `on-tertiary`, `tertiary-container` and `on-tertiary-container` are removed from both
schemes: since the invitee chips moved to the tans, no sheet or script reads them. No Required pair or Frozen colour
named them.

### 2026-11-25 — the admin page's buttons in the light tan

On `/admin`, the poll admin card's filled buttons (`.m3-filled-btn`, its `.btn-header-primary`, and their hover), the
invitee list's Invite button and the admin search's Search button are `--crowdpoll-tan-light` with black text
(14.10:1), the same in both schemes; they were `primary` with `on-primary`. A visited wizard step, a switch that is on
and a ticked search checkbox keep `primary`: the light tan stands only 1.49:1 from the white card, below the 3:1 a
control's state needs. `tests/color-contrast.test.ts` reads the rules and checks the label.

### 2026-11-25 — the invitee chips in the tans

A poll admin card's invitee chips are the CrowdPoll tans, the same in both schemes: Invited `--crowdpoll-tan-dark`
with white text (5.83:1; black would be 3.60:1), Accepted `--crowdpoll-tan-medium` with black (10.64:1), Voted
`--crowdpoll-tan-light` with black (14.10:1). They were the secondary, tertiary and primary containers.
`tests/color-contrast.test.ts` reads the three rules and checks each label at 4.5:1.

### 2026-12-11 — seven invitation statuses

The chips follow the seven statuses with the same three tans and the same ratios: Sent and Delivered take Invited's
`--crowdpoll-tan-dark` with white text, Seen and Opened take Accepted's `--crowdpoll-tan-medium` with black, Voted
keeps `--crowdpoll-tan-light` with black. Waiting stays outlined and Couldn't deliver stays in the error colour.
`tests/color-contrast.test.ts` reads the five rules and checks each label at 4.5:1.

### 2026-11-25 — CrowdPoll red and green

`--crowdpoll-red` `#EC0606` and `--crowdpoll-green` `#006120`, the logo's figures and the No and Yes bars, are defined
beside the shades, with `CROWDPOLL_RED` and `CROWDPOLL_GREEN` on the server (`barPalette.ts` uses them). Named in
place of a literal: Light `--md-sys-color-error` (was `#BA1A1A`), the four `--page-glow-3/4-color` declarations, the
legacy `.poll-vote-error` (`#B0242E`) and `.error` (`#b3261e`), the Live Results icon's red and green bars, and the
header logo's red and green (via `header-tab-bar-m3.css`). The Light error red falls from 6.46:1 to 4.57:1 on white,
and below 4.5:1 on the green tints (3.96:1 on the 10% green, 4.27:1 on the 5%); no Required pair covers error text.
Dark's `error` (`#FFB4AB`) is unchanged.

### 2026-11-25 — CrowdPoll tans defined

Three tans join the green shades: `--crowdpoll-tan-dark` `#7A6226`, `--crowdpoll-tan-medium` `#DEB345` and
`--crowdpoll-tan-light` `#FFCD50`, with their server copies. Nothing uses them yet; nothing changes on screen.

### 2026-11-25 — `--moss-dark` retired

`--moss-dark` was the 100% CrowdPoll green in both schemes; its three uses (the header button's legacy hover, the
legacy active tab's text and the legacy pill's text) name `--crowdpoll-green-100-percent` directly, so nothing
changes on screen. Its Frozen row is dropped; the shade itself is pinned by its own test.

### 2026-11-25 — `--moss` retired

`--moss` is gone. Its two live uses, the focus outline of the shell cards' close button, action button and links and
of the maximize button, are the site's Material 3 focus ring, `3px solid var(--md-sys-color-secondary)`: the 100%
green in Light as before, the 40% green in Dark (was the 50% `primary`). The unused `.avatar-icon:hover` rule is
removed. Its Frozen row is dropped; `--md-sys-color-primary`, whose values it mirrored, stays Frozen.

### 2026-11-25 — five Dark roles as CrowdPoll shades

As the Light roles were, the Dark colours close to a CrowdPoll green shade now name it:

| Colour | Dark before → after | Contrast |
|---|---|---|
| `--md-sys-color-primary` (Frozen; with `--moss`, the header's link and button, the left header glow) | `#94D5A8` → 50% `#96B5A3` | 7.34:1 on the card, 7.68:1 on the notes, 8.73:1 on the page; `on-primary` 5.88:1 on it (from 7.69:1) |
| `--md-sys-color-primary-container` (Frozen; the "Voted" invitee chip, the card-shell badge) | `#0D5130` → 100% `#2C6A46` | — |
| `--md-sys-color-on-primary-container` (Frozen; their text) | `#AFF1C3` → 20% `#D5E1DA` | 4.79:1 on the 100% fill (from 7.24:1) |
| `--md-sys-color-secondary-container` (`--icon-button-background`: Refresh, back arrow, phone vote bar; an open admin row) | `#374B3D` → 100% `#2C6A46` | its 20% glyph and text 4.79:1 (from 6.98:1) |
| `--md-sys-color-outline-variant` (dividers) | `#414942` → 90% `#417959` | — |

The Dark block's first, overridden set of page glows (`#3D5A46`, `#E8A33D`) is removed; the 30% green set at 0% stays.
`--line` (card borders) stays `#4A524B`: its Required pairs ask 1.5 to under 3:1, and the nearest shades, 90% and
100%, are 3.80:1 and 3.01:1 on the page. Light is unchanged.

### 2026-11-25 — the Your Votes tick in the background colour

The Your Votes tab icon's tick is drawn with a stroke, not a fill, so it kept its fixed light grey (`#e8edf2`) and
showed white in Dark where the other icons' cut-outs show the Tab Bar's background. Its stroke now follows the same
rule as their fills: `--paper`, and `--tab-bar-background` in the Tab Bar.

### 2026-11-25 — secondary text and the other tabs in the text colour

Secondary text that was `--md-sys-color-on-surface-variant` is `--md-sys-color-on-surface` (black in Light, white in
Dark): a card face's messages (the vote count's base colour; closed, editing, state and blocked), the shell cards'
status line, sharing note, "or" divider and sign-in foot, the line graph's subtitle, note, percentages, total and axis
text, the empty-tab line and the admin list rows. `--tab-text` (the Tab Bar's other tabs and the single-column menu
button) is `on-surface` too, as are the single-column "More" tab and its menu items; the open tab keeps `primary` and
its underline. The Required pair for an even admin row is now `on-surface` on `surface-container`. Icons, quiet
buttons, placeholders and rings keep `on-surface-variant`.

### 2026-11-25 — Dark text in white

In Dark, `--md-sys-color-on-surface` (and so `--ink` and `--header-text`) is white (`#FFFFFF`), where it was the 20%
CrowdPoll green (`#D5E1DA`): the card's title, subtitle, notes and feet, the page's text and the header's text are
16.35:1 on the card (from 12.15:1) and 18.49:1 on the page. Every Required pair with it only gains contrast; Light is
unchanged (black).

### 2026-11-25 — the card feet in the card's text colour

Both faces' feet (the vote count, "You voted", the vote notice, why the poll is listed, "Votes are anonymous." and how
the ballot works) are `--md-sys-color-on-surface`, as the card's title and subtitle are, in both schemes: black
(`#000000`, 21:1 on the white card) in Light, where they were the 100% CrowdPoll green; the 20% CrowdPoll green
(`#D5E1DA`, 12.15:1 on the card) in Dark, where the count was the 30% green and the rest the 70% green.

### 2026-11-24 — the card subtitle in black

A poll card's subtitle (grid and maximized) is `--md-sys-color-on-surface`, as its title is: black (`#000000`, 21:1 on
the white card) in Light, where it was the 100% CrowdPoll green (`on-surface-variant`); in Dark the light
`on-surface`, since black would not show on the dark card.

### 2026-11-24 — the card front's foot in green

In Light the front's foot (the vote count, "You voted", the vote notice, and why the poll is listed, e.g. "Your poll")
is the 100% CrowdPoll green, like the ballot's: 6.45:1 on the white card. Dark keeps its greys.

### 2026-11-24 — the ballot's unselected rows and foot

In Light an unselected ballot row is the 5% CrowdPoll green (`--choice-unselected` `#EAEFE8` → `#F4F8F6`): its label
(`--ink`) and radio ring keep their Required pairs. The ballot's foot (the count, "Votes are anonymous.", how the
ballot works) is in italics and, in Light, in the 100% CrowdPoll green, 6.45:1 on the white card; Dark keeps its greys.
The "You may select more than one Choice." hint is at the left, in italics.

### 2026-11-24 — the amber selected-row colours removed

`--choice-selected` and `--on-choice-selected` are gone, with their two Required pairs. A selected ballot row has long
been drawn in its choice's bar colours (fill, and text-on-fill at 4.5:1, from Result colours), and every row is given
them, so the amber fallback was never seen.

### 2026-11-24 — the notes' read more on hover

A card's "read more..." button (lower case, now on the cut half of the notes' last line) is filled with the 100% CrowdPoll
green, with white text, while the pointer is anywhere over the notes (TWEAK47): 6.45:1 in both schemes. At rest it keeps the Required pair `--md-sys-color-primary` on
`--poll-notes-background`.

### 2026-11-24 — eight Light roles as CrowdPoll shades, or black

| Colour | Light before → after | Dark |
|---|---|---|
| `--md-sys-color-primary-container` (Frozen; the "Voted" invitee chip, the card-shell badge) | `#AFF1C3` → 40% | unchanged |
| `--md-sys-color-on-primary-container` (Frozen; their text) | `#0D5130` → 100% (3.44:1 on the 40% fill, from 7.24:1) | unchanged |
| `--md-sys-color-secondary` (focus rings) | `#4F6354` → 100% | unchanged |
| `--md-sys-color-on-secondary-container` (text and icons on tonal fills) | `#374B3D` → 100% | unchanged |
| `--md-sys-color-on-surface` (`--ink`, `--header-text`: body text) | `#1E2422` → `#000000` | unchanged |
| `--md-sys-color-on-surface-variant` (`--muted`, `--tab-text`: secondary text, rings) | `#414942` → 100% | unchanged |
| `--md-sys-color-inverse-surface` (snackbars, tooltips, cookie banner) | `#2C322D` → `#000000` | unchanged |
| `--md-sys-color-inverse-primary` (Frozen; cookie banner button, snackbar hourglass) | `#94D5A8` → 50% | unchanged |

### 2026-11-24 — legacy greens as CrowdPoll shades

| Colour | Light before → after | Dark before → after |
|---|---|---|
| `--moss` (Frozen; avatar hover, focus outlines) | `#3D5A46` → 100% `#2C6A46` | `#94D5A8` (unchanged) |
| `--moss-dark` (Frozen; header button's legacy hover, active tab and pill text) | `#2C4234` → 100% `#2C6A46` | `#2C4234` → 100% `#2C6A46` |
| `--line`, `--track` in the legacy palettes of `pollCard.css`, `site.css`, `tabs.css` (shadowed by `m3-tokens.css`) | `#D8DCD3`, `#DDE1D6` → 20% | same |

### 2026-11-24 — colours outside the palette

A stored colour the creator's palette does not hold is ignored: the cards and the line graph draw its choice in its
Automatic colour, the wizard opens it on Automatic, and saving stores Automatic. The text colours listed only for such
colours (`#545454`, `#E3E335`, `#FFFF00`, `#06D400`, `#FF91CB`, `#784315`) left the list.

### 2026-11-24 — CrowdPoll green shades

| Colour | Light before → after | Dark before → after |
|---|---|---|
| `--paper` (page) | `#E5EAE2` → `#FFFFFF`, the same as the card: the page's glows set the card apart, and the 1.1:1 card-on-page pair is now Dark only | `#0A0E0B` (unchanged) |
| `--md-sys-color-primary`, Dark `--md-sys-color-inverse-primary` | `#2C6A46` → 100% (same value) | `#2C6A46` → 100% (same value) |
| `--md-sys-color-surface-container-high` | `#F4F8F6` → 5% (same value) | `#262B27` (unchanged) |
| `--md-sys-color-surface-container`, `-low`, `--md-sys-color-inverse-on-surface`, `--header-paper` | `#EAEFE8`, `#F1F3EE`, `#EDF2EB`, `#E5EAE2` → 10% | unchanged |
| `--md-sys-color-surface-container-highest`, `--md-sys-color-secondary-container` | `#DFE4DD`, `#D1E8D5` → 20% | unchanged |
| `--md-sys-color-on-surface`, `--md-sys-color-inverse-surface`, `--md-sys-color-on-secondary-container` | unchanged | `#DFE4DD`, `#DFE4DD`, `#D1E8D5` → 20% |
| `--md-sys-color-outline-variant` | `#C0C9C0` → 30% | `#414942` (unchanged) |
| `--md-sys-color-on-surface-variant` | `#414942` (unchanged) | `#C0C9C0` → 30% |
| `--icon-button-background`, page and header glows | `#C0D2C8` → 30% (same value) | unchanged |
| `--md-sys-color-secondary` | `#4F6354` (unchanged) | `#B6CCB9` → 40% |
| `--line` | `#919790` → 50% | `#4A524B` (unchanged) |
| `--md-sys-color-outline` (and `--choice-edge`) | `#717971` → 70% (4.49 → 3.31:1 on the card) | `#8A938B` → 70% |
| Search field hint (`.search-kbd`), header search focus border, vote radio border, ballot rules and bookmark icon | `#C3C8BC` → 30%, `#B7BDB5` → 40%, `#9AA197` → 50% | same |
| Filled pill buttons' text (`.btn-primary`, `.btn-header-primary`) | `#F7F8F5` → `#FFFFFF` | same |
| Email: header and button fill, footer rule | `#2C6A46` → 100% (same value), `#E0E3DB` → 20% | — |

### 2026-11-20 — colour contrast

| Colour | Light before → after | Dark before → after |
|---|---|---|
| `--paper` (page) | `#F1F3EE` → `#E5EAE2` | `#0F1511` → `#0A0E0B` |
| `--paper-raised` (card) | `#FFFFFF` (unchanged) | `#181D19` → `#1C211D` |
| `--line` (card border) | `#D8DCD3` → `#A3ABA2` | `#414942` → `#4A524B` |
| `--muted` | `#6B7268` → `#414942` | `#C0C9C0` (unchanged) |
| `--track` | `#DDE1D6` → `#DFE4DD` | `#313631` (unchanged) |
| `--choice-unselected` | `#F1F3EE` → `#EAEFE8` | `#262B27` → `#313631` |
| `--choice-selected` | `#E4D3AE` → `#643F00` | `#643F00` → `#FFB956` |
| `--choice-edge` (new) | `#717971` | `#8A938B` |
| `--on-choice-selected` (new) | `#FFFFFF` | `#462B00` |
| Maximized side panel and phone graph background | `--md-sys-color-surface` / page → `--paper-raised` | same |
| `--card-lift-edge`, `--card-lift-glow` (new) | `#2178F5`, `#55A6FF` | `#2178F5`, `#55A6FF` |
| `--page-glow-1-color` / `-strength`, `--page-glow-2-color` / `-strength` (new; were literal in `tabs.css`) | `#3D5A46` 6%, `#E8A33D` 8% | same |
| `--header-*`, `--tab-bar-*`, `--tab-*` (new; header and Tab Bar levers) | the roles used before | same |
| `--header-glow-left-*`, `--header-glow-right-*` (new; header glows, 0% at, 40% size) | `#3D5A46` 12%, `#E8A33D` 12% | `#94D5A8` 10%, `#FFB956` 10% |
| `--icon-button-background` (new; Refresh, back arrow, phone vote bar icon buttons; was `--md-sys-color-secondary-container`) | `#D1E8D5` → `#C0D2C8` | `#374B3D` (unchanged) |
| `--poll-notes-background` (new; a card's notes and Read more; was `--md-sys-color-surface-container-low`, Read more 8% primary) | `#F1F3EE` → `#E0E0E0` | `#181D19` (unchanged) |
| `--header-search-background` → `--search-field-background` (now also the Search tab's field, which was `--md-sys-color-surface`) | `--md-sys-color-surface-container-high` | same |

Base palette: three entries were replaced here (darkslategray → saddlebrown, gray → olivedrab, coral → darkgoldenrod),
then restored to the reviewed original (TWEAK22); the creator's palette became the Yes and No colours followed by the
base palette (it had been a separate list of eighteen). Bar fills are now drawn at 3:1 on the card in Light
as well as Dark (before: Dark only, in the graph), text over a fill is black or white at 4.5:1, and tracks take the
palest tint that reaches 1.5:1.
