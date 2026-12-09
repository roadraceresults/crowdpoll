# CrowdPoll brand marks: how the SVGs are made

<!-- TWEAK65: See specs\20261206-110940-LOGIN-VERIFICATION-CODE for details. -->

This file is the single source of truth for the three brand drawings:

1. the **brand logo**, a speech bubble holding two figures;
2. the **brand wordmark**, `CrowdPoll™.vote`;
3. the **CreatePoll mark**, `CreatePoll™`, which is the header's Create Poll link.

All three are inline SVG drawn as outlines, not text. A page never loads a font or a file for them, and they look
the same in every browser. Change them only as described here, and record each change in this file.

## Inks (all three)

| Ink | Written in the SVG as | Light scheme | Dark scheme |
|---|---|---|---|
| Green | `fill="#006120"` | `--crowdpoll-green` | `--crowdpoll-green` |
| Red | `fill="#EC0606"` | `--crowdpoll-red` | `--crowdpoll-red` |
| Black (`.vote`, `™`, the bubble's outline) | `fill="#000000"`, `stroke="#000000"` | as written | `--md-sys-color-on-surface` |
| White (the bubble's ground) | `fill="#FFFFFF"` | as written | `transparent` |

- The SVGs keep the literal hex values. Section 8 of `src/public/header-tab-bar-m3.css` matches them by attribute
  (`[fill="#EC0606" i]`, and so on) and swaps in the tokens:
  - `.brand svg …` for the logo and the wordmark;
  - `.header-nav-wordmark …` for the CreatePoll mark.
- A new drawing must use exactly these four hex values, or the dark scheme will not recolour it.
- `devScripts/COLOR-CONTRAST.md` keeps the tokens' pairs; `tests/color-contrast.test.ts` checks them.

## 1. Brand logo

**Where it lives.** It is written out in full, not generated, in four places that must stay alike:

| Copy | File | Difference |
|---|---|---|
| Header | `src/public/app.js`, `<svg class="brand-logo" …>` in `SITE_HEADER_MARKUP` | mask id `brand-logo-front`, `<title>` and `<desc>` |
| Link previews and emails | `src/public/og-logo.svg` | mask id `og-logo-front` |
| Favicon | `src/public/favicon.svg` | mask id `favicon-front`; viewBox `10 4.5 96 96` crops the bubble's margin |

**Geometry.** The viewBox is `0 0 120 120`, drawn bottom to top:

1. **The bubble's ground:** `M96 6 H24 A14 14 0 0 0 10 20 V82 A14 14 0 0 0 24 96 H78 L100 116 L96 96 A14 14 0 0 0 110 82 V20 A14 14 0 0 0 96 6 Z`, white.
   - This is a rounded rectangle, corner radius 14, from (10, 6) to (110, 96).
   - Its tail runs from (78, 96) to (100, 116) and back to (96, 96), on the right, pointing toward the content.
2. **The red figure, behind:**
   - head `circle cx=73 cy=30 r=15`;
   - shoulders `M46 78 C46 58 58 49 73 49 C88 49 100 58 100 78 Z`.
   - It is drawn through the mask `…-front`: a white rectangle, with the green figure in black and `stroke-width="7"`. That cuts a 3.5-unit gap around the green figure.
3. **The green figure, in front:**
   - head `circle cx=42 cy=42 r=13`;
   - shoulders `M16 90 C16 70 28 61 43 61 C58 61 70 70 70 90 Z`.
4. **The bubble's outline:** the same path as step 1, `fill="none"`, `stroke="#000000"`, `stroke-width="4.5"`, `stroke-linejoin="round"`.

**Size.** In the header, `.brand-logo` is 40px tall (`site.css`), or 24px wide on a phone (`phone-m3.css`).

**After a change.** Edit all three copies. Then rerun `npx tsx devScripts/favicon-ico.ts`, which writes `favicon.ico`, `email-logo.png`, `og-image.png` and `email-brand.png`. `tests/client-header-fit.test.ts` pins the header copy's parts.

## 2. Brand wordmark `CrowdPoll™.vote`

**Where it lives.** It exists in one place only: `src/public/app.js`, `<svg class="brand-wordmark" viewBox="0 0 1385 269">`, with `<g transform="translate(-21.6 -740.6)">` and four paths:

| Path | Ink | Letters | Bounds (x, in the group's units) |
|---|---|---|---|
| 1 | green | `Crowd` | 28 – 716 |
| 2 | red | `Poll` | 687 – 1119 |
| 3 | black | `.vote` | 1087 – 1400 |
| 4 | black | `™` | 1130 – 1261, raised: y 750 – 816 |

- The baseline is y = 1000; capitals stand from y = 750.
- `email-brand.png` is rendered from this markup by `favicon-ico.ts`.

**The lettering.** The outlines were made before this file existed. Fitting the committed font
`src/public/fonts/oswald-latin.woff2` (a variable font, axis `wght` 200–700) against them gives:

| Part | Weight | Scale (font units → group units) | Slant (x += slant × height) | Tracking (group units) | Fit |
|---|---|---|---|---|---|
| `CrowdPoll` | 700 | 0.3085 | 0.19 (about 11°) | −24 | every letter edge within about 2 units |
| `.vote` | 600 | 0.185 | 0 (upright) | −8 | within about 2.5 units |
| `™` | about 700 | about 0.09 | 0 | — | about 7 units: not Oswald's own; reuse the outline as drawn |

So `CrowdPoll` is Oswald Bold, slanted about 11° and tracked tight, and `.vote` is Oswald SemiBold, upright.

**Changing it.**
- Keep the committed paths: they are the reference, and the fit above reproduces them.
- New letters in the same style are set from Oswald with the fit's numbers, as section 3 does.
- **Size:** `.brand-wordmark` is 36.5px tall (`site.css`), or 26px on a phone (`phone-m3.css`).
- **After a change:** rerun `favicon-ico.ts` for `email-brand.png`.

## 3. CreatePoll mark `CreatePoll™`

**Where it lives.**
- **In use:** `src/public/app.js`, the constant `CREATE_POLL_WORDMARK`, placed after the ⊕ icon in `CREATE_POLL_NAV`.
  - Also in the home page's tab bar, after Search (`renderTabBarCreatePoll`, TWEAK68). On phones of 480px or less it shows there instead of in the header; other pages keep the header's.
  - In the hamburger menu, as the Create Poll item's label, for every user; and in the kebab (All tabs) menu after Home, copied from the tab bar's link (`createPollItem` in `tabBarScroll.js`), for users who may create polls (TWEAK69).
  - `<svg class="header-nav-wordmark" viewBox="0 0 1273.6 269" preserveAspectRatio="none" role="img" aria-label="Create Poll">`, with `<title>Create Poll</title>`.
  - Inside it, `<g transform="translate(-21.6 -740.6)">` holds three paths: green `Create`, red `Poll`, black `™`.
- **The first sample** (TWEAK57), without the `™`:
  - `specs/20261206-110940-LOGIN-VERIFICATION-CODE/createpoll-brand-mark-sample.svg`;
  - its preview, `createpoll-brand-mark-preview.png`.

**How it was made.** It uses the wordmark's own outlines wherever they exist:

1. **`C` and `r`:** the contours of the wordmark's green path 1 whose right edge is at x ≤ 300, unchanged.
2. **`eate`:** Oswald 700, drawn with the matrix `(0.3085, 0, 0.3085 × 0.19, −0.3085, x, 1000)`.
   - Here `x` is the pen position.
   - The pen starts at 0.6 and advances by `advance × 0.3085 − 24` after each letter, from `C` and `r` on.
3. **`Poll`:** the wordmark's red path 2, moved right by the difference between the pen after `Create` and the pen after `Crowd`, which is 27.8 units.
4. **`™`:** the wordmark's path 4, moved right by the same 27.8.
5. **The viewBox:**
   - It starts at the wordmark's left edge, x = 21.6.
   - It ends 6 units past the `™`'s right edge: 1261.4 + 27.8 + 6 = 1295.2.
   - That makes it `0 0 1273.6 269`, the height unchanged.
6. **`preserveAspectRatio="none"`:** this lets CSS narrow the mark on a phone without shrinking its height.

The script below does steps 1–5 and prints the `<svg>` that `CREATE_POLL_WORDMARK` holds:

- It needs Python 3 with `fontTools` and `brotli` (`pip install fonttools brotli`).
- It reads only `src/public/app.js` and the committed font.
- Run it from the project root: `python <file>.py > createpoll.svg`.

```python
import re
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.svgLib.path import parse_path
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

S, T, TRACK, START, BASE = 0.3085, 0.19, -24, 0.6, 1000   # the CrowdPoll fit (section 2)
WORD = "Create"            # the green word; its first letters must be the wordmark's "Cr"
LEFT, MARGIN = 21.6, 6     # the wordmark's left edge; room after the TM

font = instantiateVariableFont(TTFont("src/public/fonts/oswald-latin.woff2"), {"wght": 700})
gs, cm = font.getGlyphSet(), font.getBestCmap()
def adv(ch): return gs[cm[ord(ch)]].width * S + TRACK
def pen(): return SVGPathPen(None, ntos=lambda v: ("%.1f" % v).rstrip("0").rstrip("."))

src = open("src/public/app.js", encoding="utf8").read()
svg = src[src.index('<svg class="brand-wordmark"'):]
svg = svg[:svg.index("</svg>")]
green, red, _vote, tm = [d for _, d in re.findall(r'<path fill="(#[0-9A-Fa-f]+)" d="([^"]+)"', svg)]

# 1. The wordmark's own C and r.
rec = RecordingPen(); parse_path(green, rec)
contours, cur = [], []
for op, args in rec.value:
    cur.append((op, args))
    if op in ("closePath", "endPath"): contours.append(cur); cur = []
g = pen()
for c in contours:
    b = BoundsPen(None)
    for op, args in c: getattr(b, op)(*args)
    if b.bounds[2] <= 300:
        for op, args in c: getattr(g, op)(*args)

# 2. The rest of the word in Oswald 700, slanted and tracked as the wordmark.
x = START + adv("C") + adv("r")
for ch in WORD[2:]:
    gs[cm[ord(ch)]].draw(TransformPen(g, (S, 0, S * T, -S, x, BASE)))
    x += adv(ch)

# 3 and 4. Poll and the TM, moved along by the change in the green word's length.
dx = x - (START + sum(adv(ch) for ch in "Crowd"))
def moved(d):
    r = RecordingPen(); parse_path(d, r); p = pen()
    r.replay(TransformPen(p, (1, 0, 0, 1, dx, 0)))
    return p.getCommands()

# 5. The viewBox, from the wordmark's left edge to just past the TM.
width = round(1261.4 + dx + MARGIN - LEFT, 1)
print(f'<svg class="header-nav-wordmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} 269" '
      f'preserveAspectRatio="none" role="img" aria-label="Create Poll" focusable="false"><title>Create Poll</title>'
      f'<g transform="translate(-21.6 -740.6)"><path fill="#006120" d="{g.getCommands()}"/>'
      f'<path fill="#EC0606" d="{moved(red)}"/><path fill="#000000" d="{moved(tm)}"/></g></svg>')
```

If the script runs against the current wordmark, it prints `dx` = 27.8 and the viewBox `0 0 1273.6 269` already in use.

**Size and underline** (CSS):

| Screen | Rule | Size |
|---|---|---|
| Wider than a phone | `header-tab-bar-m3.css` `.header-nav-wordmark{ … height:21.9px; }` | 1.2 × (TWEAK76) half the wordmark's 36.5px; width from the viewBox (≈ 103.7px) |
| Phone (641px and less) | `phone-m3.css` `.header-nav-wordmark{ height:15.6px; }` | 1.2 × (TWEAK76) half the wordmark's 26px |
| Phone of 480px or less | `phone-m3.css`, `@media (max-width: 480px)`: `width:84.19px; height:18.72px` | TWEAK59's 95% width (58.47 × 13px), 20% larger (TWEAK62), then 1.2 × (TWEAK76) |

- **The underline** (TWEAK63, TWEAK64) is in `header-tab-bar-m3.css`:
  `.header-nav-wordmark{ box-sizing:content-box; padding-bottom:4px; background:linear-gradient(var(--crowdpoll-red) 0 0) left bottom / 88.35% 2px no-repeat; }`.
  - It is a 2px red line, 2px below the drawing, under the words only.
  - `88.35%` is where `Poll` ends: (1119 + 27.8 − 21.6) / 1273.6.
  - If the viewBox or `dx` changes, recompute it.
- **The 480px header** around it (TWEAK59) has three squeezes: `.brand{ margin-left:-2px; gap:3px; }` and `.header-nav-icon{ margin-right:2px; }`.

**Checking a change.**
- **Tests:** `tests/client-create-poll-item.test.ts` (the mark, its name, its three inks, `preserveAspectRatio`) and `tests/phone-sheets.test.ts` (the TWEAK58, TWEAK59 and TWEAK63 describes).
- **Look at it in a browser at 480px.**
  - Headless Chrome will not open a window narrower than 500px, so load the page in a 480px-wide `<iframe>`.
  - Measure `#header-username`. These are the widths since TWEAK58:

| Version | User name width at 480px |
|---|---|
| Words "Create Poll" (before TWEAK58) | 152.8px |
| TWEAK58 | 125.3px |
| TWEAK59 | 127.7px |
| TWEAK62 | 116px |

## History

| Date | Tweak | Change |
|---|---|---|
| 2026-12-08 | TWEAK57 | The CreatePoll sample, from the wordmark's letters and Oswald 700 |
| 2026-12-08 | TWEAK58 | The mark replaces the header link's words, at half the wordmark's height |
| 2026-12-08 | TWEAK59 | `™` added; 95% width on phones of 480px or less |
| 2026-12-08 | TWEAK60–62 | Phone size tried 5%, 10%, kept 20% larger |
| 2026-12-08 | TWEAK63–64 | A red underline, 2px below, under the words only |
| 2026-12-08 | TWEAK65 | This file |
| 2026-12-08 | TWEAK68 | On phones of 480px or less, the home page shows the mark at the end of the tab bar, not in the header |
| 2026-12-09 | TWEAK69 | The mark in the hamburger menu and the kebab menu |
| 2026-12-09 | TWEAK76 | 1.2 times larger: 21.9px high; 15.6px on phones; 84.19 × 18.72px at 480px or less |
